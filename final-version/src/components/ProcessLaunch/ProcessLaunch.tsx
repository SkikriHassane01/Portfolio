import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SpatialPortrait3D, type SpatialPortraitVariant } from '../SpatialPortrait3D/SpatialPortrait3D';
import './ProcessLaunch.css';

gsap.registerPlugin(ScrollTrigger);

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

interface LaunchStep {
  code: string;
  short: string;
  title: string;
  desc: string;
  threshold: number;
  status: string;
}

const STEPS: LaunchStep[] = [
  {
    code: 'T-04',
    short: 'DISCOVER',
    title: 'DISCOVER & DATA AUDIT',
    desc: 'Frame the objective, audit data distributions, edge cases, and latency constraints before writing a single line of model code.',
    threshold: 0.16,
    status: 'T-04 DISCOVER · MECHANISM OPEN',
  },
  {
    code: 'T-03',
    short: 'ARCHITECT',
    title: 'ARCHITECT & RETRIEVE',
    desc: 'Design the RAG index, vector embeddings, tool-calling ReAct graph, or neural vision architecture for maximum signal-to-noise.',
    threshold: 0.38,
    status: 'T-03 ARCHITECT · PANELS LOCKING',
  },
  {
    code: 'T-02',
    short: 'TRAIN & EVAL',
    title: 'TRAIN, TUNE & EVALUATE',
    desc: 'Run reproducible experiments with MLflow, Optuna, and strict offline benchmarks to eliminate hallucinations and overfitting.',
    threshold: 0.60,
    status: 'T-02 TRAIN & EVAL · ENGINE IGNITION',
  },
  {
    code: 'T-01',
    short: 'DEPLOY',
    title: 'DEPLOY TO PRODUCTION',
    desc: 'Containerize with Docker, expose typed FastAPI endpoints, connect crisp React interfaces, and monitor live inference.',
    threshold: 0.78,
    status: 'T-01 DEPLOY · FULL THRUST READY',
  },
];

const LIFT_START = 0.78;

function formatMissionClock(p: number): string {
  const secs = 10;
  if (p < LIFT_START) {
    const remaining = Math.ceil(((LIFT_START - p) / LIFT_START) * secs);
    return `T-00:${String(Math.min(secs, remaining)).padStart(2, '0')}`;
  }
  const elapsed = Math.floor(((p - LIFT_START) / (1 - LIFT_START)) * secs);
  return `T+00:${String(Math.min(secs, elapsed)).padStart(2, '0')}`;
}

function getPhaseStatus(p: number): string {
  if (p < 0.16) return 'T-04 DISCOVER · LANDING LEGS OPEN';
  if (p < 0.45) return 'T-03 ARCHITECT · FOLDING LEGS & LOCKING HULL';
  if (p < 0.62) return 'T-02 TRAIN & EVAL · IGNITION SEQUENCE';
  if (p < LIFT_START) return 'T-01 DEPLOY · MAIN ENGINE IGNITION';
  if (p < 0.985) return 'T-00 LIFTOFF · PRODUCTION ASCENT';
  return 'T-00 LIFTOFF · SYSTEM IN ORBIT';
}

