import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Layers,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { RigViewModel } from './useRigViewModel';

interface SwitchPanelProps {
  viewModel: RigViewModel;
}

export const SwitchPanel: React.FC<SwitchPanelProps> = ({ viewModel }) => {
  const [groupNameDraft, setGroupNameDraft] = useState('Mouth');
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>([]);
  const [newLayerDraft, setNewLayerDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const layerById = new Map(viewModel.character.layers.map((l) => [l.id, l]));

  const toggleCandidateLayer = (layerId: string) => {
    setSelectedLayerIds((prev) =>
      prev.includes(layerId) ? prev.filter((id) => id !== layerId) : [...prev, layerId]
    );
  };

  const handleConvert = () => {
    const created = viewModel.convertLayersToSwitchGroup(
      groupNameDraft,
      selectedLayerIds
    );
    if (created) {
      setSelectedLayerIds([]);
    }
  };

  const activeGroup =
    viewModel.switchGroups.find((sg) => sg.id === viewModel.selectedSwitchGroupId) ??
    viewModel.switchGroups[0] ??
    null;

  return (
    <section aria-label="Switch Groups Panel" className="flex-1 min-h-0 flex flex-col">
      <div className="h-10 px-4 border-b border-[#2A2E36] flex items-center justify-between shrink-0">
        <h2 className="text-xs font-semibold tracking-wide text-[#F1F3F5]">
          Switch Groups ({viewModel.switchGroups.length})
        </h2>
        <button
          type="button"
          onClick={() => viewModel.createMouthVowelSwitchGroup('Mouth')}
          title="Create Mouth Switch Group with Rest, A, E, I, O, U layers"
          className="px-2 py-1 rounded text-[11px] font-medium text-white bg-[#3B82F6] hover:bg-[#2563EB] transition-colors whitespace-nowrap"
        >
          + Mouth (A–U)
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
        {/* Convert Layer Group -> Switch Group */}
        <div className="rounded-lg border border-[#2A2E36] bg-[#181B20] p-2.5 space-y-2">
          <div className="text-[11px] font-semibold text-[#D1D5DB]">
            Convert Layers to Switch Group
          </div>
          <input
            type="text"
            value={groupNameDraft}
            onChange={(e) => setGroupNameDraft(e.target.value)}
            placeholder="Switch name (e.g. Mouth, Eyes)"
            className="w-full bg-[#141619] border border-[#323741] rounded px-2 py-1 text-xs text-white outline-none focus:border-[#3B82F6]"
          />
          <div className="max-h-24 overflow-y-auto space-y-1">
            {viewModel.character.layers.map((layer) => (
              <label
                key={layer.id}
                className="flex items-center gap-2 text-xs text-[#D1D5DB] cursor-pointer py-0.5"
              >
                <input
                  type="checkbox"
                  checked={selectedLayerIds.includes(layer.id)}
                  onChange={() => toggleCandidateLayer(layer.id)}
                  className="accent-[#3B82F6]"
                />
                <span className="truncate">{layer.name}</span>
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={handleConvert}
            disabled={selectedLayerIds.length === 0}
            className="w-full min-h-[30px] px-2.5 rounded-md text-xs font-medium text-white bg-[#252930] hover:bg-[#3B82F6] disabled:opacity-40 disabled:pointer-events-none border border-[#323741] transition-colors flex items-center justify-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Convert Selected ({selectedLayerIds.length})</span>
          </button>
        </div>

        {/* Existing Switch Groups */}
        {viewModel.switchGroups.map((group) => {
          const isSelected = activeGroup?.id === group.id;
          return (
            <div
              key={group.id}
              onClick={() => viewModel.selectSwitchGroup(group.id)}
              className={`rounded-lg border p-2.5 space-y-2 transition-colors ${
                isSelected
                  ? 'bg-[#212630] border-[#3B82F6]/60'
                  : 'bg-[#181B20] border-[#2A2E36]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                {editingId === group.id ? (
                  <div className="flex items-center gap-1 flex-1">
                    <input
                      type="text"
                      value={editingName}
                      autoFocus
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          viewModel.renameSwitchGroup(group.id, editingName);
                          setEditingId(null);
                        }
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="flex-1 bg-[#141619] border border-[#3B82F6] rounded px-1.5 py-0.5 text-xs text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        viewModel.renameSwitchGroup(group.id, editingName);
                        setEditingId(null);
                      }}
                      className="p-1 text-[#60A5FA]"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-[#F1F3F5] truncate">
                    {group.name}
                  </span>
                )}

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingId(group.id);
                      setEditingName(group.name);
                    }}
                    title="Rename Switch Group"
                    className="p-1 rounded text-[#9CA3AF] hover:text-white hover:bg-[#323741]"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      viewModel.deleteSwitchGroup(group.id);
                    }}
                    title="Delete Switch Group"
                    className="p-1 rounded text-[#9CA3AF] hover:text-[#FCA5A5] hover:bg-[#7F1D1D]/40"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Switch Layers inside group */}
              <div className="space-y-1">
                {group.layers.map((layerId, idx) => {
                  const layer = layerById.get(layerId);
                  const isActiveLayer = idx === group.currentIndex;
                  return (
                    <div
                      key={layerId}
                      onClick={(e) => {
                        e.stopPropagation();
                        viewModel.setSwitchCurrentIndex(group.id, idx);
                      }}
                      className={`rounded px-2 py-1 flex items-center justify-between gap-1.5 cursor-pointer border text-xs ${
                        isActiveLayer
                          ? 'bg-[#3B82F6]/20 border-[#3B82F6] text-white'
                          : 'bg-[#141619] border-[#2A2E36] text-[#D1D5DB] hover:border-[#3A404B]'
                      }`}
                    >
                      {editingId === layerId ? (
                        <input
                          type="text"
                          value={editingName}
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              viewModel.renameSwitchLayer(layerId, editingName);
                              setEditingId(null);
                            }
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          onBlur={() => {
                            viewModel.renameSwitchLayer(layerId, editingName);
                            setEditingId(null);
                          }}
                          className="flex-1 bg-[#1C1F24] border border-[#3B82F6] rounded px-1 py-0.5 text-xs text-white outline-none"
                        />
                      ) : (
                        <span className="truncate flex-1">
                          <span className="font-mono-tabular text-[10px] text-[#9CA3AF] mr-1.5">
                            {idx}
                          </span>
                          {layer?.name ?? 'Missing Layer'}
                        </span>
                      )}

                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(layerId);
                            setEditingName(layer?.name ?? '');
                          }}
                          title="Rename switch layer"
                          className="p-0.5 text-[#9CA3AF] hover:text-white"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            viewModel.reorderSwitchLayer(group.id, layerId, 'up')
                          }
                          title="Move up"
                          className="p-0.5 text-[#9CA3AF] hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === group.layers.length - 1}
                          onClick={() =>
                            viewModel.reorderSwitchLayer(group.id, layerId, 'down')
                          }
                          title="Move down"
                          className="p-0.5 text-[#9CA3AF] hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => viewModel.deleteSwitchLayer(group.id, layerId)}
                          title="Remove from switch group"
                          className="p-0.5 text-[#9CA3AF] hover:text-[#FCA5A5]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Switch Layer */}
              <div
                className="flex items-center gap-1 pt-1"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="text"
                  value={isSelected ? newLayerDraft : ''}
                  onFocus={() => viewModel.selectSwitchGroup(group.id)}
                  onChange={(e) => setNewLayerDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newLayerDraft.trim()) {
                      viewModel.addSwitchLayer(group.id, newLayerDraft);
                      setNewLayerDraft('');
                    }
                  }}
                  placeholder="Add layer (e.g. Mouth A)"
                  className="flex-1 bg-[#141619] border border-[#323741] rounded px-2 py-1 text-xs text-white outline-none focus:border-[#3B82F6]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newLayerDraft.trim()) {
                      viewModel.addSwitchLayer(group.id, newLayerDraft);
                      setNewLayerDraft('');
                    }
                  }}
                  title="Add Switch Layer"
                  className="p-1.5 rounded bg-[#252930] hover:bg-[#3B82F6] text-white border border-[#323741]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
