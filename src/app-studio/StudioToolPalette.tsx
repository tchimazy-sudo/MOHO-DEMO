import React from 'react';
import {
  Anchor,
  Bone,
  Circle,
  Compass,
  Crosshair,
  Eraser,
  Expand,
  FlipHorizontal,
  Hand,
  Link2,
  MousePointer2,
  Move,
  PaintBucket,
  Palette,
  PenTool,
  Pipette,
  Plus,
  PlusCircle,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Spline,
  Square,
  Trash2,
  Unlink2,
  Video,
  ZoomIn,
} from 'lucide-react';
import { STUDIO_TOOLS, STUDIO_TOOL_GROUPS, StudioToolId } from './studioTools';

interface StudioToolPaletteProps {
  activeTool: StudioToolId;
  onSelectTool: (tool: StudioToolId) => void;
  onOpenLayerProperties: () => void;
  onFlipActiveLayer: () => void;
}

const TOOL_ICONS: Record<StudioToolId, React.ReactNode> = {
  // Draw
  SELECT_POINTS: <MousePointer2 className="w-3.5 h-3.5" />,
  TRANSFORM_POINTS: <Move className="w-3.5 h-3.5" />,
  ADD_POINT: <PlusCircle className="w-3.5 h-3.5" />,
  FREEHAND: <PenTool className="w-3.5 h-3.5" />,
  DRAW_SHAPE: <Square className="w-3.5 h-3.5" />,
  ERASER: <Eraser className="w-3.5 h-3.5" />,
  REDUCE_POINTS: <Scissors className="w-3.5 h-3.5" />,
  CURVE_WIDTH: <Spline className="w-3.5 h-3.5" />,
  // Fill
  SELECT_SHAPE: <Sparkles className="w-3.5 h-3.5" />,
  CREATE_SHAPE: <Circle className="w-3.5 h-3.5" />,
  PAINT_BUCKET: <PaintBucket className="w-3.5 h-3.5" />,
  EYEDROPPER: <Pipette className="w-3.5 h-3.5" />,
  HIDE_EDGE: <Palette className="w-3.5 h-3.5" />,
  DELETE_SHAPE: <Trash2 className="w-3.5 h-3.5" />,
  // Bone
  SELECT_BONE: <Bone className="w-3.5 h-3.5" />,
  ADD_BONE: <Plus className="w-3.5 h-3.5" />,
  MANIPULATE_BONES: <Compass className="w-3.5 h-3.5" />,
  REPARENT_BONE: <Link2 className="w-3.5 h-3.5" />,
  BONE_STRENGTH: <Expand className="w-3.5 h-3.5" />,
  BIND_POINTS: <Anchor className="w-3.5 h-3.5" />,
  BIND_LAYER: <Crosshair className="w-3.5 h-3.5" />,
  UNBIND: <Unlink2 className="w-3.5 h-3.5" />,
  // Layer
  TRANSFORM_LAYER: <Move className="w-3.5 h-3.5" />,
  SET_ORIGIN: <Crosshair className="w-3.5 h-3.5" />,
  FOLLOW_PATH: <SlidersHorizontal className="w-3.5 h-3.5" />,
  ROTATE_LAYER: <FlipHorizontal className="w-3.5 h-3.5" />,
  // Camera
  TRACK_CAMERA: <Video className="w-3.5 h-3.5" />,
  ZOOM_CAMERA: <ZoomIn className="w-3.5 h-3.5" />,
  // Workspace
  PAN_WORKSPACE: <Hand className="w-3.5 h-3.5" />,
  ZOOM_WORKSPACE: <ZoomIn className="w-3.5 h-3.5" />,
};

/**
 * Compact 2-column vertical grouped tool palette directly mirroring both Moho screenshots:
 * Draw | Fill | Bone | Layer | Camera | Workspace.
 */
export const StudioToolPalette: React.FC<StudioToolPaletteProps> = ({
  activeTool,
  onSelectTool,
  onOpenLayerProperties,
  onFlipActiveLayer,
}) => {
  return (
    <aside
      aria-label="Tools"
      className="w-[64px] sm:w-[70px] shrink-0 bg-[#1B1D21] border-r border-[#2B2F36] overflow-y-auto overflow-x-hidden flex flex-col py-1.5 px-1 gap-1.5 select-none"
    >
      <div className="text-[9px] font-semibold uppercase tracking-wider text-[#8C95A3] text-center pb-0.5 border-b border-[#2B2F36]">
        Tools
      </div>

      {STUDIO_TOOL_GROUPS.map((group) => {
        const groupTools = STUDIO_TOOLS.filter((t) => t.group === group);
        return (
          <div key={group} className="flex flex-col gap-0.5">
            <div className="text-[9px] font-semibold text-[#7A828F] px-0.5 pt-0.5 leading-tight truncate">
              {group}
            </div>
            <div className="grid grid-cols-2 gap-[3px]">
              {groupTools.map((tool) => {
                const isActive = activeTool === tool.id;
                const handleClick = () => {
                  if (tool.id === 'FOLLOW_PATH') {
                    onOpenLayerProperties();
                    return;
                  }
                  if (tool.id === 'ROTATE_LAYER') {
                    onFlipActiveLayer();
                    return;
                  }
                  onSelectTool(tool.id);
                };

                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={handleClick}
                    title={`${tool.label} (${tool.shortcut})`}
                    aria-label={tool.label}
                    aria-pressed={isActive}
                    className={`h-[27px] w-full flex items-center justify-center rounded-[4px] border transition-colors ${
                      isActive
                        ? 'bg-[#22D3EE] text-[#0B1114] border-[#67E8F9] shadow-sm'
                        : 'bg-[#25282E] text-[#C5CCD6] border-[#30353D] hover:bg-[#31363F] hover:text-white'
                    }`}
                  >
                    {TOOL_ICONS[tool.id]}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </aside>
  );
};
