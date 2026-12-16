import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { DrawViewModel } from './useDrawViewModel';

interface LayersPanelProps {
  viewModel: DrawViewModel;
  onCloseMobile?: () => void;
}

export const LayersPanel: React.FC<LayersPanelProps> = ({
  viewModel,
  onCloseMobile,
}) => {
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState<string>('');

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

  return (
    <aside
      aria-label="Layers Panel"
      className="w-72 h-full bg-[#1C1F24] border-l border-[#2A2E36] flex flex-col shrink-0"
    >
      <div className="h-11 px-4 border-b border-[#2A2E36] flex items-center justify-between shrink-0">
        <h2 className="text-xs font-semibold tracking-wide text-[#F1F3F5]">
          Layers ({viewModel.character.layers.length})
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={viewModel.addLayer}
            title="Add Layer"
            className="min-h-[32px] px-2.5 flex items-center gap-1 rounded-md text-xs font-medium text-white bg-[#3B82F6] hover:bg-[#2563EB] transition-colors whitespace-nowrap"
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

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {viewModel.character.layers.map((layer, index) => {
          const isActive = layer.id === viewModel.activeLayerId;
          const isEditing = editingLayerId === layer.id;

          return (
            <div
              key={layer.id}
              onClick={() => viewModel.setActiveLayerId(layer.id)}
              className={`group rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#252B36] border-[#3B82F6]/60'
                  : 'bg-[#181B20] border-[#2A2E36] hover:border-[#3A404B]'
              }`}
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    viewModel.toggleLayerVisibility(layer.id);
                  }}
                  title={layer.visible ? 'Hide layer' : 'Show layer'}
                  aria-label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
                  className={`min-h-[32px] min-w-[32px] flex items-center justify-center rounded transition-colors shrink-0 ${
                    layer.visible
                      ? 'text-[#D1D5DB] hover:text-white hover:bg-[#323741]'
                      : 'text-[#6B7280] hover:text-[#D1D5DB] hover:bg-[#323741]'
                  }`}
                >
                  {layer.visible ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  {isEditing ? (
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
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
                        className="w-full bg-[#141619] border border-[#3B82F6] rounded px-2 py-0.5 text-xs text-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={commitRename}
                        aria-label="Save layer name"
                        className="p-1 text-[#60A5FA] hover:text-white"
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
                      <span className="font-mono-tabular text-[11px] text-[#6B7280]">
                        {layer.strokes.length}{' '}
                        {layer.strokes.length === 1 ? 'stroke' : 'strokes'}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Layer row actions: Rename, Move Up, Move Down, Delete */}
              <div
                className="mt-1.5 pt-1.5 border-t border-[#2A2E36]/70 flex items-center justify-end gap-1"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => startRename(layer.id, layer.name)}
                  title="Rename layer"
                  aria-label={`Rename ${layer.name}`}
                  className="p-1.5 rounded text-[#9CA3AF] hover:text-white hover:bg-[#323741] transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => viewModel.reorderLayer(layer.id, 'up')}
                  disabled={index === 0}
                  title="Move layer up"
                  aria-label={`Move ${layer.name} up`}
                  className="p-1.5 rounded text-[#9CA3AF] hover:text-white hover:bg-[#323741] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => viewModel.reorderLayer(layer.id, 'down')}
                  disabled={index === viewModel.character.layers.length - 1}
                  title="Move layer down"
                  aria-label={`Move ${layer.name} down`}
                  className="p-1.5 rounded text-[#9CA3AF] hover:text-white hover:bg-[#323741] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => viewModel.deleteLayer(layer.id)}
                  disabled={viewModel.character.layers.length <= 1}
                  title="Delete layer"
                  aria-label={`Delete ${layer.name}`}
                  className="p-1.5 rounded text-[#9CA3AF] hover:text-[#FCA5A5] hover:bg-[#7F1D1D]/40 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
