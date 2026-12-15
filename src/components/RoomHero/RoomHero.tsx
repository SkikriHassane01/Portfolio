import React, { useEffect, useRef, useState } from 'react';
import { FluidDitherCanvas, type FluidDitherHandle } from './FluidDitherCanvas';
import { HeroPanorama, type HeroPanoramaHandle } from './HeroPanorama';
import { CARD_COUNT, CARD_META } from './cardTextures';
import './RoomHero.css';

const PHASE1_END = 0.32; // 0% -> 32%: 3D perspective room zooms cleanly into back wall
const PHASE2_START = 0.28; // 28% -> 100%: 3D helical panorama orbits behind & in front of manifesto
const ROOM_SMOOTH = 0.12;
const BASE_PITCH = 6;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export const RoomHero: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fluidRef = useRef<FluidDitherHandle>(null);
  const panoramaRef = useRef<HeroPanoramaHandle>(null);
  const [activeCard, setActiveCard] = useState(0);
  const [inOrbit, setInOrbit] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fitBoxes = Array.from(stage.querySelectorAll<HTMLElement>('[data-room-fit]'));
    const bandBoxes = Array.from(stage.querySelectorAll<HTMLElement>('[data-room-band]'));

    let stageW = 1;
    let stageH = 1;
    let openingScale = 0.43;
    let perspective = 800;
    let depth = 1000;

    let rafId = 0;
    let lastTs = 0;
    let inView = true;
    let smoothedZoom: number | null = null;
    let userMovedPointer = false;
    let ambientSplatFired = false;
    let orbitFlag = false;

    const targetTilt = { x: 0, y: 0 };
    const smoothTilt = { x: 0, y: 0 };

    // Edge-to-edge architectural wall supergraphics (ported from tovmach inline_11.js)
    const measureFitType = () => {
      for (const box of fitBoxes) {
        const span = box.firstElementChild as HTMLElement | null;
        if (!span || !box.clientWidth || !box.clientHeight) continue;
        if (!span.offsetWidth || !span.offsetHeight) continue;
        const sx = box.clientWidth / span.offsetWidth;
        const sy = box.clientHeight / span.offsetHeight;
        span.style.transform = `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      }
      for (const band of bandBoxes) {
        const span = band.firstElementChild as HTMLElement | null;
        if (!span || !span.offsetWidth || !span.offsetHeight) continue;
        const cs = getComputedStyle(band);
        const innerW =
          band.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
        const sx = Math.max(0.1, innerW / span.offsetWidth);
        const sy = Math.max(0.1, (band.clientHeight * 0.78) / (span.offsetHeight * 0.92));
        span.style.transform = `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      }
    };

    const step = (ts?: number) => {
      rafId = 0;
      const motion = !reducedMq.matches;

      if (motion) {
        smoothTilt.x += (targetTilt.x - smoothTilt.x) * 0.085;
        smoothTilt.y += (targetTilt.y - smoothTilt.y) * 0.085;
        if (Math.abs(targetTilt.x - smoothTilt.x) < 5e-4) smoothTilt.x = targetTilt.x;
        if (Math.abs(targetTilt.y - smoothTilt.y) < 5e-4) smoothTilt.y = targetTilt.y;
      } else {
        targetTilt.x = targetTilt.y = smoothTilt.x = smoothTilt.y = 0;
      }

      let zoom = 0;
      let zoomTarget = 0;
      let ring = 0;
      let scale = 1;

      if (motion) {
        const totalScroll = Math.max(1, section.offsetHeight - stage.offsetHeight);
        const scrolled = -section.getBoundingClientRect().top;
        const overall = clamp(scrolled / totalScroll, 0, 1);

        zoomTarget = clamp(overall / PHASE1_END, 0, 1);
        const dt = ts === undefined ? 0 : lastTs ? Math.min(0.1, (ts - lastTs) / 1000) : 1 / 60;
        if (ts !== undefined) lastTs = ts;

        if (smoothedZoom === null || !dt) {
          smoothedZoom = zoomTarget;
        } else {
          smoothedZoom += (zoomTarget - smoothedZoom) * (1 - Math.exp(-dt / ROOM_SMOOTH));
          if (Math.abs(zoomTarget - smoothedZoom) < 0.001) smoothedZoom = zoomTarget;
        }

        zoom = smoothedZoom;
        ring = clamp((overall - PHASE2_START) / (1 - PHASE2_START), 0, 1);

        // Exact tovmach zoom curve (inline_11.js)
        const X = zoom * (0.88 + 0.12 * zoom);
        const Q = clamp((zoom - 0.8) / 0.2, 0, 1);
        scale = openingScale + (1 - openingScale) * (X + (1 - X) * Q * Q);
        const cameraZ = depth - perspective * (1 / scale - 1);
        section.style.setProperty('--camera-z', `${cameraZ.toFixed(2)}px`);

        // Subtle Burnished Gold ambient wisp when entering Phase 2 if user only scrolled
        if (!ambientSplatFired && !userMovedPointer && ring > 0.04) {
          ambientSplatFired = true;
          fluidRef.current?.splat(0.24, 0.72, 0.09, -0.055);
          fluidRef.current?.splat(0.68, 0.36, -0.08, 0.045);
        }
      } else {
        scale = 1;
        zoom = 1;
        ring = 0;
        section.style.setProperty('--camera-z', `${depth.toFixed(2)}px`);
      }

      const wallFilled = !motion || zoom >= 0.999;
      section.toggleAttribute('data-wall-filled', wallFilled);

      const ox = stageW * 0.5 + smoothTilt.x * stageW * 0.07;
      const oy = stageH * 0.5 + smoothTilt.y * stageH * 0.07;
      section.style.setProperty('--room-ox', `${ox.toFixed(2)}px`);
      section.style.setProperty('--room-oy', `${oy.toFixed(2)}px`);
      section.style.setProperty('--room-progress', zoom.toFixed(4));

      // Keep FluidDitherCanvas pixel-locked to the back wall opening
      fluidRef.current?.setView({
        scale,
        originX: ox,
        originY: oy,
        pitch: Math.max(BASE_PITCH, 3 / Math.max(scale, 0.25)),
      });

      // Drive 3D Helical Curved Panorama + off-axis camera parallax
      panoramaRef.current?.setState({
        ring,
        tiltX: smoothTilt.x,
        tiltY: smoothTilt.y,
        motion,
      });

      const nextOrbitFlag = ring > 0.025 && ring < 0.99;
      if (nextOrbitFlag !== orbitFlag) {
        orbitFlag = nextOrbitFlag;
        setInOrbit(nextOrbitFlag);
      }

      const needsMore =
        inView &&
        (smoothTilt.x !== targetTilt.x ||
          smoothTilt.y !== targetTilt.y ||
          (motion && smoothedZoom !== zoomTarget));

      if (needsMore) {
        schedule();
      } else {
        lastTs = 0;
      }
    };

    const schedule = () => {
      if (!rafId && inView) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    const measureLayout = () => {
      section.toggleAttribute('data-motion', !reducedMq.matches);
      stageW = Math.max(1, stage.clientWidth);
      stageH = Math.max(1, stage.clientHeight);
      const aspect = stageW / stageH;

      if (stageW <= 767 && aspect <= 0.84) {
        openingScale = 0.46;
      } else if (aspect <= 0.84) {
        openingScale = 0.53;
      } else {
        openingScale = 0.43;
      }

      perspective = Math.min(stageW, stageH) * 0.95;
      depth = perspective * (1 / openingScale - 1);

      section.style.setProperty('--room-opening-scale', String(openingScale));
      section.style.setProperty('--perspective', `${perspective.toFixed(2)}px`);
      section.style.setProperty('--depth', `${depth.toFixed(2)}px`);
      section.style.setProperty('--back-z', `${(-depth).toFixed(2)}px`);

      measureFitType();
      step();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || reducedMq.matches || !inView) return;
      userMovedPointer = true;
      targetTilt.x = clamp((e.clientX / Math.max(1, window.innerWidth)) * 2 - 1, -1, 1);
      targetTilt.y = clamp((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1, -1, 1);
      schedule();
    };

    const onMouseLeave = () => {
      targetTilt.x = 0;
      targetTilt.y = 0;
      schedule();
    };

    const onScroll = () => {
      schedule();
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[entries.length - 1]?.isIntersecting ?? false;
        if (!inView) {
          targetTilt.x = 0;
          targetTilt.y = 0;
          if (rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = 0;
            lastTs = 0;
          }
        } else {
          schedule();
        }
      },
      { threshold: 0 },
    );

    const stageRo = new ResizeObserver(measureLayout);
    const typeRo = new ResizeObserver(measureFitType);

    measureLayout();
    io.observe(section);
    stageRo.observe(stage);
    fitBoxes.forEach((el) => typeRo.observe(el));
    bandBoxes.forEach((el) => typeRo.observe(el));

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(measureFitType);
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pageshow', schedule);
    reducedMq.addEventListener('change', measureLayout);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
      stageRo.disconnect();
      typeRo.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pageshow', schedule);
      reducedMq.removeEventListener('change', measureLayout);
    };
  }, []);

  const portraitGradSrc = `${import.meta.env.BASE_URL}portrait-cutout.png`;
  const portraitSuitSrc = `${import.meta.env.BASE_URL}portrait-suit-cutout.png`;
  const activeMeta = CARD_META[activeCard] ?? CARD_META[0];

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="room-hero"
      aria-labelledby="hero-room-title"
      data-section-name="Home"
    >
      <h1 id="hero-room-title" className="sr-only">
        Skikri Hassane — AI &amp; Machine Learning Engineer from 2021, designing and building
        production AI systems, LLM RAG pipelines, computer vision models, and autonomous agents that
        ship.
      </h1>

      <div className="room-hero__sticky" ref={stageRef}>
        {/* LAYER 0: Razor-sharp WebGL2 Fluid Simulation + Bayer4 Halftone Dot-Matrix */}
        <div className="room-hero__field" aria-hidden="true">
          <FluidDitherCanvas
            ref={fluidRef}
            className="room-hero__field-canvas"
            baseColor="#0B0B0E"
            markColor="#202026"
            trailColor="#C5A880"
            pitch={BASE_PITCH}
          />
        </div>

        {/* LAYER 1: True 3D CSS Perspective Room + Helical Curved Panorama */}
        <div className="room-scene">
          <div className="room-camera">
            {/* BACK WALL: Transparent aperture over Fluid + WebGL2 3-Pass Curved Panorama & Manifesto */}
            <div className="room-wall room-wall--back">
              <HeroPanorama
                ref={panoramaRef}
                className="room-panorama-canvas"
                portraitUrl={portraitSuitSrc}
                onActiveCardChange={setActiveCard}
              />
            </div>

            {/* CEILING */}
            <div className="room-wall room-wall--ceiling" aria-hidden="true">
              <div className="room-tiles room-tiles--ceiling">
                <div className="room-tile room-tile--obsidian">
                  <div className="room-tile-caption ed-mono">
                    <span>SKIKRI HASSANE</span>
                    <span>AI &amp; ML ENGINEERING</span>
                  </div>
                  <div className="room-ceiling-brand" data-room-fit>
                    <span className="ed-display">HASSANE</span>
                  </div>
                </div>
                <div className="room-tile room-tile--gold">
                  <div className="room-tile-caption ed-mono">
                    <span>WHAT</span>
                    <span>PRODUCTION AI SYSTEMS</span>
                  </div>
                  <div className="room-ceiling-lines">
                    <div className="room-fit-type" data-room-fit>
                      <span className="ed-display">LLMS + VISION</span>
                    </div>
                    <div className="room-fit-type" data-room-fit>
                      <span className="ed-display">AUTONOMOUS AGENTS</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* LEFT WALL */}
            <div className="room-wall room-wall--left" aria-hidden="true">
              <div className="room-tiles">
                <div className="room-tile room-tile--obsidian">
                  <div className="room-tile-caption room-tile-caption--overline ed-mono">
                    <span>(01) SKIKRI HASSANE</span>
                    <span>FEZ, MOROCCO</span>
                  </div>
                  <div className="room-side-lines">
                    <div className="room-fit-type" data-room-fit>
                      <span className="ed-display">AI &amp; ML</span>
                    </div>
                    <div className="room-fit-type" data-room-fit>
                      <span className="ed-display">ENGINEER</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT WALL */}
            <div className="room-wall room-wall--right" aria-hidden="true">
              <div className="room-tiles room-tiles--right">
                <div className="room-tile-stack">
                  <div className="room-tile room-tile--obsidian room-tile--badge">
                    <div className="room-tile-caption ed-mono">
                      <span>ENSA FEZ</span>
                      <span>2026</span>
                    </div>
                    <div className="room-badge-lines">
                      <div className="room-fit-type" data-room-fit>
                        <span className="ed-display">CS &amp; AI</span>
                      </div>
                      <div className="room-fit-type" data-room-fit>
                        <span className="ed-display">ENGINEER</span>
                      </div>
                    </div>
                  </div>
                  <div className="room-tile room-tile--gold room-tile--badge">
                    <div className="room-tile-caption ed-mono">
                      <span>STATUS</span>
                      <span>2026</span>
                    </div>
                    <div className="room-badge-lines">
                      <div className="room-fit-type" data-room-fit>
                        <span className="ed-display">OPEN TO</span>
                      </div>
                      <div className="room-fit-type" data-room-fit>
                        <span className="ed-display">AI ROLES</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="room-tile room-tile--paper">
                  <div className="room-tile-caption ed-mono">
                    <span>SKIKRI HASSANE</span>
                    <span>CH. 01</span>
                  </div>
                  <div className="room-right-copy">
                    <div className="room-fit-type" data-room-fit>
                      <span className="ed-display">BUILD</span>
                    </div>
                    <div className="room-fit-type room-fit-type--gold" data-room-fit>
                      <span className="ed-display">SMART</span>
                    </div>
                    <div className="room-fit-type" data-room-fit>
                      <span className="ed-display">SHIP</span>
                    </div>
                  </div>
                  <img
                    src={portraitGradSrc}
                    alt="Skikri Hassane ENSA Fez 2026 graduation portrait"
                    className="room-right__portrait"
                    decoding="async"
                  />
                </div>
              </div>
            </div>

            {/* FLOOR: 4 Monumental Perspective Strips */}
            <div className="room-wall room-wall--floor" aria-hidden="true">
              <div className="room-bands">
                <div className="room-band room-band--gold" data-room-band>
                  <span className="ed-display">PRODUCTION RAG &amp; REACT AGENTS</span>
                </div>
                <div className="room-band room-band--paper" data-room-band>
                  <span className="ed-display">COMPUTER VISION &amp; DEEP LEARNING</span>
                </div>
                <div className="room-band room-band--paper-2" data-room-band>
                  <span className="ed-display">FASTAPI · PYTORCH · LANGCHAIN · DOCKER</span>
                </div>
                <div className="room-band room-band--obsidian-gold" data-room-band>
                  <span className="ed-display">SYSTEMS THAT FIND STRUCTURE IN NOISE</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* LAYER 2: Sleek Editorial Bottom HUD Bar (Interactive CTAs + Live Panorama Telemetry) */}
        <div className="room-hud">
          <div className="room-hud__meta ed-mono">
            <span className="ed-asterisk" />
            <span>FEZ, MOROCCO · ENSA FEZ · 2026</span>
          </div>

          <div className="room-hud__center ed-mono" aria-live="polite">
            {inOrbit ? (
              <span className="room-hud__telemetry">
                <span className="room-hud__dot" aria-hidden="true" />
                <span className="ed-dot room-hud__idx">
                  {activeMeta.id} / 0{CARD_COUNT}
                </span>
                <span className="room-hud__sep" aria-hidden="true" />
                <span>{activeMeta.title}</span>
              </span>
            ) : (
              <span className="room-hud__scroll">↓ SCROLL TO ENTER &amp; ORBIT</span>
            )}
          </div>

          <div className="room-hud__actions">
            <a href="#work" className="room-btn room-btn--gold ed-mono">
              EXPLORE WORK ↓
            </a>
            <a href="#contact" className="room-btn room-btn--ghost ed-mono">
              DROP A LINE ↗
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
