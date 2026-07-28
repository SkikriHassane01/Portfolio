import { useEffect, useRef } from 'react';

/**
 * Tracks scroll speed and direction, decayed toward rest.
 *
 * Returned as a ref rather than state: consumers read it inside animation
 * frames, and re-rendering on every scroll tick would be the wrong trade.
 *
 * Sign follows scroll direction, so a marquee driven by this reverses when
 * the reader scrolls back up.
 */
export function useScrollVelocity() {
  const velocity = useRef(0);

  useEffect(() => {
    let lastY = window.scrollY;
    let lastT = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const y = window.scrollY;
      const dt = Math.max(1, now - lastT);
      // px per ms, normalised to something a multiplier can use directly
      const instant = ((y - lastY) / dt) * 16;

      // Rise fast, fall slow — responsive to a flick, calm when idle.
      const k = Math.abs(instant) > Math.abs(velocity.current) ? 0.25 : 0.06;
      velocity.current += (instant - velocity.current) * k;

      lastY = y;
      lastT = now;
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return velocity;
}
