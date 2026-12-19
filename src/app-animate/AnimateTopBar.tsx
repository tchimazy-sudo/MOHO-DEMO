import React, { useRef, useState } from 'react';
import {
  Download,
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
import { ExportModal } from '../components/ExportModal';

interface AnimateTopBarProps {
  viewModel: AnimateViewModel;
}

export const AnimateTopBar: React.FC<AnimateTopBarProps> = ({ viewModel }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await viewModel.openMohoFile(file);
    e.target.value = '';
  };

  return (
    <header className="h-12 shrink-0 bg-[#15171A] border-b border-[#2D3138] px-2.5 sm:px-4 flex items-center justify-between gap-2 sm:gap-6">
      {/* Brand + ALWAYS-VISIBLE Undo/Redo for Mobile */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <span className="hidden sm:inline text-sm font-bold tracking-tight text-[#F1F3F5] whitespace-nowrap shrink-0">
          Moho Animate
        </span>
        <span className="hidden md:inline text-xs text-[#9CA3AF] truncate max-w-[140px]">
          {viewModel.openedFileName || viewModel.character.name}
        </span>

        <button
          type="button"
          onClick={viewModel.undo}
          disabled={!viewModel.canUndo}
          title="Undo (Ctrl+Z / 2-finger tap)"
          aria-label="Undo"
          className="min-h-[38px] min-w-[38px] px-2 flex items-center gap-1 rounded-md text-xs font-medium text-[#E5E7EB] bg-[#25282E] hover:bg-[#31363F] disabled:opacity-35 disabled:pointer-events-none transition-colors shrink-0"
        >
          <Undo2 className="w-4 h-4" />
          <span className="hidden sm:inline">Undo</span>
        </button>
        <button
          type="button"
          onClick={viewModel.redo}
          disabled={!viewModel.canRedo}
          title="Redo (Ctrl+Shift+Z / 3-finger tap)"
          aria-label="Redo"
          className="min-h-[38px] min-w-[38px] px-2 flex items-center gap-1 rounded-md text-xs font-medium text-[#E5E7EB] bg-[#25282E] hover:bg-[#31363F] disabled:opacity-35 disabled:pointer-events-none transition-colors shrink-0"
        >
          <Redo2 className="w-4 h-4" />
          <span className="hidden sm:inline">Redo</span>
        </button>
      </div>

      {/* Zoom (tablet/desktop) */}
      <div className="hidden lg:flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => viewModel.zoomByFactor(0.82)}
          aria-label="Zoom Out"
          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#25282E]"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="font-mono-tabular text-xs text-[#D1D5DB] w-11 text-center select-none">
          {Math.round(viewModel.zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => viewModel.zoomByFactor(1.22)}
          aria-label="Zoom In"
          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#25282E]"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => viewModel.resetView()}
          className="min-h-[34px] px-2 flex items-center gap-1 rounded-md text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-[#25282E]"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Fit</span>
        </button>
      </div>

      {/* Open / Export / Tutorial / Save */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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
          title="Open .moho file"
          className="min-h-[38px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] bg-[#25282E] hover:bg-[#31363F] hover:text-white border border-[#2D3138] transition-colors whitespace-nowrap shrink-0"
        >
          <FolderOpen className="w-4 h-4" />
          <span className="hidden md:inline">Open</span>
        </button>

        <button
          type="button"
          onClick={() => setExportOpen(true)}
          title="Export MP4 / PNG / PNG Sequence"
          className="min-h-[38px] px-3 flex items-center gap-1.5 rounded-md text-xs font-semibold text-[#0B1114] bg-[#22D3EE] hover:bg-[#06B6D4] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Export</span>
        </button>

        <button
          type="button"
          onClick={viewModel.saveMohoFile}
          title="Save .moho file"
          className="min-h-[38px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] bg-[#25282E] hover:bg-[#31363F] hover:text-white border border-[#2D3138] transition-colors whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          <span className="hidden sm:inline">Save</span>
        </button>

        <button
          type="button"
          onClick={() => setTutorialOpen(true)}
          title="Tutorial"
          aria-label="Open Tutorial"
          className="min-h-[38px] min-w-[38px] px-2 flex items-center justify-center rounded-md text-[#22D3EE] bg-[#25282E] hover:bg-[#31363F] border border-[#2D3138] transition-colors shrink-0"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>

      <TutorialModal isOpen={tutorialOpen} onClose={() => setTutorialOpen(false)} />
      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        character={viewModel.character}
        currentFrame={viewModel.currentFrame}
        fps={viewModel.fps}
        totalFrames={viewModel.totalFrames}
      />
    </header>
  );
};
