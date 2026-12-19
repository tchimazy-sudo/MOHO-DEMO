import React, { useState } from 'react';
import {
  Check,
  CornerDownRight,
  GitBranch,
  Pencil,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { BindPointsHelper, BoneHierarchy } from '../shared-core';
import { RigViewModel } from './useRigViewModel';

interface BonesPanelProps {
  viewModel: RigViewModel;
}

export const BonesPanel: React.FC<BonesPanelProps> = ({ viewModel }) => {
  const [editingBoneId, setEditingBoneId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draggedBoneId, setDraggedBoneId] = useState<string | null>(null);
  const [dropTargetBoneId, setDropTargetBoneId] = useState<string | null>(null);

  const treeNodes = BoneHierarchy.buildTree(viewModel.bones);
  const layerNameById = new Map(viewModel.character.layers.map((l) => [l.id, l.name]));
  const switchById = new Map(viewModel.switchGroups.map((sg) => [sg.id, sg]));

  const startRename = (boneId: string, currentName: string) => {
    setEditingBoneId(boneId);
    setDraftName(currentName);
  };

  const commitRename = () => {
    if (editingBoneId && draftName.trim()) {
      viewModel.renameBone(editingBoneId, draftName.trim());
    }
    setEditingBoneId(null);
  };

  return (
    <section aria-label="Bones Panel" className="flex-1 min-h-0 flex flex-col bg-[#15171A]">
      <div className="h-10 px-3 border-b border-[#2D3138] flex items-center justify-between gap-2 shrink-0">
        <h2 className="text-xs font-semibold tracking-wide text-[#F1F3F5]">
          Bones ({viewModel.bones.length})
        </h2>
        <button
          type="button"
          onClick={viewModel.addHumanoidPreset}
          title="Add Humanoid skeleton preset (Hips → Spine → Chest → Neck → Head, Arms, Legs)"
          className="px-2 py-1 rounded-md text-[10px] font-semibold bg-[#22D3EE]/15 hover:bg-[#22D3EE]/25 text-[#22D3EE] border border-[#22D3EE]/40 flex items-center gap-1 transition-colors whitespace-nowrap"
        >
          <UserPlus className="w-3 h-3" />
          <span>Humanoid Rig</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {treeNodes.length === 0 ? (
          <div className="px-3 py-6 text-center space-y-3">
            <p className="text-xs text-[#9CA3AF]">No bones created yet.</p>
            <button
              type="button"
              onClick={viewModel.addHumanoidPreset}
              className="w-full min-h-[40px] rounded-lg bg-[#22D3EE] text-[#0B1114] text-xs font-semibold hover:bg-[#06B6D4] transition-colors"
            >
              Add Connected Humanoid Rig
            </button>
            <p className="text-[11px] text-[#6B7280]">
              Or drag with the Bone tool on the stage.
            </p>
          </div>
        ) : (
          treeNodes.map(({ bone, depth }) => {
            const isSelected = bone.id === viewModel.selectedBoneId;
            const isEditing = editingBoneId === bone.id;
            const isDropTarget = dropTargetBoneId === bone.id && draggedBoneId !== bone.id;
            const boundCount = BindPointsHelper.getBoundPointIds(
              viewModel.pointBindings,
              bone.id
            ).length;
            const boundLayerCount = viewModel.character.layers.filter(
              (l) => l.boundBoneId === bone.id
            ).length;

            return (
              <div
                key={bone.id}
                draggable={!isEditing}
                onDragStart={() => setDraggedBoneId(bone.id)}
                onDragOver={(e) => {
                  if (draggedBoneId && draggedBoneId !== bone.id) {
                    e.preventDefault();
                    setDropTargetBoneId(bone.id);
                  }
                }}
                onDragLeave={() => {
                  if (dropTargetBoneId === bone.id) setDropTargetBoneId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedBoneId && draggedBoneId !== bone.id) {
                    viewModel.reparentBone(draggedBoneId, bone.id);
                  }
                  setDraggedBoneId(null);
                  setDropTargetBoneId(null);
                }}
                onDragEnd={() => {
                  setDraggedBoneId(null);
                  setDropTargetBoneId(null);
                }}
                onClick={() => viewModel.selectBone(bone.id)}
                style={{ paddingLeft: `${8 + Math.min(depth, 5) * 14}px` }}
                className={`rounded-lg border pr-2 py-1.5 transition-colors cursor-pointer ${
                  isDropTarget
                    ? 'bg-[#22D3EE]/20 border-[#22D3EE]'
                    : isSelected
                      ? 'bg-[#25282E] border-[#22D3EE]/70'
                      : 'bg-[#1C1E22] border-[#2D3138] hover:border-[#3A404B]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {depth > 0 ? (
                    <CornerDownRight className="w-3.5 h-3.5 text-[#22D3EE]/70 shrink-0" />
                  ) : (
                    <GitBranch className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
                  )}

                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                    style={{ backgroundColor: bone.color }}
                  />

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
                            if (e.key === 'Escape') setEditingBoneId(null);
                          }}
                          onBlur={commitRename}
                          className="w-full bg-[#111214] border border-[#22D3EE] rounded px-1.5 py-0.5 text-xs text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={commitRename}
                          aria-label="Save bone name"
                          className="p-0.5 text-[#22D3EE] hover:text-white"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          startRename(bone.id, bone.name);
                        }}
                        className="flex items-center justify-between gap-2 min-w-0"
                      >
                        <span className="text-xs font-medium text-[#F1F3F5] truncate">
                          {bone.name}
                        </span>
                        <span className="font-mono-tabular text-[10px] text-[#6B7280] shrink-0">
                          {boundCount}pt{boundLayerCount > 0 ? ` · ${boundLayerCount}L` : ''}
                        </span>
                      </div>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => startRename(bone.id, bone.name)}
                        title="Rename bone"
                        aria-label={`Rename ${bone.name}`}
                        className="p-1 rounded text-[#9CA3AF] hover:text-white hover:bg-[#31363F]"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => viewModel.deleteBone(bone.id)}
                        title="Delete bone"
                        aria-label={`Delete ${bone.name}`}
                        className="p-1 rounded text-[#9CA3AF] hover:text-[#FCA5A5] hover:bg-[#7F1D1D]/40"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Parent info + Set Parent / Clear Parent */}
                <div
                  className="mt-1.5 pl-5 flex items-center justify-between gap-1 text-[10px] text-[#9CA3AF]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="truncate">
                    Parent:{' '}
                    <strong className="text-[#E5E7EB]">
                      {bone.parentId
                        ? viewModel.bones.find((b) => b.id === bone.parentId)?.name ?? 'Bone'
                        : 'Root'}
                    </strong>
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {bone.parentId && (
                      <button
                        type="button"
                        onClick={() => viewModel.reparentBone(bone.id, null)}
                        className="px-1.5 py-0.5 rounded bg-[#25282E] hover:bg-[#31363F] text-[#FCA5A5] text-[10px]"
                      >
                        Clear
                      </button>
                    )}
                    <select
                      value={bone.parentId ?? ''}
                      onChange={(e) => viewModel.reparentBone(bone.id, e.target.value || null)}
                      aria-label={`Set parent for ${bone.name}`}
                      className="bg-[#111214] border border-[#2D3138] rounded px-1 py-0.5 text-[10px] text-[#22D3EE] outline-none max-w-[92px]"
                    >
                      <option value="">Set Parent</option>
                      {viewModel.bones
                        .filter((b) => b.id !== bone.id)
                        .map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                {(() => {
                  const linkedSgId = viewModel.boneSwitches[bone.id];
                  const linkedSg = linkedSgId ? switchById.get(linkedSgId) : null;
                  if (!linkedSg) return null;
                  const activeLayerId = linkedSg.layers[linkedSg.currentIndex];
                  const activeLayerName = activeLayerId
                    ? layerNameById.get(activeLayerId) ?? 'Layer'
                    : 'Empty';
                  return (
                    <div className="mt-1 pl-5 text-[10px] text-[#9CA3AF] flex items-center gap-1 truncate">
                      <span>Switch: {linkedSg.name}</span>
                      <span>·</span>
                      <span className="text-[#22D3EE] font-medium truncate">{activeLayerName}</span>
                    </div>
                  );
                })()}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
