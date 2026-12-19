import { useEffect, useRef } from 'react';

/**
 * Adds mobile-friendly multi-finger quick-tap gestures:
 * - 2-finger tap -> Undo
 * - 3-finger tap -> Redo
 */
export function useMultiTouchUndoRedo(
  containerRef: React.RefObject<HTMLElement | null>,
  onUndo: () => void,
  onRedo: () => void
) {
  const touchStartRef = useRef<{ count: number; time: number; moved: boolean } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2 || e.touches.length === 3) {
        touchStartRef.current = {
          count: e.touches.length,
          time: Date.now(),
          moved: false,
        };
      }
    };

    const handleTouchMove = () => {
      if (touchStartRef.current) {
        touchStartRef.current.moved = true;
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const info = touchStartRef.current;
      if (!info) return;
      if (e.touches.length === 0) {
        const elapsed = Date.now() - info.time;
        if (!info.moved && elapsed < 260) {
          if (info.count === 2) {
            onUndo();
          } else if (info.count === 3) {
            onRedo();
          }
        }
        touchStartRef.current = null;
      }
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: true });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
    };
  }, [containerRef, onRedo, onUndo]);
}
