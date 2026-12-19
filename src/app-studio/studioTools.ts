export type StudioToolId =
  // Draw
  | 'SELECT_POINTS'
  | 'TRANSFORM_POINTS'
  | 'ADD_POINT'
  | 'FREEHAND'
  | 'DRAW_SHAPE'
  | 'ERASER'
  | 'REDUCE_POINTS'
  | 'CURVE_WIDTH'
  // Fill
  | 'SELECT_SHAPE'
  | 'CREATE_SHAPE'
  | 'PAINT_BUCKET'
  | 'EYEDROPPER'
  | 'HIDE_EDGE'
  | 'DELETE_SHAPE'
  // Bone
  | 'SELECT_BONE'
  | 'ADD_BONE'
  | 'MANIPULATE_BONES'
  | 'REPARENT_BONE'
  | 'BONE_STRENGTH'
  | 'BIND_POINTS'
  | 'BIND_LAYER'
  | 'UNBIND'
  // Layer
  | 'TRANSFORM_LAYER'
  | 'SET_ORIGIN'
  | 'FOLLOW_PATH'
  | 'ROTATE_LAYER'
  // Camera
  | 'TRACK_CAMERA'
  | 'ZOOM_CAMERA'
  // Workspace
  | 'PAN_WORKSPACE'
  | 'ZOOM_WORKSPACE';

export type StudioToolGroup = 'Draw' | 'Fill' | 'Bone' | 'Layer' | 'Camera' | 'Workspace';

export interface StudioToolDef {
  id: StudioToolId;
  group: StudioToolGroup;
  label: string;
  shortcut: string;
  hint: string;
}

export const STUDIO_TOOL_GROUPS: StudioToolGroup[] = [
  'Draw',
  'Fill',
  'Bone',
  'Layer',
  'Camera',
  'Workspace',
];

export const STUDIO_TOOLS: StudioToolDef[] = [
  // Draw group (Screenshot 1 & 2)
  {
    id: 'SELECT_POINTS',
    group: 'Draw',
    label: 'Select Points',
    shortcut: 'G',
    hint: 'Click or drag vector control points to select and inspect curves',
  },
  {
    id: 'TRANSFORM_POINTS',
    group: 'Draw',
    label: 'Transform Points',
    shortcut: 'T',
    hint: 'Drag vector points or curves to reshape the selected artwork layer',
  },
  {
    id: 'ADD_POINT',
    group: 'Draw',
    label: 'Add Point',
    shortcut: 'A',
    hint: 'Click on a curve segment to insert a new vector point, or empty canvas to place a point',
  },
  {
    id: 'FREEHAND',
    group: 'Draw',
    label: 'Freehand',
    shortcut: 'F',
    hint: 'Draw smooth vector strokes freehand with automatic point simplification',
  },
  {
    id: 'DRAW_SHAPE',
    group: 'Draw',
    label: 'Draw Shape',
    shortcut: 'S',
    hint: 'Click and drag to create rectangles, ovals, or straight vector lines',
  },
  {
    id: 'ERASER',
    group: 'Draw',
    label: 'Eraser',
    shortcut: 'E',
    hint: 'Drag across vector strokes to erase them from the active layer',
  },
  {
    id: 'REDUCE_POINTS',
    group: 'Draw',
    label: 'Simplify Curve',
    shortcut: 'R',
    hint: 'Click a stroke to simplify its vector points while keeping the curve smooth',
  },
  {
    id: 'CURVE_WIDTH',
    group: 'Draw',
    label: 'Line Width',
    shortcut: 'W',
    hint: 'Click a stroke to apply the current Style line width to it',
  },

  // Fill group
  {
    id: 'SELECT_SHAPE',
    group: 'Fill',
    label: 'Select Shape',
    shortcut: 'Q',
    hint: 'Click a shape to load its fill color, stroke color, and width into the Style panel',
  },
  {
    id: 'CREATE_SHAPE',
    group: 'Fill',
    label: 'Create Shape',
    shortcut: 'U',
    hint: 'Click a closed vector path to fill it with the active Style colors',
  },
  {
    id: 'PAINT_BUCKET',
    group: 'Fill',
    label: 'Paint Bucket',
    shortcut: 'K',
    hint: 'Tap inside any closed vector shape to fill it with the current Fill swatch',
  },
  {
    id: 'EYEDROPPER',
    group: 'Fill',
    label: 'Eyedropper',
    shortcut: 'I',
    hint: 'Sample a stroke or fill color from any layer into the Style panel',
  },
  {
    id: 'HIDE_EDGE',
    group: 'Fill',
    label: 'Toggle Fill',
    shortcut: 'H',
    hint: 'Click a shape to toggle its interior fill on or off',
  },
  {
    id: 'DELETE_SHAPE',
    group: 'Fill',
    label: 'Delete Shape',
    shortcut: 'D',
    hint: 'Click a vector shape to remove it from the active layer',
  },

  // Bone group
  {
    id: 'SELECT_BONE',
    group: 'Bone',
    label: 'Select Bone',
    shortcut: 'B',
    hint: 'Click a bone or joint to select it and edit Parent, Color, Strength, or Scale',
  },
  {
    id: 'ADD_BONE',
    group: 'Bone',
    label: 'Add Bone',
    shortcut: 'N',
    hint: 'Drag to create a new bone. Starting near an existing tip auto-connects parent & child',
  },
  {
    id: 'MANIPULATE_BONES',
    group: 'Bone',
    label: 'Manipulate Bones',
    shortcut: 'Z',
    hint: 'Manipulate a group of bones (using inverse kinematics) — parent moves all children',
  },
  {
    id: 'REPARENT_BONE',
    group: 'Bone',
    label: 'Reparent Bone',
    shortcut: 'P',
    hint: 'Drag from a child bone to a parent bone to connect them (or release in empty space to disconnect)',
  },
  {
    id: 'BONE_STRENGTH',
    group: 'Bone',
    label: 'Bone Strength',
    shortcut: 'Y',
    hint: 'Drag on a bone to resize its cyan influence envelope',
  },
  {
    id: 'BIND_POINTS',
    group: 'Bone',
    label: 'Bind Points',
    shortcut: 'V',
    hint: 'Click a vector point to bind it directly to the currently selected bone',
  },
  {
    id: 'BIND_LAYER',
    group: 'Bone',
    label: 'Bind Layer',
    shortcut: 'L',
    hint: 'Click a bone to bind the active layer so it moves with the entire bone chain',
  },
  {
    id: 'UNBIND',
    group: 'Bone',
    label: 'Release Points',
    shortcut: 'X',
    hint: 'Click a bound vector point to release it from its parent bone',
  },

  // Layer group
  {
    id: 'TRANSFORM_LAYER',
    group: 'Layer',
    label: 'Transform Layer',
    shortcut: 'M',
    hint: 'Drag to move, resize, or rotate the selected Reference Picture or vector layer',
  },
  {
    id: 'SET_ORIGIN',
    group: 'Layer',
    label: 'Reset Transform',
    shortcut: '0',
    hint: 'Click the stage to center the selected Reference Picture on the canvas',
  },
  {
    id: 'FOLLOW_PATH',
    group: 'Layer',
    label: 'Layer Properties',
    shortcut: ',',
    hint: 'Open classic Moho Layer Properties (General, Cycling, Vectors noisy outlines)',
  },
  {
    id: 'ROTATE_LAYER',
    group: 'Layer',
    label: 'Flip Layer',
    shortcut: 'J',
    hint: 'Click to mirror the active Reference Picture or vector layer horizontally',
  },

  // Camera group
  {
    id: 'TRACK_CAMERA',
    group: 'Camera',
    label: 'Track Camera',
    shortcut: '4',
    hint: 'Drag the viewport to pan the camera around the scene',
  },
  {
    id: 'ZOOM_CAMERA',
    group: 'Camera',
    label: 'Zoom Camera',
    shortcut: '5',
    hint: 'Drag vertically or tap to zoom the camera view in and out',
  },

  // Workspace group
  {
    id: 'PAN_WORKSPACE',
    group: 'Workspace',
    label: 'Pan Workspace',
    shortcut: 'Space',
    hint: 'Hold and drag to pan the canvas without editing artwork or bones',
  },
  {
    id: 'ZOOM_WORKSPACE',
    group: 'Workspace',
    label: 'Zoom Workspace',
    shortcut: 'Alt',
    hint: 'Click to zoom in, Shift+click to zoom out, or use 2-finger pinch on mobile',
  },
];

