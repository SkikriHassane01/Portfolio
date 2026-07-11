import { useCallback, useRef } from 'react';

/**
 * Magnetic hover effect for CTA buttons.
 * The button subtly moves toward the cursor as it approaches.
 *
 * Usage:
 *   const { btnRef, handleMouseMove, handleMouseLeave } = useMagneticButton(0.35);
 *   <button ref={btnRef} onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
 */
export function useMagneticButton<T extends HTMLElement = HTMLButtonElement>(
  strength = 0.35,
) {
  const btnRef = useRef<T>(null);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<T>) => {
      const el = btnRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = (e.clientX - centerX) * strength;
      const dy = (e.clientY - centerY) * strength;
      el.style.transform = `translate(${dx}px, ${dy}px)`;
    },
    [strength],
  );

  const handleMouseLeave = useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    el.style.transform = 'translate(0, 0)';
  }, []);

  return { btnRef, handleMouseMove, handleMouseLeave };
}
