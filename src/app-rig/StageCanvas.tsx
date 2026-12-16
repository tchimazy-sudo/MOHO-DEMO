import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BindPointsHelper,
  Bone,
  BoneHierarchy,
  Character,
  StagePoint,
  SwitchGroupHelper,
  VectorPoint,
  distanceBetween,
  getBonePolygonPoints,
  getBoneTip,
} from '../shared-core';
import { RigViewModel } from './useRigViewModel';

interface StageCanvasProps {
  viewModel: RigViewModel;
}

type DragMode =
  | 'NONE'
  | 'CREATE_BONE'
  | 'MOVE_BONE'
  | 'ROTATE_BONE_TIP'
  | 'REPARENT_BONE'
  | 'BONE_STRENGTH'
  | 'BIND_DRAG'
  | 'UNBIND_DRAG'
  | 'PAN'
  | 'ZOOM_DRAG';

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

  // Multi-touch pinch zoom state (BUG FIX #5: resets cleanly on pointer-up)
  const activePointersRef = useRef<Map<number, StagePoint>>(new Map());
  const isMultiTouchRef = useRef<boolean>(false);
  const pinchStateRef = useRef<{ dist: number; mid: StagePoint } | null>(null);

  // Rigging interaction refs
  const dragModeRef = useRef<DragMode>('NONE');
  const creatingBoneStartRef = useRef<StagePoint | null>(null);
  const creatingBoneEndRef = useRef<StagePoint | null>(null);
  const activeBoneIdRef = useRef<string | null>(null);
  const reparentTargetBoneIdRef = useRef<string | null>(null);
  const reparentCurrentPtRef = useRef<StagePoint | null>(null);
  const strengthStartXRef = useRef<number>(0);
  const strengthStartValRef = useRef<number>(80);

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

  // Keyboard shortcuts (Rigging tools + Undo/Redo + Delete selected bone)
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
        if (viewModel.selectedBoneId) {
          e.preventDefault();
          viewModel.deleteBone(viewModel.selectedBoneId);
        }
      } else if (e.key === 'Escape') {
        viewModel.selectBone(null);
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        const keyMap: Record<string, Parameters<typeof viewModel.setActiveTool>[0]> = {
          b: 'BONE',
          v: 'SELECT',
          p: 'REPARENT_BONE',
          s: 'BONE_STRENGTH',
          m: 'SMART_BONE',
          i: 'BIND_POINTS',
          u: 'UNBIND',
          w: 'SWITCH',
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

  const renderBoneShape = (
    ctx: CanvasRenderingContext2D,
    bone: Bone,
    zoom: number,
    isSelected: boolean,
    isReparentTarget: boolean,
    showStrength: boolean
  ) => {
    const tip = getBoneTip(bone);
    const poly = getBonePolygonPoints(bone);

    // Optional influence strength capsule
    if (showStrength || isSelected) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bone.x, bone.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.lineCap = 'round';
      ctx.lineWidth = bone.strength * 2;
      ctx.strokeStyle = isSelected ? `${bone.color}22` : `${bone.color}12`;
      ctx.stroke();

      if (showStrength && isSelected) {
        ctx.lineWidth = 1.5 / zoom;
        ctx.setLineDash([6 / zoom, 4 / zoom]);
        // Outline capsule edges around base & tip
        ctx.beginPath();
        ctx.arc(bone.x, bone.y, bone.strength, 0, Math.PI * 2);
        ctx.strokeStyle = `${bone.color}88`;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Smart bone angle arc gauge
    if (bone.smartBone?.enabled) {
      ctx.save();
      const arcR = Math.min(36, Math.max(20, bone.length * 0.35));
      const minRad = bone.angle + (bone.smartBone.minAngleDeg * Math.PI) / 180;
      const maxRad = bone.angle + (bone.smartBone.maxAngleDeg * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(bone.x, bone.y, arcR, minRad, maxRad);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5 / zoom;
      ctx.stroke();
      ctx.restore();
    }

    // Tapered Moho bone polygon
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) {
      ctx.lineTo(poly[i].x, poly[i].y);
    }
    ctx.closePath();

    ctx.fillStyle = isReparentTarget
      ? 'rgba(16, 185, 129, 0.35)'
      : isSelected
        ? `${bone.color}55`
        : `${bone.color}2E`;
    ctx.fill();

    ctx.strokeStyle = isReparentTarget
      ? '#10B981'
      : isSelected
        ? '#3B82F6'
        : bone.color;
    ctx.lineWidth = (isSelected || isReparentTarget ? 2.5 : 1.75) / zoom;
    ctx.stroke();

    // Base joint pin
    ctx.beginPath();
    ctx.arc(bone.x, bone.y, (isSelected ? 6 : 4.5) / zoom, 0, Math.PI * 2);
    ctx.fillStyle = isSelected ? '#3B82F6' : '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.75 / zoom;
    ctx.strokeStyle = isSelected ? '#FFFFFF' : bone.color;
    ctx.stroke();

    // Tip rotation handle (highlighted clearly when selected)
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, (isSelected ? 5.5 : 3.5) / zoom, 0, Math.PI * 2);
    ctx.fillStyle = isSelected ? '#60A5FA' : bone.color;
    ctx.fill();
    if (isSelected) {
      ctx.lineWidth = 1.5 / zoom;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
    }

    // Bone label
    ctx.font = `600 ${Math.max(10, 11 / zoom)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = isSelected ? '#1D4ED8' : '#374151';
    ctx.fillText(bone.name, bone.x + 8 / zoom, bone.y - 8 / zoom);

    ctx.restore();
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

    // Studio surround
    ctx.fillStyle = '#141619';
    ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);

    const {
      character,
      bones,
      pointBindings,
      zoom,
      panOffset,
      selectedBoneId,
      activeTool,
      activeBoneColor,
    } = viewModel;
    const cx = canvasSize.width / 2 + panOffset.x;
    const cy = canvasSize.height / 2 + panOffset.y;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(zoom, zoom);
    ctx.translate(-character.width / 2, -character.height / 2);

    // Artboard shadow + stage paper
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 24 / zoom;
    ctx.shadowOffsetY = 8 / zoom;
    ctx.fillStyle = character.backgroundColor;
    ctx.fillRect(0, 0, character.width, character.height);
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = '#333942';
    ctx.lineWidth = 1.5 / zoom;
    ctx.strokeRect(0, 0, character.width, character.height);

    // 1. Render Character Drawing Layers (respecting Switch Group active layer)
    const { controlledLayerIds, activeLayerIds } =
      SwitchGroupHelper.getSwitchVisibility(viewModel.switchGroups);

    for (let lIdx = character.layers.length - 1; lIdx >= 0; lIdx--) {
      const layer = character.layers[lIdx];
      if (!layer.visible) continue;
      if (controlledLayerIds.has(layer.id) && !activeLayerIds.has(layer.id)) {
        continue;
      }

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

    // 2. Render Vector Points & Bindings when BIND_POINTS / UNBIND or a bone is selected
    const showPoints =
      activeTool === 'BIND_POINTS' ||
      activeTool === 'UNBIND' ||
      selectedBoneId !== null;
    if (showPoints) {
      const boneColorMap = new Map(bones.map((b) => [b.id, b.color]));
      for (const layer of character.layers) {
        if (!layer.visible) continue;
        for (const stroke of layer.strokes) {
          for (const pt of stroke.points) {
            const boundBoneId = BindPointsHelper.getBoundBoneId(pointBindings, pt.id);
            const isBoundToSelected = boundBoneId !== null && boundBoneId === selectedBoneId;

            if (activeTool !== 'BIND_POINTS' && activeTool !== 'UNBIND' && !isBoundToSelected) {
              continue;
            }

            const ptRadius = (isBoundToSelected ? 5.5 : boundBoneId ? 4.5 : 3.8) / zoom;
            ctx.save();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, ptRadius, 0, Math.PI * 2);
            if (isBoundToSelected) {
              ctx.fillStyle = '#3B82F6';
              ctx.strokeStyle = '#FFFFFF';
            } else if (boundBoneId) {
              ctx.fillStyle = boneColorMap.get(boundBoneId) ?? '#F59E0B';
              ctx.strokeStyle = '#111827';
            } else {
              ctx.fillStyle = '#FFFFFF';
              ctx.strokeStyle = '#6B7280';
            }
            ctx.fill();
            ctx.lineWidth = 1.6 / zoom;
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    }

    // 3. Parent -> Child hierarchy dashed connector lines
    const boneById = new Map(bones.map((b) => [b.id, b]));
    for (const bone of bones) {
      if (!bone.parentId) continue;
      const parent = boneById.get(bone.parentId);
      if (!parent) continue;
      const parentTip = getBoneTip(parent);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(parentTip.x, parentTip.y);
      ctx.lineTo(bone.x, bone.y);
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.7)';
      ctx.lineWidth = 1.5 / zoom;
      ctx.setLineDash([4 / zoom, 4 / zoom]);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Render all Bones
    const showStrengthOverlay = activeTool === 'BONE_STRENGTH';
    for (const bone of bones) {
      renderBoneShape(
        ctx,
        bone,
        zoom,
        bone.id === selectedBoneId,
        bone.id === reparentTargetBoneIdRef.current,
        showStrengthOverlay
      );
    }

    // 5. Live preview line while creating a bone (BUG FIX #1)
    if (
      dragModeRef.current === 'CREATE_BONE' &&
      creatingBoneStartRef.current &&
      creatingBoneEndRef.current
    ) {
      const s = creatingBoneStartRef.current;
      const e = creatingBoneEndRef.current;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(e.x, e.y);
      ctx.strokeStyle = activeBoneColor;
      ctx.lineWidth = 3 / zoom;
      ctx.setLineDash([6 / zoom, 4 / zoom]);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(s.x, s.y, 5 / zoom, 0, Math.PI * 2);
      ctx.fillStyle = activeBoneColor;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(e.x, e.y, 4.5 / zoom, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2 / zoom;
      ctx.strokeStyle = activeBoneColor;
      ctx.stroke();
      ctx.restore();
    }

    // 6. Live reparent connector line while dragging REPARENT_BONE (BUG FIX #4)
    if (
      dragModeRef.current === 'REPARENT_BONE' &&
      activeBoneIdRef.current &&
      reparentCurrentPtRef.current
    ) {
      const child = boneById.get(activeBoneIdRef.current);
      if (child) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(child.x, child.y);
        ctx.lineTo(reparentCurrentPtRef.current.x, reparentCurrentPtRef.current.y);
        ctx.strokeStyle = reparentTargetBoneIdRef.current ? '#10B981' : '#3B82F6';
        ctx.lineWidth = 2.5 / zoom;
        ctx.setLineDash([5 / zoom, 4 / zoom]);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
    ctx.restore();
  }, [canvasSize.height, canvasSize.width, viewModel]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const cancelSingleGesture = () => {
    dragModeRef.current = 'NONE';
    creatingBoneStartRef.current = null;
    creatingBoneEndRef.current = null;
    activeBoneIdRef.current = null;
    reparentTargetBoneIdRef.current = null;
    reparentCurrentPtRef.current = null;
    dragSnapshotRef.current = null;
    dragMovedRef.current = false;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const localPt = getLocalCoords(e);
    activePointersRef.current.set(e.pointerId, localPt);

    // BUG FIX #5: 2-finger pinch zoom
    if (activePointersRef.current.size >= 2) {
      isMultiTouchRef.current = true;
      cancelSingleGesture();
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

    // BUG FIX #6: Hand tool or middle mouse / Spacebar pans canvas
    if (e.button === 1 || spacePressed || viewModel.activeTool === 'HAND') {
      dragModeRef.current = 'PAN';
      return;
    }

    const tool = viewModel.activeTool;

    if (tool === 'BONE') {
      // BUG FIX #1: Set creatingBoneStart anywhere (even empty space)
      dragModeRef.current = 'CREATE_BONE';
      creatingBoneStartRef.current = stagePt;
      creatingBoneEndRef.current = stagePt;
      renderCanvas();
    } else if (tool === 'SELECT') {
      // BUG FIX #2: Tap bone selects; drag bone moves; drag tip rotates
      const hit = viewModel.hitTestBone(stagePt);
      if (hit) {
        viewModel.selectBone(hit.boneId);
        activeBoneIdRef.current = hit.boneId;
        dragModeRef.current = hit.part === 'TIP' ? 'ROTATE_BONE_TIP' : 'MOVE_BONE';
        dragMovedRef.current = false;
        dragSnapshotRef.current = JSON.parse(JSON.stringify(viewModel.character)) as Character;
      } else {
        viewModel.selectBone(null);
        dragModeRef.current = 'NONE';
      }
    } else if (tool === 'REPARENT_BONE') {
      // BUG FIX #4: Drag a bone onto another bone to make it a child
      const hit = viewModel.hitTestBone(stagePt);
      if (hit) {
        viewModel.selectBone(hit.boneId);
        activeBoneIdRef.current = hit.boneId;
        reparentTargetBoneIdRef.current = null;
        reparentCurrentPtRef.current = stagePt;
        dragModeRef.current = 'REPARENT_BONE';
        renderCanvas();
      }
    } else if (tool === 'BONE_STRENGTH') {
      const hit = viewModel.hitTestBone(stagePt);
      const targetId = hit?.boneId ?? viewModel.selectedBoneId;
      if (hit) {
        viewModel.selectBone(hit.boneId);
      }
      if (targetId) {
        const bone = viewModel.bones.find((b) => b.id === targetId);
        if (bone) {
          activeBoneIdRef.current = targetId;
          strengthStartXRef.current = localPt.x;
          strengthStartValRef.current = bone.strength;
          dragMovedRef.current = false;
          dragSnapshotRef.current = JSON.parse(JSON.stringify(viewModel.character)) as Character;
          dragModeRef.current = 'BONE_STRENGTH';
        }
      }
    } else if (tool === 'SMART_BONE') {
      const hit = viewModel.hitTestBone(stagePt);
      if (hit) {
        viewModel.selectBone(hit.boneId);
        const bone = viewModel.bones.find((b) => b.id === hit.boneId);
        if (bone && !bone.smartBone) {
          viewModel.updateSmartBone(bone.id, {
            enabled: true,
            actionName: `${bone.name} Turn`,
            minAngleDeg: -45,
            maxAngleDeg: 45,
          });
        }
      }
    } else if (tool === 'BIND_POINTS') {
      // BUG FIX #3: Tapping points binds them to selected bone
      viewModel.bindPointAt(stagePt);
      dragModeRef.current = 'BIND_DRAG';
    } else if (tool === 'UNBIND') {
      viewModel.unbindAt(stagePt);
      dragModeRef.current = 'UNBIND_DRAG';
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

    // BUG FIX #5: Smooth 2-finger pinch zoom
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

    if (isMultiTouchRef.current || dragModeRef.current === 'NONE') return;

    const mode = dragModeRef.current;

    if (mode === 'PAN') {
      const prev = lastScreenPtRef.current ?? localPt;
      const dx = localPt.x - prev.x;
      const dy = localPt.y - prev.y;
      viewModel.setPanOffset((p) => ({ x: p.x + dx, y: p.y + dy }));
      lastScreenPtRef.current = localPt;
    } else if (mode === 'CREATE_BONE') {
      creatingBoneEndRef.current = stagePt;
      renderCanvas();
    } else if (mode === 'MOVE_BONE' && activeBoneIdRef.current) {
      const prevStage = lastStagePtRef.current ?? stagePt;
      const dx = stagePt.x - prevStage.x;
      const dy = stagePt.y - prevStage.y;
      if (Math.hypot(dx, dy) > 0.01) {
        if (!dragMovedRef.current && dragSnapshotRef.current) {
          viewModel.pushUndoSnapshot(dragSnapshotRef.current);
          dragMovedRef.current = true;
        }
        viewModel.moveBoneBy(activeBoneIdRef.current, dx, dy);
      }
      lastStagePtRef.current = stagePt;
    } else if (mode === 'ROTATE_BONE_TIP' && activeBoneIdRef.current) {
      if (!dragMovedRef.current && dragSnapshotRef.current) {
        viewModel.pushUndoSnapshot(dragSnapshotRef.current);
        dragMovedRef.current = true;
      }
      viewModel.rotateBoneTipTo(activeBoneIdRef.current, stagePt);
    } else if (mode === 'REPARENT_BONE' && activeBoneIdRef.current) {
      reparentCurrentPtRef.current = stagePt;
      const hit = viewModel.hitTestBone(stagePt);
      if (
        hit &&
        hit.boneId !== activeBoneIdRef.current &&
        !BoneHierarchy.isDescendant(viewModel.bones, activeBoneIdRef.current, hit.boneId)
      ) {
        reparentTargetBoneIdRef.current = hit.boneId;
      } else {
        reparentTargetBoneIdRef.current = null;
      }
      renderCanvas();
    } else if (mode === 'BONE_STRENGTH' && activeBoneIdRef.current) {
      const dx = localPt.x - strengthStartXRef.current;
      if (Math.abs(dx) > 2) {
        if (!dragMovedRef.current && dragSnapshotRef.current) {
          viewModel.pushUndoSnapshot(dragSnapshotRef.current);
          dragMovedRef.current = true;
        }
        viewModel.setBoneStrength(
          activeBoneIdRef.current,
          strengthStartValRef.current + dx * 0.75,
          false
        );
      }
    } else if (mode === 'BIND_DRAG') {
      viewModel.bindPointAt(stagePt);
    } else if (mode === 'UNBIND_DRAG') {
      viewModel.unbindAt(stagePt);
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

    // BUG FIX #5: Always reset isMultiTouch when all pointers lift
    if (activePointersRef.current.size === 0) {
      if (isMultiTouchRef.current) {
        isMultiTouchRef.current = false;
        cancelSingleGesture();
        renderCanvas();
        return;
      }
    } else if (isMultiTouchRef.current) {
      return;
    }

    const mode = dragModeRef.current;

    if (mode === 'CREATE_BONE' && creatingBoneStartRef.current && creatingBoneEndRef.current) {
      // BUG FIX #1: Lift finger -> call viewModel.createBone(start, end)
      viewModel.createBone(creatingBoneStartRef.current, creatingBoneEndRef.current);
    } else if (mode === 'REPARENT_BONE' && activeBoneIdRef.current) {
      // BUG FIX #4: Drop onto target bone -> reparent; drag far into empty space -> unparent
      if (reparentTargetBoneIdRef.current) {
        viewModel.reparentBone(activeBoneIdRef.current, reparentTargetBoneIdRef.current);
      } else if (reparentCurrentPtRef.current && lastStagePtRef.current) {
        if (distanceBetween(lastStagePtRef.current, reparentCurrentPtRef.current) > 24) {
          const bone = viewModel.bones.find((b) => b.id === activeBoneIdRef.current);
          if (bone?.parentId) {
            viewModel.reparentBone(activeBoneIdRef.current, null);
          }
        }
      }
    } else if (mode === 'ZOOM_DRAG' && !zoomDragMovedRef.current) {
      const localPt = getLocalCoords(e);
      viewModel.zoomByFactor(e.altKey ? 0.78 : 1.28, {
        x: localPt.x - canvasSize.width / 2,
        y: localPt.y - canvasSize.height / 2,
      });
    }

    cancelSingleGesture();
    lastScreenPtRef.current = null;
    lastStagePtRef.current = null;
    zoomDragMovedRef.current = false;
    zoomPivotRef.current = null;
    renderCanvas();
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

  const getCursorClass = () => {
    if (spacePressed || viewModel.activeTool === 'HAND') return 'cursor-grab active:cursor-grabbing';
    if (viewModel.activeTool === 'ZOOM') return 'cursor-zoom-in';
    if (viewModel.activeTool === 'SELECT' || viewModel.activeTool === 'REPARENT_BONE') {
      return 'cursor-default';
    }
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

      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-3 text-xs text-[#9CA3AF]">
        <span className="font-mono-tabular bg-[#1C1F24]/90 border border-[#2A2E36] rounded-md px-2.5 py-1">
          {cursorStagePt
            ? `${Math.round(cursorStagePt.x)}, ${Math.round(cursorStagePt.y)} px`
            : `${viewModel.bones.length} ${viewModel.bones.length === 1 ? 'bone' : 'bones'}`}
        </span>
      </div>
    </div>
  );
};
