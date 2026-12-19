import React from 'react';
import { Eye, EyeOff, Link2 } from 'lucide-react';
import { RigViewModel } from './useRigViewModel';

interface LayersPanelReadOnlyProps {
  viewModel: RigViewModel;
}

export const LayersPanelReadOnly: React.FC<LayersPanelReadOnlyProps> = ({
  viewModel,
}) => {
  return (
    <section
      aria-label="Layers and Bone Binding Panel"
      className="h-60 shrink-0 border-t border-[#2D3138] flex flex-col bg-[#15171A]"
    >
      <div className="h-9 px-3 border-b border-[#2D3138] flex items-center justify-between shrink-0">
        <h2 className="text-xs font-semibold tracking-wide text-[#F1F3F5]">
          Layers ({viewModel.character.layers.length})
        </h2>
        <span className="text-[10px] text-[#22D3EE]">Bind to Bone</span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {viewModel.character.layers.map((layer) => (
          <div
            key={layer.id}
            className="rounded-lg border border-[#2D3138] bg-[#1C1E22] px-2 py-1.5 space-y-1"
          >
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => viewModel.toggleLayerVisibility(layer.id)}
                title={layer.visible ? 'Hide layer' : 'Show layer'}
                aria-label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
                className={`min-h-[28px] min-w-[28px] flex items-center justify-center rounded transition-colors shrink-0 ${
                  layer.visible
                    ? 'text-[#D1D5DB] hover:text-white hover:bg-[#2D3138]'
                    : 'text-[#6B7280] hover:text-[#D1D5DB] hover:bg-[#2D3138]'
                }`}
              >
                {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
              <span
                className={`flex-1 min-w-0 text-xs font-medium truncate ${
                  layer.visible ? 'text-[#F1F3F5]' : 'text-[#6B7280] line-through'
                }`}
              >
                {layer.name}
              </span>
              <span className="font-mono-tabular text-[10px] text-[#6B7280] shrink-0">
                {layer.kind === 'reference' ? 'REF' : layer.strokes.length}
              </span>
            </div>

            {layer.kind !== 'reference' && (
              <div className="flex items-center gap-1.5 pl-8">
                <Link2 className="w-3 h-3 text-[#6B7280] shrink-0" />
                <select
                  value={layer.boundBoneId ?? ''}
                  onChange={(e) => viewModel.bindLayerToBone(layer.id, e.target.value || null)}
                  aria-label={`Bind ${layer.name} to bone`}
                  className="flex-1 min-w-0 bg-[#111214] border border-[#2D3138] rounded px-1.5 py-0.5 text-[10px] text-[#22D3EE] outline-none focus:border-[#22D3EE]"
                >
                  <option value="">Unbound Layer</option>
                  {viewModel.bones.map((b) => (
                    <option key={b.id} value={b.id}>
                      Bound: {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};
