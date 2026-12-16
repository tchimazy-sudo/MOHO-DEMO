import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Character,
  DrawTool,
  Layer,
  SelectionTarget,
  ShapeKind,
  StagePoint,
  VectorPoint,
  VectorStroke,
  createCirclePoints,
  createDefaultCharacter,
  createLinePoints,
  createRectanglePoints,
  distanceBetween,
  distancePointToSegment,
  downloadMohoFile,
  generateId,
  isPointInPolygon,
  parseMohoFile,
  simplifyVectorPoints,
} from '../shared-core';

const AUTOSAVE_KEY = 'moho_draw_autosave_v1';
const STUDIO_SHARED_KEY = 'moho_studio_shared_v1';
const MAX_HISTORY = 60;

function cloneCharacter(char: Character): Character {
  return JSON.parse(JSON.stringify(char)) as Character;
}

function loadInitialCharacter(): Character {
  if (typeof window !== 'undefined') {
    try {
      const shared = window.localStorage.getItem(STUDIO_SHARED_KEY);
      if (shared) {
        return parseMohoFile(shared);
      }
      const saved = window.localStorage.getItem(AUTOSAVE_KEY);
      if (saved) {
        return parseMohoFile(saved);
      }
    } catch {
      // Ignore corrupt autosave
    }
  }
  return createDefaultCharacter();
}

export interface DrawViewModel {
  character: Character;
  activeLayerId: string;
  activeTool: DrawTool;
  activeShape: ShapeKind;
  activeColor: string;
  shapeFillEnabled: boolean;
  brushSize: number;
  selection: SelectionTarget | null;
  zoom: number;
  panOffset: StagePoint;
  canUndo: boolean;
  canRedo: boolean;
  toastMessage: string | null;

  setActiveTool: (tool: DrawTool) => void;
  setActiveShape: (shape: ShapeKind) => void;
  setActiveColor: (color: string) => void;
  setShapeFillEnabled: (enabled: boolean) => void;
  setBrushSize: (size: number) => void;
  setActiveLayerId: (layerId: string) => void;
  setCharacterName: (name: string) => void;
  setZoom: (zoom: number) => void;
  setPanOffset: (offset: StagePoint | ((prev: StagePoint) => StagePoint)) => void;
  zoomByFactor: (factor: number, screenPivot?: StagePoint) => void;
  resetView: (viewportWidth?: number, viewportHeight?: number) => void;

  undo: () => void;
  redo: () => void;
  pushUndoSnapshot: (snapshot?: Character) => void;

  addStroke: (stroke: Omit<VectorStroke, 'id'>) => string | null;
  addPoint: (currentStagePt: StagePoint) => void;
  eraseAt: (stagePt: StagePoint, radius: number, recordUndo?: boolean) => boolean;
  fillAt: (stagePt: StagePoint) => boolean;
  eyedropAt: (stagePt: StagePoint) => string | null;
  selectAt: (stagePt: StagePoint) => SelectionTarget | null;
  clearSelection: () => void;
  moveSelectedPoint: (targetPt: StagePoint) => void;
  moveSelectedStrokeBy: (dx: number, dy: number) => void;
  deleteSelection: () => void;
  simplifySelectedStroke: () => void;
  commitShape: (start: StagePoint, end: StagePoint) => void;

  addLayer: () => void;
  deleteLayer: (layerId: string) => void;
  renameLayer: (layerId: string, name: string) => void;
  toggleLayerVisibility: (layerId: string) => void;
  reorderLayer: (layerId: string, direction: 'up' | 'down') => void;

  saveMohoFile: () => void;
  openMohoFile: (file: File) => Promise<void>;
  newDocument: () => void;
  dismissToast: () => void;
}

