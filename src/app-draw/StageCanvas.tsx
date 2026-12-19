import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Character,
  Layer,
  StagePoint,
  VectorPoint,
  createCirclePoints,
  createLinePoints,
  createRectanglePoints,
  distanceBetween,
  generateId,
  renderCharacterLayers,
  simplifyVectorPoints,
  traceSmoothStrokePath,
} from '../shared-core';
import { useMultiTouchUndoRedo } from '../components/useMultiTouchUndoRedo';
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
  | 'REF_MOVE'
  | 'REF_RESIZE'
  | 'REF_ROTATE'
  | 'ZOOM_DRAG'
  | 'EYEDROPPER';

function getReferenceCorners(layer: Layer): {
  center: StagePoint;
  corners: StagePoint[];
  rotateHandle: StagePoint;
  w: number;
  h: number;
} | null {
  const t = layer.referenceTransform;
  if (!t) return null;
  const w = (layer.referenceWidth || 400) * t.scaleX;
  const h = (layer.referenceHeight || 400) * t.scaleY;
  const cos = Math.cos(t.rotation);
  const sin = Math.sin(t.rotation);
  const toWorld = (lx: number, ly: number): StagePoint => ({
    x: t.x + lx * cos - ly * sin,
    y: t.y + lx * sin + ly * cos,
  });
  return {
    center: { x: t.x, y: t.y },
    corners: [
      toWorld(-w / 2, -h / 2),
      toWorld(w / 2, -h / 2),
      toWorld(w / 2, h / 2),
      toWorld(-w / 2, h / 2),
    ],
    rotateHandle: toWorld(0, -h / 2 - 28),
    w,
    h,
  };
}

function pointInReferenceBox(pt: StagePoint, layer: Layer): boolean {
  const t = layer.referenceTransform;
  if (!t) return false;
  const dx = pt.x - t.x;
  const dy = pt.y - t.y;
  const cos = Math.cos(-t.rotation);
  const sin = Math.sin(-t.rotation);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  const hw = Math.abs((layer.referenceWidth || 400) * t.scaleX) / 2;
  const hh = Math.abs((layer.referenceHeight || 400) * t.scaleY) / 2;
  return Math.abs(lx) <= hw && Math.abs(ly) <= hh;
}

