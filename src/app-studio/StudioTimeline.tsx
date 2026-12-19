import React, { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Mic,
  Pause,
  Play,
  Plus,
  Repeat,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  Layers,
} from 'lucide-react';
import { KeyframeEasing } from '../shared-core';
import { StudioViewModel } from './useStudioViewModel';

interface StudioTimelineProps {
  vm: StudioViewModel;
  onImportAudio: () => void;
}

const FRAME_PX = 12;

export const StudioTimeline: React.FC<StudioTimelineProps> = ({ vm, onImportAudio }) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [draggingKf, setDraggingKf] = useState<{
    type: 'bone' | 'switch';
    id: string;
    oldFrame: number;
  } | null>(null);

  const totalWidth = Math.max(720, (vm.totalFrames + 12) * FRAME_PX);

  const frameFromClientX = (clientX: number): number => {
    const el = scrollRef.current;
    if (!el) return vm.currentFrame;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left + el.scrollLeft;
    return Math.max(0, Math.min(vm.totalFrames, Math.round(x / FRAME_PX)));
  };

  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    vm.setCurrentFrame(frameFromClientX(e.clientX));
    const onMove = (ev: PointerEvent) => vm.setCurrentFrame(frameFromClientX(ev.clientX));
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startKfDrag = (
    e: React.PointerEvent,
    type: 'bone' | 'switch',
    id: string,
    oldFrame: number
  ) => {
    e.stopPropagation();
    vm.setSelectedKeyframe({ type, id, frame: oldFrame });
    vm.setCurrentFrame(oldFrame);
    setDraggingKf({ type, id, oldFrame });

    const onUp = (ev: PointerEvent) => {
      const targetFrame = frameFromClientX(ev.clientX);
      if (targetFrame !== oldFrame) {
        if (type === 'bone') vm.moveBoneKeyframe(id, oldFrame, targetFrame);
        else vm.moveSwitchKeyframe(id, oldFrame, targetFrame);
      }
      setDraggingKf(null);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointerup', onUp);
  };

  // Unique ticks every 6 frames (matches Moho's 0, 6, 12, 18, 24, 30, 36, 42...)
  const majorTicks: number[] = [];
  for (let f = 0; f <= vm.totalFrames; f += 6) majorTicks.push(f);

  const primarySwitch = vm.switchGroups[0];
  const visibleBoneKfs = vm.selectedLayerOnly && vm.selectedBoneId
    ? vm.boneKeyframes.filter((k) => k.boneId === vm.selectedBoneId)
    : vm.boneKeyframes;

  return (
    <section
      aria-label="Timeline"
      className="h-[138px] sm:h-[148px] shrink-0 bg-[#1B1D21] border-t border-[#2B2F36] flex flex-col select-none"
    >
      {/* Top Timeline Transport Strip (Screenshot 1 & 2) */}
      <div className="h-7 px-2 bg-[#21242A] border-b border-[#2E333C] flex items-center justify-between gap-2 overflow-x-auto no-scrollbar shrink-0">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => vm.setCurrentFrame(0)}
            aria-label="First frame"
            className="p-1 rounded hover:bg-[#31363F] text-[#C5CCD6]"
          >
            <SkipBack className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => vm.setCurrentFrame((f) => Math.max(0, f - 1))}
            aria-label="Previous frame"
            className="p-1 rounded hover:bg-[#31363F] text-[#C5CCD6]"
          >
            <ChevronLeft className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => vm.setIsPlaying(!vm.isPlaying)}
            aria-label={vm.isPlaying ? 'Pause' : 'Play'}
            className={`h-5 px-2 rounded-[3px] flex items-center gap-1 text-[10px] font-bold ${
              vm.isPlaying
                ? 'bg-[#22D3EE] text-[#0B1114]'
                : 'bg-[#2E333C] hover:bg-[#3B424E] text-white'
            }`}
          >
            {vm.isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={() => vm.setCurrentFrame((f) => Math.min(vm.totalFrames, f + 1))}
            aria-label="Next frame"
            className="p-1 rounded hover:bg-[#31363F] text-[#C5CCD6]"
          >
            <ChevronRight className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => vm.setCurrentFrame(vm.totalFrames)}
            aria-label="Last frame"
            className="p-1 rounded hover:bg-[#31363F] text-[#C5CCD6]"
          >
            <SkipForward className="w-3 h-3" />
          </button>

          <span className="text-[10px] text-[#9CA3AF] ml-1.5">Frame</span>
          <input
            type="number"
            min={0}
            max={vm.totalFrames}
            value={vm.currentFrame}
            onChange={(e) =>
              vm.setCurrentFrame(Math.max(0, Math.min(vm.totalFrames, Number(e.target.value))))
            }
            className="w-10 h-5 bg-[#111214] border border-[#353A44] rounded-[3px] px-1 text-center font-mono-tabular text-[10px] text-[#22D3EE] outline-none"
          />
          <span className="text-[10px] font-mono-tabular text-[#6B7280]">/ {vm.totalFrames}</span>

          <button
            type="button"
            onClick={() => vm.setLoopEnabled(!vm.loopEnabled)}
            title="Loop Playback"
            className={`ml-1 p-1 rounded ${
              vm.loopEnabled ? 'text-[#22D3EE] bg-[#22D3EE]/15' : 'text-[#6B7280] hover:text-white'
            }`}
          >
            <Repeat className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => vm.setOnionSkinEnabled(!vm.onionSkinEnabled)}
            title="Onion Skin"
            className={`p-1 rounded ${
              vm.onionSkinEnabled ? 'text-[#22D3EE] bg-[#22D3EE]/15' : 'text-[#6B7280] hover:text-white'
            }`}
          >
            <Layers className="w-3 h-3" />
          </button>
        </div>

        {/* Classic Moho checkboxes (Screenshot 1): Rel. onions | Sel. layer only */}
        <div className="hidden sm:flex items-center gap-3 text-[10px] text-[#B6BDC8] shrink-0">
          <label className="flex items-center gap-1 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={vm.relativeOnions}
              onChange={(e) => vm.setRelativeOnions(e.target.checked)}
              className="w-3 h-3 accent-[#22D3EE]"
            />
            <span>Rel. onions</span>
          </label>
          <label className="flex items-center gap-1 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={vm.selectedLayerOnly}
              onChange={(e) => vm.setSelectedLayerOnly(e.target.checked)}
              className="w-3 h-3 accent-[#22D3EE]"
            />
            <span>Sel. layer only</span>
          </label>
        </div>

        {/* Keyframe & Audio actions */}
        <div className="flex items-center gap-1 shrink-0">
          <select
            value={vm.defaultEasing}
            onChange={(e) => vm.setDefaultEasing(e.target.value as KeyframeEasing)}
            title="Keyframe Easing"
            className="h-5 bg-[#111214] border border-[#353A44] rounded-[3px] px-1 text-[9px] text-[#D1D5DB] outline-none"
          >
            <option value="linear">Linear</option>
            <option value="ease-out">Ease Out</option>
            <option value="ease-in">Ease In</option>
            <option value="step">Step</option>
          </select>
          <button
            type="button"
            onClick={vm.addKeyframeAtCurrentFrame}
            className="h-5 px-2 rounded-[3px] bg-[#22D3EE] hover:bg-[#06B6D4] text-[#0B1114] text-[10px] font-bold flex items-center gap-0.5 whitespace-nowrap"
          >
            <Plus className="w-3 h-3" />
            <span>Key</span>
          </button>
          <button
            type="button"
            onClick={vm.removeKeyframeAtCurrentFrame}
            className="h-5 px-1.5 rounded-[3px] bg-[#2E333C] hover:bg-red-500/25 text-[#D1D5DB] hover:text-red-300"
            title="Remove Keyframe"
          >
            <Trash2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onImportAudio}
            className="h-5 px-1.5 rounded-[3px] bg-[#2E333C] hover:bg-[#3A414D] text-[#E5E7EB] text-[10px] flex items-center gap-1 whitespace-nowrap"
            title="Import Audio Track"
          >
            <Volume2 className="w-3 h-3 text-[#22D3EE]" />
            <span className="hidden md:inline">Audio</span>
          </button>
          <button
            type="button"
            onClick={vm.runAutoLipSync}
            className="h-5 px-1.5 rounded-[3px] bg-[#2E333C] hover:bg-[#3A414D] text-[#FDE047] text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap"
            title="Auto Lip Sync Mouth to Audio"
          >
            <Mic className="w-3 h-3" />
            <span className="hidden md:inline">Lip Sync</span>
          </button>
        </div>
      </div>

      {/* Main Timeline Tracks Area */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Track Headers */}
        <div className="w-[104px] sm:w-[126px] shrink-0 bg-[#181A1E] border-r border-[#2B2F36] flex flex-col text-[10px]">
          <div className="h-[22px] px-2 border-b border-[#2B2F36] flex items-center text-[9px] font-semibold text-[#8C95A3] uppercase tracking-wider">
            Channels
          </div>
          <div className="h-[28px] px-2 border-b border-[#25282E] flex items-center justify-between text-[#22D3EE]">
            <span className="truncate font-semibold">Bone Pose</span>
            <span className="text-[9px] font-mono-tabular opacity-75">{visibleBoneKfs.length}</span>
          </div>
          <div className="h-[28px] px-2 border-b border-[#25282E] flex items-center justify-between text-[#FBBF24]">
            <span className="truncate font-semibold">{primarySwitch?.name ?? 'Mouth'}</span>
            {primarySwitch && (
              <select
                value={vm.switchIndices[primarySwitch.id] ?? 0}
                onChange={(e) => vm.setSwitchLayerAtCurrentFrame(primarySwitch.id, Number(e.target.value))}
                className="w-12 h-4 bg-[#111214] border border-[#353A44] rounded text-[8px] text-white outline-none"
                title="Switch mouth shape at current frame"
              >
                {primarySwitch.layers.map((lid, idx) => {
                  const lbl = vm.character.layers.find((l) => l.id === lid)?.name.replace('Mouth ', '') ?? `${idx}`;
                  return (
                    <option key={lid} value={idx}>
                      {lbl}
                    </option>
                  );
                })}
              </select>
            )}
          </div>
          <div className="h-[30px] px-2 flex items-center justify-between text-[#A78BFA]">
            <span className="truncate font-semibold">
              {vm.character.audioTrack ? 'Audio' : 'No Audio'}
            </span>
            {vm.character.audioTrack && (
              <button
                type="button"
                onClick={vm.removeAudioTrack}
                title="Remove Audio"
                className="text-[#6B7280] hover:text-red-400"
              >
                <Trash2 className="w-2.5 h-2.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right Scrollable Frame Grid */}
        <div
          ref={scrollRef}
          className="flex-1 min-w-0 overflow-x-auto overflow-y-hidden relative bg-[#16181C]"
        >
          <div style={{ width: `${totalWidth}px` }} className="h-full relative">
            {/* Dense vertical frame grid lines (Screenshot 2) */}
            <div className="absolute inset-0 pointer-events-none">
              {Array.from({ length: vm.totalFrames + 1 }, (_, f) => (
                <div
                  key={f}
                  style={{ left: `${f * FRAME_PX}px` }}
                  className={`absolute top-0 bottom-0 border-l ${
                    f % 6 === 0 ? 'border-[#333842]' : 'border-[#22262D]'
                  }`}
                />
              ))}
            </div>

            {/* Frame Ruler (0, 6, 12, 18, 24...) */}
            <div
              onPointerDown={handleRulerPointerDown}
              className="h-[22px] border-b border-[#2B2F36] bg-[#1E2025] relative cursor-ew-resize"
            >
              {majorTicks.map((f) => (
                <span
                  key={f}
                  style={{ left: `${f * FRAME_PX + 2}px` }}
                  className="absolute top-1 font-mono-tabular text-[9px] text-[#9CA3AF]"
                >
                  {f}
                </span>
              ))}
            </div>

            {/* Track 1: Bone Pose Keyframes (cyan diamonds) */}
            <div className="h-[28px] border-b border-[#25282E] relative">
              {visibleBoneKfs.map((kf) => {
                const isSel =
                  vm.selectedKeyframe?.type === 'bone' &&
                  vm.selectedKeyframe.id === kf.boneId &&
                  vm.selectedKeyframe.frame === kf.frame;
                return (
                  <button
                    key={`${kf.boneId}_${kf.frame}`}
                    type="button"
                    onPointerDown={(e) => startKfDrag(e, 'bone', kf.boneId, kf.frame)}
                    title={`Bone keyframe · Frame ${kf.frame} (drag to move)`}
                    style={{ left: `${kf.frame * FRAME_PX - 4}px` }}
                    className={`absolute top-1/2 -translate-y-1/2 w-[9px] h-[9px] rotate-45 border transition-transform ${
                      isSel
                        ? 'bg-[#FACC15] border-white scale-125 z-20'
                        : 'bg-[#22D3EE] border-[#0B1114] hover:scale-125 z-10'
                    } ${draggingKf?.oldFrame === kf.frame && draggingKf.id === kf.boneId ? 'opacity-50' : ''}`}
                  />
                );
              })}
            </div>

            {/* Track 2: Mouth Switch Keyframes (amber diamonds) */}
            <div className="h-[28px] border-b border-[#25282E] relative">
              {vm.switchKeyframes.map((kf) => {
                const isSel =
                  vm.selectedKeyframe?.type === 'switch' &&
                  vm.selectedKeyframe.id === kf.switchGroupId &&
                  vm.selectedKeyframe.frame === kf.frame;
                return (
                  <button
                    key={`${kf.switchGroupId}_${kf.frame}`}
                    type="button"
                    onPointerDown={(e) => startKfDrag(e, 'switch', kf.switchGroupId, kf.frame)}
                    title={`Switch keyframe · Frame ${kf.frame} (drag to move)`}
                    style={{ left: `${kf.frame * FRAME_PX - 4}px` }}
                    className={`absolute top-1/2 -translate-y-1/2 w-[9px] h-[9px] rotate-45 border transition-transform ${
                      isSel
                        ? 'bg-white border-[#FBBF24] scale-125 z-20'
                        : 'bg-[#FBBF24] border-[#0B1114] hover:scale-125 z-10'
                    }`}
                  />
                );
              })}
            </div>

            {/* Track 3: Audio Waveform Lane */}
            <div className="h-[30px] relative flex items-center">
              {vm.character.audioTrack ? (
                <div
                  style={{
                    left: `${vm.character.audioTrack.startFrame * FRAME_PX}px`,
                    width: `${vm.character.audioTrack.durationFrames * FRAME_PX}px`,
                  }}
                  className="absolute top-1 bottom-1 bg-[#6D28D9]/25 border border-[#8B5CF6]/50 rounded-[3px] flex items-center overflow-hidden px-0.5 gap-[1px]"
                >
                  {vm.character.audioTrack.waveformData.map((v, i) => (
                    <div
                      key={i}
                      style={{ height: `${Math.max(12, Math.round(v * 100))}%` }}
                      className="flex-1 bg-[#A78BFA] rounded-full opacity-80"
                    />
                  ))}
                </div>
              ) : (
                <span className="pl-2 text-[9px] text-[#5B6370]">
                  Import audio or send converted voice from VOICE
                </span>
              )}
            </div>

            {/* Signature Moho Red Playhead Needle */}
            <div
              style={{ left: `${vm.currentFrame * FRAME_PX}px` }}
              className="absolute top-0 bottom-0 w-[2px] bg-[#EF4444] pointer-events-none z-30"
            >
              <div className="w-2.5 h-2.5 -ml-[4px] bg-[#EF4444] rounded-b-sm shadow" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
