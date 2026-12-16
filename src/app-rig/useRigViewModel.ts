import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BindPoints,
  BindPointsHelper,
  Bone,
  BoneHierarchy,
  Character,
  DEFAULT_BONE_COLOR,
  RigTool,
  SmartBoneConfig,
  StagePoint,
  createBoneFromEndpoints,
  createDefaultCharacter,
  distanceBetween,
  distancePointToBone,
  downloadMohoFile,
  generateId,
  getBoneTip,
  parseMohoFile,
} from '../shared-core';

const RIG_AUTOSAVE_KEY = 'moho_rig_autosave_v1';
const MAX_HISTORY = 60;

function cloneCharacter(char: Character): Character {
  return JSON.parse(JSON.stringify(char)) as Character;
}

function loadInitialCharacter(): Character {
  if (typeof window !== 'undefined') {
    try {
      const savedRig = window.localStorage.getItem(RIG_AUTOSAVE_KEY);
      if (savedRig) {
        return parseMohoFile(savedRig);
      }
      const savedDraw = window.localStorage.getItem('moho_draw_autosave_v1');
      if (savedDraw) {
        return parseMohoFile(savedDraw);
      }
    } catch {
      // Ignore corrupt autosave
    }
  }
  return createDefaultCharacter();
}

export interface BoneHitResult {
  boneId: string;
  part: 'TIP' | 'BODY';
}

export interface RigViewModel {
  character: Character;
  bones: Bone[];
  pointBindings: BindPoints;
  activeTool: RigTool;
  selectedBoneId: string | null;
  selectedBone: Bone | null;
  activeBoneColor: string;
  activeBoneStrength: number;
  zoom: number;
  panOffset: StagePoint;
  openedFileName: string | null;
  canUndo: boolean;
  canRedo: boolean;
  toastMessage: string | null;

  setActiveTool: (tool: RigTool) => void;
  selectBone: (boneId: string | null) => void;
  setActiveBoneColor: (color: string) => void;
  setActiveBoneStrength: (strength: number) => void;
  setZoom: (zoom: number) => void;
  setPanOffset: (offset: StagePoint | ((prev: StagePoint) => StagePoint)) => void;
  zoomByFactor: (factor: number, screenPivot?: StagePoint) => void;
  resetView: (viewportWidth?: number, viewportHeight?: number) => void;

  undo: () => void;
  redo: () => void;
  pushUndoSnapshot: (snapshot?: Character) => void;

  createBone: (start: StagePoint, end: StagePoint) => Bone;
  hitTestBone: (stagePt: StagePoint) => BoneHitResult | null;
  moveBoneBy: (boneId: string, dx: number, dy: number) => void;
  rotateBoneTipTo: (boneId: string, tipStagePt: StagePoint) => void;
  renameBone: (boneId: string, name: string) => void;
  deleteBone: (boneId: string) => void;
  reparentBone: (childId: string, newParentId: string | null) => boolean;
  setBoneStrength: (boneId: string, strength: number, recordUndo?: boolean) => void;
  setBoneColor: (boneId: string, color: string) => void;
  updateSmartBone: (boneId: string, config: SmartBoneConfig) => void;

  bindPointAt: (stagePt: StagePoint) => boolean;
  unbindAt: (stagePt: StagePoint) => boolean;

  toggleLayerVisibility: (layerId: string) => void;

  openMohoFile: (file: File) => Promise<void>;
  saveMohoFile: () => void;
  dismissToast: () => void;
}