export const StageCanvas: React.FC<StageCanvasProps> = ({ viewModel }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [imageTick, setImageTick] = useState(0);
  const [canvasSize, setCanvasSize] = useState({ width: 960, height: 640 });
  const [spacePressed, setSpacePressed] = useState(false);
  const [cursorStagePt, setCursorStagePt] = useState<StagePoint | null>(null);

  useMultiTouchUndoRedo(containerRef, viewModel.undo, viewModel.redo);

  const activePointersRef = useRef<Map<number, StagePoint>>(new Map());
  const isMultiTouchRef = useRef<boolean>(false);
  const pinchStateRef = useRef<{ dist: number; mid: StagePoint } | null>(null);

  const dragModeRef = useRef<DragMode>('NONE');
  const lastScreenPtRef = useRef<StagePoint | null>(null);
  const lastStagePtRef = useRef<StagePoint | null>(null);
  const shapeStartRef = useRef<StagePoint | null>(null);
  const shapeCurrentRef = useRef<StagePoint | null>(null);
  const liveStrokePtsRef = useRef<VectorPoint[]>([]);
  const eraserSnapshotTakenRef = useRef<boolean>(false);
  const selectionSnapshotRef = useRef<Character | null>(null);
  const selectionMovedRef = useRef<boolean>(false);
  const refStartDistRef = useRef<number>(1);
  const refStartScaleRef = useRef<{ x: number; y: number }>({ x: 1, y: 1 });
  const refSnapshotTakenRef = useRef<boolean>(false);
  const zoomDragMovedRef = useRef<boolean>(false);
  const zoomPivotRef = useRef<StagePoint | null>(null);

  // Preload reference images so they paint immediately once decoded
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
        if (e.shiftKey) viewModel.redo();
        else viewModel.undo();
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
        if (mapped) viewModel.setActiveTool(mapped);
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

    // Dark studio surround
    ctx.fillStyle = '#111214';
    ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);

    const { character, zoom, panOffset, selection, activeTool, activeLayerId, activeColor, brushSize } =
      viewModel;
    const cx = canvasSize.width / 2 + panOffset.x;
    const cy = canvasSize.height / 2 + panOffset.y;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(zoom, zoom);
    ctx.translate(-character.width / 2, -character.height / 2);

    // Artboard shadow + stage paper
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 28 / zoom;
    ctx.shadowOffsetY = 8 / zoom;
    ctx.fillStyle = character.backgroundColor;
    ctx.fillRect(0, 0, character.width, character.height);
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = '#2D3138';
    ctx.lineWidth = 1.5 / zoom;
    ctx.strokeRect(0, 0, character.width, character.height);

    // Shared Moho renderer: noisy outlines, extra lines, reference images
    renderCharacterLayers(ctx, {
      layers: character.layers,
      frame: 0,
      includeReferences: true,
      imageCache: imageCacheRef.current,
    });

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
    if (dragModeRef.current === 'SHAPE' && shapeStartRef.current && shapeCurrentRef.current) {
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
        traceSmoothStrokePath(ctx, previewPts, closed, viewModel.activeShape === 'CIRCLE');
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

    // Active layer overlays (Moho cyan square control points OR Reference Transform Box)
    const activeLayer = character.layers.find((l) => l.id === activeLayerId);

    if (activeTool === 'SELECT' && activeLayer?.kind === 'reference' && activeLayer.visible && !activeLayer.locked) {
      const box = getReferenceCorners(activeLayer);
      if (box) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(box.corners[0].x, box.corners[0].y);
        for (let i = 1; i < 4; i++) ctx.lineTo(box.corners[i].x, box.corners[i].y);
        ctx.closePath();
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 2 / zoom;
        ctx.setLineDash([6 / zoom, 4 / zoom]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Line to rotate handle
        const topMid = {
          x: (box.corners[0].x + box.corners[1].x) / 2,
          y: (box.corners[0].y + box.corners[1].y) / 2,
        };
        ctx.beginPath();
        ctx.moveTo(topMid.x, topMid.y);
        ctx.lineTo(box.rotateHandle.x, box.rotateHandle.y);
        ctx.stroke();

        // Corner resize handles
        for (const c of box.corners) {
          const hs = 9 / zoom;
          ctx.fillStyle = '#0B1114';
          ctx.fillRect(c.x - hs / 2, c.y - hs / 2, hs, hs);
          ctx.strokeStyle = '#22D3EE';
          ctx.lineWidth = 2 / zoom;
          ctx.strokeRect(c.x - hs / 2, c.y - hs / 2, hs, hs);
        }

        // Rotate handle circle
        ctx.beginPath();
        ctx.arc(box.rotateHandle.x, box.rotateHandle.y, 6.5 / zoom, 0, Math.PI * 2);
        ctx.fillStyle = '#22D3EE';
        ctx.fill();
        ctx.strokeStyle = '#0B1114';
        ctx.lineWidth = 1.5 / zoom;
        ctx.stroke();
        ctx.restore();
      }
    }

    if ((activeTool === 'SELECT' || activeTool === 'ADD_POINT') && activeLayer && activeLayer.visible && activeLayer.kind !== 'reference') {
      for (const stroke of activeLayer.strokes) {
        const isStrokeSelected =
          selection?.layerId === activeLayer.id && selection?.strokeId === stroke.id;

        if (isStrokeSelected && stroke.points.length >= 2) {
          ctx.save();
          const isSmooth = stroke.shapeKind !== 'rectangle' && stroke.shapeKind !== 'line';
          traceSmoothStrokePath(ctx, stroke.points, stroke.closed, isSmooth);
          ctx.strokeStyle = '#22D3EE';
          ctx.lineWidth = 1.5 / zoom;
          ctx.setLineDash([5 / zoom, 4 / zoom]);
          ctx.stroke();
          ctx.restore();
        }

        if (isStrokeSelected || activeTool === 'ADD_POINT') {
          for (const pt of stroke.points) {
            const isPointSelected = isStrokeSelected && selection?.pointId === pt.id;
            const s = (isPointSelected ? 8.5 : 6.5) / zoom;
            ctx.save();
            ctx.fillStyle = isPointSelected ? '#22D3EE' : '#0B1114';
            ctx.fillRect(pt.x - s / 2, pt.y - s / 2, s, s);
            ctx.lineWidth = 1.6 / zoom;
            ctx.strokeStyle = isPointSelected ? '#FFFFFF' : '#22D3EE';
            ctx.strokeRect(pt.x - s / 2, pt.y - s / 2, s, s);
            ctx.restore();
          }
        }
      }
    }

    if (activeTool === 'ERASER' && cursorStagePt) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cursorStagePt.x, cursorStagePt.y, Math.max(8, brushSize * 1.4), 0, Math.PI * 2);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.5 / zoom;
      ctx.setLineDash([4 / zoom, 3 / zoom]);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }, [canvasSize.height, canvasSize.width, cursorStagePt, imageTick, viewModel]);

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
    refSnapshotTakenRef.current = false;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const localPt = getLocalCoords(e);
    activePointersRef.current.set(e.pointerId, localPt);

    if (activePointersRef.current.size >= 2) {
      isMultiTouchRef.current = true;
      cancelInProgressSingleGesture();
      const pts = Array.from(activePointersRef.current.values());
      pinchStateRef.current = {
        dist: distanceBetween(pts[0], pts[1]),
        mid: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
      };
      renderCanvas();
      return;
    }

    if (isMultiTouchRef.current) return;

    const stagePt = screenToStage(localPt.x, localPt.y);
    lastScreenPtRef.current = localPt;
    lastStagePtRef.current = stagePt;
    setCursorStagePt(stagePt);

    if (e.button === 1 || spacePressed || viewModel.activeTool === 'HAND') {
      dragModeRef.current = 'PAN';
      return;
    }

    const tool = viewModel.activeTool;

    if (tool === 'PEN') {
      dragModeRef.current = 'PEN';
      liveStrokePtsRef.current = [{ id: generateId('pt'), x: stagePt.x, y: stagePt.y }];
      renderCanvas();
    } else if (tool === 'ERASER') {
      dragModeRef.current = 'ERASER';
      eraserSnapshotTakenRef.current = false;
      const hit = viewModel.eraseAt(stagePt, Math.max(8, viewModel.brushSize * 1.4), true);
      if (hit) eraserSnapshotTakenRef.current = true;
    } else if (tool === 'FILL') {
      viewModel.fillAt(stagePt);
    } else if (tool === 'ADD_POINT') {
      viewModel.addPoint(stagePt);
    } else if (tool === 'SELECT') {
      // Check unlocked active reference layer gizmo first
      const activeLayer = viewModel.character.layers.find((l) => l.id === viewModel.activeLayerId);
      if (activeLayer?.kind === 'reference' && activeLayer.visible && !activeLayer.locked && activeLayer.referenceTransform) {
        const box = getReferenceCorners(activeLayer);
        if (box) {
          const hitTol = 18 / Math.max(0.25, viewModel.zoom);
          if (distanceBetween(stagePt, box.rotateHandle) <= hitTol) {
            dragModeRef.current = 'REF_ROTATE';
            refSnapshotTakenRef.current = false;
            return;
          }
          if (box.corners.some((c) => distanceBetween(stagePt, c) <= hitTol)) {
            dragModeRef.current = 'REF_RESIZE';
            refStartDistRef.current = Math.max(10, distanceBetween(stagePt, box.center));
            refStartScaleRef.current = {
              x: activeLayer.referenceTransform.scaleX,
              y: activeLayer.referenceTransform.scaleY,
            };
            refSnapshotTakenRef.current = false;
            return;
          }
          if (pointInReferenceBox(stagePt, activeLayer)) {
            dragModeRef.current = 'REF_MOVE';
            refSnapshotTakenRef.current = false;
            return;
          }
        }
      }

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

    const stagePt = screenToStage(localPt.x, localPt.y);
    setCursorStagePt(stagePt);
    if (isMultiTouchRef.current || dragModeRef.current === 'NONE') return;

    const mode = dragModeRef.current;

    if (mode === 'PAN') {
      const prev = lastScreenPtRef.current ?? localPt;
      viewModel.setPanOffset((p) => ({ x: p.x + localPt.x - prev.x, y: p.y + localPt.y - prev.y }));
      lastScreenPtRef.current = localPt;
    } else if (mode === 'PEN') {
      const pts = liveStrokePtsRef.current;
      const last = pts[pts.length - 1];
      if (!last || distanceBetween(last, stagePt) >= Math.max(5, 8 / viewModel.zoom)) {
        liveStrokePtsRef.current = [...pts, { id: generateId('pt'), x: stagePt.x, y: stagePt.y }];
        renderCanvas();
      }
    } else if (mode === 'ERASER') {
      const hit = viewModel.eraseAt(stagePt, Math.max(8, viewModel.brushSize * 1.4), !eraserSnapshotTakenRef.current);
      if (hit) eraserSnapshotTakenRef.current = true;
    } else if (mode === 'REF_MOVE') {
      const activeLayer = viewModel.character.layers.find((l) => l.id === viewModel.activeLayerId);
      const prev = lastStagePtRef.current ?? stagePt;
      if (activeLayer?.referenceTransform) {
        if (!refSnapshotTakenRef.current) {
          viewModel.pushUndoSnapshot(undefined, 'Move Reference');
          refSnapshotTakenRef.current = true;
        }
        viewModel.updateReferenceTransform(activeLayer.id, {
          x: activeLayer.referenceTransform.x + (stagePt.x - prev.x),
          y: activeLayer.referenceTransform.y + (stagePt.y - prev.y),
        });
      }
      lastStagePtRef.current = stagePt;
    } else if (mode === 'REF_RESIZE') {
      const activeLayer = viewModel.character.layers.find((l) => l.id === viewModel.activeLayerId);
      if (activeLayer?.referenceTransform) {
        if (!refSnapshotTakenRef.current) {
          viewModel.pushUndoSnapshot(undefined, 'Resize Reference');
          refSnapshotTakenRef.current = true;
        }
        const dist = Math.max(10, distanceBetween(stagePt, { x: activeLayer.referenceTransform.x, y: activeLayer.referenceTransform.y }));
        const ratio = dist / refStartDistRef.current;
        viewModel.updateReferenceTransform(activeLayer.id, {
          scaleX: Math.max(0.1, Math.min(6, refStartScaleRef.current.x * ratio)),
          scaleY: Math.max(0.1, Math.min(6, refStartScaleRef.current.y * ratio)),
        });
      }
    } else if (mode === 'REF_ROTATE') {
      const activeLayer = viewModel.character.layers.find((l) => l.id === viewModel.activeLayerId);
      if (activeLayer?.referenceTransform) {
        if (!refSnapshotTakenRef.current) {
          viewModel.pushUndoSnapshot(undefined, 'Rotate Reference');
          refSnapshotTakenRef.current = true;
        }
        const angle = Math.atan2(stagePt.y - activeLayer.referenceTransform.y, stagePt.x - activeLayer.referenceTransform.x) + Math.PI / 2;
        viewModel.updateReferenceTransform(activeLayer.id, { rotation: angle });
      }
    } else if (mode === 'SELECT_MOVE') {
      const prevStage = lastStagePtRef.current ?? stagePt;
      const dx = stagePt.x - prevStage.x;
      const dy = stagePt.y - prevStage.y;
      if (Math.hypot(dx, dy) > 0.01) {
        if (!selectionMovedRef.current && selectionSnapshotRef.current) {
          viewModel.pushUndoSnapshot(selectionSnapshotRef.current, 'Move Vector');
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
        cancelInProgressSingleGesture();
        renderCanvas();
        return;
      }
    } else if (isMultiTouchRef.current) {
      return;
    }

    const mode = dragModeRef.current;
    if (mode === 'PEN') {
      const rawPts = liveStrokePtsRef.current;
      if (rawPts.length > 0) {
        const simplifiedPts = simplifyVectorPoints(rawPts, Math.max(7, viewModel.brushSize * 0.75));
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
      viewModel.zoomByFactor(e.altKey ? 0.78 : 1.28, {
        x: localPt.x - canvasSize.width / 2,
        y: localPt.y - canvasSize.height / 2,
      });
    }

    cancelInProgressSingleGesture();
    lastScreenPtRef.current = null;
    lastStagePtRef.current = null;
    zoomDragMovedRef.current = false;
    zoomPivotRef.current = null;
    renderCanvas();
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

  const getCursorClass = () => {
    if (spacePressed || viewModel.activeTool === 'HAND') return 'cursor-grab active:cursor-grabbing';
    if (viewModel.activeTool === 'ZOOM') return 'cursor-zoom-in';
    if (viewModel.activeTool === 'SELECT') return 'cursor-default';
    return 'cursor-crosshair';
  };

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
        onPointerLeave={() => setCursorStagePt(null)}
        onContextMenu={(e) => e.preventDefault()}
        className={`block w-full h-full touch-none ${getCursorClass()}`}
      />

      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 text-[11px] text-[#9CA3AF]">
        <span className="font-mono-tabular bg-[#1C1E22]/90 border border-[#2D3138] rounded-md px-2.5 py-1">
          {cursorStagePt
            ? `${Math.round(cursorStagePt.x)}, ${Math.round(cursorStagePt.y)} px`
            : `${viewModel.character.width} × ${viewModel.character.height}`}
        </span>
      </div>
    </div>
  );
};