export const ProcessLaunch: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);

  // Direct DOM refs for 60fps scrubbed telemetry (zero React re-renders per scroll frame)
  const barFillRef = useRef<HTMLDivElement>(null);
  const barWrapRef = useRef<HTMLDivElement>(null);
  const topClockRef = useRef<HTMLSpanElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const altRef = useRef<HTMLSpanElement>(null);
  const altMarkerRef = useRef<HTMLDivElement>(null);
  const padStageRef = useRef<HTMLDivElement>(null);

  // Multi-stage SVG rocket part refs
  const rocketWrapRef = useRef<HTMLDivElement>(null);
  const leftLegRef = useRef<SVGGElement>(null);
  const rightLegRef = useRef<SVGGElement>(null);
  const leftPanelRef = useRef<SVGGElement>(null);
  const rightPanelRef = useRef<SVGGElement>(null);
  const coreGlowRef = useRef<SVGGElement>(null);
  const engineGlowRef = useRef<SVGEllipseElement>(null);
  const plumeGroupRef = useRef<SVGGElement>(null);
  const plumeOuterRef = useRef<SVGPathElement>(null);
  const plumeInnerRef = useRef<SVGPathElement>(null);
  const plumeShockRef = useRef<SVGPathElement>(null);

  // Continuous animation state stored in refs for flame flicker rAF
  const telemetryRef = useRef({
    progress: 0,
    fold: 0,
    ignition: 0,
    lift: 0,
    visible: false,
    reduced: false,
    rafId: 0,
    lastChecks: -1,
    lastPhase: -1,
  });

  // Discrete React state: checksConfirmed (0..4) & liftoff flag
  const [checksConfirmed, setChecksConfirmed] = useState(0);
  const [isLiftoff, setIsLiftoff] = useState(false);

  const applyRocketTransform = useCallback((timeSec: number) => {
    const tel = telemetryRef.current;
    const { fold, ignition, lift, reduced } = tel;

    // 1. Stage 0.00–0.45: Landing legs fold in & hull fairing panels lock shut
    const open = 1 - fold;
    const legAngle = open * 34; // 34deg deployed -> 0deg flush
    if (leftLegRef.current) {
      leftLegRef.current.setAttribute('transform', `rotate(${legAngle.toFixed(2)} 36 136)`);
    }
    if (rightLegRef.current) {
      rightLegRef.current.setAttribute('transform', `rotate(${(-legAngle).toFixed(2)} 84 136)`);
    }
    const panelSpread = open * 9.5; // 9.5px separated -> 0px locked
    if (leftPanelRef.current) {
      leftPanelRef.current.setAttribute('transform', `translate(${(-panelSpread).toFixed(2)} 0)`);
    }
    if (rightPanelRef.current) {
      rightPanelRef.current.setAttribute('transform', `translate(${panelSpread.toFixed(2)} 0)`);
    }
    if (coreGlowRef.current) {
      coreGlowRef.current.style.opacity = (0.25 + open * 0.75).toFixed(3);
    }

    // 2. Stage 0.45–0.78: Ignition glow + procedural flame flicker + launchpad vibration
    const flickerA = reduced ? 0 : Math.sin(timeSec * 46) * 0.08 + Math.sin(timeSec * 73) * 0.05;
    const flickerB = reduced ? 0 : Math.cos(timeSec * 58) * 0.09;
    const thrustScaleY = ignition > 0.005 ? (0.35 + ignition * 0.78 + lift * 0.62) * (1 + flickerA) : 0;
    const thrustScaleX = ignition > 0.005 ? (0.65 + ignition * 0.35) * (1 + flickerB * 0.5) : 0;

    if (plumeGroupRef.current) {
      plumeGroupRef.current.style.opacity = ignition > 0.005 ? Math.min(1, ignition * 1.15).toFixed(3) : '0';
      plumeGroupRef.current.setAttribute(
        'transform',
        `translate(60 158) scale(${thrustScaleX.toFixed(3)} ${thrustScaleY.toFixed(3)}) translate(-60 -158)`
      );
    }
    if (plumeOuterRef.current) {
      plumeOuterRef.current.style.opacity = (0.72 + ignition * 0.25 + flickerA * 0.5).toFixed(3);
    }
    if (plumeInnerRef.current) {
      plumeInnerRef.current.style.opacity = (0.78 + ignition * 0.22 - flickerB * 0.4).toFixed(3);
    }
    if (plumeShockRef.current) {
      plumeShockRef.current.style.opacity = Math.max(0, (ignition - 0.35) * 1.35 + flickerA).toFixed(3);
    }
    if (engineGlowRef.current) {
      engineGlowRef.current.style.opacity = (ignition * (0.75 + flickerA)).toFixed(3);
    }

    // 3. Stage 0.78–1.00: Liftoff acceleration (Math.pow(lift, 1.65) from inline_21.js)
    const padH = padStageRef.current?.clientHeight ?? 360;
    const maxLiftPx = Math.max(150, padH - 135);
    const liftY = Math.pow(lift, 1.65) * maxLiftPx;

    const vibAmp = reduced ? 0 : ignition * (1 - lift * 0.72) * 2.2;
    const vibX = vibAmp > 0.05 ? Math.sin(timeSec * 64) * vibAmp : 0;
    const vibY = vibAmp > 0.05 ? Math.cos(timeSec * 51) * (vibAmp * 0.45) : 0;

    if (rocketWrapRef.current) {
      rocketWrapRef.current.style.transform = `translate3d(${vibX.toFixed(2)}px, ${(-liftY + vibY).toFixed(2)}px, 0)`;
    }

    // Active altitude cursor along vertical ruler (bottom -> top of ruler)
    if (altMarkerRef.current) {
      const rulerH = (altMarkerRef.current.parentElement?.clientHeight ?? 280) - 6;
      const markerY = Math.pow(lift, 1.35) * rulerH;
      altMarkerRef.current.style.transform = `translate3d(0, ${(-markerY).toFixed(1)}px, 0)`;
      altMarkerRef.current.style.opacity = lift > 0.005 ? '1' : '0.45';
    }
  }, []);

  const syncFlameLoop = useCallback(() => {
    const tel = telemetryRef.current;
    const shouldRun = tel.visible && !document.hidden && !tel.reduced && tel.ignition > 0.01;

    if (shouldRun && !tel.rafId) {
      const loop = (now: number) => {
        tel.rafId = 0;
        applyRocketTransform(now / 1000);
        if (tel.visible && !document.hidden && !tel.reduced && tel.ignition > 0.01) {
          tel.rafId = window.requestAnimationFrame(loop);
        }
      };
      tel.rafId = window.requestAnimationFrame(loop);
    } else if (!shouldRun && tel.rafId) {
      window.cancelAnimationFrame(tel.rafId);
      tel.rafId = 0;
    }
  }, [applyRocketTransform]);

  const applyProgress = useCallback(
    (rawP: number) => {
      const p = clamp01(rawP);
      const tel = telemetryRef.current;
      tel.progress = p;
      tel.fold = smoothstep(0.0, 0.45, p);
      tel.ignition = smoothstep(0.45, 0.78, p);
      tel.lift = smoothstep(LIFT_START, 1.0, p);

      // Update continuous telemetry readouts directly on DOM
      if (barFillRef.current) {
        barFillRef.current.style.transform = `scaleX(${Math.max(0.03, p).toFixed(4)})`;
      }
      if (barWrapRef.current) {
        barWrapRef.current.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      }
      if (topClockRef.current) {
        topClockRef.current.textContent = formatMissionClock(p);
      }
      if (statusRef.current) {
        statusRef.current.textContent = getPhaseStatus(p);
      }
      if (altRef.current) {
        const altVal = Math.round(Math.pow(tel.lift, 1.35) * 999);
        altRef.current.textContent = String(altVal).padStart(3, '0');
      }

      // Discrete checks count (only triggers React state when changed)
      const confirmed = STEPS.filter((s) => p >= s.threshold).length;
      const lifted = p >= LIFT_START ? 1 : 0;
      if (confirmed !== tel.lastChecks) {
        tel.lastChecks = confirmed;
        setChecksConfirmed(confirmed);
      }
      if (lifted !== tel.lastPhase) {
        tel.lastPhase = lifted;
        setIsLiftoff(lifted === 1);
      }

      applyRocketTransform(performance.now() / 1000);
      syncFlameLoop();
    },
    [applyRocketTransform, syncFlameLoop]
  );

  // Sticky 340vh desktop ScrollTrigger + visibility-gated procedural flame loop
  useEffect(() => {
    const sec = sectionRef.current;
    const track = trackRef.current;
    if (!sec || !track) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    telemetryRef.current.reduced = mq.matches;

    const io = new IntersectionObserver(
      ([entry]) => {
        telemetryRef.current.visible = entry.isIntersecting;
        syncFlameLoop();
      },
      { threshold: 0.05 }
    );
    io.observe(sec);

    const onVis = () => syncFlameLoop();
    document.addEventListener('visibilitychange', onVis);

    const mm = gsap.matchMedia();
    mm.add(
      {
        desktopMotion: '(min-width: 1081px) and (prefers-reduced-motion: no-preference)',
        mobileOrReduced: '(max-width: 1080px), (prefers-reduced-motion: reduce)',
      },
      (ctx) => {
        telemetryRef.current.reduced = mq.matches;

        if (!ctx.conditions?.desktopMotion) {
          stRef.current = null;
          applyProgress(mq.matches ? 1 : 0.25);
          return;
        }

        const proxy = { value: 0 };
        applyProgress(0);

        const tween = gsap.to(proxy, {
          value: 1,
          ease: 'none',
          onUpdate: () => applyProgress(proxy.value),
          scrollTrigger: {
            id: 'process-mission-launch',
            trigger: track,
            start: 'top top+=66',
            end: 'bottom bottom',
            scrub: 0.45,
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

    const onResize = () => applyRocketTransform(performance.now() / 1000);
    window.addEventListener('resize', onResize, { passive: true });

    const telRefSnapshot = telemetryRef.current;

    return () => {
      if (telRefSnapshot.rafId) {
        window.cancelAnimationFrame(telRefSnapshot.rafId);
        telRefSnapshot.rafId = 0;
      }
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('resize', onResize);
      mm.revert();
    };
  }, [applyProgress, applyRocketTransform, syncFlameLoop]);

  // Clicking a checklist step scrolls smoothly to its launch checkpoint on desktop
  const handleSelectStep = useCallback(
    (stepIndex: number) => {
      const targetProgress =
        stepIndex === STEPS.length - 1 ? 0.92 : STEPS[stepIndex].threshold + 0.04;
      const st = stRef.current;
      const isDesktop = window.matchMedia('(min-width: 1081px)').matches;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (st && isDesktop && !reduced) {
        const scrollY = st.start + targetProgress * (st.end - st.start);
        window.scrollTo({ top: scrollY, behavior: 'smooth' });
      } else {
        applyProgress(targetProgress);
      }
    },
    [applyProgress]
  );

  const activeCode = isLiftoff ? 'T-00' : STEPS[Math.min(checksConfirmed, STEPS.length - 1)].code;
  const activeStepIdx = isLiftoff ? STEPS.length : Math.min(checksConfirmed, STEPS.length - 1);
  const directorVariants = useMemo<SpatialPortraitVariant[]>(
    () => [
      {
        id: 'suit',
        label: 'LEAD',
        backdropSrc: `${import.meta.env.BASE_URL}portrait-suit.webp`,
        cutoutSrc: `${import.meta.env.BASE_URL}portrait-suit-cutout.png`,
        alt: 'Skikri Hassane engineering director in suit',
        theme: 'obsidian',
        objectPosition: '50% 15%',
      },
    ],
    []
  );

  return (
    <section
      id="process"
      ref={sectionRef}
      className={`proc-launch ${isLiftoff ? 'is-launched' : ''}`}
      aria-labelledby="proc-title"
      data-section-name="Process"
    >
      <div ref={trackRef} className="proc-launch__track">
        <div className="proc-launch__stage">
          <div className="ed-container proc-launch__inner">
            {/* Top Mission Control Telemetry Bar (Exact tovmach.com process--n5) */}
            <header className="proc-launch__top ed-mono">
              <span className="proc-launch__top-left">
                (06) PROCESS <span className="ed-asterisk" /> LAUNCH SEQUENCE
              </span>
              <span className="proc-launch__top-mid">
                MISSION CONTROL · FEZ, MA{' '}
                <span ref={topClockRef} className="ed-dot is-accent">
                  T-00:10
                </span>
              </span>
              <span className="proc-launch__top-right">
                <span className="proc-launch__led" />{' '}
                <span ref={statusRef}>T-04 DISCOVER · LANDING LEGS OPEN</span>
              </span>
            </header>

            {/* 3-Column Mission Control Stage */}
            <div className="proc-launch__grid">
              {/* Column 1: Flight Director Poster Card */}
              <aside className="proc-director">
                <div className="proc-director__meta ed-mono">
                  <span>LEAD ENGINEER</span>
                  <span>CH. 06</span>
                </div>
                <div className="proc-director__go ed-display">
                  {isLiftoff ? 'UP' : 'GO'}
                </div>
                <div className="proc-director__visual">
                  <SpatialPortrait3D
                    variants={directorVariants}
                    maxTilt={10}
                    showCorners
                  />
                </div>
                <div className="proc-director__quote">
                  <span className="ed-mono is-accent">S. HASSANE</span>
                  <p className="ed-serif-italic">“I build systems that find structure in noise.”</p>
                </div>
              </aside>

              {/* Column 2: Countdown & Four Checks Console */}
              <div className="proc-console">
                <div className="proc-console__head">
                  <div className="proc-console__clock-row">
                    <div className="proc-console__clock ed-dot">{activeCode}</div>
                    <span className={`proc-console__phase ed-mono ${isLiftoff ? 'is-live' : ''}`}>
                      {isLiftoff
                        ? 'LIFTOFF · ALL SYSTEMS GO'
                        : `${STEPS[Math.min(checksConfirmed, STEPS.length - 1)].short} IN PROGRESS`}
                    </span>
                  </div>
                  <h2 id="proc-title" className="proc-console__title ed-display">
                    FOUR CHECKS.<br />
                    THEN <span className="is-accent">LIFTOFF.</span>
                  </h2>
                </div>

                <div className="proc-checks" role="list">
                  {STEPS.map((s, i) => {
                    const isGo = i < checksConfirmed;
                    const isCurrent = i === activeStepIdx;
                    return (
                      <button
                        key={s.code}
                        type="button"
                        role="listitem"
                        className={`proc-check ${isGo ? 'is-go' : ''} ${
                          isCurrent ? 'is-active' : ''
                        }`}
                        onClick={() => handleSelectStep(i)}
                      >
                        <div className="proc-check__top">
                          <span className="proc-check__dot" aria-hidden="true" />
                          <span className="proc-check__code ed-dot">{s.code}</span>
                          <span className="proc-check__name ed-display">{s.title}</span>
                          <span className={`proc-check__pill ed-mono ${isGo ? 'is-go' : ''}`}>
                            {isGo ? 'GO' : isCurrent ? 'CHECK' : 'HOLD'}
                          </span>
                        </div>
                        <p className="proc-check__desc">{s.desc}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="proc-console__foot">
                  <div
                    ref={barWrapRef}
                    className="proc-console__bar"
                    role="progressbar"
                    aria-label="Launch sequence progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={0}
                  >
                    <div ref={barFillRef} className="proc-console__bar-fill" />
                  </div>
                  <div className="proc-console__actions">
                    <span className="ed-mono proc-console__hint">
                      ↓ SCROLL TO LAUNCH · OR CLICK ANY CHECK
                    </span>
                    <a href="#contact" className="proc-console__cta ed-mono">
                      CHECK AVAILABILITY ↗
                    </a>
                  </div>
                </div>
              </div>

              {/* Column 3: Vertical LAUNCH Pad + Multi-Stage GPU Rocket */}
              <div className="proc-pad">
                <div className="proc-pad__top ed-mono">
                  <span>ALT</span>
                  <span ref={altRef} className="ed-dot is-accent">
                    000
                  </span>
                </div>

                <div ref={padStageRef} className="proc-pad__stage">
                  <div className="proc-pad__ruler" aria-hidden="true">
                    <div ref={altMarkerRef} className="proc-pad__alt-marker" />
                  </div>

                  <div className="proc-pad__word ed-display" aria-hidden="true">
                    LAUNCH
                  </div>

                  {/* Multi-Stage Articulated Architectural SVG Orbital Vehicle */}
                  <div ref={rocketWrapRef} className="proc-rocket" aria-hidden="true">
                    <svg viewBox="0 0 120 230" width="114" height="218" fill="none">
                      <defs>
                        <radialGradient id="proc-engine-glow" cx="50%" cy="40%" r="55%">
                          <stop offset="0%" stopColor="#F6F5F0" stopOpacity="0.95" />
                          <stop offset="48%" stopColor="#C5A880" stopOpacity="0.72" />
                          <stop offset="100%" stopColor="#C5A880" stopOpacity="0" />
                        </radialGradient>
                        <linearGradient id="proc-plume-outer" x1="60" y1="156" x2="60" y2="226" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#EEEDE8" stopOpacity="0.95" />
                          <stop offset="45%" stopColor="#C5A880" stopOpacity="0.88" />
                          <stop offset="100%" stopColor="#C5A880" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id="proc-plume-core" x1="60" y1="156" x2="60" y2="206" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                          <stop offset="55%" stopColor="#A8C0E8" stopOpacity="0.85" />
                          <stop offset="100%" stopColor="#A8C0E8" stopOpacity="0" />
                        </linearGradient>
                      </defs>

                      {/* Engine Ignition Ambient Halo */}
                      <ellipse
                        ref={engineGlowRef}
                        cx="60"
                        cy="168"
                        rx="34"
                        ry="20"
                        fill="url(#proc-engine-glow)"
                        style={{ opacity: 0 }}
                      />

                      {/* Procedural Flickering Exhaust Plume (Gold + Warm Paper + Stellar Blue Mach Core) */}
                      <g ref={plumeGroupRef} style={{ opacity: 0 }}>
                        <path
                          ref={plumeOuterRef}
                          d="M46 158 C44 182 52 208 60 226 C68 208 76 182 74 158 Z"
                          fill="url(#proc-plume-outer)"
                        />
                        <path
                          ref={plumeInnerRef}
                          d="M52 158 C51 174 55 192 60 205 C65 192 69 174 68 158 Z"
                          fill="url(#proc-plume-core)"
                        />
                        <path
                          ref={plumeShockRef}
                          d="M60 164 L65 174 L60 184 L55 174 Z"
                          fill="#A8C0E8"
                        />
                      </g>

                      {/* Internal Avionics Core (Visible While Fairing Panels Open 0.00–0.45) */}
                      <g ref={coreGlowRef}>
                        <rect x="44" y="76" width="32" height="62" rx="2" fill="#0B0B0E" />
                        <line x1="60" y1="78" x2="60" y2="136" stroke="#A8C0E8" strokeWidth="2" strokeDasharray="3 3" />
                        <rect x="49" y="88" width="22" height="10" fill="#C5A880" opacity="0.85" />
                        <rect x="49" y="106" width="22" height="10" fill="#A8C0E8" opacity="0.78" />
                        <rect x="52" y="122" width="16" height="8" fill="#C5A880" />
                      </g>

                      {/* Left & Right Articulated Landing Legs (Fold Flush 0.00–0.45) */}
                      <g ref={leftLegRef}>
                        <path
                          d="M36 124 L20 162 L29 165 L38 142 Z"
                          fill="#0B0B0E"
                          stroke="#C5A880"
                          strokeWidth="1.5"
                        />
                        <rect x="16" y="161" width="14" height="4" rx="1" fill="#C5A880" />
                      </g>
                      <g ref={rightLegRef}>
                        <path
                          d="M84 124 L100 162 L91 165 L82 142 Z"
                          fill="#0B0B0E"
                          stroke="#C5A880"
                          strokeWidth="1.5"
                        />
                        <rect x="90" y="161" width="14" height="4" rx="1" fill="#C5A880" />
                      </g>

                      {/* Left & Right Locking Hull Panels (Seal Shut 0.00–0.45) */}
                      <g ref={leftPanelRef}>
                        <path
                          d="M36 74 L60 74 L60 144 L38 144 C36.9 144 36 143.1 36 142 Z"
                          fill="#F6F5F0"
                          stroke="#0B0B0E"
                          strokeWidth="2.8"
                        />
                        <line x1="36" y1="122" x2="60" y2="122" stroke="#0B0B0E" strokeWidth="2" />
                        <rect x="43" y="128" width="13" height="7" fill="#C5A880" />
                      </g>
                      <g ref={rightPanelRef}>
                        <path
                          d="M60 74 L84 74 L84 142 C84 143.1 83.1 144 82 144 L60 144 Z"
                          fill="#F6F5F0"
                          stroke="#0B0B0E"
                          strokeWidth="2.8"
                        />
                        <line x1="60" y1="122" x2="84" y2="122" stroke="#0B0B0E" strokeWidth="2" />
                        <rect x="64" y="128" width="13" height="7" fill="#C5A880" />
                      </g>

                      {/* Nose Cone */}
                      <path
                        d="M60 10 C42 34 36 58 36 80 L84 80 C84 58 78 34 60 10 Z"
                        fill="#C5A880"
                        stroke="#0B0B0E"
                        strokeWidth="3"
                      />
                      <line x1="60" y1="14" x2="60" y2="79" stroke="#0B0B0E" strokeWidth="1.5" opacity="0.45" />

                      {/* Central Porthole Window */}
                      <circle cx="60" cy="98" r="12.5" fill="#0B0B0E" stroke="#C5A880" strokeWidth="3" />
                      <circle cx="56" cy="94" r="3.8" fill="#A8C0E8" />

                      {/* Thruster Bell Nozzle */}
                      <path
                        d="M46 144 L74 144 L69 158 L51 158 Z"
                        fill="#23232B"
                        stroke="#0B0B0E"
                        strokeWidth="2.4"
                      />
                      <line x1="49" y1="151" x2="71" y2="151" stroke="#C5A880" strokeWidth="1.2" opacity="0.65" />
                    </svg>
                  </div>
                </div>

                <div className="proc-pad__foot ed-mono">
                  PAD 06 · ENSA FEZ · WORLDWIDE
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
