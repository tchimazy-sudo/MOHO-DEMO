import React, { useState } from 'react';
import { X } from 'lucide-react';
import { BonesPanel } from './BonesPanel';
import { LayersPanelReadOnly } from './LayersPanelReadOnly';
import { RigOptionsBar } from './RigOptionsBar';
import { RigToolRail } from './RigToolRail';
import { StageCanvas } from './StageCanvas';
import { TopBar } from './TopBar';
import { useRigViewModel } from './useRigViewModel';

export const MohoRigApp: React.FC = () => {
  const viewModel = useRigViewModel();
  const [panelOpen, setPanelOpen] = useState(false);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#141619] text-[#F1F3F5] overflow-hidden">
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

        {/* Desktop docked Bones + Read-Only Layers sidebar */}
        <aside className="hidden lg:flex w-72 h-full bg-[#1C1F24] border-l border-[#2A2E36] flex-col shrink-0">
          <BonesPanel viewModel={viewModel} />
          <LayersPanelReadOnly viewModel={viewModel} />
        </aside>

        {/* Tablet/Mobile slide-over sidebar */}
        {panelOpen && (
          <div className="lg:hidden absolute inset-0 z-40 flex justify-end bg-black/50">
            <aside className="w-72 h-full bg-[#1C1F24] border-l border-[#2A2E36] flex flex-col shrink-0">
              <div className="h-10 px-4 border-b border-[#2A2E36] flex items-center justify-between shrink-0">
                <span className="text-xs font-semibold text-[#F1F3F5]">Rigging Panels</span>
                <button
                  type="button"
                  onClick={() => setPanelOpen(false)}
                  aria-label="Close panel"
                  className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-[#9CA3AF] hover:text-white hover:bg-[#2A2E36]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <BonesPanel viewModel={viewModel} />
              <LayersPanelReadOnly viewModel={viewModel} />
            </aside>
          </div>
        )}
      </div>

      {/* Non-blocking status toast */}
      {viewModel.toastMessage && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[#1C1F24] border border-[#323741] text-[#F1F3F5] text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-3"
        >
          <span>{viewModel.toastMessage}</span>
          <button
            type="button"
            onClick={viewModel.dismissToast}
            className="text-[#9CA3AF] hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
};
