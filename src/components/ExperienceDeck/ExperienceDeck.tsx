import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { EXPERIENCES, type Experience } from '../../data/portfolio-data';
import learImg from '../../assets/experiences/lear-corporation.webp';
import dsfImg from '../../assets/experiences/3d-smart-factory.webp';
import technoImg from '../../assets/experiences/technocolabs.webp';
import capgeminiImg from '../../assets/experiences/capgemini.webp';
import wwsImg from '../../assets/experiences/world-wise-solutions.webp';
import './ExperienceDeck.css';

const EXP_IMAGES: Record<string, string> = {
  lear: learImg,
  '3dsf': dsfImg,
  technocolabs: technoImg,
  capgemini: capgeminiImg,
  wws: wwsImg,
};

const TICKER_ITEMS = [
  { primary: 'LEAR CORPORATION', meta: 'Enterprise RAG & ReAct' },
  { primary: '3D SMART FACTORY', meta: 'Multi-Agent Pipelines' },
  { primary: 'TECHNOCOLABS', meta: 'DeepLab & Stable Diffusion' },
  { primary: 'CAPGEMINI', meta: 'Automotive Data Engineering' },
  { primary: 'WORLD WISE SOLUTIONS', meta: 'Clinical ML Systems' },
  { primary: 'ENSA FEZ', meta: 'CS & AI Engineering · 2021–2026' },
  { primary: 'PYTORCH · LANGCHAIN · FASTAPI', meta: 'Production AI Stack' },
] as const;

interface RollTextProps {
  text: string;
  direction: 1 | -1;
  className?: string;
  as?: 'span' | 'div' | 'h3' | 'p';
}

/**
 * Mechanical vertical slot-roll mask transition ported from tovmach.com (inline_13.js).
 * Outgoing text slides up out of the clip mask while incoming text snaps in from below
 * using cubic-bezier(0.2, 0.7, 0.1, 1).
 */
const RollText: React.FC<RollTextProps> = ({
  text,
  direction,
  className = '',
  as = 'span',
}) => {
  const [state, setState] = useState<{
    curr: string;
    prev: string | null;
    dir: 1 | -1;
    seq: number;
  }>({ curr: text, prev: null, dir: direction, seq: 0 });

  useEffect(() => {
    setState((s) => {
      if (s.curr === text) return s;
      return { curr: text, prev: s.curr, dir: direction, seq: s.seq + 1 };
    });
  }, [text, direction]);

  const Tag = as;
  const style = { '--roll-dir': state.dir } as React.CSSProperties;

  return (
    <Tag className={`roll-field ${className}`.trim()} style={style}>
      {/* Hidden layout spacer reserves exact line height without jumps */}
      <span className="roll-source" aria-hidden="true">
        {state.curr}
      </span>
      <span className="sr-only-live">{state.curr}</span>

      <span className="roll-layers" aria-hidden="true">
        {state.prev !== null && (
          <span key={`out-${state.seq}`} className="roll-row roll-row--out">
            {state.prev}
          </span>
        )}
        <span
          key={`in-${state.seq}`}
          className={`roll-row ${state.seq > 0 ? 'roll-row--in' : ''}`}
        >
          {state.curr}
        </span>
      </span>
    </Tag>
  );
};

