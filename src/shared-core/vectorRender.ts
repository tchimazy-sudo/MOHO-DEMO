import { Layer, StagePoint, VectorSettings, VectorStroke } from './models';
import { BindPoints, BindPointsHelper, Bone } from './rigModels';
import { SwitchGroupHelper, transformPointByBone } from './animateModels';
import type { SwitchGroup } from './animateModels';

/**
 * Deterministic hash noise in [-1, 1] for authentic Moho hand-drawn vector jitter.
 */
function hashNoise(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return (x - Math.floor(x)) * 2 - 1;
}

/**
 * Subdivides a stroke polyline and displaces points perpendicular to segments
 * based on Moho VectorSettings (Offset, Scale, Animated Noise).
 */
export function applyVectorNoise(
  points: StagePoint[],
  closed: boolean,
  settings: VectorSettings,
  seedOffset: number,
  frameSeed: number
): StagePoint[] {
  const offset = Math.max(0, Math.min(40, settings.noiseOffset));
  const scale = Math.max(8, Math.min(120, settings.noiseScale));
  if (offset <= 0.1 || points.length < 2) return points;

  const result: StagePoint[] = [];
  const segCount = closed ? points.length : points.length - 1;
  const animShift = settings.animatedNoise ? frameSeed * 19.37 : 0;

  for (let i = 0; i < segCount; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.01) continue;

    const nx = -dy / len;
    const ny = dx / len;
    const steps = Math.max(1, Math.min(14, Math.ceil(len / scale)));

    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const baseX = a.x + dx * t;
      const baseY = a.y + dy * t;
      const n = hashNoise(i * 31.7 + s * 7.3 + seedOffset * 13.1 + animShift);
      result.push({
        x: baseX + nx * n * offset * 0.55,
        y: baseY + ny * n * offset * 0.55,
      });
    }
  }

  if (!closed && points.length > 0) {
    const last = points[points.length - 1];
    const n = hashNoise(points.length * 41.3 + seedOffset * 13.1 + animShift);
    result.push({ x: last.x + n * offset * 0.35, y: last.y - n * offset * 0.35 });
  }

  return result;
}

export function traceSmoothStrokePath(
  ctx: CanvasRenderingContext2D,
  points: StagePoint[],
  closed: boolean,
  smooth: boolean
): void {
  if (points.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  if (!smooth || points.length < 3) {
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    if (closed) ctx.closePath();
    return;
  }

  const n = points.length;
  const segCount = closed ? n : n - 1;
  for (let i = 0; i < segCount; i++) {
    const p0 = points[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[closed ? (i + 2) % n : Math.min(n - 1, i + 2)];

    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2.x, p2.y);
  }
  if (closed) ctx.closePath();
}

export function renderVectorStroke(
  ctx: CanvasRenderingContext2D,
  stroke: VectorStroke,
  points: StagePoint[],
  settings: VectorSettings | undefined,
  strokeSeed: number,
  frameSeed: number
): void {
  if (points.length === 0) return;

  if (points.length === 1) {
    const pt = points[0];
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, Math.max(2.5, stroke.strokeWidth / 2), 0, Math.PI * 2);
    ctx.fillStyle = stroke.color;
    ctx.fill();
    return;
  }

  const isSmooth = stroke.shapeKind !== 'rectangle' && stroke.shapeKind !== 'line';
  const useNoisyShapes = Boolean(settings?.noisyShapes && settings.noiseOffset > 0.1);
  const useNoisyOutlines = Boolean(settings?.noisyOutlines && settings.noiseOffset > 0.1);

  const shapePts =
    useNoisyShapes && settings
      ? applyVectorNoise(points, stroke.closed, settings, strokeSeed, frameSeed)
      : points;

  if (stroke.fillColor) {
    traceSmoothStrokePath(ctx, shapePts, stroke.closed, isSmooth || useNoisyShapes);
    ctx.fillStyle = stroke.fillColor;
    ctx.fill();
  }

  const outlinePts =
    useNoisyOutlines && settings
      ? applyVectorNoise(points, stroke.closed, settings, strokeSeed + 3, frameSeed)
      : shapePts;

  ctx.strokeStyle = stroke.color;
  ctx.lineWidth = stroke.strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  traceSmoothStrokePath(ctx, outlinePts, stroke.closed, isSmooth || useNoisyOutlines || useNoisyShapes);
  ctx.stroke();

  const extraLines = settings ? Math.max(0, Math.min(4, Math.floor(settings.extraLines))) : 0;
  if (extraLines > 0 && settings) {
    for (let e = 1; e <= extraLines; e++) {
      const extraPts = applyVectorNoise(
        points,
        stroke.closed,
        { ...settings, noiseOffset: Math.max(3, settings.noiseOffset) },
        strokeSeed + e * 17,
        frameSeed
      );
      ctx.save();
      ctx.globalAlpha = ctx.globalAlpha * 0.55;
      ctx.lineWidth = Math.max(1, stroke.strokeWidth * 0.72);
      traceSmoothStrokePath(ctx, extraPts, stroke.closed, true);
      ctx.stroke();
      ctx.restore();
    }
  }
}

