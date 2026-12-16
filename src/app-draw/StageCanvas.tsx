import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Character,
  StagePoint,
  VectorPoint,
  createCirclePoints,
  createLinePoints,
  createRectanglePoints,
  distanceBetween,
  generateId,
  simplifyVectorPoints,
} from '../shared-core';
import { DrawViewModel } from './useDrawViewModel';

interface StageCanvasProps {
  viewModel: DrawViewModel;
}

type DragMode =
  | 'NONE'
  | 'PEN'
  | 'ERASER'
  | 'SHAPE'
  | 'PAN'
  | 'SELECT_MOVE'
  | 'ZOOM_DRAG'
  | 'EYEDROPPER';

function traceStrokePath(
  ctx: CanvasRenderingContext2D,
  points: VectorPoint[],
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
  const [canvasSize, setCanvasSize] = useState({ width: 960, height: 640 });
  const [spacePressed, setSpacePressed] = useState(false);
  const [cursorStagePt, setCursorStagePt] = useState<StagePoint | null>(null);

  // Active pointer tracking for multi-touch pinch zoom (Bug Fix #3)
  const activePointersRef = useRef<Map<number, StagePoint>>(new Map());
  const isMultiTouchRef = useRef<boolean>(false);
  const pinchStateRef = useRef<{ dist: number; mid: StagePoint } | null>(null);

  // Single-pointer interaction refs
  const dragModeRef = useRef<DragMode>('NONE');
  const lastScreenPtRef = useRef<StagePoint | null>(null);
  const lastStagePtRef = useRef<StagePoint | null>(null);
  const shapeStartRef = useRef<StagePoint | null>(null);
  const shapeCurrentRef = useRef<StagePoint | null>(null);
  const liveStrokePtsRef = useRef<VectorPoint[]>([]);
  const eraserSnapshotTakenRef = useRef<boolean>(false);
  const selectionSnapshotRef = useRef<Character | null>(null);
  const selectionMovedRef = useRef<boolean>(false);
  const zoomDragMovedRef = useRef<boolean>(false);
  const zoomPivotRef = useRef<StagePoint | null>(null);

  // Track canvas container size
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

  // Spacebar temporary pan + Delete/Undo shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (isEditingText) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setSpacePressed(true);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          viewModel.redo();
        } else {
          viewModel.undo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        viewModel.redo();
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        if (viewModel.selection) {
          e.preventDefault();
          viewModel.deleteSelection();
        }
      } else if (e.key === 'Escape') {
        viewModel.clearSelection();
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        const keyMap: Record<string, Parameters<typeof viewModel.setActiveTool>[0]> = {
          b: 'PEN',
          e: 'ERASER',
          g: 'FILL',
          a: 'ADD_POINT',
          v: 'SELECT',
          i: 'EYEDROPPER',
          u: 'SHAPES',
          h: 'HAND',
          z: 'ZOOM',
        };
        const mapped = keyMap[e.key.toLowerCase()];
        if (mapped) {
          viewModel.setActiveTool(mapped);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false);
      }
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

  const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement> | React.WheelEvent<HTMLCanvasElement>): StagePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  // Render stage & vector overlays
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

    // Studio surround
    ctx.fillStyle = '#141619';
    ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);

    // Subtle studio dot grid in surround
    const { character, zoom, panOffset, selection, activeTool, activeLayerId, activeColor, brushSize } =
      viewModel;
    const cx = canvasSize.width / 2 + panOffset.x;
    const cy = canvasSize.height / 2 + panOffset.y;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(zoom, zoom);
    ctx.translate(-character.width / 2, -character.height / 2);

    // Artboard shadow + crisp stage background
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 24 / zoom;
    ctx.shadowOffsetY = 8 / zoom;
    ctx.fillStyle = character.backgroundColor;
    ctx.fillRect(0, 0, character.width, character.height);
    ctx.shadowColor = 'transparent';

    // Artboard subtle border
    ctx.strokeStyle = '#333942';
    ctx.lineWidth = 1.5 / zoom;
    ctx.strokeRect(0, 0, character.width, character.height);

    // Render layers bottom-to-top (array index 0 is top layer in Layers Panel, so iterate backwards)
    for (let lIdx = character.layers.length - 1; lIdx >= 0; lIdx--) {
      const layer = character.layers[lIdx];
      if (!layer.visible) continue;

      ctx.save();
      ctx.globalAlpha = layer.opacity;

      for (const stroke of layer.strokes) {
        if (stroke.points.length === 0) continue;

        if (stroke.points.length === 1) {
          const pt = stroke.points[0];
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(2.5, stroke.strokeWidth / 2), 0, Math.PI * 2);
          ctx.fillStyle = stroke.color;
          ctx.fill();
        } else {
          const isSmooth =
            stroke.shapeKind !== 'rectangle' && stroke.shapeKind !== 'line';
          traceStrokePath(ctx, stroke.points, stroke.closed, isSmooth);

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

    // Live in-progress PEN stroke preview
    if (dragModeRef.current === 'PEN' && liveStrokePtsRef.current.length > 0) {
      const pts = liveStrokePtsRef.current;
      ctx.save();
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, Math.max(2, brushSize / 2), 0, Math.PI * 2);
        ctx.fillStyle = activeColor;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.strokeStyle = activeColor;
        ctx.lineWidth = brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }

    // Live in-progress SHAPE preview
    if (
      dragModeRef.current === 'SHAPE' &&
      shapeStartRef.current &&
      shapeCurrentRef.current
    ) {
      const start = shapeStartRef.current;
      const end = shapeCurrentRef.current;
      let previewPts: VectorPoint[] = [];
      let closed = true;
      if (viewModel.activeShape === 'RECTANGLE') {
        previewPts = createRectanglePoints(start, end);
      } else if (viewModel.activeShape === 'CIRCLE') {
        previewPts = createCirclePoints(start, end);
      } else {
        previewPts = createLinePoints(start, end);
        closed = false;
      }

      if (previewPts.length > 0) {
        ctx.save();
        traceStrokePath(
          ctx,
          previewPts,
          closed,
          viewModel.activeShape === 'CIRCLE'
        );
        if (viewModel.shapeFillEnabled && closed) {
          ctx.fillStyle = activeColor;
          ctx.globalAlpha = 0.6;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = activeColor;
        ctx.lineWidth = brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
      }
    }

    // Draw vector control point guides when SELECT or ADD_POINT tool is active
    if (activeTool === 'SELECT' || activeTool === 'ADD_POINT') {
      const activeLayer = character.layers.find((l) => l.id === activeLayerId);
      const layersToShowHandles = activeLayer && activeLayer.visible ? [activeLayer] : [];

      for (const layer of layersToShowHandles) {
        for (const stroke of layer.strokes) {
          const isStrokeSelected =
            selection?.layerId === layer.id && selection?.strokeId === stroke.id;

          if (isStrokeSelected && stroke.points.length >= 2) {
            // Subtle selection skeleton path
            ctx.save();
            const isSmooth =
              stroke.shapeKind !== 'rectangle' && stroke.shapeKind !== 'line';
            traceStrokePath(ctx, stroke.points, stroke.closed, isSmooth);
            ctx.strokeStyle = '#3B82F6';
            ctx.lineWidth = 1.5 / zoom;
            ctx.setLineDash([5 / zoom, 4 / zoom]);
            ctx.stroke();
            ctx.restore();
          }

          // Render point handles on selected stroke OR all points when ADD_POINT is active
          if (isStrokeSelected || activeTool === 'ADD_POINT') {
            for (const pt of stroke.points) {
              const isPointSelected = isStrokeSelected && selection?.pointId === pt.id;
              const radius = (isPointSelected ? 6.5 : 4.5) / zoom;
              ctx.save();
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
              ctx.fillStyle = isPointSelected ? '#3B82F6' : '#FFFFFF';
              ctx.fill();
              ctx.lineWidth = 2 / zoom;
              ctx.strokeStyle = isPointSelected ? '#FFFFFF' : '#3B82F6';
              ctx.stroke();
              ctx.restore();
            }
          }
        }
      }
    }

    // Eraser brush cursor ring
    if (activeTool === 'ERASER' && cursorStagePt) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(
        cursorStagePt.x,
        cursorStagePt.y,
        Math.max(8, brushSize * 1.4),
        0,
        Math.PI * 2
      );
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.5 / zoom;
      ctx.setLineDash([4 / zoom, 3 / zoom]);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }, [canvasSize.height, canvasSize.width, cursorStagePt, viewModel]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const cancelInProgressSingleGesture = () => {
    dragModeRef.current = 'NONE';
    liveStrokePtsRef.current = [];
    shapeStartRef.current = null;
    shapeCurrentRef.current = null;
    eraserSnapshotTakenRef.current = false;
    selectionSnapshotRef.current = null;
    selectionMovedRef.current = false;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = e.currentTarget;
    canvas.setPointerCapture(e.pointerId);

    const localPt = getLocalCoords(e);
    activePointersRef.current.set(e.pointerId, localPt);

    // BUG FIX #3: 2-finger pinch zoom detection
    if (activePointersRef.current.size >= 2) {
      isMultiTouchRef.current = true;
      cancelInProgressSingleGesture();

      const pts = Array.from(activePointersRef.current.values());
      const p1 = pts[0];
      const p2 = pts[1];
      pinchStateRef.current = {
        dist: distanceBetween(p1, p2),
        mid: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 },
      };
      renderCanvas();
      return;
    }

    // Wait if finishing a multi-touch gesture
    if (isMultiTouchRef.current) {
      return;
    }

    const stagePt = screenToStage(localPt.x, localPt.y);
    lastScreenPtRef.current = localPt;
    lastStagePtRef.current = stagePt;
    setCursorStagePt(stagePt);

    // Middle mouse button or Spacebar always pans
    if (e.button === 1 || spacePressed || viewModel.activeTool === 'HAND') {
      // BUG FIX #4: 1 finger / 1 pointer with Hand tool pans canvas
      dragModeRef.current = 'PAN';
      return;
    }

    const tool = viewModel.activeTool;

    if (tool === 'PEN') {
      dragModeRef.current = 'PEN';
      liveStrokePtsRef.current = [
        { id: generateId('pt'), x: stagePt.x, y: stagePt.y },
      ];
      renderCanvas();
    } else if (tool === 'ERASER') {
      dragModeRef.current = 'ERASER';
      eraserSnapshotTakenRef.current = false;
      const radius = Math.max(8, viewModel.brushSize * 1.4);
      const hit = viewModel.eraseAt(stagePt, radius, true);
      if (hit) {
        eraserSnapshotTakenRef.current = true;
      }
    } else if (tool === 'FILL') {
      viewModel.fillAt(stagePt);
    } else if (tool === 'ADD_POINT') {
      // BUG FIX #2: Tapping ANYWHERE adds a point via viewModel.addPoint(currentStagePt)
      viewModel.addPoint(stagePt);
    } else if (tool === 'SELECT') {
      // BUG FIX #1: Tapping a point/stroke selects it; dragging moves it
      const hit = viewModel.selectAt(stagePt);
      if (hit) {
        dragModeRef.current = 'SELECT_MOVE';
        selectionMovedRef.current = false;
        selectionSnapshotRef.current = JSON.parse(JSON.stringify(viewModel.character));
      } else {
        dragModeRef.current = 'NONE';
      }
    } else if (tool === 'EYEDROPPER') {
      dragModeRef.current = 'EYEDROPPER';
      viewModel.eyedropAt(stagePt);
    } else if (tool === 'SHAPES') {
      dragModeRef.current = 'SHAPE';
      shapeStartRef.current = stagePt;
      shapeCurrentRef.current = stagePt;
      renderCanvas();
    } else if (tool === 'ZOOM') {
      dragModeRef.current = 'ZOOM_DRAG';
      zoomDragMovedRef.current = false;
      zoomPivotRef.current = {
        x: localPt.x - canvasSize.width / 2,
        y: localPt.y - canvasSize.height / 2,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const localPt = getLocalCoords(e);
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, localPt);
    }

    // BUG FIX #3: Smooth 2-finger pinch zoom + 2-finger pan
    if (activePointersRef.current.size >= 2) {
      const pts = Array.from(activePointersRef.current.values());
      const p1 = pts[0];
      const p2 = pts[1];
      const newDist = distanceBetween(p1, p2);
      const newMid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };

      if (pinchStateRef.current && pinchStateRef.current.dist > 4 && newDist > 4) {
        const factor = newDist / pinchStateRef.current.dist;
        const midDx = newMid.x - pinchStateRef.current.mid.x;
        const midDy = newMid.y - pinchStateRef.current.mid.y;

        // First shift panOffset by 2-finger midpoint pan, then zoom around midpoint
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

    const stagePt = screenToStage(localPt.x, localPt.y);
    setCursorStagePt(stagePt);

    if (isMultiTouchRef.current || dragModeRef.current === 'NONE') {
      return;
    }

    const mode = dragModeRef.current;

    if (mode === 'PAN') {
      const prev = lastScreenPtRef.current ?? localPt;
      const dx = localPt.x - prev.x;
      const dy = localPt.y - prev.y;
      viewModel.setPanOffset((p) => ({ x: p.x + dx, y: p.y + dy }));
      lastScreenPtRef.current = localPt;
      return;
    }

    if (mode === 'PEN') {
      const pts = liveStrokePtsRef.current;
      const last = pts[pts.length - 1];
      const minSpacing = Math.max(5, 8 / viewModel.zoom);
      if (!last || distanceBetween(last, stagePt) >= minSpacing) {
        liveStrokePtsRef.current = [
          ...pts,
          { id: generateId('pt'), x: stagePt.x, y: stagePt.y },
        ];
        renderCanvas();
      }
    } else if (mode === 'ERASER') {
      const radius = Math.max(8, viewModel.brushSize * 1.4);
      const hit = viewModel.eraseAt(stagePt, radius, !eraserSnapshotTakenRef.current);
      if (hit) {
        eraserSnapshotTakenRef.current = true;
      }
    } else if (mode === 'SELECT_MOVE') {
      const prevStage = lastStagePtRef.current ?? stagePt;
      const dx = stagePt.x - prevStage.x;
      const dy = stagePt.y - prevStage.y;
      if (Math.hypot(dx, dy) > 0.01) {
        if (!selectionMovedRef.current && selectionSnapshotRef.current) {
          viewModel.pushUndoSnapshot(selectionSnapshotRef.current);
          selectionMovedRef.current = true;
        }
        if (viewModel.selection?.pointId) {
          viewModel.moveSelectedPoint(stagePt);
        } else {
          viewModel.moveSelectedStrokeBy(dx, dy);
        }
      }
      lastStagePtRef.current = stagePt;
    } else if (mode === 'EYEDROPPER') {
      viewModel.eyedropAt(stagePt);
    } else if (mode === 'SHAPE') {
      shapeCurrentRef.current = stagePt;
      renderCanvas();
    } else if (mode === 'ZOOM_DRAG') {
      const prev = lastScreenPtRef.current ?? localPt;
      const delta = localPt.x - prev.x - (localPt.y - prev.y) * 0.5;
      if (Math.abs(delta) > 1.5) {
        zoomDragMovedRef.current = true;
        const factor = Math.exp(delta * 0.01);
        viewModel.zoomByFactor(factor, zoomPivotRef.current ?? undefined);
      }
      lastScreenPtRef.current = localPt;
    }
  };

  const cleanupPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);

    if (activePointersRef.current.size < 2) {
      pinchStateRef.current = null;
    }

    // BUG FIX #3: Reset isMultiTouch reliably on pointer-up when fingers lift
    if (activePointersRef.current.size === 0) {
      if (isMultiTouchRef.current) {
        isMultiTouchRef.current = false;
        cancelInProgressSingleGesture();
        renderCanvas();
        return;
      }
    } else {
      // Still another finger down from pinch; wait until all lift
      if (isMultiTouchRef.current) {
        return;
      }
    }

    const mode = dragModeRef.current;
    if (mode === 'PEN') {
      const rawPts = liveStrokePtsRef.current;
      if (rawPts.length > 0) {
        const simplifiedPts = simplifyVectorPoints(
          rawPts,
          Math.max(7, viewModel.brushSize * 0.75)
        );
        viewModel.addStroke({
          points: simplifiedPts,
          color: viewModel.activeColor,
          fillColor: null,
          strokeWidth: viewModel.brushSize,
          closed: false,
          shapeKind: 'freehand',
        });
      }
      liveStrokePtsRef.current = [];
    } else if (mode === 'SHAPE') {
      if (shapeStartRef.current && shapeCurrentRef.current) {
        viewModel.commitShape(shapeStartRef.current, shapeCurrentRef.current);
      }
      shapeStartRef.current = null;
      shapeCurrentRef.current = null;
    } else if (mode === 'ZOOM_DRAG' && !zoomDragMovedRef.current) {
      const localPt = getLocalCoords(e);
      const pivot = {
        x: localPt.x - canvasSize.width / 2,
        y: localPt.y - canvasSize.height / 2,
      };
      viewModel.zoomByFactor(e.altKey ? 0.78 : 1.28, pivot);
    }

    dragModeRef.current = 'NONE';
    lastScreenPtRef.current = null;
    lastStagePtRef.current = null;
    eraserSnapshotTakenRef.current = false;
    selectionSnapshotRef.current = null;
    selectionMovedRef.current = false;
    zoomDragMovedRef.current = false;
    zoomPivotRef.current = null;
    renderCanvas();
  };

  // Mouse wheel / trackpad zoom
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const localPt = getLocalCoords(e);
    if (e.ctrlKey || e.metaKey || viewModel.activeTool === 'ZOOM' || Math.abs(e.deltaY) > 0) {
      // Smooth zoom with wheel around cursor
      const factor = Math.exp(-e.deltaY * 0.0018);
      viewModel.zoomByFactor(factor, {
        x: localPt.x - canvasSize.width / 2,
        y: localPt.y - canvasSize.height / 2,
      });
    }
  };

  const getCursorClass = () => {
    if (spacePressed || viewModel.activeTool === 'HAND') return 'cursor-grab active:cursor-grabbing';
    if (viewModel.activeTool === 'ZOOM') return 'cursor-zoom-in';
    if (viewModel.activeTool === 'SELECT') return 'cursor-default';
    if (viewModel.activeTool === 'EYEDROPPER') return 'cursor-crosshair';
    return 'cursor-crosshair';
  };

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
        onPointerLeave={() => setCursorStagePt(null)}
        onContextMenu={(e) => e.preventDefault()}
        className={`block w-full h-full touch-none ${getCursorClass()}`}
      />

      {/* Minimal unobtrusive bottom-left stage coordinates & fit button */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-3 text-xs text-[#9CA3AF]">
        <span className="font-mono-tabular bg-[#1C1F24]/90 border border-[#2A2E36] rounded-md px-2.5 py-1">
          {cursorStagePt
            ? `${Math.round(cursorStagePt.x)}, ${Math.round(cursorStagePt.y)} px`
            : `${viewModel.character.width} × ${viewModel.character.height}`}
        </span>
      </div>
    </div>
  );
};
