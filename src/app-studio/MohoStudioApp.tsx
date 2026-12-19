import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { ExportModal } from '../components/ExportModal';
import { LayerPropertiesModal } from '../components/LayerPropertiesModal';
import { Layer } from '../shared-core';
import { StudioRightDock } from './StudioRightDock';
import { StudioStageCanvas } from './StudioStageCanvas';
import { StudioTimeline } from './StudioTimeline';
import { StudioToolPalette } from './StudioToolPalette';
import { StudioTopBars } from './StudioTopBars';
import { TOOL_BY_ID } from './studioTools';
import { useStudioViewModel } from './useStudioViewModel';

interface MohoStudioAppProps {
  onOpenVoiceApp: () => void;
}

export const MohoStudioApp: React.FC<MohoStudioAppProps> = ({ onOpenVoiceApp }) => {
  const vm = useStudioViewModel();
  const [exportOpen, setExportOpen] = useState(false);
  const [propsLayer, setPropsLayer] = useState<Layer | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [mobileDockOpen, setMobileDockOpen] = useState(false);

  const mohoInputRef = useRef<HTMLInputElement | null>(null);
  const refPicInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  // Keyboard shortcuts (Ctrl+Z Undo, Ctrl+Shift+Z / Ctrl+Y Redo, Space Play/Pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) vm.redo();
        else vm.undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        vm.redo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        vm.selectAllPoints('layer');
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (vm.selectedPoints.length > 0) {
          e.preventDefault();
          vm.deleteSelectedPoints();
        } else if (vm.selectedShape) {
          e.preventDefault();
          vm.deleteSelectedShape();
        }
        return;
      }
      if (e.key === 'Escape') {
        vm.clearPointSelection();
        vm.setSelectedShape(null);
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        vm.setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [vm]);

  const handleFlipActiveLayer = () => {
    const layer = vm.activeLayer;
    if (!layer) return;
    if (layer.kind === 'reference' && layer.referenceTransform) {
      vm.updateLayerProps(
        layer.id,
        {
          referenceTransform: {
            ...layer.referenceTransform,
            flipX: !layer.referenceTransform.flipX,
          },
        },
        'Flip Reference'
      );
      return;
    }
    const cx = vm.character.width / 2;
    vm.updateLayerProps(
      layer.id,
      {
        strokes: layer.strokes.map((st) => ({
          ...st,
          points: st.points.map((p) => ({ ...p, x: cx - (p.x - cx) })),
        })),
      },
      'Flip Layer'
    );
  };

  const activeToolHint = TOOL_BY_ID[vm.activeTool].hint;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#14161A] text-[#F1F3F5] overflow-hidden">
      {/* Hidden File Pickers */}
      <input
        ref={mohoInputRef}
        type="file"
        accept=".moho,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) vm.openMohoFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={refPicInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) vm.importReferencePicture(f);
          e.target.value = '';
        }}
      />
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) vm.importAudioFile(f);
          e.target.value = '';
        }}
      />

      {/* Top Menu Bar + Tool Options Strip */}
      <StudioTopBars
        vm={vm}
        onOpenExport={() => setExportOpen(true)}
        onOpenLayerProperties={() => vm.activeLayer && setPropsLayer(vm.activeLayer)}
        onOpenMohoFile={() => mohoInputRef.current?.click()}
        onImportRefPic={() => refPicInputRef.current?.click()}
        onImportAudio={() => audioInputRef.current?.click()}
        onOpenVoiceApp={onOpenVoiceApp}
        onOpenHelp={() => setHelpOpen(true)}
        onToggleRightDock={() => setMobileDockOpen((o) => !o)}
      />

      {/* Main Studio Body: Left 2-col Tool Palette | Center Stage | Right Style + Layers Dock */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        <StudioToolPalette
          activeTool={vm.activeTool}
          onSelectTool={vm.setActiveTool}
          onOpenLayerProperties={() => vm.activeLayer && setPropsLayer(vm.activeLayer)}
          onFlipActiveLayer={handleFlipActiveLayer}
        />

        <StudioStageCanvas vm={vm} />

        {/* Desktop docked Style & Layers panel */}
        <div className="hidden lg:flex h-full shrink-0">
          <StudioRightDock
            vm={vm}
            onOpenLayerProperties={(layer) => setPropsLayer(layer)}
            onTriggerRefImport={() => refPicInputRef.current?.click()}
          />
        </div>

        {/* Mobile slide-over Style & Layers drawer */}
        {mobileDockOpen && (
          <div className="lg:hidden fixed inset-0 z-40 flex justify-end bg-black/50" onClick={() => setMobileDockOpen(false)}>
            <div onClick={(e) => e.stopPropagation()} className="h-full shadow-2xl">
              <StudioRightDock
                vm={vm}
                onOpenLayerProperties={(layer) => {
                  setPropsLayer(layer);
                  setMobileDockOpen(false);
                }}
                onTriggerRefImport={() => {
                  refPicInputRef.current?.click();
                  setMobileDockOpen(false);
                }}
                onCloseMobile={() => setMobileDockOpen(false)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Compact Dark Timeline */}
      <StudioTimeline vm={vm} onImportAudio={() => audioInputRef.current?.click()} />

      {/* Bottom Status Hint Bar (mirrors Screenshot 1 & 2) */}
      <footer className="h-5 px-2.5 bg-[#121417] border-t border-[#262A31] flex items-center justify-between gap-2 text-[10px] text-[#9CA3AF] shrink-0 select-none">
        <span className="truncate font-medium">{activeToolHint}</span>
        <span className="hidden sm:inline font-mono-tabular text-[#6B7280] shrink-0">
          {vm.character.name} · {vm.restBones.length} bones · {vm.fps} fps
        </span>
      </footer>

      {/* Layer Properties Modal (General | Cycling | Vectors live noisy preview) */}
      <LayerPropertiesModal
        layer={propsLayer}
        bones={vm.restBones.map((b) => ({ id: b.id, name: b.name }))}
        onClose={() => setPropsLayer(null)}
        onSave={(layerId, patch) => vm.updateLayerProps(layerId, patch, 'Layer Properties')}
      />

      {/* Export Modal (MP4/WebM + Audio, 720p/1080p, 24/30 fps, PNG, PNG Sequence ZIP) */}
      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        character={vm.character}
        currentFrame={vm.currentFrame}
        fps={vm.fps}
        totalFrames={vm.totalFrames}
        onToast={vm.showToast}
      />

      {/* Quick Shortcuts / Help Dialog */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setHelpOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#1C1E22] border border-[#32363E] rounded-xl shadow-2xl overflow-hidden text-xs"
          >
            <div className="h-10 px-4 bg-[#15171A] border-b border-[#2D3138] flex items-center justify-between">
              <h2 className="font-bold text-white">Moho Studio Shortcuts</h2>
              <button type="button" onClick={() => setHelpOpen(false)} className="text-[#9CA3AF] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2.5 text-[#D1D5DB]">
              <p><strong className="text-[#22D3EE]">2-Finger Tap / Ctrl+Z:</strong> Undo (up to 60 steps)</p>
              <p><strong className="text-[#22D3EE]">3-Finger Tap / Ctrl+Shift+Z:</strong> Redo</p>
              <p><strong className="text-[#22D3EE]">Space:</strong> Play / Pause animation</p>
              <p><strong className="text-[#22D3EE]">Pinch / Mouse Wheel:</strong> Zoom canvas</p>
              <p><strong className="text-[#22D3EE]">Add Bone near tip:</strong> Auto-connects child bone to parent tip</p>
              <p><strong className="text-[#22D3EE]">Manipulate Bones:</strong> Moving/rotating a parent moves all children &amp; bound layers</p>
              <p><strong className="text-[#22D3EE]">VOICE button:</strong> Record up to 5 min Shona voice offline &amp; send to timeline for Auto Lip Sync</p>
            </div>
          </div>
        </div>
      )}

      {/* Action Toast ("Undone - Bone Moved", "Redone - Keyframe Added", etc.) */}
      {vm.toast && (
        <div
          role="status"
          className="fixed bottom-[174px] left-1/2 -translate-x-1/2 z-50 bg-[#1C1E22] border border-[#22D3EE]/60 text-[#F1F3F5] text-xs font-medium px-3.5 py-2 rounded-lg shadow-xl flex items-center gap-2.5 whitespace-nowrap"
        >
          <span>{vm.toast}</span>
          <button
            type="button"
            onClick={() => vm.setToast(null)}
            className="text-[#22D3EE] hover:text-white text-[10px] font-bold"
          >
            OK
          </button>
        </div>
      )}
    </div>
  );
};
