import React, { useRef, useState } from 'react';
import {
  FilePlus2,
  FolderOpen,
  HelpCircle,
  Layers,
  Maximize2,
  Redo2,
  Save,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DrawViewModel } from './useDrawViewModel';
import { TutorialModal } from '../components/TutorialModal';

interface TopBarProps {
  viewModel: DrawViewModel;
  layersOpen: boolean;
  onToggleLayers: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  viewModel,
  layersOpen,
  onToggleLayers,
}) => {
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
    <header className="h-12 shrink-0 bg-[#15171A] border-b border-[#2D3138] px-2.5 sm:px-4 flex items-center justify-between gap-2 sm:gap-6">
      {/* Zone 1: Title + ALWAYS-VISIBLE Undo/Redo buttons for Mobile */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <span className="hidden sm:inline text-sm font-bold tracking-tight text-[#F1F3F5] whitespace-nowrap shrink-0">
          Moho Draw
        </span>
        <input
          type="text"
          value={viewModel.character.name}
          onChange={(e) => viewModel.setCharacterName(e.target.value)}
          aria-label="Character document name"
          className="hidden md:block bg-transparent text-xs text-[#D1D5DB] hover:text-white focus:text-white focus:bg-[#111214] border border-transparent focus:border-[#22D3EE] rounded px-2 py-1 outline-none transition-colors w-36 truncate"
        />

        {/* Always-visible Undo / Redo */}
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

      {/* Zone 2: Zoom controls (tablet/desktop) */}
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

      {/* Zone 3: File Actions + Layers Toggle */}
      <div className="flex items-center gap-1.5 shrink-0">
        <input
          ref={fileInputRef}
          type="file"
          accept=".moho,.json"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={viewModel.newDocument}
          title="Blank Canvas"
          className="min-h-[36px] min-w-[36px] px-2 flex items-center justify-center gap-1 rounded-md text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#25282E] shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          <span className="hidden md:inline">New</span>
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Open .moho file"
          className="min-h-[36px] min-w-[36px] px-2.5 flex items-center justify-center gap-1 rounded-md text-xs font-medium text-[#D1D5DB] bg-[#25282E] hover:bg-[#31363F] border border-[#32363E] shrink-0"
        >
          <FolderOpen className="w-4 h-4" />
          <span className="hidden md:inline">Open</span>
        </button>
        <button
          type="button"
          onClick={viewModel.saveMohoFile}
          title="Save .moho file"
          className="min-h-[36px] px-3 flex items-center gap-1.5 rounded-md text-xs font-semibold text-[#0B1114] bg-[#22D3EE] hover:bg-[#06B6D4] shrink-0 whitespace-nowrap"
        >
          <Save className="w-4 h-4" />
          <span className="hidden sm:inline">Save</span>
        </button>
        <button
          type="button"
          onClick={() => setTutorialOpen(true)}
          title="Tutorial"
          aria-label="Tutorial"
          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#22D3EE] bg-[#25282E] hover:bg-[#31363F] border border-[#32363E] shrink-0"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onToggleLayers}
          aria-label="Toggle Style and Layers Panel"
          title="Style & Layers"
          className={`lg:hidden min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md border shrink-0 ${
            layersOpen
              ? 'bg-[#22D3EE]/20 border-[#22D3EE] text-[#22D3EE]'
              : 'bg-[#25282E] border-[#32363E] text-[#D1D5DB]'
          }`}
        >
          <Layers className="w-4 h-4" />
        </button>
      </div>

      <TutorialModal isOpen={tutorialOpen} onClose={() => setTutorialOpen(false)} />
    </header>
  );
};
