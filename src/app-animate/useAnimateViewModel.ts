import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimateTool,
  AudioTrack,
  BindPoints,
  Bone,
  BoneKeyframe,
  BoneSwitch,
  Character,
  KeyframeEasing,
  StagePoint,
  SwitchGroup,
  SwitchGroupHelper,
  SwitchKeyframe,
  createDefaultCharacter,
  distanceBetween,
  distancePointToBone,
  downloadMohoFile,
  evaluateBonesAtFrame,
  generateAutoLipSyncKeyframes,
  getBoneTip,
  parseMohoFile,
} from '../shared-core';

interface HistoryEntry {
  character: Character;
  label: string;
}

const ANIMATE_AUTOSAVE_KEY = 'moho_animate_autosave_v1';
const STUDIO_SHARED_KEY = 'moho_studio_shared_v1';
const MAX_HISTORY = 60;

function cloneCharacter(char: Character): Character {
  return JSON.parse(JSON.stringify(char)) as Character;
}

function loadInitialCharacter(): Character {
  if (typeof window !== 'undefined') {
    try {
      const shared = window.localStorage.getItem(STUDIO_SHARED_KEY);
      if (shared) return parseMohoFile(shared);
      const savedAnim = window.localStorage.getItem(ANIMATE_AUTOSAVE_KEY);
      if (savedAnim) return parseMohoFile(savedAnim);
      const savedRig = window.localStorage.getItem('moho_rig_autosave_v1');
      if (savedRig) return parseMohoFile(savedRig);
    } catch {
      // Ignore corrupt storage
    }
  }
  return createDefaultCharacter();
}

export interface AnimateBoneHit {
  boneId: string;
  part: 'TIP' | 'BODY';
}

export interface AnimateViewModel {
  character: Character;
  bones: Bone[];
  posedBones: Bone[];
  pointBindings: BindPoints;
  switchGroups: SwitchGroup[];
  switchKeyframes: SwitchKeyframe[];
  boneKeyframes: BoneKeyframe[];
  boneSwitches: BoneSwitch;
  audioTrack: AudioTrack | null;
  activeSwitchIndices: Record<string, number>;

  activeTool: AnimateTool;
  selectedBoneId: string | null;
  selectedKeyframeFrame: number | null;
  currentFrame: number;
  fps: number;
  totalFrames: number;
  isPlaying: boolean;
  loopPlayback: boolean;
  onionSkin: boolean;
  relativeOnions: boolean;
  selectedLayerOnly: boolean;
  zoom: number;
  panOffset: StagePoint;
  openedFileName: string | null;
  canUndo: boolean;
  canRedo: boolean;
  toastMessage: string | null;

  setActiveTool: (tool: AnimateTool) => void;
  selectBone: (boneId: string | null) => void;
  setSelectedKeyframeFrame: (frame: number | null) => void;
  setFps: (fps: number) => void;
  setTotalFrames: (frames: number) => void;
  setLoopPlayback: (loop: boolean) => void;
  setOnionSkin: (enabled: boolean) => void;
  setRelativeOnions: (enabled: boolean) => void;
  setSelectedLayerOnly: (enabled: boolean) => void;
  setZoom: (zoom: number) => void;
  setPanOffset: (offset: StagePoint | ((prev: StagePoint) => StagePoint)) => void;
  zoomByFactor: (factor: number, screenPivot?: StagePoint) => void;
  resetView: (viewportWidth?: number, viewportHeight?: number) => void;

  seekToFrame: (frame: number) => void;
  togglePlay: () => void;
  stopPlayback: () => void;

  undo: () => void;
  redo: () => void;
  pushUndoSnapshot: (snapshot?: Character, label?: string) => void;

  hitTestPosedBone: (stagePt: StagePoint) => AnimateBoneHit | null;
  poseMoveBoneBy: (boneId: string, dx: number, dy: number) => void;
  poseRotateBoneTipTo: (boneId: string, tipStagePt: StagePoint) => void;

  addKeyframeAtCurrentFrame: () => void;
  removeKeyframeAtFrame: (frame: number) => void;
  moveBoneKeyframe: (fromFrame: number, toFrame: number) => void;
  moveSwitchKeyframe: (switchGroupId: string, fromFrame: number, toFrame: number) => void;
  setKeyframeEasing: (frame: number, easing: KeyframeEasing) => void;

  setSwitchKeyframe: (frame: number, switchGroupId: string, layerIndex: number) => void;
  removeSwitchKeyframe: (frame: number, switchGroupId: string) => void;

