import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EXPERIENCES } from '../../data/portfolio-data';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useSectionProgress } from '../../hooks/useSectionProgress';
import './ExperienceTimeline.css';

gsap.registerPlugin(ScrollTrigger);

/**
 * Experience as lookback time.
 *
 * In astronomy, distance is time — the further away something is, the further
 * into the past you are seeing. The roles map onto that directly: the current
 * 2026 work sits close, large and sharp; earlier roles recede, dimmer and
 * softer, on slower parallax.
 *
 * The section pins and scrolling moves you forward through that space. Each
 * role advances toward you, reaches full focus at the centre, then passes
 * behind. Depth is real translateZ on a perspective container, so the
 * parallax falls out of the projection rather than being faked with offsets.
 *
 * Mobile and reduced-motion collapse to a plain vertical stack — the depth
 * idea survives as size and opacity, without the pin.
 */

export const ExperienceTimeline: React.FC = () => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px)');
    const update = () => setIsCompact(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const flat = isCompact || prefersReducedMotion;

  // Travel far enough to bring every role through focus sequentially.
  const { ref, progressRef } = useSectionProgress<HTMLElement>({
    distance: EXPERIENCES.length,
    enabled: !flat,
  });

  const cardsRef = useRef<(HTMLElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  // ── Sequential card reveal ──────────────────────────────────
  useEffect(() => {
    if (flat) return;

    let raf = 0;
    let lastActive = -1;

    const render = () => {
      const N = EXPERIENCES.length;
      // Map scroll progress (0..1) to segment index across cards
      const segment = progressRef.current * N;
      const idx = Math.min(N - 1, Math.floor(segment));
      const t = segment - idx; // 0..1 position within this card's slot

      // Transition window at the end of each card's slot (final 30%)
      const TRANSITION = 0.3;
      const MAX_BLUR = 12; // px

      cardsRef.current.forEach((card, i) => {
        if (!card) return;

        let opacity = 0;
        let blur = 0;
        let scale = 1;
        let translateY = 0;

        if (i === idx) {
          // Active card
          if (t < 1 - TRANSITION || idx === N - 1) {
            // Dwell phase (or final card): fully sharp & focused
            opacity = 1;
            blur = 0;
            scale = 1;
            translateY = 0;
          } else {
            // Out-transition phase: fading/blurring out as next card approaches
            const p = (t - (1 - TRANSITION)) / TRANSITION; // 0..1
            opacity = 1 - p;
            blur = p * MAX_BLUR;
            scale = 1 - p * 0.05;
            translateY = -p * 20;
          }
        } else if (i === idx + 1 && t >= 1 - TRANSITION) {
          // Next card fading/blurring in during transition phase
          const p = (t - (1 - TRANSITION)) / TRANSITION; // 0..1
          opacity = p;
          blur = (1 - p) * MAX_BLUR;
          scale = 0.95 + p * 0.05;
          translateY = 20 * (1 - p);
        } else {
          // Inactive cards: strictly hidden
          opacity = 0;
        }

        if (opacity <= 0.001) {
          card.style.opacity = '0';
          card.style.visibility = 'hidden';
          card.style.pointerEvents = 'none';
          return;
        }

        card.style.visibility = 'visible';
        card.style.pointerEvents = 'auto';
        card.style.opacity = opacity.toFixed(3);
        card.style.filter = blur > 0.1 ? `blur(${blur.toFixed(1)}px)` : 'none';
        card.style.transform = `translate(-50%, -50%) translateY(${translateY.toFixed(1)}px) scale(${scale.toFixed(3)})`;
        card.style.zIndex = String(i === idx ? 10 : 20);
      });

      if (idx !== lastActive) {
        lastActive = idx;
        setActiveIndex(idx);
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [flat, progressRef]);

  // ── Compact fallback: plain reveal, no pin ────────────────
  useEffect(() => {
    if (!flat || prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      cardsRef.current.forEach((card) => {
        if (!card) return;
        gsap.fromTo(
          card,
          { y: 40, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            ease: 'power2.out',
            scrollTrigger: { trigger: card, start: 'top 85%' },
          },
        );
      });
    });
    return () => ctx.revert();
  }, [flat, prefersReducedMotion]);

  const active = EXPERIENCES[activeIndex];

  return (
    <section
      ref={ref}
      className={`experience-section${flat ? ' is-flat' : ''}`}
      id="experience"
      data-section="experience"
    >
      <header className="experience-header">
        <p className="chart-label experience-eyebrow">Experience · lookback time</p>
        <h2 className="experience-title">
          Five roles, <em>receding</em>.
        </h2>
      </header>

      {/* Depth readout — reads as a coordinate display, and announces which
          role is in focus for screen readers. */}
      {!flat && (
        <p className="experience-readout chart-label" aria-live="polite">
          <span className="readout-year">{active.period}</span>
          <span className="readout-sep">·</span>
          <span className="readout-company">{active.company}</span>
          <span className="readout-sep">·</span>
          <span className="readout-loc">{active.location}</span>
        </p>
      )}

      <div className="depth-stage">
        <div className="depth-space">
          {EXPERIENCES.map((exp, i) => (
            <article
              key={exp.id}
              ref={(el) => { cardsRef.current[i] = el; }}
              className="depth-card"
            >
              <div className="depth-card-meta">
                <span className="chart-label">{exp.period}</span>
                <span className="chart-label depth-card-loc">{exp.location}</span>
              </div>

              <h3 className="depth-card-company">{exp.company}</h3>
              <p className="depth-card-role">{exp.role}</p>

              <div className="peek-card-divider" />

              <ul className="depth-card-bullets">
                {exp.bullets.map((b, bi) => (
                  <li key={bi}>{b}</li>
                ))}
              </ul>

              <div className="depth-card-tags">
                {exp.techTags.map((t) => (
                  <span key={t} className="depth-tag">{t}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Progress rail — how far through the sequence you have travelled */}
      {!flat && (
        <div className="depth-rail" aria-hidden="true">
          {EXPERIENCES.map((exp, i) => (
            <span
              key={exp.id}
              className={`depth-tick${i === activeIndex ? ' is-active' : ''}`}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default ExperienceTimeline;
