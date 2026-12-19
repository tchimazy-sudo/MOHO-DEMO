import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  DEFAULT_VECTOR_SETTINGS,
  Layer,
  VectorSettings,
  renderVectorStroke,
} from '../shared-core';

interface LayerPropertiesModalProps {
  layer: Layer | null;
  bones?: Array<{ id: string; name: string }>;
  onClose: () => void;
  onSave: (layerId: string, patch: Partial<Layer>) => void;
}

type PropTab = 'GENERAL' | 'CYCLING' | 'VECTORS';

/**
 * Classic Moho Layer Properties dialog with General | Cycling | Vectors tabs
 * and a live noisy-outline vector preview matching the reference screenshot.
 */
export const LayerPropertiesModal: React.FC<LayerPropertiesModalProps> = ({
  layer,
  bones = [],
  onClose,
  onSave,
}) => {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tab, setTab] = useState<PropTab>('VECTORS');
  const [name, setName] = useState('');
  const [opacity, setOpacity] = useState(1);
  const [visible, setVisible] = useState(true);
  const [locked, setLocked] = useState(false);
  const [boundBoneId, setBoundBoneId] = useState<string>('');
  const [cycleLoop, setCycleLoop] = useState(false);
  const [cycleStartFrame, setCycleStartFrame] = useState(0);
  const [cycleEndFrame, setCycleEndFrame] = useState(48);
  const [vectorSettings, setVectorSettings] = useState<VectorSettings>(DEFAULT_VECTOR_SETTINGS);
  const [animTick, setAnimTick] = useState(0);

  useEffect(() => {
    if (!layer) return;
    setName(layer.name);
    setOpacity(layer.opacity);
    setVisible(layer.visible);
    setLocked(Boolean(layer.locked));
    setBoundBoneId(layer.boundBoneId ?? '');
    setCycleLoop(Boolean(layer.cycleLoop));
    setCycleStartFrame(layer.cycleStartFrame ?? 0);
    setCycleEndFrame(layer.cycleEndFrame ?? 48);
    setVectorSettings({ ...DEFAULT_VECTOR_SETTINGS, ...(layer.vectorSettings ?? {}) });
  }, [layer]);

  // Animate live preview when Animated noise is checked
  useEffect(() => {
    if (!layer || tab !== 'VECTORS' || !vectorSettings.animatedNoise) return;
    const timer = window.setInterval(() => setAnimTick((t) => t + 1), 160);
    return () => window.clearInterval(timer);
  }, [layer, tab, vectorSettings.animatedNoise]);

  // Render live noisy circle preview (just like Moho's Layer Properties -> Vectors box)
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !layer || tab !== 'VECTORS') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = 180;
    const h = 180;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const r = 56;
    const pts = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return { id: `p_${i}`, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
    });

    renderVectorStroke(
      ctx,
      {
        id: 'preview_circle',
        points: pts,
        color: '#111827',
        fillColor: '#5B9BD5',
        strokeWidth: 2,
        closed: true,
        shapeKind: 'circle',
      },
      pts,
      vectorSettings,
      1,
      animTick
    );

    ctx.restore();
  }, [animTick, layer, tab, vectorSettings]);

  if (!layer) return null;

  const handleApply = () => {
    onSave(layer.id, {
      name: name.trim() || layer.name,
      opacity,
      visible,
      locked,
      boundBoneId: boundBoneId || null,
      cycleLoop,
      cycleStartFrame,
      cycleEndFrame,
      vectorSettings,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Layer Properties"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#1C1E22] border border-[#32363E] rounded-2xl shadow-2xl overflow-hidden text-[#F1F3F5]"
      >
        {/* Header */}
        <div className="h-12 px-4 border-b border-[#2D3138] flex items-center justify-between bg-[#15171A]">
          <h2 className="text-sm font-semibold">Layer Properties — {layer.name}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Layer Properties"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#25282E]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Classic Moho Tabs: General | Cycling | Vectors */}
        <div className="px-4 pt-3 border-b border-[#2D3138] flex items-center gap-1 bg-[#181A1E]">
          {(['GENERAL', 'CYCLING', 'VECTORS'] as PropTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-2 text-xs font-semibold rounded-t-lg transition-colors whitespace-nowrap ${
                tab === t
                  ? 'bg-[#1C1E22] text-[#22D3EE] border-t border-x border-[#32363E]'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {t === 'GENERAL' ? 'General' : t === 'CYCLING' ? 'Cycling' : 'Vectors'}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 min-h-[260px]">
          {tab === 'GENERAL' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#D1D5DB]">Layer Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[40px] bg-[#141619] border border-[#32363E] rounded-lg px-3 text-sm text-white outline-none focus:border-[#22D3EE]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#D1D5DB]">Opacity</span>
                  <span className="font-mono-tabular text-[#22D3EE]">
                    {Math.round(opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.01}
                  value={opacity}
                  onChange={(e) => setOpacity(Number(e.target.value))}
                  className="w-full accent-[#22D3EE] cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs text-[#E5E7EB] cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={visible}
                    onChange={(e) => setVisible(e.target.checked)}
                    className="w-4 h-4 accent-[#22D3EE]"
                  />
                  <span>Visible</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-[#E5E7EB] cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={locked}
                    onChange={(e) => setLocked(e.target.checked)}
                    className="w-4 h-4 accent-[#22D3EE]"
                  />
                  <span>Lock Layer</span>
                </label>
              </div>

              {bones.length > 0 && layer.kind !== 'reference' && (
                <div className="space-y-1.5 pt-2 border-t border-[#2D3138]">
                  <label className="text-xs font-medium text-[#D1D5DB]">
                    Bind Layer to Bone
                  </label>
                  <select
                    value={boundBoneId}
                    onChange={(e) => setBoundBoneId(e.target.value)}
                    className="w-full min-h-[40px] bg-[#141619] border border-[#32363E] rounded-lg px-3 text-xs text-white outline-none focus:border-[#22D3EE]"
                  >
                    <option value="">None (Free Layer)</option>
                    {bones.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {tab === 'CYCLING' && (
            <div className="space-y-4">
              <label className="flex items-center gap-2.5 text-sm text-[#E5E7EB] cursor-pointer min-h-[40px]">
                <input
                  type="checkbox"
                  checked={cycleLoop}
                  onChange={(e) => setCycleLoop(e.target.checked)}
                  className="w-4 h-4 accent-[#22D3EE]"
                />
                <span>Enable Layer Animation Cycling</span>
              </label>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-[#9CA3AF]">Start Frame</label>
                  <input
                    type="number"
                    min={0}
                    value={cycleStartFrame}
                    onChange={(e) => setCycleStartFrame(Math.max(0, Number(e.target.value)))}
                    className="w-full min-h-[40px] bg-[#141619] border border-[#32363E] rounded-lg px-3 font-mono-tabular text-sm text-white outline-none focus:border-[#22D3EE]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-[#9CA3AF]">End Frame</label>
                  <input
                    type="number"
                    min={1}
                    value={cycleEndFrame}
                    onChange={(e) => setCycleEndFrame(Math.max(1, Number(e.target.value)))}
                    className="w-full min-h-[40px] bg-[#141619] border border-[#32363E] rounded-lg px-3 font-mono-tabular text-sm text-white outline-none focus:border-[#22D3EE]"
                  />
                </div>
              </div>
              <p className="text-xs text-[#9CA3AF]">
                Repeating keyframes between start and end frames creates seamless walk cycles and idle loops.
              </p>
            </div>
          )}

          {tab === 'VECTORS' && (
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_184px] gap-5 items-start">
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#D1D5DB]">Vector Settings</p>

                <label className="flex items-center gap-2.5 text-xs text-[#E5E7EB] cursor-pointer min-h-[30px]">
                  <input
                    type="checkbox"
                    checked={vectorSettings.scaleCompensation}
                    onChange={(e) =>
                      setVectorSettings((s) => ({ ...s, scaleCompensation: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#22D3EE]"
                  />
                  <span>Scale compensation</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs text-[#E5E7EB] cursor-pointer min-h-[30px]">
                  <input
                    type="checkbox"
                    checked={vectorSettings.noisyOutlines}
                    onChange={(e) =>
                      setVectorSettings((s) => ({ ...s, noisyOutlines: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#22D3EE]"
                  />
                  <span>Noisy outlines</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs text-[#E5E7EB] cursor-pointer min-h-[30px]">
                  <input
                    type="checkbox"
                    checked={vectorSettings.noisyShapes}
                    onChange={(e) =>
                      setVectorSettings((s) => ({ ...s, noisyShapes: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#22D3EE]"
                  />
                  <span>Noisy shapes</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs text-[#E5E7EB] cursor-pointer min-h-[30px]">
                  <input
                    type="checkbox"
                    checked={vectorSettings.animatedNoise}
                    onChange={(e) =>
                      setVectorSettings((s) => ({ ...s, animatedNoise: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#22D3EE]"
                  />
                  <span>Animated noise</span>
                </label>

                <div className="pt-2 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="noise-offset" className="text-xs text-[#D1D5DB]">
                      Offset (pixels)
                    </label>
                    <input
                      id="noise-offset"
                      type="number"
                      min={0}
                      max={40}
                      step={0.5}
                      value={vectorSettings.noiseOffset}
                      onChange={(e) =>
                        setVectorSettings((s) => ({
                          ...s,
                          noiseOffset: Math.max(0, Math.min(40, Number(e.target.value))),
                        }))
                      }
                      className="w-20 min-h-[34px] bg-[#141619] border border-[#32363E] rounded-md px-2 font-mono-tabular text-xs text-white text-right outline-none focus:border-[#22D3EE]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="noise-scale" className="text-xs text-[#D1D5DB]">
                      Scale (pixels)
                    </label>
                    <input
                      id="noise-scale"
                      type="number"
                      min={8}
                      max={120}
                      value={vectorSettings.noiseScale}
                      onChange={(e) =>
                        setVectorSettings((s) => ({
                          ...s,
                          noiseScale: Math.max(8, Math.min(120, Number(e.target.value))),
                        }))
                      }
                      className="w-20 min-h-[34px] bg-[#141619] border border-[#32363E] rounded-md px-2 font-mono-tabular text-xs text-white text-right outline-none focus:border-[#22D3EE]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="extra-lines" className="text-xs text-[#D1D5DB]">
                      Extra lines
                    </label>
                    <input
                      id="extra-lines"
                      type="number"
                      min={0}
                      max={4}
                      value={vectorSettings.extraLines}
                      onChange={(e) =>
                        setVectorSettings((s) => ({
                          ...s,
                          extraLines: Math.max(0, Math.min(4, Math.floor(Number(e.target.value)))),
                        }))
                      }
                      className="w-20 min-h-[34px] bg-[#141619] border border-[#32363E] rounded-md px-2 font-mono-tabular text-xs text-white text-right outline-none focus:border-[#22D3EE]"
                    />
                  </div>
                </div>
              </div>

              {/* Live Vector Preview Canvas (classic Moho blue circle box) */}
              <div className="flex flex-col items-center gap-2">
                <canvas
                  ref={previewCanvasRef}
                  className="w-[180px] h-[180px] rounded-xl border border-[#32363E] bg-white shadow-inner"
                />
                <span className="text-[11px] text-[#9CA3AF]">Live outline preview</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#2D3138] bg-[#15171A] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-lg text-xs font-medium text-[#D1D5DB] bg-[#25282E] hover:bg-[#2F333B] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="min-h-[40px] px-5 rounded-lg text-xs font-semibold text-[#0B1114] bg-[#22D3EE] hover:bg-[#06B6D4] transition-colors"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};