  importAudioFile: (file: File) => Promise<void>;
  removeAudioTrack: () => void;
  setAudioVolume: (volume: number) => void;
  toggleAudioMute: () => void;
  setAudioStartFrame: (startFrame: number) => void;
  runAutoLipSync: () => void;

  openMohoFile: (file: File) => Promise<void>;
  saveMohoFile: () => void;
  dismissToast: () => void;
}

export function useAnimateViewModel(): AnimateViewModel {
  const [character, setCharacter] = useState<Character>(() => loadInitialCharacter());
  const [activeTool, setActiveTool] = useState<AnimateTool>('SELECT_POSE');
  const [selectedBoneId, setSelectedBoneId] = useState<string | null>(null);
  const [selectedKeyframeFrame, setSelectedKeyframeFrame] = useState<number | null>(null);
  const [currentFrame, setCurrentFrame] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loopPlayback, setLoopPlayback] = useState<boolean>(true);
  const [onionSkin, setOnionSkin] = useState<boolean>(false);
  const [relativeOnions, setRelativeOnions] = useState<boolean>(false);
  const [selectedLayerOnly, setSelectedLayerOnly] = useState<boolean>(false);
  const [zoom, setZoomState] = useState<number>(0.85);
  const [panOffset, setPanOffset] = useState<StagePoint>({ x: 0, y: 0 });
  const [openedFileName, setOpenedFileName] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const playStartWallRef = useRef<number>(0);
  const playStartFrameRef = useRef<number>(0);

  const pastRef = useRef<HistoryEntry[]>([]);
  const futureRef = useRef<HistoryEntry[]>([]);
  const [, setHistoryTick] = useState(0);

  const characterRef = useRef(character);
  characterRef.current = character;

  const currentFrameRef = useRef(currentFrame);
  currentFrameRef.current = currentFrame;

  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const restBones = character.bones ?? [];
  const pointBindings = character.pointBindings ?? {};
  const switchGroups = character.switchGroups ?? [];
  const switchKeyframes = character.switchKeyframes ?? [];
  const boneKeyframes = character.boneKeyframes ?? [];
  const boneSwitches = character.boneSwitches ?? {};
  const audioTrack = character.audioTrack ?? null;
  const fps = character.fps ?? 24;
  const totalFrames = character.totalFrames ?? 120;

  // Evaluate posed bones at currentFrame
  const posedBones = evaluateBonesAtFrame(restBones, boneKeyframes, currentFrame);

  // Evaluate active switch indices at currentFrame:
  // 1) SwitchKeyframes take explicit priority;
  // 2) If a bone with BoneSwitch is posed/keyframed, bone rotation also drives its linked switch group!
  const activeSwitchIndices = (() => {
    const indices = SwitchGroupHelper.evaluateSwitchIndicesAtFrame(
      switchGroups,
      switchKeyframes,
      currentFrame
    );

    // Apply BoneSwitch from posed bones when bone differs from rest or has keyframes
    for (const [boneId, sgId] of Object.entries(boneSwitches)) {
      const posed = posedBones.find((b) => b.id === boneId);
      const rest = restBones.find((b) => b.id === boneId);
      const group = switchGroups.find((sg) => sg.id === sgId);
      if (!posed || !group || group.layers.length === 0) continue;

      const hasExplicitSwitchKfAtFrame = switchKeyframes.some(
        (kf) => kf.switchGroupId === sgId && kf.frame === currentFrame
      );
      const hasBoneKf = boneKeyframes.some((kf) => kf.boneId === boneId);

      if (!hasExplicitSwitchKfAtFrame && (hasBoneKf || (rest && Math.abs(posed.angle - rest.angle) > 0.02))) {
        indices[sgId] = SwitchGroupHelper.computeLayerIndexFromBone(
          posed,
          rest,
          group.layers.length
        );
      }
    }

    return indices;
  })();

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Persist to localStorage (strip oversized audioDataUrl only if quota exceeded)
  useEffect(() => {
    try {
      const payload = JSON.stringify({ format: 'moho-draw-v1', version: 2, character });
      window.localStorage.setItem(ANIMATE_AUTOSAVE_KEY, payload);
      window.localStorage.setItem(STUDIO_SHARED_KEY, payload);
    } catch {
      try {
        const compactChar: Character = {
          ...character,
          audioTrack: character.audioTrack
            ? { ...character.audioTrack, audioDataUrl: undefined }
            : null,
        };
        const compact = JSON.stringify({
          format: 'moho-draw-v1',
          version: 2,
          character: compactChar,
        });
        window.localStorage.setItem(ANIMATE_AUTOSAVE_KEY, compact);
        window.localStorage.setItem(STUDIO_SHARED_KEY, compact);
      } catch {
        // Ignore storage error
      }
    }
  }, [character]);

  // Sync HTMLAudioElement whenever audioTrack changes
  useEffect(() => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current = null;
    }

    if (audioTrack?.audioDataUrl) {
      const audio = new Audio(audioTrack.audioDataUrl);
      audio.preload = 'auto';
      audio.volume = audioTrack.volume ?? 1;
      audio.muted = Boolean(audioTrack.muted);
      audioElementRef.current = audio;
    }

    return () => {
      if (audioElementRef.current) {
        audioElementRef.current.pause();
      }
    };
  }, [audioTrack?.audioDataUrl]);

  // Keep live volume/mute synced without recreating audio element
  useEffect(() => {
    if (!audioElementRef.current || !audioTrack) return;
    audioElementRef.current.volume = audioTrack.volume ?? 1;
    audioElementRef.current.muted = Boolean(audioTrack.muted);
  }, [audioTrack?.volume, audioTrack?.muted]);

  const syncAudioToFrame = useCallback(
    (frame: number) => {
      const audio = audioElementRef.current;
      const track = characterRef.current.audioTrack;
      const currentFps = characterRef.current.fps ?? 24;
      if (!audio || !track) return;

      const relSeconds = (frame - track.startFrame) / currentFps;
      if (relSeconds < 0) {
        audio.currentTime = 0;
      } else if (Number.isFinite(audio.duration) && relSeconds > audio.duration) {
        audio.currentTime = audio.duration;
      } else {
        audio.currentTime = relSeconds;
      }
    },
    []
  );

  // Playback loop synced with audio time: frame = startFrame + Math.floor(audioTime * fps)
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (audioElementRef.current) {
        audioElementRef.current.pause();
      }
      return;
    }

    const audio = audioElementRef.current;
    const track = characterRef.current.audioTrack;
    const currentFps = characterRef.current.fps ?? 24;
    const maxFrame = (characterRef.current.totalFrames ?? 120) - 1;

    playStartWallRef.current = performance.now();
    playStartFrameRef.current = currentFrameRef.current;

    if (audio && track && currentFrameRef.current >= track.startFrame) {
      syncAudioToFrame(currentFrameRef.current);
      audio.play().catch(() => {
        // Fallback smoothly to wall-clock RAF if autoplay blocked
      });
    }

    const tick = (now: number) => {
      const liveTrack = characterRef.current.audioTrack;
      const liveFps = characterRef.current.fps ?? 24;
      const liveMaxFrame = (characterRef.current.totalFrames ?? 120) - 1;
      const liveAudio = audioElementRef.current;

      let nextFrame: number;

      if (
        liveAudio &&
        liveTrack &&
        !liveAudio.paused &&
        !liveAudio.ended &&
        currentFrameRef.current >= liveTrack.startFrame
      ) {
        // Direct audio-clock sync: at 24fps, frame = startFrame + floor(audioTime * 24)
        nextFrame = liveTrack.startFrame + Math.floor(liveAudio.currentTime * liveFps);
      } else {
        const elapsedSec = (now - playStartWallRef.current) / 1000;
        nextFrame = playStartFrameRef.current + Math.floor(elapsedSec * liveFps);

        // Trigger audio exactly when playhead crosses startFrame
        if (
          liveAudio &&
          liveTrack &&
          liveAudio.paused &&
          nextFrame >= liveTrack.startFrame &&
          nextFrame < liveTrack.startFrame + liveTrack.durationFrames
        ) {
          syncAudioToFrame(nextFrame);
          liveAudio.play().catch(() => {});
        }
      }

      if (nextFrame > liveMaxFrame) {
        if (loopPlayback) {
          nextFrame = 0;
          playStartWallRef.current = now;
          playStartFrameRef.current = 0;
          if (liveAudio && liveTrack) {
            liveAudio.pause();
            syncAudioToFrame(0);
            if (liveTrack.startFrame === 0) {
              liveAudio.play().catch(() => {});
            }
          }
        } else {
          setCurrentFrame(liveMaxFrame);
          setIsPlaying(false);
          return;
        }
      }

      setCurrentFrame(nextFrame);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (audioElementRef.current) {
        audioElementRef.current.pause();
      }
    };
  }, [isPlaying, loopPlayback, syncAudioToFrame]);

  const seekToFrame = useCallback(
    (frame: number) => {
      const clamped = Math.max(
        0,
        Math.min((characterRef.current.totalFrames ?? 120) - 1, Math.round(frame))
      );
      setCurrentFrame(clamped);
      playStartFrameRef.current = clamped;
      playStartWallRef.current = performance.now();
      syncAudioToFrame(clamped);
    },
    [syncAudioToFrame]
  );

  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && currentFrameRef.current >= (characterRef.current.totalFrames ?? 120) - 1) {
        setCurrentFrame(0);
        syncAudioToFrame(0);
      }
      return !prev;
    });
  }, [syncAudioToFrame]);

  const stopPlayback = useCallback(() => {
    setIsPlaying(false);
    seekToFrame(0);
  }, [seekToFrame]);

  const pushUndoSnapshot = useCallback((snapshot?: Character, label = 'Animation Edit') => {
    const snap = cloneCharacter(snapshot ?? characterRef.current);
    pastRef.current = [...pastRef.current.slice(-(MAX_HISTORY - 1)), { character: snap, label }];
    futureRef.current = [];
    setHistoryTick((t) => t + 1);
  }, []);

  const undo = useCallback(() => {
    const past = pastRef.current;
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    pastRef.current = past.slice(0, -1);
    futureRef.current = [
      { character: cloneCharacter(characterRef.current), label: previous.label },
      ...futureRef.current,
    ].slice(0, MAX_HISTORY);
    setCharacter(previous.character);
    setHistoryTick((t) => t + 1);
    showToast(`Undone - ${previous.label}`);
  }, [showToast]);

  const redo = useCallback(() => {
    const future = futureRef.current;
    if (future.length === 0) return;
    const next = future[0];
    futureRef.current = future.slice(1);
    pastRef.current = [
      ...pastRef.current,
      { character: cloneCharacter(characterRef.current), label: next.label },
    ].slice(-MAX_HISTORY);
    setCharacter(next.character);
    setHistoryTick((t) => t + 1);
    showToast(`Redone - ${next.label}`);
  }, [showToast]);

  const setFps = useCallback(
    (nextFps: number) => {
      const clamped = Math.max(6, Math.min(60, Math.round(nextFps)));
      pushUndoSnapshot();
      setCharacter((prev) => ({ ...prev, fps: clamped, updatedAt: new Date().toISOString() }));
    },
    [pushUndoSnapshot]
  );

  const setTotalFrames = useCallback(
    (frames: number) => {
      const clamped = Math.max(12, Math.min(1200, Math.round(frames)));
      pushUndoSnapshot();
      setCharacter((prev) => ({
        ...prev,
        totalFrames: clamped,
        updatedAt: new Date().toISOString(),
      }));
      if (currentFrameRef.current >= clamped) {
        setCurrentFrame(clamped - 1);
      }
    },
    [pushUndoSnapshot]
  );

  const setZoom = useCallback((nextZoom: number) => {
    const clamped = Math.max(0.15, Math.min(8, nextZoom));
    zoomRef.current = clamped;
    setZoomState(clamped);
  }, []);

  const zoomByFactor = useCallback((factor: number, screenPivot?: StagePoint) => {
    const prevZoom = zoomRef.current;
    const nextZoom = Math.max(0.15, Math.min(8, prevZoom * factor));
    if (nextZoom === prevZoom) return;

    zoomRef.current = nextZoom;
    if (screenPivot) {
      const ratio = nextZoom / prevZoom;
      setPanOffset((prev) => ({
        x: screenPivot.x - (screenPivot.x - prev.x) * ratio,
        y: screenPivot.y - (screenPivot.y - prev.y) * ratio,
      }));
    }
    setZoomState(nextZoom);
  }, []);

  const resetView = useCallback((viewportWidth = 900, viewportHeight = 520) => {
    const char = characterRef.current;
    const pad = 64;
    const fitZoom = Math.max(
      0.2,
      Math.min(
        1.5,
        Math.min((viewportWidth - pad) / char.width, (viewportHeight - pad) / char.height)
      )
    );
    zoomRef.current = fitZoom;
    setZoomState(fitZoom);
    setPanOffset({ x: 0, y: 0 });
  }, []);

  const hitTestPosedBone = useCallback(
    (stagePt: StagePoint): AnimateBoneHit | null => {
      const livePosed = evaluateBonesAtFrame(
        characterRef.current.bones ?? [],
        characterRef.current.boneKeyframes ?? [],
        currentFrameRef.current
      );
      const tipThreshold = 16 / Math.max(0.25, zoomRef.current);
      const bodyThreshold = 16 / Math.max(0.25, zoomRef.current);

      for (let i = livePosed.length - 1; i >= 0; i--) {
        const bone = livePosed[i];
        if (distanceBetween(stagePt, getBoneTip(bone)) <= tipThreshold) {
          return { boneId: bone.id, part: 'TIP' };
        }
      }
      for (let i = livePosed.length - 1; i >= 0; i--) {
        const bone = livePosed[i];
        if (distancePointToBone(stagePt, bone) <= bodyThreshold) {
          return { boneId: bone.id, part: 'BODY' };
        }
      }
      return null;
    },
    []
  );

  const upsertBonePoseAndBoneSwitch = (
    prev: Character,
    boneId: string,
    updater: (currentBonePose: Bone) => { x: number; y: number; angle: number }
  ): Character => {
    const frame = currentFrameRef.current;
    const existingRest = (prev.bones ?? []).find((b) => b.id === boneId);
    if (!existingRest) return prev;

    const currentPosedList = evaluateBonesAtFrame(
      prev.bones ?? [],
      prev.boneKeyframes ?? [],
      frame
    );
    const currentPosed = currentPosedList.find((b) => b.id === boneId) ?? existingRest;
    const nextPose = updater(currentPosed);

    const nextKeyframes = [
      ...(prev.boneKeyframes ?? []).filter(
        (kf) => !(kf.boneId === boneId && kf.frame === frame)
      ),
      {
        frame,
        boneId,
        x: nextPose.x,
        y: nextPose.y,
        angle: nextPose.angle,
      },
    ];

    // If this bone is linked to a Switch Group via BoneSwitch, also update Switch Group / keyframe!
    let nextSwitchGroups = prev.switchGroups ?? [];
    let nextSwitchKeyframes = prev.switchKeyframes ?? [];
    const linkedSgId = (prev.boneSwitches ?? {})[boneId];
    if (linkedSgId) {
      const sg = nextSwitchGroups.find((g) => g.id === linkedSgId);
      if (sg && sg.layers.length > 0) {
        const targetIdx = SwitchGroupHelper.computeLayerIndexFromBone(
          { ...currentPosed, ...nextPose },
          existingRest,
          sg.layers.length
        );
        nextSwitchGroups = nextSwitchGroups.map((g) =>
          g.id === linkedSgId ? { ...g, currentIndex: targetIdx } : g
        );
        nextSwitchKeyframes = [
          ...nextSwitchKeyframes.filter(
            (kf) => !(kf.switchGroupId === linkedSgId && kf.frame === frame)
          ),
          { frame, switchGroupId: linkedSgId, layerIndex: targetIdx },
        ];
      }
    }

    return {
      ...prev,
      updatedAt: new Date().toISOString(),
      boneKeyframes: nextKeyframes,
      switchGroups: nextSwitchGroups,
      switchKeyframes: nextSwitchKeyframes,
    };
  };

  const poseMoveBoneBy = useCallback((boneId: string, dx: number, dy: number) => {
    setCharacter((prev) =>
      upsertBonePoseAndBoneSwitch(prev, boneId, (b) => ({
        x: b.x + dx,
        y: b.y + dy,
        angle: b.angle,
      }))
    );
  }, []);

  const poseRotateBoneTipTo = useCallback((boneId: string, tipStagePt: StagePoint) => {
    setCharacter((prev) =>
      upsertBonePoseAndBoneSwitch(prev, boneId, (b) => {
        const dx = tipStagePt.x - b.x;
        const dy = tipStagePt.y - b.y;
        const angle = Math.hypot(dx, dy) >= 2 ? Math.atan2(dy, dx) : b.angle;
        return { x: b.x, y: b.y, angle };
      })
    );
  }, []);

  const addKeyframeAtCurrentFrame = useCallback(() => {
    const frame = currentFrameRef.current;
    const char = characterRef.current;
    const liveBones = evaluateBonesAtFrame(char.bones ?? [], char.boneKeyframes ?? [], frame);
    if (liveBones.length === 0 && (char.switchGroups?.length ?? 0) === 0) {
      showToast('No bones or switch groups to keyframe.');
      return;
    }

    pushUndoSnapshot(undefined, 'Keyframe Added');
    const targetBone = selectedBoneId
      ? liveBones.find((b) => b.id === selectedBoneId)
      : liveBones[0];

    setCharacter((prev) => {
      const nextBoneKfs = [...(prev.boneKeyframes ?? [])];
      if (targetBone) {
        const filtered = nextBoneKfs.filter(
          (kf) => !(kf.frame === frame && kf.boneId === targetBone.id)
        );
        filtered.push({
          frame,
          boneId: targetBone.id,
          x: targetBone.x,
          y: targetBone.y,
          angle: targetBone.angle,
          scale: targetBone.scale ?? 1,
          easing: 'linear',
        });
        nextBoneKfs.length = 0;
        nextBoneKfs.push(...filtered);
      }

      const nextSwitchKfs = [...(prev.switchKeyframes ?? [])];
      for (const sg of prev.switchGroups ?? []) {
        if (!nextSwitchKfs.some((kf) => kf.switchGroupId === sg.id && kf.frame === frame)) {
          const idx = activeSwitchIndices[sg.id] ?? sg.currentIndex;
          nextSwitchKfs.push({ frame, switchGroupId: sg.id, layerIndex: idx });
        }
      }

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        boneKeyframes: nextBoneKfs.sort((a, b) => a.frame - b.frame),
        switchKeyframes: nextSwitchKfs.sort((a, b) => a.frame - b.frame),
      };
    });
    setSelectedKeyframeFrame(frame);
    showToast(`Added keyframe at Frame ${frame}`);
  }, [activeSwitchIndices, pushUndoSnapshot, selectedBoneId, showToast]);

  const removeKeyframeAtFrame = useCallback(
    (frame: number) => {
      const hasBone = (characterRef.current.boneKeyframes ?? []).some((k) => k.frame === frame);
      const hasSwitch = (characterRef.current.switchKeyframes ?? []).some((k) => k.frame === frame);
      if (!hasBone && !hasSwitch) {
        showToast(`No keyframe at Frame ${frame}`);
        return;
      }
      pushUndoSnapshot(undefined, 'Keyframe Removed');
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        boneKeyframes: (prev.boneKeyframes ?? []).filter((k) => k.frame !== frame),
        switchKeyframes: (prev.switchKeyframes ?? []).filter((k) => k.frame !== frame),
      }));
      if (selectedKeyframeFrame === frame) setSelectedKeyframeFrame(null);
      showToast(`Removed keyframe at Frame ${frame}`);
    },
    [pushUndoSnapshot, selectedKeyframeFrame, showToast]
  );

  const moveBoneKeyframe = useCallback(
    (fromFrame: number, toFrame: number) => {
      const maxF = (characterRef.current.totalFrames ?? 120) - 1;
      const clampedTo = Math.max(0, Math.min(maxF, Math.round(toFrame)));
      if (clampedTo === fromFrame) return;
      pushUndoSnapshot(undefined, 'Keyframe Moved');
      setCharacter((prev) => {
        const moving = (prev.boneKeyframes ?? []).filter((k) => k.frame === fromFrame);
        if (moving.length === 0) return prev;
        const kept = (prev.boneKeyframes ?? []).filter(
          (k) => k.frame !== fromFrame && k.frame !== clampedTo
        );
        const moved = moving.map((k) => ({ ...k, frame: clampedTo }));
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          boneKeyframes: [...kept, ...moved].sort((a, b) => a.frame - b.frame),
        };
      });
      setSelectedKeyframeFrame(clampedTo);
      setCurrentFrame(clampedTo);
    },
    [pushUndoSnapshot]
  );

  const moveSwitchKeyframe = useCallback(
    (switchGroupId: string, fromFrame: number, toFrame: number) => {
      const maxF = (characterRef.current.totalFrames ?? 120) - 1;
      const clampedTo = Math.max(0, Math.min(maxF, Math.round(toFrame)));
      if (clampedTo === fromFrame) return;
      pushUndoSnapshot(undefined, 'Switch Keyframe Moved');
      setCharacter((prev) => {
        const moving = (prev.switchKeyframes ?? []).find(
          (k) => k.switchGroupId === switchGroupId && k.frame === fromFrame
        );
        if (!moving) return prev;
        const kept = (prev.switchKeyframes ?? []).filter(
          (k) =>
            !(
              k.switchGroupId === switchGroupId &&
              (k.frame === fromFrame || k.frame === clampedTo)
            )
        );
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          switchKeyframes: [...kept, { ...moving, frame: clampedTo }].sort(
            (a, b) => a.frame - b.frame
          ),
        };
      });
      setCurrentFrame(clampedTo);
    },
    [pushUndoSnapshot]
  );

  const setKeyframeEasing = useCallback(
    (frame: number, easing: KeyframeEasing) => {
      pushUndoSnapshot(undefined, 'Easing Changed');
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        boneKeyframes: (prev.boneKeyframes ?? []).map((k) =>
          k.frame === frame ? { ...k, easing } : k
        ),
      }));
    },
    [pushUndoSnapshot]
  );

  const setSwitchKeyframe = useCallback(
    (frame: number, switchGroupId: string, layerIndex: number) => {
      pushUndoSnapshot(undefined, 'Mouth Switch Changed');
      setCharacter((prev) => {
        const nextKfs = [
          ...(prev.switchKeyframes ?? []).filter(
            (kf) => !(kf.frame === frame && kf.switchGroupId === switchGroupId)
          ),
          { frame, switchGroupId, layerIndex },
        ].sort((a, b) => a.frame - b.frame);

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          switchKeyframes: nextKfs,
          switchGroups: (prev.switchGroups ?? []).map((sg) =>
            sg.id === switchGroupId ? { ...sg, currentIndex: layerIndex } : sg
          ),
        };
      });
    },
    [pushUndoSnapshot]
  );

  const removeSwitchKeyframe = useCallback(
    (frame: number, switchGroupId: string) => {
      pushUndoSnapshot(undefined, 'Switch Keyframe Removed');
      setCharacter((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        switchKeyframes: (prev.switchKeyframes ?? []).filter(
          (kf) => !(kf.frame === frame && kf.switchGroupId === switchGroupId)
        ),
      }));
    },
    [pushUndoSnapshot]
  );

  const importAudioFile = useCallback(
    async (file: File) => {
      try {
        const arrayBuf = await file.arrayBuffer();
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const ctx = new AudioCtx();
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        await ctx.close();

        const currentFps = characterRef.current.fps ?? 24;
        const durationFrames = Math.max(1, Math.ceil(decoded.duration * currentFps));
        const binCount = Math.min(480, Math.max(60, durationFrames * 2));
        const channel = decoded.getChannelData(0);
        const samplesPerBin = Math.max(1, Math.floor(channel.length / binCount));
        const rawPeaks: number[] = [];
        let globalMax = 0.001;

        for (let b = 0; b < binCount; b++) {
          const start = b * samplesPerBin;
          const end = Math.min(channel.length, start + samplesPerBin);
          let peak = 0;
          for (let s = start; s < end; s++) {
            const abs = Math.abs(channel[s]);
            if (abs > peak) peak = abs;
          }
          if (peak > globalMax) globalMax = peak;
          rawPeaks.push(peak);
        }

        const waveformData = rawPeaks.map((p) => Number((p / globalMax).toFixed(3)));

        const audioDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Failed to read audio data URL'));
          reader.readAsDataURL(file);
        });

        pushUndoSnapshot();
        const track: AudioTrack = {
          filePath: file.name,
          startFrame: 0,
          durationFrames,
          waveformData,
          volume: 1,
          muted: false,
          audioDataUrl,
        };

        setCharacter((prev) => ({
          ...prev,
          updatedAt: new Date().toISOString(),
          audioTrack: track,
          totalFrames: Math.max(prev.totalFrames ?? 120, durationFrames + 12),
        }));
        showToast(
          `Imported audio "${file.name}" (${decoded.duration.toFixed(1)}s · ${durationFrames} frames)`
        );
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Could not decode audio file (use MP3 or WAV).'
        );
      }
    },
    [pushUndoSnapshot, showToast]
  );

  const removeAudioTrack = useCallback(() => {
    pushUndoSnapshot();
    setIsPlaying(false);
    setCharacter((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      audioTrack: null,
    }));
  }, [pushUndoSnapshot]);

  const setAudioVolume = useCallback((volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    setCharacter((prev) =>
      prev.audioTrack
        ? { ...prev, audioTrack: { ...prev.audioTrack, volume: clamped } }
        : prev
    );
  }, []);

  const toggleAudioMute = useCallback(() => {
    setCharacter((prev) =>
      prev.audioTrack
        ? { ...prev, audioTrack: { ...prev.audioTrack, muted: !prev.audioTrack.muted } }
        : prev
    );
  }, []);

  const setAudioStartFrame = useCallback(
    (startFrame: number) => {
      const clamped = Math.max(0, Math.round(startFrame));
      pushUndoSnapshot();
      setCharacter((prev) =>
        prev.audioTrack
          ? {
              ...prev,
              audioTrack: { ...prev.audioTrack, startFrame: clamped },
              totalFrames: Math.max(
                prev.totalFrames ?? 120,
                clamped + prev.audioTrack.durationFrames
              ),
            }
          : prev
      );
    },
    [pushUndoSnapshot]
  );

  // AUTO LIP SYNC: analyzes audio waveform and creates Mouth SwitchKeyframes
  const runAutoLipSync = useCallback(() => {
    const track = characterRef.current.audioTrack;
    const groups = characterRef.current.switchGroups ?? [];
    if (!track || track.waveformData.length === 0) {
      showToast('Import an audio file first to run Auto Lip Sync.');
      return;
    }
    if (groups.length === 0) {
      showToast('Create a Mouth Switch Group in Rig first.');
      return;
    }

    const mouthGroup =
      groups.find((g) => g.name.toLowerCase().includes('mouth')) ?? groups[0];
    const generated = generateAutoLipSyncKeyframes(
      track,
      mouthGroup,
      characterRef.current.fps ?? 24
    );

    pushUndoSnapshot();
    setCharacter((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      switchKeyframes: [
        ...(prev.switchKeyframes ?? []).filter(
          (kf) => kf.switchGroupId !== mouthGroup.id
        ),
        ...generated,
      ].sort((a, b) => a.frame - b.frame),
    }));
    showToast(
      `Auto Lip Sync created ${generated.length} keyframes on "${mouthGroup.name}"`
    );
  }, [pushUndoSnapshot, showToast]);

  const openMohoFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const loaded = parseMohoFile(text);
        pushUndoSnapshot();
        setIsPlaying(false);
        setCurrentFrame(0);
        setCharacter(loaded);
        setOpenedFileName(file.name);
        setSelectedBoneId(loaded.bones?.[0]?.id ?? null);
        showToast(
          `Opened ${file.name} (${loaded.switchGroups?.length ?? 0} switch groups)`
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to open .moho file.');
      }
    },
    [pushUndoSnapshot, showToast]
  );

  const saveMohoFile = useCallback(() => {
    const filename = openedFileName || `${characterRef.current.name}.moho`;
    downloadMohoFile(characterRef.current, filename);
    showToast(`Saved ${filename}`);
  }, [openedFileName, showToast]);

  return {
    character,
    bones: restBones,
    posedBones,
    pointBindings,
    switchGroups,
    switchKeyframes,
    boneKeyframes,
    boneSwitches,
    audioTrack,
    activeSwitchIndices,

    activeTool,
    selectedBoneId,
    selectedKeyframeFrame,
    currentFrame,
    fps,
    totalFrames,
    isPlaying,
    loopPlayback,
    onionSkin,
    relativeOnions,
    selectedLayerOnly,
    zoom,
    panOffset,
    openedFileName,
    canUndo: pastRef.current.length > 0,
    canRedo: futureRef.current.length > 0,
    toastMessage,

    setActiveTool,
    selectBone: setSelectedBoneId,
    setSelectedKeyframeFrame,
    setFps,
    setTotalFrames,
    setLoopPlayback,
    setOnionSkin,
    setRelativeOnions,
    setSelectedLayerOnly,
    setZoom,
    setPanOffset,
    zoomByFactor,
    resetView,

    seekToFrame,
    togglePlay,
    stopPlayback,

    undo,
    redo,
    pushUndoSnapshot,

    hitTestPosedBone,
    poseMoveBoneBy,
    poseRotateBoneTipTo,

    addKeyframeAtCurrentFrame,
    removeKeyframeAtFrame,
    moveBoneKeyframe,
    moveSwitchKeyframe,
    setKeyframeEasing,

    setSwitchKeyframe,
    removeSwitchKeyframe,

    importAudioFile,
    removeAudioTrack,
    setAudioVolume,
    toggleAudioMute,
    setAudioStartFrame,
    runAutoLipSync,

    openMohoFile,
    saveMohoFile,
    dismissToast: () => setToastMessage(null),
  };
}
