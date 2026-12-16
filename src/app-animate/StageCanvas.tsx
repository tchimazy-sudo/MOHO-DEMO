import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BindPointsHelper,
  Bone,
  Character,
  StagePoint,
  SwitchGroupHelper,
  VectorPoint,
  distanceBetween,
  evaluateBonesAtFrame,
  getBonePolygonPoints,
  getBoneTip,
  transformPointByBone,
} from '../shared-core';
import { AnimateViewModel } from './useAnimateViewModel';

interface StageCanvasProps {
  viewModel: AnimateViewModel;
}

type DragMode = 'NONE' | 'POSE_MOVE_BONE' | 'POSE_ROTATE_TIP' | 'PAN' | 'ZOOM_DRAG';

function traceStrokePath(
  ctx: CanvasRenderingContext2D,
  points: StagePoint[],
  closed: boolean,
  smooth: boolean
) {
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

export const StageCanvas: React.FC<StageCanvasProps> = ({ viewModel }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 960, height: 420 });
  const [spacePressed, setSpacePressed] = useState(false);

  const activePointersRef = useRef<Map<number, StagePoint>>(new Map());
  const isMultiTouchRef = useRef<boolean>(false);
  const pinchStateRef = useRef<{ dist: number; mid: StagePoint } | null>(null);

  const dragModeRef = useRef<DragMode>('NONE');
  const activeBoneIdRef = useRef<string | null>(null);
  const lastScreenPtRef = useRef<StagePoint | null>(null);
  const lastStagePtRef = useRef<StagePoint | null>(null);
  const dragSnapshotRef = useRef<Character | null>(null);
  const dragMovedRef = useRef<boolean>(false);
  const zoomDragMovedRef = useRef<boolean>(false);
  const zoomPivotRef = useRef<StagePoint | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (e.shiftKey) {
          viewModel.togglePlay();
        } else {
          setSpacePressed(true);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        viewModel.togglePlay();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) viewModel.redo();
        else viewModel.undo();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        viewModel.seekToFrame(viewModel.currentFrame + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        viewModel.seekToFrame(viewModel.currentFrame - 1);
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        const key = e.key.toLowerCase();
        if (key === 'v') viewModel.setActiveTool('SELECT_POSE');
        if (key === 'h') viewModel.setActiveTool('HAND');
        if (key === 'z') viewModel.setActiveTool('ZOOM');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [viewModel]);

  const screenToStage = useCallback(
    (localX: number, localY: number): StagePoint => {
      const { character, zoom, panOffset } = viewModel;
      const cx = canvasSize.width / 2;
      const cy = canvasSize.height / 2;
      return {
        x: (localX - cx - panOffset.x) / zoom + character.width / 2,
        y: (localY - cy - panOffset.y) / zoom + character.height / 2,
      };
    },
    [canvasSize.height, canvasSize.width, viewModel]
  );

  const getLocalCoords = (
    e: React.PointerEvent<HTMLCanvasElement> | React.WheelEvent<HTMLCanvasElement>
  ): StagePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const renderCharacterPose = (
    ctx: CanvasRenderingContext2D,
    frameBones: Bone[],
    switchIndices: Record<string, number>,
    alphaScale = 1
  ) => {
    const { character, bones: restBones, pointBindings, switchGroups } = viewModel;
    const restBoneById = new Map(restBones.map((b) => [b.id, b]));
    const posedBoneById = new Map(frameBones.map((b) => [b.id, b]));

    const { controlledLayerIds, activeLayerIds } =
      SwitchGroupHelper.getSwitchVisibility(switchGroups, switchIndices);

    const mapPoint = (pt: VectorPoint): StagePoint => {
      const boundBoneId = BindPointsHelper.getBoundBoneId(pointBindings, pt.id);
      if (!boundBoneId) return pt;
      const rest = restBoneById.get(boundBoneId);
      const posed = posedBoneById.get(boundBoneId);
      if (!rest || !posed) return pt;
      return transformPointByBone(pt, rest, posed);
    };

    for (let lIdx = character.layers.length - 1; lIdx >= 0; lIdx--) {
      const layer = character.layers[lIdx];
      if (!layer.visible) continue;
      // BONE SWITCH PLAYBACK: hide all other layers in Switch Group, show ONLY selected layer
      if (controlledLayerIds.has(layer.id) && !activeLayerIds.has(layer.id)) {
        continue;
      }

      ctx.save();
      ctx.globalAlpha = layer.opacity * alphaScale;
      for (const stroke of layer.strokes) {
        if (stroke.points.length === 0) continue;
        const transformedPts = stroke.points.map(mapPoint);

        if (transformedPts.length === 1) {
          const pt = transformedPts[0];
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(2.5, stroke.strokeWidth / 2), 0, Math.PI * 2);
          ctx.fillStyle = stroke.color;
          ctx.fill();
        } else {
          const isSmooth =
            stroke.shapeKind !== 'rectangle' && stroke.shapeKind !== 'line';
          traceStrokePath(ctx, transformedPts, stroke.closed, isSmooth);
          if (stroke.fillColor) {
            ctx.fillStyle = stroke.fillColor;
            ctx.fill();
          }
          ctx.strokeStyle = stroke.color;
          ctx.lineWidth = stroke.strokeWidth;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  };

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.round(canvasSize.width * dpr);
    const targetH = Math.round(canvasSize.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#141619';
    ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);

    const {
      character,
      bones: restBones,
      posedBones,
      switchGroups,
      switchKeyframes,
      boneKeyframes,
      activeSwitchIndices,
      boneSwitches,
      currentFrame,
      onionSkin,
      isPlaying,
      zoom,
      panOffset,
      selectedBoneId,
    } = viewModel;

    const cx = canvasSize.width / 2 + panOffset.x;
    const cy = canvasSize.height / 2 + panOffset.y;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(zoom, zoom);
    ctx.translate(-character.width / 2, -character.height / 2);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 24 / zoom;
    ctx.shadowOffsetY = 8 / zoom;
    ctx.fillStyle = character.backgroundColor;
    ctx.fillRect(0, 0, character.width, character.height);
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = '#333942';
    ctx.lineWidth = 1.5 / zoom;
    ctx.strokeRect(0, 0, character.width, character.height);

    // Optional Onion Skin (previous frame)
    if (onionSkin && currentFrame > 0) {
      const prevFrame = currentFrame - 1;
      const prevBones = evaluateBonesAtFrame(restBones, boneKeyframes, prevFrame);
      const prevSwitches = SwitchGroupHelper.evaluateSwitchIndicesAtFrame(
        switchGroups,
        switchKeyframes,
        prevFrame
      );
      renderCharacterPose(ctx, prevBones, prevSwitches, 0.22);
    }

    // Main active frame render
    renderCharacterPose(ctx, posedBones, activeSwitchIndices, 1);

    // Render interactive bone rig overlay when paused (hide clutter while playing unless selected)
    if (!isPlaying) {
      for (const bone of posedBones) {
        const isSelected = bone.id === selectedBoneId;
        const isSwitchDriver = Boolean(boneSwitches[bone.id]);
        const tip = getBoneTip(bone);
        const poly = getBonePolygonPoints(bone);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(poly[0].x, poly[0].y);
        for (let i = 1; i < poly.length; i++) {
          ctx.lineTo(poly[i].x, poly[i].y);
        }
        ctx.closePath();

        ctx.fillStyle = isSelected ? `${bone.color}48` : `${bone.color}1F`;
        ctx.fill();
        ctx.strokeStyle = isSelected ? '#3B82F6' : bone.color;
        ctx.lineWidth = (isSelected ? 2.2 : 1.4) / zoom;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(bone.x, bone.y, (isSelected ? 5.5 : 4) / zoom, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#3B82F6' : '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 1.5 / zoom;
        ctx.strokeStyle = isSelected ? '#FFFFFF' : bone.color;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(tip.x, tip.y, (isSelected ? 5 : 3.2) / zoom, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#60A5FA' : bone.color;
        ctx.fill();

        if (isSwitchDriver) {
          ctx.font = `600 ${Math.max(9, 10 / zoom)}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillStyle = '#2563EB';
          ctx.fillText(`${bone.name} (Switch)`, bone.x + 8 / zoom, bone.y - 8 / zoom);
        }
        ctx.restore();
      }
    }

    ctx.restore();
    ctx.restore();
  }, [canvasSize.height, canvasSize.width, viewModel]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const localPt = getLocalCoords(e);
    activePointersRef.current.set(e.pointerId, localPt);

    if (activePointersRef.current.size >= 2) {
      isMultiTouchRef.current = true;
      dragModeRef.current = 'NONE';
      const pts = Array.from(activePointersRef.current.values());
      pinchStateRef.current = {
        dist: distanceBetween(pts[0], pts[1]),
        mid: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
      };
      return;
    }

    if (isMultiTouchRef.current) return;

    const stagePt = screenToStage(localPt.x, localPt.y);
    lastScreenPtRef.current = localPt;
    lastStagePtRef.current = stagePt;

    if (e.button === 1 || spacePressed || viewModel.activeTool === 'HAND') {
      dragModeRef.current = 'PAN';
      return;
    }

    if (viewModel.activeTool === 'ZOOM') {
      dragModeRef.current = 'ZOOM_DRAG';
      zoomDragMovedRef.current = false;
      zoomPivotRef.current = {
        x: localPt.x - canvasSize.width / 2,
        y: localPt.y - canvasSize.height / 2,
      };
      return;
    }

    const hit = viewModel.hitTestPosedBone(stagePt);
    if (hit) {
      viewModel.selectBone(hit.boneId);
      activeBoneIdRef.current = hit.boneId;
      dragModeRef.current = hit.part === 'TIP' ? 'POSE_ROTATE_TIP' : 'POSE_MOVE_BONE';
      dragMovedRef.current = false;
      dragSnapshotRef.current = JSON.parse(JSON.stringify(viewModel.character)) as Character;
    } else {
      viewModel.selectBone(null);
      dragModeRef.current = 'NONE';
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const localPt = getLocalCoords(e);
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, localPt);
    }

    if (activePointersRef.current.size >= 2) {
      const pts = Array.from(activePointersRef.current.values());
      const newDist = distanceBetween(pts[0], pts[1]);
      const newMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };

      if (pinchStateRef.current && pinchStateRef.current.dist > 4 && newDist > 4) {
        const factor = newDist / pinchStateRef.current.dist;
        const midDx = newMid.x - pinchStateRef.current.mid.x;
        const midDy = newMid.y - pinchStateRef.current.mid.y;
        viewModel.setPanOffset((prev) => ({
          x: prev.x + midDx,
          y: prev.y + midDy,
        }));
        viewModel.zoomByFactor(factor, {
          x: newMid.x - canvasSize.width / 2,
          y: newMid.y - canvasSize.height / 2,
        });
      }
      pinchStateRef.current = { dist: newDist, mid: newMid };
      return;
    }

    if (isMultiTouchRef.current || dragModeRef.current === 'NONE') return;

    const stagePt = screenToStage(localPt.x, localPt.y);
    const mode = dragModeRef.current;

    if (mode === 'PAN') {
      const prev = lastScreenPtRef.current ?? localPt;
      const dx = localPt.x - prev.x;
      const dy = localPt.y - prev.y;
      viewModel.setPanOffset((p) => ({ x: p.x + dx, y: p.y + dy }));
      lastScreenPtRef.current = localPt;
    } else if (mode === 'POSE_MOVE_BONE' && activeBoneIdRef.current) {
      const prevStage = lastStagePtRef.current ?? stagePt;
      const dx = stagePt.x - prevStage.x;
      const dy = stagePt.y - prevStage.y;
      if (Math.hypot(dx, dy) > 0.01) {
        if (!dragMovedRef.current && dragSnapshotRef.current) {
          viewModel.pushUndoSnapshot(dragSnapshotRef.current);
          dragMovedRef.current = true;
        }
        viewModel.poseMoveBoneBy(activeBoneIdRef.current, dx, dy);
      }
      lastStagePtRef.current = stagePt;
    } else if (mode === 'POSE_ROTATE_TIP' && activeBoneIdRef.current) {
      if (!dragMovedRef.current && dragSnapshotRef.current) {
        viewModel.pushUndoSnapshot(dragSnapshotRef.current);
        dragMovedRef.current = true;
      }
      viewModel.poseRotateBoneTipTo(activeBoneIdRef.current, stagePt);
    } else if (mode === 'ZOOM_DRAG') {
      const prev = lastScreenPtRef.current ?? localPt;
      const delta = localPt.x - prev.x - (localPt.y - prev.y) * 0.5;
      if (Math.abs(delta) > 1.5) {
        zoomDragMovedRef.current = true;
        viewModel.zoomByFactor(Math.exp(delta * 0.01), zoomPivotRef.current ?? undefined);
      }
      lastScreenPtRef.current = localPt;
    }
  };

  const cleanupPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStateRef.current = null;
    }
    if (activePointersRef.current.size === 0) {
      if (isMultiTouchRef.current) {
        isMultiTouchRef.current = false;
        dragModeRef.current = 'NONE';
        return;
      }
    } else if (isMultiTouchRef.current) {
      return;
    }

    if (dragModeRef.current === 'ZOOM_DRAG' && !zoomDragMovedRef.current) {
      const localPt = getLocalCoords(e);
      viewModel.zoomByFactor(e.altKey ? 0.78 : 1.28, {
        x: localPt.x - canvasSize.width / 2,
        y: localPt.y - canvasSize.height / 2,
      });
    }

    dragModeRef.current = 'NONE';
    activeBoneIdRef.current = null;
    lastScreenPtRef.current = null;
    lastStagePtRef.current = null;
    dragSnapshotRef.current = null;
    dragMovedRef.current = false;
    zoomDragMovedRef.current = false;
    zoomPivotRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const localPt = getLocalCoords(e);
    if (Math.abs(e.deltaY) > 0) {
      const factor = Math.exp(-e.deltaY * 0.0018);
      viewModel.zoomByFactor(factor, {
        x: localPt.x - canvasSize.width / 2,
        y: localPt.y - canvasSize.height / 2,
      });
    }
  };

  const cursorClass =
    spacePressed || viewModel.activeTool === 'HAND'
      ? 'cursor-grab active:cursor-grabbing'
      : viewModel.activeTool === 'ZOOM'
        ? 'cursor-zoom-in'
        : 'cursor-default';

  return (
    <div
      ref={containerRef}
      className="relative flex-1 h-full w-full overflow-hidden bg-[#141619] select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={cleanupPointer}
        onPointerCancel={cleanupPointer}
        onLostPointerCapture={cleanupPointer}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        className={`block w-full h-full touch-none ${cursorClass}`}
      />

      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-3 text-xs text-[#9CA3AF]">
        <span className="font-mono-tabular bg-[#1C1F24]/90 border border-[#2A2E36] rounded-md px-2.5 py-1">
          Frame {viewModel.currentFrame} / {viewModel.totalFrames - 1} · {viewModel.fps} fps
        </span>
      </div>
    </div>
  );
};
