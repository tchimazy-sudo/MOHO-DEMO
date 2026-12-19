import React from 'react';
import {
  Eraser,
  Hand,
  MousePointer2,
  PaintBucket,
  Pen,
  Pipette,
  PlusCircle,
  Search,
  Shapes,
} from 'lucide-react';
import { DrawTool } from '../shared-core';

interface ToolRailProps {
  activeTool: DrawTool;
  onSelectTool: (tool: DrawTool) => void;
}

const TOOL_ITEMS: Array<{
  id: DrawTool;
  label: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'PEN', label: 'Pen / Draw', shortcut: 'B', icon: Pen },
  { id: 'ERASER', label: 'Eraser', shortcut: 'E', icon: Eraser },
  { id: 'FILL', label: 'Fill', shortcut: 'G', icon: PaintBucket },
  { id: 'ADD_POINT', label: 'Add Point', shortcut: 'A', icon: PlusCircle },
  { id: 'SELECT', label: 'Select', shortcut: 'V', icon: MousePointer2 },
  { id: 'EYEDROPPER', label: 'Eyedropper', shortcut: 'I', icon: Pipette },
  { id: 'SHAPES', label: 'Shapes', shortcut: 'U', icon: Shapes },
  { id: 'HAND', label: 'Hand / Pan', shortcut: 'H', icon: Hand },
  { id: 'ZOOM', label: 'Zoom', shortcut: 'Z', icon: Search },
];

export const ToolRail: React.FC<ToolRailProps> = ({ activeTool, onSelectTool }) => {
  return (
    <aside
      aria-label="Drawing Tools"
      className="w-15 sm:w-16 shrink-0 bg-[#15171A] border-r border-[#2D3138] py-2 px-1.5 flex flex-col items-center gap-1 overflow-y-auto"
    >
      {TOOL_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeTool === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTool(item.id)}
            title={`${item.label} (${item.shortcut})`}
            aria-label={item.label}
            aria-pressed={isActive}
            className={`w-12 min-h-[44px] py-1.5 px-1 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors shrink-0 ${
              isActive
                ? 'bg-[#22D3EE] text-[#0B1114] font-semibold'
                : 'text-[#9CA3AF] hover:text-white hover:bg-[#25282E]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="text-[10px] font-medium leading-none truncate max-w-full">
              {item.id === 'ADD_POINT'
                ? 'Point'
                : item.id === 'EYEDROPPER'
                  ? 'Dropper'
                  : item.id.charAt(0) + item.id.slice(1).toLowerCase()}
            </span>
          </button>
        );
      })}
    </aside>
  );
};
