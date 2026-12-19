import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Diamond,
  Layers,
  Music,
  Pause,
  Play,
  Plus,
  Repeat,
  SkipBack,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { KeyframeEasing, SwitchGroup } from '../shared-core';
import { AnimateViewModel } from './useAnimateViewModel';

interface TimelinePanelProps {
  viewModel: AnimateViewModel;
}

const FRAME_WIDTH = 18;

interface DropdownTarget {
  switchGroup: SwitchGroup;
  frame: number;
  clientX: number;
  clientY: number;
}

export const TimelinePanel: React.FC<TimelinePanelProps> = ({ viewModel }) => {
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const waveformCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const timelineScrollRef = useRef<HTMLDivElement | null>(null);
  const isScrubbingRef = useRef(false);
  const draggingKfRef = useRef<{
    type: 'bone' | 'switch';
    fromFrame: number;
    switchGroupId?: string;
    moved: boolean;
  } | null>(null);
  const [dropdownTarget, setDropdownTarget] = useState<DropdownTarget | null>(null);

  const {
    character,
    audioTrack,
    switchGroups,
    switchKeyframes,
    boneKeyframes,
    activeSwitchIndices,
    selectedKeyframeFrame,
    currentFrame,
    fps,
    totalFrames,
    isPlaying,
    loopPlayback,
    onionSkin,
    relativeOnions,
    selectedLayerOnly,
  } = viewModel;

  const layerNameById = new Map(character.layers.map((l) => [l.id, l.name]));
  const trackTotalWidth = totalFrames * FRAME_WIDTH;
  const uniqueBoneFrames = Array.from(new Set(boneKeyframes.map((k) => k.frame))).sort((a, b) => a - b);

  const selectedEasing: KeyframeEasing =
    selectedKeyframeFrame !== null
      ? boneKeyframes.find((k) => k.frame === selectedKeyframeFrame)?.easing ?? 'linear'
      : 'linear';

  const handleAudioImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await viewModel.importAudioFile(file);
    e.target.value = '';
  };

  useEffect(() => {
    const canvas = waveformCanvasRef.current;
    if (!canvas || !audioTrack) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = Math.max(1, audioTrack.durationFrames * FRAME_WIDTH);
    const height = 38;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = audioTrack.muted ? 'rgba(107, 114, 128, 0.14)' : 'rgba(34, 211, 238, 0.15)';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = audioTrack.muted ? '#4B5563' : '#22D3EE';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

    const peaks = audioTrack.waveformData;
    if (peaks.length > 0) {
      const midY = height / 2;
      const barStep = width / peaks.length;
      ctx.fillStyle = audioTrack.muted ? '#6B7280' : '#22D3EE';
      for (let i = 0; i < peaks.length; i++) {
        const amp = peaks[i];
        const barH = Math.max(2, amp * (height - 8));
        ctx.fillRect(i * barStep, midY - barH / 2, Math.max(1, barStep - 0.6), barH);
      }
    }
    ctx.restore();
  }, [audioTrack]);

  const seekFromRulerPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const frame = Math.max(0, Math.min(totalFrames - 1, Math.floor(localX / FRAME_WIDTH)));
    viewModel.seekToFrame(frame);
  };

  useEffect(() => {
    if (!isPlaying || !timelineScrollRef.current) return;
    const container = timelineScrollRef.current;
    const playheadX = currentFrame * FRAME_WIDTH;
    const viewLeft = container.scrollLeft;
    const viewRight = viewLeft + container.clientWidth - 210;
    if (playheadX < viewLeft || playheadX > viewRight) {
      container.scrollLeft = Math.max(0, playheadX - 120);
    }
  }, [currentFrame, isPlaying]);

  return (
    <section
      aria-label="Animation Timeline"
      className="h-64 sm:h-72 shrink-0 bg-[#15171A] border-t border-[#2D3138] flex flex-col select-none"
    >
      {/* Transport + Keyframes + Rel. onions / Sel. layer only + Audio */}
      <div className="h-11 px-2.5 sm:px-3 border-b border-[#2D3138] bg-[#1C1E22] flex items-center justify-between gap-2 overflow-x-auto shrink-0">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={viewModel.stopPlayback}
            aria-label="Stop"
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#25282E]"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => viewModel.seekToFrame(currentFrame - 1)}
            aria-label="Previous Frame"
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#25282E]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={viewModel.togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="min-h-[32px] px-2.5 flex items-center gap-1 rounded-md text-xs font-semibold text-[#0B1114] bg-[#22D3EE] hover:bg-[#06B6D4] whitespace-nowrap"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => viewModel.seekToFrame(currentFrame + 1)}
            aria-label="Next Frame"
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#25282E]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-[#2D3138] mx-1" />

          <span className="font-mono-tabular text-[11px] text-[#F1F3F5] bg-[#111214] border border-[#2D3138] rounded px-1.5 py-0.5 whitespace-nowrap">
            Frame {currentFrame}
          </span>

          <select
            value={fps}
            onChange={(e) => viewModel.setFps(Number(e.target.value))}
            aria-label="Frames per second"
            className="bg-[#111214] border border-[#2D3138] rounded px-1.5 py-1 font-mono-tabular text-[11px] text-[#D1D5DB] outline-none"
          >
            <option value={12}>12 fps</option>
            <option value={24}>24 fps</option>
            <option value={30}>30 fps</option>
          </select>

          <button
            type="button"
            onClick={viewModel.addKeyframeAtCurrentFrame}
            title="Add Keyframe at current frame"
            className="min-h-[30px] px-2 flex items-center gap-1 rounded-md text-[11px] font-semibold bg-[#22D3EE]/15 hover:bg-[#22D3EE]/25 text-[#22D3EE] border border-[#22D3EE]/40 whitespace-nowrap"
          >
            <Plus className="w-3 h-3" />
            <span>Keyframe</span>
          </button>

          <button
            type="button"
            onClick={() =>
              viewModel.removeKeyframeAtFrame(
                selectedKeyframeFrame !== null ? selectedKeyframeFrame : currentFrame
              )
            }
            title="Remove Keyframe"
            aria-label="Remove Keyframe"
            className="min-h-[30px] px-2 flex items-center gap-1 rounded-md text-[11px] font-medium bg-[#7F1D1D]/25 hover:bg-[#7F1D1D]/45 text-[#FCA5A5] border border-[#991B1B]/40 whitespace-nowrap"
          >
            <Trash2 className="w-3 h-3" />
            <span className="hidden md:inline">Remove</span>
          </button>

          {selectedKeyframeFrame !== null && (
            <select
              value={selectedEasing}
              onChange={(e) =>
                viewModel.setKeyframeEasing(selectedKeyframeFrame, e.target.value as KeyframeEasing)
              }
              aria-label="Keyframe easing"
              className="bg-[#111214] border border-[#22D3EE]/50 rounded px-1.5 py-1 text-[11px] text-[#22D3EE] outline-none"
            >
              <option value="linear">Linear</option>
              <option value="ease-in">Ease In</option>
              <option value="ease-out">Ease Out</option>
              <option value="step">Step</option>
            </select>
          )}

          <div className="h-4 w-px bg-[#2D3138] mx-1 hidden sm:block" />

          <button
            type="button"
            onClick={() => viewModel.setLoopPlayback(!loopPlayback)}
            aria-pressed={loopPlayback}
            title="Loop Playback"
            className={`min-h-[30px] px-2 flex items-center gap-1 rounded-md text-[11px] border ${
              loopPlayback
                ? 'bg-[#25282E] border-[#22D3EE] text-[#22D3EE]'
                : 'bg-[#15171A] border-[#2D3138] text-[#9CA3AF]'
            }`}
          >
            <Repeat className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => viewModel.setOnionSkin(!onionSkin)}
            aria-pressed={onionSkin}
            title="Onion Skin"
            className={`min-h-[30px] px-2 flex items-center gap-1 rounded-md text-[11px] border whitespace-nowrap ${
              onionSkin
                ? 'bg-[#25282E] border-[#22D3EE] text-[#22D3EE]'
                : 'bg-[#15171A] border-[#2D3138] text-[#9CA3AF]'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span className="hidden lg:inline">Onion</span>
          </button>

          <label className="hidden xl:flex items-center gap-1 text-[11px] text-[#9CA3AF] cursor-pointer whitespace-nowrap ml-1">
            <input
              type="checkbox"
              checked={relativeOnions}
              onChange={(e) => viewModel.setRelativeOnions(e.target.checked)}
              className="accent-[#22D3EE]"
            />
            <span>Rel. onions</span>
          </label>

          <label className="hidden xl:flex items-center gap-1 text-[11px] text-[#9CA3AF] cursor-pointer whitespace-nowrap ml-1">
            <input
              type="checkbox"
              checked={selectedLayerOnly}
              onChange={(e) => viewModel.setSelectedLayerOnly(e.target.checked)}
              className="accent-[#22D3EE]"
            />
            <span>Sel. layer only</span>
          </label>
        </div>

        {/* Right: Audio Import + Auto Lip Sync */}
        <div className="flex items-center gap-1.5 shrink-0">
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.ogg,.m4a"
            onChange={handleAudioImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => audioInputRef.current?.click()}
            className="min-h-[30px] px-2 flex items-center gap-1 rounded-md text-[11px] font-medium text-[#D1D5DB] bg-[#25282E] hover:bg-[#31363F] border border-[#2D3138] whitespace-nowrap"
          >
            <Music className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Audio</span>
          </button>
          <button
            type="button"
            onClick={viewModel.runAutoLipSync}
            disabled={!audioTrack || switchGroups.length === 0}
            className="min-h-[30px] px-2.5 flex items-center gap-1 rounded-md text-[11px] font-semibold text-[#0B1114] bg-[#22D3EE] hover:bg-[#06B6D4] disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Lip Sync</span>
          </button>
        </div>
      </div>

      {/* Scrollable Tracks */}
      <div ref={timelineScrollRef} className="flex-1 overflow-auto relative">
        <div className="min-w-max flex flex-col">
          {/* Ruler */}
          <div className="flex sticky top-0 z-20 bg-[#1C1E22] border-b border-[#2D3138]">
            <div className="w-44 sm:w-52 shrink-0 sticky left-0 z-30 bg-[#1C1E22] border-r border-[#2D3138] px-3 h-7 flex items-center justify-between text-[11px] font-semibold text-[#9CA3AF]">
              <span>Timeline</span>
              <span className="font-mono-tabular">{(currentFrame / fps).toFixed(2)}s</span>
            </div>

            <div
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                isScrubbingRef.current = true;
                seekFromRulerPointer(e);
              }}
              onPointerMove={(e) => {
                if (isScrubbingRef.current) seekFromRulerPointer(e);
              }}
              onPointerUp={() => {
                isScrubbingRef.current = false;
              }}
              style={{ width: `${trackTotalWidth}px` }}
              className="relative h-7 cursor-ew-resize"
            >
              {Array.from({ length: totalFrames }, (_, f) => {
                const isMajor = f % 6 === 0;
                return (
                  <div
                    key={f}
                    style={{ left: `${f * FRAME_WIDTH}px`, width: `${FRAME_WIDTH}px` }}
                    className="absolute top-0 bottom-0 border-l border-[#2D3138]/70 flex items-end pb-0.5 pl-1"
                  >
                    {isMajor && (
                      <span className="font-mono-tabular text-[10px] text-[#6B7280] leading-none">
                        {f}
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Playhead Cap */}
              <div
                style={{ left: `${currentFrame * FRAME_WIDTH + FRAME_WIDTH / 2}px` }}
                className="absolute top-0 bottom-0 w-0.5 bg-[#EF4444] pointer-events-none"
              >
                <div className="w-2.5 h-2.5 -ml-[4px] bg-[#EF4444] rotate-45 -mt-1" />
              </div>
            </div>
          </div>

          {/* 1. Audio Track */}
          {!selectedLayerOnly && (
            <div className="flex border-b border-[#2D3138] bg-[#111214]">
              <div className="w-44 sm:w-52 shrink-0 sticky left-0 z-10 bg-[#1C1E22] border-r border-[#2D3138] px-3 py-1.5 flex flex-col justify-center gap-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-medium text-[#F1F3F5] truncate">
                    {audioTrack ? audioTrack.filePath : 'Audio Track'}
                  </span>
                  {audioTrack && (
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={viewModel.toggleAudioMute}
                        aria-label={audioTrack.muted ? 'Unmute audio' : 'Mute audio'}
                        className="p-1 rounded text-[#9CA3AF] hover:text-white"
                      >
                        {audioTrack.muted ? (
                          <VolumeX className="w-3.5 h-3.5 text-[#EF4444]" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={viewModel.removeAudioTrack}
                        aria-label="Remove audio"
                        className="p-1 rounded text-[#9CA3AF] hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                {audioTrack ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={audioTrack.volume ?? 1}
                      onChange={(e) => viewModel.setAudioVolume(Number(e.target.value))}
                      aria-label="Audio volume"
                      className="flex-1 accent-[#22D3EE] h-1 cursor-pointer"
                    />
                    <span className="font-mono-tabular text-[10px] text-[#9CA3AF] w-7 text-right">
                      {Math.round((audioTrack.volume ?? 1) * 100)}%
                    </span>
                  </div>
                ) : (
                  <span className="text-[10px] text-[#6B7280]">No audio loaded</span>
                )}
              </div>

              <div style={{ width: `${trackTotalWidth}px` }} className="relative h-12 flex items-center">
                {audioTrack && (
                  <canvas
                    ref={waveformCanvasRef}
                    style={{
                      left: `${audioTrack.startFrame * FRAME_WIDTH}px`,
                      width: `${audioTrack.durationFrames * FRAME_WIDTH}px`,
                      height: '38px',
                    }}
                    className="absolute rounded"
                  />
                )}
                <div
                  style={{ left: `${currentFrame * FRAME_WIDTH + FRAME_WIDTH / 2}px` }}
                  className="absolute top-0 bottom-0 w-px bg-[#EF4444]/65 pointer-events-none"
                />
              </div>
            </div>
          )}

          {/* 2. Switch Group Tracks */}
          {switchGroups.map((sg) => {
            const activeIdx = activeSwitchIndices[sg.id] ?? sg.currentIndex;
            const activeLayerId = sg.layers[activeIdx];
            const activeLayerName = activeLayerId
              ? layerNameById.get(activeLayerId) ?? `Layer ${activeIdx}`
              : 'Empty';
            const groupKeyframes = switchKeyframes.filter((kf) => kf.switchGroupId === sg.id);

            return (
              <div key={sg.id} className="flex border-b border-[#2D3138] bg-[#15171A] hover:bg-[#191C21]">
                <div className="w-44 sm:w-52 shrink-0 sticky left-0 z-10 bg-[#1C1E22] border-r border-[#2D3138] px-3 py-2 flex flex-col justify-center">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#F1F3F5] truncate">{sg.name}</span>
                    <span className="text-[10px] text-[#22D3EE] font-medium truncate max-w-[78px]">
                      {activeLayerName}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#6B7280]">Tap frame to switch</span>
                </div>

                <div
                  onClick={(e) => {
                    if (draggingKfRef.current?.moved) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const frame = Math.max(
                      0,
                      Math.min(totalFrames - 1, Math.floor((e.clientX - rect.left) / FRAME_WIDTH))
                    );
                    viewModel.seekToFrame(frame);
                    setDropdownTarget({
                      switchGroup: sg,
                      frame,
                      clientX: e.clientX,
                      clientY: e.clientY,
                    });
                  }}
                  style={{ width: `${trackTotalWidth}px` }}
                  className="relative h-11 cursor-pointer"
                >
                  {Array.from({ length: Math.ceil(totalFrames / 6) }, (_, idx) => (
                    <div
                      key={idx}
                      style={{ left: `${idx * 6 * FRAME_WIDTH}px` }}
                      className="absolute top-0 bottom-0 w-px bg-[#2D3138]/40 pointer-events-none"
                    />
                  ))}

                  {groupKeyframes.map((kf) => {
                    const lId = sg.layers[kf.layerIndex];
                    const lName = lId ? layerNameById.get(lId) ?? `${kf.layerIndex}` : `${kf.layerIndex}`;
                    const shortName = lName.replace(/^Mouth\s+/i, '');
                    return (
                      <div
                        key={`${kf.switchGroupId}_${kf.frame}`}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.currentTarget.setPointerCapture(e.pointerId);
                          draggingKfRef.current = {
                            type: 'switch',
                            fromFrame: kf.frame,
                            switchGroupId: sg.id,
                            moved: false,
                          };
                        }}
                        onPointerMove={(e) => {
                          const drag = draggingKfRef.current;
                          if (!drag || drag.type !== 'switch' || drag.switchGroupId !== sg.id) return;
                          const parentRect = e.currentTarget.parentElement?.getBoundingClientRect();
                          if (!parentRect) return;
                          const targetFrame = Math.max(
                            0,
                            Math.min(totalFrames - 1, Math.floor((e.clientX - parentRect.left) / FRAME_WIDTH))
                          );
                          if (targetFrame !== drag.fromFrame) {
                            drag.moved = true;
                            viewModel.moveSwitchKeyframe(sg.id, drag.fromFrame, targetFrame);
                            drag.fromFrame = targetFrame;
                          }
                        }}
                        onPointerUp={() => {
                          window.setTimeout(() => {
                            draggingKfRef.current = null;
                          }, 20);
                        }}
                        style={{ left: `${kf.frame * FRAME_WIDTH}px`, width: `${FRAME_WIDTH}px` }}
                        title={`Frame ${kf.frame}: ${lName} (drag to move)`}
                        className="absolute top-1 bottom-1 flex flex-col items-center justify-center cursor-ew-resize"
                      >
                        <div className="w-2.5 h-2.5 rotate-45 bg-[#F59E0B] border border-[#111214]" />
                        <span className="text-[9px] font-mono-tabular text-[#FBBF24] leading-none mt-0.5 truncate max-w-[26px]">
                          {shortName}
                        </span>
                      </div>
                    );
                  })}

                  <div
                    style={{ left: `${currentFrame * FRAME_WIDTH + FRAME_WIDTH / 2}px` }}
                    className="absolute top-0 bottom-0 w-px bg-[#EF4444]/65 pointer-events-none"
                  />
                </div>
              </div>
            );
          })}

          {/* 3. Bone Pose Keyframes Track (Draggable Diamonds!) */}
          <div className="flex border-b border-[#2D3138] bg-[#15171A]">
            <div className="w-44 sm:w-52 shrink-0 sticky left-0 z-10 bg-[#1C1E22] border-r border-[#2D3138] px-3 py-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Diamond className="w-3 h-3 text-[#22D3EE]" />
                <span className="text-xs font-medium text-[#D1D5DB]">Bone Poses</span>
              </div>
              <span className="font-mono-tabular text-[10px] text-[#6B7280]">
                {boneKeyframes.length} keys
              </span>
            </div>
            <div
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const frame = Math.max(
                  0,
                  Math.min(totalFrames - 1, Math.floor((e.clientX - rect.left) / FRAME_WIDTH))
                );
                viewModel.seekToFrame(frame);
                viewModel.setSelectedKeyframeFrame(
                  uniqueBoneFrames.includes(frame) ? frame : null
                );
              }}
              style={{ width: `${trackTotalWidth}px` }}
              className="relative h-10 flex items-center cursor-pointer"
            >
              {uniqueBoneFrames.map((frame) => {
                const isSelected = selectedKeyframeFrame === frame;
                return (
                  <div
                    key={frame}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      viewModel.seekToFrame(frame);
                      viewModel.setSelectedKeyframeFrame(frame);
                      draggingKfRef.current = {
                        type: 'bone',
                        fromFrame: frame,
                        moved: false,
                      };
                    }}
                    onPointerMove={(e) => {
                      const drag = draggingKfRef.current;
                      if (!drag || drag.type !== 'bone') return;
                      const parentRect = e.currentTarget.parentElement?.getBoundingClientRect();
                      if (!parentRect) return;
                      const targetFrame = Math.max(
                        0,
                        Math.min(totalFrames - 1, Math.floor((e.clientX - parentRect.left) / FRAME_WIDTH))
                      );
                      if (targetFrame !== drag.fromFrame) {
                        drag.moved = true;
                        viewModel.moveBoneKeyframe(drag.fromFrame, targetFrame);
                        drag.fromFrame = targetFrame;
                      }
                    }}
                    onPointerUp={() => {
                      draggingKfRef.current = null;
                    }}
                    style={{ left: `${frame * FRAME_WIDTH}px`, width: `${FRAME_WIDTH}px` }}
                    title={`Bone Pose Keyframe @ Frame ${frame} (drag left/right to move)`}
                    className="absolute top-1 bottom-1 flex items-center justify-center cursor-ew-resize"
                  >
                    <div
                      className={`w-3 h-3 rotate-45 border transition-transform ${
                        isSelected
                          ? 'bg-[#FFFFFF] border-[#22D3EE] scale-125'
                          : 'bg-[#22D3EE] border-[#0B1114]'
                      }`}
                    />
                  </div>
                );
              })}

              <div
                style={{ left: `${currentFrame * FRAME_WIDTH + FRAME_WIDTH / 2}px` }}
                className="absolute top-0 bottom-0 w-px bg-[#EF4444]/65 pointer-events-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Switch Group Keyframe Dropdown */}
      {dropdownTarget && (
        <div className="fixed inset-0 z-50" onClick={() => setDropdownTarget(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              left: `${Math.min(window.innerWidth - 220, Math.max(12, dropdownTarget.clientX))}px`,
              top: `${Math.min(window.innerHeight - 260, Math.max(12, dropdownTarget.clientY - 120))}px`,
            }}
            className="fixed w-52 bg-[#1C1E22] border border-[#2D3138] rounded-xl p-2 shadow-2xl space-y-1"
          >
            <div className="px-2 py-1 border-b border-[#2D3138] flex items-center justify-between text-[11px] font-semibold text-[#F1F3F5]">
              <span>{dropdownTarget.switchGroup.name}</span>
              <span className="font-mono-tabular text-[#9CA3AF]">F {dropdownTarget.frame}</span>
            </div>
            <div className="max-h-44 overflow-y-auto space-y-0.5">
              {dropdownTarget.switchGroup.layers.map((layerId, idx) => {
                const name = layerNameById.get(layerId) ?? `Layer ${idx}`;
                const existingKf = switchKeyframes.find(
                  (kf) =>
                    kf.switchGroupId === dropdownTarget.switchGroup.id &&
                    kf.frame === dropdownTarget.frame
                );
                const isSelected = existingKf?.layerIndex === idx;
                return (
                  <button
                    key={layerId}
                    type="button"
                    onClick={() => {
                      viewModel.setSwitchKeyframe(
                        dropdownTarget.frame,
                        dropdownTarget.switchGroup.id,
                        idx
                      );
                      setDropdownTarget(null);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#22D3EE] text-[#0B1114] font-semibold'
                        : 'text-[#D1D5DB] hover:bg-[#25282E]'
                    }`}
                  >
                    <span className="truncate">{name}</span>
                    <span className="font-mono-tabular text-[10px] opacity-75">{idx}</span>
                  </button>
                );
              })}
            </div>
            {switchKeyframes.some(
              (kf) =>
                kf.switchGroupId === dropdownTarget.switchGroup.id &&
                kf.frame === dropdownTarget.frame
            ) && (
              <button
                type="button"
                onClick={() => {
                  viewModel.removeSwitchKeyframe(
                    dropdownTarget.frame,
                    dropdownTarget.switchGroup.id
                  );
                  setDropdownTarget(null);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-md text-xs text-[#FCA5A5] hover:bg-[#7F1D1D]/40 border-t border-[#2D3138] mt-1"
              >
                Remove Keyframe
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
