import { Character, DEFAULT_VECTOR_SETTINGS, Layer, VectorPoint, VectorStroke, generateId } from './models';
import { BindPoints, Bone, DEFAULT_BONE_COLOR, createBoneFromEndpoints, createHumanoidSkeleton } from './rigModels';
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

function makePts(coords: Array<[number, number]>): VectorPoint[] {
  return coords.map(([x, y]) => ({ id: generateId('pt'), x, y }));
}

export function createHumanDemoCharacter(): Character {
  const now = new Date().toISOString();
  const skel = createHumanoidSkeleton(600, 380);
  const headBone = skel.find((b) => b.name === 'Head') ?? skel[2] ?? skel[0];

  const mouthLayers: Layer[] = ['Neutral', 'A', 'E', 'I', 'O', 'U'].map((mName, idx) => ({
    id: generateId('layer'),
    name: `Mouth_${mName}`,
    visible: idx === 0,
    opacity: 1,
    kind: 'vector',
    boundBoneId: headBone?.id,
    strokes: [
      {
        id: generateId('st'),
        points: makePts([[580, 420], [620, 420], [620, 440], [580, 440]]),
        color: '#1F2937',
        fillColor: idx === 0 ? '#DC2626' : '#991B1B',
        strokeWidth: 3,
        closed: true,
        shapeKind: 'rectangle',
      },
    ],
  }));

  const mouthSwitch: SwitchGroup = {
    id: generateId('switch'),
    name: 'Mouths',
    layers: mouthLayers.map((l) => l.id),
    currentIndex: 0,
  };

  const eyeLayers: Layer[] = ['Open', 'Half', 'Closed'].map((eName, idx) => ({
    id: generateId('layer'),
    name: `Eyes_${eName}`,
    visible: idx === 0,
    opacity: 1,
    kind: 'vector',
    boundBoneId: headBone?.id,
    strokes: [
      {
        id: generateId('st'),
        points: makePts([[560, 380], [580, 380], [580, 390], [560, 390]]),
        color: '#111827',
        fillColor: '#FFFFFF',
        strokeWidth: 2,
        closed: true,
        shapeKind: 'rectangle',
      },
    ],
  }));

  const blinkSwitch: SwitchGroup = {
    id: generateId('switch'),
    name: 'Blink',
    layers: eyeLayers.map((l) => l.id),
    currentIndex: 0,
  };

  const headTurnLayers: Layer[] = ['Left', 'Center', 'Right'].map((hName, idx) => ({
    id: generateId('layer'),
    name: `Head_${hName}`,
    visible: idx === 1,
    opacity: 1,
    kind: 'vector',
    boundBoneId: headBone?.id,
    strokes: [
      {
        id: generateId('st'),
        points: makePts([[530, 330], [670, 330], [670, 470], [530, 470]]),
        color: '#D97706',
        fillColor: '#FBBF24',
        strokeWidth: 4,
        closed: true,
        shapeKind: 'rectangle',
      },
    ],
  }));

  const headTurnSwitch: SwitchGroup = {
    id: generateId('switch'),
    name: 'Head Turn',
    layers: headTurnLayers.map((l) => l.id),
    currentIndex: 1,
  };

  const bodyLayer: Layer = {
    id: generateId('layer'),
    name: 'Human Body',
    visible: true,
    opacity: 1,
    kind: 'vector',
    strokes: [
      {
        id: generateId('st'),
        points: makePts([[520, 750], [550, 480], [650, 480], [680, 750]]),
        color: '#1E3A8A',
        fillColor: '#3B82F6',
        strokeWidth: 4,
        closed: true,
        shapeKind: 'freehand',
      },
    ],
  };

  return {
    id: generateId('char'),
    name: 'Human Demo Rig (Mouth/Eyes/Head)',
    width: 1200,
    height: 800,
    backgroundColor: '#1E1B4B',
    createdAt: now,
    updatedAt: now,
    bones: skel,
    pointBindings: {},
    switchGroups: [mouthSwitch, blinkSwitch, headTurnSwitch],
    switchKeyframes: [],
    audioTrack: null,
    boneSwitches: headBone ? { [headBone.id]: headTurnSwitch.id } : {},
    boneKeyframes: [],
    fps: 24,
    totalFrames: 96,
    layers: [...mouthLayers, ...eyeLayers, ...headTurnLayers, bodyLayer],
  };
}

