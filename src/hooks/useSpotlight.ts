import { useCallback } from 'react';

/**
 * Writes cursor position onto an element as --mx/--my percentages, which the
 * `.spotlight` rule in index.css reads. Attach to a container and it applies
 * to whichever `.spotlight` card is under the pointer.
 */
export function useSpotlight() {
  return useCallback((e: React.MouseEvent<HTMLElement>) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('.spotlight');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    card.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  }, []);
}
