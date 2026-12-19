import { StagePoint, distanceBetween, distancePointToSegment, generateId } from './models';

export type RigTool =
  | 'BONE'
  | 'SELECT'
  | 'REPARENT_BONE'
  | 'BONE_STRENGTH'
  | 'SMART_BONE'
  | 'BIND_POINTS'
  | 'UNBIND'
  | 'SWITCH'
  | 'HAND'
  | 'ZOOM';

export interface SmartBoneConfig {
  enabled: boolean;
  actionName: string;
  minAngleDeg: number;
  maxAngleDeg: number;
}

export interface Bone {
  id: string;
  name: string;
  parentId: string | null;
  x: number;
  y: number;
  length: number;
  angle: number; // radians
  scale?: number; // bone scale multiplier (default 1)
  strength: number; // influence radius in stage px
  color: string;
  smartBone?: SmartBoneConfig;
}

/**
 * Maps VectorPoint.id -> Bone.id
 */
export type BindPoints = Record<string, string>;

export interface BoneTreeNode {
  bone: Bone;
  depth: number;
  hasChildren: boolean;
}

export const DEFAULT_BONE_COLOR = '#22D3EE';

export function getBoneTip(bone: Bone): StagePoint {
  const effectiveLen = bone.length * (bone.scale ?? 1);
  return {
    x: bone.x + Math.cos(bone.angle) * effectiveLen,
    y: bone.y + Math.sin(bone.angle) * effectiveLen,
  };
}

export function getBonePolygonPoints(bone: Bone): StagePoint[] {
  const tip = getBoneTip(bone);
  const dx = tip.x - bone.x;
  const dy = tip.y - bone.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) {
    return [{ x: bone.x, y: bone.y }, tip];
  }
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const shoulderDist = Math.min(len * 0.2, 18);
  const halfWidth = Math.max(4.5, Math.min(12, len * 0.13));

  const shoulderX = bone.x + ux * shoulderDist;
  const shoulderY = bone.y + uy * shoulderDist;

  return [
    { x: bone.x, y: bone.y },
    { x: shoulderX + nx * halfWidth, y: shoulderY + ny * halfWidth },
    tip,
    { x: shoulderX - nx * halfWidth, y: shoulderY - ny * halfWidth },
  ];
}

export function distancePointToBone(pt: StagePoint, bone: Bone): number {
  const tip = getBoneTip(bone);
  return distancePointToSegment(pt, { x: bone.x, y: bone.y }, tip).distance;
}

