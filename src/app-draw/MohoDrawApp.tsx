import React, { useState } from 'react';
import { ColorBrushBar } from './ColorBrushBar';
import { LayersPanel } from './LayersPanel';
import { StageCanvas } from './StageCanvas';
import { ToolRail } from './ToolRail';
import { TopBar } from './TopBar';
import { useDrawViewModel } from './useDrawViewModel';

export const MohoDrawApp: React.FC = () => {
  const viewModel = useDrawViewModel();
  const [layersOpen, setLayersOpen] = useState(false);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#141619] text-[#F1F3F5] overflow-hidden">
      <TopBar
        viewModel={viewModel}
        layersOpen={layersOpen}
        onToggleLayers={() => setLayersOpen((o) => !o)}
      />

      <ColorBrushBar viewModel={viewModel} />

      <div className="relative flex-1 flex min-h-0 overflow-hidden">
        <ToolRail
          activeTool={viewModel.activeTool}
          onSelectTool={viewModel.setActiveTool}
        />

        <main className="flex-1 flex min-w-0 min-h-0 relative">
          <StageCanvas viewModel={viewModel} />
        </main>

        {/* Desktop docked Layers Panel */}
        <div className="hidden lg:flex h-full">
          <LayersPanel viewModel={viewModel} />
        </div>

        {/* Tablet/Mobile slide-over Layers Panel */}
        {layersOpen && (
          <div className="lg:hidden absolute inset-0 z-40 flex justify-end bg-black/50">
            <LayersPanel
              viewModel={viewModel}
              onCloseMobile={() => setLayersOpen(false)}
            />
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
