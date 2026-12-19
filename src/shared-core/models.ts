import type { BindPoints, Bone } from './rigModels';
import type {
  AudioTrack,
  BoneKeyframe,
  BoneSwitch,
  SwitchGroup,
  SwitchKeyframe,
} from './animateModels';

export type DrawTool =
  | 'PEN'
  | 'ERASER'
  | 'FILL'
  | 'ADD_POINT'
  | 'SELECT'
  | 'EYEDROPPER'
  | 'SHAPES'
  | 'HAND'
  | 'ZOOM';

export type ShapeKind = 'RECTANGLE' | 'CIRCLE' | 'LINE';

export interface VectorPoint {
  id: string;
  x: number;
  y: number;
}

export interface VectorStroke {
  id: string;
  points: VectorPoint[];
  color: string;
  fillColor: string | null;
  strokeWidth: number;
  closed: boolean;
  shapeKind?: 'freehand' | 'rectangle' | 'circle' | 'line' | 'point';
}

/**
 * Classic Moho Vector Layer Settings (Layer Properties -> Vectors tab).
 */
export interface VectorSettings {
  scaleCompensation: boolean;
  noisyOutlines: boolean;
  noisyShapes: boolean;
  animatedNoise: boolean;
  noiseOffset: number; // Offset (pixels)
  noiseScale: number; // Scale (pixels)
  extraLines: number; // Extra sketch passes
}

export const DEFAULT_VECTOR_SETTINGS: VectorSettings = {
  scaleCompensation: true,
  noisyOutlines: false,
  noisyShapes: false,
  animatedNoise: false,
  noiseOffset: 6,
  noiseScale: 32,
  extraLines: 0,
};

export interface ReferenceTransform {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  rotation: number; // radians
  flipX: boolean;
  flipY: boolean;
}

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  strokes: VectorStroke[];
  kind?: 'vector' | 'reference';
  locked?: boolean;
  boundBoneId?: string | null;
  vectorSettings?: VectorSettings;
  referenceImageDataUrl?: string;
  referenceTransform?: ReferenceTransform;
  referenceWidth?: number;
  referenceHeight?: number;
  cycleLoop?: boolean;
  cycleStartFrame?: number;
  cycleEndFrame?: number;
}

export interface Character {
  id: string;
  name: string;
  width: number;
  height: number;
  backgroundColor: string;
  layers: Layer[];
  bones?: Bone[];
  pointBindings?: BindPoints;
  switchGroups?: SwitchGroup[];
  switchKeyframes?: SwitchKeyframe[];
  audioTrack?: AudioTrack | null;
  boneSwitches?: BoneSwitch;
  boneKeyframes?: BoneKeyframe[];
  fps?: number;
  totalFrames?: number;
  createdAt: string;
  updatedAt: string;
}

export interface StagePoint {
  x: number;
  y: number;
}

export interface SelectionTarget {
  layerId: string;
  strokeId: string;
  pointId: string | null;
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function distanceBetween(a: StagePoint, b: StagePoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function distancePointToSegment(
  p: StagePoint,
  a: StagePoint,
  b: StagePoint
): { distance: number; t: number; closest: StagePoint } {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const lenSq = abx * abx + aby * aby;
  if (lenSq === 0) {
    return { distance: distanceBetween(p, a), t: 0, closest: { x: a.x, y: a.y } };
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lenSq));
  const closest = { x: a.x + t * abx, y: a.y + t * aby };
  return { distance: distanceBetween(p, closest), t, closest };
}

export function isPointInPolygon(pt: StagePoint, polygon: StagePoint[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function createRectanglePoints(start: StagePoint, end: StagePoint): VectorPoint[] {
  const x1 = Math.min(start.x, end.x);
  const y1 = Math.min(start.y, end.y);
  const x2 = Math.max(start.x, end.x);
  const y2 = Math.max(start.y, end.y);
  return [
    { id: generateId('pt'), x: x1, y: y1 },
    { id: generateId('pt'), x: x2, y: y1 },
    { id: generateId('pt'), x: x2, y: y2 },
    { id: generateId('pt'), x: x1, y: y2 },
  ];
}

export function createCirclePoints(
  center: StagePoint,
  edge: StagePoint,
  segments = 8
): VectorPoint[] {
  const rx = Math.abs(edge.x - center.x);
  const ry = Math.abs(edge.y - center.y);
  const r = Math.hypot(edge.x - center.x, edge.y - center.y);
  const radiusX = rx > 4 && ry > 4 ? rx : r;
  const radiusY = rx > 4 && ry > 4 ? ry : r;
  const pts: VectorPoint[] = [];
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    pts.push({
      id: generateId('pt'),
      x: center.x + Math.cos(angle) * radiusX,
      y: center.y + Math.sin(angle) * radiusY,
    });
  }
  return pts;
}

export function createLinePoints(start: StagePoint, end: StagePoint): VectorPoint[] {
  return [
    { id: generateId('pt'), x: start.x, y: start.y },
    { id: generateId('pt'), x: end.x, y: end.y },
  ];
}

export function simplifyVectorPoints(
  points: VectorPoint[],
  tolerance = 7
): VectorPoint[] {
  if (points.length <= 2) return points;

  let maxDist = 0;
  let splitIndex = 0;
  const first = points[0];
  const last = points[points.length - 1];

  for (let i = 1; i < points.length - 1; i++) {
    const { distance } = distancePointToSegment(points[i], first, last);
    if (distance > maxDist) {
      maxDist = distance;
      splitIndex = i;
    }
  }

  if (maxDist > tolerance) {
    const left = simplifyVectorPoints(points.slice(0, splitIndex + 1), tolerance);
    const right = simplifyVectorPoints(points.slice(splitIndex), tolerance);
    return [...left.slice(0, -1), ...right];
  }

  return [first, last];
}
