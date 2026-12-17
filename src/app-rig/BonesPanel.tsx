import React, { useState } from 'react';
import {
  Check,
  CornerDownRight,
  GitBranch,
  Pencil,
  Trash2,
  Unlink,
} from 'lucide-react';
import { BindPointsHelper, BoneHierarchy } from '../shared-core';
import { RigViewModel } from './useRigViewModel';

interface BonesPanelProps {
  viewModel: RigViewModel;
}

export const BonesPanel: React.FC<BonesPanelProps> = ({ viewModel }) => {
  const [editingBoneId, setEditingBoneId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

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
    <section aria-label="Bones Panel" className="flex-1 min-h-0 flex flex-col">
      <div className="h-10 px-4 border-b border-[#2A2E36] flex items-center justify-between shrink-0">
        <h2 className="text-xs font-semibold tracking-wide text-[#F1F3F5]">
          Bones ({viewModel.bones.length})
        </h2>
        <span className="text-[11px] text-[#6B7280]">Parent / Child Tree</span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {treeNodes.length === 0 ? (
          <div className="px-3 py-6 text-center">
            <p className="text-xs text-[#9CA3AF]">No bones created yet.</p>
            <p className="text-[11px] text-[#6B7280] mt-1">
              Use the Bone tool to drag bones onto the character.
            </p>
          </div>
        ) : (
          treeNodes.map(({ bone, depth }) => {
            const isSelected = bone.id === viewModel.selectedBoneId;
            const isEditing = editingBoneId === bone.id;
            const boundCount = BindPointsHelper.getBoundPointIds(
              viewModel.pointBindings,
              bone.id
            ).length;

            return (
              <div
                key={bone.id}
                onClick={() => viewModel.selectBone(bone.id)}
                style={{ paddingLeft: `${8 + Math.min(depth, 5) * 14}px` }}
                className={`rounded-lg border pr-2 py-1.5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#252B36] border-[#3B82F6]/60'
                    : 'bg-[#181B20] border-[#2A2E36] hover:border-[#3A404B]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {depth > 0 ? (
                    <CornerDownRight className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                  ) : (
                    <GitBranch className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                  )}

                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/20"
                    style={{ backgroundColor: bone.color }}
                  />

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
                            if (e.key === 'Escape') setEditingBoneId(null);
                          }}
                          onBlur={commitRename}
                          className="w-full bg-[#141619] border border-[#3B82F6] rounded px-1.5 py-0.5 text-xs text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={commitRename}
                          aria-label="Save bone name"
                          className="p-0.5 text-[#60A5FA] hover:text-white"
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
                          {boundCount}pt
                        </span>
                      </div>
                    )}
                  </div>

                  {!isEditing && (
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => startRename(bone.id, bone.name)}
                        title="Rename bone"
                        aria-label={`Rename ${bone.name}`}
                        className="p-1 rounded text-[#9CA3AF] hover:text-white hover:bg-[#323741] transition-colors"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => viewModel.deleteBone(bone.id)}
                        title="Delete bone"
                        aria-label={`Delete ${bone.name}`}
                        className="p-1 rounded text-[#9CA3AF] hover:text-[#FCA5A5] hover:bg-[#7F1D1D]/40 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Parent info and Set/Clear parent actions */}
                <div
                  className="mt-1.5 pl-5 flex items-center justify-between text-[11px] text-[#9CA3AF]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span>
                    Parent:{' '}
                    <strong className="text-[#E5E7EB]">
                      {bone.parentId
                        ? viewModel.bones.find((b) => b.id === bone.parentId)?.name ?? 'Bone'
                        : 'Root'}
                    </strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {bone.parentId && (
                      <button
                        type="button"
                        onClick={() => viewModel.reparentBone(bone.id, null)}
                        className="px-1.5 py-0.5 rounded bg-[#252930] hover:bg-[#2F343E] text-[#9CA3AF] hover:text-white text-[10px] transition-colors"
                      >
                        Clear Parent
                      </button>
                    )}
                    <select
                      value={bone.parentId ?? ''}
                      onChange={(e) => viewModel.reparentBone(bone.id, e.target.value || null)}
                      title="Set parent bone"
                      aria-label={`Set parent for ${bone.name}`}
                      className="bg-[#141619] border border-[#323741] rounded px-1.5 py-0.5 text-[10px] text-[#60A5FA] outline-none focus:border-[#3B82F6]"
                    >
                      <option value="">Set Parent...</option>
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

                {/* Show linked Switch Group with active layer highlighted */}
                {(() => {
                  const linkedSgId = viewModel.boneSwitches[bone.id];
                  const linkedSg = linkedSgId ? switchById.get(linkedSgId) : null;
                  if (!linkedSg) return null;
                  const activeLayerId = linkedSg.layers[linkedSg.currentIndex];
                  const activeLayerName = activeLayerId
                    ? layerNameById.get(activeLayerId) ?? 'Layer'
                    : 'Empty';
                  return (
                    <div className="mt-1 pl-5 text-[11px] text-[#9CA3AF] flex items-center gap-1 truncate">
                      <span>Switch: {linkedSg.name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#60A5FA] font-medium truncate">
                        {activeLayerName}
                      </span>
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
