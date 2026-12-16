import React, { useRef, useState } from 'react';
import {
  FolderOpen,
  HelpCircle,
  Maximize2,
  Redo2,
  Save,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AnimateViewModel } from './useAnimateViewModel';
import { TutorialModal } from '../components/TutorialModal';

interface AnimateTopBarProps {
  viewModel: AnimateViewModel;
}

export const AnimateTopBar: React.FC<AnimateTopBarProps> = ({ viewModel }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await viewModel.openMohoFile(file);
    }
    e.target.value = '';
  };

  return (
    <header className="h-12 shrink-0 bg-[#1C1F24] border-b border-[#2A2E36] px-4 flex items-center justify-between gap-8">
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-sm font-bold tracking-tight text-[#F1F3F5] whitespace-nowrap shrink-0">
          Moho Animate
        </span>
        <span className="text-[#4B5563] select-none" aria-hidden="true">
          /
        </span>
        <span className="text-sm text-[#D1D5DB] truncate max-w-[200px] sm:max-w-[260px]">
          {viewModel.openedFileName || viewModel.character.name}
        </span>
      </div>

      <div className="hidden md:flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={viewModel.undo}
          disabled={!viewModel.canUndo}
          title="Undo (Ctrl+Z)"
          className="min-h-[36px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] disabled:opacity-35 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0"
        >
          <Undo2 className="w-4 h-4" />
          <span>Undo</span>
        </button>
        <button
          type="button"
          onClick={viewModel.redo}
          disabled={!viewModel.canRedo}
          title="Redo (Ctrl+Shift+Z)"
          className="min-h-[36px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] disabled:opacity-35 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0"
        >
          <Redo2 className="w-4 h-4" />
          <span>Redo</span>
        </button>

        <div className="h-5 w-px bg-[#2A2E36] mx-2" />

        <button
          type="button"
          onClick={() => viewModel.zoomByFactor(0.82)}
          aria-label="Zoom Out"
          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] transition-colors shrink-0"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="font-mono-tabular text-xs text-[#D1D5DB] w-12 text-center select-none">
          {Math.round(viewModel.zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => viewModel.zoomByFactor(1.22)}
          aria-label="Zoom In"
          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] transition-colors shrink-0"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => viewModel.resetView()}
          className="min-h-[36px] px-2.5 flex items-center gap-1 rounded-md text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-[#2A2E36] transition-colors whitespace-nowrap shrink-0"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Fit</span>
        </button>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <input
          ref={fileInputRef}
          type="file"
          accept=".moho,.json"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[36px] px-3 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] bg-[#252930] hover:bg-[#2F343E] hover:text-white border border-[#323741] transition-colors whitespace-nowrap shrink-0"
        >
          <FolderOpen className="w-4 h-4" />
          <span>Open .moho</span>
        </button>
        <button
          type="button"
          onClick={() => setTutorialOpen(true)}
          title="Interactive Tutorial"
          className="min-h-[36px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#60A5FA] bg-[#252930] hover:bg-[#2F343E] border border-[#323741] transition-colors whitespace-nowrap shrink-0"
        >
          <HelpCircle className="w-4 h-4" />
          <span className="hidden sm:inline">Tutorial</span>
        </button>

        <button
          type="button"
          onClick={viewModel.saveMohoFile}
          className="min-h-[36px] px-3.5 flex items-center gap-1.5 rounded-md text-xs font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          <span>Save .moho</span>
        </button>
      </div>

      <TutorialModal isOpen={tutorialOpen} onClose={() => setTutorialOpen(false)} />
    </header>
  );
};
