import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROJECTS, type Project } from '../../data/portfolio-data';
import { ALL_PROJECTS, PROJECT_CATEGORIES, type ProjectCategory } from '../../data/projects-archive';
import { FluidDitherCanvas } from '../RoomHero/FluidDitherCanvas';
import { WorkRailsCanvas, type RailItem } from './WorkRailsCanvas';
import './SelectedWork.css';

gsap.registerPlugin(ScrollTrigger);

/** Punchy monumental display titles matching tovmach.com's 1–2 word giant typography */
const SHORT_DISPLAY_TITLES: Record<string, string> = {
  'pfe-lear': 'LEAR AGENT',
  'pfe-3dsf': 'COURSE AI',
  'virtual-tryon': 'VIRTUAL TRY-ON',
  'spring-detection': 'SPRING DIFF',
  'healthcare-ai': 'HEALTHCARE AI',
  'face-recognition-realtime': 'FACE REALTIME',
  'anpr-yolov8': 'YOLOV8 ANPR',
  'neat-flappy': 'NEAT FLAPPY',
};

const AnimatedTitle: React.FC<{ text: string; dir: 1 | -1 }> = ({ text, dir }) => {
  const wrapRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const chars = el.querySelectorAll<HTMLElement>('.sel-work__char');
    if (reduced || !chars.length) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        chars,
        { yPercent: dir > 0 ? 110 : -110, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.52,
          stagger: 0.016,
          ease: 'power4.out',
          clearProps: 'transform,opacity',
        }
      );
    }, el);

    return () => ctx.revert();
  }, [text, dir]);

  return (
    <h3 ref={wrapRef} className="sel-work__giant-title ed-display" aria-label={text}>
      {text.split(' ').map((word, wi, arr) => (
        <span key={`${word}-${wi}`} className="sel-work__word" aria-hidden="true">
          {Array.from(word).map((ch, ci) => (
            <span key={ci} className="sel-work__char-mask">
              <span className="sel-work__char">{ch}</span>
            </span>
          ))}
          {wi < arr.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </h3>
  );
};

export const SelectedWork: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const scrollProgressRef = useRef<number>(0);

  const [activeIdx, setActiveIdx] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [archOpen, setArchOpen] = useState(false);
  const [videoFailed, setVideoFailed] = useState<Record<string, boolean>>({});
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [category, setCategory] = useState<'All' | ProjectCategory>('All');
  const [search, setSearch] = useState('');

  const activeIdxRef = useRef(0);
  const featured = PROJECTS;
  const count = featured.length;
  const current: Project = featured[activeIdx] ?? featured[0];
  const baseUrl = import.meta.env.BASE_URL;

  const railItems = useMemo<RailItem[]>(
    () =>
      featured.map((p) => ({
        id: p.id,
        posterUrl: `${baseUrl}demos/${p.id}.webp`,
        title: SHORT_DISPLAY_TITLES[p.id] ?? p.title,
      })),
    [featured, baseUrl]
  );

  const filteredArchive = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_PROJECTS.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.company.toLowerCase().includes(q) ||
        p.desc.toLowerCase().includes(q) ||
        p.techTags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [category, search]);

  // Scrub continuous scroll position -> WebGL concave rails + active project index
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1025px) and (prefers-reduced-motion: no-preference)', () => {
      const st = ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          const cont = self.progress * Math.max(0, count - 1);
          scrollProgressRef.current = cont;
          const nextIdx = Math.min(count - 1, Math.max(0, Math.round(cont)));
          if (nextIdx !== activeIdxRef.current) {
            setDir(nextIdx > activeIdxRef.current ? 1 : -1);
            activeIdxRef.current = nextIdx;
            setActiveIdx(nextIdx);
          }
        },
      });
      stRef.current = st;
      return () => {
        stRef.current = null;
        st.kill();
      };
    });

    return () => mm.revert();
  }, [count]);

  // Pause video when section is offscreen for max speed & battery
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const v = videoRef.current;
        if (!v) return;
        if (entry?.isIntersecting) {
          v.play().catch(() => {});
        } else {
          v.pause();
        }
      },
      { threshold: 0.1 }
    );
    io.observe(section);
    return () => io.disconnect();
  }, [activeIdx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setArchiveOpen(false);
        setArchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const selectProject = useCallback(
    (idx: number) => {
      const clamped = ((idx % count) + count) % count;
      setDir(clamped >= activeIdxRef.current ? 1 : -1);
      activeIdxRef.current = clamped;
      scrollProgressRef.current = clamped;
      setActiveIdx(clamped);

      const st = stRef.current;
      const isDesktop = window.matchMedia('(min-width: 1025px)').matches;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (st && isDesktop && !reduced && count > 1) {
        const ratio = clamped / (count - 1);
        const y = st.start + ratio * (st.end - st.start);
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    },
    [count]
  );

  const displayTitle = SHORT_DISPLAY_TITLES[current.id] ?? current.title;
  const videoSrc = `${baseUrl}demos/${current.id}.mp4`;
  const posterSrc = `${baseUrl}demos/${current.id}.webp`;
  const hasFailed = Boolean(videoFailed[current.id]);
  const totalStr = String(count).padStart(2, '0');
  const activeStr = String(activeIdx + 1).padStart(2, '0');

  return (
    <section
      id="work"
      ref={sectionRef}
      className="sel-work"
      aria-labelledby="sel-work-title"
      data-section-name="Selected Work"
    >
      <div ref={trackRef} className="sel-work__track">
        <div className="sel-work__sticky">
          {/* Interactive Burnished-Gold Halftone Fluid Shader Background */}
          <FluidDitherCanvas
            className="sel-work__fluid"
            baseColor="#0B0B0E"
            markColor="#1F1F25"
            trailColor="#C5A880"
            pitch={6}
          />

          {/* Pure WebGL2 Concave Cylindrical Left & Right Side Rails (1:1 tovmach.com inline_17.js) */}
          <WorkRailsCanvas
            items={railItems}
            progressRef={scrollProgressRef}
            activeIdx={activeIdx}
            onSelect={selectProject}
          />

          {/* Center Gallery Stage */}
          <div className="sel-work__center-shell">
            {/* Minimal Top Header & Hairline Segmented Progress Bar */}
            <header className="sel-work__top">
              <div className="sel-work__eyebrow-row">
                <h2 id="sel-work-title" className="sel-work__eyebrow ed-mono">
                  <span className="ed-asterisk" /> (04) SELECTED WORK
                </h2>
                <div className="sel-work__counter ed-dot" aria-live="polite">
                  <span className="is-accent">{activeStr}</span>/{totalStr}
                </div>
              </div>

              <div className="sel-work__segments" role="tablist" aria-label="Select featured project">
                {featured.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIdx}
                    className={`sel-work__seg ${idx === activeIdx ? 'is-active' : ''}`}
                    onClick={() => selectProject(idx)}
                    title={p.title}
                  />
                ))}
              </div>
            </header>

            {/* Pure Full-Bleed Visual Frame with 4 Architectural Corner Reticles ONLY */}
            <div className="sel-work__frame">
              <span className="sel-work__corner is-tl" aria-hidden="true" />
              <span className="sel-work__corner is-tr" aria-hidden="true" />
              <span className="sel-work__corner is-bl" aria-hidden="true" />
              <span className="sel-work__corner is-br" aria-hidden="true" />

              {!hasFailed ? (
                <video
                  key={current.id}
                  ref={videoRef}
                  className="sel-work__media"
                  src={videoSrc}
                  poster={posterSrc}
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  onError={() => setVideoFailed((prev) => ({ ...prev, [current.id]: true }))}
                />
              ) : (
                <img
                  src={posterSrc}
                  alt={current.title}
                  className="sel-work__media"
                  decoding="async"
                />
              )}

              {/* Subtle Hover Action Strip (hidden until hover so resting frame is 100% gallery-pure) */}
              <div className="sel-work__hover-bar">
                <span className="sel-work__hover-meta ed-mono">
                  {current.company} · {current.category}
                </span>
                <div className="sel-work__hover-actions">
                  <button
                    type="button"
                    className="sel-work__hover-btn ed-mono"
                    onClick={() => setArchOpen((o) => !o)}
                  >
                    {archOpen ? 'HIDE SPECS ↓' : 'SPECS & STACK ↑'}
                  </button>
                  {!current.isPrivate && current.link !== '#' && (
                    <a
                      href={current.link}
                      target="_blank"
                      rel="noreferrer"
                      className="sel-work__hover-btn is-gold ed-mono"
                    >
                      GITHUB ↗
                    </a>
                  )}
                </div>
              </div>

              {/* Expandable Glass Architecture Drawer */}
              {archOpen && (
                <div className="sel-work__drawer">
                  <div className="sel-work__drawer-head">
                    <span className="ed-mono is-accent">
                      {current.company} · {current.date.slice(0, 4)} · {current.category}
                    </span>
                    <button
                      type="button"
                      className="sel-work__drawer-close ed-mono"
                      onClick={() => setArchOpen(false)}
                    >
                      CLOSE ✕
                    </button>
                  </div>
                  <h4 className="sel-work__drawer-title ed-display">{current.title}</h4>
                  <p className="sel-work__drawer-desc">{current.desc}</p>
                  {current.highlights && current.highlights.length > 0 && (
                    <ul className="sel-work__drawer-list">
                      {current.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  )}
                  <div className="sel-work__drawer-tags">
                    {current.techTags.map((t) => (
                      <span key={t} className="sel-work__drawer-tag ed-mono">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Monumental Giant Display Title (MONFORTE style) */}
            <AnimatedTitle text={displayTitle} dir={dir} />

            {/* Whisper-Quiet Single-Line Control Telemetry */}
            <div className="sel-work__foot-bar ed-mono">
              <span className="sel-work__foot-meta">
                {current.company} · {current.category}
              </span>

              <div className="sel-work__foot-controls">
                <button
                  type="button"
                  className="sel-work__foot-btn"
                  onClick={() => selectProject(activeIdx - 1)}
                  aria-label="Previous project"
                >
                  ←
                </button>
                <button
                  type="button"
                  className="sel-work__foot-btn"
                  onClick={() => selectProject(activeIdx + 1)}
                  aria-label="Next project"
                >
                  →
                </button>
                <button
                  type="button"
                  className="sel-work__foot-btn"
                  onClick={() => setArchOpen((o) => !o)}
                >
                  {archOpen ? 'CLOSE SPECS' : 'SPECS'}
                </button>
                {!current.isPrivate && current.link !== '#' ? (
                  <a
                    href={current.link}
                    target="_blank"
                    rel="noreferrer"
                    className="sel-work__foot-btn is-gold"
                  >
                    GITHUB ↗
                  </a>
                ) : (
                  <span className="sel-work__foot-nda">NDA</span>
                )}
                <button
                  type="button"
                  className="sel-work__foot-btn"
                  onClick={() => setArchiveOpen(true)}
                >
                  ALL {ALL_PROJECTS.length}+ ↗
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full Searchable Project Archive Modal */}
      {archiveOpen && (
        <div
          className="archive-backdrop"
          onClick={() => setArchiveOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Full project archive"
        >
          <div className="archive-modal" onClick={(e) => e.stopPropagation()}>
            <div className="archive-modal__head">
              <div>
                <span className="ed-mono archive-modal__eyebrow">
                  COMPLETE ENGINEERING INDEX · {filteredArchive.length} OF {ALL_PROJECTS.length}
                </span>
                <h3 className="ed-display archive-modal__title">ALL SHIPPED SYSTEMS</h3>
              </div>
              <button
                type="button"
                className="archive-modal__close ed-mono"
                onClick={() => setArchiveOpen(false)}
              >
                CLOSE [ESC]
              </button>
            </div>

            <div className="archive-modal__controls">
              <input
                type="search"
                className="archive-modal__search"
                placeholder="Filter by title, stack, or company..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="archive-modal__cats">
                {PROJECT_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`archive-cat ed-mono ${category === cat ? 'is-active' : ''}`}
                    onClick={() => setCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="archive-modal__grid">
              {filteredArchive.map((p) => (
                <article key={p.id} className="archive-card">
                  <div className="archive-card__top ed-mono">
                    <span>{p.category}</span>
                    <span>{p.date.slice(0, 4)}</span>
                  </div>
                  <h4 className="archive-card__title ed-display">{p.title}</h4>
                  <p className="archive-card__desc">{p.desc}</p>
                  <div className="archive-card__tags">
                    {p.techTags.slice(0, 5).map((t) => (
                      <span key={t} className="ed-mono archive-card__tag">
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="archive-card__foot ed-mono">
                    <span>{p.company}</span>
                    {!p.isPrivate && p.link !== '#' ? (
                      <a href={p.link} target="_blank" rel="noreferrer" className="archive-card__link">
                        GITHUB ↗
                      </a>
                    ) : (
                      <span>NDA</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