export const BoneHierarchy = {
  getChildren(bones: Bone[], parentId: string | null): Bone[] {
    return bones.filter((b) => (b.parentId ?? null) === parentId);
  },

  getAllDescendantIds(bones: Bone[], rootId: string): string[] {
    const result: string[] = [];
    const stack = [rootId];
    const visited = new Set<string>([rootId]);
    while (stack.length > 0) {
      const current = stack.pop()!;
      for (const b of bones) {
        if (b.parentId === current && !visited.has(b.id)) {
          visited.add(b.id);
          result.push(b.id);
          stack.push(b.id);
        }
      }
    }
    return result;
  },

  isDescendant(bones: Bone[], candidateChildId: string, potentialParentId: string): boolean {
    if (candidateChildId === potentialParentId) return true;
    let current: Bone | undefined = bones.find((b) => b.id === potentialParentId);
    const visited = new Set<string>();
    while (current && current.parentId) {
      if (visited.has(current.id)) break;
      visited.add(current.id);
      if (current.parentId === candidateChildId) return true;
      current = bones.find((b) => b.id === current!.parentId);
    }
    return false;
  },

  reparentBone(bones: Bone[], childId: string, newParentId: string | null): Bone[] {
    if (newParentId === childId) return bones;
    if (newParentId && BoneHierarchy.isDescendant(bones, childId, newParentId)) {
      return bones;
    }
    return bones.map((b) =>
      b.id === childId ? { ...b, parentId: newParentId } : b
    );
  },

  /**
   * Finds the nearest bone whose tip (or body) is closest to `pt` for smart auto-parenting.
   */
  findNearestParentBone(bones: Bone[], pt: StagePoint, maxRadius = 110): { bone: Bone; snapPt: StagePoint } | null {
    let best: { bone: Bone; snapPt: StagePoint; dist: number } | null = null;
    for (const bone of bones) {
      const tip = getBoneTip(bone);
      const dTip = distanceBetween(pt, tip);
      if (dTip <= maxRadius && (!best || dTip < best.dist)) {
        best = { bone, snapPt: tip, dist: dTip };
      }
    }
    if (best) return { bone: best.bone, snapPt: best.snapPt };
    return null;
  },

  deleteBone(bones: Bone[], boneId: string): Bone[] {
    const target = bones.find((b) => b.id === boneId);
    const fallbackParentId = target?.parentId ?? null;
    return bones
      .filter((b) => b.id !== boneId)
      .map((b) => (b.parentId === boneId ? { ...b, parentId: fallbackParentId } : b));
  },

  buildTree(bones: Bone[]): BoneTreeNode[] {
    const result: BoneTreeNode[] = [];
    const byId = new Map(bones.map((b) => [b.id, b]));
    const visited = new Set<string>();

    const visit = (parentId: string | null, depth: number) => {
      const children = bones.filter((b) => {
        const pid = b.parentId && byId.has(b.parentId) ? b.parentId : null;
        return pid === parentId;
      });
      for (const bone of children) {
        if (visited.has(bone.id)) continue;
        visited.add(bone.id);
        const hasChildren = bones.some((c) => c.parentId === bone.id);
        result.push({ bone, depth, hasChildren });
        visit(bone.id, depth + 1);
      }
    };

    visit(null, 0);

    for (const bone of bones) {
      if (!visited.has(bone.id)) {
        result.push({
          bone,
          depth: 0,
          hasChildren: bones.some((c) => c.parentId === bone.id),
        });
      }
    }

    return result;
  },
};

export const BindPointsHelper = {
  bindPoint(bindings: BindPoints, pointId: string, boneId: string): BindPoints {
    return { ...bindings, [pointId]: boneId };
  },

  unbindPoint(bindings: BindPoints, pointId: string): BindPoints {
    if (!(pointId in bindings)) return bindings;
    const next = { ...bindings };
    delete next[pointId];
    return next;
  },

  unbindBone(bindings: BindPoints, boneId: string): BindPoints {
    const next: BindPoints = {};
    for (const [ptId, bId] of Object.entries(bindings)) {
      if (bId !== boneId) {
        next[ptId] = bId;
      }
    }
    return next;
  },

  getBoundPointIds(bindings: BindPoints, boneId: string): string[] {
    return Object.entries(bindings)
      .filter(([, bId]) => bId === boneId)
      .map(([ptId]) => ptId);
  },

  getBoundBoneId(bindings: BindPoints, pointId: string): string | null {
    return bindings[pointId] ?? null;
  },
};

export function createBoneFromEndpoints(
  id: string,
  name: string,
  start: StagePoint,
  end: StagePoint,
  parentId: string | null = null,
  color = DEFAULT_BONE_COLOR,
  strength = 80
): Bone {
  const length = Math.max(12, distanceBetween(start, end));
  const angle = Math.atan2(end.y - start.y, end.x - start.x);
  return {
    id,
    name,
    parentId,
    x: start.x,
    y: start.y,
    length,
    angle,
    scale: 1,
    strength,
    color,
  };
}

/**
 * Generates a full connected Moho humanoid bone hierarchy centered at (cx, cy).
 * Hips -> Spine -> Chest -> Neck -> Head
 * Hips -> Thigh -> Shin -> Foot -> Toes (L/R)
 * Chest -> Shoulder -> Upper Arm -> Forearm -> Hand (L/R)
 */