export function useDrawViewModel(): DrawViewModel {
  const [character, setCharacter] = useState<Character>(() => loadInitialCharacter());
  const [activeLayerId, setActiveLayerId] = useState<string>(() => {
    const initial = loadInitialCharacter();
    return initial.layers[0]?.id ?? '';
  });
  const [activeTool, setActiveTool] = useState<DrawTool>('PEN');
  const [activeShape, setActiveShape] = useState<ShapeKind>('RECTANGLE');
  const [activeColor, setActiveColor] = useState<string>('#18181B');
  const [shapeFillEnabled, setShapeFillEnabled] = useState<boolean>(false);
  const [brushSize, setBrushSize] = useState<number>(6);
  const [selection, setSelection] = useState<SelectionTarget | null>(null);
  const [zoom, setZoomState] = useState<number>(0.85);
  const [panOffset, setPanOffset] = useState<StagePoint>({ x: 0, y: 0 });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const pastRef = useRef<Character[]>([]);
  const futureRef = useRef<Character[]>([]);
  const [, setHistoryTick] = useState(0);

  const characterRef = useRef(character);
  characterRef.current = character;

  const activeLayerIdRef = useRef(activeLayerId);
  activeLayerIdRef.current = activeLayerId;

  const selectionRef = useRef(selection);
  selectionRef.current = selection;

  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Keep activeLayerId valid if layers change
  useEffect(() => {
    if (!character.layers.some((l) => l.id === activeLayerId)) {
      setActiveLayerId(character.layers[0]?.id ?? '');
    }
  }, [character.layers, activeLayerId]);

  // Persist autosave to localStorage
  useEffect(() => {
    try {
      const payload = JSON.stringify({ format: 'moho-draw-v1', version: 2, character });
      window.localStorage.setItem(AUTOSAVE_KEY, payload);
      window.localStorage.setItem(STUDIO_SHARED_KEY, payload);
    } catch {
      // Ignore storage quota errors
    }
  }, [character]);

  const pushUndoSnapshot = useCallback((snapshot?: Character) => {
    const snap = cloneCharacter(snapshot ?? characterRef.current);
    pastRef.current = [...pastRef.current.slice(-(MAX_HISTORY - 1)), snap];
    futureRef.current = [];
    setHistoryTick((t) => t + 1);
  }, []);

  const undo = useCallback(() => {
    const past = pastRef.current;
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    pastRef.current = past.slice(0, -1);
    futureRef.current = [cloneCharacter(characterRef.current), ...futureRef.current].slice(
      0,
      MAX_HISTORY
    );
    setCharacter(previous);
    setSelection(null);
    setHistoryTick((t) => t + 1);
  }, []);

  const redo = useCallback(() => {
    const future = futureRef.current;
    if (future.length === 0) return;
    const next = future[0];
    futureRef.current = future.slice(1);
    pastRef.current = [...pastRef.current, cloneCharacter(characterRef.current)].slice(
      -MAX_HISTORY
    );
    setCharacter(next);
    setSelection(null);
    setHistoryTick((t) => t + 1);
  }, []);

  const setZoom = useCallback((nextZoom: number) => {
    const clamped = Math.max(0.15, Math.min(8, nextZoom));
    zoomRef.current = clamped;
    setZoomState(clamped);
  }, []);

  const zoomByFactor = useCallback((factor: number, screenPivot?: StagePoint) => {
    const prevZoom = zoomRef.current;
    const nextZoom = Math.max(0.15, Math.min(8, prevZoom * factor));
    if (nextZoom === prevZoom) return;

    zoomRef.current = nextZoom;
    if (screenPivot) {
      const ratio = nextZoom / prevZoom;
      setPanOffset((prev) => ({
        x: screenPivot.x - (screenPivot.x - prev.x) * ratio,
        y: screenPivot.y - (screenPivot.y - prev.y) * ratio,
      }));
    }
    setZoomState(nextZoom);
  }, []);

  const resetView = useCallback((viewportWidth = 900, viewportHeight = 650) => {
    const char = characterRef.current;
    const pad = 72;
    const fitZoom = Math.max(
      0.2,
      Math.min(
        1.5,
        Math.min((viewportWidth - pad) / char.width, (viewportHeight - pad) / char.height)
      )
    );
    zoomRef.current = fitZoom;
    setZoomState(fitZoom);
    setPanOffset({ x: 0, y: 0 });
  }, []);

  const getWritableLayer = useCallback((): Layer | null => {
    const layers = characterRef.current.layers;
    const active = layers.find((l) => l.id === activeLayerIdRef.current);
    if (active && active.visible) return active;
    if (active && !active.visible) {
      showToast('Active layer is hidden. Show it or pick a visible layer.');
      return null;
    }
    return layers.find((l) => l.visible) ?? null;
  }, [showToast]);

  const addStroke = useCallback(
    (strokeInput: Omit<VectorStroke, 'id'>): string | null => {
      const targetLayer = getWritableLayer();
      if (!targetLayer) return null;
      pushUndoSnapshot();
      const newId = generateId('stroke');
      const newStroke: VectorStroke = { ...strokeInput, id: newId };
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.map((layer) =>
          layer.id === targetLayer.id
            ? { ...layer, strokes: [...layer.strokes, newStroke] }
            : layer
        ),
      }));
      return newId;
    },
    [getWritableLayer, pushUndoSnapshot]
  );

  // BUG FIX #2: ADD_POINT works ANYWHERE on the canvas, not just near an existing stroke.
  const addPoint = useCallback(
    (currentStagePt: StagePoint) => {
      const targetLayer = getWritableLayer();
      if (!targetLayer) return;

      pushUndoSnapshot();
      const newPt: VectorPoint = {
        id: generateId('pt'),
        x: currentStagePt.x,
        y: currentStagePt.y,
      };
      const hitThreshold = 20 / Math.max(0.25, zoomRef.current);

      // 1. Check if tap is near an existing stroke segment on the active layer -> insert on segment
      let bestStrokeId: string | null = null;
      let bestInsertIdx = -1;
      let bestDist = hitThreshold;

      for (let sIdx = targetLayer.strokes.length - 1; sIdx >= 0; sIdx--) {
        const stroke = targetLayer.strokes[sIdx];
        if (stroke.points.length < 2) continue;
        const limit = stroke.closed ? stroke.points.length : stroke.points.length - 1;
        for (let i = 0; i < limit; i++) {
          const a = stroke.points[i];
          const b = stroke.points[(i + 1) % stroke.points.length];
          const res = distancePointToSegment(currentStagePt, a, b);
          if (res.distance < bestDist) {
            bestDist = res.distance;
            bestStrokeId = stroke.id;
            bestInsertIdx = i + 1;
          }
        }
      }

      if (bestStrokeId && bestInsertIdx >= 0) {
        setCharacter((prev) => ({
          ...prev,
          updatedAt: new Date().toISOString(),
          layers: prev.layers.map((layer) => {
            if (layer.id !== targetLayer.id) return layer;
            return {
              ...layer,
              strokes: layer.strokes.map((st) => {
                if (st.id !== bestStrokeId) return st;
                const nextPts = [...st.points];
                nextPts.splice(bestInsertIdx, 0, newPt);
                return { ...st, points: nextPts };
              }),
            };
          }),
        }));
        setSelection({ layerId: targetLayer.id, strokeId: bestStrokeId, pointId: newPt.id });
        return;
      }

      // 2. If a non-closed stroke (or standalone point) on this layer is currently selected, append to it
      const currentSel = selectionRef.current;
      const selectedStroke =
        currentSel && currentSel.layerId === targetLayer.id
          ? targetLayer.strokes.find((s) => s.id === currentSel.strokeId)
          : null;

      if (
        selectedStroke &&
        !selectedStroke.closed &&
        (selectedStroke.shapeKind === 'point' ||
          selectedStroke.shapeKind === 'freehand' ||
          selectedStroke.shapeKind === 'line')
      ) {
        setCharacter((prev) => ({
          ...prev,
          updatedAt: new Date().toISOString(),
          layers: prev.layers.map((layer) => {
            if (layer.id !== targetLayer.id) return layer;
            return {
              ...layer,
              strokes: layer.strokes.map((st) =>
                st.id === selectedStroke.id
                  ? { ...st, points: [...st.points, newPt] }
                  : st
              ),
            };
          }),
        }));
        setSelection({
          layerId: targetLayer.id,
          strokeId: selectedStroke.id,
          pointId: newPt.id,
        });
        return;
      }

      // 3. Otherwise, create a brand-new standalone point stroke right at currentStagePt
      const newStrokeId = generateId('stroke');
      const pointStroke: VectorStroke = {
        id: newStrokeId,
        points: [newPt],
        color: activeColor,
        fillColor: null,
        strokeWidth: brushSize,
        closed: false,
        shapeKind: 'point',
      };

      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.map((layer) =>
          layer.id === targetLayer.id
            ? { ...layer, strokes: [...layer.strokes, pointStroke] }
            : layer
        ),
      }));
      setSelection({ layerId: targetLayer.id, strokeId: newStrokeId, pointId: newPt.id });
    },
    [activeColor, brushSize, getWritableLayer, pushUndoSnapshot]
  );

  const eraseAt = useCallback(
    (stagePt: StagePoint, radius: number, recordUndo = true): boolean => {
      const targetLayer = getWritableLayer();
      if (!targetLayer) return false;

      let hitStrokeId: string | null = null;
      for (let sIdx = targetLayer.strokes.length - 1; sIdx >= 0; sIdx--) {
        const st = targetLayer.strokes[sIdx];
        const hitDist = radius + st.strokeWidth / 2;

        // Check points
        for (const pt of st.points) {
          if (distanceBetween(stagePt, pt) <= hitDist) {
            hitStrokeId = st.id;
            break;
          }
        }
        if (hitStrokeId) break;

        // Check segments
        const limit = st.closed ? st.points.length : st.points.length - 1;
        for (let i = 0; i < limit; i++) {
          const a = st.points[i];
          const b = st.points[(i + 1) % st.points.length];
          if (distancePointToSegment(stagePt, a, b).distance <= hitDist) {
            hitStrokeId = st.id;
            break;
          }
        }
        if (hitStrokeId) break;

        // Check filled interior
        if (st.fillColor && st.points.length >= 3 && isPointInPolygon(stagePt, st.points)) {
          hitStrokeId = st.id;
          break;
        }
      }

      if (!hitStrokeId) return false;

      if (recordUndo) {
        pushUndoSnapshot();
      }
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.map((layer) =>
          layer.id === targetLayer.id
            ? { ...layer, strokes: layer.strokes.filter((s) => s.id !== hitStrokeId) }
            : layer
        ),
      }));
      if (selectionRef.current?.strokeId === hitStrokeId) {
        setSelection(null);
      }
      return true;
    },
    [getWritableLayer, pushUndoSnapshot]
  );

  const fillAt = useCallback(
    (stagePt: StagePoint): boolean => {
      const targetLayer = getWritableLayer();
      if (!targetLayer) return false;

      const hitTolerance = 14 / Math.max(0.25, zoomRef.current);
      // Search top-to-bottom on active layer for a closed polygon or stroke hit
      let targetStrokeId: string | null = null;
      for (let sIdx = targetLayer.strokes.length - 1; sIdx >= 0; sIdx--) {
        const st = targetLayer.strokes[sIdx];
        if (st.points.length >= 3 && isPointInPolygon(stagePt, st.points)) {
          targetStrokeId = st.id;
          break;
        }
        // Also allow tapping near the stroke border to fill it
        const limit = st.closed ? st.points.length : st.points.length - 1;
        for (let i = 0; i < limit; i++) {
          const res = distancePointToSegment(
            stagePt,
            st.points[i],
            st.points[(i + 1) % st.points.length]
          );
          if (res.distance <= hitTolerance + st.strokeWidth / 2) {
            targetStrokeId = st.id;
            break;
          }
        }
        if (targetStrokeId) break;
      }

      if (targetStrokeId) {
        pushUndoSnapshot();
        setCharacter((prev) => ({
          ...prev,
          updatedAt: new Date().toISOString(),
          layers: prev.layers.map((layer) =>
            layer.id !== targetLayer.id
              ? layer
              : {
                  ...layer,
                  strokes: layer.strokes.map((st) =>
                    st.id === targetStrokeId
                      ? {
                          ...st,
                          fillColor: activeColor,
                          closed: st.points.length >= 3 ? true : st.closed,
                        }
                      : st
                  ),
                }
          ),
        }));
        return true;
      }

      // If tapped outside any shape on the artboard, fill stage background color
      const char = characterRef.current;
      if (
        stagePt.x >= 0 &&
        stagePt.y >= 0 &&
        stagePt.x <= char.width &&
        stagePt.y <= char.height
      ) {
        pushUndoSnapshot();
        setCharacter((prev) => ({
          ...prev,
          backgroundColor: activeColor,
          updatedAt: new Date().toISOString(),
        }));
        return true;
      }

      return false;
    },
    [activeColor, getWritableLayer, pushUndoSnapshot]
  );

  const eyedropAt = useCallback((stagePt: StagePoint): string | null => {
    const char = characterRef.current;
    const hitTolerance = 12 / Math.max(0.25, zoomRef.current);

    for (let lIdx = char.layers.length - 1; lIdx >= 0; lIdx--) {
      const layer = char.layers[lIdx];
      if (!layer.visible) continue;
      for (let sIdx = layer.strokes.length - 1; sIdx >= 0; sIdx--) {
        const st = layer.strokes[sIdx];
        const limit = st.closed ? st.points.length : st.points.length - 1;
        for (let i = 0; i < limit; i++) {
          const res = distancePointToSegment(
            stagePt,
            st.points[i],
            st.points[(i + 1) % st.points.length]
          );
          if (res.distance <= hitTolerance + st.strokeWidth / 2) {
            setActiveColor(st.color);
            return st.color;
          }
        }
        if (st.points.length === 1 && distanceBetween(stagePt, st.points[0]) <= hitTolerance + st.strokeWidth) {
          setActiveColor(st.color);
          return st.color;
        }
        if (st.fillColor && st.points.length >= 3 && isPointInPolygon(stagePt, st.points)) {
          setActiveColor(st.fillColor);
          return st.fillColor;
        }
      }
    }

    if (
      stagePt.x >= 0 &&
      stagePt.y >= 0 &&
      stagePt.x <= char.width &&
      stagePt.y <= char.height
    ) {
      setActiveColor(char.backgroundColor);
      return char.backgroundColor;
    }
    return null;
  }, []);

  // BUG FIX #1: SELECT tapping a point or stroke selects it; dragging moves it.
  const selectAt = useCallback((stagePt: StagePoint): SelectionTarget | null => {
    const char = characterRef.current;
    const pointHitRadius = 15 / Math.max(0.25, zoomRef.current);
    const strokeHitRadius = 12 / Math.max(0.25, zoomRef.current);

    // Search active layer first, then other visible layers top-to-bottom
    const orderedLayers = [...char.layers].reverse();
    orderedLayers.sort((a, b) =>
      a.id === activeLayerIdRef.current ? -1 : b.id === activeLayerIdRef.current ? 1 : 0
    );

    // Pass 1: Point hit test (prioritized so points are always easy to grab)
    for (const layer of orderedLayers) {
      if (!layer.visible) continue;
      for (let sIdx = layer.strokes.length - 1; sIdx >= 0; sIdx--) {
        const st = layer.strokes[sIdx];
        for (let pIdx = st.points.length - 1; pIdx >= 0; pIdx--) {
          const pt = st.points[pIdx];
          if (distanceBetween(stagePt, pt) <= pointHitRadius) {
            const target: SelectionTarget = {
              layerId: layer.id,
              strokeId: st.id,
              pointId: pt.id,
            };
            setActiveLayerId(layer.id);
            setSelection(target);
            return target;
          }
        }
      }
    }

    // Pass 2: Stroke segment / fill interior hit test
    for (const layer of orderedLayers) {
      if (!layer.visible) continue;
      for (let sIdx = layer.strokes.length - 1; sIdx >= 0; sIdx--) {
        const st = layer.strokes[sIdx];
        const limit = st.closed ? st.points.length : st.points.length - 1;
        for (let i = 0; i < limit; i++) {
          const res = distancePointToSegment(
            stagePt,
            st.points[i],
            st.points[(i + 1) % st.points.length]
          );
          if (res.distance <= strokeHitRadius + st.strokeWidth / 2) {
            const target: SelectionTarget = {
              layerId: layer.id,
              strokeId: st.id,
              pointId: null,
            };
            setActiveLayerId(layer.id);
            setSelection(target);
            return target;
          }
        }
        if (st.fillColor && st.points.length >= 3 && isPointInPolygon(stagePt, st.points)) {
          const target: SelectionTarget = {
            layerId: layer.id,
            strokeId: st.id,
            pointId: null,
          };
          setActiveLayerId(layer.id);
          setSelection(target);
          return target;
        }
      }
    }

    setSelection(null);
    return null;
  }, []);

  const clearSelection = useCallback(() => {
    setSelection(null);
  }, []);

  const moveSelectedPoint = useCallback((targetPt: StagePoint) => {
    const sel = selectionRef.current;
    if (!sel || !sel.pointId) return;

    setCharacter((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      layers: prev.layers.map((layer) =>
        layer.id !== sel.layerId
          ? layer
          : {
              ...layer,
              strokes: layer.strokes.map((st) =>
                st.id !== sel.strokeId
                  ? st
                  : {
                      ...st,
                      points: st.points.map((pt) =>
                        pt.id === sel.pointId ? { ...pt, x: targetPt.x, y: targetPt.y } : pt
                      ),
                    }
              ),
            }
      ),
    }));
  }, []);

  const moveSelectedStrokeBy = useCallback((dx: number, dy: number) => {
    const sel = selectionRef.current;
    if (!sel) return;

    setCharacter((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      layers: prev.layers.map((layer) =>
        layer.id !== sel.layerId
          ? layer
          : {
              ...layer,
              strokes: layer.strokes.map((st) =>
                st.id !== sel.strokeId
                  ? st
                  : {
                      ...st,
                      points: st.points.map((pt) => ({
                        ...pt,
                        x: pt.x + dx,
                        y: pt.y + dy,
                      })),
                    }
              ),
            }
      ),
    }));
  }, []);

  const deleteSelection = useCallback(() => {
    const sel = selectionRef.current;
    if (!sel) return;
    pushUndoSnapshot();

    setCharacter((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      layers: prev.layers.map((layer) => {
        if (layer.id !== sel.layerId) return layer;
        if (!sel.pointId) {
          return {
            ...layer,
            strokes: layer.strokes.filter((st) => st.id !== sel.strokeId),
          };
        }
        return {
          ...layer,
          strokes: layer.strokes
            .map((st) => {
              if (st.id !== sel.strokeId) return st;
              const remaining = st.points.filter((pt) => pt.id !== sel.pointId);
              return remaining.length === 0 ? null : { ...st, points: remaining };
            })
            .filter((st): st is VectorStroke => st !== null),
        };
      }),
    }));
    setSelection(null);
  }, [pushUndoSnapshot]);

  const simplifySelectedStroke = useCallback(() => {
    const sel = selectionRef.current;
    if (!sel) return;
    pushUndoSnapshot();
    setCharacter((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      layers: prev.layers.map((layer) => {
        if (layer.id !== sel.layerId) return layer;
        return {
          ...layer,
          strokes: layer.strokes.map((st) => {
            if (st.id !== sel.strokeId || st.points.length <= 3) return st;
            const reduced = simplifyVectorPoints(st.points, 10);
            return { ...st, points: reduced };
          }),
        };
      }),
    }));
    setSelection((prev) => (prev ? { ...prev, pointId: null } : null));
  }, [pushUndoSnapshot]);

  const commitShape = useCallback(
    (start: StagePoint, end: StagePoint) => {
      if (distanceBetween(start, end) < 4) return;
      if (activeShape === 'RECTANGLE') {
        addStroke({
          points: createRectanglePoints(start, end),
          color: activeColor,
          fillColor: shapeFillEnabled ? activeColor : null,
          strokeWidth: brushSize,
          closed: true,
          shapeKind: 'rectangle',
        });
      } else if (activeShape === 'CIRCLE') {
        addStroke({
          points: createCirclePoints(start, end),
          color: activeColor,
          fillColor: shapeFillEnabled ? activeColor : null,
          strokeWidth: brushSize,
          closed: true,
          shapeKind: 'circle',
        });
      } else {
        addStroke({
          points: createLinePoints(start, end),
          color: activeColor,
          fillColor: null,
          strokeWidth: brushSize,
          closed: false,
          shapeKind: 'line',
        });
      }
    },
    [activeColor, activeShape, addStroke, brushSize, shapeFillEnabled]
  );

  // Layer management
  const addLayer = useCallback(() => {
    pushUndoSnapshot();
    const newId = generateId('layer');
    setCharacter((prev) => {
      const nextNum = prev.layers.length + 1;
      const newLayer: Layer = {
        id: newId,
        name: `Layer ${nextNum}`,
        visible: true,
        opacity: 1,
        strokes: [],
      };
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: [newLayer, ...prev.layers],
      };
    });
    setActiveLayerId(newId);
  }, [pushUndoSnapshot]);

  const deleteLayer = useCallback(
    (layerId: string) => {
      if (characterRef.current.layers.length <= 1) {
        showToast('At least one layer is required.');
        return;
      }
      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.filter((l) => l.id !== layerId),
      }));
      if (selectionRef.current?.layerId === layerId) {
        setSelection(null);
      }
    },
    [pushUndoSnapshot, showToast]
  );

  const renameLayer = useCallback(
    (layerId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.map((l) => (l.id === layerId ? { ...l, name: trimmed } : l)),
      }));
    },
    [pushUndoSnapshot]
  );

  const toggleLayerVisibility = useCallback(
    (layerId: string) => {
      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.map((l) => (l.id === layerId ? { ...l, visible: !l.visible } : l)),
      }));
    },
    [pushUndoSnapshot]
  );

  const reorderLayer = useCallback(
    (layerId: string, direction: 'up' | 'down') => {
      const layers = characterRef.current.layers;
      const idx = layers.findIndex((l) => l.id === layerId);
      if (idx === -1) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= layers.length) return;

      pushUndoSnapshot();
      setCharacter((prev) => {
        const next = [...prev.layers];
        const [moved] = next.splice(idx, 1);
        next.splice(targetIdx, 0, moved);
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          layers: next,
        };
      });
    },
    [pushUndoSnapshot]
  );

  const setCharacterName = useCallback((name: string) => {
    setCharacter((prev) => ({
      ...prev,
      name: name || 'Untitled Character',
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const saveMohoFile = useCallback(() => {
    downloadMohoFile(characterRef.current);
    showToast(`Saved ${characterRef.current.name}.moho`);
  }, [showToast]);

  const openMohoFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const loaded = parseMohoFile(text);
        pushUndoSnapshot();
        setCharacter(loaded);
        setActiveLayerId(loaded.layers[0]?.id ?? '');
        setSelection(null);
        showToast(`Opened ${file.name}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to open .moho file.');
      }
    },
    [pushUndoSnapshot, showToast]
  );

  const newDocument = useCallback(() => {
    pushUndoSnapshot();
    const fresh = createDefaultCharacter();
    setCharacter(fresh);
    setActiveLayerId(fresh.layers[0]?.id ?? '');
    setSelection(null);
    showToast('Created new Moho Draw canvas');
  }, [pushUndoSnapshot, showToast]);

  return {
    character,
    activeLayerId,
    activeTool,
    activeShape,
    activeColor,
    shapeFillEnabled,
    brushSize,
    selection,
    zoom,
    panOffset,
    canUndo: pastRef.current.length > 0,
    canRedo: futureRef.current.length > 0,
    toastMessage,

    setActiveTool,
    setActiveShape,
    setActiveColor,
    setShapeFillEnabled,
    setBrushSize,
    setActiveLayerId,
    setCharacterName,
    setZoom,
    setPanOffset,
    zoomByFactor,
    resetView,

    undo,
    redo,
    pushUndoSnapshot,

    addStroke,
    addPoint,
    eraseAt,
    fillAt,
    eyedropAt,
    selectAt,
    clearSelection,
    moveSelectedPoint,
    moveSelectedStrokeBy,
    deleteSelection,
    simplifySelectedStroke,
    commitShape,

    addLayer,
    deleteLayer,
    renameLayer,
    toggleLayerVisibility,
    reorderLayer,

    saveMohoFile,
    openMohoFile,
    newDocument,
    dismissToast: () => setToastMessage(null),
  };
}
