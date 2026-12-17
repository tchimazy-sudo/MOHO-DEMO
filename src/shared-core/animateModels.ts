import { Bone, getBoneTip } from './rigModels';
import { StagePoint } from './models';

export interface SwitchGroup {
  id: string;
  name: string;
  layers: string[]; // List<LayerId>
  currentIndex: number;
}

export interface SwitchKeyframe {
  frame: number;
  switchGroupId: string;
  layerIndex: number;
}

export interface AudioTrack {
  filePath: string;
  startFrame: number;
  durationFrames: number;
  waveformData: number[];
  volume?: number;
  muted?: boolean;
  audioDataUrl?: string;
}

/**
 * Maps boneId -> switchGroupId (bone controls switch)
 */
export type BoneSwitch = Record<string, string>;

export interface BoneKeyframe {
  frame: number;
  boneId: string;
  x: number;
  y: number;
  angle: number;
}

export type AnimateTool =
  | 'SELECT_POSE'
  | 'HAND'
  | 'ZOOM';

export const SwitchGroupHelper = {
  /**
   * Returns a Set of layerIds that belong to ANY SwitchGroup,
   * and a Set of layerIds that are currently ACTIVE (visible) in their SwitchGroup.
   */
  getSwitchVisibility(
    switchGroups: SwitchGroup[],
    overrideIndices?: Record<string, number>
  ): { controlledLayerIds: Set<string>; activeLayerIds: Set<string> } {
    const controlledLayerIds = new Set<string>();
    const activeLayerIds = new Set<string>();

    for (const group of switchGroups) {
      if (group.layers.length === 0) continue;
      for (const lid of group.layers) {
        controlledLayerIds.add(lid);
      }
      const rawIdx = overrideIndices?.[group.id] ?? group.currentIndex;
      const clampedIdx = Math.max(0, Math.min(group.layers.length - 1, rawIdx));
      const activeId = group.layers[clampedIdx];
      if (activeId) {
        activeLayerIds.add(activeId);
      }
    }

    return { controlledLayerIds, activeLayerIds };
  },

  /**
   * Evaluates active layerIndex for every SwitchGroup at a given animation frame
   * using SwitchKeyframes (most recent keyframe <= frame).
   */
  evaluateSwitchIndicesAtFrame(
    switchGroups: SwitchGroup[],
    switchKeyframes: SwitchKeyframe[],
    frame: number
  ): Record<string, number> {
    const result: Record<string, number> = {};
    for (const group of switchGroups) {
      if (group.layers.length === 0) {
        result[group.id] = 0;
        continue;
      }
      let activeIdx = Math.max(0, Math.min(group.layers.length - 1, group.currentIndex));
      let bestFrame = -1;
      for (const kf of switchKeyframes) {
        if (kf.switchGroupId === group.id && kf.frame <= frame && kf.frame >= bestFrame) {
          bestFrame = kf.frame;
          activeIdx = Math.max(0, Math.min(group.layers.length - 1, kf.layerIndex));
        }
      }
      result[group.id] = activeIdx;
    }
    return result;
  },

  /**
   * Maps a bone's rotation angle (in radians) to a SwitchGroup layerIndex.
   * Uses a full [-90deg, +90deg] or SmartBone range relative to rest angle.
   */
  computeLayerIndexFromBone(bone: Bone, restBone: Bone | undefined, layerCount: number): number {
    if (layerCount <= 1) return 0;
    const baseAngle = restBone ? restBone.angle : -Math.PI / 2;
    let deltaRad = bone.angle - baseAngle;
    while (deltaRad > Math.PI) deltaRad -= Math.PI * 2;
    while (deltaRad < -Math.PI) deltaRad += Math.PI * 2;

    const deltaDeg = (deltaRad * 180) / Math.PI;
    const minDeg = bone.smartBone?.enabled ? bone.smartBone.minAngleDeg : -60;
    const maxDeg = bone.smartBone?.enabled ? bone.smartBone.maxAngleDeg : 60;
    const span = Math.max(15, maxDeg - minDeg);
    const t = Math.max(0, Math.min(0.9999, (deltaDeg - minDeg) / span));
    return Math.floor(t * layerCount);
  },
};

