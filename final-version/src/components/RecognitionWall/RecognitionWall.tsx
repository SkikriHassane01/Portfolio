import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CERTIFICATIONS, EXPERIENCES, MASTERED_TOOLS } from '../../data/portfolio-data';
import { ALL_PROJECTS } from '../../data/projects-archive';
import './RecognitionWall.css';

gsap.registerPlugin(ScrollTrigger);

const TORN_BOTTOM =
  'M0,22 L0,8 L32,16 L66,5 L104,15 L140,7 L180,17 L218,6 L258,15 L298,4 L340,16 L382,7 L424,15 L466,5 L510,16 L552,6 L596,15 L640,4 L684,16 L728,7 L772,15 L816,6 L860,16 L904,5 L948,15 L992,7 L1036,16 L1080,5 L1124,15 L1164,7 L1200,14 L1200,22 Z';

const GIANT_WORD = 'CERTIFIED';
const GIANT_CHARS = [...GIANT_WORD];
const CENTER_CHAR_IDX = (GIANT_CHARS.length - 1) / 2;

interface CounterSpec {
  target: number;
  pad: number;
  suffix: string;
}

const COUNTER_SPECS: CounterSpec[] = [
  { target: CERTIFICATIONS.length, pad: 2, suffix: '' },
  { target: EXPERIENCES.length, pad: 2, suffix: '' },
  { target: MASTERED_TOOLS.length, pad: 0, suffix: '+' },
  { target: ALL_PROJECTS.length, pad: 0, suffix: '+' },
  { target: CERTIFICATIONS.length, pad: 2, suffix: '' },
];

function formatCounter(val: number, spec: CounterSpec): string {
  const rounded = Math.round(val);
  const base = spec.pad > 0 ? String(rounded).padStart(spec.pad, '0') : String(rounded);
  return `${base}${spec.suffix}`;
}

