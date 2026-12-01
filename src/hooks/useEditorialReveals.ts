import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export type EditorialRevealMode = 'up' | 'across' | 'rule' | 'ruleY' | 'fade';

const CLIP_OPEN = 'inset(-15% -15% -15% -15%)';
const CLIP_UP_CLOSED = 'inset(115% -15% -15% -15%)';
const CLIP_ACROSS_CLOSED = 'inset(-15% 115% -15% -15%)';

function addRevealTween(
  tl: gsap.core.Timeline,
  el: HTMLElement,
  position: number | string
): void {
  const mode = (el.dataset.reveal as EditorialRevealMode | undefined) ?? 'up';
  const extraDelay = Number.parseFloat(el.dataset.revealDelay ?? '0') || 0;
  const pos =
    extraDelay > 0 && typeof position === 'number'
      ? position + extraDelay
      : position;

  switch (mode) {
    case 'up':
      tl.fromTo(
        el,
        { clipPath: CLIP_UP_CLOSED, y: 24 },
        {
          clipPath: CLIP_OPEN,
          y: 0,
          duration: 0.92,
          ease: 'expo.out',
          clearProps: 'clipPath,transform',
        },
        pos
      );
      break;

    case 'across':
      tl.fromTo(
        el,
        { clipPath: CLIP_ACROSS_CLOSED },
        {
          clipPath: CLIP_OPEN,
          duration: 0.86,
          ease: 'expo.out',
          clearProps: 'clipPath',
        },
        pos
      );
      break;

    case 'rule':
      tl.fromTo(
        el,
        { scaleX: 0, transformOrigin: '0% 50%' },
        {
          scaleX: 1,
          duration: 0.88,
          ease: 'expo.inOut',
          clearProps: 'transform,transformOrigin',
        },
        pos
      );
      break;

    case 'ruleY':
      tl.fromTo(
        el,
        { scaleY: 0, transformOrigin: '50% 0%' },
        {
          scaleY: 1,
          duration: 1.0,
          ease: 'expo.inOut',
          clearProps: 'transform,transformOrigin',
        },
        pos
      );
      break;

    case 'fade':
    default:
      tl.fromTo(
        el,
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: 0.72,
          ease: 'power3.out',
          clearProps: 'opacity,transform',
        },
        pos
      );
      break;
  }
}

/**
 * Global declarative GSAP clip-path & transform reveal engine.
 * Ported from tovmach.com's inline_25.js + inline_26.js choreography:
 *   - data-reveal="up"     -> GPU clip-path rise + expo.out
 *   - data-reveal="across" -> GPU horizontal clip-path wipe + expo.out
 *   - data-reveal="rule"   -> horizontal scaleX rule draw + expo.inOut
 *   - data-reveal="ruleY"  -> vertical scaleY ruler draw + expo.inOut
 *   - data-reveal="fade"   -> crisp opacity + subtle rise + power3.out
 *   - data-reveal-group    -> coordinates nested [data-reveal] items in one staggered timeline
 */
export function useEditorialReveals(refreshTrigger?: unknown): void {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const ctx = gsap.context(() => {
      const groupedEls = new Set<HTMLElement>();

      // 1. Coordinated staggered groups (start: 'top 82%', once: true)
      const groups = Array.from(
        document.querySelectorAll<HTMLElement>('[data-reveal-group]')
      );

      groups.forEach((group) => {
        const items = Array.from(
          group.querySelectorAll<HTMLElement>('[data-reveal]')
        ).filter((el) => !groupedEls.has(el));

        if (!items.length) return;
        items.forEach((el) => groupedEls.add(el));

        const staggerStep = Math.min(0.08, 0.48 / Math.max(items.length, 1));
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: group,
            start: 'top 82%',
            once: true,
          },
        });

        items.forEach((item, idx) => {
          addRevealTween(tl, item, idx * staggerStep);
        });
      });

      // 2. Standalone declarative [data-reveal] elements
      const standalone = Array.from(
        document.querySelectorAll<HTMLElement>('[data-reveal]')
      ).filter((el) => !groupedEls.has(el));

      standalone.forEach((el) => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: el,
            start: 'top 82%',
            once: true,
          },
        });
        addRevealTween(tl, el, 0);
      });
    });

    const refresh = () => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    };
    const rafId = window.requestAnimationFrame(refresh);
    document.fonts?.ready.then(refresh);

    const onReducedChange = () => {
      if (mq.matches) ctx.revert();
    };
    mq.addEventListener('change', onReducedChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      mq.removeEventListener('change', onReducedChange);
      ctx.revert();
    };
  }, []);

  // Re-measure trigger geometry once loader clears or layout settles
  useEffect(() => {
    if (!refreshTrigger) return;
    const id = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(id);
  }, [refreshTrigger]);
}
