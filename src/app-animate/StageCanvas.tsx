import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bone,
  Character,
  StagePoint,
  SwitchGroupHelper,
  distanceBetween,
  evaluateBonesAtFrame,
  getBonePolygonPoints,
  getBoneTip,
  renderCharacterLayers,
} from '../shared-core';
import { useMultiTouchUndoRedo } from '../components/useMultiTouchUndoRedo';
import { AnimateViewModel } from './useAnimateViewModel';

interface StageCanvasProps {
  viewModel: AnimateViewModel;
}

type DragMode = 'NONE' | 'POSE_MOVE_BONE' | 'POSE_ROTATE_TIP' | 'PAN' | 'ZOOM_DRAG';

export const StageCanvas: React.FC<StageCanvasProps> = ({ viewModel }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [imageTick, setImageTick] = useState(0);
  const [canvasSize, setCanvasSize] = useState({ width: 960, height: 420 });
  const [spacePressed, setSpacePressed] = useState(false);

  useMultiTouchUndoRedo(containerRef, viewModel.undo, viewModel.redo);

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
    for (const layer of viewModel.character.layers) {
      if (layer.kind !== 'reference' || !layer.referenceImageDataUrl) continue;
      if (!imageCacheRef.current.has(layer.referenceImageDataUrl)) {
        const img = new Image();
        img.onload = () => setImageTick((t) => t + 1);
        img.src = layer.referenceImageDataUrl;
        imageCacheRef.current.set(layer.referenceImageDataUrl, img);
      }
    }
  }, [viewModel.character.layers]);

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
        if (e.shiftKey) viewModel.togglePlay();
        else setSpacePressed(true);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        viewModel.togglePlay();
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

    ctx.fillStyle = '#111214';
    ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);

    const {
      character,
      bones: restBones,
      posedBones,
      pointBindings,
      switchGroups,
      switchKeyframes,
      boneKeyframes,
      activeSwitchIndices,
      boneSwitches,
      currentFrame,
      onionSkin,
      relativeOnions,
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

    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 28 / zoom;
    ctx.shadowOffsetY = 8 / zoom;
    ctx.fillStyle = character.backgroundColor;
    ctx.fillRect(0, 0, character.width, character.height);
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = '#2D3138';
    ctx.lineWidth = 1.5 / zoom;
    ctx.strokeRect(0, 0, character.width, character.height);

    // Optional Onion Skin (previous frame or relative keyframe onion)
    if (onionSkin || relativeOnions) {
      let ghostFrames: number[] = [];
      if (relativeOnions) {
        const keyFrames = Array.from(new Set(boneKeyframes.map((k) => k.frame))).sort((a, b) => a - b);
        const prevKf = [...keyFrames].reverse().find((f) => f < currentFrame);
        const nextKf = keyFrames.find((f) => f > currentFrame);
        if (prevKf !== undefined) ghostFrames.push(prevKf);
        if (nextKf !== undefined) ghostFrames.push(nextKf);
      } else if (currentFrame > 0) {
        ghostFrames.push(currentFrame - 1);
      }

      for (const gf of ghostFrames) {
        const gBones = evaluateBonesAtFrame(restBones, boneKeyframes, gf);
        const gSwitches = SwitchGroupHelper.evaluateSwitchIndicesAtFrame(
          switchGroups,
          switchKeyframes,
          gf
        );
        renderCharacterLayers(ctx, {
          layers: character.layers,
          restBones,
          posedBones: gBones,
          pointBindings,
          switchGroups,
          switchIndices: gSwitches,
          frame: gf,
          alphaScale: 0.22,
          includeReferences: false,
        });
      }
    }

    // Active frame render via shared Moho engine (supports boundBoneId, noisy/animated outlines, switch playback)
    renderCharacterLayers(ctx, {
      layers: character.layers,
      restBones,
      posedBones,
      pointBindings,
      switchGroups,
      switchIndices: activeSwitchIndices,
      frame: currentFrame,
      alphaScale: 1,
      includeReferences: true,
      imageCache: imageCacheRef.current,
    });

    // Interactive translucent cyan/teal Moho bone rig overlay when paused
    if (!isPlaying) {
      const boneById = new Map(posedBones.map((b) => [b.id, b]));
      for (const bone of posedBones) {
        if (!bone.parentId) continue;
        const parent = boneById.get(bone.parentId);
        if (!parent) continue;
        const tip = getBoneTip(parent);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.lineTo(bone.x, bone.y);
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
        ctx.lineWidth = 1.4 / zoom;
        ctx.setLineDash([4 / zoom, 3 / zoom]);
        ctx.stroke();
        ctx.restore();
      }

      for (const bone of posedBones) {
        const isSelected = bone.id === selectedBoneId;
        const isSwitchDriver = Boolean(boneSwitches[bone.id]);
        const tip = getBoneTip(bone);
        const poly = getBonePolygonPoints(bone);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(poly[0].x, poly[0].y);
        for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
        ctx.closePath();

        ctx.fillStyle = isSelected ? 'rgba(34, 211, 238, 0.34)' : 'rgba(34, 211, 238, 0.16)';
        ctx.fill();
        ctx.strokeStyle = isSelected ? '#FFFFFF' : bone.color || '#22D3EE';
        ctx.lineWidth = (isSelected ? 2.2 : 1.4) / zoom;
        ctx.stroke();

        // Base joint circle
        ctx.beginPath();
        ctx.arc(bone.x, bone.y, (isSelected ? 5.5 : 4) / zoom, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#22D3EE' : '#0B1114';
        ctx.fill();
        ctx.lineWidth = 1.6 / zoom;
        ctx.strokeStyle = isSelected ? '#FFFFFF' : '#22D3EE';
        ctx.stroke();

        // Tip joint handle
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, (isSelected ? 5 : 3.2) / zoom, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#FFFFFF' : '#22D3EE';
        ctx.fill();

        if (isSwitchDriver) {
          ctx.font = `600 ${Math.max(9, 10 / zoom)}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillStyle = '#22D3EE';
          ctx.fillText(`${bone.name} (Switch)`, bone.x + 8 / zoom, bone.y - 8 / zoom);
        }
        ctx.restore();
      }
    }

    ctx.restore();
    ctx.restore();
  }, [canvasSize.height, canvasSize.width, imageTick, viewModel]);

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
        viewModel.setPanOffset((prev) => ({
          x: prev.x + (newMid.x - pinchStateRef.current!.mid.x),
          y: prev.y + (newMid.y - pinchStateRef.current!.mid.y),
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
      viewModel.setPanOffset((p) => ({ x: p.x + localPt.x - prev.x, y: p.y + localPt.y - prev.y }));
      lastScreenPtRef.current = localPt;
    } else if (mode === 'POSE_MOVE_BONE' && activeBoneIdRef.current) {
      const prevStage = lastStagePtRef.current ?? stagePt;
      const dx = stagePt.x - prevStage.x;
      const dy = stagePt.y - prevStage.y;
      if (Math.hypot(dx, dy) > 0.01) {
        if (!dragMovedRef.current && dragSnapshotRef.current) {
          viewModel.pushUndoSnapshot(dragSnapshotRef.current, 'Bone Moved');
          dragMovedRef.current = true;
        }
        viewModel.poseMoveBoneBy(activeBoneIdRef.current, dx, dy);
      }
      lastStagePtRef.current = stagePt;
    } else if (mode === 'POSE_ROTATE_TIP' && activeBoneIdRef.current) {
      if (!dragMovedRef.current && dragSnapshotRef.current) {
        viewModel.pushUndoSnapshot(dragSnapshotRef.current, 'Bone Rotated');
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
    if (activePointersRef.current.size < 2) pinchStateRef.current = null;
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
      viewModel.zoomByFactor(Math.exp(-e.deltaY * 0.0018), {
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
      className="relative flex-1 h-full w-full overflow-hidden bg-[#111214] select-none"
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

      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 text-[11px] text-[#9CA3AF]">
        <span className="font-mono-tabular bg-[#1C1E22]/90 border border-[#2D3138] rounded-md px-2.5 py-1">
          Frame {viewModel.currentFrame} / {viewModel.totalFrames - 1} · {viewModel.fps} fps
        </span>
      </div>
    </div>
  );
};
