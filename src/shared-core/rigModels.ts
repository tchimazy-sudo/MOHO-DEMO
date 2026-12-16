import { StagePoint, distanceBetween, distancePointToSegment } from './models';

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

export const DEFAULT_BONE_COLOR = '#F59E0B';

export function getBoneTip(bone: Bone): StagePoint {
  return {
    x: bone.x + Math.cos(bone.angle) * bone.length,
    y: bone.y + Math.sin(bone.angle) * bone.length,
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
  const shoulderDist = Math.min(len * 0.22, 16);
  const halfWidth = Math.max(4, Math.min(11, len * 0.12));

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

    // Append any disconnected cycle bones safely at depth 0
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
    strength,
    color,
  };
}
