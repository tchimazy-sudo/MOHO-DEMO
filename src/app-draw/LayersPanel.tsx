import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  ImagePlus,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { Layer } from '../shared-core';
import { LayerPropertiesModal } from '../components/LayerPropertiesModal';
import { DrawViewModel } from './useDrawViewModel';

interface LayersPanelProps {
  viewModel: DrawViewModel;
  onCloseMobile?: () => void;
}

const SWATCH_COLORS = [
  '#10B981', '#059669', '#064E3B', '#D9F99D', '#FEF08A', '#FDBA74', '#FB7185', '#EC4899',
  '#22D3EE', '#38BDF8', '#3B82F6', '#6366F1', '#8B5CF6', '#4C3575', '#9C4D87', '#991B1B',
  '#FFFFFF', '#E5E7EB', '#9CA3AF', '#4B5563', '#1F2937', '#18181B', '#09090B', '#F59E0B',
];

export const LayersPanel: React.FC<LayersPanelProps> = ({
  viewModel,
  onCloseMobile,
}) => {
  const refInputRef = useRef<HTMLInputElement | null>(null);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState<string>('');
  const [propsLayer, setPropsLayer] = useState<Layer | null>(null);

  const startRename = (layerId: string, currentName: string) => {
    setEditingLayerId(layerId);
    setDraftName(currentName);
  };

  const commitRename = () => {
    if (editingLayerId && draftName.trim()) {
      viewModel.renameLayer(editingLayerId, draftName.trim());
    }
    setEditingLayerId(null);
  };

  const handleRefFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await viewModel.importReferencePicture(file, 'top');
    }
    e.target.value = '';
  };

  return (
    <aside
      aria-label="Style and Layers Panel"
      className="w-76 sm:w-80 h-full bg-[#1C1E22] border-l border-[#2D3138] flex flex-col shrink-0"
    >
      {/* Top Style & Swatches Dock (inspired by Moho Pro Screenshot 2) */}
      <section className="p-3 border-b border-[#2D3138] bg-[#17191C] shrink-0 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[#F1F3F5]">Style & Swatches</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={viewModel.copyStyle}
              title="Copy Style"
              className="min-h-[28px] px-2 rounded bg-[#25282E] hover:bg-[#31363F] text-[11px] text-[#D1D5DB] flex items-center gap-1"
            >
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </button>
            <button
              type="button"
              onClick={viewModel.pasteStyle}
              title="Paste Style"
              className="min-h-[28px] px-2 rounded bg-[#25282E] hover:bg-[#31363F] text-[11px] text-[#D1D5DB]"
            >
              Paste
            </button>
            <button
              type="button"
              onClick={viewModel.resetStyle}
              title="Reset Style"
              className="min-h-[28px] px-2 rounded bg-[#25282E] hover:bg-[#31363F] text-[11px] text-[#D1D5DB]"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Active Color + Custom Picker */}
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={viewModel.activeColor}
            onChange={(e) => viewModel.setActiveColor(e.target.value)}
            aria-label="Active color"
            className="w-9 h-8 rounded cursor-pointer bg-transparent border border-[#32363E] p-0.5 shrink-0"
          />
          <span className="font-mono-tabular text-xs text-[#E5E7EB] uppercase flex-1">
            {viewModel.activeColor}
          </span>
          <label className="flex items-center gap-1.5 text-[11px] text-[#D1D5DB] cursor-pointer">
            <input
              type="checkbox"
              checked={viewModel.shapeFillEnabled}
              onChange={(e) => viewModel.setShapeFillEnabled(e.target.checked)}
              className="accent-[#22D3EE]"
            />
            <span>Fill</span>
          </label>
        </div>

        {/* Compact 8x3 Moho Color Swatches Grid */}
        <div className="grid grid-cols-8 gap-1">
          {SWATCH_COLORS.map((hex) => {
            const active = viewModel.activeColor.toLowerCase() === hex.toLowerCase();
            return (
              <button
                key={hex}
                type="button"
                onClick={() => viewModel.setActiveColor(hex)}
                aria-label={`Color ${hex}`}
                style={{ backgroundColor: hex }}
                className={`h-5 rounded-sm border transition-transform hover:scale-110 ${
                  active ? 'border-white ring-1 ring-[#22D3EE]' : 'border-black/40'
                }`}
              />
            );
          })}
        </div>
      </section>

      {/* Layers Header */}
      <div className="h-11 px-3 border-b border-[#2D3138] flex items-center justify-between gap-1 shrink-0 bg-[#181A1E]">
        <h2 className="text-xs font-semibold tracking-wide text-[#F1F3F5]">
          Layers ({viewModel.character.layers.length})
        </h2>
        <div className="flex items-center gap-1">
          <input
            ref={refInputRef}
            type="file"
            accept="image/*"
            onChange={handleRefFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => refInputRef.current?.click()}
            title="Import Reference Picture (excluded from export)"
            className="min-h-[32px] px-2 flex items-center gap-1 rounded-md text-[11px] font-medium text-[#22D3EE] bg-[#25282E] hover:bg-[#31363F] border border-[#32363E] transition-colors whitespace-nowrap"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>Ref Pic</span>
          </button>
          <button
            type="button"
            onClick={viewModel.addLayer}
            title="Add Vector Layer"
            className="min-h-[32px] px-2.5 flex items-center gap-1 rounded-md text-xs font-semibold text-[#0B1114] bg-[#22D3EE] hover:bg-[#06B6D4] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close Layers Panel"
              className="lg:hidden min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-[#9CA3AF] hover:text-white hover:bg-[#2A2E36]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Layers Hierarchy List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {viewModel.character.layers.map((layer, index) => {
          const isActive = layer.id === viewModel.activeLayerId;
          const isEditing = editingLayerId === layer.id;
          const isRef = layer.kind === 'reference';
          const linkedBone = layer.boundBoneId
            ? (viewModel.character.bones ?? []).find((b) => b.id === layer.boundBoneId)
            : null;

          return (
            <div
              key={layer.id}
              onClick={() => viewModel.setActiveLayerId(layer.id)}
              className={`rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#222933] border-[#22D3EE]/70'
                  : 'bg-[#17191C] border-[#2D3138] hover:border-[#3D434D]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    viewModel.toggleLayerVisibility(layer.id);
                  }}
                  title={layer.visible ? 'Hide layer' : 'Show layer'}
                  className={`min-h-[30px] min-w-[30px] flex items-center justify-center rounded shrink-0 ${
                    layer.visible
                      ? 'text-[#E5E7EB] hover:bg-[#31363F]'
                      : 'text-[#6B7280] hover:bg-[#31363F]'
                  }`}
                >
                  {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>

                <div className="flex-1 min-w-0">
                  {isEditing ? (
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={draftName}
                        autoFocus
                        onChange={(e) => setDraftName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename();
                          if (e.key === 'Escape') setEditingLayerId(null);
                        }}
                        onBlur={commitRename}
                        className="w-full bg-[#111214] border border-[#22D3EE] rounded px-2 py-0.5 text-xs text-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={commitRename}
                        aria-label="Save name"
                        className="p-1 text-[#22D3EE]"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        startRename(layer.id, layer.name);
                      }}
                      className="flex flex-col min-w-0"
                    >
                      <span
                        className={`text-xs font-medium truncate ${
                          layer.visible ? 'text-[#F1F3F5]' : 'text-[#6B7280] line-through'
                        }`}
                      >
                        {layer.name}
                      </span>
                      <span className="text-[10px] text-[#9CA3AF] truncate">
                        {isRef
                          ? `Reference · ${Math.round(layer.opacity * 100)}%`
                          : `${layer.strokes.length} ${layer.strokes.length === 1 ? 'shape' : 'shapes'}${
                              linkedBone ? ` · ${linkedBone.name}` : ''
                            }${layer.vectorSettings?.noisyOutlines ? ' · Noisy' : ''}`}
                      </span>
                    </div>
                  )}
                </div>

                {/* Lock toggle */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    viewModel.toggleLayerLock(layer.id);
                  }}
                  title={layer.locked ? 'Unlock Layer' : 'Lock Layer'}
                  className={`p-1.5 rounded ${
                    layer.locked ? 'text-[#F59E0B] bg-[#F59E0B]/10' : 'text-[#6B7280] hover:text-white'
                  }`}
                >
                  {layer.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                </button>
              </div>

              {/* Reference Picture Controls: Opacity 10%-100%, Flip H/V, Front/Back */}
              {isRef && (
                <div
                  className="mt-2 pt-2 border-t border-[#2D3138] space-y-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-[#9CA3AF]">Opacity</span>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={layer.opacity}
                      onChange={(e) =>
                        viewModel.updateLayerProps(
                          layer.id,
                          { opacity: Number(e.target.value) },
                          false
                        )
                      }
                      className="flex-1 accent-[#22D3EE] h-1 cursor-pointer"
                    />
                    <span className="font-mono-tabular text-[10px] text-[#22D3EE] w-8 text-right">
                      {Math.round(layer.opacity * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => viewModel.flipReferenceLayer(layer.id, 'x')}
                      className="flex-1 py-1 rounded bg-[#25282E] hover:bg-[#31363F] text-[10px] text-[#D1D5DB] flex items-center justify-center gap-1"
                    >
                      <FlipHorizontal2 className="w-3 h-3" />
                      <span>Flip H</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => viewModel.flipReferenceLayer(layer.id, 'y')}
                      className="flex-1 py-1 rounded bg-[#25282E] hover:bg-[#31363F] text-[10px] text-[#D1D5DB] flex items-center justify-center gap-1"
                    >
                      <FlipVertical2 className="w-3 h-3" />
                      <span>Flip V</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => viewModel.moveLayerToExtreme(layer.id, 'front')}
                      className="py-1 px-2 rounded bg-[#25282E] hover:bg-[#31363F] text-[10px] text-[#D1D5DB]"
                    >
                      Front
                    </button>
                    <button
                      type="button"
                      onClick={() => viewModel.moveLayerToExtreme(layer.id, 'back')}
                      className="py-1 px-2 rounded bg-[#25282E] hover:bg-[#31363F] text-[10px] text-[#D1D5DB]"
                    >
                      Back
                    </button>
                  </div>
                </div>
              )}

              {/* Layer row actions: Layer Properties (Vectors!), Rename, Up, Down, Delete */}
              <div
                className="mt-1.5 pt-1.5 border-t border-[#2D3138]/70 flex items-center justify-between gap-1"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setPropsLayer(layer)}
                  title="Layer Properties (Noisy Outlines, Cycling, Bone Bind)"
                  className="px-2 py-1 rounded text-[11px] font-medium text-[#22D3EE] hover:bg-[#22D3EE]/15 flex items-center gap-1"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Props</span>
                </button>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => startRename(layer.id, layer.name)}
                    title="Rename layer"
                    className="p-1.5 rounded text-[#9CA3AF] hover:text-white hover:bg-[#31363F]"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => viewModel.reorderLayer(layer.id, 'up')}
                    disabled={index === 0}
                    title="Move layer up"
                    className="p-1.5 rounded text-[#9CA3AF] hover:text-white hover:bg-[#31363F] disabled:opacity-30"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => viewModel.reorderLayer(layer.id, 'down')}
                    disabled={index === viewModel.character.layers.length - 1}
                    title="Move layer down"
                    className="p-1.5 rounded text-[#9CA3AF] hover:text-white hover:bg-[#31363F] disabled:opacity-30"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => viewModel.deleteLayer(layer.id)}
                    disabled={viewModel.character.layers.length <= 1}
                    title="Delete layer"
                    className="p-1.5 rounded text-[#9CA3AF] hover:text-[#FCA5A5] hover:bg-[#7F1D1D]/40 disabled:opacity-30"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Classic Moho Layer Properties Modal (General | Cycling | Vectors) */}
      <LayerPropertiesModal
        layer={propsLayer}
        bones={(viewModel.character.bones ?? []).map((b) => ({ id: b.id, name: b.name }))}
        onClose={() => setPropsLayer(null)}
        onSave={(layerId, patch) => {
          viewModel.updateLayerProps(layerId, patch, true, 'Layer Properties');
          setPropsLayer(null);
        }}
      />
    </aside>
  );
};
