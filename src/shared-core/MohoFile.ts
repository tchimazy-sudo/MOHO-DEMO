import { Character, Layer, VectorPoint, VectorStroke, generateId } from './models';
import { BindPoints, Bone, DEFAULT_BONE_COLOR } from './rigModels';
import {
  AudioTrack,
  BoneKeyframe,
  BoneSwitch,
  SwitchGroup,
  SwitchKeyframe,
} from './animateModels';

export const MOHO_FILE_FORMAT = 'moho-draw-v1';

export interface MohoFileDocument {
  format: string;
  version: number;
  character: Character;
  switchGroups?: SwitchGroup[];
  switchKeyframes?: SwitchKeyframe[];
  audioTrack?: AudioTrack | null;
  boneSwitches?: BoneSwitch;
  boneKeyframes?: BoneKeyframe[];
}

export function createDefaultCharacter(name = 'Untitled Character'): Character {
  const now = new Date().toISOString();
  return {
    id: generateId('char'),
    name,
    width: 1200,
    height: 800,
    backgroundColor: '#FFFFFF',
    createdAt: now,
    updatedAt: now,
    bones: [],
    pointBindings: {},
    switchGroups: [],
    switchKeyframes: [],
    audioTrack: null,
    boneSwitches: {},
    boneKeyframes: [],
    fps: 24,
    totalFrames: 120,
    layers: [
      {
        id: generateId('layer'),
        name: 'Character Outline',
        visible: true,
        opacity: 1,
        strokes: [],
      },
      {
        id: generateId('layer'),
        name: 'Color Fills',
        visible: true,
        opacity: 1,
        strokes: [],
      },
    ],
  };
}

export function serializeMohoFile(character: Character): string {
  const switchGroups = character.switchGroups ?? [];
  const switchKeyframes = character.switchKeyframes ?? [];
  const audioTrack = character.audioTrack ?? null;
  const boneSwitches = character.boneSwitches ?? {};
  const boneKeyframes = character.boneKeyframes ?? [];

  const normalizedCharacter: Character = {
    ...character,
    bones: character.bones ?? [],
    pointBindings: character.pointBindings ?? {},
    switchGroups,
    switchKeyframes,
    audioTrack,
    boneSwitches,
    boneKeyframes,
    fps: character.fps ?? 24,
    totalFrames: character.totalFrames ?? 120,
    updatedAt: new Date().toISOString(),
  };

  const doc: MohoFileDocument = {
    format: MOHO_FILE_FORMAT,
    version: 2,
    character: normalizedCharacter,
    switchGroups,
    switchKeyframes,
    audioTrack,
    boneSwitches,
    boneKeyframes,
  };
  return JSON.stringify(doc, null, 2);
}

function sanitizePoint(raw: unknown): VectorPoint | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const x = Number(obj.x);
  const y = Number(obj.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : generateId('pt'),
    x,
    y,
  };
}

function sanitizeStroke(raw: unknown): VectorStroke | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawPoints = Array.isArray(obj.points) ? obj.points : [];
  const points = rawPoints.map(sanitizePoint).filter((p): p is VectorPoint => p !== null);
  if (points.length === 0) return null;

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : generateId('stroke'),
    points,
    color: typeof obj.color === 'string' && obj.color ? obj.color : '#111827',
    fillColor: typeof obj.fillColor === 'string' ? obj.fillColor : null,
    strokeWidth:
      typeof obj.strokeWidth === 'number' && Number.isFinite(obj.strokeWidth)
        ? Math.max(1, Math.min(80, obj.strokeWidth))
        : 4,
    closed: Boolean(obj.closed),
    shapeKind:
      obj.shapeKind === 'rectangle' ||
      obj.shapeKind === 'circle' ||
      obj.shapeKind === 'line' ||
      obj.shapeKind === 'point' ||
      obj.shapeKind === 'freehand'
        ? obj.shapeKind
        : 'freehand',
  };
}

function sanitizeLayer(raw: unknown, index: number): Layer | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawStrokes = Array.isArray(obj.strokes) ? obj.strokes : [];
  const strokes = rawStrokes.map(sanitizeStroke).filter((s): s is VectorStroke => s !== null);

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : generateId('layer'),
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : `Layer ${index + 1}`,
    visible: obj.visible !== false,
    opacity:
      typeof obj.opacity === 'number' && Number.isFinite(obj.opacity)
        ? Math.max(0, Math.min(1, obj.opacity))
        : 1,
    strokes,
  };
}