export const TOOL_BY_ID: Record<StudioToolId, StudioToolDef> = STUDIO_TOOLS.reduce(
  (acc, tool) => {
    acc[tool.id] = tool;
    return acc;
  },
  {} as Record<StudioToolId, StudioToolDef>
);

export function isPointTool(tool: StudioToolId): boolean {
  return (
    tool === 'SELECT_POINTS' ||
    tool === 'TRANSFORM_POINTS' ||
    tool === 'ADD_POINT' ||
    tool === 'FREEHAND' ||
    tool === 'DRAW_SHAPE' ||
    tool === 'REDUCE_POINTS' ||
    tool === 'CURVE_WIDTH' ||
    tool === 'BIND_POINTS' ||
    tool === 'UNBIND'
  );
}

export function isBoneTool(tool: StudioToolId): boolean {
  return (
    tool === 'SELECT_BONE' ||
    tool === 'ADD_BONE' ||
    tool === 'MANIPULATE_BONES' ||
    tool === 'REPARENT_BONE' ||
    tool === 'BONE_STRENGTH' ||
    tool === 'BIND_POINTS' ||
    tool === 'BIND_LAYER' ||
    tool === 'UNBIND'
  );
}

/**
 * Dense 12x6 rainbow swatch palette matching Screenshot 2's Style -> Basic Colors grid.
 */
export const MOHO_SWATCH_GRID: string[][] = [
  // Row 1: Greyscale + soft neutrals
  ['#FFFFFF', '#E5E7EB', '#CBD5E1', '#94A3B8', '#64748B', '#475569', '#334155', '#1E293B', '#111827', '#000000', '#3F1D2E', '#1E1B4B'],
  // Row 2: Pastels
  ['#FECACA', '#FED7AA', '#FEF08A', '#D9F99D', '#BBF7D0', '#99F6E4', '#BAE6FD', '#C7D2FE', '#DDD6FE', '#F5D0FE', '#FBCFE8', '#E2E8F0'],
  // Row 3: Brights
  ['#F87171', '#FB923C', '#FACC15', '#A3E635', '#4ADE80', '#2DD4BF', '#22D3EE', '#60A5FA', '#818CF8', '#C084FC', '#F472B6', '#FB7185'],
  // Row 4: Pure saturated
  ['#EF4444', '#F97316', '#EAB308', '#84CC16', '#22C55E', '#14B8A6', '#06B6D4', '#3B82F6', '#6366F1', '#A855F7', '#EC4899', '#E11D48'],
  // Row 5: Rich mid-tones
  ['#DC2626', '#EA580C', '#CA8A04', '#65A30D', '#16A34A', '#0D9488', '#0891B2', '#2563EB', '#4F46E5', '#9333EA', '#DB2777', '#BE123C'],
  // Row 6: Deep shadows
  ['#7F1D1D', '#7C2D12', '#713F12', '#365314', '#064E3B', '#134E4A', '#164E63', '#1E3A8A', '#312E81', '#581C87', '#831843', '#4C0519'],
];
