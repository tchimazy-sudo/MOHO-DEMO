import React, { useState } from 'react';
import {
  Circle,
  Minimize2,
  Minus,
  Redo2,
  Square,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { ShapeKind } from '../shared-core';
import { DrawViewModel } from './useDrawViewModel';

interface ColorBrushBarProps {
  viewModel: DrawViewModel;
}

const PRESET_COLORS = [
  '#18181B',
  '#FFFFFF',
  '#EF4444',
  '#F97316',
  '#EAB308',
  '#22C55E',
  '#06B6D4',
  '#3B82F6',
  '#6366F1',
  '#EC4899',
];

const TOOL_HINTS: Record<string, string> = {
  PEN: 'Draw freehand vector strokes on the active layer',
  ERASER: 'Drag across strokes to erase',
  FILL: 'Tap inside a closed shape or stage background to fill',
  ADD_POINT: 'Tap anywhere on the canvas to add or insert a vector point',
  SELECT: 'Tap a point or stroke to select, drag to move',
  EYEDROPPER: 'Tap any stroke or fill to sample its color',
  SHAPES: 'Drag on the stage to draw a vector shape',
  HAND: 'Drag with one finger or pointer to pan the canvas',
  ZOOM: 'Tap or drag to zoom, or pinch with two fingers',
};

export const ColorBrushBar: React.FC<ColorBrushBarProps> = ({ viewModel }) => {
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <div className="h-12 shrink-0 bg-[#1C1F24] border-b border-[#2A2E36] px-4 flex items-center justify-between gap-4 overflow-x-auto">
      <div className="flex items-center gap-4 shrink-0">
        {/* Color Picker Trigger & Swatches */}
        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPickerOpen((o) => !o)}
            aria-label="Open Color Picker"
            className="min-h-[36px] px-2.5 flex items-center gap-2 rounded-md bg-[#252930] hover:bg-[#2F343E] border border-[#323741] transition-colors shrink-0"
          >
            <span
              className="w-4 h-4 rounded-full border-2 border-white/80 shrink-0 shadow-sm"
              style={{ backgroundColor: viewModel.activeColor }}
            />
            <span className="font-mono-tabular text-xs text-[#E5E7EB] uppercase">
              {viewModel.activeColor}
            </span>
          </button>

          <div className="hidden xl:flex items-center gap-1">
            {PRESET_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => viewModel.setActiveColor(hex)}
                aria-label={`Select color ${hex}`}
                className={`w-6 h-6 rounded border transition-transform hover:scale-110 shrink-0 ${
                  viewModel.activeColor.toLowerCase() === hex.toLowerCase()
                    ? 'border-[#3B82F6] ring-1 ring-[#3B82F6]'
                    : 'border-white/15'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          {pickerOpen && (
            <div className="absolute top-11 left-0 z-30 w-64 bg-[#1C1F24] border border-[#323741] rounded-xl p-3 shadow-xl">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold text-[#F1F3F5]">Color Picker</span>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  aria-label="Close color picker"
                  className="text-[#9CA3AF] hover:text-white p-1 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-5 gap-2 mb-3">
                {PRESET_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => {
                      viewModel.setActiveColor(hex);
                      setPickerOpen(false);
                    }}
                    className={`h-8 rounded-md border transition-transform hover:scale-105 ${
                      viewModel.activeColor.toLowerCase() === hex.toLowerCase()
                        ? 'border-[#3B82F6] ring-2 ring-[#3B82F6]/40'
                        : 'border-white/15'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-[#2A2E36]">
                <input
                  type="color"
                  value={viewModel.activeColor}
                  onChange={(e) => viewModel.setActiveColor(e.target.value)}
                  aria-label="Custom color selector"
                  className="w-9 h-8 rounded cursor-pointer bg-transparent border-0 p-0"
                />
                <input
                  type="text"
                  value={viewModel.activeColor}
                  onChange={(e) => viewModel.setActiveColor(e.target.value)}
                  aria-label="Hex color code"
                  className="flex-1 bg-[#141619] border border-[#323741] rounded px-2.5 py-1.5 text-xs font-mono-tabular text-[#F1F3F5] outline-none focus:border-[#3B82F6]"
                />
              </div>
            </div>
          )}
        </div>

        <div className="h-5 w-px bg-[#2A2E36]" />

        {/* Brush Size */}
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="text-xs font-medium text-[#9CA3AF] whitespace-nowrap">
            Size
          </span>
          <input
            type="range"
            min={1}
            max={64}
            value={viewModel.brushSize}
            onChange={(e) => viewModel.setBrushSize(Number(e.target.value))}
            aria-label="Brush size"
            className="w-24 sm:w-28 accent-[#3B82F6] cursor-pointer"
          />
          <span className="font-mono-tabular text-xs text-[#E5E7EB] w-10 text-right">
            {viewModel.brushSize}px
          </span>
        </div>

        {/* Shape Subtype Controls when SHAPES is active */}
        {viewModel.activeTool === 'SHAPES' && (
          <>
            <div className="h-5 w-px bg-[#2A2E36]" />
            <div className="flex items-center gap-1 p-0.5 bg-[#141619] border border-[#2A2E36] rounded-lg shrink-0">
              {(
                [
                  { id: 'RECTANGLE', label: 'Rect', icon: Square },
                  { id: 'CIRCLE', label: 'Circle', icon: Circle },
                  { id: 'LINE', label: 'Line', icon: Minus },
                ] as Array<{
                  id: ShapeKind;
                  label: string;
                  icon: React.ComponentType<{ className?: string }>;
                }>
              ).map((shape) => {
                const Icon = shape.icon;
                const active = viewModel.activeShape === shape.id;
                return (
                  <button
                    key={shape.id}
                    type="button"
                    onClick={() => viewModel.setActiveShape(shape.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#3B82F6] text-white'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{shape.label}</span>
                  </button>
                );
              })}
            </div>
            {viewModel.activeShape !== 'LINE' && (
              <label className="flex items-center gap-1.5 text-xs text-[#D1D5DB] cursor-pointer whitespace-nowrap shrink-0">
                <input
                  type="checkbox"
                  checked={viewModel.shapeFillEnabled}
                  onChange={(e) => viewModel.setShapeFillEnabled(e.target.checked)}
                  className="accent-[#3B82F6] rounded"
                />
                <span>Fill</span>
              </label>
            )}
          </>
        )}

        {/* Selection Actions when SELECT has an active target */}
        {viewModel.selection && (
          <>
            <div className="h-5 w-px bg-[#2A2E36]" />
            <button
              type="button"
              onClick={viewModel.simplifySelectedStroke}
              title="Reduce points on selected stroke"
              className="min-h-[32px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] bg-[#252930] hover:bg-[#2F343E] hover:text-white border border-[#323741] transition-colors whitespace-nowrap shrink-0"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Reduce Points</span>
            </button>
            <button
              type="button"
              onClick={viewModel.deleteSelection}
              className="min-h-[32px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#FCA5A5] bg-[#7F1D1D]/30 hover:bg-[#7F1D1D]/50 border border-[#991B1B]/50 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{viewModel.selection.pointId ? 'Delete Point' : 'Delete Stroke'}</span>
            </button>
          </>
        )}
      </div>

      {/* Mobile Undo/Redo + Contextual Hint */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden lg:inline text-xs text-[#9CA3AF] whitespace-nowrap">
          {TOOL_HINTS[viewModel.activeTool]}
        </span>
        <div className="flex md:hidden items-center gap-1">
          <button
            type="button"
            onClick={viewModel.undo}
            disabled={!viewModel.canUndo}
            aria-label="Undo"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:bg-[#2A2E36] disabled:opacity-35"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={viewModel.redo}
            disabled={!viewModel.canRedo}
            aria-label="Redo"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:bg-[#2A2E36] disabled:opacity-35"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
