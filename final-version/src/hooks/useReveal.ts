import { useEffect, useRef } from 'react';

/**
 * Adds `is-revealed` when the element first scrolls into view.
 *
 * IntersectionObserver rather than a ScrollTrigger: this is a one-shot class
 * toggle with no scrubbing, so it does not need to be on GSAP's ticker, and
 * it disconnects itself once fired.
 */
export function useReveal<T extends HTMLElement>(threshold = 0.25) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let raf = 0;

    // Polled against getBoundingClientRect rather than IntersectionObserver.
    // Sections here are pinned and transformed by GSAP, and an observer
    // reports intersection against the untransformed layout box — so it
    // fires at the wrong moment, or not at all. A rect read each frame is
    // cheap for one element and always correct.
    const check = () => {
      const r = el.getBoundingClientRect();
      const visible = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
      if (r.height > 0 && visible / Math.min(r.height, window.innerHeight) >= threshold) {
        el.classList.add('is-revealed');
        return; // one-shot: stop polling
      }
      raf = requestAnimationFrame(check);
    };

    raf = requestAnimationFrame(check);
    return () => cancelAnimationFrame(raf);
  }, [threshold]);

  return ref;
}