export function renderReferenceLayerImage(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  imageCache: Map<string, HTMLImageElement>
): void {
  if (!layer.referenceImageDataUrl || !layer.referenceTransform) return;

  let img = imageCache.get(layer.referenceImageDataUrl);
  if (!img) {
    img = new Image();
    img.src = layer.referenceImageDataUrl;
    imageCache.set(layer.referenceImageDataUrl, img);
  }
  if (!img.complete || img.naturalWidth === 0) return;

  const t = layer.referenceTransform;
  const w = layer.referenceWidth || img.naturalWidth;
  const h = layer.referenceHeight || img.naturalHeight;

  ctx.save();
  ctx.globalAlpha = layer.opacity;
  ctx.translate(t.x, t.y);
  ctx.rotate(t.rotation);
  ctx.scale(t.scaleX * (t.flipX ? -1 : 1), t.scaleY * (t.flipY ? -1 : 1));
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

export interface RenderStageOptions {
  layers: Layer[];
  restBones?: Bone[];
  posedBones?: Bone[];
  pointBindings?: BindPoints;
  switchGroups?: SwitchGroup[];
  switchIndices?: Record<string, number>;
  frame?: number;
  alphaScale?: number;
  includeReferences?: boolean;
  imageCache?: Map<string, HTMLImageElement>;
}

/**
 * Shared renderer used by Draw, Rig, Animate, and Export (excludes reference layers on export).
 */
export function renderCharacterLayers(
  ctx: CanvasRenderingContext2D,
  opts: RenderStageOptions
): void {
  const {
    layers,
    restBones = [],
    posedBones = [],
    pointBindings = {},
    switchGroups = [],
    switchIndices,
    frame = 0,
    alphaScale = 1,
    includeReferences = true,
    imageCache,
  } = opts;

  const restBoneById = new Map(restBones.map((b) => [b.id, b]));
  const posedBoneById = new Map(posedBones.map((b) => [b.id, b]));
  const frameSeed = Math.floor(frame / 3);

  const { controlledLayerIds, activeLayerIds } = SwitchGroupHelper.getSwitchVisibility(
    switchGroups,
    switchIndices
  );

  for (let lIdx = layers.length - 1; lIdx >= 0; lIdx--) {
    const layer = layers[lIdx];
    if (!layer.visible) continue;
    if (layer.kind === 'reference') {
      if (includeReferences && imageCache) {
        renderReferenceLayerImage(ctx, layer, imageCache);
      }
      continue;
    }
    if (controlledLayerIds.has(layer.id) && !activeLayerIds.has(layer.id)) {
      continue;
    }

    // Lush Moho Pro purple-to-magenta gradient sky backdrop for starter dragon scene
    if (layer.id === 'layer_backdrop') {
      ctx.save();
      ctx.globalAlpha = layer.opacity * alphaScale;
      const grad = ctx.createLinearGradient(0, 0, 1100, 800);
      grad.addColorStop(0, '#5137A3');
      grad.addColorStop(0.5, '#9245A5');
      grad.addColorStop(1, '#E068A8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1200, 800);

      // Subtle atmospheric soft glow & dust motes
      const rad = ctx.createRadialGradient(780, 260, 40, 780, 260, 480);
      rad.addColorStop(0, 'rgba(255, 190, 225, 0.28)');
      rad.addColorStop(1, 'rgba(81, 55, 163, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, 1200, 800);

      const motes = [
        [140, 120, 2.5], [260, 210, 2], [440, 95, 3], [610, 150, 2],
        [890, 120, 2.8], [1040, 240, 2.2], [950, 440, 2], [1120, 130, 3],
        [190, 340, 2], [730, 90, 2.2], [510, 520, 1.8], [1020, 620, 2.4],
      ];
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      for (const [mx, my, mr] of motes) {
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      continue;
    }

    const layerRestBone = layer.boundBoneId ? restBoneById.get(layer.boundBoneId) : undefined;
    const layerPosedBone = layer.boundBoneId ? posedBoneById.get(layer.boundBoneId) : undefined;

    ctx.save();
    ctx.globalAlpha = layer.opacity * alphaScale;

    for (let sIdx = 0; sIdx < layer.strokes.length; sIdx++) {
      const stroke = layer.strokes[sIdx];
      if (stroke.points.length === 0) continue;

      const transformedPts = stroke.points.map((pt) => {
        const ptBoneId = BindPointsHelper.getBoundBoneId(pointBindings, pt.id);
        if (ptBoneId) {
          const rest = restBoneById.get(ptBoneId);
          const posed = posedBoneById.get(ptBoneId);
          if (rest && posed) return transformPointByBone(pt, rest, posed);
        }
        if (layerRestBone && layerPosedBone) {
          return transformPointByBone(pt, layerRestBone, layerPosedBone);
        }
        return pt;
      });

      renderVectorStroke(
        ctx,
        stroke,
        transformedPts,
        layer.vectorSettings,
        lIdx * 100 + sIdx * 7,
        frameSeed
      );
    }

    ctx.restore();
  }
}
