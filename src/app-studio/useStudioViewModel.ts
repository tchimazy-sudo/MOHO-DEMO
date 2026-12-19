import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioTrack,
  BindPointsHelper,
  Bone,
  BoneHierarchy,
  BoneKeyframe,
  Character,
  DEFAULT_BONE_COLOR,
  KeyframeEasing,
  Layer,
  ShapeKind,
  StagePoint,
  SwitchGroupHelper,
  SwitchKeyframe,
  VectorPoint,
  VectorStroke,
  createBlankCharacter,
  createBoneFromEndpoints,
  createCirclePoints,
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
} from '../shared-core';
import { StudioToolId } from './studioTools';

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
  const [selectedPoint, setSelectedPoint] = useState<{ layerId: string; strokeId: string; pointId: string } | null>(null);
  const [selectedKeyframe, setSelectedKeyframe] = useState<{ type: 'bone' | 'switch'; frame: number; id: string } | null>(null);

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

  // Switch indices at current frame
  const switchIndices = useMemo(
    () => SwitchGroupHelper.evaluateSwitchIndicesAtFrame(switchGroups, switchKeyframes, currentFrame),
    [switchGroups, switchKeyframes, currentFrame]
  );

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
      for (const layer of character.layers) {
        if (!layer.visible || layer.kind === 'reference') continue;
        for (let s = layer.strokes.length - 1; s >= 0; s--) {
          const st = layer.strokes[s];
          const hitInside = st.closed && st.points.length >= 3 && isPointInPolygon(pt, st.points);
          const hitEdge = st.points.some((p, i) =>
            distanceBetween(p, pt) < 14 ||
            (i < st.points.length - 1 && distancePointToSegment(pt, p, st.points[i + 1]).distance < 14)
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
            if (selectLayerToo) setActiveLayerId(layer.id);
            showToast('Style sampled');
            return true;
          }
        }
      }
      return false;
    },
    [character.layers, showToast]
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

  const moveVectorPointLive = useCallback((layerId: string, strokeId: string, pointId: string, pt: StagePoint) => {
    setCharacter((prev) => ({
      ...prev,
      layers: prev.layers.map((l) =>
        l.id === layerId
          ? {
              ...l,
              strokes: l.strokes.map((s) =>
                s.id === strokeId
                  ? { ...s, points: s.points.map((p) => (p.id === pointId ? { ...p, x: pt.x, y: pt.y } : p)) }
                  : s
              ),
            }
          : l
      ),
    }));
  }, []);

  const findNearestPoint = useCallback(
    (pt: StagePoint, radius = 16): { layerId: string; strokeId: string; pointId: string; x: number; y: number } | null => {
      const layersToCheck = activeLayer && activeLayer.kind !== 'reference' && !activeLayer.locked
        ? [activeLayer, ...character.layers.filter((l) => l.id !== activeLayer.id)]
        : character.layers;
      let best: { layerId: string; strokeId: string; pointId: string; x: number; y: number; dist: number } | null = null;
      for (const layer of layersToCheck) {
        if (!layer.visible || layer.locked || layer.kind === 'reference') continue;
        for (const st of layer.strokes) {
          for (const p of st.points) {
            const d = distanceBetween(pt, p);
            if (d <= radius && (!best || d < best.dist)) {
              best = { layerId: layer.id, strokeId: st.id, pointId: p.id, x: p.x, y: p.y, dist: d };
            }
          }
        }
        if (best && layer.id === activeLayer?.id) break;
      }
      return best ? { layerId: best.layerId, strokeId: best.strokeId, pointId: best.pointId, x: best.x, y: best.y } : null;
    },
    [activeLayer, character.layers]
  );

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

  const bindPointToSelectedBone = useCallback(
    (pointId: string) => {
      if (!selectedBoneId) {
        showToast('Select a bone first');
        return;
      }
      commitChange('Bind Point', (prev) => ({
        ...prev,
        pointBindings: BindPointsHelper.bindPoint(prev.pointBindings ?? {}, pointId, selectedBoneId),
      }));
      showToast('Point bound to bone');
    },
    [commitChange, selectedBoneId, showToast]
  );

  const unbindPoint = useCallback(
    (pointId: string) => {
      commitChange('Unbind Point', (prev) => ({
        ...prev,
        pointBindings: BindPointsHelper.unbindPoint(prev.pointBindings ?? {}, pointId),
      }));
      showToast('Point released');
    },
    [commitChange, showToast]
  );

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
    applyWidthAtPoint,
    simplifyStrokeAtPoint,
    addPointAt,
    moveVectorPointLive,
    findNearestPoint,
    // Bone actions
    findNearestBone,
    addBoneFromDrag,
    updateBoneMeta,
    reparentBone,
    deleteBone,
    poseBoneLive,
    setBoneStrengthLive,
    bindPointToSelectedBone,
    unbindPoint,
    bindLayerToBone,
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
    newBlankScene,
  };
}

export type StudioViewModel = ReturnType<typeof useStudioViewModel>;
