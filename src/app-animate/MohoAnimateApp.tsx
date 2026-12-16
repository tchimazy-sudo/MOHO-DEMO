import React from 'react';
import { AnimateToolRail } from './AnimateToolRail';
import { AnimateTopBar } from './AnimateTopBar';
import { StageCanvas } from './StageCanvas';
import { TimelinePanel } from './TimelinePanel';
import { useAnimateViewModel } from './useAnimateViewModel';

export const MohoAnimateApp: React.FC = () => {
  const viewModel = useAnimateViewModel();

  return (
    <div className="h-full w-full flex flex-col bg-[#141619] text-[#F1F3F5] overflow-hidden">
      <AnimateTopBar viewModel={viewModel} />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <AnimateToolRail
          activeTool={viewModel.activeTool}
          onSelectTool={viewModel.setActiveTool}
        />

        <main className="flex-1 flex min-w-0 min-h-0 relative">
          <StageCanvas viewModel={viewModel} />
        </main>
      </div>

      <TimelinePanel viewModel={viewModel} />

      {viewModel.toastMessage && (
        <div
          role="status"
          className="fixed bottom-76 left-1/2 -translate-x-1/2 z-50 bg-[#1C1F24] border border-[#323741] text-[#F1F3F5] text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-3"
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
