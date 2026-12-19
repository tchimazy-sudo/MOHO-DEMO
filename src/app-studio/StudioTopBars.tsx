import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bone as BoneIcon,
  Eye,
  Film,
  FlipHorizontal,
  FlipVertical,
  Lock,
  Mic,
  PanelRight,
  Redo2,
  Trash2,
  Undo2,
  Unlock,
} from 'lucide-react';
import { ShapeKind } from '../shared-core';
import { STUDIO_TOOLS, TOOL_BY_ID, isBoneTool } from './studioTools';
import { StudioViewModel } from './useStudioViewModel';

interface StudioTopBarsProps {
  vm: StudioViewModel;
  onOpenExport: () => void;
  onOpenLayerProperties: () => void;
  onOpenMohoFile: () => void;
  onImportRefPic: () => void;
  onImportAudio: () => void;
  onOpenVoiceApp: () => void;
  onOpenHelp: () => void;
  onToggleRightDock: () => void;
}

type MenuKey = 'File' | 'Edit' | 'Draw' | 'Bone' | 'Layer' | 'Animation' | 'View' | 'Help';

const MENUS: MenuKey[] = ['File', 'Edit', 'Draw', 'Bone', 'Layer', 'Animation', 'View', 'Help'];

export const StudioTopBars: React.FC<StudioTopBarsProps> = ({
  vm,
  onOpenExport,
  onOpenLayerProperties,
  onOpenMohoFile,
  onImportRefPic,
  onImportAudio,
  onOpenVoiceApp,
  onOpenHelp,
  onToggleRightDock,
}) => {
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const menuBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, []);

  const toolDef = TOOL_BY_ID[vm.activeTool];
  const isBoneMode = isBoneTool(vm.activeTool);
  const isRefLayer = vm.activeLayer?.kind === 'reference';
  const parentBone = vm.selectedRestBone?.parentId
    ? vm.restBones.find((b) => b.id === vm.selectedRestBone!.parentId)
    : null;

  const menuItemClass =
    'w-full px-3 py-1.5 text-left text-[11px] text-[#E5E7EB] hover:bg-[#22D3EE] hover:text-[#0B1114] flex items-center justify-between gap-4 whitespace-nowrap';

  return (
    <header className="shrink-0 flex flex-col select-none z-30">
      {/* Row 1: Classic Moho Top Menu Bar (Screenshot 1 & 2) */}
      <div
        ref={menuBarRef}
        className="h-7 px-2 bg-[#14161A] border-b border-[#2B2F36] flex items-center justify-between gap-2 relative"
      >
        <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar">
          {MENUS.map((menu) => (
            <div key={menu} className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((cur) => (cur === menu ? null : menu))}
                className={`px-2 py-0.5 text-[11px] rounded-[3px] whitespace-nowrap shrink-0 transition-colors ${
                  openMenu === menu
                    ? 'bg-[#2C313A] text-white'
                    : 'text-[#C5CCD6] hover:bg-[#22252B] hover:text-white'
                }`}
              >
                {menu}
              </button>

              {openMenu === menu && (
                <div className="fixed sm:absolute left-2 sm:left-0 top-7 sm:top-full mt-0.5 min-w-[205px] bg-[#1E2025] border border-[#353A44] rounded-md shadow-2xl py-1 z-50">
                  {menu === 'File' && (
                    <>
                      <button type="button" className={menuItemClass} onClick={() => { vm.loadStarterDragon(); setOpenMenu(null); }}>
                        <span>Load Kodo Dragon Rig</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { vm.loadHumanDemo(); setOpenMenu(null); }}>
                        <span>Load Human Demo Rig (Mouth/Eyes/Head)</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { vm.newBlankScene(); setOpenMenu(null); }}>
                        <span>New Blank Scene</span>
                      </button>
                      <div className="my-1 border-t border-[#2E333C]" />
                      <button type="button" className={menuItemClass} onClick={() => { onOpenMohoFile(); setOpenMenu(null); }}>
                        <span>Open .moho File...</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { vm.saveMohoFile(); setOpenMenu(null); }}>
                        <span>Save .moho Project</span>
                      </button>
                      <div className="my-1 border-t border-[#2E333C]" />
                      <button type="button" className={menuItemClass} onClick={() => { onImportRefPic(); setOpenMenu(null); }}>
                        <span>Import Reference Picture...</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { onImportAudio(); setOpenMenu(null); }}>
                        <span>Import Audio / Voice...</span>
                      </button>
                      <div className="my-1 border-t border-[#2E333C]" />
                      <button type="button" className={menuItemClass} onClick={() => { onOpenExport(); setOpenMenu(null); }}>
                        <span>Export MP4 / PNG Sequence...</span>
                      </button>
                    </>
                  )}

                  {menu === 'Edit' && (
                    <>
                      <button type="button" disabled={!vm.canUndo} className={`${menuItemClass} disabled:opacity-40`} onClick={() => { vm.undo(); setOpenMenu(null); }}>
                        <span>Undo</span>
                        <span className="text-[10px] opacity-60">Ctrl+Z</span>
                      </button>
                      <button type="button" disabled={!vm.canRedo} className={`${menuItemClass} disabled:opacity-40`} onClick={() => { vm.redo(); setOpenMenu(null); }}>
                        <span>Redo</span>
                        <span className="text-[10px] opacity-60">Ctrl+Shift+Z</span>
                      </button>
                      <div className="my-1 border-t border-[#2E333C]" />
                      <button type="button" className={menuItemClass} onClick={() => { vm.copyStyle(); setOpenMenu(null); }}>
                        <span>Copy Style</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { vm.pasteStyle(); setOpenMenu(null); }}>
                        <span>Paste Style</span>
                      </button>
                    </>
                  )}

                  {menu === 'Draw' &&
                    STUDIO_TOOLS.filter((t) => t.group === 'Draw' || t.group === 'Fill').slice(0, 10).map((t) => (
                      <button key={t.id} type="button" className={menuItemClass} onClick={() => { vm.setActiveTool(t.id); setOpenMenu(null); }}>
                        <span>{t.label}</span>
                        <span className="text-[10px] opacity-60">{t.shortcut}</span>
                      </button>
                    ))}

                  {menu === 'Bone' && (
                    <>
                      <button type="button" className={menuItemClass} onClick={() => { vm.addHumanoidPreset(); setOpenMenu(null); }}>
                        <span>Insert Humanoid Rig (21 bones)</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { vm.setLinkBones(!vm.linkBones); setOpenMenu(null); }}>
                        <span>Auto-Link New Bones: {vm.linkBones ? 'ON' : 'OFF'}</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { vm.setShowBones(!vm.showBones); setOpenMenu(null); }}>
                        <span>Show Bones Overlay: {vm.showBones ? 'ON' : 'OFF'}</span>
                      </button>
                      <div className="my-1 border-t border-[#2E333C]" />
                      {STUDIO_TOOLS.filter((t) => t.group === 'Bone').map((t) => (
                        <button key={t.id} type="button" className={menuItemClass} onClick={() => { vm.setActiveTool(t.id); setOpenMenu(null); }}>
                          <span>{t.label}</span>
                          <span className="text-[10px] opacity-60">{t.shortcut}</span>
                        </button>
                      ))}
                    </>
                  )}

                  {menu === 'Layer' && (
                    <>
                      <button type="button" className={menuItemClass} onClick={() => { vm.addVectorLayer(); setOpenMenu(null); }}>
                        <span>New Vector Layer</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { onImportRefPic(); setOpenMenu(null); }}>
                        <span>Import Reference Picture...</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { onOpenLayerProperties(); setOpenMenu(null); }}>
                        <span>Layer Properties (Vectors / Noise)...</span>
                      </button>
                      <div className="my-1 border-t border-[#2E333C]" />
                      <button type="button" className={menuItemClass} onClick={() => { vm.activeLayer && vm.duplicateLayer(vm.activeLayer.id); setOpenMenu(null); }}>
                        <span>Duplicate Layer</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { vm.activeLayer && vm.deleteLayer(vm.activeLayer.id); setOpenMenu(null); }}>
                        <span>Delete Layer</span>
                      </button>
                    </>
                  )}

                  {menu === 'Animation' && (
                    <>
                      <button type="button" className={menuItemClass} onClick={() => { vm.setIsPlaying(!vm.isPlaying); setOpenMenu(null); }}>
                        <span>{vm.isPlaying ? 'Pause Playback' : 'Play Animation'}</span>
                        <span className="text-[10px] opacity-60">Space</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { vm.addKeyframeAtCurrentFrame(); setOpenMenu(null); }}>
                        <span>Add Keyframe (Frame {vm.currentFrame})</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { vm.removeKeyframeAtCurrentFrame(); setOpenMenu(null); }}>
                        <span>Remove Keyframe</span>
                      </button>
                      <div className="my-1 border-t border-[#2E333C]" />
                      <button type="button" className={menuItemClass} onClick={() => { vm.runAutoLipSync(); setOpenMenu(null); }}>
                        <span>Auto Lip Sync from Audio</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { onOpenExport(); setOpenMenu(null); }}>
                        <span>Export Animation...</span>
                      </button>
                    </>
                  )}

                  {menu === 'View' && (
                    <>
                      <button type="button" className={menuItemClass} onClick={() => { vm.resetView(); setOpenMenu(null); }}>
                        <span>Reset Camera / Zoom</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { vm.setShowBones(!vm.showBones); setOpenMenu(null); }}>
                        <span>Bones: {vm.showBones ? 'Visible' : 'Hidden'}</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { vm.setShowVectors(!vm.showVectors); setOpenMenu(null); }}>
                        <span>Vector Points: {vm.showVectors ? 'Visible' : 'Hidden'}</span>
                      </button>
                      <button type="button" className={menuItemClass} onClick={() => { vm.setOnionSkinEnabled(!vm.onionSkinEnabled); setOpenMenu(null); }}>
                        <span>Onion Skin: {vm.onionSkinEnabled ? 'ON' : 'OFF'}</span>
                      </button>
                    </>
                  )}

                  {menu === 'Help' && (
                    <button type="button" className={menuItemClass} onClick={() => { onOpenHelp(); setOpenMenu(null); }}>
                      <span>Shortcuts &amp; Studio Guide</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Right Quick Buttons: Export + Shona Voice */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenVoiceApp}
            className="h-5 px-2 rounded-[3px] bg-[#25282E] hover:bg-[#31363F] border border-[#353A44] text-[10px] font-semibold text-[#FDE047] flex items-center gap-1 whitespace-nowrap shrink-0"
            title="Open Shona Voice Recorder & Converter (5-min offline)"
          >
            <Mic className="w-3 h-3" />
            <span>VOICE</span>
          </button>
          <button
            type="button"
            onClick={onOpenExport}
            className="h-5 px-2 rounded-[3px] bg-[#22D3EE] hover:bg-[#06B6D4] text-[#0B1114] text-[10px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Film className="w-3 h-3" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Row 2: Tool Options Strip (Screenshot 2) with ALWAYS-VISIBLE mobile Undo/Redo */}
      <div className="min-h-[34px] px-2 py-1 bg-[#1E2025] border-b border-[#2B2F36] flex items-center gap-2 overflow-x-auto no-scrollbar">
        {/* Always-visible Undo / Redo on both mobile and desktop */}
        <div className="flex items-center gap-1 shrink-0 pr-2 border-r border-[#30353D]">
          <button
            type="button"
            disabled={!vm.canUndo}
            onClick={vm.undo}
            aria-label="Undo"
            title="Undo (Ctrl+Z / 2-finger tap)"
            className="h-6 px-2 rounded-[3px] bg-[#2B2F36] hover:bg-[#373C45] border border-[#3A404B] text-[10px] font-semibold text-[#E5E7EB] disabled:opacity-35 flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Undo2 className="w-3 h-3 text-[#22D3EE]" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            disabled={!vm.canRedo}
            onClick={vm.redo}
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z / 3-finger tap)"
            className="h-6 px-2 rounded-[3px] bg-[#2B2F36] hover:bg-[#373C45] border border-[#3A404B] text-[10px] font-semibold text-[#E5E7EB] disabled:opacity-35 flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Redo2 className="w-3 h-3 text-[#22D3EE]" />
            <span>Redo</span>
          </button>
        </div>

        {/* Active tool badge */}
        <span className="text-[11px] font-bold text-[#22D3EE] whitespace-nowrap shrink-0">
          {toolDef.label}
        </span>

        {/* Contextual options: Reference Picture controls */}
        {isRefLayer && vm.activeLayer?.referenceTransform ? (
          <div className="flex items-center gap-2 text-[10px] text-[#D1D5DB] shrink-0">
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-[#9CA3AF]">Opacity</span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={vm.activeLayer.opacity}
                onChange={(e) =>
                  vm.updateLayerTransformLive(vm.activeLayer!.id, { opacity: Number(e.target.value) })
                }
                className="w-16 accent-[#22D3EE]"
              />
              <span className="font-mono-tabular w-7">{Math.round(vm.activeLayer.opacity * 100)}%</span>
            </label>
            <button
              type="button"
              onClick={() =>
                vm.updateLayerProps(
                  vm.activeLayer!.id,
                  {
                    referenceTransform: {
                      ...vm.activeLayer!.referenceTransform!,
                      flipX: !vm.activeLayer!.referenceTransform!.flipX,
                    },
                  },
                  'Flip Reference H'
                )
              }
              className="h-6 px-1.5 rounded bg-[#2B2F36] hover:bg-[#373C45] flex items-center gap-1"
              title="Flip Horizontal"
            >
              <FlipHorizontal className="w-3 h-3" /> H
            </button>
            <button
              type="button"
              onClick={() =>
                vm.updateLayerProps(
                  vm.activeLayer!.id,
                  {
                    referenceTransform: {
                      ...vm.activeLayer!.referenceTransform!,
                      flipY: !vm.activeLayer!.referenceTransform!.flipY,
                    },
                  },
                  'Flip Reference V'
                )
              }
              className="h-6 px-1.5 rounded bg-[#2B2F36] hover:bg-[#373C45] flex items-center gap-1"
              title="Flip Vertical"
            >
              <FlipVertical className="w-3 h-3" /> V
            </button>
            <button
              type="button"
              onClick={() => vm.moveLayerOrder(vm.activeLayer!.id, 'front')}
              className="h-6 px-1.5 rounded bg-[#2B2F36] hover:bg-[#373C45] flex items-center gap-0.5"
              title="Bring to Front"
            >
              <ArrowUp className="w-3 h-3" /> Front
            </button>
            <button
              type="button"
              onClick={() => vm.moveLayerOrder(vm.activeLayer!.id, 'back')}
              className="h-6 px-1.5 rounded bg-[#2B2F36] hover:bg-[#373C45] flex items-center gap-0.5"
              title="Send to Back"
            >
              <ArrowDown className="w-3 h-3" /> Back
            </button>
            <button
              type="button"
              onClick={() => vm.updateLayerProps(vm.activeLayer!.id, { locked: !vm.activeLayer!.locked }, 'Toggle Lock')}
              className="h-6 px-1.5 rounded bg-[#2B2F36] hover:bg-[#373C45]"
              title={vm.activeLayer.locked ? 'Unlock' : 'Lock'}
            >
              {vm.activeLayer.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => vm.deleteLayer(vm.activeLayer!.id)}
              className="h-6 px-1.5 rounded bg-red-500/20 hover:bg-red-500/30 text-red-300"
              title="Delete Reference"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ) : vm.activeTool === 'SELECT_POINTS' || vm.activeTool === 'TRANSFORM_POINTS' ? (
          /* Select / Transform Points Strip: 1 Pt | Multi | Box | All | All Layers | Clear | Bind | Unbind | Del */
          <div className="flex items-center gap-1.5 text-[10px] text-[#D1D5DB] shrink-0">
            <div className="flex items-center bg-[#14161A] border border-[#353A44] rounded-[3px] p-[1px]">
              {(
                [
                  { id: 'single', label: '1 Pt' },
                  { id: 'multi', label: 'Multi' },
                  { id: 'box', label: 'Box' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => vm.setSelectMode(m.id)}
                  className={`h-5 px-2 rounded-[2px] font-semibold whitespace-nowrap ${
                    vm.selectMode === m.id
                      ? 'bg-[#22D3EE] text-[#0B1114]'
                      : 'text-[#B6BDC8] hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => vm.selectAllPoints('layer')}
              className="h-6 px-2 rounded-[3px] bg-[#2B2F36] hover:bg-[#373C45] border border-[#3A404B] font-semibold whitespace-nowrap"
              title="Select all points on active layer (Ctrl+A)"
            >
              All
            </button>
            <button
              type="button"
              onClick={() => vm.selectAllPoints('all')}
              className="h-6 px-2 rounded-[3px] bg-[#2B2F36] hover:bg-[#373C45] border border-[#3A404B] whitespace-nowrap"
              title="Select all points across all unlocked layers"
            >
              All Layers
            </button>
            <span className="font-mono-tabular text-[#FACC15] px-1 whitespace-nowrap">
              {vm.selectedPoints.length} pt{vm.selectedPoints.length === 1 ? '' : 's'}
            </span>
            {vm.selectedPoints.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={vm.clearPointSelection}
                  className="h-6 px-1.5 rounded-[3px] bg-[#2B2F36] hover:bg-[#373C45] text-[#9CA3AF] hover:text-white whitespace-nowrap"
                >
                  Clear
                </button>
                {vm.restBones.length > 0 && (
                  <>
                    <select
                      value={vm.selectedBoneId ?? ''}
                      onChange={(e) => vm.setSelectedBoneId(e.target.value || null)}
                      title="Target bone for binding selected points"
                      className="h-6 bg-[#111214] border border-[#353A44] rounded-[3px] px-1 text-[10px] text-white outline-none focus:border-[#10B981]"
                    >
                      {vm.restBones.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => vm.bindSelectedPointsToBone(vm.selectedBoneId)}
                      className="h-6 px-2 rounded-[3px] bg-[#10B981] hover:bg-[#059669] text-[#052E16] font-bold whitespace-nowrap"
                      title="Bind all selected points to target bone"
                    >
                      Bind ({vm.selectedPoints.length})
                    </button>
                    <button
                      type="button"
                      onClick={vm.unbindSelectedPoints}
                      className="h-6 px-2 rounded-[3px] bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 whitespace-nowrap"
                    >
                      Unbind
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={vm.deleteSelectedPoints}
                  className="h-6 px-1.5 rounded-[3px] bg-red-500/20 hover:bg-red-500/30 text-red-300 flex items-center gap-0.5 whitespace-nowrap"
                  title="Delete selected points"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Del</span>
                </button>
              </>
            )}
          </div>
        ) : vm.activeTool === 'BIND_POINTS' || vm.activeTool === 'UNBIND' || vm.activeTool === 'BIND_LAYER' ? (
          /* Dedicated Bone Binding Controls */
          <div className="flex items-center gap-1.5 text-[10px] text-[#D1D5DB] shrink-0">
            <span className="text-[#9CA3AF]">Bone:</span>
            <select
              value={vm.selectedBoneId ?? ''}
              onChange={(e) => vm.setSelectedBoneId(e.target.value || null)}
              className="h-6 bg-[#111214] border border-[#353A44] rounded-[3px] px-1.5 text-[10px] text-white outline-none focus:border-[#22D3EE]"
            >
              <option value="">None</option>
              {vm.restBones.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            {vm.activeTool === 'BIND_LAYER' ? (
              <>
                <span className="text-[#9CA3AF]">Layer:</span>
                <span className="text-white font-semibold max-w-[90px] truncate">
                  {vm.activeLayer?.name ?? 'None'}
                </span>
                <button
                  type="button"
                  disabled={!vm.activeLayer || !vm.selectedBoneId}
                  onClick={() =>
                    vm.activeLayer && vm.selectedBoneId && vm.bindLayerToBone(vm.activeLayer.id, vm.selectedBoneId)
                  }
                  className="h-6 px-2 rounded-[3px] bg-[#10B981] hover:bg-[#059669] disabled:opacity-40 text-[#052E16] font-bold whitespace-nowrap"
                >
                  Bind Layer
                </button>
                {vm.activeLayer?.boundBoneId && (
                  <button
                    type="button"
                    onClick={() => vm.bindLayerToBone(vm.activeLayer!.id, null)}
                    className="h-6 px-2 rounded-[3px] bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 whitespace-nowrap"
                  >
                    Unbind Layer
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => vm.selectAllPoints('layer')}
                  className="h-6 px-2 rounded-[3px] bg-[#2B2F36] hover:bg-[#373C45] border border-[#3A404B] whitespace-nowrap"
                >
                  Select All
                </button>
                {vm.activeTool === 'BIND_POINTS' ? (
                  <button
                    type="button"
                    disabled={!vm.selectedBoneId || vm.selectedPoints.length === 0}
                    onClick={() => vm.bindSelectedPointsToBone(vm.selectedBoneId)}
                    className="h-6 px-2 rounded-[3px] bg-[#10B981] hover:bg-[#059669] disabled:opacity-40 text-[#052E16] font-bold whitespace-nowrap"
                  >
                    Bind Sel ({vm.selectedPoints.length})
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={vm.selectedPoints.length === 0}
                      onClick={vm.unbindSelectedPoints}
                      className="h-6 px-2 rounded-[3px] bg-amber-500/25 hover:bg-amber-500/35 disabled:opacity-40 text-amber-100 font-semibold whitespace-nowrap"
                    >
                      Release Sel ({vm.selectedPoints.length})
                    </button>
                    <button
                      type="button"
                      onClick={vm.releaseAllPointBindings}
                      className="h-6 px-2 rounded-[3px] bg-red-500/20 hover:bg-red-500/30 text-red-200 whitespace-nowrap"
                    >
                      Release All
                    </button>
                  </>
                )}
                <span className="text-[9px] text-[#9CA3AF] hidden sm:inline whitespace-nowrap">
                  Tap or drag box on points
                </span>
              </>
            )}
          </div>
        ) : vm.activeTool === 'SELECT_SHAPE' ? (
          <div className="flex items-center gap-2 text-[10px] text-[#D1D5DB] shrink-0">
            <span className="text-[#9CA3AF]">
              {vm.selectedShape ? 'Shape selected — pick colors in Style' : 'Tap any shape to select'}
            </span>
            {vm.selectedShape && (
              <>
                <button
                  type="button"
                  onClick={() => vm.applyStyleToSelectedShape()}
                  className="h-6 px-2 rounded-[3px] bg-[#22D3EE] hover:bg-[#06B6D4] text-[#0B1114] font-bold whitespace-nowrap"
                >
                  Apply Style
                </button>
                <button
                  type="button"
                  onClick={vm.deleteSelectedShape}
                  className="h-6 px-2 rounded-[3px] bg-red-500/20 hover:bg-red-500/30 text-red-300 flex items-center gap-1 whitespace-nowrap"
                >
                  <Trash2 className="w-3 h-3" /> Delete
                </button>
              </>
            )}
          </div>
        ) : isBoneMode ? (
          /* Bone Constraints Strip matching Screenshot 2 */
          <div className="flex items-center gap-2 text-[10px] text-[#D1D5DB] shrink-0">
            {vm.selectedRestBone && (
              <>
                <span className="text-[#9CA3AF]">Bone:</span>
                <input
                  type="text"
                  value={vm.selectedRestBone.name}
                  onChange={(e) => vm.updateBoneMeta(vm.selectedRestBone!.id, { name: e.target.value }, 'Rename Bone')}
                  className="w-20 h-6 bg-[#111214] border border-[#353A44] rounded-[3px] px-1.5 text-[10px] text-white outline-none focus:border-[#22D3EE]"
                />
                <span className="text-[#9CA3AF]">Parent:</span>
                <select
                  value={vm.selectedRestBone.parentId ?? ''}
                  onChange={(e) => vm.reparentBone(vm.selectedRestBone!.id, e.target.value || null)}
                  className="h-6 bg-[#111214] border border-[#353A44] rounded-[3px] px-1.5 text-[10px] text-white outline-none focus:border-[#22D3EE]"
                >
                  <option value="">None (Root)</option>
                  {vm.restBones
                    .filter((b) => b.id !== vm.selectedRestBone!.id)
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                </select>
                {parentBone && (
                  <button
                    type="button"
                    onClick={() => vm.reparentBone(vm.selectedRestBone!.id, null)}
                    className="h-6 px-1.5 rounded-[3px] bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 whitespace-nowrap"
                  >
                    Disconnect
                  </button>
                )}
                <input
                  type="color"
                  value={vm.selectedRestBone.color}
                  onChange={(e) => vm.updateBoneMeta(vm.selectedRestBone!.id, { color: e.target.value }, 'Bone Color')}
                  className="w-6 h-5 rounded border border-[#353A44] cursor-pointer bg-transparent"
                  title="Bone Color"
                />
                <label className="flex items-center gap-1 whitespace-nowrap">
                  <span className="text-[#9CA3AF]">Scale</span>
                  <input
                    type="number"
                    min={0.3}
                    max={2.5}
                    step={0.1}
                    value={Number((vm.selectedRestBone.scale ?? 1).toFixed(1))}
                    onChange={(e) =>
                      vm.updateBoneMeta(
                        vm.selectedRestBone!.id,
                        { scale: Math.max(0.3, Math.min(2.5, Number(e.target.value))) },
                        'Bone Scale'
                      )
                    }
                    className="w-12 h-6 bg-[#111214] border border-[#353A44] rounded-[3px] px-1 font-mono-tabular text-[10px] text-white"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => vm.deleteBone(vm.selectedRestBone!.id)}
                  className="h-6 px-1.5 rounded-[3px] bg-red-500/15 hover:bg-red-500/30 text-red-300"
                  title="Delete Bone"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => vm.setLinkBones(!vm.linkBones)}
              className={`h-6 px-2 rounded-[3px] border text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap ${
                vm.linkBones
                  ? 'bg-[#22D3EE]/20 border-[#22D3EE] text-[#22D3EE]'
                  : 'bg-[#2B2F36] border-[#3A404B] text-[#9CA3AF]'
              }`}
            >
              <BoneIcon className="w-3 h-3" />
              <span>Link Bones</span>
            </button>
          </div>
        ) : (
          /* Draw / Shape Tool Options */
          <div className="flex items-center gap-2 text-[10px] text-[#D1D5DB] shrink-0">
            {vm.activeTool === 'DRAW_SHAPE' && (
              <div className="flex items-center gap-1">
                {(['RECTANGLE', 'CIRCLE', 'LINE'] as ShapeKind[]).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => vm.setShapeKind(kind)}
                    className={`h-6 px-2 rounded-[3px] text-[10px] font-semibold ${
                      vm.shapeKind === kind
                        ? 'bg-[#22D3EE] text-[#0B1114]'
                        : 'bg-[#2B2F36] text-[#B6BDC8] hover:text-white'
                    }`}
                  >
                    {kind === 'RECTANGLE' ? 'Rect' : kind === 'CIRCLE' ? 'Oval' : 'Line'}
                  </button>
                ))}
              </div>
            )}
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-[#9CA3AF]">Size</span>
              <input
                type="range"
                min={1}
                max={24}
                value={vm.strokeWidth}
                onChange={(e) => vm.setStrokeWidth(Number(e.target.value))}
                className="w-16 accent-[#22D3EE]"
              />
              <span className="font-mono-tabular w-6">{vm.strokeWidth}</span>
            </label>
            <button
              type="button"
              onClick={() => vm.setShowBones(!vm.showBones)}
              className={`h-6 px-2 rounded-[3px] border text-[10px] flex items-center gap-1 whitespace-nowrap ${
                vm.showBones
                  ? 'bg-[#22D3EE]/15 border-[#22D3EE]/50 text-[#22D3EE]'
                  : 'bg-[#2B2F36] border-[#3A404B] text-[#9CA3AF]'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>Bones</span>
            </button>
          </div>
        )}

        {/* Right spacer + mobile Style & Layers drawer toggle */}
        <div className="ml-auto flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleRightDock}
            className="lg:hidden h-6 px-2 rounded-[3px] bg-[#2B2F36] hover:bg-[#373C45] border border-[#3A404B] text-[10px] font-semibold text-[#E5E7EB] flex items-center gap-1 whitespace-nowrap"
          >
            <PanelRight className="w-3 h-3 text-[#22D3EE]" />
            <span>Style &amp; Layers</span>
          </button>
        </div>
      </div>
    </header>
  );
};
