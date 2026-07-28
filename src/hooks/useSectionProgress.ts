import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface Options {
  /** Scroll distance the section is pinned for, in viewport heights. */
  distance?: number;
  /** When false, the section is not pinned and progress stays at 0. */
  enabled?: boolean;
}

/**
 * Pins a section and reports scroll progress through it as 0–1.
 *
 * Three sections use this (Hero excepted, which predates it), so the pin
 * setup lives here rather than being hand-rolled three times with three
 * slightly different refresh and cleanup behaviours.
 *
 * Progress is exposed two ways: `progressRef` for animation frames that must
 * not trigger React renders, and `progress` state for anything that genuinely
 * needs to re-render (a readout, an active index).
 */
export function useSectionProgress<T extends HTMLElement>(
  { distance = 3, enabled = true }: Options = {},
) {
  const ref = useRef<T>(null);
  const progressRef = useRef(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: () => `+=${window.innerHeight * distance}`,
        pin: true,
        pinSpacing: true,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate(self) {
          progressRef.current = self.progress;
          setProgress(self.progress);
        },
      });
    }, el);

    return () => ctx.revert();
  }, [distance, enabled]);

  return { ref, progress, progressRef };
}
