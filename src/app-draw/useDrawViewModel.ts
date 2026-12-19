import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Character,
  DrawTool,
  Layer,
  ReferenceTransform,
  SelectionTarget,
  ShapeKind,
  StagePoint,
  VectorPoint,
  VectorStroke,
  createBlankCharacter,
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

interface HistoryEntry {
  character: Character;
  label: string;
}

function cloneCharacter(char: Character): Character {
  return JSON.parse(JSON.stringify(char)) as Character;
}

function loadInitialCharacter(): Character {
  if (typeof window !== 'undefined') {
    try {
      const shared = window.localStorage.getItem(STUDIO_SHARED_KEY);
      if (shared) return parseMohoFile(shared);
      const saved = window.localStorage.getItem(AUTOSAVE_KEY);
      if (saved) return parseMohoFile(saved);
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
  pushUndoSnapshot: (snapshot?: Character, label?: string) => void;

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
  toggleLayerLock: (layerId: string) => void;
  reorderLayer: (layerId: string, direction: 'up' | 'down') => void;
  moveLayerToExtreme: (layerId: string, where: 'front' | 'back') => void;
  updateLayerProps: (layerId: string, patch: Partial<Layer>, recordUndo?: boolean, label?: string) => void;

  importReferencePicture: (file: File, placement?: 'top' | 'bottom') => Promise<void>;
  flipReferenceLayer: (layerId: string, axis: 'x' | 'y') => void;
  updateReferenceTransform: (layerId: string, transform: Partial<ReferenceTransform>) => void;

  copyStyle: () => void;
  pasteStyle: () => void;
  resetStyle: () => void;

  saveMohoFile: () => void;
  openMohoFile: (file: File) => Promise<void>;
  newDocument: () => void;
  loadStarterScene: () => void;
  dismissToast: () => void;
}

export function useDrawViewModel(): DrawViewModel {
  const [character, setCharacter] = useState<Character>(() => loadInitialCharacter());
  const [activeLayerId, setActiveLayerId] = useState<string>(() => {
    const initial = loadInitialCharacter();
    return initial.layers.find((l) => !l.locked)?.id ?? initial.layers[0]?.id ?? '';
  });
  const [activeTool, setActiveTool] = useState<DrawTool>('PEN');
  const [activeShape, setActiveShape] = useState<ShapeKind>('RECTANGLE');
  const [activeColor, setActiveColorState] = useState<string>('#10B981');
  const [shapeFillEnabled, setShapeFillEnabled] = useState<boolean>(true);
  const [brushSize, setBrushSize] = useState<number>(6);
  const [selection, setSelection] = useState<SelectionTarget | null>(null);
  const [zoom, setZoomState] = useState<number>(0.72);
  const [panOffset, setPanOffset] = useState<StagePoint>({ x: 0, y: 0 });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const copiedStyleRef = useRef<{ color: string; brushSize: number; fillEnabled: boolean } | null>(null);
  const pastRef = useRef<HistoryEntry[]>([]);
  const futureRef = useRef<HistoryEntry[]>([]);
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
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!character.layers.some((l) => l.id === activeLayerId)) {
      setActiveLayerId(character.layers[0]?.id ?? '');
    }
  }, [character.layers, activeLayerId]);

  useEffect(() => {
    try {
      const payload = JSON.stringify({ format: 'moho-draw-v1', version: 3, character });
      window.localStorage.setItem(AUTOSAVE_KEY, payload);
      window.localStorage.setItem(STUDIO_SHARED_KEY, payload);
    } catch {
      // Ignore quota exceeded on huge reference images
    }
  }, [character]);

  const pushUndoSnapshot = useCallback((snapshot?: Character, label = 'Edit') => {
    const snap = cloneCharacter(snapshot ?? characterRef.current);
    pastRef.current = [...pastRef.current.slice(-(MAX_HISTORY - 1)), { character: snap, label }];
    futureRef.current = [];
    setHistoryTick((t) => t + 1);
  }, []);

  const undo = useCallback(() => {
    const past = pastRef.current;
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    pastRef.current = past.slice(0, -1);
    futureRef.current = [
      { character: cloneCharacter(characterRef.current), label: previous.label },
      ...futureRef.current,
    ].slice(0, MAX_HISTORY);
    setCharacter(previous.character);
    setSelection(null);
    setHistoryTick((t) => t + 1);
    showToast(`Undone - ${previous.label}`);
  }, [showToast]);

  const redo = useCallback(() => {
    const future = futureRef.current;
    if (future.length === 0) return;
    const next = future[0];
    futureRef.current = future.slice(1);
    pastRef.current = [
      ...pastRef.current,
      { character: cloneCharacter(characterRef.current), label: next.label },
    ].slice(-MAX_HISTORY);
    setCharacter(next.character);
    setSelection(null);
    setHistoryTick((t) => t + 1);
    showToast(`Redone - ${next.label}`);
  }, [showToast]);

  const setActiveColor = useCallback((color: string) => {
    setActiveColorState(color);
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
    const pad = 48;
    const fitZoom = Math.max(
      0.18,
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
    if (active && active.kind === 'reference') {
      showToast('Select a Vector Layer to draw (not a Reference Picture).');
      return null;
    }
    if (active && active.locked) {
      showToast('Active layer is locked. Unlock it first.');
      return null;
    }
    if (active && active.visible) return active;
    if (active && !active.visible) {
      showToast('Active layer is hidden. Show it or pick a visible layer.');
      return null;
    }
    return layers.find((l) => l.visible && !l.locked && l.kind !== 'reference') ?? null;
  }, [showToast]);

  const addStroke = useCallback(
    (strokeInput: Omit<VectorStroke, 'id'>): string | null => {
      const targetLayer = getWritableLayer();
      if (!targetLayer) return null;
      pushUndoSnapshot(undefined, 'Stroke');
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

  const addPoint = useCallback(
    (currentStagePt: StagePoint) => {
      const targetLayer = getWritableLayer();
      if (!targetLayer) return;

      pushUndoSnapshot(undefined, 'Point Added');
      const newPt: VectorPoint = {
        id: generateId('pt'),
        x: currentStagePt.x,
        y: currentStagePt.y,
      };
      const hitThreshold = 20 / Math.max(0.25, zoomRef.current);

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

        for (const pt of st.points) {
          if (distanceBetween(stagePt, pt) <= hitDist) {
            hitStrokeId = st.id;
            break;
          }
        }
        if (hitStrokeId) break;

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

        if (st.fillColor && st.points.length >= 3 && isPointInPolygon(stagePt, st.points)) {
          hitStrokeId = st.id;
          break;
        }
      }

      if (!hitStrokeId) return false;
      if (recordUndo) pushUndoSnapshot(undefined, 'Erase');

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
      let targetStrokeId: string | null = null;
      for (let sIdx = targetLayer.strokes.length - 1; sIdx >= 0; sIdx--) {
        const st = targetLayer.strokes[sIdx];
        if (st.points.length >= 3 && isPointInPolygon(stagePt, st.points)) {
          targetStrokeId = st.id;
          break;
        }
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
        pushUndoSnapshot(undefined, 'Fill Color');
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

      const char = characterRef.current;
      if (
        stagePt.x >= 0 &&
        stagePt.y >= 0 &&
        stagePt.x <= char.width &&
        stagePt.y <= char.height
      ) {
        pushUndoSnapshot(undefined, 'Background Color');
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
      if (!layer.visible || layer.kind === 'reference') continue;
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
            setActiveColorState(st.color);
            return st.color;
          }
        }
        if (st.points.length === 1 && distanceBetween(stagePt, st.points[0]) <= hitTolerance + st.strokeWidth) {
          setActiveColorState(st.color);
          return st.color;
        }
        if (st.fillColor && st.points.length >= 3 && isPointInPolygon(stagePt, st.points)) {
          setActiveColorState(st.fillColor);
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
      setActiveColorState(char.backgroundColor);
      return char.backgroundColor;
    }
    return null;
  }, []);

  const selectAt = useCallback((stagePt: StagePoint): SelectionTarget | null => {
    const char = characterRef.current;
    const pointHitRadius = 16 / Math.max(0.25, zoomRef.current);
    const strokeHitRadius = 12 / Math.max(0.25, zoomRef.current);

    const orderedLayers = [...char.layers]
      .filter((l) => l.visible && !l.locked && l.kind !== 'reference')
      .reverse();
    orderedLayers.sort((a, b) =>
      a.id === activeLayerIdRef.current ? -1 : b.id === activeLayerIdRef.current ? 1 : 0
    );

    for (const layer of orderedLayers) {
      for (let sIdx = layer.strokes.length - 1; sIdx >= 0; sIdx--) {
        const st = layer.strokes[sIdx];
        for (let pIdx = st.points.length - 1; pIdx >= 0; pIdx--) {
          const pt = st.points[pIdx];
          if (distanceBetween(stagePt, pt) <= pointHitRadius) {
            const target: SelectionTarget = { layerId: layer.id, strokeId: st.id, pointId: pt.id };
            setActiveLayerId(layer.id);
            setSelection(target);
            return target;
          }
        }
      }
    }

    for (const layer of orderedLayers) {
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
            const target: SelectionTarget = { layerId: layer.id, strokeId: st.id, pointId: null };
            setActiveLayerId(layer.id);
            setSelection(target);
            return target;
          }
        }
        if (st.fillColor && st.points.length >= 3 && isPointInPolygon(stagePt, st.points)) {
          const target: SelectionTarget = { layerId: layer.id, strokeId: st.id, pointId: null };
          setActiveLayerId(layer.id);
          setSelection(target);
          return target;
        }
      }
    }

    setSelection(null);
    return null;
  }, []);

  const clearSelection = useCallback(() => setSelection(null), []);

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
                      points: st.points.map((pt) => ({ ...pt, x: pt.x + dx, y: pt.y + dy })),
                    }
              ),
            }
      ),
    }));
  }, []);

  const deleteSelection = useCallback(() => {
    const sel = selectionRef.current;
    if (!sel) return;
    pushUndoSnapshot(undefined, 'Delete Selection');
    setCharacter((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      layers: prev.layers.map((layer) => {
        if (layer.id !== sel.layerId) return layer;
        if (!sel.pointId) {
          return { ...layer, strokes: layer.strokes.filter((st) => st.id !== sel.strokeId) };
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
    pushUndoSnapshot(undefined, 'Simplify Points');
    setCharacter((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      layers: prev.layers.map((layer) => {
        if (layer.id !== sel.layerId) return layer;
        return {
          ...layer,
          strokes: layer.strokes.map((st) => {
            if (st.id !== sel.strokeId || st.points.length <= 3) return st;
            return { ...st, points: simplifyVectorPoints(st.points, 10) };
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

  const addLayer = useCallback(() => {
    pushUndoSnapshot(undefined, 'Add Layer');
    const newId = generateId('layer');
    setCharacter((prev) => {
      const nextNum = prev.layers.length + 1;
      const newLayer: Layer = {
        id: newId,
        name: `Layer ${nextNum}`,
        visible: true,
        opacity: 1,
        kind: 'vector',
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
      pushUndoSnapshot(undefined, 'Delete Layer');
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.filter((l) => l.id !== layerId),
      }));
      if (selectionRef.current?.layerId === layerId) setSelection(null);
    },
    [pushUndoSnapshot, showToast]
  );

  const renameLayer = useCallback(
    (layerId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      pushUndoSnapshot(undefined, 'Rename Layer');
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
      pushUndoSnapshot(undefined, 'Layer Visibility');
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.map((l) => (l.id === layerId ? { ...l, visible: !l.visible } : l)),
      }));
    },
    [pushUndoSnapshot]
  );

  const toggleLayerLock = useCallback(
    (layerId: string) => {
      pushUndoSnapshot(undefined, 'Layer Lock');
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.map((l) => (l.id === layerId ? { ...l, locked: !l.locked } : l)),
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
      pushUndoSnapshot(undefined, 'Layer Move');
      setCharacter((prev) => {
        const next = [...prev.layers];
        const [moved] = next.splice(idx, 1);
        next.splice(targetIdx, 0, moved);
        return { ...prev, updatedAt: new Date().toISOString(), layers: next };
      });
    },
    [pushUndoSnapshot]
  );

  const moveLayerToExtreme = useCallback(
    (layerId: string, where: 'front' | 'back') => {
      pushUndoSnapshot(undefined, where === 'front' ? 'Bring to Front' : 'Send to Back');
      setCharacter((prev) => {
        const target = prev.layers.find((l) => l.id === layerId);
        if (!target) return prev;
        const rest = prev.layers.filter((l) => l.id !== layerId);
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          layers: where === 'front' ? [target, ...rest] : [...rest, target],
        };
      });
    },
    [pushUndoSnapshot]
  );

  const updateLayerProps = useCallback(
    (layerId: string, patch: Partial<Layer>, recordUndo = true, label = 'Layer Properties') => {
      if (recordUndo) pushUndoSnapshot(undefined, label);
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.map((l) => (l.id === layerId ? { ...l, ...patch } : l)),
      }));
    },
    [pushUndoSnapshot]
  );

  const importReferencePicture = useCallback(
    async (file: File, placement: 'top' | 'bottom' = 'top') => {
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Failed to read image'));
          reader.readAsDataURL(file);
        });

        const dims = await new Promise<{ w: number; h: number }>((resolve) => {
          const img = new Image();
          img.onload = () => resolve({ w: img.naturalWidth || 600, h: img.naturalHeight || 600 });
          img.onerror = () => resolve({ w: 600, h: 600 });
          img.src = dataUrl;
        });

        const char = characterRef.current;
        const maxFit = Math.min((char.width * 0.72) / dims.w, (char.height * 0.72) / dims.h, 1.5);
        const refLayer: Layer = {
          id: generateId('ref'),
          name: `Ref: ${file.name.replace(/\.[^.]+$/, '')}`,
          visible: true,
          opacity: 0.5,
          locked: false, // Unlocked initially so user can position it with Select tool
          kind: 'reference',
          strokes: [],
          referenceImageDataUrl: dataUrl,
          referenceWidth: dims.w,
          referenceHeight: dims.h,
          referenceTransform: {
            x: char.width / 2,
            y: char.height / 2,
            scaleX: maxFit,
            scaleY: maxFit,
            rotation: 0,
            flipX: false,
            flipY: false,
          },
        };

        pushUndoSnapshot(undefined, 'Import Reference');
        setCharacter((prev) => ({
          ...prev,
          updatedAt: new Date().toISOString(),
          layers:
            placement === 'bottom'
              ? [...prev.layers, refLayer]
              : [refLayer, ...prev.layers],
        }));
        setActiveLayerId(refLayer.id);
        setActiveTool('SELECT');
        showToast('Reference Picture imported. Drag, resize, or rotate with Select.');
      } catch {
        showToast('Could not load Reference Picture.');
      }
    },
    [pushUndoSnapshot, showToast]
  );

  const flipReferenceLayer = useCallback(
    (layerId: string, axis: 'x' | 'y') => {
      pushUndoSnapshot(undefined, 'Flip Reference');
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.map((l) => {
          if (l.id !== layerId || !l.referenceTransform) return l;
          return {
            ...l,
            referenceTransform: {
              ...l.referenceTransform,
              flipX: axis === 'x' ? !l.referenceTransform.flipX : l.referenceTransform.flipX,
              flipY: axis === 'y' ? !l.referenceTransform.flipY : l.referenceTransform.flipY,
            },
          };
        }),
      }));
    },
    [pushUndoSnapshot]
  );

  const updateReferenceTransform = useCallback(
    (layerId: string, transform: Partial<ReferenceTransform>) => {
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.map((l) => {
          if (l.id !== layerId || !l.referenceTransform) return l;
          return {
            ...l,
            referenceTransform: { ...l.referenceTransform, ...transform },
          };
        }),
      }));
    },
    []
  );

  const copyStyle = useCallback(() => {
    copiedStyleRef.current = { color: activeColor, brushSize, fillEnabled: shapeFillEnabled };
    showToast('Copied current Style');
  }, [activeColor, brushSize, shapeFillEnabled, showToast]);

  const pasteStyle = useCallback(() => {
    const s = copiedStyleRef.current;
    if (!s) {
      showToast('Copy a Style first.');
      return;
    }
    setActiveColorState(s.color);
    setBrushSize(s.brushSize);
    setShapeFillEnabled(s.fillEnabled);
    const sel = selectionRef.current;
    if (sel) {
      pushUndoSnapshot(undefined, 'Paste Style');
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.map((l) =>
          l.id !== sel.layerId
            ? l
            : {
                ...l,
                strokes: l.strokes.map((st) =>
                  st.id === sel.strokeId
                    ? {
                        ...st,
                        color: s.color,
                        strokeWidth: s.brushSize,
                        fillColor: s.fillEnabled && st.closed ? s.color : st.fillColor,
                      }
                    : st
                ),
              }
        ),
      }));
    }
    showToast('Pasted Style');
  }, [pushUndoSnapshot, showToast]);

  const resetStyle = useCallback(() => {
    setActiveColorState('#18181B');
    setBrushSize(4);
    setShapeFillEnabled(false);
    showToast('Style reset to default');
  }, [showToast]);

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
        pushUndoSnapshot(undefined, 'Open File');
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
    pushUndoSnapshot(undefined, 'New Canvas');
    const fresh = createBlankCharacter('New Scene');
    setCharacter(fresh);
    setActiveLayerId(fresh.layers[0]?.id ?? '');
    setSelection(null);
    showToast('Created blank vector canvas');
  }, [pushUndoSnapshot, showToast]);

  const loadStarterScene = useCallback(() => {
    pushUndoSnapshot(undefined, 'Load Dragon Rig');
    const dragon = createDefaultCharacter();
    setCharacter(dragon);
    setActiveLayerId(dragon.layers.find((l) => l.name === 'Head & Snout')?.id ?? dragon.layers[0]?.id ?? '');
    setSelection(null);
    showToast('Loaded Kodo Dragon starter rig');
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
    toggleLayerLock,
    reorderLayer,
    moveLayerToExtreme,
    updateLayerProps,

    importReferencePicture,
    flipReferenceLayer,
    updateReferenceTransform,

    copyStyle,
    pasteStyle,
    resetStyle,

    saveMohoFile,
    openMohoFile,
    newDocument,
    loadStarterScene,
    dismissToast: () => setToastMessage(null),
  };
}
