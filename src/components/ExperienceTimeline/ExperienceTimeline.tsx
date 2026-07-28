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

/** Spacing between roles along the Z axis, in px of the perspective space. */
const DEPTH_STEP = 620;
/** How close to the camera a role sits at the moment it is in focus. */
const NEAR_PLANE = 340;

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

  // Travel far enough to bring every role from distance to past-camera.
  const { ref, progressRef } = useSectionProgress<HTMLElement>({
    distance: EXPERIENCES.length * 0.85,
    enabled: !flat,
  });

  const cardsRef = useRef<(HTMLElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  // ── Depth track ────────────────────────────────────────────
  useEffect(() => {
    if (flat) return;

    let raf = 0;
    let lastActive = -1;

    const render = () => {
      // Camera position, measured in role-units along Z.
      const camera = progressRef.current * (EXPERIENCES.length - 1 + 0.6);

      let nearest = 0;
      let nearestDist = Infinity;

      cardsRef.current.forEach((card, i) => {
        if (!card) return;

        // Distance from camera in role units; positive means still ahead.
        const units = i - camera;
        const z = -units * DEPTH_STEP + NEAR_PLANE;

        // Past the camera, or too distant to read — skip the paint.
        if (units < -0.9 || units > 3.6) {
          card.style.opacity = '0';
          card.style.visibility = 'hidden';
          return;
        }
        card.style.visibility = 'visible';

        // Fade up from the distance, and out as it passes.
        const far = gsap.utils.clamp(0, 1, 1 - Math.max(0, units - 2.2) / 1.4);
        const near = gsap.utils.clamp(0, 1, 1 + units / 0.85);
        const opacity = far * near;

        // Focus falls off with distance in both directions — a lens, not fog.
        const blur = Math.min(9, Math.abs(units) * 2.6);

        card.style.transform = `translate(-50%, -50%) translateZ(${z.toFixed(1)}px)`;
        card.style.opacity = opacity.toFixed(3);
        card.style.filter = `blur(${blur.toFixed(2)}px)`;
        // Nearer roles paint over further ones.
        card.style.zIndex = String(100 - Math.round(Math.abs(units) * 10));

        const d = Math.abs(units);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = i;
        }
      });

      if (nearest !== lastActive) {
        lastActive = nearest;
        setActiveIndex(nearest);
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