export const RecognitionWall: React.FC = () => {
  const [showCerts, setShowCerts] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const starRef = useRef<HTMLSpanElement>(null);
  const portraitRef = useRef<HTMLImageElement>(null);
  const metricsRef = useRef<HTMLDivElement>(null);
  const counterRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const chars = charRefs.current.filter((c): c is HTMLSpanElement => c !== null);

      // 1. Center-out entrance on CERTIFIED characters (inline_22.js)
      if (chars.length && stageRef.current) {
        gsap.from(chars, {
          yPercent: 68,
          opacity: 0,
          duration: 1.05,
          ease: 'expo.out',
          stagger: { each: 0.045, from: 'center' },
          clearProps: 'opacity',
          scrollTrigger: {
            trigger: stageRef.current,
            start: 'top 80%',
            once: true,
          },
        });

        // 2. GPU Scroll Kerning: horizontal spread breathes smoothly with scroll
        chars.forEach((ch, idx) => {
          const offset = idx - CENTER_CHAR_IDX;
          if (Math.abs(offset) < 0.01) return;
          gsap.fromTo(
            ch,
            { xPercent: offset * -5 },
            {
              xPercent: offset * 17,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        });
      }

      // 3. Burnished Gold asterisk scroll rotation (0 -> 180 deg)
      if (starRef.current) {
        gsap.fromTo(
          starRef.current,
          { rotation: 0 },
          {
            rotation: 180,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      // 4. Subtle vertical parallax on centered cutout portrait (inline_22.js)
      if (portraitRef.current) {
        gsap.fromTo(
          portraitRef.current,
          { yPercent: 6 },
          {
            yPercent: -6,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      // 5. Slot-rolling Doto metric count-up on viewport entry (inline_22.js)
      if (metricsRef.current) {
        const countTl = gsap.timeline({
          scrollTrigger: {
            trigger: metricsRef.current,
            start: 'top 86%',
            once: true,
          },
        });

        COUNTER_SPECS.forEach((spec, idx) => {
          const el = counterRefs.current[idx];
          if (!el) return;
          const proxy = { v: 0 };
          el.textContent = formatCounter(0, spec);
          countTl.to(
            proxy,
            {
              v: spec.target,
              duration: 1.45,
              ease: 'power3.out',
              onUpdate: () => {
                el.textContent = formatCounter(proxy.v, spec);
              },
            },
            idx * 0.08
          );
        });
      }
    }, section);

    return () => ctx.revert();
  }, []);

  const portraitSrc = `${import.meta.env.BASE_URL}portrait-cutout.png`;

  return (
    <section
      id="recognition"
      ref={sectionRef}
      className="rec-wall"
      aria-labelledby="rec-wall-title"
      data-section-name="Recognition"
    >
      {/* Full-Bleed Paper Poster Stage */}
      <div className="rec-poster">
        <div ref={stageRef} className="rec-poster__inner ed-container">
          <h2
            id="rec-wall-title"
            className="rec-poster__giant ed-display"
            aria-label="Certified and verified credentials"
          >
            {GIANT_CHARS.map((ch, idx) => (
              <span
                key={`${ch}-${idx}`}
                ref={(el) => {
                  charRefs.current[idx] = el;
                }}
                className="rec-poster__ch"
                aria-hidden="true"
              >
                {ch}
              </span>
            ))}
          </h2>
          <span ref={starRef} className="rec-poster__star ed-asterisk" aria-hidden="true" />

          {/* Left Ruler & Credential Callouts */}
          <div className="rec-poster__side rec-poster__side--left">
            <div className="rec-poster__ruler" data-reveal="ruleY" aria-hidden="true" />
            <div className="rec-poster__notes" data-reveal-group>
              <div className="rec-note" data-reveal="fade">
                <span className="ed-mono is-accent">IBM · COURSERA</span>
                <span className="ed-mono">DATA SCIENCE PROFESSIONAL CERTIFICATE</span>
              </div>
              <div className="rec-note" data-reveal="fade">
                <span className="ed-mono is-accent">STANFORD · DEEPLEARNING.AI</span>
                <span className="ed-mono">MACHINE LEARNING SPECIALIZATION</span>
              </div>
            </div>
          </div>

          {/* Center Portrait over Burnished Gold Graphic Square */}
          <div className="rec-poster__center">
            <div className="rec-poster__gold-sq" aria-hidden="true" />
            <img
              ref={portraitRef}
              src={portraitSrc}
              alt="Skikri Hassane portrait"
              className="rec-poster__img"
              loading="lazy"
              decoding="async"
            />
          </div>

          {/* Right Ruler & Credential Callouts */}
          <div className="rec-poster__side rec-poster__side--right">
            <div className="rec-poster__notes" data-reveal-group>
              <div className="rec-note" data-reveal="fade">
                <span className="ed-mono is-accent">GITHUB</span>
                <span className="ed-mono">FOUNDATIONS CERTIFICATION</span>
              </div>
              <div className="rec-note" data-reveal="fade">
                <span className="ed-mono is-accent">ENSA FEZ</span>
                <span className="ed-mono">CS &amp; AI ENGINEERING (2021–2026)</span>
              </div>
            </div>
            <div className="rec-poster__ruler" data-reveal="ruleY" aria-hidden="true" />
          </div>
        </div>

        {/* Torn Edge Transition into Obsidian Metric Strip */}
        <div className="torn-edge rec-poster__torn" aria-hidden="true">
          <svg viewBox="0 0 1200 22" preserveAspectRatio="none">
            <path d={TORN_BOTTOM} fill="#0B0B0E" />
          </svg>
        </div>
      </div>

      {/* 5-Column Dark Architectural Metric Strip (Exact tovmach.com recognition bottom) */}
      <div ref={metricsRef} className="rec-metrics" data-reveal-group>
        <div className="rec-metric" data-reveal="fade">
          <span className="ed-mono rec-metric__label">CREDENTIALS · VERIFIED</span>
          <span
            ref={(el) => {
              counterRefs.current[0] = el;
            }}
            className="ed-dot rec-metric__num"
          >
            {formatCounter(COUNTER_SPECS[0].target, COUNTER_SPECS[0])}
          </span>
          <span className="ed-display rec-metric__sub">CERTIFICATIONS</span>
        </div>

        <div className="rec-metric" data-reveal="fade">
          <span className="ed-mono rec-metric__label">INDUSTRY · PRODUCTION</span>
          <span
            ref={(el) => {
              counterRefs.current[1] = el;
            }}
            className="ed-dot rec-metric__num"
          >
            {formatCounter(COUNTER_SPECS[1].target, COUNTER_SPECS[1])}
          </span>
          <span className="ed-display rec-metric__sub">AI &amp; ML ROLES</span>
        </div>

        <div className="rec-metric" data-reveal="fade">
          <span className="ed-mono rec-metric__label">TECHNICAL · STACK</span>
          <span
            ref={(el) => {
              counterRefs.current[2] = el;
            }}
            className="ed-dot rec-metric__num"
          >
            {formatCounter(COUNTER_SPECS[2].target, COUNTER_SPECS[2])}
          </span>
          <span className="ed-display rec-metric__sub">MASTERED TOOLS</span>
        </div>

        <div className="rec-metric" data-reveal="fade">
          <span className="ed-mono rec-metric__label">ARCHIVE · SHIPPED</span>
          <span
            ref={(el) => {
              counterRefs.current[3] = el;
            }}
            className="ed-dot rec-metric__num"
          >
            {formatCounter(COUNTER_SPECS[3].target, COUNTER_SPECS[3])}
          </span>
          <span className="ed-display rec-metric__sub">AI SYSTEMS</span>
        </div>

        <button
          type="button"
          className="rec-metric rec-metric--gold"
          data-reveal="fade"
          onClick={() => setShowCerts((s) => !s)}
          aria-expanded={showCerts}
        >
          <span className="ed-mono rec-metric__label">CLICK TO INSPECT</span>
          <span
            ref={(el) => {
              counterRefs.current[4] = el;
            }}
            className="ed-dot rec-metric__total"
          >
            {formatCounter(COUNTER_SPECS[4].target, COUNTER_SPECS[4])}
          </span>
          <span className="ed-display rec-metric__sub">
            {showCerts ? 'HIDE CREDENTIALS ↑' : 'VIEW CERTIFICATES ↗'}
          </span>
        </button>
      </div>

      {/* Expandable Verified Certificates Ledger */}
      {showCerts && (
        <div className="rec-certs ed-container">
          <div className="rec-certs__grid">
            {CERTIFICATIONS.map((c, idx) => (
              <div key={c.id} className="rec-cert">
                <div className="rec-cert__top ed-mono">
                  <span className="ed-dot is-accent">{String(idx + 1).padStart(2, '0')}</span>
                  <span>{c.date ?? '2024'}</span>
                </div>
                <h3 className="rec-cert__title ed-display">{c.title}</h3>
                <p className="rec-cert__issuer ed-mono">{c.issuer}</p>
                {c.verificationLink && (
                  <a
                    href={c.verificationLink}
                    target="_blank"
                    rel="noreferrer"
                    className="rec-cert__verify ed-mono"
                  >
                    VERIFY CREDENTIAL ↗
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
