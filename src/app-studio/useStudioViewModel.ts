import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioTrack,
  BindPointsHelper,
  Bone,
  BoneHierarchy,
  BoneKeyframe,
  BoneSwitchHelper,
  Character,
  DEFAULT_BONE_COLOR,
  KeyframeEasing,
  Layer,
  ShapeKind,
  StagePoint,
  SwitchGroup,
  SwitchGroupHelper,
  SwitchKeyframe,
  VectorPoint,
  VectorStroke,
  createBlankCharacter,
  createBoneFromEndpoints,
  createCirclePoints,
  createHumanDemoCharacter,
  createHumanoidSkeleton,
  createLinePoints,
  createRectanglePoints,
  createStarterDragonCharacter,
  distanceBetween,
  distancePointToBone,
  distancePointToSegment,
  downloadMohoFile,
  evaluateBonesAtFrame,
  generateAutoLipSyncKeyframes,
  generateId,
  getBoneTip,
  isPointInPolygon,
  parseMohoFile,
  serializeMohoFile,
  simplifyVectorPoints,
  transformPointByBone,
} from '../shared-core';
import { StudioToolId } from './studioTools';

export interface SelectedPointRef {
  layerId: string;
  strokeId: string;
  pointId: string;
}

export type PointSelectMode = 'single' | 'multi' | 'box';

const STUDIO_SHARED_KEY = 'moho_studio_shared_v1';
const MAX_HISTORY = 60;

interface HistoryEntry {
  character: Character;
  label: string;
}

interface CopiedStyle {
  strokeColor: string;
  fillColor: string;
  fillEnabled: boolean;
  strokeWidth: number;
}

function cloneCharacter(c: Character): Character {
  return JSON.parse(JSON.stringify(c)) as Character;
}

function countTotalStrokes(c: Character): number {
  return c.layers.reduce((sum, l) => sum + (l.strokes?.length ?? 0), 0);
}

function loadInitialCharacter(): Character {
  if (typeof window === 'undefined') return createStarterDragonCharacter();
  try {
    const raw = window.localStorage.getItem(STUDIO_SHARED_KEY);
    if (raw) {
      const parsed = parseMohoFile(raw);
      const hasArtwork =
        countTotalStrokes(parsed) > 0 ||
        (parsed.bones?.length ?? 0) > 0 ||
        parsed.layers.some((l) => l.kind === 'reference');
      if (hasArtwork) {
        return parsed;
      }
    }
  } catch {
    // Fall back to starter dragon rig
  }
  return createStarterDragonCharacter();
}

