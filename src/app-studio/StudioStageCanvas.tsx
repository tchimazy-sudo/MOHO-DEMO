import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BindPointsHelper,
  Bone,
  StagePoint,
  SwitchGroupHelper,
  createCirclePoints,
  createLinePoints,
  createRectanglePoints,
  distanceBetween,
  evaluateBonesAtFrame,
  getBonePolygonPoints,
  getBoneTip,
  renderCharacterLayers,
  renderVectorStroke,
  simplifyVectorPoints,
} from '../shared-core';
import { useMultiTouchUndoRedo } from '../components/useMultiTouchUndoRedo';
import { isPointTool } from './studioTools';
import { StudioViewModel } from './useStudioViewModel';

interface StudioStageCanvasProps {
  vm: StudioViewModel;
}

type DragState =
  | { kind: 'pan'; startClient: StagePoint; startPan: StagePoint }
  | { kind: 'freehand'; points: StagePoint[] }
  | { kind: 'shape'; start: StagePoint; current: StagePoint }
  | { kind: 'erase' }
  | { kind: 'move_point'; layerId: string; strokeId: string; pointId: string; pushed: boolean }
  | { kind: 'move_selected_points'; lastStage: StagePoint; pushed: boolean }
  | { kind: 'move_shape'; layerId: string; strokeId: string; lastStage: StagePoint; pushed: boolean }
  | {
      kind: 'marquee';
      action: 'select' | 'bind' | 'unbind';
      start: StagePoint;
      current: StagePoint;
      additive: boolean;
    }
  | { kind: 'add_bone'; start: StagePoint; current: StagePoint }
  | { kind: 'pose_bone'; boneId: string; mode: 'move' | 'rotate'; lastStage: StagePoint; pushed: boolean }
  | { kind: 'reparent_bone'; childId: string; start: StagePoint; current: StagePoint }
  | { kind: 'strength'; boneId: string; center: StagePoint; pushed: boolean }
  | {
      kind: 'ref_transform';
      layerId: string;
      mode: 'move' | 'scale' | 'rotate';
      startStage: StagePoint;
      origX: number;
      origY: number;
      origScaleX: number;
      origScaleY: number;
      origRotation: number;
      origDist: number;
      origAngle: number;
      pushed: boolean;
    };

