import React from 'react';
import {
  Bone as BoneIcon,
  Gauge,
  GitBranch,
  Hand,
  Layers,
  Link2,
  MousePointer2,
  Search,
  Sliders,
  Unlink2,
} from 'lucide-react';
import { RigTool } from '../shared-core';

interface RigToolRailProps {
  activeTool: RigTool;
  onSelectTool: (tool: RigTool) => void;
}

const RIG_TOOL_ITEMS: Array<{
  id: RigTool;
  label: string;
  shortLabel: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'BONE', label: 'Add Bone', shortLabel: 'Bone', shortcut: 'B', icon: BoneIcon },
  { id: 'SELECT', label: 'Select Bone', shortLabel: 'Select', shortcut: 'V', icon: MousePointer2 },
  { id: 'REPARENT_BONE', label: 'Reparent Bone', shortLabel: 'Parent', shortcut: 'P', icon: GitBranch },
  { id: 'BONE_STRENGTH', label: 'Bone Strength', shortLabel: 'Strength', shortcut: 'S', icon: Gauge },
  { id: 'SMART_BONE', label: 'Smart Bone', shortLabel: 'Smart', shortcut: 'M', icon: Sliders },
  { id: 'BIND_POINTS', label: 'Bind Points', shortLabel: 'Bind', shortcut: 'I', icon: Link2 },
  { id: 'UNBIND', label: 'Unbind Points', shortLabel: 'Unbind', shortcut: 'U', icon: Unlink2 },
  { id: 'SWITCH', label: 'Switch Group', shortLabel: 'Switch', shortcut: 'W', icon: Layers },
  { id: 'HAND', label: 'Hand / Pan', shortLabel: 'Hand', shortcut: 'H', icon: Hand },
  { id: 'ZOOM', label: 'Zoom', shortLabel: 'Zoom', shortcut: 'Z', icon: Search },
];

export const RigToolRail: React.FC<RigToolRailProps> = ({
  activeTool,
  onSelectTool,
}) => {
  return (
    <aside
      aria-label="Rigging Tools"
      className="w-16 shrink-0 bg-[#1C1F24] border-r border-[#2A2E36] py-3 px-2 flex flex-col items-center gap-1.5 overflow-y-auto"
    >
      {RIG_TOOL_ITEMS.map((item) => {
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
                ? 'bg-[#3B82F6] text-white'
                : 'text-[#9CA3AF] hover:text-white hover:bg-[#252930]'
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
