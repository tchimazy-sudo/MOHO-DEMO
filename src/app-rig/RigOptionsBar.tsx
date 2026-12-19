import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { BindPointsHelper } from '../shared-core';
import { RigViewModel } from './useRigViewModel';

interface RigOptionsBarProps {
  viewModel: RigViewModel;
}

const BONE_PRESET_COLORS = [
  '#22D3EE',
  '#38BDF8',
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#EC4899',
];

const RIG_TOOL_HINTS: Record<string, string> = {
  BONE: 'Tap and drag anywhere to create a bone (chains to selected bone)',
  SELECT: 'Tap a bone to select, drag bone to move, drag tip handle to rotate',
  REPARENT_BONE: 'Drag a bone onto another bone to make it a child',
  BONE_STRENGTH: 'Drag horizontally on a bone or use the slider to adjust influence',
  SMART_BONE: 'Tap a bone to configure Smart Bone rotation limits',
  BIND_POINTS: 'Tap vector points to bind them to the selected bone',
  UNBIND: 'Tap bound points (or a bone) to remove point bindings',
  SWITCH: 'Convert layers into a Switch Group and link a controlling bone',
  HAND: 'Drag with one finger or pointer to pan the canvas',
  ZOOM: 'Tap or drag to zoom, or pinch with two fingers',
};

