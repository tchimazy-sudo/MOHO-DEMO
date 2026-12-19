import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BonesPanel } from './BonesPanel';
import { LayersPanelReadOnly } from './LayersPanelReadOnly';
import { RigOptionsBar } from './RigOptionsBar';
import { RigToolRail } from './RigToolRail';
import { StageCanvas } from './StageCanvas';
import { SwitchPanel } from './SwitchPanel';
import { TopBar } from './TopBar';
import { useRigViewModel } from './useRigViewModel';

export const MohoRigApp: React.FC = () => {
  const viewModel = useRigViewModel();
  const [panelOpen, setPanelOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'BONES' | 'SWITCH'>('BONES');

  // Auto-switch right tab when user picks the SWITCH tool
  useEffect(() => {
    if (viewModel.activeTool === 'SWITCH') {
      setActiveTab('SWITCH');
    }
  }, [viewModel.activeTool]);

  return (
    <div className="h-full w-full flex flex-col bg-[#141619] text-[#F1F3F5] overflow-hidden">
      <TopBar
        viewModel={viewModel}
        panelOpen={panelOpen}
        onTogglePanel={() => setPanelOpen((o) => !o)}
      />

      <RigOptionsBar viewModel={viewModel} />

      <div className="relative flex-1 flex min-h-0 overflow-hidden">
        <RigToolRail
          activeTool={viewModel.activeTool}
          onSelectTool={viewModel.setActiveTool}
        />

        <main className="flex-1 flex min-w-0 min-h-0 relative">
          <StageCanvas viewModel={viewModel} />
        </main>

        {/* Desktop docked Bones/Switch + Read-Only Layers sidebar */}
        <aside className="hidden lg:flex w-76 h-full bg-[#1C1F24] border-l border-[#2A2E36] flex-col shrink-0">
          <div className="h-10 px-2 border-b border-[#2A2E36] flex items-center gap-1 shrink-0 bg-[#181B20]">
            <button
              type="button"
              onClick={() => setActiveTab('BONES')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeTab === 'BONES'
                  ? 'bg-[#252B36] text-white'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              Bones ({viewModel.bones.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('SWITCH')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeTab === 'SWITCH'
                  ? 'bg-[#252B36] text-white'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              Switch ({viewModel.switchGroups.length})
            </button>
          </div>
          {activeTab === 'BONES' ? (
            <BonesPanel viewModel={viewModel} />
          ) : (
            <SwitchPanel viewModel={viewModel} />
          )}
          <LayersPanelReadOnly viewModel={viewModel} />
        </aside>

        {/* Tablet/Mobile slide-over sidebar */}
        {panelOpen && (
          <div className="lg:hidden absolute inset-0 z-40 flex justify-end bg-black/50">
            <aside className="w-76 h-full bg-[#1C1F24] border-l border-[#2A2E36] flex flex-col shrink-0">
              <div className="h-10 px-3 border-b border-[#2A2E36] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('BONES')}
                    className={`px-2.5 py-1 text-xs font-medium rounded ${
                      activeTab === 'BONES' ? 'bg-[#252B36] text-white' : 'text-[#9CA3AF]'
                    }`}
                  >
                    Bones
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('SWITCH')}
                    className={`px-2.5 py-1 text-xs font-medium rounded ${
                      activeTab === 'SWITCH' ? 'bg-[#252B36] text-white' : 'text-[#9CA3AF]'
                    }`}
                  >
                    Switch
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setPanelOpen(false)}
                  aria-label="Close panel"
                  className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-[#9CA3AF] hover:text-white hover:bg-[#2A2E36]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {activeTab === 'BONES' ? (
                <BonesPanel viewModel={viewModel} />
              ) : (
                <SwitchPanel viewModel={viewModel} />
              )}
              <LayersPanelReadOnly viewModel={viewModel} />
            </aside>
          </div>
        )}
      </div>

      {/* Non-blocking status toast */}
      {viewModel.toastMessage && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[#1C1E22] border border-[#22D3EE]/50 text-[#F1F3F5] text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-3"
        >
          <span>{viewModel.toastMessage}</span>
          <button
            type="button"
            onClick={viewModel.dismissToast}
            className="text-[#22D3EE] hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
};
