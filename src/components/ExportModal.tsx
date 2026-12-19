import React, { useState } from 'react';
import { Download, Film, Image as ImageIcon, Layers, Share2, X } from 'lucide-react';
import {
  Character,
  SwitchGroupHelper,
  createZipBlob,
  dataUrlToUint8Array,
  evaluateBonesAtFrame,
  renderCharacterLayers,
} from '../shared-core';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  character: Character;
  currentFrame: number;
  fps: number;
  totalFrames: number;
  onToast?: (msg: string) => void;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  character,
  currentFrame,
  fps,
  totalFrames,
  onToast,
}) => {
  const [resolution, setResolution] = useState<'720p' | '1080p'>('720p');
  const [exportFps, setExportFps] = useState<24 | 30>(fps === 30 ? 30 : 24);
  const [transparentPng, setTransparentPng] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState('');

  if (!isOpen) return null;

  const getOutputSize = () => {
    const height = resolution === '1080p' ? 1080 : 720;
    const aspect = character.width / Math.max(1, character.height);
    const width = Math.round(height * aspect);
    return { width, height };
  };

  const renderFrameToCanvas = (
    canvas: HTMLCanvasElement,
    frame: number,
    transparent: boolean
  ) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!transparent) {
      ctx.fillStyle = character.backgroundColor || '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    const scaleX = canvas.width / character.width;
    const scaleY = canvas.height / character.height;

    const restBones = character.bones ?? [];
    const posedBones = evaluateBonesAtFrame(restBones, character.boneKeyframes ?? [], frame);
    const switchIndices = SwitchGroupHelper.evaluateSwitchIndicesAtFrame(
      character.switchGroups ?? [],
      character.switchKeyframes ?? [],
      frame
    );

    ctx.save();
    ctx.scale(scaleX, scaleY);
    renderCharacterLayers(ctx, {
      layers: character.layers,
      restBones,
      posedBones,
      pointBindings: character.pointBindings ?? {},
      switchGroups: character.switchGroups ?? [],
      switchIndices,
      frame,
      includeReferences: false, // NEVER include Reference layers in PNG/MP4 exports
    });
    ctx.restore();
  };

  const handleExportCurrentPng = () => {
    const { width, height } = getOutputSize();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    renderFrameToCanvas(canvas, currentFrame, transparentPng);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const safeName = character.name.replace(/[^a-zA-Z0-9_-]+/g, '_');
      triggerDownload(blob, `${safeName}_frame_${String(currentFrame).padStart(4, '0')}.png`);
      onToast?.(`Exported Frame ${currentFrame} PNG`);
    }, 'image/png');
  };

  const handleExportPngSequence = async () => {
    setIsExporting(true);
    setProgress(0);
    setStatusLabel('Rendering PNG frames...');
    const { width, height } = getOutputSize();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const entries: Array<{ name: string; data: Uint8Array }> = [];
    const frameLimit = Math.min(totalFrames, 120);

    try {
      for (let f = 0; f < frameLimit; f++) {
        renderFrameToCanvas(canvas, f, transparentPng);
        const dataUrl = canvas.toDataURL('image/png');
        entries.push({
          name: `frame_${String(f).padStart(4, '0')}.png`,
          data: dataUrlToUint8Array(dataUrl),
        });
        setProgress(Math.round(((f + 1) / frameLimit) * 100));
        setStatusLabel(`Frame ${f + 1} / ${frameLimit}`);
        // Yield to keep mobile UI responsive
        await new Promise((r) => window.setTimeout(r, 0));
      }

      setStatusLabel('Building ZIP archive...');
      const zipBlob = createZipBlob(entries);
      const safeName = character.name.replace(/[^a-zA-Z0-9_-]+/g, '_');
      triggerDownload(zipBlob, `${safeName}_png_sequence.zip`);
      onToast?.(`Exported ${frameLimit} PNG frames (.zip)`);
    } catch {
      onToast?.('Failed to export PNG sequence.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportVideo = async () => {
    if (typeof MediaRecorder === 'undefined') {
      onToast?.('Video recording is not supported on this browser. Use PNG Sequence.');
      return;
    }

    setIsExporting(true);
    setProgress(0);
    setStatusLabel('Preparing video stream...');

    const { width, height } = getOutputSize();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const stream = canvas.captureStream(exportFps);

    // Attach audio track if loaded
    let audioEl: HTMLAudioElement | null = null;
    if (character.audioTrack?.audioDataUrl) {
      try {
        audioEl = new Audio(character.audioTrack.audioDataUrl);
        audioEl.crossOrigin = 'anonymous';
        const audioCtx = new AudioContext();
        const source = audioCtx.createMediaElementSource(audioEl);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(dest);
        dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
      } catch {
        // Fallback to video-only if audio capture blocked
      }
    }

    const mimeType = MediaRecorder.isTypeSupported('video/mp4')
      ? 'video/mp4'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';

    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(stream, { mimeType });
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    const donePromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    });

    recorder.start();
    if (audioEl) {
      audioEl.play().catch(() => {});
    }

    const frameCount = Math.min(totalFrames, exportFps * 12);
    const frameIntervalMs = 1000 / exportFps;

    for (let f = 0; f < frameCount; f++) {
      renderFrameToCanvas(canvas, f, false);
      setProgress(Math.round(((f + 1) / frameCount) * 100));
      setStatusLabel(`Encoding ${ext.toUpperCase()} · Frame ${f + 1} / ${frameCount}`);
      await new Promise((r) => window.setTimeout(r, frameIntervalMs));
    }

    if (audioEl) {
      audioEl.pause();
    }
    recorder.stop();
    const videoBlob = await donePromise;
    const safeName = character.name.replace(/[^a-zA-Z0-9_-]+/g, '_');
    triggerDownload(videoBlob, `${safeName}_${resolution}_${exportFps}fps.${ext}`);
    onToast?.(`Exported ${ext.toUpperCase()} video (${resolution}, ${exportFps} fps)`);
    setIsExporting(false);
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: character.name,
          text: `Check out my animation "${character.name}" created in Moho Studio!`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard?.writeText(window.location.href);
        onToast?.('Project link copied for sharing.');
      }
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={() => !isExporting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Export Animation"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#1C1E22] border border-[#32363E] rounded-2xl shadow-2xl overflow-hidden text-[#F1F3F5]"
      >
        <div className="h-12 px-4 border-b border-[#2D3138] flex items-center justify-between bg-[#15171A]">
          <h2 className="text-sm font-semibold">Export Animation</h2>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            aria-label="Close Export Modal"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#9CA3AF] hover:text-white disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Resolution & FPS options */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#9CA3AF]">Resolution</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#141619] rounded-lg border border-[#2D3138]">
                {(['720p', '1080p'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={isExporting}
                    onClick={() => setResolution(r)}
                    className={`min-h-[34px] rounded-md text-xs font-semibold transition-colors ${
                      resolution === r
                        ? 'bg-[#22D3EE] text-[#0B1114]'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#9CA3AF]">Frame Rate</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#141619] rounded-lg border border-[#2D3138]">
                {([24, 30] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    disabled={isExporting}
                    onClick={() => setExportFps(f)}
                    className={`min-h-[34px] rounded-md font-mono-tabular text-xs font-semibold transition-colors ${
                      exportFps === f
                        ? 'bg-[#22D3EE] text-[#0B1114]'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {f} fps
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#E5E7EB] cursor-pointer min-h-[36px]">
            <input
              type="checkbox"
              checked={transparentPng}
              disabled={isExporting}
              onChange={(e) => setTransparentPng(e.target.checked)}
              className="w-4 h-4 accent-[#22D3EE]"
            />
            <span>Transparent background (PNG exports)</span>
          </label>

          {/* Note about reference layers */}
          <p className="text-[11px] text-[#9CA3AF]">
            Locked Reference Pictures are automatically hidden from exported PNG and video files.
          </p>

          {/* Progress Bar */}
          {isExporting && (
            <div className="space-y-2 p-3 rounded-xl bg-[#141619] border border-[#2D3138]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#E5E7EB] truncate">{statusLabel}</span>
                <span className="font-mono-tabular text-[#22D3EE]">{progress}%</span>
              </div>
              <div className="w-full h-2 bg-[#25282E] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#22D3EE] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Export Action Buttons */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportVideo}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#22D3EE] hover:bg-[#06B6D4] text-[#0B1114] text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-40 transition-colors"
            >
              <Film className="w-4 h-4" />
              <span>Export Video (MP4 / WebM + Audio)</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isExporting}
                onClick={handleExportCurrentPng}
                className="min-h-[44px] px-3 rounded-xl bg-[#25282E] hover:bg-[#2F333B] text-[#F1F3F5] border border-[#32363E] text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-40 transition-colors"
              >
                <ImageIcon className="w-4 h-4" />
                <span>Frame {currentFrame} PNG</span>
              </button>

              <button
                type="button"
                disabled={isExporting}
                onClick={handleExportPngSequence}
                className="min-h-[44px] px-3 rounded-xl bg-[#25282E] hover:bg-[#2F333B] text-[#F1F3F5] border border-[#32363E] text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-40 transition-colors"
              >
                <Layers className="w-4 h-4" />
                <span>PNG Seq (.zip)</span>
              </button>
            </div>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleShare}
              className="w-full min-h-[40px] px-4 rounded-xl bg-[#141619] hover:bg-[#25282E] text-[#D1D5DB] border border-[#2D3138] text-xs font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Animation</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