export const BoneSwitchHelper = {
  linkBone(boneSwitches: BoneSwitch, boneId: string, switchGroupId: string): BoneSwitch {
    return { ...boneSwitches, [boneId]: switchGroupId };
  },

  unlinkBone(boneSwitches: BoneSwitch, boneId: string): BoneSwitch {
    if (!(boneId in boneSwitches)) return boneSwitches;
    const next = { ...boneSwitches };
    delete next[boneId];
    return next;
  },

  unlinkSwitchGroup(boneSwitches: BoneSwitch, switchGroupId: string): BoneSwitch {
    const next: BoneSwitch = {};
    for (const [bId, sgId] of Object.entries(boneSwitches)) {
      if (sgId !== switchGroupId) {
        next[bId] = sgId;
      }
    }
    return next;
  },

  getLinkedSwitchGroupId(boneSwitches: BoneSwitch, boneId: string): string | null {
    return boneSwitches[boneId] ?? null;
  },

  getLinkedBoneIds(boneSwitches: BoneSwitch, switchGroupId: string): string[] {
    return Object.entries(boneSwitches)
      .filter(([, sgId]) => sgId === switchGroupId)
      .map(([bId]) => bId);
  },
};

/**
 * Computes interpolated bone poses at a given frame from BoneKeyframes.
 */
export function evaluateBonesAtFrame(
  restBones: Bone[],
  boneKeyframes: BoneKeyframe[],
  frame: number
): Bone[] {
  if (restBones.length === 0) return restBones;

  const basePosedBones = restBones.map((rest) => {
    const kfs = boneKeyframes
      .filter((k) => k.boneId === rest.id)
      .sort((a, b) => a.frame - b.frame);

    if (kfs.length === 0) return { ...rest };

    let prev: BoneKeyframe | null = null;
    let next: BoneKeyframe | null = null;

    for (const kf of kfs) {
      if (kf.frame <= frame) prev = kf;
      if (kf.frame > frame && !next) next = kf;
    }

    if (!prev && next) {
      return { ...rest, x: next.x, y: next.y, angle: next.angle };
    }
    if (prev && !next) {
      return { ...rest, x: prev.x, y: prev.y, angle: prev.angle };
    }
    if (prev && next) {
      const span = Math.max(1, next.frame - prev.frame);
      const t = (frame - prev.frame) / span;
      let dAngle = next.angle - prev.angle;
      while (dAngle > Math.PI) dAngle -= Math.PI * 2;
      while (dAngle < -Math.PI) dAngle += Math.PI * 2;
      return {
        ...rest,
        x: prev.x + (next.x - prev.x) * t,
        y: prev.y + (next.y - prev.y) * t,
        angle: prev.angle + dAngle * t,
      };
    }

    return { ...rest };
  });

  const boneMap = new Map(basePosedBones.map((b) => [b.id, b]));
  const restMap = new Map(restBones.map((b) => [b.id, b]));
  const finalMap = new Map<string, Bone>();

  const processBone = (boneId: string, parentPosedTip?: StagePoint, parentAngleDelta = 0) => {
    const bone = boneMap.get(boneId);
    const rest = restMap.get(boneId);
    if (!bone || !rest) return;

    let posedX = bone.x;
    let posedY = bone.y;
    let posedAngle = bone.angle;

    if (parentPosedTip && rest.parentId) {
      const restParent = restMap.get(rest.parentId);
      if (restParent) {
        const restParentTip = getBoneTip(restParent);
        const offsetX = rest.x - restParentTip.x;
        const offsetY = rest.y - restParentTip.y;

        const cos = Math.cos(parentAngleDelta);
        const sin = Math.sin(parentAngleDelta);

        posedX = parentPosedTip.x + (offsetX * cos - offsetY * sin);
        posedY = parentPosedTip.y + (offsetX * sin + offsetY * cos);
        posedAngle = rest.angle + (bone.angle - rest.angle) + parentAngleDelta;
      } else {
        posedX = parentPosedTip.x;
        posedY = parentPosedTip.y;
        posedAngle = bone.angle + parentAngleDelta;
      }
    }

    const finalBone: Bone = {
      ...bone,
      x: posedX,
      y: posedY,
      angle: posedAngle,
    };

    finalMap.set(boneId, finalBone);

    const tip = getBoneTip(finalBone);
    const angleDelta = posedAngle - rest.angle;

    const children = restBones.filter((b) => b.parentId === boneId);
    for (const child of children) {
      processBone(child.id, tip, angleDelta);
    }
  };

  const roots = restBones.filter((b) => !b.parentId || !restMap.has(b.parentId));
  for (const root of roots) {
    processBone(root.id);
  }

  for (const b of basePosedBones) {
    if (!finalMap.has(b.id)) {
      finalMap.set(b.id, b);
    }
  }

  return restBones.map((rest) => finalMap.get(rest.id) ?? rest);
}