/**
 * Creates a vibrant, rigged starter dragon ("Kodo") inspired by Moho Pro,
 * complete with connected teal bone hierarchy, Mouth Switch Group (Closed/A/E/I/O/U),
 * and bound vector layers so users can draw, rig, and animate immediately on load.
 */
export function createStarterDragonCharacter(): Character {
  const now = new Date().toISOString();

  // Connected teal bone hierarchy: Body -> Neck -> Head -> Jaw (matching Screenshot 2)
  const bBody = createBoneFromEndpoints(
    'bone_body', 'Body',
    { x: 280, y: 780 }, { x: 265, y: 505 },
    null, '#22D3EE', 125
  );
  const bNeck = createBoneFromEndpoints(
    'bone_neck', 'Neck',
    { x: 265, y: 505 }, { x: 375, y: 265 },
    bBody.id, '#22D3EE', 115
  );
  const bHead = createBoneFromEndpoints(
    'bone_head', 'Head',
    { x: 375, y: 265 }, { x: 645, y: 390 },
    bNeck.id, '#22D3EE', 120
  );
  const bJaw = createBoneFromEndpoints(
    'bone_jaw', 'Jaw',
    { x: 560, y: 395 }, { x: 660, y: 525 },
    bHead.id, '#38BDF8', 85
  );

  // Vector layers (bottom-to-top in canvas render = reversed array order)
  const backdropLayer: Layer = {
    id: 'layer_backdrop',
    name: 'Sky',
    visible: true,
    opacity: 1,
    locked: true,
    kind: 'vector',
    strokes: [
      {
        id: 'st_sky',
        points: makePts([[0, 0], [1200, 0], [1200, 800], [0, 800]]),
        color: '#5137A3',
        fillColor: '#9245A5',
        strokeWidth: 1,
        closed: true,
        shapeKind: 'rectangle',
      },
    ],
  };

  const spinesLayer: Layer = {
    id: 'layer_spines',
    name: 'spines',
    visible: true,
    opacity: 1,
    kind: 'vector',
    boundBoneId: bNeck.id,
    strokes: [
      {
        id: 'st_spine1',
        points: makePts([[170, 520], [150, 410], [225, 425]]),
        color: '#9D174D',
        fillColor: '#EC4899',
        strokeWidth: 3,
        closed: true,
        shapeKind: 'freehand',
      },
      {
        id: 'st_spine2',
        points: makePts([[215, 390], [208, 290], [295, 315]]),
        color: '#9D174D',
        fillColor: '#F43F5E',
        strokeWidth: 3,
        closed: true,
        shapeKind: 'freehand',
      },
      {
        id: 'st_spine3',
        points: makePts([[310, 275], [322, 185], [402, 232]]),
        color: '#9D174D',
        fillColor: '#EC4899',
        strokeWidth: 3,
        closed: true,
        shapeKind: 'freehand',
      },
      {
        id: 'st_spine4',
        points: makePts([[420, 220], [452, 152], [512, 215]]),
        color: '#9D174D',
        fillColor: '#FB7185',
        strokeWidth: 3,
        closed: true,
        shapeKind: 'freehand',
      },
    ],
  };

  const bodyLayer: Layer = {
    id: 'layer_body',
    name: 'Body',
    visible: true,
    opacity: 1,
    kind: 'vector',
    boundBoneId: bBody.id,
    vectorSettings: { ...DEFAULT_VECTOR_SETTINGS, noisyOutlines: true, noiseOffset: 2.2, noiseScale: 36, extraLines: 0 },
    strokes: [
      {
        id: 'st_neck_body',
        points: makePts([
          [115, 800],
          [165, 535],
          [265, 315],
          [405, 200],
          [555, 215],
          [605, 345],
          [495, 340],
          [385, 365],
          [315, 520],
          [340, 800],
        ]),
        color: '#064E3B',
        fillColor: '#0E9F6E',
        strokeWidth: 4.5,
        closed: true,
        shapeKind: 'freehand',
      },
      {
        id: 'st_belly',
        points: makePts([
          [260, 800],
          [258, 560],
          [325, 375],
          [435, 290],
          [555, 305],
          [520, 355],
          [405, 385],
          [335, 550],
          [345, 800],
        ]),
        color: '#047857',
        fillColor: '#DCF5B5',
        strokeWidth: 3.5,
        closed: true,
        shapeKind: 'freehand',
      },
      {
        id: 'st_spot1',
        points: makePts([[175, 670], [205, 635], [232, 670], [205, 718]]),
        color: '#065F46',
        fillColor: '#0284C7',
        strokeWidth: 1.5,
        closed: true,
        shapeKind: 'circle',
      },
      {
        id: 'st_spot2',
        points: makePts([[205, 520], [232, 488], [258, 522], [232, 562]]),
        color: '#065F46',
        fillColor: '#059669',
        strokeWidth: 1.5,
        closed: true,
        shapeKind: 'circle',
      },
      {
        id: 'st_spot3',
        points: makePts([[285, 355], [312, 326], [338, 355], [312, 392]]),
        color: '#065F46',
        fillColor: '#0284C7',
        strokeWidth: 1.5,
        closed: true,
        shapeKind: 'circle',
      },
      {
        id: 'st_spot4',
        points: makePts([[395, 255], [422, 232], [448, 258], [422, 285]]),
        color: '#065F46',
        fillColor: '#059669',
        strokeWidth: 1.5,
        closed: true,
        shapeKind: 'circle',
      },
    ],
  };

  const hornsLayer: Layer = {
    id: 'layer_horns',
    name: 'horns',
    visible: true,
    opacity: 1,
    kind: 'vector',
    boundBoneId: bHead.id,
    strokes: [
      {
        id: 'st_horn1',
        points: makePts([[585, 235], [608, 92], [652, 140], [640, 255]]),
        color: '#9A3412',
        fillColor: '#FED7AA',
        strokeWidth: 3.5,
        closed: true,
        shapeKind: 'freehand',
      },
      {
        id: 'st_horn1_stripe',
        points: makePts([[598, 175], [625, 162], [644, 182], [612, 198]]),
        color: '#BE185D',
        fillColor: '#F472B6',
        strokeWidth: 1,
        closed: true,
        shapeKind: 'freehand',
      },
      {
        id: 'st_horn2',
        points: makePts([[645, 255], [705, 118], [735, 172], [692, 280]]),
        color: '#9A3412',
        fillColor: '#FDE68A',
        strokeWidth: 3.5,
        closed: true,
        shapeKind: 'freehand',
      },
      {
        id: 'st_horn2_stripe',
        points: makePts([[668, 200], [702, 188], [718, 210], [682, 224]]),
        color: '#0E7490',
        fillColor: '#67E8F9',
        strokeWidth: 1,
        closed: true,
        shapeKind: 'freehand',
      },
    ],
  };

  const headLayer: Layer = {
    id: 'layer_head',
    name: 'Head',
    visible: true,
    opacity: 1,
    kind: 'vector',
    boundBoneId: bHead.id,
    vectorSettings: { ...DEFAULT_VECTOR_SETTINGS, noisyOutlines: true, noiseOffset: 2, noiseScale: 32, extraLines: 0 },
    strokes: [
      {
        id: 'st_head_shape',
        points: makePts([
          [535, 265],
          [660, 225],
          [750, 285],
          [815, 235],
          [845, 345],
          [845, 485],
          [770, 520],
          [685, 445],
          [605, 435],
          [555, 515],
          [515, 415],
        ]),
        color: '#064E3B',
        fillColor: '#10B981',
        strokeWidth: 4.5,
        closed: true,
        shapeKind: 'freehand',
      },
      {
        id: 'st_nostril',
        points: makePts([[740, 385], [778, 360], [808, 405], [790, 468], [748, 442]]),
        color: '#1E1B4B',
        fillColor: '#2E1065',
        strokeWidth: 3,
        closed: true,
        shapeKind: 'circle',
      },
      {
        id: 'st_brow_ridge',
        points: makePts([[670, 290], [692, 272], [712, 292], [735, 276], [755, 298]]),
        color: '#064E3B',
        fillColor: null,
        strokeWidth: 4,
        closed: false,
        shapeKind: 'freehand',
      },
    ],
  };

  const eyeLayer: Layer = {
    id: 'layer_eye',
    name: 'eye',
    visible: true,
    opacity: 1,
    kind: 'vector',
    boundBoneId: bHead.id,
    strokes: [
      {
        id: 'st_sclera',
        points: makePts([[595, 292], [628, 250], [668, 268], [670, 330], [635, 362], [592, 336]]),
        color: '#111827',
        fillColor: '#FEF08A',
        strokeWidth: 4,
        closed: true,
        shapeKind: 'circle',
      },
      {
        id: 'st_pupil',
        points: makePts([[622, 305], [648, 288], [664, 315], [652, 348], [624, 344]]),
        color: '#09090B',
        fillColor: '#1E1B4B',
        strokeWidth: 2,
        closed: true,
        shapeKind: 'circle',
      },
      {
        id: 'st_eye_shine',
        points: makePts([[634, 302], [642, 300], [644, 308], [636, 310]]),
        color: '#FFFFFF',
        fillColor: '#FFFFFF',
        strokeWidth: 1,
        closed: true,
        shapeKind: 'circle',
      },
    ],
  };

  // Mouth Switch Group layers (Closed, A, E, I, O, U) bound to Jaw bone
  const mouthSpecs: Array<{ name: string; id: string; pts: Array<[number, number]>; fill: string | null }> = [
    {
      name: 'Mouth Closed',
      id: 'layer_mouth_closed',
      pts: [[650, 405], [735, 422], [805, 420]],
      fill: null,
    },
    {
      name: 'Mouth A',
      id: 'layer_mouth_a',
      pts: [[650, 398], [768, 412], [755, 505], [682, 512], [642, 462]],
      fill: '#7F1D1D',
    },
    {
      name: 'Mouth E',
      id: 'layer_mouth_e',
      pts: [[645, 405], [778, 408], [765, 458], [662, 458]],
      fill: '#991B1B',
    },
    {
      name: 'Mouth I',
      id: 'layer_mouth_i',
      pts: [[652, 412], [765, 414], [758, 444], [660, 442]],
      fill: '#7F1D1D',
    },
    {
      name: 'Mouth O',
      id: 'layer_mouth_o',
      pts: [[680, 405], [728, 395], [750, 438], [725, 488], [682, 482], [668, 440]],
      fill: '#7F1D1D',
    },
    {
      name: 'Mouth U',
      id: 'layer_mouth_u',
      pts: [[690, 412], [724, 408], [738, 442], [720, 466], [690, 462]],
      fill: '#991B1B',
    },
  ];

  const mouthLayers: Layer[] = mouthSpecs.map((spec) => ({
    id: spec.id,
    name: spec.name,
    visible: true,
    opacity: 1,
    kind: 'vector',
    boundBoneId: bJaw.id,
    strokes: [
      {
        id: `st_${spec.id}`,
        points: makePts(spec.pts),
        color: '#064E3B',
        fillColor: spec.fill,
        strokeWidth: 4,
        closed: spec.fill !== null,
        shapeKind: spec.fill !== null ? 'freehand' : 'line',
      },
      ...(spec.fill
        ? [
            {
              id: `st_teeth_${spec.id}`,
              points: makePts([[670, 416], [684, 440], [698, 418], [716, 442], [732, 418]]),
              color: '#713F12',
              fillColor: '#FEF3C7',
              strokeWidth: 2,
              closed: true,
              shapeKind: 'freehand' as const,
            },
          ]
        : []),
    ],
  }));

  const mouthSwitch: SwitchGroup = {
    id: 'switch_mouth',
    name: 'Mouth',
    layers: mouthLayers.map((l) => l.id),
    currentIndex: 1, // Show "Mouth A" initially like the expressive dragon in screenshot 2!
  };

  // Gentle idle breathing / nodding animation keyframes so pressing Play works right away!
  const boneKeyframes: BoneKeyframe[] = [
    { frame: 0, boneId: bHead.id, x: bHead.x, y: bHead.y, angle: bHead.angle, scale: 1, easing: 'ease-out' },
    { frame: 18, boneId: bHead.id, x: bHead.x, y: bHead.y, angle: bHead.angle + 0.14, scale: 1, easing: 'ease-in' },
    { frame: 36, boneId: bHead.id, x: bHead.x, y: bHead.y, angle: bHead.angle - 0.08, scale: 1, easing: 'ease-out' },
    { frame: 54, boneId: bHead.id, x: bHead.x, y: bHead.y, angle: bHead.angle, scale: 1, easing: 'linear' },
    { frame: 0, boneId: bNeck.id, x: bNeck.x, y: bNeck.y, angle: bNeck.angle, scale: 1, easing: 'ease-out' },
    { frame: 24, boneId: bNeck.id, x: bNeck.x, y: bNeck.y, angle: bNeck.angle + 0.09, scale: 1, easing: 'ease-in' },
    { frame: 48, boneId: bNeck.id, x: bNeck.x, y: bNeck.y, angle: bNeck.angle, scale: 1, easing: 'linear' },
  ];

  const switchKeyframes: SwitchKeyframe[] = [
    { frame: 0, switchGroupId: mouthSwitch.id, layerIndex: 1 },
    { frame: 12, switchGroupId: mouthSwitch.id, layerIndex: 4 },
    { frame: 24, switchGroupId: mouthSwitch.id, layerIndex: 2 },
    { frame: 36, switchGroupId: mouthSwitch.id, layerIndex: 0 },
    { frame: 46, switchGroupId: mouthSwitch.id, layerIndex: 1 },
  ];

  return {
    id: generateId('char'),
    name: 'Kodo Dragon Rig',
    width: 1200,
    height: 800,
    backgroundColor: '#2E2656',
    createdAt: now,
    updatedAt: now,
    bones: [bBody, bNeck, bHead, bJaw],
    pointBindings: {},
    switchGroups: [mouthSwitch],
    switchKeyframes,
    audioTrack: null,
    boneSwitches: {},
    boneKeyframes,
    fps: 24,
    totalFrames: 96,
    layers: [
      ...mouthLayers,
      eyeLayer,
      headLayer,
      hornsLayer,
      bodyLayer,
      spinesLayer,
      backdropLayer,
    ],
  };
}