export function useRigViewModel(): RigViewModel {
  const [character, setCharacter] = useState<Character>(() => loadInitialCharacter());
  const [activeTool, setActiveTool] = useState<RigTool>('BONE');
  const [selectedBoneId, setSelectedBoneId] = useState<string | null>(null);
  const [activeBoneColor, setActiveBoneColorState] = useState<string>(DEFAULT_BONE_COLOR);
  const [activeBoneStrength, setActiveBoneStrengthState] = useState<number>(80);
  const [zoom, setZoomState] = useState<number>(0.85);
  const [panOffset, setPanOffset] = useState<StagePoint>({ x: 0, y: 0 });
  const [openedFileName, setOpenedFileName] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const pastRef = useRef<Character[]>([]);
  const futureRef = useRef<Character[]>([]);
  const [, setHistoryTick] = useState(0);

  const characterRef = useRef(character);
  characterRef.current = character;

  const selectedBoneIdRef = useRef(selectedBoneId);
  selectedBoneIdRef.current = selectedBoneId;

  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const bones = character.bones ?? [];
  const pointBindings = character.pointBindings ?? {};
  const selectedBone = bones.find((b) => b.id === selectedBoneId) ?? null;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Keep selectedBoneId valid if bones change
  useEffect(() => {
    if (selectedBoneId && !bones.some((b) => b.id === selectedBoneId)) {
      setSelectedBoneId(null);
    }
  }, [bones, selectedBoneId]);

  // Sync color/strength controls with selected bone
  useEffect(() => {
    if (selectedBone) {
      setActiveBoneColorState(selectedBone.color);
      setActiveBoneStrengthState(selectedBone.strength);
    }
  }, [selectedBone]);

  // Autosave Rig workspace locally
  useEffect(() => {
    try {
      const payload = JSON.stringify({ format: 'moho-draw-v1', version: 1, character });
      window.localStorage.setItem(RIG_AUTOSAVE_KEY, payload);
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

  // BUG FIX #1: createBone works anywhere (including empty space), chains to selectedBoneId if set
  const createBone = useCallback(
    (start: StagePoint, end: StagePoint): Bone => {
      pushUndoSnapshot();
      const currentBones = characterRef.current.bones ?? [];
      const newId = generateId('bone');
      const parentId =
        selectedBoneIdRef.current &&
        currentBones.some((b) => b.id === selectedBoneIdRef.current)
          ? selectedBoneIdRef.current
          : null;

      // If tapped with minimal drag, create a clean 70px upright bone; otherwise use exact start->end
      const dragLen = distanceBetween(start, end);
      const effectiveEnd: StagePoint =
        dragLen < 10 ? { x: start.x, y: start.y - 70 } : end;

      const boneName = `Bone ${currentBones.length + 1}`;
      const newBone = createBoneFromEndpoints(
        newId,
        boneName,
        start,
        effectiveEnd,
        parentId,
        activeBoneColor,
        activeBoneStrength
      );

      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        bones: [...(prev.bones ?? []), newBone],
      }));
      setSelectedBoneId(newId);
      return newBone;
    },
    [activeBoneColor, activeBoneStrength, pushUndoSnapshot]
  );

  // BUG FIX #2: Hit-test tip first for rotation, then bone body for selection/move
  const hitTestBone = useCallback((stagePt: StagePoint): BoneHitResult | null => {
    const currentBones = characterRef.current.bones ?? [];
    const tipThreshold = 16 / Math.max(0.25, zoomRef.current);
    const bodyThreshold = 16 / Math.max(0.25, zoomRef.current);

    // Search top-most (last created) first
    for (let i = currentBones.length - 1; i >= 0; i--) {
      const bone = currentBones[i];
      const tip = getBoneTip(bone);
      if (distanceBetween(stagePt, tip) <= tipThreshold) {
        return { boneId: bone.id, part: 'TIP' };
      }
    }

    for (let i = currentBones.length - 1; i >= 0; i--) {
      const bone = currentBones[i];
      if (distancePointToBone(stagePt, bone) <= bodyThreshold) {
        return { boneId: bone.id, part: 'BODY' };
      }
    }

    return null;
  }, []);

  const moveBoneBy = useCallback((boneId: string, dx: number, dy: number) => {
    setCharacter((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      bones: (prev.bones ?? []).map((b) =>
        b.id === boneId ? { ...b, x: b.x + dx, y: b.y + dy } : b
      ),
    }));
  }, []);

  const rotateBoneTipTo = useCallback((boneId: string, tipStagePt: StagePoint) => {
    setCharacter((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      bones: (prev.bones ?? []).map((b) => {
        if (b.id !== boneId) return b;
        const dx = tipStagePt.x - b.x;
        const dy = tipStagePt.y - b.y;
        if (Math.hypot(dx, dy) < 2) return b;
        return { ...b, angle: Math.atan2(dy, dx) };
      }),
    }));
  }, []);

  const renameBone = useCallback(
    (boneId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        bones: (prev.bones ?? []).map((b) =>
          b.id === boneId ? { ...b, name: trimmed } : b
        ),
      }));
    },
    [pushUndoSnapshot]
  );

  const deleteBone = useCallback(
    (boneId: string) => {
      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        bones: BoneHierarchy.deleteBone(prev.bones ?? [], boneId),
        pointBindings: BindPointsHelper.unbindBone(prev.pointBindings ?? {}, boneId),
      }));
      if (selectedBoneIdRef.current === boneId) {
        setSelectedBoneId(null);
      }
    },
    [pushUndoSnapshot]
  );

  // BUG FIX #4: Reparent bone safely (prevents self/circular parentage)
  const reparentBone = useCallback(
    (childId: string, newParentId: string | null): boolean => {
      const currentBones = characterRef.current.bones ?? [];
      if (childId === newParentId) return false;
      if (newParentId && BoneHierarchy.isDescendant(currentBones, childId, newParentId)) {
        showToast('Cannot parent a bone to its own child.');
        return false;
      }

      const child = currentBones.find((b) => b.id === childId);
      const nextParent = newParentId
        ? currentBones.find((b) => b.id === newParentId)
        : null;
      if (!child) return false;

      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        bones: BoneHierarchy.reparentBone(prev.bones ?? [], childId, newParentId),
      }));
      showToast(
        nextParent
          ? `Parented "${child.name}" to "${nextParent.name}"`
          : `Unparented "${child.name}"`
      );
      return true;
    },
    [pushUndoSnapshot, showToast]
  );

  const setBoneStrength = useCallback(
    (boneId: string, strength: number, recordUndo = true) => {
      const clamped = Math.max(10, Math.min(300, Math.round(strength)));
      if (recordUndo) pushUndoSnapshot();
      setActiveBoneStrengthState(clamped);
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        bones: (prev.bones ?? []).map((b) =>
          b.id === boneId ? { ...b, strength: clamped } : b
        ),
      }));
    },
    [pushUndoSnapshot]
  );

  const setBoneColor = useCallback(
    (boneId: string, color: string) => {
      pushUndoSnapshot();
      setActiveBoneColorState(color);
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        bones: (prev.bones ?? []).map((b) =>
          b.id === boneId ? { ...b, color } : b
        ),
      }));
    },
    [pushUndoSnapshot]
  );

  const setActiveBoneColor = useCallback(
    (color: string) => {
      setActiveBoneColorState(color);
      if (selectedBoneIdRef.current) {
        setBoneColor(selectedBoneIdRef.current, color);
      }
    },
    [setBoneColor]
  );

  const setActiveBoneStrength = useCallback(
    (strength: number) => {
      const clamped = Math.max(10, Math.min(300, Math.round(strength)));
      setActiveBoneStrengthState(clamped);
      if (selectedBoneIdRef.current) {
        setBoneStrength(selectedBoneIdRef.current, clamped, false);
      }
    },
    [setBoneStrength]
  );

  const updateSmartBone = useCallback(
    (boneId: string, config: SmartBoneConfig) => {
      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        bones: (prev.bones ?? []).map((b) =>
          b.id === boneId ? { ...b, smartBone: config } : b
        ),
      }));
    },
    [pushUndoSnapshot]
  );

  // BUG FIX #3: BIND_POINTS binds tapped vector point to the selected bone
  const bindPointAt = useCallback(
    (stagePt: StagePoint): boolean => {
      const currentBones = characterRef.current.bones ?? [];
      let boneId = selectedBoneIdRef.current;

      // Search visible layers top-to-bottom for a point within hit tolerance
      const ptThreshold = 18 / Math.max(0.25, zoomRef.current);
      let closestPtId: string | null = null;
      let bestDist = ptThreshold;

      for (const layer of characterRef.current.layers) {
        if (!layer.visible) continue;
        for (const stroke of layer.strokes) {
          for (const pt of stroke.points) {
            const d = distanceBetween(stagePt, pt);
            if (d <= bestDist) {
              bestDist = d;
              closestPtId = pt.id;
            }
          }
        }
      }

      if (closestPtId) {
        if (!boneId || !currentBones.some((b) => b.id === boneId)) {
          showToast('Select a bone first before binding points.');
          return false;
        }
        pushUndoSnapshot();
        setCharacter((prev) => ({
          ...prev,
          updatedAt: new Date().toISOString(),
          pointBindings: BindPointsHelper.bindPoint(
            prev.pointBindings ?? {},
            closestPtId!,
            boneId!
          ),
        }));
        return true;
      }

      // If no point was tapped, allow tapping a bone directly to switch active bone for binding
      const hitBone = hitTestBone(stagePt);
      if (hitBone) {
        setSelectedBoneId(hitBone.boneId);
        return true;
      }

      return false;
    },
    [hitTestBone, pushUndoSnapshot, showToast]
  );

  const unbindAt = useCallback(
    (stagePt: StagePoint): boolean => {
      const ptThreshold = 18 / Math.max(0.25, zoomRef.current);
      const currentBindings = characterRef.current.pointBindings ?? {};
      let closestBoundPtId: string | null = null;
      let bestDist = ptThreshold;

      for (const layer of characterRef.current.layers) {
        if (!layer.visible) continue;
        for (const stroke of layer.strokes) {
          for (const pt of stroke.points) {
            if (!(pt.id in currentBindings)) continue;
            const d = distanceBetween(stagePt, pt);
            if (d <= bestDist) {
              bestDist = d;
              closestBoundPtId = pt.id;
            }
          }
        }
      }

      if (closestBoundPtId) {
        pushUndoSnapshot();
        setCharacter((prev) => ({
          ...prev,
          updatedAt: new Date().toISOString(),
          pointBindings: BindPointsHelper.unbindPoint(
            prev.pointBindings ?? {},
            closestBoundPtId!
          ),
        }));
        return true;
      }

      // If tapped directly on a bone with UNBIND, unbind all points from that bone
      const hitBone = hitTestBone(stagePt);
      if (hitBone) {
        const boundCount = BindPointsHelper.getBoundPointIds(
          currentBindings,
          hitBone.boneId
        ).length;
        if (boundCount > 0) {
          pushUndoSnapshot();
          setCharacter((prev) => ({
            ...prev,
            updatedAt: new Date().toISOString(),
            pointBindings: BindPointsHelper.unbindBone(
              prev.pointBindings ?? {},
              hitBone.boneId
            ),
          }));
          showToast(`Unbound ${boundCount} points`);
          return true;
        }
      }

      return false;
    },
    [hitTestBone, pushUndoSnapshot, showToast]
  );

  // Read-only Layers Panel action (visibility only)
  const toggleLayerVisibility = useCallback(
    (layerId: string) => {
      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.map((l) =>
          l.id === layerId ? { ...l, visible: !l.visible } : l
        ),
      }));
    },
    [pushUndoSnapshot]
  );

  const openMohoFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const loaded = parseMohoFile(text);
        pushUndoSnapshot();
        setCharacter(loaded);
        setOpenedFileName(file.name);
        setSelectedBoneId(loaded.bones?.[0]?.id ?? null);
        showToast(`Opened ${file.name} (${loaded.layers.length} layers)`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to open .moho file.');
      }
    },
    [pushUndoSnapshot, showToast]
  );

  const saveMohoFile = useCallback(() => {
    const filename = openedFileName || `${characterRef.current.name}.moho`;
    downloadMohoFile(characterRef.current, filename);
    showToast(`Saved ${filename}`);
  }, [openedFileName, showToast]);

  return {
    character,
    bones,
    pointBindings,
    activeTool,
    selectedBoneId,
    selectedBone,
    activeBoneColor,
    activeBoneStrength,
    zoom,
    panOffset,
    openedFileName,
    canUndo: pastRef.current.length > 0,
    canRedo: futureRef.current.length > 0,
    toastMessage,

    setActiveTool,
    selectBone: setSelectedBoneId,
    setActiveBoneColor,
    setActiveBoneStrength,
    setZoom,
    setPanOffset,
    zoomByFactor,
    resetView,

    undo,
    redo,
    pushUndoSnapshot,

    createBone,
    hitTestBone,
    moveBoneBy,
    rotateBoneTipTo,
    renameBone,
    deleteBone,
    reparentBone,
    setBoneStrength,
    setBoneColor,
    updateSmartBone,

    bindPointAt,
    unbindAt,

    toggleLayerVisibility,

    openMohoFile,
    saveMohoFile,
    dismissToast: () => setToastMessage(null),
  };
}