export const RigOptionsBar: React.FC<RigOptionsBarProps> = ({ viewModel }) => {
  const [colorOpen, setColorOpen] = useState(false);

  const selectedBone = viewModel.selectedBone;
  const currentStrength = selectedBone
    ? selectedBone.strength
    : viewModel.activeBoneStrength;
  const currentColor = selectedBone
    ? selectedBone.color
    : viewModel.activeBoneColor;

  const boundCount = selectedBone
    ? BindPointsHelper.getBoundPointIds(viewModel.pointBindings, selectedBone.id).length
    : 0;

  return (
    <div className="h-11 shrink-0 bg-[#1C1E22] border-b border-[#2D3138] px-3 sm:px-4 flex items-center justify-between gap-3 overflow-x-auto">
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        {/* Bone Color Picker */}
        <div className="relative flex items-center gap-2">
          <span className="text-xs font-medium text-[#9CA3AF] whitespace-nowrap">
            Bone Color
          </span>
          <button
            type="button"
            onClick={() => setColorOpen((o) => !o)}
            aria-label="Open Bone Color Picker"
            className="min-h-[34px] px-2.5 flex items-center gap-2 rounded-md bg-[#252930] hover:bg-[#2F343E] border border-[#323741] transition-colors shrink-0"
          >
            <span
              className="w-3.5 h-3.5 rounded-sm border border-white/25 shrink-0"
              style={{ backgroundColor: currentColor }}
            />
            <span className="font-mono-tabular text-xs text-[#E5E7EB] uppercase">
              {currentColor}
            </span>
          </button>

          <div className="hidden xl:flex items-center gap-1">
            {BONE_PRESET_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => viewModel.setActiveBoneColor(hex)}
                aria-label={`Set bone color ${hex}`}
                className={`w-5 h-5 rounded border transition-transform hover:scale-110 shrink-0 ${
                  currentColor.toLowerCase() === hex.toLowerCase()
                    ? 'border-white ring-1 ring-[#3B82F6]'
                    : 'border-white/15'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          {colorOpen && (
            <div className="absolute top-11 left-0 z-30 w-60 bg-[#1C1F24] border border-[#323741] rounded-xl p-3 shadow-xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#F1F3F5]">Bone Color</span>
                <button
                  type="button"
                  onClick={() => setColorOpen(false)}
                  aria-label="Close bone color picker"
                  className="text-[#9CA3AF] hover:text-white p-1 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2 mb-3">
                {BONE_PRESET_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => {
                      viewModel.setActiveBoneColor(hex);
                      setColorOpen(false);
                    }}
                    className={`h-7 rounded-md border ${
                      currentColor.toLowerCase() === hex.toLowerCase()
                        ? 'border-white ring-2 ring-[#3B82F6]/40'
                        : 'border-white/15'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-[#2A2E36]">
                <input
                  type="color"
                  value={currentColor}
                  onChange={(e) => viewModel.setActiveBoneColor(e.target.value)}
                  aria-label="Custom bone color"
                  className="w-9 h-8 rounded cursor-pointer bg-transparent border-0 p-0"
                />
                <input
                  type="text"
                  value={currentColor}
                  onChange={(e) => viewModel.setActiveBoneColor(e.target.value)}
                  aria-label="Bone hex color"
                  className="flex-1 bg-[#141619] border border-[#323741] rounded px-2 py-1 text-xs font-mono-tabular text-[#F1F3F5] outline-none focus:border-[#3B82F6]"
                />
              </div>
            </div>
          )}
        </div>

        <div className="h-5 w-px bg-[#2A2E36]" />

        {/* Bone Strength Slider */}
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="text-xs font-medium text-[#9CA3AF] whitespace-nowrap">
            Strength
          </span>
          <input
            type="range"
            min={10}
            max={300}
            value={currentStrength}
            onPointerDown={() => {
              if (selectedBone) viewModel.pushUndoSnapshot();
            }}
            onChange={(e) => viewModel.setActiveBoneStrength(Number(e.target.value))}
            aria-label="Bone strength"
            className="w-20 sm:w-24 accent-[#22D3EE] cursor-pointer"
          />
          <span className="font-mono-tabular text-xs text-[#E5E7EB] w-10 text-right">
            {currentStrength}px
          </span>
        </div>

        {/* Bone Scale Slider */}
        {selectedBone && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-medium text-[#9CA3AF] whitespace-nowrap">
              Scale
            </span>
            <input
              type="range"
              min={0.3}
              max={2.5}
              step={0.05}
              value={selectedBone.scale ?? 1}
              onPointerDown={() => viewModel.pushUndoSnapshot(undefined, 'Scale Bone')}
              onChange={(e) =>
                viewModel.setBoneScale(selectedBone.id, Number(e.target.value), false)
              }
              aria-label="Bone scale"
              className="w-16 sm:w-20 accent-[#22D3EE] cursor-pointer"
            />
            <span className="font-mono-tabular text-xs text-[#E5E7EB] w-9 text-right">
              {(selectedBone.scale ?? 1).toFixed(2)}×
            </span>
          </div>
        )}

        {/* Smart Bone quick settings when SMART_BONE tool is active and a bone is selected */}
        {viewModel.activeTool === 'SMART_BONE' && selectedBone && (
          <>
            <div className="h-5 w-px bg-[#2A2E36]" />
            <div className="flex items-center gap-2 shrink-0">
              <label className="flex items-center gap-1.5 text-xs text-[#D1D5DB] cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={Boolean(selectedBone.smartBone?.enabled)}
                  onChange={(e) =>
                    viewModel.updateSmartBone(selectedBone.id, {
                      enabled: e.target.checked,
                      actionName:
                        selectedBone.smartBone?.actionName || `${selectedBone.name} Turn`,
                      minAngleDeg: selectedBone.smartBone?.minAngleDeg ?? -45,
                      maxAngleDeg: selectedBone.smartBone?.maxAngleDeg ?? 45,
                    })
                  }
                  className="accent-[#3B82F6]"
                />
                <span>Smart Bone</span>
              </label>
              {selectedBone.smartBone?.enabled && (
                <div className="flex items-center gap-1.5 text-xs">
                  <input
                    type="number"
                    value={selectedBone.smartBone.minAngleDeg}
                    onChange={(e) =>
                      viewModel.updateSmartBone(selectedBone.id, {
                        ...selectedBone.smartBone!,
                        minAngleDeg: Number(e.target.value),
                      })
                    }
                    aria-label="Smart bone min angle"
                    className="w-14 bg-[#141619] border border-[#323741] rounded px-1.5 py-1 font-mono-tabular text-xs text-white"
                  />
                  <span className="text-[#6B7280]">to</span>
                  <input
                    type="number"
                    value={selectedBone.smartBone.maxAngleDeg}
                    onChange={(e) =>
                      viewModel.updateSmartBone(selectedBone.id, {
                        ...selectedBone.smartBone!,
                        maxAngleDeg: Number(e.target.value),
                      })
                    }
                    aria-label="Smart bone max angle"
                    className="w-14 bg-[#141619] border border-[#323741] rounded px-1.5 py-1 font-mono-tabular text-xs text-white"
                  />
                  <span className="text-[#9CA3AF]">deg</span>
                </div>
              )}
            </div>
          </>
        )}

        {/* Selected Bone Summary, Connect/Disconnect Parent, Bone Switch Link & Delete */}
        {selectedBone && (
          <>
            <div className="h-5 w-px bg-[#2A2E36]" />
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-[#D1D5DB] whitespace-nowrap">
                {selectedBone.name}
                <span className="text-[#6B7280] font-mono-tabular">
                  {' '}
                  · {boundCount} {boundCount === 1 ? 'pt' : 'pts'}
                </span>
              </span>

              {/* Connect / Disconnect Parent dropdown */}
              <div className="flex items-center gap-1.5 bg-[#141619] border border-[#323741] rounded-md px-2 py-1">
                <span className="text-[11px] text-[#9CA3AF]">Parent:</span>
                <select
                  value={selectedBone.parentId ?? ''}
                  onChange={(e) =>
                    viewModel.reparentBone(selectedBone.id, e.target.value || null)
                  }
                  aria-label="Connect or disconnect parent bone"
                  title="Connect to parent bone or Disconnect (make root)"
                  className="bg-transparent text-xs text-[#60A5FA] outline-none cursor-pointer"
                >
                  <option value="">Root (Disconnected)</option>
                  {viewModel.bones
                    .filter((b) => b.id !== selectedBone.id)
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        Connect: {b.name}
                      </option>
                    ))}
                </select>
                {selectedBone.parentId && (
                  <button
                    type="button"
                    onClick={() => viewModel.reparentBone(selectedBone.id, null)}
                    className="px-1.5 py-0.5 rounded text-[10px] bg-[#252930] hover:bg-[#2F343E] text-[#FCA5A5] transition-colors"
                    title="Disconnect bone from parent"
                  >
                    Disconnect
                  </button>
                )}
              </div>

              <select
                value={viewModel.boneSwitches[selectedBone.id] ?? ''}
                onChange={(e) =>
                  viewModel.linkBoneToSwitchGroup(
                    selectedBone.id,
                    e.target.value || null
                  )
                }
                aria-label="Link bone to Switch Group"
                title="Bone Switch: link bone to control a Switch Group"
                className="bg-[#141619] border border-[#323741] rounded-md px-2 py-1 text-xs text-[#E5E7EB] outline-none focus:border-[#3B82F6] max-w-[160px]"
              >
                <option value="">No Switch Link</option>
                {viewModel.switchGroups.map((sg) => (
                  <option key={sg.id} value={sg.id}>
                    Switch: {sg.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => viewModel.deleteBone(selectedBone.id)}
                title="Delete selected bone"
                className="min-h-[30px] px-2 flex items-center gap-1 rounded-md text-xs font-medium text-[#FCA5A5] bg-[#7F1D1D]/30 hover:bg-[#7F1D1D]/50 border border-[#991B1B]/50 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Hint */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden xl:inline text-xs text-[#9CA3AF] whitespace-nowrap">
          {RIG_TOOL_HINTS[viewModel.activeTool]}
        </span>
      </div>
    </div>
  );
};
