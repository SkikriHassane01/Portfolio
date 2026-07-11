import { useCallback, useRef } from 'react';

/**
 * Mouse-tracking 3D tilt effect for glassmorphism cards.
 * Attach handleMouseMove and handleMouseLeave to the card element,
 * and apply the returned style transform via a ref.
 *
 * Usage:
 *   const { cardRef, handleMouseMove, handleMouseLeave } = useMouseTilt(15);
 *   <div ref={cardRef} onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
 */
export function useMouseTilt<T extends HTMLElement = HTMLDivElement>(maxDeg = 12) {
  const cardRef = useRef<T>(null);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<T>) => {
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateY = ((x - centerX) / centerX) * maxDeg;
      const rotateX = ((centerY - y) / centerY) * maxDeg;
      el.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
    },
    [maxDeg],
  );

  const handleMouseLeave = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = 'perspective(800px) rotateX(0deg) rotateY(0deg) scale(1)';
  }, []);

  return { cardRef, handleMouseMove, handleMouseLeave };
}