function sanitizeBone(raw: unknown, index: number): Bone | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const x = Number(obj.x);
  const y = Number(obj.y);
  const length = Number(obj.length);
  const angle = Number(obj.angle);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;

  let smartBone: Bone['smartBone'] = undefined;
  if (obj.smartBone && typeof obj.smartBone === 'object') {
    const sb = obj.smartBone as Record<string, unknown>;
    smartBone = {
      enabled: Boolean(sb.enabled),
      actionName: typeof sb.actionName === 'string' ? sb.actionName : 'Smart Action',
      minAngleDeg: Number.isFinite(Number(sb.minAngleDeg)) ? Number(sb.minAngleDeg) : -45,
      maxAngleDeg: Number.isFinite(Number(sb.maxAngleDeg)) ? Number(sb.maxAngleDeg) : 45,
    };
  }

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : generateId('bone'),
    name:
      typeof obj.name === 'string' && obj.name.trim()
        ? obj.name.trim()
        : `Bone ${index + 1}`,
    parentId: typeof obj.parentId === 'string' && obj.parentId ? obj.parentId : null,
    x,
    y,
    length: Number.isFinite(length) && length > 4 ? length : 60,
    angle: Number.isFinite(angle) ? angle : -Math.PI / 2,
    strength:
      typeof obj.strength === 'number' && Number.isFinite(obj.strength)
        ? Math.max(10, Math.min(300, obj.strength))
        : 80,
    color:
      typeof obj.color === 'string' && obj.color ? obj.color : DEFAULT_BONE_COLOR,
    smartBone,
  };
}

function sanitizeStringMap(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof key === 'string' && key && typeof val === 'string' && val) {
      result[key] = val;
    }
  }
  return result;
}

function sanitizeSwitchGroup(raw: unknown, index: number): SwitchGroup | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawLayers = Array.isArray(obj.layers) ? obj.layers : [];
  const layers = rawLayers.filter((l): l is string => typeof l === 'string' && l.length > 0);
  const currentIndex = Number.isFinite(Number(obj.currentIndex))
    ? Math.max(0, Math.min(Math.max(0, layers.length - 1), Math.floor(Number(obj.currentIndex))))
    : 0;

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : generateId('switch'),
    name:
      typeof obj.name === 'string' && obj.name.trim()
        ? obj.name.trim()
        : `Switch ${index + 1}`,
    layers,
    currentIndex,
  };
}

function sanitizeSwitchKeyframe(raw: unknown): SwitchKeyframe | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const frame = Number(obj.frame);
  const layerIndex = Number(obj.layerIndex);
  const switchGroupId = obj.switchGroupId;
  if (
    !Number.isFinite(frame) ||
    !Number.isFinite(layerIndex) ||
    typeof switchGroupId !== 'string' ||
    !switchGroupId
  ) {
    return null;
  }
  return {
    frame: Math.max(0, Math.floor(frame)),
    switchGroupId,
    layerIndex: Math.max(0, Math.floor(layerIndex)),
  };
}

function sanitizeAudioTrack(raw: unknown): AudioTrack | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.filePath !== 'string' || !obj.filePath) return null;
  const waveformRaw = Array.isArray(obj.waveformData) ? obj.waveformData : [];
  const waveformData = waveformRaw
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n))
    .map((n) => Math.max(0, Math.min(1, n)));

  return {
    filePath: obj.filePath,
    startFrame: Number.isFinite(Number(obj.startFrame))
      ? Math.max(0, Math.floor(Number(obj.startFrame)))
      : 0,
    durationFrames: Number.isFinite(Number(obj.durationFrames))
      ? Math.max(1, Math.floor(Number(obj.durationFrames)))
      : 48,
    waveformData,
    volume:
      typeof obj.volume === 'number' && Number.isFinite(obj.volume)
        ? Math.max(0, Math.min(1, obj.volume))
        : 1,
    muted: Boolean(obj.muted),
    audioDataUrl: typeof obj.audioDataUrl === 'string' ? obj.audioDataUrl : undefined,
  };
}