export const StudioStageCanvas: React.FC<StudioStageCanvasProps> = ({ vm }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const dragRef = useRef<DragState | null>(null);
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);
  const [renderTick, setRenderTick] = useState(0);

  useMultiTouchUndoRedo(containerRef, vm.undo, vm.redo);

  const clientToStage = useCallback(
    (clientX: number, clientY: number): StagePoint => {
      const container = containerRef.current;
      if (!container) return { x: 0, y: 0 };
      const rect = container.getBoundingClientRect();
      const viewW = rect.width;
      const viewH = rect.height;
      const fitScale = Math.min((viewW - 24) / vm.character.width, (viewH - 24) / vm.character.height);
      const totalScale = Math.max(0.1, fitScale * vm.zoom);
      const cx = viewW / 2 + vm.pan.x;
      const cy = viewH / 2 + vm.pan.y;
      return {
        x: (clientX - rect.left - cx) / totalScale + vm.character.width / 2,
        y: (clientY - rect.top - cy) / totalScale + vm.character.height / 2,
      };
    },
    [vm.character.width, vm.character.height, vm.zoom, vm.pan.x, vm.pan.y]
  );

  // Trigger canvas redraw on resize
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(() => setRenderTick((t) => t + 1));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const viewW = Math.max(100, Math.floor(rect.width));
    const viewH = Math.max(100, Math.floor(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (canvas.width !== Math.round(viewW * dpr) || canvas.height !== Math.round(viewH * dpr)) {
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Dark Moho studio surround canvas backdrop
    ctx.fillStyle = '#181A1E';
    ctx.fillRect(0, 0, viewW, viewH);

    const fitScale = Math.min((viewW - 24) / vm.character.width, (viewH - 24) / vm.character.height);
    const totalScale = Math.max(0.1, fitScale * vm.zoom);
    const cx = viewW / 2 + vm.pan.x;
    const cy = viewH / 2 + vm.pan.y;

    ctx.translate(cx, cy);
    ctx.scale(totalScale, totalScale);
    ctx.translate(-vm.character.width / 2, -vm.character.height / 2);

    // Stage frame shadow & background
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 28;
    ctx.fillStyle = vm.character.backgroundColor || '#2E2656';
    ctx.fillRect(0, 0, vm.character.width, vm.character.height);
    ctx.restore();

    // Clip to stage rectangle for clean artwork presentation
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, vm.character.width, vm.character.height);
    ctx.clip();

    // Optional onion skin ghosts (previous/next frames)
    if (vm.onionSkinEnabled && vm.restBones.length > 0) {
      const ghostFrames = [
        Math.max(0, vm.currentFrame - 4),
        Math.min(vm.totalFrames, vm.currentFrame + 4),
      ].filter((f) => f !== vm.currentFrame);

      for (const gf of ghostFrames) {
        const gBones = evaluateBonesAtFrame(vm.restBones, vm.boneKeyframes, gf);
        const gSwitch = SwitchGroupHelper.evaluateSwitchIndicesAtFrame(
          vm.switchGroups,
          vm.switchKeyframes,
          gf
        );
        renderCharacterLayers(ctx, {
          layers: vm.character.layers.filter((l) => l.id !== 'layer_backdrop'),
          restBones: vm.restBones,
          posedBones: gBones,
          pointBindings: vm.character.pointBindings ?? {},
          switchGroups: vm.switchGroups,
          switchIndices: gSwitch,
          frame: gf,
          alphaScale: vm.relativeOnions ? 0.16 : 0.22,
          includeReferences: false,
          imageCache: imageCacheRef.current,
        });
      }
    }

    // Main Scene Render
    renderCharacterLayers(ctx, {
      layers: vm.character.layers,
      restBones: vm.restBones,
      posedBones: vm.posedBones,
      pointBindings: vm.character.pointBindings ?? {},
      switchGroups: vm.switchGroups,
      switchIndices: vm.switchIndices,
      frame: vm.currentFrame,
      includeReferences: true,
      imageCache: imageCacheRef.current,
    });

    // Live freehand / shape drag preview
    const drag = dragRef.current;
    if (drag?.kind === 'freehand' && drag.points.length > 1) {
      renderVectorStroke(
        ctx,
        {
          id: 'preview_freehand',
          points: drag.points.map((p, i) => ({ id: `p${i}`, x: p.x, y: p.y })),
          color: vm.strokeColor,
          fillColor: vm.fillEnabled ? vm.fillColor : null,
          strokeWidth: vm.strokeWidth,
          closed: false,
          shapeKind: 'freehand',
        },
        drag.points,
        undefined,
        0,
        0
      );
    } else if (drag?.kind === 'shape') {
      const pts =
        vm.shapeKind === 'RECTANGLE'
          ? createRectanglePoints(drag.start, drag.current)
          : vm.shapeKind === 'CIRCLE'
            ? createCirclePoints(drag.start, drag.current, 12)
            : createLinePoints(drag.start, drag.current);
      renderVectorStroke(
        ctx,
        {
          id: 'preview_shape',
          points: pts,
          color: vm.strokeColor,
          fillColor: vm.shapeKind !== 'LINE' && vm.fillEnabled ? vm.fillColor : null,
          strokeWidth: vm.strokeWidth,
          closed: vm.shapeKind !== 'LINE',
          shapeKind: vm.shapeKind === 'LINE' ? 'line' : vm.shapeKind === 'CIRCLE' ? 'circle' : 'rectangle',
        },
        pts,
        undefined,
        0,
        0
      );
    }

    ctx.restore(); // end stage clip

    // Stage border outline (crisp subtle Moho viewport frame)
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.5 / totalScale;
    ctx.strokeRect(0, 0, vm.character.width, vm.character.height);

    // Selected Shape highlight halo (for SELECT_SHAPE)
    if (vm.selectedShape) {
      const sLayer = vm.character.layers.find((l) => l.id === vm.selectedShape!.layerId);
      const sStroke = sLayer?.strokes.find((st) => st.id === vm.selectedShape!.strokeId);
      if (sLayer && sStroke && sStroke.points.length >= 2) {
        const wPts = sStroke.points.map((pt) => vm.getPointWorldPos(pt, sLayer, pt.id));
        ctx.save();
        ctx.beginPath();
        wPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        if (sStroke.closed) ctx.closePath();
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3 / totalScale;
        ctx.setLineDash([7 / totalScale, 4 / totalScale]);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Subtle bounding box around 2+ selected points so users can drag anywhere inside to move the group
    if (vm.selectedPoints.length >= 2) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      const selIds = new Set(vm.selectedPoints.map((s) => s.pointId));
      for (const l of vm.character.layers) {
        if (!l.visible || l.kind === 'reference') continue;
        for (const st of l.strokes) {
          for (const p of st.points) {
            if (!selIds.has(p.id)) continue;
            const wp = vm.getPointWorldPos(p, l, p.id);
            if (wp.x < minX) minX = wp.x;
            if (wp.y < minY) minY = wp.y;
            if (wp.x > maxX) maxX = wp.x;
            if (wp.y > maxY) maxY = wp.y;
          }
        }
      }
      if (Number.isFinite(minX)) {
        const pad = 10 / totalScale;
        ctx.save();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.08)';
        ctx.fillRect(minX - pad, minY - pad, maxX - minX + pad * 2, maxY - minY + pad * 2);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.8)';
        ctx.lineWidth = 1.4 / totalScale;
        ctx.setLineDash([5 / totalScale, 4 / totalScale]);
        ctx.strokeRect(minX - pad, minY - pad, maxX - minX + pad * 2, maxY - minY + pad * 2);
        ctx.restore();
      }
    }

    // Classic Moho cyan square vector control points overlay (Screenshot 1)
    // Rendered at TRUE bone-deformed world coordinates so points always follow bones!
    const selectedPointIds = new Set(vm.selectedPoints.map((p) => p.pointId));
    const bindings = vm.character.pointBindings ?? {};
    const showAllLayerPointsForBind =
      vm.activeTool === 'BIND_POINTS' || vm.activeTool === 'UNBIND';

    if (
      vm.showVectors &&
      (isPointTool(vm.activeTool) || showAllLayerPointsForBind)
    ) {
      const layersToOverlay =
        vm.activeLayer && vm.activeLayer.kind !== 'reference'
          ? [vm.activeLayer]
          : vm.character.layers.filter((l) => l.visible && !l.locked && l.kind !== 'reference');
      const ptSize = 6 / totalScale;
      const boneColorById = new Map(vm.posedBones.map((b) => [b.id, b.color || '#22D3EE']));

      // Draw dashed bone-binding tether lines from selected bone to its bound points
      const selBone = vm.selectedBoneId ? vm.posedBones.find((b) => b.id === vm.selectedBoneId) : null;
      if (selBone) {
        const bx = selBone.x;
        const by = selBone.y;
        ctx.save();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.5)';
        ctx.lineWidth = 1.2 / totalScale;
        ctx.setLineDash([4 / totalScale, 3 / totalScale]);
        for (const layer of vm.character.layers) {
          if (!layer.visible || layer.kind === 'reference') continue;
          for (const stroke of layer.strokes) {
            for (const pt of stroke.points) {
              if (BindPointsHelper.getBoundBoneId(bindings, pt.id) === selBone.id) {
                const wp = vm.getPointWorldPos(pt, layer, pt.id);
                ctx.beginPath();
                ctx.moveTo(bx, by);
                ctx.lineTo(wp.x, wp.y);
                ctx.stroke();
              }
            }
          }
        }
        ctx.restore();
      }

      for (const layer of layersToOverlay) {
        for (const stroke of layer.strokes) {
          const wPts = stroke.points.map((pt) => vm.getPointWorldPos(pt, layer, pt.id));
          if (wPts.length > 1) {
            ctx.beginPath();
            ctx.moveTo(wPts[0].x, wPts[0].y);
            for (let i = 1; i < wPts.length; i++) {
              ctx.lineTo(wPts[i].x, wPts[i].y);
            }
            if (stroke.closed) ctx.closePath();
            ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
            ctx.lineWidth = 1.2 / totalScale;
            ctx.stroke();
          }
          for (let i = 0; i < stroke.points.length; i++) {
            const pt = stroke.points[i];
            const wp = wPts[i];
            const isSelected = selectedPointIds.has(pt.id);
            const boundBoneId = BindPointsHelper.getBoundBoneId(bindings, pt.id);
            const boundColor = boundBoneId ? boneColorById.get(boundBoneId) ?? '#10B981' : null;
            const s = isSelected ? ptSize * 1.35 : ptSize;

            if (boundColor) {
              ctx.beginPath();
              ctx.arc(wp.x, wp.y, s * 0.95, 0, Math.PI * 2);
              ctx.strokeStyle = boundColor;
              ctx.lineWidth = 1.8 / totalScale;
              ctx.stroke();
            }

            ctx.fillStyle = isSelected ? '#FACC15' : boundBoneId ? '#10B981' : '#22D3EE';
            ctx.strokeStyle = isSelected ? '#0B1114' : '#0B1114';
            ctx.lineWidth = (isSelected ? 1.5 : 1) / totalScale;
            ctx.fillRect(wp.x - s / 2, wp.y - s / 2, s, s);
            ctx.strokeRect(wp.x - s / 2, wp.y - s / 2, s, s);
          }
        }
      }
    }

    // Translucent cyan/teal skeletal bones & circular joints overlay (Screenshot 2)
    if (vm.showBones && vm.posedBones.length > 0) {
      const layerBoundBoneId = vm.activeLayer?.boundBoneId ?? null;
      for (const bone of vm.posedBones) {
        const isSelected = bone.id === vm.selectedBoneId;
        const isLayerBound = bone.id === layerBoundBoneId;
        const poly = getBonePolygonPoints(bone);

        // Optional bone strength envelope
        if (vm.activeTool === 'BONE_STRENGTH' || isSelected) {
          const tip = getBoneTip(bone);
          ctx.save();
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
          ctx.lineWidth = 1.2 / totalScale;
          ctx.setLineDash([5 / totalScale, 4 / totalScale]);
          ctx.beginPath();
          ctx.ellipse(
            (bone.x + tip.x) / 2,
            (bone.y + tip.y) / 2,
            Math.max(20, bone.length * 0.55),
            bone.strength * 0.48,
            bone.angle,
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }

        // Translucent Moho teardrop bone polygon
        ctx.beginPath();
        poly.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        ctx.fillStyle = isSelected
          ? 'rgba(34, 211, 238, 0.44)'
          : isLayerBound
            ? 'rgba(16, 185, 129, 0.35)'
            : 'rgba(34, 211, 238, 0.22)';
        ctx.fill();
        ctx.strokeStyle = isSelected
          ? '#F0FDFA'
          : isLayerBound
            ? '#34D399'
            : bone.color || '#22D3EE';
        ctx.lineWidth = (isSelected || isLayerBound ? 2.5 : 1.7) / totalScale;
        ctx.stroke();

        // Joint base circle
        ctx.beginPath();
        ctx.arc(bone.x, bone.y, (isSelected ? 6.5 : 4.8) / totalScale, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#22D3EE' : isLayerBound ? '#10B981' : '#0B1114';
        ctx.fill();
        ctx.strokeStyle = isSelected ? '#FFFFFF' : isLayerBound ? '#A7F3D0' : bone.color || '#22D3EE';
        ctx.lineWidth = 1.8 / totalScale;
        ctx.stroke();

        // Tip circle
        const tip = getBoneTip(bone);
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 3.2 / totalScale, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#FFFFFF' : 'rgba(34, 211, 238, 0.85)';
        ctx.fill();

        // Small crisp bone name badge when BIND_LAYER / SELECT_BONE / BIND_POINTS is active
        if (
          (isSelected || isLayerBound || vm.activeTool === 'BIND_LAYER') &&
          (vm.activeTool === 'BIND_LAYER' || vm.activeTool === 'BIND_POINTS' || vm.activeTool === 'SELECT_BONE')
        ) {
          const midX = (bone.x + tip.x) / 2;
          const midY = (bone.y + tip.y) / 2;
          const label = isLayerBound ? `${bone.name} (Layer)` : bone.name;
          ctx.save();
          ctx.font = `bold ${Math.round(11 / totalScale)}px sans-serif`;
          const tw = ctx.measureText(label).width;
          const px = 4 / totalScale;
          const py = 2 / totalScale;
          ctx.fillStyle = isLayerBound ? 'rgba(6, 78, 59, 0.88)' : 'rgba(15, 23, 42, 0.82)';
          ctx.fillRect(midX - tw / 2 - px, midY - 12 / totalScale - py, tw + px * 2, 14 / totalScale + py);
          ctx.fillStyle = isLayerBound ? '#6EE7B7' : '#E0F2FE';
          ctx.fillText(label, midX - tw / 2, midY - 2 / totalScale);
          ctx.restore();
        }

        // Dashed parent link line if bone isn't touching parent tip
        if (bone.parentId) {
          const parent = vm.posedBones.find((b) => b.id === bone.parentId);
          if (parent) {
            const pTip = getBoneTip(parent);
            if (distanceBetween(pTip, { x: bone.x, y: bone.y }) > 8) {
              ctx.save();
              ctx.setLineDash([4 / totalScale, 4 / totalScale]);
              ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
              ctx.lineWidth = 1.2 / totalScale;
              ctx.beginPath();
              ctx.moveTo(pTip.x, pTip.y);
              ctx.lineTo(bone.x, bone.y);
              ctx.stroke();
              ctx.restore();
            }
          }
        }
      }
    }

    // Live Marquee Selection / Bind / Unbind Box
    if (drag?.kind === 'marquee') {
      const x = Math.min(drag.start.x, drag.current.x);
      const y = Math.min(drag.start.y, drag.current.y);
      const w = Math.abs(drag.current.x - drag.start.x);
      const h = Math.abs(drag.current.y - drag.start.y);
      const stroke =
        drag.action === 'bind' ? '#10B981' : drag.action === 'unbind' ? '#F59E0B' : '#22D3EE';
      const fill =
        drag.action === 'bind'
          ? 'rgba(16, 185, 129, 0.16)'
          : drag.action === 'unbind'
            ? 'rgba(245, 158, 11, 0.16)'
            : 'rgba(34, 211, 238, 0.16)';
      ctx.save();
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.8 / totalScale;
      ctx.setLineDash([5 / totalScale, 4 / totalScale]);
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
    }

    // Live Bone creation / reparenting preview arrows
    if (drag?.kind === 'add_bone') {
      const dummy: Bone = {
        id: 'preview',
        name: 'New',
        parentId: null,
        x: drag.start.x,
        y: drag.start.y,
        length: Math.max(10, distanceBetween(drag.start, drag.current)),
        angle: Math.atan2(drag.current.y - drag.start.y, drag.current.x - drag.start.x),
        strength: 60,
        color: '#22D3EE',
      };
      const poly = getBonePolygonPoints(dummy);
      ctx.beginPath();
      poly.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fillStyle = 'rgba(34, 211, 238, 0.4)';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2 / totalScale;
      ctx.stroke();
    } else if (drag?.kind === 'reparent_bone') {
      ctx.save();
      ctx.setLineDash([6 / totalScale, 4 / totalScale]);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.2 / totalScale;
      ctx.beginPath();
      ctx.moveTo(drag.start.x, drag.start.y);
      ctx.lineTo(drag.current.x, drag.current.y);
      ctx.stroke();
      ctx.restore();
    }

    // Reference Picture Transform Gizmo (Move / Resize corners / Rotate top handle)
    const refLayer = vm.activeLayer?.kind === 'reference' ? vm.activeLayer : null;
    if (refLayer && refLayer.visible && refLayer.referenceTransform && !refLayer.locked) {
      const t = refLayer.referenceTransform;
      const w = (refLayer.referenceWidth ?? 400) * t.scaleX;
      const h = (refLayer.referenceHeight ?? 300) * t.scaleY;
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.rotation);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2 / totalScale;
      ctx.strokeRect(-w / 2, -h / 2, w, h);

      // Corner resize handles
      const hs = 9 / totalScale;
      ctx.fillStyle = '#FACC15';
      for (const [hx, hy] of [
        [-w / 2, -h / 2],
        [w / 2, -h / 2],
        [w / 2, h / 2],
        [-w / 2, h / 2],
      ]) {
        ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs);
      }

      // Rotate knob above top edge
      const rotY = -h / 2 - 28 / totalScale;
      ctx.beginPath();
      ctx.moveTo(0, -h / 2);
      ctx.lineTo(0, rotY);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, rotY, 6 / totalScale, 0, Math.PI * 2);
      ctx.fillStyle = '#22D3EE';
      ctx.fill();
      ctx.strokeStyle = '#0B1114';
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }, [
    vm.character,
    vm.activeLayer,
    vm.activeTool,
    vm.restBones,
    vm.posedBones,
    vm.boneKeyframes,
    vm.switchGroups,
    vm.switchKeyframes,
    vm.switchIndices,
    vm.currentFrame,
    vm.totalFrames,
    vm.selectedBoneId,
    vm.selectedPoint,
    vm.selectedPoints,
    vm.selectedShape,
    vm.getPointWorldPos,
    vm.showBones,
    vm.showVectors,
    vm.onionSkinEnabled,
    vm.relativeOnions,
    vm.zoom,
    vm.pan,
    vm.strokeColor,
    vm.fillColor,
    vm.fillEnabled,
    vm.strokeWidth,
    vm.shapeKind,
    renderTick,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 1 || e.button === 2) {
      dragRef.current = {
        kind: 'pan',
        startClient: { x: e.clientX, y: e.clientY },
        startPan: { ...vm.pan },
      };
      return;
    }

    const pt = clientToStage(e.clientX, e.clientY);
    const tool = vm.activeTool;

    if (tool === 'PAN_WORKSPACE' || tool === 'TRACK_CAMERA') {
      dragRef.current = {
        kind: 'pan',
        startClient: { x: e.clientX, y: e.clientY },
        startPan: { ...vm.pan },
      };
      return;
    }

    if (tool === 'ZOOM_WORKSPACE' || tool === 'ZOOM_CAMERA') {
      vm.setZoom((z) => Math.max(0.25, Math.min(4, e.shiftKey ? z / 1.25 : z * 1.25)));
      return;
    }

    // Reference Picture Transform Gizmo hit test
    if (
      (tool === 'TRANSFORM_LAYER' || tool === 'SELECT_POINTS') &&
      vm.activeLayer?.kind === 'reference' &&
      vm.activeLayer.referenceTransform &&
      !vm.activeLayer.locked
    ) {
      const t = vm.activeLayer.referenceTransform;
      const w = (vm.activeLayer.referenceWidth ?? 400) * t.scaleX;
      const h = (vm.activeLayer.referenceHeight ?? 300) * t.scaleY;
      const cos = Math.cos(-t.rotation);
      const sin = Math.sin(-t.rotation);
      const lx = (pt.x - t.x) * cos - (pt.y - t.y) * sin;
      const ly = (pt.x - t.x) * sin + (pt.y - t.y) * cos;

      const rotDist = distanceBetween({ x: lx, y: ly }, { x: 0, y: -h / 2 - 28 });
      let mode: 'move' | 'scale' | 'rotate' = 'move';
      if (rotDist < 28) mode = 'rotate';
      else if (Math.abs(Math.abs(lx) - w / 2) < 28 && Math.abs(Math.abs(ly) - h / 2) < 28) mode = 'scale';

      dragRef.current = {
        kind: 'ref_transform',
        layerId: vm.activeLayer.id,
        mode,
        startStage: pt,
        origX: t.x,
        origY: t.y,
        origScaleX: t.scaleX,
        origScaleY: t.scaleY,
        origRotation: t.rotation,
        origDist: Math.max(10, distanceBetween(pt, { x: t.x, y: t.y })),
        origAngle: Math.atan2(pt.y - t.y, pt.x - t.x),
        pushed: false,
      };
      return;
    }

    if (tool === 'SET_ORIGIN' && vm.activeLayer?.kind === 'reference' && vm.activeLayer.referenceTransform) {
      vm.updateLayerProps(
        vm.activeLayer.id,
        {
          referenceTransform: {
            ...vm.activeLayer.referenceTransform,
            x: vm.character.width / 2,
            y: vm.character.height / 2,
            rotation: 0,
          },
        },
        'Center Reference'
      );
      return;
    }

    // Draw tools
    if (tool === 'FREEHAND') {
      dragRef.current = { kind: 'freehand', points: [pt] };
      setRenderTick((t) => t + 1);
      return;
    }
    if (tool === 'DRAW_SHAPE') {
      dragRef.current = { kind: 'shape', start: pt, current: pt };
      setRenderTick((t) => t + 1);
      return;
    }
    if (tool === 'ERASER') {
      dragRef.current = { kind: 'erase' };
      vm.eraseAtPoint(pt);
      return;
    }
    if (tool === 'PAINT_BUCKET' || tool === 'CREATE_SHAPE') {
      vm.fillShapeAtPoint(pt, false);
      return;
    }
    if (tool === 'HIDE_EDGE') {
      vm.fillShapeAtPoint(pt, true);
      return;
    }
    if (tool === 'DELETE_SHAPE') {
      vm.deleteShapeAtPoint(pt);
      return;
    }
    if (tool === 'EYEDROPPER') {
      vm.pickStyleAtPoint(pt, false);
      return;
    }
    if (tool === 'SELECT_SHAPE') {
      const hitShape = vm.hitTestShapeAtPoint(pt);
      if (hitShape) {
        vm.pickStyleAtPoint(pt, true);
        if (!hitShape.locked) {
          dragRef.current = {
            kind: 'move_shape',
            layerId: hitShape.layerId,
            strokeId: hitShape.strokeId,
            lastStage: pt,
            pushed: false,
          };
        } else {
          vm.showToast(`"${hitShape.name}" is locked`);
        }
      } else {
        vm.setSelectedShape(null);
      }
      return;
    }
    if (tool === 'CURVE_WIDTH') {
      vm.applyWidthAtPoint(pt);
      return;
    }
    if (tool === 'REDUCE_POINTS') {
      vm.simplifyStrokeAtPoint(pt);
      return;
    }
    if (tool === 'ADD_POINT') {
      vm.addPointAt(pt);
      return;
    }
    if (tool === 'SELECT_POINTS' || tool === 'TRANSFORM_POINTS') {
      const hitPt = vm.findNearestPoint(pt, 22);
      const isAdditive = e.shiftKey || vm.selectMode === 'multi';

      if (hitPt) {
        const ref = { layerId: hitPt.layerId, strokeId: hitPt.strokeId, pointId: hitPt.pointId };
        const alreadySelected = vm.selectedPoints.some((p) => p.pointId === hitPt.pointId);

        if (isAdditive && tool === 'SELECT_POINTS') {
          vm.togglePointInSelection(ref);
          return;
        }
        if (isAdditive && tool === 'TRANSFORM_POINTS') {
          if (!alreadySelected) vm.togglePointInSelection(ref);
          dragRef.current = { kind: 'move_selected_points', lastStage: pt, pushed: false };
          return;
        }

        // Direct drag on ANY selected or hit point moves it right away (single or multi group!)
        if (alreadySelected && vm.selectedPoints.length > 1) {
          dragRef.current = { kind: 'move_selected_points', lastStage: pt, pushed: false };
        } else {
          vm.setSelectedPoint(ref);
          dragRef.current = { kind: 'move_point', ...hitPt, pushed: false };
        }
        return;
      }

      // If 2+ points are selected, dragging inside their bounding box drags the entire group!
      if (vm.selectedPoints.length >= 2 && !isAdditive) {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        const selIds = new Set(vm.selectedPoints.map((s) => s.pointId));
        for (const l of vm.character.layers) {
          if (!l.visible || l.kind === 'reference') continue;
          for (const st of l.strokes) {
            for (const p of st.points) {
              if (!selIds.has(p.id)) continue;
              const wp = vm.getPointWorldPos(p, l, p.id);
              if (wp.x < minX) minX = wp.x;
              if (wp.y < minY) minY = wp.y;
              if (wp.x > maxX) maxX = wp.x;
              if (wp.y > maxY) maxY = wp.y;
            }
          }
        }
        if (pt.x >= minX - 12 && pt.x <= maxX + 12 && pt.y >= minY - 12 && pt.y <= maxY + 12) {
          dragRef.current = { kind: 'move_selected_points', lastStage: pt, pushed: false };
          return;
        }
      }

      // Empty stage drag starts a marquee box selection!
      if (vm.selectMode === 'box' || tool === 'SELECT_POINTS' || tool === 'TRANSFORM_POINTS') {
        dragRef.current = {
          kind: 'marquee',
          action: 'select',
          start: pt,
          current: pt,
          additive: isAdditive,
        };
        setRenderTick((t) => t + 1);
      } else {
        vm.clearPointSelection();
      }
      return;
    }

    // Bone tools
    if (tool === 'ADD_BONE') {
      dragRef.current = { kind: 'add_bone', start: pt, current: pt };
      setRenderTick((t) => t + 1);
      return;
    }
    if (tool === 'SELECT_BONE') {
      const bone = vm.findNearestBone(pt, 30);
      vm.setSelectedBoneId(bone?.id ?? null);
      return;
    }
    if (tool === 'MANIPULATE_BONES') {
      const bone = vm.findNearestBone(pt, 32);
      if (bone) {
        vm.setSelectedBoneId(bone.id);
        const dBase = distanceBetween(pt, { x: bone.x, y: bone.y });
        const mode: 'move' | 'rotate' = dBase < 22 ? 'move' : 'rotate';
        dragRef.current = { kind: 'pose_bone', boneId: bone.id, mode, lastStage: pt, pushed: false };
      }
      return;
    }
    if (tool === 'REPARENT_BONE') {
      const bone = vm.findNearestBone(pt, 30);
      if (bone) {
        vm.setSelectedBoneId(bone.id);
        dragRef.current = { kind: 'reparent_bone', childId: bone.id, start: { x: bone.x, y: bone.y }, current: pt };
        setRenderTick((t) => t + 1);
      }
      return;
    }
    if (tool === 'BONE_STRENGTH') {
      const bone = vm.findNearestBone(pt, 32);
      if (bone) {
        vm.setSelectedBoneId(bone.id);
        const tip = getBoneTip(bone);
        dragRef.current = {
          kind: 'strength',
          boneId: bone.id,
          center: { x: (bone.x + tip.x) / 2, y: (bone.y + tip.y) / 2 },
          pushed: false,
        };
      }
      return;
    }
    if (tool === 'BIND_POINTS') {
      const hitPt = vm.findNearestPoint(pt, 22);
      if (hitPt) {
        vm.bindPointToSelectedBone(hitPt.pointId);
        vm.setSelectedPoint({ layerId: hitPt.layerId, strokeId: hitPt.strokeId, pointId: hitPt.pointId });
      } else {
        dragRef.current = {
          kind: 'marquee',
          action: 'bind',
          start: pt,
          current: pt,
          additive: false,
        };
        setRenderTick((t) => t + 1);
      }
      return;
    }
    if (tool === 'UNBIND') {
      const hitPt = vm.findNearestPoint(pt, 22);
      if (hitPt) {
        vm.unbindPoint(hitPt.pointId);
      } else {
        dragRef.current = {
          kind: 'marquee',
          action: 'unbind',
          start: pt,
          current: pt,
          additive: false,
        };
        setRenderTick((t) => t + 1);
      }
      return;
    }
    if (tool === 'BIND_LAYER') {
      const bone = vm.findNearestBone(pt, 36);
      if (!vm.activeLayer) {
        vm.showToast('Select a vector layer first');
        return;
      }
      if (vm.activeLayer.kind === 'reference') {
        vm.showToast('Reference layers cannot be bound to bones');
        return;
      }
      if (bone) {
        vm.setSelectedBoneId(bone.id);
        vm.bindLayerToBone(vm.activeLayer.id, bone.id);
      } else {
        vm.showToast('Tap directly on a bone to bind the active layer');
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;

    if (drag.kind === 'pan') {
      vm.setPan({
        x: drag.startPan.x + (e.clientX - drag.startClient.x),
        y: drag.startPan.y + (e.clientY - drag.startClient.y),
      });
      return;
    }

    const pt = clientToStage(e.clientX, e.clientY);

    if (drag.kind === 'freehand') {
      const last = drag.points[drag.points.length - 1];
      if (!last || distanceBetween(last, pt) >= 4) {
        drag.points.push(pt);
        setRenderTick((t) => t + 1);
      }
      return;
    }
    if (drag.kind === 'shape') {
      drag.current = pt;
      setRenderTick((t) => t + 1);
      return;
    }
    if (drag.kind === 'erase') {
      vm.eraseAtPoint(pt);
      return;
    }
    if (drag.kind === 'move_point') {
      if (!drag.pushed) {
        vm.pushSnapshotOnly('Point Moved');
        drag.pushed = true;
      }
      vm.moveVectorPointLive(drag.layerId, drag.strokeId, drag.pointId, pt);
      return;
    }
    if (drag.kind === 'move_selected_points') {
      if (!drag.pushed) {
        vm.pushSnapshotOnly(`Moved ${vm.selectedPoints.length} Points`);
        drag.pushed = true;
      }
      vm.moveSelectedPointsLive({
        x: pt.x - drag.lastStage.x,
        y: pt.y - drag.lastStage.y,
      });
      drag.lastStage = pt;
      return;
    }
    if (drag.kind === 'move_shape') {
      const dx = pt.x - drag.lastStage.x;
      const dy = pt.y - drag.lastStage.y;
      if (Math.hypot(dx, dy) < 0.25 && !drag.pushed) return;
      if (!drag.pushed) {
        vm.pushSnapshotOnly('Shape Moved');
        drag.pushed = true;
      }
      vm.moveShapeLive(drag.layerId, drag.strokeId, { x: dx, y: dy });
      drag.lastStage = pt;
      return;
    }
    if (drag.kind === 'marquee') {
      drag.current = pt;
      setRenderTick((t) => t + 1);
      return;
    }
    if (drag.kind === 'add_bone') {
      drag.current = pt;
      setRenderTick((t) => t + 1);
      return;
    }
    if (drag.kind === 'reparent_bone') {
      drag.current = pt;
      setRenderTick((t) => t + 1);
      return;
    }
    if (drag.kind === 'pose_bone') {
      const bone = vm.posedBones.find((b) => b.id === drag.boneId);
      if (!bone) return;
      if (!drag.pushed) {
        vm.pushSnapshotOnly(drag.mode === 'move' ? 'Bone Moved' : 'Bone Rotated');
        drag.pushed = true;
      }
      if (drag.mode === 'move') {
        const dx = pt.x - drag.lastStage.x;
        const dy = pt.y - drag.lastStage.y;
        vm.poseBoneLive(drag.boneId, 'move', { x: dx, y: dy }, vm.currentFrame === 0);
      } else {
        const a0 = Math.atan2(drag.lastStage.y - bone.y, drag.lastStage.x - bone.x);
        const a1 = Math.atan2(pt.y - bone.y, pt.x - bone.x);
        vm.poseBoneLive(drag.boneId, 'rotate', a1 - a0, vm.currentFrame === 0);
      }
      drag.lastStage = pt;
      return;
    }
    if (drag.kind === 'strength') {
      if (!drag.pushed) {
        vm.pushSnapshotOnly('Bone Strength');
        drag.pushed = true;
      }
      vm.setBoneStrengthLive(drag.boneId, distanceBetween(drag.center, pt) * 2);
      return;
    }
    if (drag.kind === 'ref_transform') {
      if (!drag.pushed) {
        vm.pushSnapshotOnly('Transform Reference');
        drag.pushed = true;
      }
      if (drag.mode === 'move') {
        vm.updateLayerTransformLive(drag.layerId, {
          referenceTransform: {
            x: drag.origX + (pt.x - drag.startStage.x),
            y: drag.origY + (pt.y - drag.startStage.y),
            scaleX: drag.origScaleX,
            scaleY: drag.origScaleY,
            rotation: drag.origRotation,
            flipX: vm.activeLayer?.referenceTransform?.flipX ?? false,
            flipY: vm.activeLayer?.referenceTransform?.flipY ?? false,
          },
        });
      } else if (drag.mode === 'scale') {
        const d = distanceBetween(pt, { x: drag.origX, y: drag.origY });
        const ratio = Math.max(0.15, Math.min(4, d / drag.origDist));
        vm.updateLayerTransformLive(drag.layerId, {
          referenceTransform: {
            x: drag.origX,
            y: drag.origY,
            scaleX: drag.origScaleX * ratio,
            scaleY: drag.origScaleY * ratio,
            rotation: drag.origRotation,
            flipX: vm.activeLayer?.referenceTransform?.flipX ?? false,
            flipY: vm.activeLayer?.referenceTransform?.flipY ?? false,
          },
        });
      } else {
        const a = Math.atan2(pt.y - drag.origY, pt.x - drag.origX);
        vm.updateLayerTransformLive(drag.layerId, {
          referenceTransform: {
            x: drag.origX,
            y: drag.origY,
            scaleX: drag.origScaleX,
            scaleY: drag.origScaleY,
            rotation: drag.origRotation + (a - drag.origAngle),
            flipX: vm.activeLayer?.referenceTransform?.flipX ?? false,
            flipY: vm.activeLayer?.referenceTransform?.flipY ?? false,
          },
        });
      }
    }
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;

    if (drag.kind === 'freehand' && drag.points.length >= 2) {
      const simplified = simplifyVectorPoints(
        drag.points.map((p, i) => ({ id: `tmp_${i}`, x: p.x, y: p.y })),
        5
      );
      vm.addStroke({
        points: simplified,
        color: vm.strokeColor,
        fillColor: vm.fillEnabled ? vm.fillColor : null,
        strokeWidth: vm.strokeWidth,
        closed: distanceBetween(simplified[0], simplified[simplified.length - 1]) < 24 && simplified.length >= 3,
        shapeKind: 'freehand',
      });
    } else if (drag.kind === 'shape') {
      vm.addShapeFromDrag(drag.start, drag.current);
    } else if (drag.kind === 'marquee') {
      const dragDist = distanceBetween(drag.start, drag.current);
      if (dragDist < 6) {
        if (drag.action === 'select' && !drag.additive) {
          vm.clearPointSelection();
        }
      } else if (drag.action === 'select') {
        vm.selectPointsInRect(drag.start, drag.current, drag.additive);
      } else if (drag.action === 'bind') {
        vm.bindPointsInRect(drag.start, drag.current);
      } else if (drag.action === 'unbind') {
        vm.unbindPointsInRect(drag.start, drag.current);
      }
    } else if (drag.kind === 'add_bone') {
      vm.addBoneFromDrag(drag.start, drag.current);
    } else if (drag.kind === 'reparent_bone') {
      const target = vm.findNearestBone(drag.current, 36);
      if (target && target.id !== drag.childId) {
        vm.reparentBone(drag.childId, target.id);
      } else if (!target) {
        vm.reparentBone(drag.childId, null);
      }
    }
    setRenderTick((t) => t + 1);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    vm.setZoom((z) => Math.max(0.25, Math.min(4, z * factor)));
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchRef.current = { dist: Math.hypot(dx, dy), zoom: vm.zoom };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const nextDist = Math.hypot(dx, dy);
      if (pinchRef.current.dist > 10) {
        const ratio = nextDist / pinchRef.current.dist;
        vm.setZoom(Math.max(0.25, Math.min(4, pinchRef.current.zoom * ratio)));
      }
    }
  };

  const handleTouchEnd = () => {
    pinchRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="flex-1 min-w-0 min-h-0 relative overflow-hidden bg-[#181A1E] touch-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onContextMenu={(e) => e.preventDefault()}
        className={`w-full h-full block ${
          vm.activeTool === 'PAN_WORKSPACE' || vm.activeTool === 'TRACK_CAMERA'
            ? 'cursor-grab active:cursor-grabbing'
            : vm.activeTool === 'ZOOM_WORKSPACE' || vm.activeTool === 'ZOOM_CAMERA'
              ? 'cursor-zoom-in'
              : 'cursor-crosshair'
        }`}
      />
      {/* Compact bottom-right zoom indicator */}
      <button
        type="button"
        onClick={vm.resetView}
        title="Click to reset zoom & pan"
        className="absolute right-2 bottom-2 h-5 px-2 rounded bg-[#14161A]/85 border border-[#30353D] text-[10px] font-mono-tabular text-[#9CA3AF] hover:text-white"
      >
        {Math.round(vm.zoom * 100)}%
      </button>
    </div>
  );
};
