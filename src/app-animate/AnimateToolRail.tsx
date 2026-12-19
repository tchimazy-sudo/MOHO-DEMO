import React from 'react';
import { Hand, MousePointer2, Search } from 'lucide-react';
import { AnimateTool } from '../shared-core';

interface AnimateToolRailProps {
  activeTool: AnimateTool;
  onSelectTool: (tool: AnimateTool) => void;
}

const ANIMATE_TOOLS: Array<{
  id: AnimateTool;
  label: string;
  shortLabel: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'SELECT_POSE', label: 'Pose Bone', shortLabel: 'Pose', shortcut: 'V', icon: MousePointer2 },
  { id: 'HAND', label: 'Hand / Pan', shortLabel: 'Hand', shortcut: 'H', icon: Hand },
  { id: 'ZOOM', label: 'Zoom', shortLabel: 'Zoom', shortcut: 'Z', icon: Search },
];

export const AnimateToolRail: React.FC<AnimateToolRailProps> = ({
  activeTool,
  onSelectTool,
}) => {
  return (
    <aside
      aria-label="Animation Tools"
      className="w-15 sm:w-16 shrink-0 bg-[#15171A] border-r border-[#2D3138] py-2 px-1.5 flex flex-col items-center gap-1"
    >
      {ANIMATE_TOOLS.map((item) => {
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
              {item.shortLabel}
            </span>
          </button>
        );
      })}
    </aside>
  );
};