function sanitizeBoneKeyframe(raw: unknown): BoneKeyframe | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const frame = Number(obj.frame);
  const x = Number(obj.x);
  const y = Number(obj.y);
  const angle = Number(obj.angle);
  if (
    typeof obj.boneId !== 'string' ||
    !obj.boneId ||
    !Number.isFinite(frame) ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(angle)
  ) {
    return null;
  }
  return {
    frame: Math.max(0, Math.floor(frame)),
    boneId: obj.boneId,
    x,
    y,
    angle,
  };
}

export function parseMohoFile(jsonText: string): Character {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Invalid .moho file: could not parse JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid .moho file: root object is missing.');
  }

  const root = parsed as Record<string, unknown>;
  const candidate =
    root.character && typeof root.character === 'object'
      ? (root.character as Record<string, unknown>)
      : root;

  const rawLayers = Array.isArray(candidate.layers) ? candidate.layers : [];
  const layers = rawLayers
    .map((l, idx) => sanitizeLayer(l, idx))
    .filter((l): l is Layer => l !== null);

  if (layers.length === 0) {
    layers.push({
      id: generateId('layer'),
      name: 'Layer 1',
      visible: true,
      opacity: 1,
      strokes: [],
    });
  }

  const rawBones = Array.isArray(candidate.bones) ? candidate.bones : [];
  const bones = rawBones
    .map((b, idx) => sanitizeBone(b, idx))
    .filter((b): b is Bone => b !== null);

  const pointBindings: BindPoints = sanitizeStringMap(candidate.pointBindings);

  const rawSwitchGroups = Array.isArray(candidate.switchGroups)
    ? candidate.switchGroups
    : Array.isArray(root.switchGroups)
      ? root.switchGroups
      : [];
  const switchGroups = rawSwitchGroups
    .map((sg, idx) => sanitizeSwitchGroup(sg, idx))
    .filter((sg): sg is SwitchGroup => sg !== null);

  const rawSwitchKeyframes = Array.isArray(candidate.switchKeyframes)
    ? candidate.switchKeyframes
    : Array.isArray(root.switchKeyframes)
      ? root.switchKeyframes
      : [];
  const switchKeyframes = rawSwitchKeyframes
    .map(sanitizeSwitchKeyframe)
    .filter((kf): kf is SwitchKeyframe => kf !== null);

  const audioTrack = sanitizeAudioTrack(candidate.audioTrack ?? root.audioTrack);

  const boneSwitches: BoneSwitch = sanitizeStringMap(
    candidate.boneSwitches ?? root.boneSwitches
  );

  const rawBoneKeyframes = Array.isArray(candidate.boneKeyframes)
    ? candidate.boneKeyframes
    : Array.isArray(root.boneKeyframes)
      ? root.boneKeyframes
      : [];
  const boneKeyframes = rawBoneKeyframes
    .map(sanitizeBoneKeyframe)
    .filter((kf): kf is BoneKeyframe => kf !== null);

  const now = new Date().toISOString();
  return {
    id: typeof candidate.id === 'string' && candidate.id ? candidate.id : generateId('char'),
    name:
      typeof candidate.name === 'string' && candidate.name.trim()
        ? candidate.name.trim()
        : 'Imported Character',
    width:
      typeof candidate.width === 'number' && candidate.width >= 200
        ? candidate.width
        : 1200,
    height:
      typeof candidate.height === 'number' && candidate.height >= 200
        ? candidate.height
        : 800,
    backgroundColor:
      typeof candidate.backgroundColor === 'string' && candidate.backgroundColor
        ? candidate.backgroundColor
        : '#FFFFFF',
    layers,
    bones,
    pointBindings,
    switchGroups,
    switchKeyframes,
    audioTrack,
    boneSwitches,
    boneKeyframes,
    fps:
      typeof candidate.fps === 'number' && candidate.fps >= 6 && candidate.fps <= 60
        ? Math.round(candidate.fps)
        : 24,
    totalFrames:
      typeof candidate.totalFrames === 'number' && candidate.totalFrames >= 12
        ? Math.round(candidate.totalFrames)
        : 120,
    createdAt: typeof candidate.createdAt === 'string' ? candidate.createdAt : now,
    updatedAt: now,
  };
}

export function downloadMohoFile(character: Character, filename?: string): void {
  const safeBase =
    (filename || character.name || 'character')
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'character';
  const finalName = safeBase.endsWith('.moho') ? safeBase : `${safeBase}.moho`;
  const json = serializeMohoFile(character);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = finalName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
