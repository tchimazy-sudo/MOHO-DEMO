import React, { useMemo, useState } from 'react';
import {
  Bone as BoneIcon,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Folder,
  Image as ImageIcon,
  Layers,
  Lock,
  Plus,
  Search,
  Settings2,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { BoneHierarchy, Layer } from '../shared-core';
import { MOHO_SWATCH_GRID } from './studioTools';
import { StudioViewModel } from './useStudioViewModel';

interface StudioRightDockProps {
  vm: StudioViewModel;
  onOpenLayerProperties: (layer: Layer) => void;
  onTriggerRefImport: () => void;
  onCloseMobile?: () => void;
}

/**
 * Right Dock directly copying Screenshot 2:
 * - Top: Style panel (Fill/Stroke swatches, Width, 12x6 rainbow Basic Colors grid, Copy|Paste|Reset, Advanced & Checker selection)
 * - Bottom: Layers hierarchy tree (action bar, Name contains... search, eye/lock/type icons, bone binding & Bones list tab)
 */
export const StudioRightDock: React.FC<StudioRightDockProps> = ({
  vm,
  onOpenLayerProperties,
  onTriggerRefImport,
  onCloseMobile,
}) => {
  const [activeSwatchTarget, setActiveSwatchTarget] = useState<'fill' | 'stroke'>('fill');
  const [searchQuery, setSearchQuery] = useState('');
  const [bottomTab, setBottomTab] = useState<'layers' | 'bones'>('layers');
  const [groupExpanded, setGroupExpanded] = useState(true);
  const [switchGroupExpanded, setSwitchGroupExpanded] = useState<Record<string, boolean>>({});
  const [dragBoneId, setDragBoneId] = useState<string | null>(null);

  const filteredLayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return vm.character.layers;
    return vm.character.layers.filter((l) => l.name.toLowerCase().includes(q));
  }, [vm.character.layers, searchQuery]);

  const boneTree = useMemo(() => BoneHierarchy.buildTree(vm.restBones), [vm.restBones]);

  const handleSwatchPick = (hex: string) => {
    if (activeSwatchTarget === 'fill') {
      vm.setFillColor(hex);
      vm.setFillEnabled(true);
      if (vm.selectedShape) {
        vm.applyStyleToSelectedShape({ fillColor: hex });
      }
    } else {
      vm.setStrokeColor(hex);
      if (vm.selectedShape) {
        vm.applyStyleToSelectedShape({ color: hex });
      }
    }
  };

  return (
    <aside
      aria-label="Style and Layers Dock"
      className="w-[248px] sm:w-[258px] h-full shrink-0 bg-[#1B1D21] border-l border-[#2B2F36] flex flex-col select-none overflow-hidden"
    >
      {/* Mobile Drawer Close Header */}
      {onCloseMobile && (
        <div className="h-9 px-2.5 bg-[#15171A] border-b border-[#2B2F36] flex items-center justify-between lg:hidden shrink-0">
          <span className="text-[11px] font-semibold text-[#E5E7EB]">Style &amp; Layers</span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close dock"
            className="p-1 rounded text-[#9CA3AF] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TOP PANEL: STYLE (Screenshot 2) */}
      <div className="shrink-0 border-b border-[#2B2F36] bg-[#1E2025]">
        <div className="h-6 px-2.5 bg-[#25282E] border-b border-[#30353D] flex items-center justify-between">
          <span className="text-[10px] font-bold tracking-wide text-[#D1D5DB]">Style</span>
          <span className="text-[9px] text-[#9CA3AF] truncate max-w-[140px]">
            {vm.activeLayer?.name ?? 'No Layer'}
          </span>
        </div>

        <div className="p-2 space-y-2">
          {/* Fill & Stroke Swatches + Width */}
          <div className="grid grid-cols-2 gap-1.5 items-center">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-[#B6BDC8]">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vm.fillEnabled}
                    onChange={(e) => vm.setFillEnabled(e.target.checked)}
                    className="w-3 h-3 accent-[#22D3EE]"
                  />
                  <span>Fill</span>
                </label>
                <button
                  type="button"
                  onClick={() => setActiveSwatchTarget('fill')}
                  className={`text-[9px] px-1 rounded ${
                    activeSwatchTarget === 'fill'
                      ? 'bg-[#22D3EE] text-[#0B1114] font-semibold'
                      : 'text-[#8C95A3] hover:text-white'
                  }`}
                >
                  Pick
                </button>
              </div>
              <div className="relative h-5 rounded-[3px] border border-[#3E4450] overflow-hidden flex">
                <input
                  type="color"
                  aria-label="Fill color"
                  value={vm.fillColor}
                  onChange={(e) => {
                    vm.setFillColor(e.target.value);
                    vm.setFillEnabled(true);
                    setActiveSwatchTarget('fill');
                  }}
                  className="w-full h-7 -m-1 cursor-pointer opacity-100"
                />
                {!vm.fillEnabled && (
                  <div className="pointer-events-none absolute inset-0 bg-black/55 flex items-center justify-center text-[9px] text-white/80">
                    None
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-[#B6BDC8]">
                <span>Stroke</span>
                <button
                  type="button"
                  onClick={() => setActiveSwatchTarget('stroke')}
                  className={`text-[9px] px-1 rounded ${
                    activeSwatchTarget === 'stroke'
                      ? 'bg-[#22D3EE] text-[#0B1114] font-semibold'
                      : 'text-[#8C95A3] hover:text-white'
                  }`}
                >
                  Pick
                </button>
              </div>
              <div className="h-5 rounded-[3px] border border-[#3E4450] overflow-hidden">
                <input
                  type="color"
                  aria-label="Stroke color"
                  value={vm.strokeColor}
                  onChange={(e) => {
                    vm.setStrokeColor(e.target.value);
                    setActiveSwatchTarget('stroke');
                  }}
                  className="w-full h-7 -m-1 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="text-[#9CA3AF]">Width</span>
            <input
              type="range"
              min={1}
              max={24}
              value={vm.strokeWidth}
              onChange={(e) => vm.setStrokeWidth(Number(e.target.value))}
              className="flex-1 accent-[#22D3EE] h-1.5"
            />
            <span className="font-mono-tabular text-[#E5E7EB] w-7 text-right">
              {vm.strokeWidth}px
            </span>
          </div>

          {/* Swatches: Basic Colors (12x6 rainbow spectrum grid matching Screenshot 2) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[#9CA3AF]">Swatches</span>
              <span className="text-[#D1D5DB] bg-[#14161A] border border-[#30353D] px-1.5 py-0.5 rounded-[3px] text-[9px]">
                Basic Colors.png
              </span>
            </div>
            <div className="bg-[#111214] p-[3px] rounded-[4px] border border-[#30353D] flex flex-col gap-[2px]">
              {MOHO_SWATCH_GRID.map((row, rIdx) => (
                <div key={rIdx} className="grid grid-cols-12 gap-[1.5px]">
                  {row.map((hex) => {
                    const isSelected =
                      (activeSwatchTarget === 'fill' ? vm.fillColor : vm.strokeColor).toUpperCase() ===
                      hex.toUpperCase();
                    return (
                      <button
                        key={`${rIdx}_${hex}`}
                        type="button"
                        onClick={() => handleSwatchPick(hex)}
                        title={`Set ${activeSwatchTarget} to ${hex}`}
                        style={{ backgroundColor: hex }}
                        className={`h-[13px] w-full rounded-[1px] transition-transform hover:scale-125 hover:z-10 ${
                          isSelected ? 'ring-1 ring-white scale-110 z-10' : ''
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Copy | Paste | Reset */}
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={vm.copyStyle}
              className="h-6 rounded-[3px] bg-[#2B2F36] hover:bg-[#373C45] border border-[#3E4450] text-[10px] font-medium text-[#E5E7EB]"
            >
              Copy
            </button>
            <button
              type="button"
              onClick={vm.pasteStyle}
              className="h-6 rounded-[3px] bg-[#2B2F36] hover:bg-[#373C45] border border-[#3E4450] text-[10px] font-medium text-[#E5E7EB]"
            >
              Paste
            </button>
            <button
              type="button"
              onClick={vm.resetStyle}
              className="h-6 rounded-[3px] bg-[#2B2F36] hover:bg-[#373C45] border border-[#3E4450] text-[10px] font-medium text-[#E5E7EB]"
            >
              Reset
            </button>
          </div>

          {/* Advanced | Checker selection */}
          <div className="flex items-center justify-between text-[10px] text-[#B6BDC8] pt-0.5">
            <label className="flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={vm.styleAdvanced}
                onChange={(e) => vm.setStyleAdvanced(e.target.checked)}
                className="w-3 h-3 accent-[#22D3EE]"
              />
              <span>Advanced</span>
            </label>
            <label className="flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={vm.checkerSelection}
                onChange={(e) => vm.setCheckerSelection(e.target.checked)}
                className="w-3 h-3 accent-[#22D3EE]"
              />
              <span>Checker selection</span>
            </label>
          </div>

          {vm.styleAdvanced && (
            <div className="text-[9px] text-[#9CA3AF] bg-[#14161A] border border-[#2D3138] rounded p-1.5 flex items-center justify-between">
              <span>Stroke caps: Round</span>
              <span>Join: Round</span>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM PANEL: LAYERS HIERARCHY & BONES TREE (Screenshot 2) */}
      <div className="flex-1 min-h-0 flex flex-col bg-[#1A1C20]">
        {/* Header tabs */}
        <div className="h-6 px-1.5 bg-[#25282E] border-b border-[#30353D] flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setBottomTab('layers')}
            className={`px-2 py-0.5 rounded-[3px] text-[10px] font-bold flex items-center gap-1 ${
              bottomTab === 'layers'
                ? 'bg-[#1A1C20] text-[#22D3EE]'
                : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>Layers</span>
          </button>
          <button
            type="button"
            onClick={() => setBottomTab('bones')}
            className={`px-2 py-0.5 rounded-[3px] text-[10px] font-bold flex items-center gap-1 ${
              bottomTab === 'bones'
                ? 'bg-[#1A1C20] text-[#22D3EE]'
                : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <BoneIcon className="w-3 h-3" />
            <span>Bones ({vm.restBones.length})</span>
          </button>
        </div>

        {bottomTab === 'layers' ? (
          <>
            {/* Layers action icon strip */}
            <div className="h-7 px-1.5 bg-[#1F2227] border-b border-[#2B2F36] flex items-center justify-between gap-1 shrink-0">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={vm.addVectorLayer}
                  title="New Vector Layer"
                  className="p-1 rounded hover:bg-[#2F343D] text-[#D1D5DB]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onTriggerRefImport}
                  title="Import Reference Picture"
                  className="p-1 rounded hover:bg-[#2F343D] text-[#22D3EE]"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => vm.activeLayer && vm.duplicateLayer(vm.activeLayer.id)}
                  title="Duplicate Layer"
                  className="p-1 rounded hover:bg-[#2F343D] text-[#D1D5DB]"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => vm.activeLayer && onOpenLayerProperties(vm.activeLayer)}
                  title="Layer Properties (Noisy Outlines)"
                  className="p-1 rounded hover:bg-[#2F343D] text-[#D1D5DB]"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => vm.activeLayer && vm.deleteLayer(vm.activeLayer.id)}
                title="Delete Layer"
                className="p-1 rounded hover:bg-red-500/20 text-[#9CA3AF] hover:text-red-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Search input: Name contains... (matching Screenshot 2) */}
            <div className="px-2 py-1.5 bg-[#191B1F] border-b border-[#2B2F36] shrink-0">
              <div className="relative">
                <Search className="w-3 h-3 text-[#6B7280] absolute left-2 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Name contains..."
                  className="w-full h-6 bg-[#111214] border border-[#30353D] rounded-[3px] pl-6 pr-2 text-[10px] text-white placeholder-[#6B7280] outline-none focus:border-[#22D3EE]"
                />
              </div>
            </div>

            {/* Smart Actions / Bone Switch Presets */}
            <div className="px-2 py-1 bg-[#15171B] border-b border-[#2B2F36] flex items-center gap-1 shrink-0">
              <span className="text-[9px] text-[#9CA3AF] shrink-0 font-medium">Smart Actions:</span>
              <button
                type="button"
                onClick={() => vm.addSmartActionPreset('head_turn')}
                className="px-1.5 py-0.5 rounded bg-[#22D3EE]/20 hover:bg-[#22D3EE]/30 text-[#22D3EE] text-[9px] font-semibold"
                title="Create Head Turn switch layer driven by bone"
              >
                + Head Turn
              </button>
              <button
                type="button"
                onClick={() => vm.addSmartActionPreset('blink')}
                className="px-1.5 py-0.5 rounded bg-[#22D3EE]/20 hover:bg-[#22D3EE]/30 text-[#22D3EE] text-[9px] font-semibold"
                title="Create Eye Blink switch layer driven by bone"
              >
                + Blink
              </button>
              <button
                type="button"
                onClick={() => vm.addSmartActionPreset('walk_cycle')}
                className="px-1.5 py-0.5 rounded bg-[#22D3EE]/20 hover:bg-[#22D3EE]/30 text-[#22D3EE] text-[9px] font-semibold"
                title="Create Walk Cycle switch layer driven by bone"
              >
                + Walk
              </button>
            </div>

            {/* Hierarchy list */}
            <div className="flex-1 min-h-0 overflow-y-auto px-1 py-1 space-y-[1px]">
              {/* Root bone folder row */}
              <button
                type="button"
                onClick={() => setGroupExpanded((e) => !e)}
                className="w-full h-6 px-1.5 rounded-[3px] flex items-center gap-1.5 text-[10px] font-semibold text-[#D1D5DB] hover:bg-[#25282E]"
              >
                {groupExpanded ? (
                  <ChevronDown className="w-3 h-3 text-[#8C95A3]" />
                ) : (
                  <ChevronRight className="w-3 h-3 text-[#8C95A3]" />
                )}
                <Folder className="w-3 h-3 text-[#FBBF24]" />
                <span className="truncate flex-1 text-left">{vm.character.name}</span>
                <BoneIcon className="w-3 h-3 text-[#22D3EE]" />
              </button>

              {groupExpanded && (
                <div className="space-y-[1px]">
                  {/* Switch Layers / Groups */}
                  {(vm.character.switchGroups ?? []).map((sg) => {
                    const isSgExpanded = switchGroupExpanded[sg.id] ?? true;
                    const activeIdx = vm.switchIndices[sg.id] ?? sg.currentIndex ?? 0;
                    return (
                      <div key={sg.id} className="space-y-[1px]">
                        <div
                          onClick={() => setSwitchGroupExpanded((prev) => ({ ...prev, [sg.id]: !isSgExpanded }))}
                          className="h-6 pl-2 pr-1.5 rounded-[3px] flex items-center gap-1.5 text-[10px] text-[#22D3EE] bg-[#1E252C] hover:bg-[#252D36] cursor-pointer"
                        >
                          {isSgExpanded ? (
                            <ChevronDown className="w-3 h-3 text-[#22D3EE]" />
                          ) : (
                            <ChevronRight className="w-3 h-3 text-[#22D3EE]" />
                          )}
                          <span className="font-bold text-[11px]">🔀</span>
                          <span className="truncate flex-1 font-semibold text-white">{sg.name} (Switch)</span>
                          <span className="text-[8px] px-1 rounded bg-[#22D3EE]/20 text-[#22D3EE]">
                            Active: #{activeIdx + 1}
                          </span>
                        </div>

                        {isSgExpanded &&
                          sg.layers.map((layerId, lIdx) => {
                            const subLayer = vm.character.layers.find((l) => l.id === layerId);
                            if (!subLayer) return null;
                            const isActive = subLayer.id === vm.activeLayerId;
                            const isCurrentActiveSwitch = lIdx === activeIdx;
                            const boundBone = subLayer.boundBoneId
                              ? vm.restBones.find((b) => b.id === subLayer.boundBoneId)
                              : null;

                            return (
                              <div
                                key={subLayer.id}
                                onClick={() => vm.setActiveLayerId(subLayer.id)}
                                onDoubleClick={() => onOpenLayerProperties(subLayer)}
                                className={`group h-6 pl-6 pr-1.5 rounded-[3px] flex items-center gap-1.5 text-[10px] cursor-pointer transition-colors relative ${
                                  isActive
                                    ? 'bg-[#2C4F59] text-white font-semibold z-10 shadow-sm'
                                    : isCurrentActiveSwitch
                                    ? 'bg-[#1D343B]/70 text-[#22D3EE] font-medium'
                                    : 'text-[#B6BDC8] hover:bg-[#24282F] hover:text-white'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    vm.updateLayerProps(subLayer.id, { visible: !subLayer.visible }, 'Toggle Visibility');
                                  }}
                                  aria-label="Toggle visibility"
                                  className="text-[#8C95A3] hover:text-white shrink-0"
                                >
                                  {subLayer.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 opacity-45" />}
                                </button>

                                <span className={`w-2 h-2 rounded-full border ${isCurrentActiveSwitch ? 'border-emerald-400 bg-emerald-400/50' : 'border-[#22D3EE] bg-[#22D3EE]/25'} shrink-0`} />

                                <span className="truncate flex-1">
                                  {subLayer.name} {isCurrentActiveSwitch ? '⭐' : ''}
                                </span>

                                {boundBone && (
                                  <span className="text-[8px] px-1 rounded bg-[#22D3EE]/20 text-[#22D3EE] shrink-0 max-w-[48px] truncate">
                                    {boundBone.name}
                                  </span>
                                )}

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    vm.updateLayerProps(subLayer.id, { locked: !subLayer.locked }, 'Toggle Lock');
                                  }}
                                  aria-label="Toggle lock"
                                  className={`shrink-0 ${
                                    subLayer.locked ? 'text-amber-400' : 'text-[#6B7280] opacity-0 group-hover:opacity-100'
                                  }`}
                                >
                                  {subLayer.locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                                </button>
                              </div>
                            );
                          })}
                      </div>
                    );
                  })}

                  {/* Regular Layers not in any switch group */}
                  {filteredLayers
                    .filter((layer) => !(vm.character.switchGroups ?? []).some((sg) => sg.layers.includes(layer.id)))
                    .map((layer) => {
                      const isActive = layer.id === vm.activeLayerId;
                      const boundBone = layer.boundBoneId
                        ? vm.restBones.find((b) => b.id === layer.boundBoneId)
                        : null;
                      return (
                        <div
                          key={layer.id}
                          onClick={() => vm.setActiveLayerId(layer.id)}
                          onDoubleClick={() => onOpenLayerProperties(layer)}
                          className={`group h-6 pl-4 pr-1.5 rounded-[3px] flex items-center gap-1.5 text-[10px] cursor-pointer transition-colors relative ${
                            isActive
                              ? 'bg-[#2C4F59] text-white font-semibold z-10 shadow-sm'
                              : 'text-[#B6BDC8] hover:bg-[#24282F] hover:text-white'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              vm.updateLayerProps(layer.id, { visible: !layer.visible }, 'Toggle Visibility');
                            }}
                            aria-label="Toggle layer visibility"
                            className="text-[#8C95A3] hover:text-white shrink-0"
                          >
                            {layer.visible ? (
                              <Eye className="w-3 h-3" />
                            ) : (
                              <EyeOff className="w-3 h-3 opacity-45" />
                            )}
                          </button>

                          {layer.kind === 'reference' ? (
                            <ImageIcon className="w-3 h-3 text-amber-400 shrink-0" />
                          ) : (
                            <span className="w-2.5 h-2.5 rounded-full border border-[#22D3EE] bg-[#22D3EE]/25 shrink-0" />
                          )}

                          <span className="truncate flex-1">{layer.name}</span>

                          {boundBone && (
                            <span className="text-[8px] px-1 rounded bg-[#22D3EE]/20 text-[#22D3EE] shrink-0 max-w-[52px] truncate">
                              {boundBone.name}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              vm.updateLayerProps(layer.id, { locked: !layer.locked }, 'Toggle Lock');
                            }}
                            aria-label="Toggle lock"
                            className={`shrink-0 ${
                              layer.locked ? 'text-amber-400' : 'text-[#6B7280] opacity-0 group-hover:opacity-100'
                            }`}
                          >
                            {layer.locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                          </button>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            {/* Selected Layer Quick Bone-Binding Bar */}
            {vm.activeLayer && vm.activeLayer.kind !== 'reference' && (
              <div className="p-2 bg-[#16181C] border-t border-[#2B2F36] space-y-1 shrink-0">
                <div className="flex items-center justify-between text-[9px] text-[#9CA3AF]">
                  <span>Bind to Bone</span>
                  <button
                    type="button"
                    onClick={() => vm.activeLayer && onOpenLayerProperties(vm.activeLayer)}
                    className="text-[#22D3EE] hover:underline"
                  >
                    Vector Noise...
                  </button>
                </div>
                <select
                  value={vm.activeLayer.boundBoneId ?? ''}
                  onChange={(e) =>
                    vm.bindLayerToBone(vm.activeLayer!.id, e.target.value || null)
                  }
                  className="w-full h-6 bg-[#111214] border border-[#30353D] rounded-[3px] px-1.5 text-[10px] text-white outline-none focus:border-[#22D3EE]"
                >
                  <option value="">None (Unbound)</option>
                  {vm.restBones.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </>
        ) : (
          /* BONES HIERARCHY LIST (drag bone onto parent to reparent!) */
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="px-2 py-1 bg-[#191B1F] border-b border-[#2B2F36] flex items-center justify-between text-[9px] text-[#9CA3AF] shrink-0">
              <span>Drag bone onto parent</span>
              <button
                type="button"
                onClick={vm.addHumanoidPreset}
                className="text-[#22D3EE] font-semibold hover:underline"
              >
                + Humanoid
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto px-1 py-1 space-y-[1px]">
              {boneTree.length === 0 ? (
                <div className="p-3 text-center text-[10px] text-[#6B7280]">
                  No bones yet. Use Add Bone or + Humanoid.
                </div>
              ) : (
                boneTree.map(({ bone, depth }) => {
                  const isSelected = bone.id === vm.selectedBoneId;
                  return (
                    <div
                      key={bone.id}
                      draggable
                      onDragStart={() => setDragBoneId(bone.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragBoneId && dragBoneId !== bone.id) {
                          vm.reparentBone(dragBoneId, bone.id);
                        }
                        setDragBoneId(null);
                      }}
                      onClick={() => vm.setSelectedBoneId(bone.id)}
                      style={{ paddingLeft: `${8 + depth * 12}px` }}
                      className={`h-6 pr-1.5 rounded-[3px] flex items-center gap-1.5 text-[10px] cursor-pointer ${
                        isSelected
                          ? 'bg-[#2C4F59] text-white font-semibold'
                          : 'text-[#B6BDC8] hover:bg-[#24282F] hover:text-white'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: bone.color }}
                      />
                      <span className="truncate flex-1">{bone.name}</span>
                      {bone.parentId ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            vm.reparentBone(bone.id, null);
                          }}
                          title="Disconnect from parent"
                          className="text-[8px] px-1 rounded bg-[#2F343D] text-[#9CA3AF] hover:text-white"
                        >
                          Root
                        </button>
                      ) : (
                        <span className="text-[8px] text-[#22D3EE]">ROOT</span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