/**
 * Deforms a stage point bound to a bone from rest pose to posed bone.
 */
export function transformPointByBone(
  pt: StagePoint,
  restBone: Bone,
  posedBone: Bone
): StagePoint {
  const dx = pt.x - restBone.x;
  const dy = pt.y - restBone.y;
  const dAngle = posedBone.angle - restBone.angle;
  const cos = Math.cos(dAngle);
  const sin = Math.sin(dAngle);
  return {
    x: posedBone.x + dx * cos - dy * sin,
    y: posedBone.y + dx * sin + dy * cos,
  };
}

/**
 * Analyzes normalized waveform peaks [0..1] per frame bin and generates
 * Mouth SwitchKeyframes across the SwitchGroup's layers (closed -> A/E/I/O/U).
 */
export function generateAutoLipSyncKeyframes(
  audioTrack: AudioTrack,
  switchGroup: SwitchGroup,
  fps: number
): SwitchKeyframe[] {
  const layerCount = switchGroup.layers.length;
  if (layerCount === 0 || audioTrack.waveformData.length === 0) return [];

  const totalFrames = Math.max(1, audioTrack.durationFrames);
  const bins = audioTrack.waveformData;
  const keyframes: SwitchKeyframe[] = [];
  let lastLayerIdx = -1;

  // Map mouth layer names heuristically if named (e.g. Rest/Closed, A, E, I, O, U)
  const findBestLayerIdx = (amplitude: number, delta: number, frameIdx: number): number => {
    if (amplitude < 0.08) return 0; // silent / closed
    const normalized = Math.min(1, (amplitude - 0.08) / 0.72);
    if (layerCount === 2) return normalized > 0.2 ? 1 : 0;

    // Pick vowel index across available layers (index 0 is silent/rest if >=3 layers, or distribute across 1..layerCount-1)
    const activeStart = layerCount >= 4 ? 1 : 0;
    const activeSpan = layerCount - activeStart;
    if (activeSpan <= 1) return activeStart;

    // Modulate slightly by energy delta & frame cadence so vowels vary naturally
    const vowelScore = Math.max(
      0,
      Math.min(0.999, normalized * 0.75 + Math.abs(delta) * 0.25 + ((frameIdx % 3) * 0.08))
    );
    return activeStart + Math.floor(vowelScore * activeSpan);
  };

  // Sample every 2 frames for clean, editable keyframes
  const step = Math.max(1, Math.round(fps / 12));
  for (let f = 0; f < totalFrames; f += step) {
    const binIdx = Math.min(
      bins.length - 1,
      Math.floor((f / totalFrames) * bins.length)
    );
    const prevBinIdx = Math.max(0, binIdx - 1);
    const amp = bins[binIdx] ?? 0;
    const delta = amp - (bins[prevBinIdx] ?? 0);
    const chosenIdx = findBestLayerIdx(amp, delta, f);

    if (chosenIdx !== lastLayerIdx) {
      keyframes.push({
        frame: audioTrack.startFrame + f,
        switchGroupId: switchGroup.id,
        layerIndex: chosenIdx,
      });
      lastLayerIdx = chosenIdx;
    }
  }

  // Ensure mouth closes cleanly at end of audio
  if (lastLayerIdx !== 0) {
    keyframes.push({
      frame: audioTrack.startFrame + totalFrames,
      switchGroupId: switchGroup.id,
      layerIndex: 0,
    });
  }

  return keyframes;
}

export { getBoneTip };
