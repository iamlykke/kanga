import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

const DURATION = 550;

/**
 * The number on screen rolls from its previous value to `target` (ease-out, about half a
 * second): on the first show from zero, and whenever the total changes, e.g. after a new
 * expense or another month. Jumps straight there when the system asks to reduce motion.
 */
export function useCountUp(target: number): number {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const start = from.current;
    const run = (reduce: boolean) => {
      if (cancelled) return;
      if (reduce || start === target) {
        from.current = target;
        setShown(target);
        return;
      }
      const began = Date.now();
      const step = () => {
        const p = Math.min(1, (Date.now() - began) / DURATION);
        const eased = 1 - (1 - p) ** 3;
        const value = Math.round(start + (target - start) * eased);
        from.current = value;
        setShown(value);
        if (p < 1) frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    };
    void AccessibilityInfo.isReduceMotionEnabled().then(run, () => run(false));
    return () => {
      cancelled = true;
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [target]);

  return shown;
}