export function createDefaultCharacter(name = 'Untitled Character'): Character {
  if (name === 'Untitled Character') {
    return createStarterDragonCharacter();
  }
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
        kind: 'vector',
        strokes: [],
      },
      {
        id: generateId('layer'),
        name: 'Color Fills',
        visible: true,
        opacity: 1,
        kind: 'vector',
        strokes: [],
      },
    ],
  };
}

export function createBlankCharacter(name = 'New Scene'): Character {
  return createDefaultCharacter(name);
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
    version: 3,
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

  let vectorSettings: Layer['vectorSettings'] = undefined;
  if (obj.vectorSettings && typeof obj.vectorSettings === 'object') {
    const vs = obj.vectorSettings as Record<string, unknown>;
    vectorSettings = {
      scaleCompensation: vs.scaleCompensation !== false,
      noisyOutlines: Boolean(vs.noisyOutlines),
      noisyShapes: Boolean(vs.noisyShapes),
      animatedNoise: Boolean(vs.animatedNoise),
      noiseOffset: Number.isFinite(Number(vs.noiseOffset)) ? Math.max(0, Math.min(40, Number(vs.noiseOffset))) : 6,
      noiseScale: Number.isFinite(Number(vs.noiseScale)) ? Math.max(8, Math.min(120, Number(vs.noiseScale))) : 32,
      extraLines: Number.isFinite(Number(vs.extraLines)) ? Math.max(0, Math.min(4, Math.floor(Number(vs.extraLines)))) : 0,
    };
  }

  let referenceTransform: Layer['referenceTransform'] = undefined;
  if (obj.referenceTransform && typeof obj.referenceTransform === 'object') {
    const rt = obj.referenceTransform as Record<string, unknown>;
    referenceTransform = {
      x: Number.isFinite(Number(rt.x)) ? Number(rt.x) : 600,
      y: Number.isFinite(Number(rt.y)) ? Number(rt.y) : 400,
      scaleX: Number.isFinite(Number(rt.scaleX)) ? Math.max(0.05, Number(rt.scaleX)) : 1,
      scaleY: Number.isFinite(Number(rt.scaleY)) ? Math.max(0.05, Number(rt.scaleY)) : 1,
      rotation: Number.isFinite(Number(rt.rotation)) ? Number(rt.rotation) : 0,
      flipX: Boolean(rt.flipX),
      flipY: Boolean(rt.flipY),
    };
  }

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : generateId('layer'),
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : `Layer ${index + 1}`,
    visible: obj.visible !== false,
    opacity:
      typeof obj.opacity === 'number' && Number.isFinite(obj.opacity)
        ? Math.max(0, Math.min(1, obj.opacity))
        : 1,
    strokes,
    kind: obj.kind === 'reference' ? 'reference' : 'vector',
    locked: Boolean(obj.locked),
    boundBoneId: typeof obj.boundBoneId === 'string' && obj.boundBoneId ? obj.boundBoneId : null,
    vectorSettings,
    referenceImageDataUrl:
      typeof obj.referenceImageDataUrl === 'string' ? obj.referenceImageDataUrl : undefined,
    referenceTransform,
    referenceWidth: Number.isFinite(Number(obj.referenceWidth)) ? Number(obj.referenceWidth) : undefined,
    referenceHeight: Number.isFinite(Number(obj.referenceHeight)) ? Number(obj.referenceHeight) : undefined,
    cycleLoop: Boolean(obj.cycleLoop),
    cycleStartFrame: Number.isFinite(Number(obj.cycleStartFrame)) ? Number(obj.cycleStartFrame) : 0,
    cycleEndFrame: Number.isFinite(Number(obj.cycleEndFrame)) ? Number(obj.cycleEndFrame) : 48,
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
    scale: Number.isFinite(Number(obj.scale)) ? Math.max(0.1, Math.min(5, Number(obj.scale))) : 1,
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
  const easing =
    obj.easing === 'ease-in' ||
    obj.easing === 'ease-out' ||
    obj.easing === 'step' ||
    obj.easing === 'linear'
      ? obj.easing
      : 'linear';

  return {
    frame: Math.max(0, Math.floor(frame)),
    boneId: obj.boneId,
    x,
    y,
    angle,
    scale: Number.isFinite(Number(obj.scale)) ? Math.max(0.1, Math.min(5, Number(obj.scale))) : 1,
    easing,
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
      kind: 'vector',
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