export const ExperienceDeck: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const tickerWrapRef = useRef<HTMLDivElement>(null);
  const tickerTrackRef = useRef<HTMLDivElement>(null);
  const tickerGroupRef = useRef<HTMLDivElement>(null);
  const incomingPosterRef = useRef<HTMLImageElement>(null);

  const [cue, setCue] = useState<{ idx: number; prevIdx: number | null; dir: 1 | -1; seq: number }>({
    idx: 0,
    prevIdx: null,
    dir: 1,
    seq: 0,
  });
  const [autoPlay, setAutoPlay] = useState(false);
  const [inView, setInView] = useState(false);
  const [inspected, setInspected] = useState<Experience | null>(null);

  const selectRole = useCallback((nextIdx: number, manual = false, explicitDir?: 1 | -1) => {
    if (manual) setAutoPlay(false);
    setCue((prev) => {
      const wrapped = (nextIdx + EXPERIENCES.length) % EXPERIENCES.length;
      if (wrapped === prev.idx) return prev;
      const dir: 1 | -1 = explicitDir ?? (wrapped > prev.idx ? 1 : -1);
      return { idx: wrapped, prevIdx: prev.idx, dir, seq: prev.seq + 1 };
    });
  }, []);

  // Pause auto-cue when section leaves viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.18 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!autoPlay || !inView || inspected) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const id = window.setInterval(() => {
      if (document.hidden) return;
      selectRole(cue.idx + 1, false, 1);
    }, 3800);
    return () => window.clearInterval(id);
  }, [autoPlay, inView, inspected, cue.idx, selectRole]);

  // GSAP poster wipe-reveal (inline_13.js expo.out clipPath)
  useLayoutEffect(() => {
    if (cue.seq === 0) return;
    const img = incomingPosterRef.current;
    if (!img) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const fromClip = cue.dir > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)';
    const tween = gsap.fromTo(
      img,
      { clipPath: fromClip, scale: 1.08 },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        scale: 1,
        duration: 0.72,
        ease: 'expo.out',
        clearProps: 'clipPath,transform',
      }
    );
    return () => {
      tween.kill();
    };
  }, [cue.seq, cue.dir]);

  // Smooth WAAPI bottom hairline ticker paused offscreen & on hover (inline_13.js)
  useEffect(() => {
    const wrap = tickerWrapRef.current;
    const track = tickerTrackRef.current;
    const group = tickerGroupRef.current;
    if (!wrap || !track || !group) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let anim: Animation | null = null;
    let visible = false;
    let hovered = false;

    const syncPlay = () => {
      if (!anim) return;
      if (!mq.matches && visible && !hovered && !document.hidden) {
        anim.play();
      } else {
        anim.pause();
      }
    };

    const buildAnim = () => {
      anim?.cancel();
      anim = null;
      const w = group.getBoundingClientRect().width;
      if (!w || mq.matches) return;
      anim = track.animate(
        [
          { transform: 'translate3d(0, 0, 0)' },
          { transform: `translate3d(${-w}px, 0, 0)` },
        ],
        {
          duration: (w / 62) * 1000,
          iterations: Number.POSITIVE_INFINITY,
          easing: 'linear',
        }
      );
      syncPlay();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        syncPlay();
      },
      { threshold: 0.05 }
    );
    io.observe(wrap);

    const ro = new ResizeObserver(buildAnim);
    ro.observe(group);

    const onEnter = () => {
      hovered = true;
      syncPlay();
    };
    const onLeave = () => {
      hovered = false;
      syncPlay();
    };
    const onVis = () => syncPlay();
    const onMq = () => buildAnim();

    wrap.addEventListener('pointerenter', onEnter);
    wrap.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVis);
    mq.addEventListener('change', onMq);
    document.fonts?.ready.then(buildAnim);
    buildAnim();

    return () => {
      anim?.cancel();
      io.disconnect();
      ro.disconnect();
      wrap.removeEventListener('pointerenter', onEnter);
      wrap.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVis);
      mq.removeEventListener('change', onMq);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const activeIdx = cue.idx;
  const current = EXPERIENCES[activeIdx];
  const prevExp = cue.prevIdx !== null ? EXPERIENCES[cue.prevIdx] : null;
  const totalStr = String(EXPERIENCES.length).padStart(2, '0');
  const activeStr = String(activeIdx + 1).padStart(2, '0');

  const prev = () => selectRole(activeIdx - 1, true, -1);
  const next = () => selectRole(activeIdx + 1, true, 1);

  return (
    <section
      id="testimonials"
      ref={sectionRef}
      className="exp-deck"
      aria-labelledby="exp-deck-title"
      data-section-name="Experience"
    >
      <div className="ed-container">
        {/* Section Header Band */}
        <header className="exp-deck__head">
          <div className="exp-deck__eyebrow ed-mono" data-reveal="fade">
            <span className="ed-asterisk" /> (02) PRODUCTION EXPERIENCE · CUE ROLL
          </div>
          <h2 id="exp-deck-title" className="exp-deck__title ed-display" data-reveal="up">
            FIELD-TESTED ACROSS <span className="is-accent">FIVE AI &amp; ML ROLES</span>
          </h2>
        </header>

        {/* Exact 1:1 tovmach.com #testimonials 2-column Cue-Roll Stage */}
        <div className="exp-deck__grid">
          {/* Left Sticky Editorial Poster Card */}
          <aside className="exp-deck__card">
            <div className="exp-poster" data-reveal="up">
              <div className="exp-poster__top">
                <div className="exp-poster__kicker ed-mono">ENGINEERING LOG</div>
                <div className="exp-poster__counter ed-dot">
                  <RollText
                    text={activeStr}
                    direction={cue.dir}
                    className="is-accent exp-poster__counter-roll"
                  />
                  /{totalStr}
                </div>
              </div>

              <RollText
                as="div"
                text={current.company}
                direction={cue.dir}
                className="exp-poster__company ed-display"
              />
              <RollText
                as="div"
                text={`${current.period} · ${current.location}`}
                direction={cue.dir}
                className="exp-poster__period ed-mono"
              />

              <div className="exp-poster__visual">
                <div className="exp-poster__gold-block" aria-hidden="true" />
                {prevExp && prevExp.id !== current.id && (
                  <img
                    src={EXP_IMAGES[prevExp.id]}
                    alt=""
                    aria-hidden="true"
                    className="exp-poster__img exp-poster__img--prev"
                  />
                )}
                <img
                  key={`poster-${current.id}-${cue.seq}`}
                  ref={incomingPosterRef}
                  src={EXP_IMAGES[current.id]}
                  alt={`${current.company} engineering environment`}
                  className="exp-poster__img exp-poster__img--curr"
                  loading="lazy"
                  decoding="async"
                />
                <span className="exp-poster__rec ed-mono">
                  <span className="exp-poster__rec-dot" /> CUED
                </span>
              </div>
            </div>

            <div className="exp-deck__now">
              <span className="exp-deck__now-label ed-mono">NOW CUED</span>
              <RollText
                as="h3"
                text={current.company}
                direction={cue.dir}
                className="exp-deck__now-title ed-display"
              />
              <RollText
                as="p"
                text={current.role}
                direction={cue.dir}
                className="exp-deck__now-role ed-mono"
              />
              <RollText
                as="p"
                text={`${current.location} · ${current.period}`}
                direction={cue.dir}
                className="exp-deck__now-italic ed-serif-italic"
              />

              {/* Inline Highlights */}
              <ul className="exp-deck__bullets" key={`bullets-${current.id}`}>
                {current.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>

              <div className="exp-deck__tags">
                {current.techTags.map((tag) => (
                  <span key={tag} className="exp-deck__tag ed-mono">{tag}</span>
                ))}
              </div>
            </div>

            {/* Deck Controls + Equalizer (matching tovmach.com) */}
            <div className="exp-deck__controls">
              <div className="exp-deck__btns">
                <button
                  type="button"
                  className="exp-deck__circle"
                  onClick={prev}
                  aria-label="Previous role"
                >
                  ⏮
                </button>
                <button
                  type="button"
                  className={`exp-deck__circle is-primary ${autoPlay ? 'is-playing' : ''}`}
                  onClick={() => setAutoPlay((p) => !p)}
                  aria-label={autoPlay ? 'Pause auto-cue' : 'Auto-cue roles'}
                  title={autoPlay ? 'Pause auto-cycle' : 'Auto-cycle roles'}
                >
                  {autoPlay ? '❚❚' : '▶'}
                </button>
                <button
                  type="button"
                  className="exp-deck__circle"
                  onClick={next}
                  aria-label="Next role"
                >
                  ⏭
                </button>
              </div>

              <div className={`exp-deck__eq ${autoPlay ? 'is-live' : ''}`} aria-hidden="true">
                <span /><span /><span /><span /><span /><span />
              </div>
            </div>
          </aside>

          {/* Right Interactive Cue-Roll List */}
          <div className="exp-deck__list" role="list" data-reveal-group>
            {EXPERIENCES.map((exp, idx) => {
              const isActive = idx === activeIdx;
              const numStr = String(idx + 1).padStart(2, '0');
              return (
                <div
                  key={exp.id}
                  role="listitem"
                  data-reveal="fade"
                  className={`exp-row ${isActive ? 'is-active' : ''}`}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') selectRole(idx, true);
                  }}
                  onClick={() => selectRole(idx, true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectRole(idx, true);
                    } else if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      selectRole(idx + 1, true, 1);
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      selectRole(idx - 1, true, -1);
                    }
                  }}
                  tabIndex={0}
                >
                  <span className="exp-row__num ed-dot">{numStr}</span>

                  <div className="exp-row__main">
                    <div className="exp-row__company ed-display">{exp.company}</div>
                    <div className="exp-row__sub ed-mono">{exp.role}</div>
                  </div>

                  <span className="exp-row__period ed-mono">{exp.period}</span>

                  <div className="exp-row__stars" aria-label="Production impact">
                    ★★★★★
                  </div>

                  <button
                    type="button"
                    className="exp-row__play"
                    onClick={(e) => {
                      e.stopPropagation();
                      selectRole(idx, true);
                      setInspected(exp);
                    }}
                    aria-label={`Inspect ${exp.company} deliverables`}
                    title="Inspect architecture details"
                  >
                    ↗
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Hairline Horizontal Marquee Strip (tovmach.com tn2-band above #reviews torn edge) */}
      <div
        ref={tickerWrapRef}
        className="exp-deck__ticker"
        aria-label="Companies, education, and core AI domains"
      >
        <div className="exp-deck__ticker-rule" data-reveal="rule" aria-hidden="true" />
        <div ref={tickerTrackRef} className="exp-deck__ticker-track">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              ref={dup === 0 ? tickerGroupRef : undefined}
              className="exp-deck__ticker-group"
              aria-hidden={dup === 1}
            >
              {TICKER_ITEMS.map((item) => (
                <span key={`${dup}-${item.primary}`} className="exp-deck__ticker-item">
                  <strong className="exp-deck__ticker-name ed-display">{item.primary}</strong>
                  <span className="exp-deck__ticker-sep" aria-hidden="true">/</span>
                  <span className="exp-deck__ticker-meta ed-mono">{item.meta}</span>
                  <span className="exp-deck__ticker-star ed-asterisk" aria-hidden="true" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Architectural Detail Modal */}
      {inspected && (
        <div
          className="exp-modal-backdrop"
          onClick={() => setInspected(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="exp-modal-title"
        >
          <div className="exp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="exp-modal__head">
              <span className="ed-mono">
                <span className="ed-asterisk" /> {inspected.period} · {inspected.location}
              </span>
              <button
                type="button"
                className="exp-modal__close ed-mono"
                onClick={() => setInspected(null)}
              >
                CLOSE [ESC]
              </button>
            </div>
            <h3 id="exp-modal-title" className="exp-modal__title ed-display">
              {inspected.company}
            </h3>
            <p className="exp-modal__role ed-serif-italic">{inspected.role}</p>
            <ul className="exp-modal__bullets">
              {inspected.bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
            <div className="exp-deck__tags">
              {inspected.techTags.map((t) => (
                <span key={t} className="exp-deck__tag ed-mono">{t}</span>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
