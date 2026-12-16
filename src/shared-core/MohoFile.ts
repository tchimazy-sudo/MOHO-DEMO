import { Character, Layer, VectorPoint, VectorStroke, generateId } from './models';

export const MOHO_FILE_FORMAT = 'moho-draw-v1';

export interface MohoFileDocument {
  format: string;
  version: number;
  character: Character;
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
  const doc: MohoFileDocument = {
    format: MOHO_FILE_FORMAT,
    version: 1,
    character: {
      ...character,
      updatedAt: new Date().toISOString(),
    },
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
    createdAt: typeof candidate.createdAt === 'string' ? candidate.createdAt : now,
    updatedAt: now,
  };
}

export function downloadMohoFile(character: Character, filename?: string): void {
  const safeBase = (filename || character.name || 'character')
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
