import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BindPoints,
  BindPointsHelper,
  Bone,
  BoneHierarchy,
  BoneSwitch,
  BoneSwitchHelper,
  Character,
  DEFAULT_BONE_COLOR,
  Layer,
  RigTool,
  SmartBoneConfig,
  StagePoint,
  SwitchGroup,
  createBoneFromEndpoints,
  createDefaultCharacter,
  createHumanoidSkeleton,
  distanceBetween,
  distancePointToBone,
  downloadMohoFile,
  generateId,
  getBoneTip,
  parseMohoFile,
} from '../shared-core';

interface HistoryEntry {
  character: Character;
  label: string;
}

const RIG_AUTOSAVE_KEY = 'moho_rig_autosave_v1';
const STUDIO_SHARED_KEY = 'moho_studio_shared_v1';
const MAX_HISTORY = 60;

function cloneCharacter(char: Character): Character {
  return JSON.parse(JSON.stringify(char)) as Character;
}

function loadInitialCharacter(): Character {
  if (typeof window !== 'undefined') {
    try {
      const shared = window.localStorage.getItem(STUDIO_SHARED_KEY);
      if (shared) return parseMohoFile(shared);
      const savedRig = window.localStorage.getItem(RIG_AUTOSAVE_KEY);
      if (savedRig) return parseMohoFile(savedRig);
      const savedDraw = window.localStorage.getItem('moho_draw_autosave_v1');
      if (savedDraw) return parseMohoFile(savedDraw);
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
  switchGroups: SwitchGroup[];
  boneSwitches: BoneSwitch;
  activeTool: RigTool;
  selectedBoneId: string | null;
  selectedBone: Bone | null;
  selectedSwitchGroupId: string | null;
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
  selectSwitchGroup: (switchGroupId: string | null) => void;
  setActiveBoneColor: (color: string) => void;
  setActiveBoneStrength: (strength: number) => void;
  setZoom: (zoom: number) => void;
  setPanOffset: (offset: StagePoint | ((prev: StagePoint) => StagePoint)) => void;
  zoomByFactor: (factor: number, screenPivot?: StagePoint) => void;
  resetView: (viewportWidth?: number, viewportHeight?: number) => void;

  undo: () => void;
  redo: () => void;
  pushUndoSnapshot: (snapshot?: Character, label?: string) => void;

  createBone: (start: StagePoint, end: StagePoint) => Bone;
  addHumanoidPreset: () => void;
  hitTestBone: (stagePt: StagePoint) => BoneHitResult | null;
  moveBoneBy: (boneId: string, dx: number, dy: number) => void;
  rotateBoneTipTo: (boneId: string, tipStagePt: StagePoint) => void;
  renameBone: (boneId: string, name: string) => void;
  deleteBone: (boneId: string) => void;
  reparentBone: (childId: string, newParentId: string | null) => boolean;
  setBoneStrength: (boneId: string, strength: number, recordUndo?: boolean) => void;
  setBoneScale: (boneId: string, scale: number, recordUndo?: boolean) => void;
  setBoneColor: (boneId: string, color: string) => void;
  updateSmartBone: (boneId: string, config: SmartBoneConfig) => void;

  bindPointAt: (stagePt: StagePoint) => boolean;
  unbindAt: (stagePt: StagePoint) => boolean;
  bindLayerToBone: (layerId: string, boneId: string | null) => void;

  toggleLayerVisibility: (layerId: string) => void;

  // Switch Group + Bone Switch actions
  convertLayersToSwitchGroup: (name: string, layerIds: string[]) => SwitchGroup | null;
  createMouthVowelSwitchGroup: (name?: string) => SwitchGroup;
  addSwitchLayer: (switchGroupId: string, layerName: string) => void;
  renameSwitchGroup: (switchGroupId: string, name: string) => void;
  renameSwitchLayer: (layerId: string, name: string) => void;
  reorderSwitchLayer: (
    switchGroupId: string,
    layerId: string,
    direction: 'up' | 'down'
  ) => void;
  deleteSwitchLayer: (switchGroupId: string, layerId: string) => void;
  deleteSwitchGroup: (switchGroupId: string) => void;
  setSwitchCurrentIndex: (switchGroupId: string, index: number) => void;
  linkBoneToSwitchGroup: (boneId: string, switchGroupId: string | null) => void;

  openMohoFile: (file: File) => Promise<void>;
  saveMohoFile: () => void;
  dismissToast: () => void;
}

export function useRigViewModel(): RigViewModel {
  const [character, setCharacter] = useState<Character>(() => loadInitialCharacter());
  const [activeTool, setActiveTool] = useState<RigTool>('BONE');
  const [selectedBoneId, setSelectedBoneId] = useState<string | null>(null);
  const [selectedSwitchGroupId, setSelectedSwitchGroupId] = useState<string | null>(
    () => loadInitialCharacter().switchGroups?.[0]?.id ?? null
  );
  const [activeBoneColor, setActiveBoneColorState] = useState<string>(DEFAULT_BONE_COLOR);
  const [activeBoneStrength, setActiveBoneStrengthState] = useState<number>(80);
  const [zoom, setZoomState] = useState<number>(0.85);
  const [panOffset, setPanOffset] = useState<StagePoint>({ x: 0, y: 0 });
  const [openedFileName, setOpenedFileName] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const pastRef = useRef<HistoryEntry[]>([]);
  const futureRef = useRef<HistoryEntry[]>([]);
  const [, setHistoryTick] = useState(0);

  const characterRef = useRef(character);
  characterRef.current = character;

  const selectedBoneIdRef = useRef(selectedBoneId);
  selectedBoneIdRef.current = selectedBoneId;

  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const bones = character.bones ?? [];
  const pointBindings = character.pointBindings ?? {};
  const switchGroups = character.switchGroups ?? [];
  const boneSwitches = character.boneSwitches ?? {};
  const selectedBone = bones.find((b) => b.id === selectedBoneId) ?? null;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (selectedBoneId && !bones.some((b) => b.id === selectedBoneId)) {
      setSelectedBoneId(null);
    }
  }, [bones, selectedBoneId]);

  useEffect(() => {
    if (
      selectedSwitchGroupId &&
      !switchGroups.some((sg) => sg.id === selectedSwitchGroupId)
    ) {
      setSelectedSwitchGroupId(switchGroups[0]?.id ?? null);
    }
  }, [switchGroups, selectedSwitchGroupId]);

  useEffect(() => {
    if (selectedBone) {
      setActiveBoneColorState(selectedBone.color);
      setActiveBoneStrengthState(selectedBone.strength);
    }
  }, [selectedBone]);

  // Persist to rig & shared studio autosave
  useEffect(() => {
    try {
      const payload = JSON.stringify({ format: 'moho-draw-v1', version: 2, character });
      window.localStorage.setItem(RIG_AUTOSAVE_KEY, payload);
      window.localStorage.setItem(STUDIO_SHARED_KEY, payload);
    } catch {
      // Ignore storage quota errors
    }
  }, [character]);

  const pushUndoSnapshot = useCallback((snapshot?: Character, label = 'Rig Edit') => {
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
    setHistoryTick((t) => t + 1);
    showToast(`Redone - ${next.label}`);
  }, [showToast]);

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

  const createBone = useCallback(
    (start: StagePoint, end: StagePoint): Bone => {
      pushUndoSnapshot(undefined, 'Create Bone');
      const currentBones = characterRef.current.bones ?? [];
      const newId = generateId('bone');

      let parentId: string | null =
        selectedBoneIdRef.current &&
        currentBones.some((b) => b.id === selectedBoneIdRef.current)
          ? selectedBoneIdRef.current
          : null;
      let effectiveStart = { x: start.x, y: start.y };

      // Snap to nearest bone tip if starting close to a tip
      const tipThreshold = 34;
      let snapped = false;
      for (const bone of currentBones) {
        const tip = getBoneTip(bone);
        if (distanceBetween(start, tip) <= tipThreshold) {
          effectiveStart = { x: tip.x, y: tip.y };
          parentId = bone.id;
          snapped = true;
          break;
        }
      }

      // Auto-parent to nearest bone above/nearby when no parent explicitly selected
      if (!snapped && !parentId && currentBones.length > 0) {
        const nearest = BoneHierarchy.findNearestParentBone(currentBones, start);
        if (nearest) parentId = nearest.bone.id;
      }

      const dragLen = distanceBetween(effectiveStart, end);
      const effectiveEnd: StagePoint =
        dragLen < 10 ? { x: effectiveStart.x, y: effectiveStart.y - 70 } : end;

      const boneName = `Bone ${currentBones.length + 1}`;
      const newBone = createBoneFromEndpoints(
        newId,
        boneName,
        effectiveStart,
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
      if (parentId) {
        const parentName = currentBones.find((b) => b.id === parentId)?.name ?? 'Bone';
        showToast(`Created "${boneName}" connected to ${parentName}`);
      }
      return newBone;
    },
    [activeBoneColor, activeBoneStrength, pushUndoSnapshot, showToast]
  );

  const addHumanoidPreset = useCallback(() => {
    pushUndoSnapshot(undefined, 'Add Humanoid Rig');
    const char = characterRef.current;
    const skeleton = createHumanoidSkeleton(char.width / 2, char.height / 2 + 40);
    setCharacter((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      bones: [...(prev.bones ?? []), ...skeleton],
    }));
    if (skeleton[0]) setSelectedBoneId(skeleton[0].id);
    showToast('Added connected Humanoid Rig (Hips, Spine, Head, Arms, Legs)');
  }, [pushUndoSnapshot, showToast]);

  const hitTestBone = useCallback((stagePt: StagePoint): BoneHitResult | null => {
    const currentBones = characterRef.current.bones ?? [];
    const tipThreshold = 16 / Math.max(0.25, zoomRef.current);
    const bodyThreshold = 16 / Math.max(0.25, zoomRef.current);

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

  const getAllDescendantIds = (bones: Bone[], rootId: string): string[] => {
    const children = bones.filter((b) => b.parentId === rootId);
    let ids = children.map((c) => c.id);
    for (const child of children) {
      ids = [...ids, ...getAllDescendantIds(bones, child.id)];
    }
    return ids;
  };

  const moveBoneBy = useCallback((boneId: string, dx: number, dy: number) => {
    setCharacter((prev) => {
      const bones = prev.bones ?? [];
      const descendantIds = new Set(getAllDescendantIds(bones, boneId));
      descendantIds.add(boneId);

      const boundPtIds = new Set<string>();
      for (const [ptId, bId] of Object.entries(prev.pointBindings ?? {})) {
        if (descendantIds.has(bId)) boundPtIds.add(ptId);
      }

      const nextBones = bones.map((b) =>
        descendantIds.has(b.id) ? { ...b, x: b.x + dx, y: b.y + dy } : b
      );

      const nextLayers = (prev.layers ?? []).map((layer) => {
        const layerBoundToChain = Boolean(layer.boundBoneId && descendantIds.has(layer.boundBoneId));
        return {
          ...layer,
          strokes: layer.strokes.map((stroke) => ({
            ...stroke,
            points: stroke.points.map((pt) =>
              boundPtIds.has(pt.id) || layerBoundToChain
                ? { ...pt, x: pt.x + dx, y: pt.y + dy }
                : pt
            ),
          })),
        };
      });

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        bones: nextBones,
        layers: nextLayers,
      };
    });
  }, []);

  const rotateBoneTipTo = useCallback((boneId: string, tipStagePt: StagePoint) => {
    setCharacter((prev) => {
      const bones = prev.bones ?? [];
      const target = bones.find((b) => b.id === boneId);
      if (!target) return prev;

      const newDx = tipStagePt.x - target.x;
      const newDy = tipStagePt.y - target.y;
      if (Math.hypot(newDx, newDy) < 2) return prev;

      const nextAngle = Math.atan2(newDy, newDx);
      const dAngle = nextAngle - target.angle;
      if (Math.abs(dAngle) < 0.0001) return prev;

      const intermediateMap = new Map<string, Bone>();
      const rootBone: Bone = { ...target, angle: nextAngle };
      intermediateMap.set(target.id, rootBone);

      const updateChildren = (parentId: string, pTip: StagePoint, delta: number) => {
        const kids = bones.filter((ch) => ch.parentId === parentId);
        for (const kid of kids) {
          const updatedKid: Bone = {
            ...kid,
            x: pTip.x,
            y: pTip.y,
            angle: kid.angle + delta,
          };
          intermediateMap.set(kid.id, updatedKid);
          updateChildren(kid.id, getBoneTip(updatedKid), delta);
        }
      };
      updateChildren(target.id, getBoneTip(rootBone), dAngle);

      const nextBones = bones.map((b) => intermediateMap.get(b.id) ?? b);
      const descendantIds = new Set(getAllDescendantIds(bones, boneId));
      descendantIds.add(boneId);

      const cos = Math.cos(dAngle);
      const sin = Math.sin(dAngle);
      const pivotX = target.x;
      const pivotY = target.y;

      const nextLayers = (prev.layers ?? []).map((layer) => {
        const layerBoundToChain = Boolean(layer.boundBoneId && descendantIds.has(layer.boundBoneId));
        return {
          ...layer,
          strokes: layer.strokes.map((stroke) => ({
            ...stroke,
            points: stroke.points.map((pt) => {
              const ptBoneId = (prev.pointBindings ?? {})[pt.id];
              const ptBoundToChain = Boolean(ptBoneId && descendantIds.has(ptBoneId));
              if (!ptBoundToChain && !layerBoundToChain) return pt;
              const px = pt.x - pivotX;
              const py = pt.y - pivotY;
              return {
                ...pt,
                x: pivotX + (px * cos - py * sin),
                y: pivotY + (px * sin + py * cos),
              };
            }),
          })),
        };
      });

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        bones: nextBones,
        layers: nextLayers,
      };
    });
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
        boneSwitches: BoneSwitchHelper.unlinkBone(prev.boneSwitches ?? {}, boneId),
      }));
      if (selectedBoneIdRef.current === boneId) {
        setSelectedBoneId(null);
      }
    },
    [pushUndoSnapshot]
  );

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
      if (recordUndo) pushUndoSnapshot(undefined, 'Bone Strength');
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

  const setBoneScale = useCallback(
    (boneId: string, scale: number, recordUndo = true) => {
      const clamped = Math.max(0.25, Math.min(3, Number(scale.toFixed(2))));
      if (recordUndo) pushUndoSnapshot(undefined, 'Scale Bone');
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        bones: (prev.bones ?? []).map((b) =>
          b.id === boneId ? { ...b, scale: clamped } : b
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

  const bindPointAt = useCallback(
    (stagePt: StagePoint): boolean => {
      const currentBones = characterRef.current.bones ?? [];
      const boneId = selectedBoneIdRef.current;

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
            boneId
          ),
        }));
        return true;
      }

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

  const bindLayerToBone = useCallback(
    (layerId: string, boneId: string | null) => {
      pushUndoSnapshot(undefined, boneId ? 'Bind Layer' : 'Unbind Layer');
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: prev.layers.map((l) =>
          l.id === layerId ? { ...l, boundBoneId: boneId } : l
        ),
      }));
      const layerName = characterRef.current.layers.find((l) => l.id === layerId)?.name ?? 'Layer';
      const boneName = boneId ? characterRef.current.bones?.find((b) => b.id === boneId)?.name : null;
      showToast(boneName ? `Bound "${layerName}" to ${boneName}` : `Unbound "${layerName}"`);
    },
    [pushUndoSnapshot, showToast]
  );

  const toggleLayerVisibility = useCallback(
    (layerId: string) => {
      pushUndoSnapshot(undefined, 'Layer Visibility');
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

  // Switch Group: Convert selected layers to Switch Group
  const convertLayersToSwitchGroup = useCallback(
    (name: string, layerIds: string[]): SwitchGroup | null => {
      const validIds = layerIds.filter((id) =>
        characterRef.current.layers.some((l) => l.id === id)
      );
      if (validIds.length === 0) {
        showToast('Select at least one layer to convert into a Switch Group.');
        return null;
      }
      pushUndoSnapshot();
      const newGroup: SwitchGroup = {
        id: generateId('switch'),
        name: name.trim() || `Switch ${(characterRef.current.switchGroups?.length ?? 0) + 1}`,
        layers: validIds,
        currentIndex: 0,
      };
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        switchGroups: [...(prev.switchGroups ?? []), newGroup],
      }));
      setSelectedSwitchGroupId(newGroup.id);
      showToast(`Created Switch Group "${newGroup.name}"`);
      return newGroup;
    },
    [pushUndoSnapshot, showToast]
  );

  const createMouthVowelSwitchGroup = useCallback(
    (name = 'Mouth'): SwitchGroup => {
      pushUndoSnapshot();
      const vowelNames = ['Mouth Rest', 'Mouth A', 'Mouth E', 'Mouth I', 'Mouth O', 'Mouth U'];
      const cx = characterRef.current.width / 2;
      const cy = characterRef.current.height / 2 + 40;

      // Create clean mouth vector shapes per vowel so Mouth A/E/I/O/U look visibly distinct!
      const newLayers: Layer[] = vowelNames.map((label, idx) => {
        const layerId = generateId('layer');
        const pts: Array<{ id: string; x: number; y: number }> = [];
        if (idx === 0) {
          // Rest: horizontal line
          pts.push(
            { id: generateId('pt'), x: cx - 32, y: cy },
            { id: generateId('pt'), x: cx + 32, y: cy }
          );
        } else {
          // Vowel mouth opening ellipse scaled per vowel
          const rx = idx === 4 || idx === 5 ? 20 : 34;
          const ry = idx === 1 ? 26 : idx === 2 ? 14 : idx === 3 ? 10 : idx === 4 ? 24 : 16;
          for (let s = 0; s < 8; s++) {
            const ang = (s / 8) * Math.PI * 2;
            pts.push({
              id: generateId('pt'),
              x: cx + Math.cos(ang) * rx,
              y: cy + Math.sin(ang) * ry,
            });
          }
        }

        return {
          id: layerId,
          name: label,
          visible: true,
          opacity: 1,
          strokes: [
            {
              id: generateId('stroke'),
              points: pts,
              color: '#18181B',
              fillColor: idx === 0 ? null : '#991B1B',
              strokeWidth: 4,
              closed: idx !== 0,
              shapeKind: idx === 0 ? 'line' : 'circle',
            },
          ],
        };
      });

      const newGroup: SwitchGroup = {
        id: generateId('switch'),
        name,
        layers: newLayers.map((l) => l.id),
        currentIndex: 0,
      };

      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: [...newLayers, ...prev.layers],
        switchGroups: [...(prev.switchGroups ?? []), newGroup],
      }));
      setSelectedSwitchGroupId(newGroup.id);
      showToast(`Created "${name}" Switch Group (Rest, A, E, I, O, U)`);
      return newGroup;
    },
    [pushUndoSnapshot, showToast]
  );

  const addSwitchLayer = useCallback(
    (switchGroupId: string, layerName: string) => {
      const trimmed = layerName.trim();
      if (!trimmed) return;
      pushUndoSnapshot();
      const newLayerId = generateId('layer');
      const newLayer: Layer = {
        id: newLayerId,
        name: trimmed,
        visible: true,
        opacity: 1,
        strokes: [],
      };
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        layers: [newLayer, ...prev.layers],
        switchGroups: (prev.switchGroups ?? []).map((sg) =>
          sg.id === switchGroupId
            ? { ...sg, layers: [...sg.layers, newLayerId] }
            : sg
        ),
      }));
    },
    [pushUndoSnapshot]
  );

  const renameSwitchGroup = useCallback(
    (switchGroupId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        switchGroups: (prev.switchGroups ?? []).map((sg) =>
          sg.id === switchGroupId ? { ...sg, name: trimmed } : sg
        ),
      }));
    },
    [pushUndoSnapshot]
  );

  const renameSwitchLayer = useCallback(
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

  const reorderSwitchLayer = useCallback(
    (switchGroupId: string, layerId: string, direction: 'up' | 'down') => {
      const group = (characterRef.current.switchGroups ?? []).find(
        (sg) => sg.id === switchGroupId
      );
      if (!group) return;
      const idx = group.layers.indexOf(layerId);
      if (idx === -1) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= group.layers.length) return;

      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        switchGroups: (prev.switchGroups ?? []).map((sg) => {
          if (sg.id !== switchGroupId) return sg;
          const next = [...sg.layers];
          const [moved] = next.splice(idx, 1);
          next.splice(targetIdx, 0, moved);
          let nextCurrent = sg.currentIndex;
          if (sg.currentIndex === idx) nextCurrent = targetIdx;
          else if (sg.currentIndex === targetIdx) nextCurrent = idx;
          return { ...sg, layers: next, currentIndex: nextCurrent };
        }),
      }));
    },
    [pushUndoSnapshot]
  );

  const deleteSwitchLayer = useCallback(
    (switchGroupId: string, layerId: string) => {
      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        switchGroups: (prev.switchGroups ?? []).map((sg) => {
          if (sg.id !== switchGroupId) return sg;
          const nextLayers = sg.layers.filter((id) => id !== layerId);
          return {
            ...sg,
            layers: nextLayers,
            currentIndex: Math.min(sg.currentIndex, Math.max(0, nextLayers.length - 1)),
          };
        }),
      }));
    },
    [pushUndoSnapshot]
  );

  const deleteSwitchGroup = useCallback(
    (switchGroupId: string) => {
      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        switchGroups: (prev.switchGroups ?? []).filter((sg) => sg.id !== switchGroupId),
        switchKeyframes: (prev.switchKeyframes ?? []).filter(
          (kf) => kf.switchGroupId !== switchGroupId
        ),
        boneSwitches: BoneSwitchHelper.unlinkSwitchGroup(
          prev.boneSwitches ?? {},
          switchGroupId
        ),
      }));
    },
    [pushUndoSnapshot]
  );

  const setSwitchCurrentIndex = useCallback((switchGroupId: string, index: number) => {
    setCharacter((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      switchGroups: (prev.switchGroups ?? []).map((sg) => {
        if (sg.id !== switchGroupId) return sg;
        const clamped = Math.max(0, Math.min(Math.max(0, sg.layers.length - 1), index));
        return { ...sg, currentIndex: clamped };
      }),
    }));
  }, []);

  const linkBoneToSwitchGroup = useCallback(
    (boneId: string, switchGroupId: string | null) => {
      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        boneSwitches: switchGroupId
          ? BoneSwitchHelper.linkBone(prev.boneSwitches ?? {}, boneId, switchGroupId)
          : BoneSwitchHelper.unlinkBone(prev.boneSwitches ?? {}, boneId),
      }));
      const boneName = bones.find((b) => b.id === boneId)?.name ?? 'Bone';
      const sgName = switchGroupId
        ? switchGroups.find((sg) => sg.id === switchGroupId)?.name
        : null;
      showToast(
        sgName
          ? `Linked "${boneName}" to Switch Group "${sgName}"`
          : `Unlinked "${boneName}" from Switch Group`
      );
    },
    [bones, pushUndoSnapshot, showToast, switchGroups]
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
        setSelectedSwitchGroupId(loaded.switchGroups?.[0]?.id ?? null);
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
    switchGroups,
    boneSwitches,
    activeTool,
    selectedBoneId,
    selectedBone,
    selectedSwitchGroupId,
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
    selectSwitchGroup: setSelectedSwitchGroupId,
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
    addHumanoidPreset,
    hitTestBone,
    moveBoneBy,
    rotateBoneTipTo,
    renameBone,
    deleteBone,
    reparentBone,
    setBoneStrength,
    setBoneScale,
    setBoneColor,
    updateSmartBone,

    bindPointAt,
    unbindAt,
    bindLayerToBone,

    toggleLayerVisibility,

    convertLayersToSwitchGroup,
    createMouthVowelSwitchGroup,
    addSwitchLayer,
    renameSwitchGroup,
    renameSwitchLayer,
    reorderSwitchLayer,
    deleteSwitchLayer,
    deleteSwitchGroup,
    setSwitchCurrentIndex,
    linkBoneToSwitchGroup,

    openMohoFile,
    saveMohoFile,
    dismissToast: () => setToastMessage(null),
  };
}
