import React, { useEffect, useRef } from 'react';
import { PERSONAL, STATS, EDUCATION, LANGUAGES } from '../../data/portfolio-data';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useSpotlight } from '../../hooks/useSpotlight';
import { useMouseTilt } from '../../hooks/useMouseTilt';
import { useReveal } from '../../hooks/useReveal';
import './AboutSection.css';

/**
 * About — grid with 3D tilted portrait.
 */

export const AboutSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const onSpotlight = useSpotlight();
  const { cardRef: portraitRef, handleMouseMove: onPortraitMove, handleMouseLeave: onPortraitLeave } = useMouseTilt(14);

  // Setup reveal for the section header
  const titleRef = useReveal<HTMLHeadingElement>();

  // ── Reveal ─────────────────────────────────────────────────
  useEffect(() => {
    if (prefersReducedMotion) return;
    const section = sectionRef.current;
    if (!section) return;

    // Polled rect rather than ScrollTrigger or IntersectionObserver. The
    // pinned sections on this page shift layout after mount, which left
    // ScrollTrigger measuring against a stale page height (cells stuck at
    // opacity 0); and an observer measures the untransformed box, so under
    // GSAP-transformed scrolling it fires at the wrong time. Reading rects
    // each frame is correct in both cases and stops once everything is shown.
    const cells = [...section.querySelectorAll<HTMLElement>('.bento-cell')];
    let raf = 0;

    const check = () => {
      let remaining = false;
      cells.forEach((el, i) => {
        if (el.classList.contains('is-revealed')) return;
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.92 && r.bottom > 0) {
          el.style.setProperty('--reveal-delay', `${i * 0.08}s`);
          el.classList.add('is-revealed');
        } else {
          remaining = true;
        }
      });
      if (remaining) raf = requestAnimationFrame(check);
    };

    raf = requestAnimationFrame(check);
    return () => cancelAnimationFrame(raf);
  }, [prefersReducedMotion]);

  return (
    <section ref={sectionRef} className="about-section" id="about" data-section="about">
      <div className="section-header">
        <p className="chart-label section-eyebrow">CHART I</p>
        <h2 className="reveal-mask" ref={titleRef}>
          <span className="reveal-text">ABOUT</span>
        </h2>
      </div>

      <div className="about-bento" onMouseMove={onSpotlight}>
        {/* ── Portrait (borderless 3D depth asset) ── */}
        <div
          className="bento-cell cell-portrait"
          ref={portraitRef}
          onMouseMove={onPortraitMove}
          onMouseLeave={onPortraitLeave}
        >
          <div className="portrait-stage" aria-hidden="true">
            <div className="portrait-aura" />
            <svg
              className="portrait-orbit"
              viewBox="0 0 360 360"
              fill="none"
            >
              <circle
                cx="180"
                cy="180"
                r="146"
                className="portrait-orbit-ring portrait-orbit-ring--outer"
              />
              <circle
                cx="180"
                cy="180"
                r="112"
                className="portrait-orbit-ring portrait-orbit-ring--inner"
              />
              <circle cx="326" cy="180" r="3" className="portrait-orbit-node" />
              <circle cx="72" cy="148" r="2.2" className="portrait-orbit-node portrait-orbit-node--dim" />
            </svg>
            <div className="portrait-floor-shadow" />
          </div>

          <figure className="portrait-figure">
            <img
              className="portrait-img"
              src={`${import.meta.env.BASE_URL}portrait-cutout.png`}
              alt={`${PERSONAL.name} — ENSA Fès Class of 2026`}
              loading="eager"
              decoding="async"
            />
          </figure>

          <span className="portrait-caption" aria-hidden="true">
            <span className="portrait-caption-dot" />
            ENSA FÈS · CLASS OF &apos;26
          </span>
        </div>

        {/* ── Bio ── */}
        <div className="bento-cell spotlight cell-bio">
          <p className="chart-label about-eyebrow">{PERSONAL.location}</p>
          <p className="about-tagline">{PERSONAL.tagline}</p>
          <p className="about-bio">{PERSONAL.bio}</p>
          <div className="about-bio-actions">
            <a
              href={`${import.meta.env.BASE_URL}Skikri_Hassane_CV.pdf`}
              download="Skikri_Hassane_CV.pdf"
              className="about-action-btn is-primary chart-label"
            >
              Download CV ↓
            </a>
            <button
              type="button"
              className="about-action-btn chart-label"
              onClick={() => window.dispatchEvent(new CustomEvent('portfolio:open-chat'))}
            >
              Ask AI Copilot ✦
            </button>
          </div>
        </div>

        {/* ── Stats ── */}
        <div className="bento-cell spotlight cell-stats">
          {STATS.map((stat) => (
            <div key={stat.label} className="stat">
              <span className="stat-num">{stat.num}</span>
              <span className="chart-label stat-label">{stat.label}</span>
            </div>
          ))}
        </div>

        {/* ── Education ── */}
        <div className="bento-cell spotlight cell-education">
          <h3 className="cell-heading">Education</h3>
          {EDUCATION.map((edu) => (
            <div key={edu.degree} className="edu">
              <span className="chart-label edu-period">{edu.period}</span>
              <p className="edu-degree">{edu.degree}</p>
              <p className="edu-inst">{edu.institution}</p>
            </div>
          ))}
        </div>

        {/* ── Languages ── */}
        <div className="bento-cell spotlight cell-languages">
          <h3 className="cell-heading">Languages</h3>
          <ul className="lang-list">
            {LANGUAGES.map((l) => (
              <li key={l.name} className="lang">
                <span className="lang-name">{l.name}</span>
                <span className="lang-dots" aria-hidden="true" />
                <span className="chart-label lang-level">{l.level}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