export function createHumanoidSkeleton(cx = 600, cy = 400): Bone[] {
  const add = (
    name: string,
    start: StagePoint,
    end: StagePoint,
    parentId: string | null,
    color: string
  ): Bone =>
    createBoneFromEndpoints(generateId('bone'), name, start, end, parentId, color, 75);

  const hips = add('Hips', { x: cx, y: cy + 30 }, { x: cx, y: cy - 35 }, null, '#22D3EE');
  const spine = add('Spine', { x: cx, y: cy - 35 }, { x: cx, y: cy - 110 }, hips.id, '#22D3EE');
  const chest = add('Chest', { x: cx, y: cy - 110 }, { x: cx, y: cy - 175 }, spine.id, '#22D3EE');
  const neck = add('Neck', { x: cx, y: cy - 175 }, { x: cx, y: cy - 215 }, chest.id, '#38BDF8');
  const head = add('Head', { x: cx, y: cy - 215 }, { x: cx, y: cy - 295 }, neck.id, '#38BDF8');

  // Left Leg
  const lThigh = add('L Thigh', { x: cx - 32, y: cy + 30 }, { x: cx - 42, y: cy + 135 }, hips.id, '#10B981');
  const lShin = add('L Shin', { x: cx - 42, y: cy + 135 }, { x: cx - 44, y: cy + 235 }, lThigh.id, '#10B981');
  const lFoot = add('L Foot', { x: cx - 44, y: cy + 235 }, { x: cx - 80, y: cy + 252 }, lShin.id, '#34D399');
  const lToes = add('L Toes', { x: cx - 80, y: cy + 252 }, { x: cx - 108, y: cy + 252 }, lFoot.id, '#34D399');

  // Right Leg
  const rThigh = add('R Thigh', { x: cx + 32, y: cy + 30 }, { x: cx + 42, y: cy + 135 }, hips.id, '#F59E0B');
  const rShin = add('R Shin', { x: cx + 42, y: cy + 135 }, { x: cx + 44, y: cy + 235 }, rThigh.id, '#F59E0B');
  const rFoot = add('R Foot', { x: cx + 44, y: cy + 235 }, { x: cx + 80, y: cy + 252 }, rShin.id, '#FBBF24');
  const rToes = add('R Toes', { x: cx + 80, y: cy + 252 }, { x: cx + 108, y: cy + 252 }, rFoot.id, '#FBBF24');

  // Left Arm
  const lShoulder = add('L Shoulder', { x: cx, y: cy - 165 }, { x: cx - 58, y: cy - 160 }, chest.id, '#A78BFA');
  const lUpperArm = add('L Upper Arm', { x: cx - 58, y: cy - 160 }, { x: cx - 105, y: cy - 95 }, lShoulder.id, '#A78BFA');
  const lForearm = add('L Forearm', { x: cx - 105, y: cy - 95 }, { x: cx - 135, y: cy - 25 }, lUpperArm.id, '#C084FC');
  const lHand = add('L Hand', { x: cx - 135, y: cy - 25 }, { x: cx - 150, y: cy + 15 }, lForearm.id, '#C084FC');

  // Right Arm
  const rShoulder = add('R Shoulder', { x: cx, y: cy - 165 }, { x: cx + 58, y: cy - 160 }, chest.id, '#FB7185');
  const rUpperArm = add('R Upper Arm', { x: cx + 58, y: cy - 160 }, { x: cx + 105, y: cy - 95 }, rShoulder.id, '#FB7185');
  const rForearm = add('R Forearm', { x: cx + 105, y: cy - 95 }, { x: cx + 135, y: cy - 25 }, rUpperArm.id, '#FDA4AF');
  const rHand = add('R Hand', { x: cx + 135, y: cy - 25 }, { x: cx + 150, y: cy + 15 }, rForearm.id, '#FDA4AF');

  return [
    hips, spine, chest, neck, head,
    lThigh, lShin, lFoot, lToes,
    rThigh, rShin, rFoot, rToes,
    lShoulder, lUpperArm, lForearm, lHand,
    rShoulder, rUpperArm, rForearm, rHand,
  ];
}