export function useStudioViewModel() {
  const [character, setCharacter] = useState<Character>(loadInitialCharacter);
  const [activeLayerId, setActiveLayerId] = useState<string>(() => {
    const initial = loadInitialCharacter();
    return initial.layers.find((l) => l.name === 'spines')?.id ?? initial.layers.find((l) => l.id !== 'layer_backdrop')?.id ?? initial.layers[0]?.id ?? '';
  });
  const [activeTool, setActiveTool] = useState<StudioToolId>('MANIPULATE_BONES');
  const [shapeKind, setShapeKind] = useState<ShapeKind>('CIRCLE');
  const [selectedBoneId, setSelectedBoneId] = useState<string | null>(() => {
    const initial = loadInitialCharacter();
    return initial.bones?.[1]?.id ?? initial.bones?.[0]?.id ?? null;
  });
  const [selectedPoints, setSelectedPoints] = useState<SelectedPointRef[]>([]);
  const [selectMode, setSelectMode] = useState<PointSelectMode>('box');
  const [selectedShape, setSelectedShape] = useState<{ layerId: string; strokeId: string } | null>(null);
  const [selectedKeyframe, setSelectedKeyframe] = useState<{ type: 'bone' | 'switch'; frame: number; id: string } | null>(null);

  const selectedPoint = selectedPoints[0] ?? null;
  const setSelectedPoint = useCallback((ref: SelectedPointRef | null) => {
    setSelectedPoints(ref ? [ref] : []);
  }, []);

  // Style panel state
  const [strokeColor, setStrokeColor] = useState('#064E3B');
  const [fillColor, setFillColor] = useState('#0E9F6E');
  const [fillEnabled, setFillEnabled] = useState(true);
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [copiedStyle, setCopiedStyle] = useState<CopiedStyle | null>(null);
  const [styleAdvanced, setStyleAdvanced] = useState(false);
  const [checkerSelection, setCheckerSelection] = useState(false);

  // Bone options
  const [linkBones, setLinkBones] = useState(true);
  const [showBones, setShowBones] = useState(true);
  const [showVectors, setShowVectors] = useState(true);

  // Timeline & playback state
  const [currentFrame, setCurrentFrame] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [onionSkinEnabled, setOnionSkinEnabled] = useState(false);
  const [relativeOnions, setRelativeOnions] = useState(false);
  const [selectedLayerOnly, setSelectedLayerOnly] = useState(false);
  const [defaultEasing, setDefaultEasing] = useState<KeyframeEasing>('linear');

  // Viewport transform
  const [zoom, setZoom] = useState(0.92);
  const [pan, setPan] = useState<StagePoint>({ x: 0, y: 0 });

  // History (60 steps with action labels)
  const [past, setPast] = useState<HistoryEntry[]>([]);
  const [future, setFuture] = useState<HistoryEntry[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const characterRef = useRef(character);
  characterRef.current = character;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Persist to shared localStorage key
  useEffect(() => {
    try {
      const payload = serializeMohoFile(character);
      window.localStorage.setItem(STUDIO_SHARED_KEY, payload);
    } catch {
      // Ignore quota errors
    }
  }, [character]);

  // Keep active layer valid
  useEffect(() => {
    if (!character.layers.some((l) => l.id === activeLayerId)) {
      const fallback = character.layers.find((l) => l.id !== 'layer_backdrop') ?? character.layers[0];
      if (fallback) setActiveLayerId(fallback.id);
    }
  }, [character.layers, activeLayerId]);

  const fps = character.fps ?? 24;
  const totalFrames = character.totalFrames ?? 96;
  const restBones = useMemo(() => character.bones ?? [], [character.bones]);
  const boneKeyframes = useMemo(() => character.boneKeyframes ?? [], [character.boneKeyframes]);
  const switchGroups = useMemo(() => character.switchGroups ?? [], [character.switchGroups]);
  const switchKeyframes = useMemo(() => character.switchKeyframes ?? [], [character.switchKeyframes]);

  // Live evaluated bones at current frame (full FK chain)
  const posedBones = useMemo(
    () => evaluateBonesAtFrame(restBones, boneKeyframes, currentFrame),
    [restBones, boneKeyframes, currentFrame]
  );

  // Switch indices at current frame (including Smart Bone / bone-switches control for head turns, blinks, walk cycles)
  const switchIndices = useMemo(() => {
    const baseIndices = SwitchGroupHelper.evaluateSwitchIndicesAtFrame(
      switchGroups,
      switchKeyframes,
      currentFrame
    );
    const boneSwitches = character.boneSwitches ?? {};
    for (const [boneId, sgId] of Object.entries(boneSwitches)) {
      const bone = posedBones.find((b) => b.id === boneId);
      const restB = restBones.find((b) => b.id === boneId);
      const group = switchGroups.find((sg) => sg.id === sgId);
      if (bone && restB && group && group.layers.length > 0) {
        baseIndices[sgId] = SwitchGroupHelper.computeLayerIndexFromBone(bone, restB, group.layers.length);
      }
    }
    return baseIndices;
  }, [switchGroups, switchKeyframes, currentFrame, character.boneSwitches, posedBones, restBones]);

  const activeLayer = useMemo(
    () => character.layers.find((l) => l.id === activeLayerId) ?? null,
    [character.layers, activeLayerId]
  );

  const selectedBone = useMemo(
    () => (selectedBoneId ? posedBones.find((b) => b.id === selectedBoneId) ?? restBones.find((b) => b.id === selectedBoneId) ?? null : null),
    [posedBones, restBones, selectedBoneId]
  );

  const selectedRestBone = useMemo(
    () => (selectedBoneId ? restBones.find((b) => b.id === selectedBoneId) ?? null : null),
    [restBones, selectedBoneId]
  );

  // Snapshot helper before mutating
  const commitChange = useCallback(
    (label: string, updater: (prev: Character) => Character) => {
      setCharacter((prev) => {
        const snapshot = cloneCharacter(prev);
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), { character: snapshot, label }]);
        setFuture([]);
        return updater(prev);
      });
    },
    []
  );

  const pushSnapshotOnly = useCallback((label: string) => {
    const snapshot = cloneCharacter(characterRef.current);
    setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), { character: snapshot, label }]);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const entry = prevPast[prevPast.length - 1];
      setFuture((f) => [{ character: cloneCharacter(characterRef.current), label: entry.label }, ...f.slice(0, MAX_HISTORY - 1)]);
      setCharacter(entry.character);
      showToast(`Undone - ${entry.label}`);
      return prevPast.slice(0, -1);
    });
  }, [showToast]);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const entry = prevFuture[0];
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), { character: cloneCharacter(characterRef.current), label: entry.label }]);
      setCharacter(entry.character);
      showToast(`Redone - ${entry.label}`);
      return prevFuture.slice(1);
    });
  }, [showToast]);

  // Playback loop synced with audio
  useEffect(() => {
    if (!isPlaying) {
      audioRef.current?.pause();
      return;
    }

    if (character.audioTrack?.audioDataUrl && !character.audioTrack.muted) {
      try {
        if (!audioRef.current || audioRef.current.src !== character.audioTrack.audioDataUrl) {
          audioRef.current = new Audio(character.audioTrack.audioDataUrl);
        }
        audioRef.current.volume = character.audioTrack.volume ?? 1;
        audioRef.current.currentTime = Math.max(0, (currentFrame - character.audioTrack.startFrame) / fps);
        audioRef.current.play().catch(() => {});
      } catch {
        // Ignore audio autoplay restrictions
      }
    }

    const intervalMs = 1000 / Math.max(6, fps);
    const timer = window.setInterval(() => {
      setCurrentFrame((prev) => {
        if (prev + 1 > totalFrames) {
          if (loopEnabled) return 0;
          setIsPlaying(false);
          return totalFrames;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
      audioRef.current?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, fps, totalFrames, loopEnabled]);

  // --- DRAWING ACTIONS ---
  const addStroke = useCallback(
    (stroke: Omit<VectorStroke, 'id'>) => {
      const target = activeLayer;
      if (!target || target.locked || target.kind === 'reference') {
        showToast('Select an unlocked vector layer to draw');
        return;
      }
      commitChange('Stroke Drawn', (prev) => ({
        ...prev,
        layers: prev.layers.map((l) =>
          l.id === target.id
            ? { ...l, strokes: [...l.strokes, { ...stroke, id: generateId('st') }] }
            : l
        ),
      }));
    },
    [activeLayer, commitChange, showToast]
  );

  const eraseAtPoint = useCallback(
    (pt: StagePoint, radius = 22) => {
      const target = activeLayer;
      if (!target || target.locked || target.kind === 'reference') return;
      const hit = target.strokes.find((st) =>
        st.points.some((p, i) => {
          if (distanceBetween(p, pt) <= radius) return true;
          if (i < st.points.length - 1) {
            return distancePointToSegment(pt, p, st.points[i + 1]).distance <= radius;
          }
          return false;
        })
      );
      if (!hit) return;
      commitChange('Stroke Erased', (prev) => ({
        ...prev,
        layers: prev.layers.map((l) =>
          l.id === target.id ? { ...l, strokes: l.strokes.filter((s) => s.id !== hit.id) } : l
        ),
      }));
    },
    [activeLayer, commitChange]
  );

  const fillShapeAtPoint = useCallback(
    (pt: StagePoint, toggleOnly = false) => {
      for (let i = 0; i < character.layers.length; i++) {
        const layer = character.layers[i];
        if (!layer.visible || layer.kind === 'reference') continue;
        for (let s = layer.strokes.length - 1; s >= 0; s--) {
          const st = layer.strokes[s];
          if (st.points.length < 3) continue;
          if (isPointInPolygon(pt, st.points)) {
            if (toggleOnly) {
              commitChange('Toggle Fill', (prev) => ({
                ...prev,
                layers: prev.layers.map((l) =>
                  l.id === layer.id
                    ? {
                        ...l,
                        strokes: l.strokes.map((x) =>
                          x.id === st.id ? { ...x, fillColor: x.fillColor ? null : fillColor } : x
                        ),
                      }
                    : l
                ),
              }));
            } else {
              commitChange('Fill Shape', (prev) => ({
                ...prev,
                layers: prev.layers.map((l) =>
                  l.id === layer.id
                    ? {
                        ...l,
                        strokes: l.strokes.map((x) =>
                          x.id === st.id ? { ...x, closed: true, fillColor } : x
                        ),
                      }
                    : l
                ),
              }));
            }
            return true;
          }
        }
      }
      return false;
    },
    [character.layers, commitChange, fillColor]
  );

  const deleteShapeAtPoint = useCallback(
    (pt: StagePoint) => {
      for (const layer of character.layers) {
        if (!layer.visible || layer.locked || layer.kind === 'reference') continue;
        for (let s = layer.strokes.length - 1; s >= 0; s--) {
          const st = layer.strokes[s];
          const hitEdge = st.points.some((p, i) =>
            distanceBetween(p, pt) < 16 ||
            (i < st.points.length - 1 && distancePointToSegment(pt, p, st.points[i + 1]).distance < 16)
          );
          const hitInside = st.closed && st.points.length >= 3 && isPointInPolygon(pt, st.points);
          if (hitEdge || hitInside) {
            commitChange('Delete Shape', (prev) => ({
              ...prev,
              layers: prev.layers.map((l) =>
                l.id === layer.id ? { ...l, strokes: l.strokes.filter((x) => x.id !== st.id) } : l
              ),
            }));
            return true;
          }
        }
      }
      return false;
    },
    [character.layers, commitChange]
  );

  const pickStyleAtPoint = useCallback(
    (pt: StagePoint, selectLayerToo = false) => {
      const restById = new Map(restBones.map((b) => [b.id, b]));
      const posedById = new Map(posedBones.map((b) => [b.id, b]));
      const bindings = character.pointBindings ?? {};

      for (const layer of character.layers) {
        if (!layer.visible || layer.kind === 'reference') continue;
        const lRest = layer.boundBoneId ? restById.get(layer.boundBoneId) : undefined;
        const lPosed = layer.boundBoneId ? posedById.get(layer.boundBoneId) : undefined;

        for (let s = layer.strokes.length - 1; s >= 0; s--) {
          const st = layer.strokes[s];
          const worldPts = st.points.map((p) => {
            const bId = BindPointsHelper.getBoundBoneId(bindings, p.id);
            if (bId) {
              const r = restById.get(bId);
              const pb = posedById.get(bId);
              if (r && pb) return transformPointByBone(p, r, pb);
            }
            if (lRest && lPosed) return transformPointByBone(p, lRest, lPosed);
            return p;
          });
          const hitInside = st.closed && worldPts.length >= 3 && isPointInPolygon(pt, worldPts);
          const hitEdge = worldPts.some((p, i) =>
            distanceBetween(p, pt) < 16 ||
            (i < worldPts.length - 1 && distancePointToSegment(pt, p, worldPts[i + 1]).distance < 16)
          );
          if (hitInside || hitEdge) {
            setStrokeColor(st.color);
            setStrokeWidth(st.strokeWidth);
            if (st.fillColor) {
              setFillColor(st.fillColor);
              setFillEnabled(true);
            } else {
              setFillEnabled(false);
            }
            if (selectLayerToo) {
              setActiveLayerId(layer.id);
              setSelectedShape({ layerId: layer.id, strokeId: st.id });
              showToast(`Selected shape on "${layer.name}"`);
            } else {
              showToast('Style sampled');
            }
            return true;
          }
        }
      }
      if (selectLayerToo) setSelectedShape(null);
      return false;
    },
    [character.layers, character.pointBindings, posedBones, restBones, showToast]
  );

  const applyStyleToSelectedShape = useCallback(
    (patch?: Partial<Pick<VectorStroke, 'color' | 'fillColor' | 'strokeWidth'>>) => {
      if (!selectedShape) return false;
      commitChange('Apply Shape Style', (prev) => ({
        ...prev,
        layers: prev.layers.map((l) =>
          l.id === selectedShape.layerId
            ? {
                ...l,
                strokes: l.strokes.map((st) =>
                  st.id === selectedShape.strokeId
                    ? {
                        ...st,
                        color: patch?.color ?? strokeColor,
                        fillColor:
                          patch && 'fillColor' in patch
                            ? patch.fillColor ?? null
                            : st.closed && fillEnabled
                              ? fillColor
                              : patch?.fillColor === null
                                ? null
                                : fillEnabled
                                  ? fillColor
                                  : null,
                        strokeWidth: patch?.strokeWidth ?? strokeWidth,
                      }
                    : st
                ),
              }
            : l
        ),
      }));
      return true;
    },
    [commitChange, fillColor, fillEnabled, selectedShape, strokeColor, strokeWidth]
  );

  const deleteSelectedShape = useCallback(() => {
    if (!selectedShape) return;
    commitChange('Delete Shape', (prev) => ({
      ...prev,
      layers: prev.layers.map((l) =>
        l.id === selectedShape.layerId
          ? { ...l, strokes: l.strokes.filter((s) => s.id !== selectedShape.strokeId) }
          : l
      ),
    }));
    setSelectedShape(null);
    showToast('Shape deleted');
  }, [commitChange, selectedShape, showToast]);

  const hitTestShapeAtPoint = useCallback(
    (pt: StagePoint): { layerId: string; strokeId: string; locked: boolean; name: string } | null => {
      const restById = new Map(restBones.map((b) => [b.id, b]));
      const posedById = new Map(posedBones.map((b) => [b.id, b]));
      const bindings = character.pointBindings ?? {};

      for (const layer of character.layers) {
        if (!layer.visible || layer.kind === 'reference') continue;
        const lRest = layer.boundBoneId ? restById.get(layer.boundBoneId) : undefined;
        const lPosed = layer.boundBoneId ? posedById.get(layer.boundBoneId) : undefined;

        for (let s = layer.strokes.length - 1; s >= 0; s--) {
          const st = layer.strokes[s];
          const worldPts = st.points.map((p) => {
            const bId = BindPointsHelper.getBoundBoneId(bindings, p.id);
            if (bId) {
              const r = restById.get(bId);
              const pb = posedById.get(bId);
              if (r && pb) return transformPointByBone(p, r, pb);
            }
            if (lRest && lPosed) return transformPointByBone(p, lRest, lPosed);
            return p;
          });
          const hitInside = st.closed && worldPts.length >= 3 && isPointInPolygon(pt, worldPts);
          const hitEdge = worldPts.some((p, i) =>
            distanceBetween(p, pt) < 16 ||
            (i < worldPts.length - 1 && distancePointToSegment(pt, p, worldPts[i + 1]).distance < 16)
          );
          if (hitInside || hitEdge) {
            return { layerId: layer.id, strokeId: st.id, locked: Boolean(layer.locked), name: layer.name };
          }
        }
      }
      return null;
    },
    [character.layers, character.pointBindings, posedBones, restBones]
  );

  const moveShapeLive = useCallback(
    (layerId: string, strokeId: string, worldDelta: StagePoint) => {
      setCharacter((prev) => {
        const bones = prev.bones ?? [];
        const posed = evaluateBonesAtFrame(bones, prev.boneKeyframes ?? [], currentFrame);
        const restMap = new Map(bones.map((b) => [b.id, b]));
        const posedMap = new Map(posed.map((b) => [b.id, b]));
        const bindings = prev.pointBindings ?? {};

        return {
          ...prev,
          layers: prev.layers.map((l) => {
            if (l.id !== layerId || l.locked || l.kind === 'reference') return l;
            return {
              ...l,
              strokes: l.strokes.map((st) => {
                if (st.id !== strokeId) return st;
                return {
                  ...st,
                  points: st.points.map((p) => {
                    const boneId = BindPointsHelper.getBoundBoneId(bindings, p.id) ?? l.boundBoneId ?? null;
                    let dx = worldDelta.x;
                    let dy = worldDelta.y;
                    if (boneId) {
                      const r = restMap.get(boneId);
                      const pb = posedMap.get(boneId);
                      if (r && pb) {
                        const scaleRatio = (pb.scale ?? 1) / Math.max(0.05, r.scale ?? 1);
                        const inv = -(pb.angle - r.angle);
                        const cos = Math.cos(inv);
                        const sin = Math.sin(inv);
                        dx = (worldDelta.x * cos - worldDelta.y * sin) / scaleRatio;
                        dy = (worldDelta.x * sin + worldDelta.y * cos) / scaleRatio;
                      }
                    }
                    return { ...p, x: p.x + dx, y: p.y + dy };
                  }),
                };
              }),
            };
          }),
        };
      });
    },
    [currentFrame]
  );

  const applyWidthAtPoint = useCallback(
    (pt: StagePoint) => {
      for (const layer of character.layers) {
        if (!layer.visible || layer.locked || layer.kind === 'reference') continue;
        for (let s = layer.strokes.length - 1; s >= 0; s--) {
          const st = layer.strokes[s];
          const hit = st.points.some((p, i) =>
            distanceBetween(p, pt) < 18 ||
            (i < st.points.length - 1 && distancePointToSegment(pt, p, st.points[i + 1]).distance < 18)
          );
          if (hit) {
            commitChange('Line Width Changed', (prev) => ({
              ...prev,
              layers: prev.layers.map((l) =>
                l.id === layer.id
                  ? {
                      ...l,
                      strokes: l.strokes.map((x) =>
                        x.id === st.id ? { ...x, strokeWidth, color: strokeColor } : x
                      ),
                    }
                  : l
              ),
            }));
            return true;
          }
        }
      }
      return false;
    },
    [character.layers, commitChange, strokeColor, strokeWidth]
  );

  const simplifyStrokeAtPoint = useCallback(
    (pt: StagePoint) => {
      for (const layer of character.layers) {
        if (!layer.visible || layer.locked || layer.kind === 'reference') continue;
        for (let s = layer.strokes.length - 1; s >= 0; s--) {
          const st = layer.strokes[s];
          const hit = st.points.some((p) => distanceBetween(p, pt) < 24);
          if (hit && st.points.length > 3) {
            const simplified = simplifyVectorPoints(st.points, 12);
            commitChange('Curve Simplified', (prev) => ({
              ...prev,
              layers: prev.layers.map((l) =>
                l.id === layer.id
                  ? {
                      ...l,
                      strokes: l.strokes.map((x) =>
                        x.id === st.id ? { ...x, points: simplified } : x
                      ),
                    }
                  : l
              ),
            }));
            showToast(`Reduced to ${simplified.length} points`);
            return true;
          }
        }
      }
      return false;
    },
    [character.layers, commitChange, showToast]
  );

  const addPointAt = useCallback(
    (pt: StagePoint) => {
      const target = activeLayer;
      if (!target || target.locked || target.kind === 'reference') {
        showToast('Select an unlocked vector layer');
        return;
      }
      for (const st of target.strokes) {
        for (let i = 0; i < st.points.length - 1; i++) {
          const res = distancePointToSegment(pt, st.points[i], st.points[i + 1]);
          if (res.distance < 18) {
            const newPt: VectorPoint = { id: generateId('pt'), x: res.closest.x, y: res.closest.y };
            commitChange('Add Point', (prev) => ({
              ...prev,
              layers: prev.layers.map((l) =>
                l.id === target.id
                  ? {
                      ...l,
                      strokes: l.strokes.map((s) =>
                        s.id === st.id
                          ? { ...s, points: [...s.points.slice(0, i + 1), newPt, ...s.points.slice(i + 1)] }
                          : s
                      ),
                    }
                  : l
              ),
            }));
            setSelectedPoint({ layerId: target.id, strokeId: st.id, pointId: newPt.id });
            return;
          }
        }
      }
      // Otherwise create a standalone point dot
      addStroke({
        points: [{ id: generateId('pt'), x: pt.x, y: pt.y }],
        color: strokeColor,
        fillColor: null,
        strokeWidth,
        closed: false,
        shapeKind: 'point',
      });
    },
    [activeLayer, addStroke, commitChange, showToast, strokeColor, strokeWidth]
  );

  // --- BONE-AWARE POINT COORDS & MULTI-POINT SELECTION ---
  const getPointWorldPos = useCallback(
    (pt: StagePoint, layer: Layer, pointId: string): StagePoint => {
      const bindings = character.pointBindings ?? {};
      const ptBoneId = BindPointsHelper.getBoundBoneId(bindings, pointId);
      const boneId = ptBoneId ?? layer.boundBoneId ?? null;
      if (!boneId) return pt;
      const rest = restBones.find((b) => b.id === boneId);
      const posed = posedBones.find((b) => b.id === boneId);
      if (rest && posed) return transformPointByBone(pt, rest, posed);
      return pt;
    },
    [character.pointBindings, posedBones, restBones]
  );

  const worldDeltaToRestDelta = useCallback(
    (worldDelta: StagePoint, layer: Layer, pointId: string): StagePoint => {
      const bindings = character.pointBindings ?? {};
      const ptBoneId = BindPointsHelper.getBoundBoneId(bindings, pointId);
      const boneId = ptBoneId ?? layer.boundBoneId ?? null;
      if (!boneId) return worldDelta;
      const rest = restBones.find((b) => b.id === boneId);
      const posed = posedBones.find((b) => b.id === boneId);
      if (!rest || !posed) return worldDelta;
      const scaleRatio = (posed.scale ?? 1) / Math.max(0.05, rest.scale ?? 1);
      const dAngle = -(posed.angle - rest.angle);
      const cos = Math.cos(dAngle);
      const sin = Math.sin(dAngle);
      return {
        x: (worldDelta.x * cos - worldDelta.y * sin) / scaleRatio,
        y: (worldDelta.x * sin + worldDelta.y * cos) / scaleRatio,
      };
    },
    [character.pointBindings, posedBones, restBones]
  );

  const moveVectorPointLive = useCallback(
    (layerId: string, strokeId: string, pointId: string, worldPt: StagePoint) => {
      setCharacter((prev) => {
        const layer = prev.layers.find((l) => l.id === layerId);
        if (!layer) return prev;
        const bindings = prev.pointBindings ?? {};
        const boneId = BindPointsHelper.getBoundBoneId(bindings, pointId) ?? layer.boundBoneId ?? null;
        let restPt = worldPt;
        if (boneId) {
          const rest = (prev.bones ?? []).find((b) => b.id === boneId);
          const posed = evaluateBonesAtFrame(prev.bones ?? [], prev.boneKeyframes ?? [], currentFrame).find(
            (b) => b.id === boneId
          );
          if (rest && posed) {
            const scaleRatio = (posed.scale ?? 1) / Math.max(0.05, rest.scale ?? 1);
            const dx = (worldPt.x - posed.x) / scaleRatio;
            const dy = (worldPt.y - posed.y) / scaleRatio;
            const invAngle = -(posed.angle - rest.angle);
            const cos = Math.cos(invAngle);
            const sin = Math.sin(invAngle);
            restPt = {
              x: rest.x + dx * cos - dy * sin,
              y: rest.y + dx * sin + dy * cos,
            };
          }
        }
        return {
          ...prev,
          layers: prev.layers.map((l) =>
            l.id === layerId
              ? {
                  ...l,
                  strokes: l.strokes.map((s) =>
                    s.id === strokeId
                      ? { ...s, points: s.points.map((p) => (p.id === pointId ? { ...p, x: restPt.x, y: restPt.y } : p)) }
                      : s
                  ),
                }
              : l
          ),
        };
      });
    },
    [currentFrame]
  );

  const moveSelectedPointsLive = useCallback(
    (worldDelta: StagePoint) => {
      if (selectedPoints.length === 0) return;
      const selIds = new Set(selectedPoints.map((s) => s.pointId));
      setCharacter((prev) => {
        const bones = prev.bones ?? [];
        const posed = evaluateBonesAtFrame(bones, prev.boneKeyframes ?? [], currentFrame);
        const restMap = new Map(bones.map((b) => [b.id, b]));
        const posedMap = new Map(posed.map((b) => [b.id, b]));
        const bindings = prev.pointBindings ?? {};

        return {
          ...prev,
          layers: prev.layers.map((l) => {
            if (l.locked || l.kind === 'reference') return l;
            let touched = false;
            const nextStrokes = l.strokes.map((st) => {
              if (!st.points.some((p) => selIds.has(p.id))) return st;
              touched = true;
              return {
                ...st,
                points: st.points.map((p) => {
                  if (!selIds.has(p.id)) return p;
                  const boneId = BindPointsHelper.getBoundBoneId(bindings, p.id) ?? l.boundBoneId ?? null;
                  let dx = worldDelta.x;
                  let dy = worldDelta.y;
                  if (boneId) {
                    const r = restMap.get(boneId);
                    const pb = posedMap.get(boneId);
                    if (r && pb) {
                      const scaleRatio = (pb.scale ?? 1) / Math.max(0.05, r.scale ?? 1);
                      const inv = -(pb.angle - r.angle);
                      const cos = Math.cos(inv);
                      const sin = Math.sin(inv);
                      dx = (worldDelta.x * cos - worldDelta.y * sin) / scaleRatio;
                      dy = (worldDelta.x * sin + worldDelta.y * cos) / scaleRatio;
                    }
                  }
                  return { ...p, x: p.x + dx, y: p.y + dy };
                }),
              };
            });
            return touched ? { ...l, strokes: nextStrokes } : l;
          }),
        };
      });
    },
    [currentFrame, selectedPoints]
  );

  const findNearestPoint = useCallback(
    (pt: StagePoint, radius = 20): { layerId: string; strokeId: string; pointId: string; x: number; y: number } | null => {
      const layersToCheck =
        activeLayer && activeLayer.kind !== 'reference' && !activeLayer.locked
          ? [activeLayer, ...character.layers.filter((l) => l.id !== activeLayer.id)]
          : character.layers;
      let best: { layerId: string; strokeId: string; pointId: string; x: number; y: number; dist: number } | null = null;
      for (const layer of layersToCheck) {
        if (!layer.visible || layer.locked || layer.kind === 'reference') continue;
        for (const st of layer.strokes) {
          for (const p of st.points) {
            const wp = getPointWorldPos(p, layer, p.id);
            const d = distanceBetween(pt, wp);
            if (d <= radius && (!best || d < best.dist)) {
              best = { layerId: layer.id, strokeId: st.id, pointId: p.id, x: wp.x, y: wp.y, dist: d };
            }
          }
        }
        if (best && layer.id === activeLayer?.id) break;
      }
      return best ? { layerId: best.layerId, strokeId: best.strokeId, pointId: best.pointId, x: best.x, y: best.y } : null;
    },
    [activeLayer, character.layers, getPointWorldPos]
  );

  const collectPointsInRect = useCallback(
    (a: StagePoint, b: StagePoint, activeLayerFirst = true): SelectedPointRef[] => {
      const minX = Math.min(a.x, b.x);
      const maxX = Math.max(a.x, b.x);
      const minY = Math.min(a.y, b.y);
      const maxY = Math.max(a.y, b.y);

      const scanLayer = (layer: Layer): SelectedPointRef[] => {
        if (!layer.visible || layer.locked || layer.kind === 'reference') return [];
        const hits: SelectedPointRef[] = [];
        for (const st of layer.strokes) {
          for (const p of st.points) {
            const wp = getPointWorldPos(p, layer, p.id);
            if (wp.x >= minX && wp.x <= maxX && wp.y >= minY && wp.y <= maxY) {
              hits.push({ layerId: layer.id, strokeId: st.id, pointId: p.id });
            }
          }
        }
        return hits;
      };

      if (activeLayerFirst && activeLayer && activeLayer.kind !== 'reference' && !activeLayer.locked) {
        const activeHits = scanLayer(activeLayer);
        if (activeHits.length > 0) return activeHits;
      }

      const allHits: SelectedPointRef[] = [];
      for (const l of character.layers) {
        allHits.push(...scanLayer(l));
      }
      return allHits;
    },
    [activeLayer, character.layers, getPointWorldPos]
  );

  const togglePointInSelection = useCallback((ref: SelectedPointRef) => {
    setSelectedPoints((prev) => {
      const exists = prev.some((p) => p.pointId === ref.pointId);
      if (exists) return prev.filter((p) => p.pointId !== ref.pointId);
      return [...prev, ref];
    });
  }, []);

  const selectPointsInRect = useCallback(
    (a: StagePoint, b: StagePoint, additive = false) => {
      const hits = collectPointsInRect(a, b, true);
      if (additive) {
        setSelectedPoints((prev) => {
          const seen = new Set(prev.map((p) => p.pointId));
          const merged = [...prev];
          for (const h of hits) {
            if (!seen.has(h.pointId)) {
              seen.add(h.pointId);
              merged.push(h);
            }
          }
          return merged;
        });
      } else {
        setSelectedPoints(hits);
      }
      if (hits.length > 0) {
        showToast(`Selected ${hits.length} point${hits.length === 1 ? '' : 's'}`);
      }
    },
    [collectPointsInRect, showToast]
  );

  const selectAllPoints = useCallback(
    (scope: 'layer' | 'all' = 'layer') => {
      const hits: SelectedPointRef[] = [];
      const layers =
        scope === 'layer' && activeLayer && activeLayer.kind !== 'reference' && !activeLayer.locked
          ? [activeLayer]
          : character.layers.filter((l) => l.visible && !l.locked && l.kind !== 'reference');
      for (const l of layers) {
        for (const st of l.strokes) {
          for (const p of st.points) {
            hits.push({ layerId: l.id, strokeId: st.id, pointId: p.id });
          }
        }
      }
      setSelectedPoints(hits);
      showToast(
        hits.length > 0
          ? `Selected all ${hits.length} points (${scope === 'layer' ? activeLayer?.name ?? 'layer' : 'all layers'})`
          : 'No vector points to select'
      );
    },
    [activeLayer, character.layers, showToast]
  );

  const clearPointSelection = useCallback(() => {
    setSelectedPoints([]);
  }, []);

  const deleteSelectedPoints = useCallback(() => {
    if (selectedPoints.length === 0) return;
    const delIds = new Set(selectedPoints.map((p) => p.pointId));
    const count = delIds.size;
    commitChange('Delete Points', (prev) => {
      const nextBindings = { ...(prev.pointBindings ?? {}) };
      for (const id of delIds) delete nextBindings[id];
      return {
        ...prev,
        pointBindings: nextBindings,
        layers: prev.layers.map((l) => ({
          ...l,
          strokes: l.strokes
            .map((st) => ({
              ...st,
              points: st.points.filter((p) => !delIds.has(p.id)),
            }))
            .filter((st) => st.points.length > 0),
        })),
      };
    });
    setSelectedPoints([]);
    showToast(`Deleted ${count} point${count === 1 ? '' : 's'}`);
  }, [commitChange, selectedPoints, showToast]);

  // Style Copy / Paste / Reset
  const copyStyle = useCallback(() => {
    setCopiedStyle({ strokeColor, fillColor, fillEnabled, strokeWidth });
    showToast('Style copied');
  }, [strokeColor, fillColor, fillEnabled, strokeWidth, showToast]);

  const pasteStyle = useCallback(() => {
    if (!copiedStyle) {
      showToast('Copy a style first');
      return;
    }
    setStrokeColor(copiedStyle.strokeColor);
    setFillColor(copiedStyle.fillColor);
    setFillEnabled(copiedStyle.fillEnabled);
    setStrokeWidth(copiedStyle.strokeWidth);
    showToast('Style pasted');
  }, [copiedStyle, showToast]);

  const resetStyle = useCallback(() => {
    setStrokeColor('#111827');
    setFillColor('#FFFFFF');
    setFillEnabled(true);
    setStrokeWidth(4);
    showToast('Style reset');
  }, [showToast]);

  // --- BONE & RIGGING ACTIONS ---
  const findNearestBone = useCallback(
    (pt: StagePoint, maxDist = 28): Bone | null => {
      let best: { bone: Bone; dist: number } | null = null;
      for (const b of posedBones) {
        const d = Math.min(
          distancePointToBone(pt, b),
          distanceBetween(pt, { x: b.x, y: b.y }),
          distanceBetween(pt, getBoneTip(b))
        );
        if (d <= maxDist && (!best || d < best.dist)) {
          best = { bone: b, dist: d };
        }
      }
      return best?.bone ?? null;
    },
    [posedBones]
  );

  const addBoneFromDrag = useCallback(
    (start: StagePoint, end: StagePoint) => {
      if (distanceBetween(start, end) < 12) return;
      const existing = characterRef.current.bones ?? [];
      let parentId: string | null = selectedBoneId;
      let snappedStart = start;

      if (linkBones && existing.length > 0) {
        const nearest = BoneHierarchy.findNearestParentBone(existing, start, 65);
        if (nearest) {
          parentId = nearest.bone.id;
          snappedStart = nearest.snapPt;
        } else if (!selectedBoneId) {
          parentId = null;
        }
      } else {
        parentId = null;
      }

      const newBone = createBoneFromEndpoints(
        generateId('bone'),
        `Bone ${existing.length + 1}`,
        snappedStart,
        end,
        parentId,
        DEFAULT_BONE_COLOR,
        80
      );

      commitChange('Bone Created', (prev) => ({
        ...prev,
        bones: [...(prev.bones ?? []), newBone],
      }));
      setSelectedBoneId(newBone.id);
      if (parentId) {
        const pName = existing.find((b) => b.id === parentId)?.name ?? 'Bone';
        showToast(`Created ${newBone.name} → Parent: ${pName}`);
      } else {
        showToast(`Created root bone ${newBone.name}`);
      }
    },
    [commitChange, linkBones, selectedBoneId, showToast]
  );

  const updateBoneMeta = useCallback(
    (boneId: string, patch: Partial<Bone>, label = 'Bone Updated') => {
      commitChange(label, (prev) => ({
        ...prev,
        bones: (prev.bones ?? []).map((b) => (b.id === boneId ? { ...b, ...patch } : b)),
      }));
    },
    [commitChange]
  );

  const reparentBone = useCallback(
    (childId: string, newParentId: string | null) => {
      commitChange('Parent Changed', (prev) => ({
        ...prev,
        bones: BoneHierarchy.reparentBone(prev.bones ?? [], childId, newParentId),
      }));
      if (newParentId) {
        const pName = restBones.find((b) => b.id === newParentId)?.name ?? 'Bone';
        showToast(`Connected to Parent: ${pName}`);
      } else {
        showToast('Bone disconnected (now root)');
      }
    },
    [commitChange, restBones, showToast]
  );

  const deleteBone = useCallback(
    (boneId: string) => {
      commitChange('Bone Deleted', (prev) => ({
        ...prev,
        bones: BoneHierarchy.deleteBone(prev.bones ?? [], boneId),
        boneKeyframes: (prev.boneKeyframes ?? []).filter((kf) => kf.boneId !== boneId),
        pointBindings: BindPointsHelper.unbindBone(prev.pointBindings ?? {}, boneId),
        layers: prev.layers.map((l) => (l.boundBoneId === boneId ? { ...l, boundBoneId: null } : l)),
      }));
      if (selectedBoneId === boneId) setSelectedBoneId(null);
      showToast('Bone deleted');
    },
    [commitChange, selectedBoneId, showToast]
  );

  const poseBoneLive = useCallback(
    (boneId: string, mode: 'move' | 'rotate', delta: StagePoint | number, isFrameZeroRest: boolean) => {
      setCharacter((prev) => {
        const bones = prev.bones ?? [];
        const restTarget = bones.find((b) => b.id === boneId);
        if (!restTarget) return prev;

        if (isFrameZeroRest) {
          // Move / rotate rest bone + cascade to all descendants (FK!)
          const descendantIds = new Set(BoneHierarchy.getAllDescendantIds(bones, boneId));
          if (mode === 'move' && typeof delta !== 'number') {
            return {
              ...prev,
              bones: bones.map((b) => {
                if (b.id === boneId || descendantIds.has(b.id)) {
                  return { ...b, x: b.x + delta.x, y: b.y + delta.y };
                }
                return b;
              }),
            };
          }
          if (mode === 'rotate' && typeof delta === 'number') {
            const pivot = { x: restTarget.x, y: restTarget.y };
            const cos = Math.cos(delta);
            const sin = Math.sin(delta);
            return {
              ...prev,
              bones: bones.map((b) => {
                if (b.id === boneId) {
                  return { ...b, angle: b.angle + delta };
                }
                if (descendantIds.has(b.id)) {
                  const dx = b.x - pivot.x;
                  const dy = b.y - pivot.y;
                  return {
                    ...b,
                    x: pivot.x + dx * cos - dy * sin,
                    y: pivot.y + dx * sin + dy * cos,
                    angle: b.angle + delta,
                  };
                }
                return b;
              }),
            };
          }
          return prev;
        }

        // Animated frame > 0: update or insert BoneKeyframe at currentFrame!
        const currentPose = evaluateBonesAtFrame(bones, prev.boneKeyframes ?? [], currentFrame);
        const posedTarget = currentPose.find((b) => b.id === boneId) ?? restTarget;
        const kfs = [...(prev.boneKeyframes ?? [])];
        const existingIdx = kfs.findIndex((k) => k.boneId === boneId && k.frame === currentFrame);

        const nextKf: BoneKeyframe = {
          frame: currentFrame,
          boneId,
          x: mode === 'move' && typeof delta !== 'number' ? posedTarget.x + delta.x : posedTarget.x,
          y: mode === 'move' && typeof delta !== 'number' ? posedTarget.y + delta.y : posedTarget.y,
          angle: mode === 'rotate' && typeof delta === 'number' ? posedTarget.angle + delta : posedTarget.angle,
          scale: posedTarget.scale ?? 1,
          easing: existingIdx >= 0 ? kfs[existingIdx].easing : defaultEasing,
        };

        if (existingIdx >= 0) {
          kfs[existingIdx] = nextKf;
        } else {
          kfs.push(nextKf);
        }
        return { ...prev, boneKeyframes: kfs };
      });
    },
    [currentFrame, defaultEasing]
  );

  const setBoneStrengthLive = useCallback((boneId: string, strength: number) => {
    setCharacter((prev) => ({
      ...prev,
      bones: (prev.bones ?? []).map((b) =>
        b.id === boneId ? { ...b, strength: Math.max(12, Math.min(260, Math.round(strength))) } : b
      ),
    }));
  }, []);

  const bindPointsToBone = useCallback(
    (pointIds: string[], boneId?: string | null) => {
      const targetBoneId = boneId ?? selectedBoneId;
      if (!targetBoneId) {
        showToast('Select a bone first before binding points');
        return;
      }
      if (pointIds.length === 0) {
        showToast('Select 1 or more points first');
        return;
      }
      const bName = restBones.find((b) => b.id === targetBoneId)?.name ?? 'bone';
      commitChange(pointIds.length > 1 ? `Bind ${pointIds.length} Points` : 'Bind Point', (prev) => {
        const nextBindings = { ...(prev.pointBindings ?? {}) };
        for (const pid of pointIds) {
          nextBindings[pid] = targetBoneId;
        }
        return { ...prev, pointBindings: nextBindings };
      });
      showToast(`Bound ${pointIds.length} point${pointIds.length === 1 ? '' : 's'} to ${bName}`);
    },
    [commitChange, restBones, selectedBoneId, showToast]
  );

  const bindPointToSelectedBone = useCallback(
    (pointId: string) => {
      bindPointsToBone([pointId], selectedBoneId);
    },
    [bindPointsToBone, selectedBoneId]
  );

  const bindSelectedPointsToBone = useCallback(
    (boneId?: string | null) => {
      bindPointsToBone(
        selectedPoints.map((p) => p.pointId),
        boneId ?? selectedBoneId
      );
    },
    [bindPointsToBone, selectedBoneId, selectedPoints]
  );

  const bindPointsInRect = useCallback(
    (a: StagePoint, b: StagePoint) => {
      const hits = collectPointsInRect(a, b, true);
      if (hits.length === 0) {
        showToast('No points inside drag box');
        return;
      }
      setSelectedPoints(hits);
      bindPointsToBone(
        hits.map((h) => h.pointId),
        selectedBoneId
      );
    },
    [bindPointsToBone, collectPointsInRect, selectedBoneId, showToast]
  );

  const unbindPointsBatch = useCallback(
    (pointIds: string[]) => {
      if (pointIds.length === 0) return;
      commitChange(pointIds.length > 1 ? `Release ${pointIds.length} Points` : 'Unbind Point', (prev) => {
        const nextBindings = { ...(prev.pointBindings ?? {}) };
        for (const pid of pointIds) delete nextBindings[pid];
        return { ...prev, pointBindings: nextBindings };
      });
      showToast(`Released ${pointIds.length} point${pointIds.length === 1 ? '' : 's'}`);
    },
    [commitChange, showToast]
  );

  const unbindPoint = useCallback(
    (pointId: string) => {
      unbindPointsBatch([pointId]);
    },
    [unbindPointsBatch]
  );

  const unbindSelectedPoints = useCallback(() => {
    if (selectedPoints.length === 0) {
      showToast('Select 1 or more points first');
      return;
    }
    unbindPointsBatch(selectedPoints.map((p) => p.pointId));
  }, [selectedPoints, showToast, unbindPointsBatch]);

  const unbindPointsInRect = useCallback(
    (a: StagePoint, b: StagePoint) => {
      const hits = collectPointsInRect(a, b, true);
      if (hits.length === 0) {
        showToast('No points inside drag box');
        return;
      }
      setSelectedPoints(hits);
      unbindPointsBatch(hits.map((h) => h.pointId));
    },
    [collectPointsInRect, showToast, unbindPointsBatch]
  );

  const releaseAllPointBindings = useCallback(() => {
    const count = Object.keys(character.pointBindings ?? {}).length;
    if (count === 0) {
      showToast('No points are currently bound');
      return;
    }
    commitChange('Release All Points', (prev) => ({ ...prev, pointBindings: {} }));
    showToast(`Released all ${count} bound points`);
  }, [character.pointBindings, commitChange, showToast]);

  const bindLayerToBone = useCallback(
    (layerId: string, boneId: string | null) => {
      commitChange('Bind Layer', (prev) => ({
        ...prev,
        layers: prev.layers.map((l) => (l.id === layerId ? { ...l, boundBoneId: boneId } : l)),
      }));
      const bName = boneId ? restBones.find((b) => b.id === boneId)?.name : null;
      showToast(bName ? `Layer bound to ${bName}` : 'Layer unbound');
    },
    [commitChange, restBones, showToast]
  );

  const linkBoneToSwitchGroup = useCallback(
    (boneId: string, switchGroupId: string | null) => {
      commitChange('Link Bone to Switch (Smart Bone)', (prev) => {
        const currentBs = prev.boneSwitches ?? {};
        const nextBs = switchGroupId
          ? BoneSwitchHelper.linkBone(currentBs, boneId, switchGroupId)
          : BoneSwitchHelper.unlinkBone(currentBs, boneId);
        return { ...prev, boneSwitches: nextBs };
      });
      showToast(switchGroupId ? 'Bone linked to Switch Group (Smart Bone action)' : 'Bone unlinked from Switch Group');
    },
    [commitChange, showToast]
  );

  const addSmartActionPreset = useCallback(
    (type: 'head_turn' | 'blink' | 'walk_cycle') => {
      const sgId = generateId('switch');
      let name = 'Head Turn';
      let subNames = ['Head Left', 'Head Center', 'Head Right'];
      if (type === 'blink') {
        name = 'Blink';
        subNames = ['Open', 'Half', 'Closed'];
      } else if (type === 'walk_cycle') {
        name = 'Walk Cycle';
        subNames = ['Contact', 'Recoil', 'Pass', 'Up'];
      }

      const newLayers: Layer[] = subNames.map((sName, idx) => ({
        id: generateId('layer'),
        name: `${name}_${sName}`,
        visible: idx === 0,
        opacity: 1,
        kind: 'vector',
        strokes: [],
      }));

      commitChange(`Add Smart Action: ${name}`, (prev) => {
        const newGroup: SwitchGroup = {
          id: sgId,
          name,
          layers: newLayers.map((l) => l.id),
          currentIndex: 0,
        };
        const targetBone = prev.bones?.[0] ?? null;
        const bId = targetBone ? targetBone.id : null;
        const nextBs = bId ? BoneSwitchHelper.linkBone(prev.boneSwitches ?? {}, bId, sgId) : (prev.boneSwitches ?? {});

        return {
          ...prev,
          layers: [...newLayers, ...prev.layers],
          switchGroups: [...(prev.switchGroups ?? []), newGroup],
          boneSwitches: nextBs,
        };
      });
      showToast(`Created Smart Action "${name}" (${subNames.length} switch layers driven by bone)`);
    },
    [commitChange, showToast]
  );

  const addHumanoidPreset = useCallback(() => {
    const skel = createHumanoidSkeleton(character.width / 2, character.height / 2 + 40);
    commitChange('Add Humanoid Rig', (prev) => ({
      ...prev,
      bones: skel,
      boneKeyframes: [],
    }));
    setSelectedBoneId(skel[0]?.id ?? null);
    setShowBones(true);
    showToast('Added 21-bone Humanoid Rig (Hips → Spine → Legs → Arms)');
  }, [character.width, character.height, commitChange, showToast]);

  // --- LAYER & REFERENCE ACTIONS ---
  const addVectorLayer = useCallback(() => {
    const newLayer: Layer = {
      id: generateId('layer'),
      name: `Vector ${character.layers.length + 1}`,
      visible: true,
      opacity: 1,
      kind: 'vector',
      strokes: [],
    };
    commitChange('Add Layer', (prev) => ({ ...prev, layers: [newLayer, ...prev.layers] }));
    setActiveLayerId(newLayer.id);
    showToast(`Added ${newLayer.name}`);
  }, [character.layers.length, commitChange, showToast]);

  const duplicateLayer = useCallback(
    (layerId: string) => {
      const src = character.layers.find((l) => l.id === layerId);
      if (!src) return;
      const copy: Layer = {
        ...JSON.parse(JSON.stringify(src)),
        id: generateId('layer'),
        name: `${src.name} Copy`,
      };
      commitChange('Duplicate Layer', (prev) => {
        const idx = prev.layers.findIndex((l) => l.id === layerId);
        const next = [...prev.layers];
        next.splice(Math.max(0, idx), 0, copy);
        return { ...prev, layers: next };
      });
      setActiveLayerId(copy.id);
    },
    [character.layers, commitChange]
  );

  const deleteLayer = useCallback(
    (layerId: string) => {
      if (character.layers.length <= 1) {
        showToast('At least one layer is required');
        return;
      }
      commitChange('Delete Layer', (prev) => ({
        ...prev,
        layers: prev.layers.filter((l) => l.id !== layerId),
      }));
      showToast('Layer deleted');
    },
    [character.layers.length, commitChange, showToast]
  );

  const updateLayerProps = useCallback(
    (layerId: string, patch: Partial<Layer>, label = 'Layer Updated') => {
      commitChange(label, (prev) => ({
        ...prev,
        layers: prev.layers.map((l) => (l.id === layerId ? { ...l, ...patch } : l)),
      }));
    },
    [commitChange]
  );

  const updateLayerTransformLive = useCallback((layerId: string, patch: Partial<Layer>) => {
    setCharacter((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === layerId ? { ...l, ...patch } : l)),
    }));
  }, []);

  const moveLayerOrder = useCallback(
    (layerId: string, direction: 'up' | 'down' | 'front' | 'back') => {
      commitChange('Reorder Layer', (prev) => {
        const idx = prev.layers.findIndex((l) => l.id === layerId);
        if (idx < 0) return prev;
        const next = [...prev.layers];
        const [item] = next.splice(idx, 1);
        if (direction === 'front') next.unshift(item);
        else if (direction === 'back') next.push(item);
        else if (direction === 'up') next.splice(Math.max(0, idx - 1), 0, item);
        else next.splice(Math.min(next.length, idx + 1), 0, item);
        return { ...prev, layers: next };
      });
    },
    [commitChange]
  );

  const importReferencePicture = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl) return;
        const img = new Image();
        img.onload = () => {
          const maxDim = 620;
          const ratio = Math.min(maxDim / img.naturalWidth, maxDim / img.naturalHeight, 1);
          const w = Math.round(img.naturalWidth * ratio);
          const h = Math.round(img.naturalHeight * ratio);
          const refLayer: Layer = {
            id: generateId('ref'),
            name: `Ref: ${file.name.replace(/\.[^/.]+$/, '')}`,
            visible: true,
            opacity: 0.65,
            locked: false,
            kind: 'reference',
            strokes: [],
            referenceImageDataUrl: dataUrl,
            referenceWidth: w,
            referenceHeight: h,
            referenceTransform: {
              x: character.width / 2,
              y: character.height / 2,
              scaleX: 1,
              scaleY: 1,
              rotation: 0,
              flipX: false,
              flipY: false,
            },
          };
          commitChange('Import Reference', (prev) => ({
            ...prev,
            layers: [refLayer, ...prev.layers],
          }));
          setActiveLayerId(refLayer.id);
          setActiveTool('TRANSFORM_LAYER');
          showToast('Reference Picture imported (hidden from exports)');
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    [character.width, character.height, commitChange, showToast]
  );

  // --- KEYFRAME & AUDIO ACTIONS ---
  const addKeyframeAtCurrentFrame = useCallback(() => {
    const bonesToKey = selectedBone ? [selectedBone] : posedBones;
    if (bonesToKey.length === 0) {
      showToast('Add bones first to create keyframes');
      return;
    }
    commitChange('Keyframe Added', (prev) => {
      const kfs = [...(prev.boneKeyframes ?? [])];
      for (const b of bonesToKey) {
        const idx = kfs.findIndex((k) => k.boneId === b.id && k.frame === currentFrame);
        const kf: BoneKeyframe = {
          frame: currentFrame,
          boneId: b.id,
          x: b.x,
          y: b.y,
          angle: b.angle,
          scale: b.scale ?? 1,
          easing: defaultEasing,
        };
        if (idx >= 0) kfs[idx] = kf;
        else kfs.push(kf);
      }
      return { ...prev, boneKeyframes: kfs };
    });
    showToast(`Added keyframe at Frame ${currentFrame}`);
  }, [commitChange, currentFrame, defaultEasing, posedBones, selectedBone, showToast]);

  const removeKeyframeAtCurrentFrame = useCallback(() => {
    if (selectedKeyframe) {
      if (selectedKeyframe.type === 'bone') {
        commitChange('Keyframe Removed', (prev) => ({
          ...prev,
          boneKeyframes: (prev.boneKeyframes ?? []).filter(
            (k) => !(k.boneId === selectedKeyframe.id && k.frame === selectedKeyframe.frame)
          ),
        }));
      } else {
        commitChange('Switch Keyframe Removed', (prev) => ({
          ...prev,
          switchKeyframes: (prev.switchKeyframes ?? []).filter(
            (k) => !(k.switchGroupId === selectedKeyframe.id && k.frame === selectedKeyframe.frame)
          ),
        }));
      }
      setSelectedKeyframe(null);
      showToast('Removed selected keyframe');
      return;
    }
    const hasAtFrame = boneKeyframes.some((k) => k.frame === currentFrame) || switchKeyframes.some((k) => k.frame === currentFrame);
    if (!hasAtFrame) {
      showToast(`No keyframes at Frame ${currentFrame}`);
      return;
    }
    commitChange('Keyframe Removed', (prev) => ({
      ...prev,
      boneKeyframes: (prev.boneKeyframes ?? []).filter((k) => k.frame !== currentFrame),
      switchKeyframes: (prev.switchKeyframes ?? []).filter((k) => k.frame !== currentFrame),
    }));
    showToast(`Removed keyframes at Frame ${currentFrame}`);
  }, [boneKeyframes, commitChange, currentFrame, selectedKeyframe, showToast, switchKeyframes]);

  const moveBoneKeyframe = useCallback(
    (boneId: string, oldFrame: number, newFrame: number) => {
      const clamped = Math.max(0, Math.min(totalFrames, Math.round(newFrame)));
      if (clamped === oldFrame) return;
      commitChange('Keyframe Moved', (prev) => ({
        ...prev,
        boneKeyframes: (prev.boneKeyframes ?? []).map((k) =>
          k.boneId === boneId && k.frame === oldFrame ? { ...k, frame: clamped } : k
        ),
      }));
      setSelectedKeyframe({ type: 'bone', frame: clamped, id: boneId });
    },
    [commitChange, totalFrames]
  );

  const moveSwitchKeyframe = useCallback(
    (switchGroupId: string, oldFrame: number, newFrame: number) => {
      const clamped = Math.max(0, Math.min(totalFrames, Math.round(newFrame)));
      if (clamped === oldFrame) return;
      commitChange('Switch Keyframe Moved', (prev) => ({
        ...prev,
        switchKeyframes: (prev.switchKeyframes ?? []).map((k) =>
          k.switchGroupId === switchGroupId && k.frame === oldFrame ? { ...k, frame: clamped } : k
        ),
      }));
      setSelectedKeyframe({ type: 'switch', frame: clamped, id: switchGroupId });
    },
    [commitChange, totalFrames]
  );

  const setSwitchLayerAtCurrentFrame = useCallback(
    (switchGroupId: string, layerIndex: number) => {
      commitChange('Mouth Switch Changed', (prev) => {
        const kfs = [...(prev.switchKeyframes ?? [])];
        const idx = kfs.findIndex((k) => k.switchGroupId === switchGroupId && k.frame === currentFrame);
        const kf: SwitchKeyframe = { frame: currentFrame, switchGroupId, layerIndex };
        if (idx >= 0) kfs[idx] = kf;
        else kfs.push(kf);
        return { ...prev, switchKeyframes: kfs };
      });
    },
    [commitChange, currentFrame]
  );

  const importAudioFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl) return;
        let waveform = Array.from({ length: 120 }, () => Number((Math.random() * 0.65 + 0.1).toFixed(2)));
        let durationFrames = 96;

        try {
          const arrBuf = await file.arrayBuffer();
          const audioCtx = new AudioContext();
          const decoded = await audioCtx.decodeAudioData(arrBuf);
          durationFrames = Math.max(12, Math.round(decoded.duration * fps));
          const channel = decoded.getChannelData(0);
          const bins = Math.min(240, Math.max(48, durationFrames));
          const step = Math.max(1, Math.floor(channel.length / bins));
          waveform = Array.from({ length: bins }, (_, i) => {
            let max = 0;
            for (let j = 0; j < step; j++) {
              const v = Math.abs(channel[i * step + j] ?? 0);
              if (v > max) max = v;
            }
            return Number(Math.min(1, max).toFixed(2));
          });
          audioCtx.close().catch(() => {});
        } catch {
          // Use fallback waveform
        }

        const track: AudioTrack = {
          filePath: file.name,
          startFrame: 0,
          durationFrames,
          waveformData: waveform,
          volume: 1,
          muted: false,
          audioDataUrl: dataUrl,
        };
        commitChange('Audio Imported', (prev) => ({
          ...prev,
          audioTrack: track,
          totalFrames: Math.max(prev.totalFrames ?? 96, durationFrames),
        }));
        showToast(`Imported audio: ${file.name}`);
      };
      reader.readAsDataURL(file);
    },
    [commitChange, fps, showToast]
  );

  const removeAudioTrack = useCallback(() => {
    commitChange('Audio Deleted', (prev) => ({ ...prev, audioTrack: null }));
    showToast('Audio track removed');
  }, [commitChange, showToast]);

  const runAutoLipSync = useCallback(() => {
    const track = character.audioTrack;
    const sg = switchGroups[0];
    if (!track) {
      showToast('Import audio or send voice from VOICE first');
      return;
    }
    if (!sg) {
      showToast('No Mouth Switch Group found');
      return;
    }
    const generated = generateAutoLipSyncKeyframes(track, sg, fps);
    commitChange('Auto Lip Sync', (prev) => ({
      ...prev,
      switchKeyframes: [
        ...(prev.switchKeyframes ?? []).filter((k) => k.switchGroupId !== sg.id),
        ...generated,
      ],
    }));
    showToast(`Generated ${generated.length} lip-sync mouth keyframes`);
  }, [character.audioTrack, commitChange, fps, showToast, switchGroups]);

  // --- FILE / PRESET ACTIONS ---
  const openMohoFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const loaded = parseMohoFile(String(reader.result ?? ''));
          commitChange('Open File', () => loaded);
          setActiveLayerId(loaded.layers[0]?.id ?? '');
          setSelectedBoneId(loaded.bones?.[0]?.id ?? null);
          setCurrentFrame(0);
          showToast(`Opened ${loaded.name}`);
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Failed to open .moho file');
        }
      };
      reader.readAsText(file);
    },
    [commitChange, showToast]
  );

  const saveMohoFile = useCallback(() => {
    downloadMohoFile(character);
    showToast(`Saved ${character.name}.moho`);
  }, [character, showToast]);

  const loadStarterDragon = useCallback(() => {
    const dragon = createStarterDragonCharacter();
    commitChange('Load Kodo Dragon', () => dragon);
    setActiveLayerId(dragon.layers.find((l) => l.name === 'spines')?.id ?? dragon.layers[0].id);
    setSelectedBoneId(dragon.bones?.[1]?.id ?? null);
    setCurrentFrame(1);
    setZoom(0.92);
    setPan({ x: 0, y: 0 });
    showToast('Loaded Kodo Dragon Rig');
  }, [commitChange, showToast]);

  const loadHumanDemo = useCallback(() => {
    const demo = createHumanDemoCharacter();
    commitChange('Load Human Demo Rig', () => demo);
    setActiveLayerId(demo.layers[0]?.id ?? '');
    setSelectedBoneId(demo.bones?.[0]?.id ?? null);
    setCurrentFrame(1);
    setZoom(0.92);
    setPan({ x: 0, y: 0 });
    showToast('Loaded Human Demo Rig (Mouth, Eyes & Head Switches)');
  }, [commitChange, showToast]);

  const newBlankScene = useCallback(() => {
    const blank = createBlankCharacter('New Scene');
    commitChange('New Blank Scene', () => blank);
    setActiveLayerId(blank.layers[0]?.id ?? '');
    setSelectedBoneId(null);
    setCurrentFrame(0);
    setZoom(0.92);
    setPan({ x: 0, y: 0 });
    showToast('Created blank scene');
  }, [commitChange, showToast]);

  const resetView = useCallback(() => {
    setZoom(0.92);
    setPan({ x: 0, y: 0 });
  }, []);

  // Helper to commit shape creation from stage drag
  const addShapeFromDrag = useCallback(
    (start: StagePoint, end: StagePoint) => {
      if (distanceBetween(start, end) < 8) return;
      let pts: VectorPoint[] = [];
      let closed = true;
      let kind: VectorStroke['shapeKind'] = 'rectangle';
      if (shapeKind === 'RECTANGLE') {
        pts = createRectanglePoints(start, end);
        kind = 'rectangle';
      } else if (shapeKind === 'CIRCLE') {
        pts = createCirclePoints(start, end, 10);
        kind = 'circle';
      } else {
        pts = createLinePoints(start, end);
        closed = false;
        kind = 'line';
      }
      addStroke({
        points: pts,
        color: strokeColor,
        fillColor: closed && fillEnabled ? fillColor : null,
        strokeWidth,
        closed,
        shapeKind: kind,
      });
    },
    [addStroke, fillColor, fillEnabled, shapeKind, strokeColor, strokeWidth]
  );

  return {
    character,
    activeLayer,
    activeLayerId,
    setActiveLayerId,
    activeTool,
    setActiveTool,
    shapeKind,
    setShapeKind,
    selectedBone,
    selectedRestBone,
    selectedBoneId,
    setSelectedBoneId,
    selectedPoint,
    setSelectedPoint,
    selectedPoints,
    setSelectedPoints,
    selectMode,
    setSelectMode,
    selectedShape,
    setSelectedShape,
    selectedKeyframe,
    setSelectedKeyframe,
    // Style
    strokeColor,
    setStrokeColor,
    fillColor,
    setFillColor,
    fillEnabled,
    setFillEnabled,
    strokeWidth,
    setStrokeWidth,
    copiedStyle,
    copyStyle,
    pasteStyle,
    resetStyle,
    styleAdvanced,
    setStyleAdvanced,
    checkerSelection,
    setCheckerSelection,
    // Bone flags
    linkBones,
    setLinkBones,
    showBones,
    setShowBones,
    showVectors,
    setShowVectors,
    // Timeline
    currentFrame,
    setCurrentFrame,
    fps,
    totalFrames,
    isPlaying,
    setIsPlaying,
    loopEnabled,
    setLoopEnabled,
    onionSkinEnabled,
    setOnionSkinEnabled,
    relativeOnions,
    setRelativeOnions,
    selectedLayerOnly,
    setSelectedLayerOnly,
    defaultEasing,
    setDefaultEasing,
    restBones,
    posedBones,
    boneKeyframes,
    switchGroups,
    switchKeyframes,
    switchIndices,
    // Viewport
    zoom,
    setZoom,
    pan,
    setPan,
    resetView,
    // History
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo,
    redo,
    pushSnapshotOnly,
    toast,
    showToast,
    setToast,
    // Drawing actions
    addStroke,
    addShapeFromDrag,
    eraseAtPoint,
    fillShapeAtPoint,
    deleteShapeAtPoint,
    pickStyleAtPoint,
    hitTestShapeAtPoint,
    moveShapeLive,
    applyStyleToSelectedShape,
    deleteSelectedShape,
    applyWidthAtPoint,
    simplifyStrokeAtPoint,
    addPointAt,
    getPointWorldPos,
    worldDeltaToRestDelta,
    moveVectorPointLive,
    moveSelectedPointsLive,
    findNearestPoint,
    collectPointsInRect,
    togglePointInSelection,
    selectPointsInRect,
    selectAllPoints,
    clearPointSelection,
    deleteSelectedPoints,
    // Bone actions
    findNearestBone,
    addBoneFromDrag,
    updateBoneMeta,
    reparentBone,
    deleteBone,
    poseBoneLive,
    setBoneStrengthLive,
    bindPointsToBone,
    bindPointToSelectedBone,
    bindSelectedPointsToBone,
    bindPointsInRect,
    unbindPointsBatch,
    unbindPoint,
    unbindSelectedPoints,
    unbindPointsInRect,
    releaseAllPointBindings,
    bindLayerToBone,
    linkBoneToSwitchGroup,
    addSmartActionPreset,
    addHumanoidPreset,
    // Layer & Reference actions
    addVectorLayer,
    duplicateLayer,
    deleteLayer,
    updateLayerProps,
    updateLayerTransformLive,
    moveLayerOrder,
    importReferencePicture,
    // Keyframes & Audio
    addKeyframeAtCurrentFrame,
    removeKeyframeAtCurrentFrame,
    moveBoneKeyframe,
    moveSwitchKeyframe,
    setSwitchLayerAtCurrentFrame,
    importAudioFile,
    removeAudioTrack,
    runAutoLipSync,
    // File & presets
    openMohoFile,
    saveMohoFile,
    loadStarterDragon,
    loadHumanDemo,
    newBlankScene,
  };
}

export type StudioViewModel = ReturnType<typeof useStudioViewModel>;
