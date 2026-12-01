import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROJECTS, type Project } from '../../data/portfolio-data';
import { ALL_PROJECTS, PROJECT_CATEGORIES, type ProjectCategory } from '../../data/projects-archive';
import './SelectedWork.css';

gsap.registerPlugin(ScrollTrigger);

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

interface SplitTitleProps {
  text: string;
  className?: string;
}

const SplitTitle: React.FC<SplitTitleProps> = ({ text, className = '' }) => {
  const words = useMemo(() => text.split(/\s+/), [text]);
  return (
    <span className={`sel-work__title-row ${className}`.trim()}>
      {words.map((word, wIdx) => (
        <React.Fragment key={`${word}-${wIdx}`}>
          {wIdx > 0 && <span className="sel-work__space">{'\u00A0'}</span>}
          <span className="sel-work__word">
            {[...word].map((ch, cIdx) => (
              <span key={`${wIdx}-${cIdx}`} className="sel-work__ch">
                {ch}
              </span>
            ))}
          </span>
        </React.Fragment>
      ))}
    </span>
  );
};

export const SelectedWork: React.FC = () => {
  const featured = PROJECTS;
  const count = featured.length;

  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const mediaLayerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const titleStageRef = useRef<HTMLDivElement>(null);
  const leftTileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const rightTileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stRef = useRef<ScrollTrigger | null>(null);
  const railTweenRef = useRef<gsap.core.Tween | null>(null);
  const floatIdxRef = useRef(0);
  const activeIdxRef = useRef(0);
  const manualLockUntilRef = useRef(0);
  const isSectionVisibleRef = useRef(false);

  const [navState, setNavState] = useState<{
    idx: number;
    prevIdx: number | null;
    dir: 1 | -1;
    seq: number;
  }>({ idx: 0, prevIdx: null, dir: 1, seq: 0 });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [category, setCategory] = useState<'All' | ProjectCategory>('All');
  const [search, setSearch] = useState('');
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  const activeIdx = navState.idx;
  const current: Project = featured[activeIdx] ?? featured[0];
  const prevProject: Project | null =
    navState.prevIdx !== null ? featured[navState.prevIdx] ?? null : null;
  const totalStr = String(count).padStart(2, '0');
  const activeStr = String(activeIdx + 1).padStart(2, '0');
  const isVideoFailed = !!failedVideos[current.id];

  // GPU-only cylindrical 3D drum positioning for left & right rails (inline_17.js geometry)
  const applyRailTransforms = useCallback((floatIdx: number) => {
    floatIdxRef.current = floatIdx;
    const viewer = 1.38;
    const stepAngle = 0.42;
    const radiusPx = Math.min(265, Math.max(170, window.innerHeight * 0.28));

    const updateSide = (refs: (HTMLButtonElement | null)[], side: 1 | -1) => {
      refs.forEach((btn, idx) => {
        if (!btn) return;
        const delta = idx - floatIdx;
        const absD = Math.abs(delta);
        const angle = clamp(delta * stepAngle, -1.38, 1.38);
        const drumFactor = viewer / (viewer - 1 + Math.cos(angle));
        const y = Math.sin(angle) * drumFactor * radiusPx;
        const rotX = -angle * 44;
        const isCenter = Math.max(0, 1 - absD);
        const rotY = side * (16 - isCenter * 10);
        const scale = 1.03 - Math.min(0.28, absD * 0.095);
        const opacity = clamp(1 - absD * 0.27, 0, 1);
        const visible = absD < 3.1;

        btn.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        btn.style.opacity = visible ? opacity.toFixed(3) : '0';
        btn.style.pointerEvents = absD < 2.45 ? 'auto' : 'none';
        btn.style.zIndex = String(Math.round(30 - absD * 6));
      });
    };

    updateSide(leftTileRefs.current, 1);
    updateSide(rightTileRefs.current, -1);
  }, []);

  const commitIndex = useCallback(
    (nextIdx: number, explicitDir?: 1 | -1) => {
      const wrapped = (nextIdx + count) % count;
      if (wrapped === activeIdxRef.current) return;
      const prev = activeIdxRef.current;
      const dir: 1 | -1 = explicitDir ?? (wrapped > prev ? 1 : -1);
      activeIdxRef.current = wrapped;
      setNavState((s) => ({ idx: wrapped, prevIdx: prev, dir, seq: s.seq + 1 }));
    },
    [count]
  );

  // Direct click selection: syncs smooth scroll position when sticky desktop mode is active
  const goToProject = useCallback(
    (targetIdx: number, explicitDir?: 1 | -1) => {
      const wrapped = (targetIdx + count) % count;
      commitIndex(wrapped, explicitDir);

      const st = stRef.current;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const isDesktop = window.matchMedia('(min-width: 1025px)').matches;

      if (st && isDesktop && !reduced && count > 1) {
        const ratio = wrapped / (count - 1);
        const targetScroll = st.start + ratio * (st.end - st.start);
        manualLockUntilRef.current = performance.now() + 720;
        window.scrollTo({ top: targetScroll, behavior: 'smooth' });
        railTweenRef.current?.kill();
        const proxy = { v: floatIdxRef.current };
        railTweenRef.current = gsap.to(proxy, {
          v: wrapped,
          duration: 0.55,
          ease: 'power3.out',
          onUpdate: () => {
            applyRailTransforms(proxy.v);
          },
        });
      } else {
        railTweenRef.current?.kill();
        applyRailTransforms(wrapped);
      }
    },
    [count, commitIndex, applyRailTransforms]
  );

  const prev = useCallback(() => goToProject(activeIdx - 1, -1), [activeIdx, goToProject]);
  const next = useCallback(() => goToProject(activeIdx + 1, 1), [activeIdx, goToProject]);

  // Sticky 360vh ScrollTrigger scrub on desktop; static clean fallback on mobile/reduced-motion
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    applyRailTransforms(activeIdxRef.current);

    const mm = gsap.matchMedia();
    mm.add(
      {
        desktopMotion: '(min-width: 1025px) and (prefers-reduced-motion: no-preference)',
      },
      (ctx) => {
        if (!ctx.conditions?.desktopMotion) {
          stRef.current = null;
          applyRailTransforms(activeIdxRef.current);
          return;
        }

        const proxy = { value: 0 };
        const tween = gsap.to(proxy, {
          value: count - 1,
          ease: 'none',
          onUpdate: () => {
            if (performance.now() < manualLockUntilRef.current) return;
            const fIdx = proxy.value;
            applyRailTransforms(fIdx);
            const discrete = clamp(Math.round(fIdx), 0, count - 1);
            if (discrete !== activeIdxRef.current) {
              commitIndex(discrete);
            }
          },
          scrollTrigger: {
            id: 'selected-work-stage',
            trigger: track,
            start: 'top top+=64',
            end: 'bottom bottom',
            scrub: 0.35,
            invalidateOnRefresh: true,
          },
        });

        stRef.current = tween.scrollTrigger ?? null;

        return () => {
          stRef.current = null;
          tween.kill();
        };
      }
    );

    const onResize = () => applyRailTransforms(floatIdxRef.current);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      railTweenRef.current?.kill();
      window.removeEventListener('resize', onResize);
      mm.revert();
    };
  }, [count, applyRailTransforms, commitIndex]);

  // Center showcase clip-path wipe & scale transition (inline_15.js st())
  useLayoutEffect(() => {
    if (navState.seq === 0) return;
    const layer = mediaLayerRef.current;
    if (!layer) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const fromClip = navState.dir > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)';
    const tween = gsap.fromTo(
      layer,
      { clipPath: fromClip, scale: 1.06 },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        scale: 1,
        duration: 0.68,
        ease: 'power3.out',
        clearProps: 'clipPath,transform',
      }
    );

    return () => {
      tween.kill();
    };
  }, [navState.seq, navState.dir]);

  // Letter-by-letter kinetic title motion (inline_15.js At())
  useLayoutEffect(() => {
    if (navState.seq === 0) return;
    const stage = titleStageRef.current;
    if (!stage) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const dir = navState.dir;
    const ctx = gsap.context(() => {
      const outChars = stage.querySelectorAll('.sel-work__title-row--out .sel-work__ch');
      const inChars = stage.querySelectorAll('.sel-work__title-row--in .sel-work__ch');

      if (outChars.length) {
        gsap.to(outChars, {
          yPercent: -108 * dir,
          opacity: 0,
          duration: 0.3,
          ease: 'power2.inOut',
          stagger: { amount: 0.08 },
          overwrite: true,
        });
      }

      if (inChars.length) {
        gsap.fromTo(
          inChars,
          { yPercent: 105 * dir, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.54,
            ease: 'power4.out',
            stagger: 0.014,
            delay: outChars.length ? 0.08 : 0,
            clearProps: 'transform,opacity',
          }
        );
      }
    }, stage);

    return () => ctx.revert();
  }, [navState.seq, navState.dir]);

  // Pause video automatically when section is offscreen or tab hidden
  useEffect(() => {
    const sec = sectionRef.current;
    if (!sec) return;

    const syncVideo = () => {
      const vid = videoRef.current;
      if (!vid) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (isSectionVisibleRef.current && !document.hidden && !reduced && !archiveOpen) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isSectionVisibleRef.current = entry.isIntersecting;
        syncVideo();
      },
      { threshold: 0.1 }
    );
    io.observe(sec);
    document.addEventListener('visibilitychange', syncVideo);
    syncVideo();

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', syncVideo);
    };
  }, [current.id, archiveOpen]);

  // Escape closes drawer or full archive modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (archiveOpen) setArchiveOpen(false);
      else if (drawerOpen) setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [archiveOpen, drawerOpen]);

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

  const baseUrl = import.meta.env.BASE_URL;
  const videoSrc = `${baseUrl}demos/${current.id}.mp4`;
  const posterSrc = `${baseUrl}demos/${current.id}.webp`;

  return (
    <section
      id="work"
      ref={sectionRef}
      className="sel-work ed-dot-bg"
      aria-labelledby="sel-work-title"
      data-section-name="Selected Work"
    >
      <div ref={trackRef} className="sel-work__track">
        <div className="sel-work__sticky">
          <div className="ed-container sel-work__inner">
            {/* Top Segmented Eyebrow Bar (Exact tovmach.com tw-work header) */}
            <div className="sel-work__top">
              <div className="sel-work__eyebrow-row">
                <h2 id="sel-work-title" className="sel-work__eyebrow ed-mono">
                  <span className="ed-asterisk" /> (04) SELECTED WORK
                </h2>
                <div className="sel-work__counter ed-dot">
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
                    className={`sel-work__seg ${idx === activeIdx ? 'is-active' : ''} ${
                      idx < activeIdx ? 'is-past' : ''
                    }`}
                    onClick={() => goToProject(idx)}
                    title={p.title}
                  />
                ))}
              </div>
            </div>

            {/* 3-Column Cylindrical Perspective Stage */}
            <div className="sel-work__stage">
              {/* Left 3D Curved Perspective Rail */}
              <div
                className="sel-work__rail sel-work__rail--left"
                aria-label="Featured projects rail"
              >
                {featured.map((item, idx) => {
                  const thumbSrc = `${baseUrl}demos/${item.id}.webp`;
                  const thumbBroken = !!failedThumbs[item.id];
                  return (
                    <button
                      key={`${item.id}-l`}
                      ref={(el) => {
                        leftTileRefs.current[idx] = el;
                      }}
                      type="button"
                      className={`sel-work__thumb ${idx === activeIdx ? 'is-active' : ''}`}
                      onClick={() => goToProject(idx)}
                      aria-label={`View ${item.title}`}
                    >
                      {!thumbBroken ? (
                        <img
                          src={thumbSrc}
                          alt=""
                          className="sel-work__thumb-img"
                          loading="lazy"
                          decoding="async"
                          onError={() =>
                            setFailedThumbs((m) => ({ ...m, [item.id]: true }))
                          }
                        />
                      ) : (
                        <div className="sel-work__thumb-fallback" aria-hidden="true">
                          <span className="ed-mono">{item.techTags.slice(0, 2).join(' · ')}</span>
                        </div>
                      )}
                      <div className="sel-work__thumb-scrim" />
                      <div className="sel-work__thumb-meta">
                        <span className="sel-work__thumb-idx ed-dot">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="sel-work__thumb-cat ed-mono">{item.category}</span>
                        <strong className="sel-work__thumb-name ed-display">{item.title}</strong>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Center Architectural Video & Blueprint Showcase Frame */}
              <article className="sel-work__center">
                <div className="sel-work__frame">
                  {/* Architectural Corner Reticles */}
                  <span className="sel-work__corner is-tl" aria-hidden="true" />
                  <span className="sel-work__corner is-tr" aria-hidden="true" />
                  <span className="sel-work__corner is-bl" aria-hidden="true" />
                  <span className="sel-work__corner is-br" aria-hidden="true" />

                  {/* Top Telemetry Bar */}
                  <div className="sel-work__frame-bar">
                    <span className="ed-mono sel-work__frame-co">
                      <span className="sel-work__live-dot" aria-hidden="true" />
                      {current.company} · {current.date.slice(0, 4)}
                    </span>
                    <span className="sel-work__frame-cat ed-mono">{current.category}</span>
                  </div>

                  {/* Visual Stage (Real MP4 Demo with Graceful Blueprint Fallback) */}
                  <div className="sel-work__viewport">
                    <div
                      key={`media-${current.id}-${navState.seq}`}
                      ref={mediaLayerRef}
                      className="sel-work__media-layer"
                    >
                      {!isVideoFailed ? (
                        <video
                          ref={videoRef}
                          key={videoSrc}
                          src={videoSrc}
                          poster={!failedThumbs[current.id] ? posterSrc : undefined}
                          className="sel-work__video"
                          autoPlay
                          loop
                          muted
                          playsInline
                          preload="metadata"
                          onLoadedData={(e) => {
                            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                            if (isSectionVisibleRef.current && !document.hidden && !reduced && !archiveOpen) {
                              e.currentTarget.play().catch(() => {});
                            }
                          }}
                          onError={() =>
                            setFailedVideos((m) => ({ ...m, [current.id]: true }))
                          }
                        />
                      ) : (
                        <div className="sel-work__blueprint sel-work__blueprint--fallback">
                          <div className="sel-work__blueprint-grid">
                            <div className="sel-work__bp-main">
                              <span className="ed-mono sel-work__bp-label">SYSTEM ARCHITECTURE</span>
                              <p className="sel-work__bp-desc">{current.desc}</p>
                              {current.highlights && current.highlights.length > 0 && (
                                <ul className="sel-work__bp-list">
                                  {current.highlights.map((h, i) => (
                                    <li key={i}>{h}</li>
                                  ))}
                                </ul>
                              )}
                            </div>

                            <div className="sel-work__bp-side">
                              <div className="sel-work__bp-stat">
                                <span className="ed-mono">ACCESS</span>
                                <strong className="ed-display">
                                  {current.isPrivate ? 'ENTERPRISE NDA' : 'OPEN SOURCE'}
                                </strong>
                              </div>
                              <div className="sel-work__bp-stat">
                                <span className="ed-mono">STACK</span>
                                <div className="sel-work__bp-tags">
                                  {current.techTags.map((t) => (
                                    <span key={t} className="sel-work__bp-tag ed-mono">
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Expandable ARCHITECTURE & STACK Glass Overlay Drawer */}
                    {!isVideoFailed && (
                      <div
                        className={`sel-work__drawer ${drawerOpen ? 'is-open' : ''}`}
                        aria-hidden={!drawerOpen}
                      >
                        <div className="sel-work__drawer-head">
                          <span className="ed-mono sel-work__bp-label">
                            ARCHITECTURE &amp; STACK · {activeStr}/{totalStr}
                          </span>
                          <button
                            type="button"
                            className="sel-work__drawer-close ed-mono"
                            onClick={() => setDrawerOpen(false)}
                          >
                            HIDE [ESC]
                          </button>
                        </div>

                        <div className="sel-work__blueprint-grid">
                          <div className="sel-work__bp-main">
                            <p className="sel-work__bp-desc">{current.desc}</p>
                            {current.highlights && current.highlights.length > 0 && (
                              <ul className="sel-work__bp-list">
                                {current.highlights.map((h, i) => (
                                  <li key={i}>{h}</li>
                                ))}
                              </ul>
                            )}
                          </div>

                          <div className="sel-work__bp-side">
                            <div className="sel-work__bp-stat">
                              <span className="ed-mono">ACCESS</span>
                              <strong className="ed-display">
                                {current.isPrivate ? 'ENTERPRISE NDA' : 'OPEN SOURCE'}
                              </strong>
                            </div>
                            <div className="sel-work__bp-stat">
                              <span className="ed-mono">STACK</span>
                              <div className="sel-work__bp-tags">
                                {current.techTags.map((t) => (
                                  <span key={t} className="sel-work__bp-tag ed-mono">
                                    {t}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bottom Telemetry & Action Bar */}
                  <div className="sel-work__frame-foot">
                    <div className="sel-work__nav-btns">
                      <button type="button" onClick={prev} className="sel-work__step ed-mono">
                        ← PREV
                      </button>
                      <button type="button" onClick={next} className="sel-work__step ed-mono">
                        NEXT →
                      </button>
                    </div>

                    <div className="sel-work__cta-group">
                      {!isVideoFailed && (
                        <button
                          type="button"
                          className={`sel-work__step sel-work__arch-btn ed-mono ${
                            drawerOpen ? 'is-active' : ''
                          }`}
                          onClick={() => setDrawerOpen((o) => !o)}
                          aria-expanded={drawerOpen}
                        >
                          {drawerOpen ? 'CLOSE ARCHITECTURE ✕' : 'ARCHITECTURE & STACK ↑'}
                        </button>
                      )}

                      {!current.isPrivate && current.link !== '#' ? (
                        <a
                          href={current.link}
                          target="_blank"
                          rel="noreferrer"
                          className="sel-work__cta ed-mono"
                        >
                          GITHUB ↗
                        </a>
                      ) : (
                        <span className="sel-work__nda ed-mono">ENTERPRISE NDA</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Letter-by-Letter Kinetic Antonio Title Stage (inline_15.js) */}
                <h3 className="sel-work__giant-title ed-display" aria-label={current.title}>
                  <span ref={titleStageRef} className="sel-work__title-stage" aria-hidden="true">
                    {prevProject && prevProject.id !== current.id && (
                      <SplitTitle
                        key={`out-${navState.seq}`}
                        text={prevProject.title}
                        className="sel-work__title-row--out"
                      />
                    )}
                    <SplitTitle
                      key={`in-${navState.seq}`}
                      text={current.title}
                      className="sel-work__title-row--in"
                    />
                  </span>
                </h3>

                <div className="sel-work__archive-bar">
                  <span className="sel-work__scroll-cue ed-mono">
                    SCROLL TO SCRUB · {activeStr}/{totalStr}
                  </span>
                  <button
                    type="button"
                    className="sel-work__archive-btn ed-mono"
                    onClick={() => setArchiveOpen(true)}
                  >
                    <span className="ed-asterisk" /> FULL ARCHIVE ({ALL_PROJECTS.length}+) ↗
                  </button>
                </div>
              </article>

              {/* Right 3D Curved Perspective Rail */}
              <div
                className="sel-work__rail sel-work__rail--right"
                aria-label="Project stack rail"
              >
                {featured.map((item, idx) => {
                  const thumbSrc = `${baseUrl}demos/${item.id}.webp`;
                  const thumbBroken = !!failedThumbs[item.id];
                  return (
                    <button
                      key={`${item.id}-r`}
                      ref={(el) => {
                        rightTileRefs.current[idx] = el;
                      }}
                      type="button"
                      className={`sel-work__thumb sel-work__thumb--right ${
                        idx === activeIdx ? 'is-active' : ''
                      }`}
                      onClick={() => goToProject(idx)}
                      aria-label={`Select ${item.title}`}
                    >
                      {!thumbBroken ? (
                        <img
                          src={thumbSrc}
                          alt=""
                          className="sel-work__thumb-img sel-work__thumb-img--alt"
                          loading="lazy"
                          decoding="async"
                          onError={() =>
                            setFailedThumbs((m) => ({ ...m, [item.id]: true }))
                          }
                        />
                      ) : (
                        <div className="sel-work__thumb-fallback" aria-hidden="true">
                          <span className="ed-mono">{item.company}</span>
                        </div>
                      )}
                      <div className="sel-work__thumb-scrim" />
                      <div className="sel-work__thumb-meta">
                        <span className="sel-work__thumb-co ed-mono">
                          {item.company} · {item.date.slice(0, 4)}
                        </span>
                        <span className="sel-work__thumb-stack ed-mono">
                          {item.techTags.slice(0, 3).join(' / ')}
                        </span>
                      </div>
                    </button>
                  );
                })}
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
                      <a
                        href={p.link}
                        target="_blank"
                        rel="noreferrer"
                        className="archive-card__link"
                      >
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
