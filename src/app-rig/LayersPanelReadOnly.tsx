import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { RigViewModel } from './useRigViewModel';

interface LayersPanelReadOnlyProps {
  viewModel: RigViewModel;
}

export const LayersPanelReadOnly: React.FC<LayersPanelReadOnlyProps> = ({
  viewModel,
}) => {
  return (
    <section
      aria-label="Read-only Layers Panel"
      className="h-56 shrink-0 border-t border-[#2A2E36] flex flex-col"
    >
      <div className="h-10 px-4 border-b border-[#2A2E36] flex items-center justify-between shrink-0">
        <h2 className="text-xs font-semibold tracking-wide text-[#F1F3F5]">
          Layers ({viewModel.character.layers.length})
        </h2>
        <span className="text-[11px] text-[#6B7280]">Read-only</span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {viewModel.character.layers.map((layer) => (
          <div
            key={layer.id}
            className="rounded-lg border border-[#2A2E36] bg-[#181B20] px-2.5 py-1.5 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => viewModel.toggleLayerVisibility(layer.id)}
              title={layer.visible ? 'Hide layer' : 'Show layer'}
              aria-label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
              className={`min-h-[30px] min-w-[30px] flex items-center justify-center rounded transition-colors shrink-0 ${
                layer.visible
                  ? 'text-[#D1D5DB] hover:text-white hover:bg-[#323741]'
                  : 'text-[#6B7280] hover:text-[#D1D5DB] hover:bg-[#323741]'
              }`}
            >
              {layer.visible ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
            </button>
            <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
              <span
                className={`text-xs font-medium truncate ${
                  layer.visible ? 'text-[#F1F3F5]' : 'text-[#6B7280] line-through'
                }`}
              >
                {layer.name}
              </span>
              <span className="font-mono-tabular text-[11px] text-[#6B7280] shrink-0">
                {layer.strokes.length}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
