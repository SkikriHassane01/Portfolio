import React, {
  useRef,
  useEffect,
  useState,
} from 'react';
import ReactDOM from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type { FrameStore } from '../../hooks/useFramePreloader';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useMagneticButton } from '../../hooks/useMagneticButton';
import { LottieMark } from '../LottieMark/LottieMark';
import './FrameScrubber.css';

gsap.registerPlugin(ScrollTrigger);

/** Source frames are 1280x720 — rendering past this only upscales harder. */
const MAX_DPR = 1.75;

interface FrameScrubberProps {
  theme: 'dark' | 'light';
  frames: FrameStore;
}

export const FrameScrubber: React.FC<FrameScrubberProps> = ({ theme, frames }) => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const reducedMotionRef = useRef(prefersReducedMotion);
  reducedMotionRef.current = prefersReducedMotion;

  // Magnetic pull on the primary CTA — the one place on the hero the cursor
  // is meant to end up.
  const heroCta = useMagneticButton<HTMLAnchorElement>(0.28);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const ctxRef       = useRef<CanvasRenderingContext2D | null>(null);
  const triggerRef   = useRef<ScrollTrigger | null>(null);
  const lenisRef     = useRef<Lenis | null>(null);

  const [showCVPreview, setShowCVPreview] = useState(false);
  const previewTimeoutRef = useRef<number | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const handleButtonMouseEnter = () => {
    if (previewTimeoutRef.current) window.clearTimeout(previewTimeoutRef.current);
    setShowCVPreview(true);
  };

  const handleButtonMouseLeave = () => {
    previewTimeoutRef.current = window.setTimeout(() => {
      setShowCVPreview(false);
    }, 400);
  };

  const handlePreviewMouseEnter = () => {
    if (previewTimeoutRef.current) window.clearTimeout(previewTimeoutRef.current);
    setShowCVPreview(true);
  };

  const handlePreviewMouseLeave = () => {
    setShowCVPreview(false);
  };

  // Use refs for values that the draw function needs to read —
  // this avoids stale closures in GSAP callbacks
  const themeRef  = useRef(theme);
  const framesRef = useRef(frames);
  const lastKey   = useRef(''); // tracks "theme:index" to avoid redundant draws

  // Keep refs in sync with props
  themeRef.current  = theme;
  framesRef.current = frames;

  // ── Draw function (reads from refs, never stale) ────────────
  function drawFrame(index: number) {
    const ctx    = ctxRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;

    const currentTheme  = themeRef.current;
    const currentFrames = framesRef.current;
    const activeFrames  = currentTheme === 'dark' ? currentFrames.dark : currentFrames.light;
    const clampedIndex  = Math.max(0, Math.min(index, activeFrames.length - 1));

    // Frames stream in, so the exact one asked for may not have arrived.
    // Search outward for the nearest loaded frame rather than dropping the
    // draw — that keeps scrubbing continuous during loading.
    let drawIndex = clampedIndex;
    if (!activeFrames[drawIndex]) {
      let found = -1;
      for (let d = 1; d < activeFrames.length; d++) {
        if (activeFrames[clampedIndex - d]) { found = clampedIndex - d; break; }
        if (activeFrames[clampedIndex + d]) { found = clampedIndex + d; break; }
      }
      if (found === -1) return; // nothing loaded yet
      drawIndex = found;
    }

    // Deduplicate: skip if same theme + same index already drawn
    const key = `${currentTheme}:${drawIndex}`;
    if (key === lastKey.current) return;
    lastKey.current = key;

    const img = activeFrames[drawIndex];
    if (!img) return;

    const cw = canvas.width;
    const ch = canvas.height;

    // Cover-fit crop
    const srcAspect = img.naturalWidth / img.naturalHeight;
    const dstAspect = cw / ch;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;

    if (srcAspect > dstAspect) {
      sw = img.naturalHeight * dstAspect;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / dstAspect;
      sy = (img.naturalHeight - sh) / 2;
    }

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
  }

  // ── Master setup (runs once on mount) ───────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // 1. Size canvas. DPR is capped at 1.75 — the source frames are 1280x720,
    // so rendering beyond that just upscales harder for no visual gain.
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width  = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctxRef.current = ctx;
    }

    // 2. Initialize Lenis, driven by GSAP's ticker.
    // Reduced motion: skip smooth scrolling entirely and let the browser
    // scroll natively — the scrub still works, it just isn't eased.
    const lenis = new Lenis({
      duration:        1.4,
      easing:          (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel:     !reducedMotionRef.current,
      wheelMultiplier: 0.8,
    });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    // NOTE: no ScrollTrigger.scrollerProxy here, deliberately.
    // Lenis in its default mode scrolls the real window rather than
    // transforming a wrapper, so window.scrollY is already correct and
    // `lenis.on('scroll', ScrollTrigger.update)` above is the whole
    // integration. Adding a proxy made ScrollTrigger measure against a
    // second, disagreeing source and broke every pinned section — the
    // pin-spacer reserved its height but the section scrolled straight past.

    const tickerCallback = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCallback);
    gsap.ticker.lagSmoothing(0);

    // 3. Build a single, high-performance ScrollTrigger
    // This updates canvas frames and overlay opacities directly based on progress,
    // avoiding the timeline recreation bugs during theme changes.
    const trigger = ScrollTrigger.create({
      trigger:   containerRef.current,
      start:     'top top',
      end:       'bottom bottom',
      scrub:     true,
      onUpdate(self) {
        const progress = self.progress;
        
        // A. Draw canvas frame
        const currentTheme = themeRef.current;
        const currentFrames = framesRef.current;
        const activeFrames = currentTheme === 'dark' ? currentFrames.dark : currentFrames.light;
        const frameIndex = Math.round(progress * (activeFrames.length - 1));
        drawFrame(frameIndex);

        // B. Animate Hero overlays (stays visible longer: fades from 30% to 45% progress)
        let heroOpacity = 1;
        let heroY = 0;
        if (progress > 0.3) {
          if (progress >= 0.45) {
            heroOpacity = 0;
            heroY = -40;
          } else {
            const p = (progress - 0.3) / 0.15;
            heroOpacity = 1 - p;
            heroY = -40 * p;
          }
        }
        gsap.set('.hero-content, .hero-vignette', { opacity: heroOpacity, y: heroY });

        // C. Animate Footer overlays (fades in earlier: from 60% to 75% progress)
        let footerOpacity = 0;
        let footerY = 40;
        if (progress > 0.6) {
          if (progress >= 0.75) {
            footerOpacity = 1;
            footerY = 0;
          } else {
            const p = (progress - 0.6) / 0.15;
            footerOpacity = p;
            footerY = 40 * (1 - p);
          }
        }
        gsap.set('.footer-content, .footer-vignette', { opacity: footerOpacity, y: footerY });
      }
    });
    triggerRef.current = trigger;

    // Force initial render of the active frame and overlays
    trigger.update();

    // 4. Resize handler
    const onResize = () => {
      const c = canvasRef.current;
      if (!c) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      c.width  = window.innerWidth * dpr;
      c.height = window.innerHeight * dpr;
      const resizeCtx = c.getContext('2d', { alpha: false });
      if (resizeCtx) {
        resizeCtx.imageSmoothingEnabled = true;
        resizeCtx.imageSmoothingQuality = 'high';
        ctxRef.current = resizeCtx;
      }
      lastKey.current = ''; // force redraw
      if (triggerRef.current) {
        triggerRef.current.update();
      }
      ScrollTrigger.refresh();
    };
    window.addEventListener('resize', onResize);

    // 5. Cleanup
    return () => {
      window.removeEventListener('resize', onResize);
      if (triggerRef.current) triggerRef.current.kill();
      gsap.ticker.remove(tickerCallback);
      gsap.ticker.lagSmoothing(120, 15);
      lenis.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Handle theme changes (Instant Redraw, No scroll desync) ──
  useEffect(() => {
    if (!triggerRef.current) return;

    // Redraw the new theme's frame immediately at the current progress position
    const progress = triggerRef.current.progress ?? 0;
    const activeFrames = theme === 'dark' ? frames.dark : frames.light;
    const frameIndex = Math.round(progress * (activeFrames.length - 1));
    
    lastKey.current = ''; // force redraw
    drawFrame(frameIndex);
    
    // Sync ScrollTrigger state immediately
    triggerRef.current.update();
    
    // Let the DOM repaint and settle first, then resize Lenis and refresh ScrollTrigger
    const timer = setTimeout(() => {
      if (lenisRef.current) {
        lenisRef.current.resize();
      }
      ScrollTrigger.refresh();
    }, 50);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);

  // Prevent wheel/scroll event leakage to Lenis when hovering/scrolling inside the CV preview modal
  // using a capture-phase listener to intercept the event before it bubbles to Lenis's window handler.
  // This avoids altering body overflow or pausing Lenis globally, preventing layout reflow loops.
  useEffect(() => {
    if (!showCVPreview) return;

    const handleWindowWheel = (e: Event) => {
      if (modalRef.current && modalRef.current.contains(e.target as Node)) {
        // Stop the scroll event from reaching Lenis, but allow normal scrolling inside the modal
        e.stopPropagation();
      }
    };

    window.addEventListener('wheel', handleWindowWheel, { capture: true });
    window.addEventListener('touchmove', handleWindowWheel, { capture: true });

    return () => {
      window.removeEventListener('wheel', handleWindowWheel, { capture: true });
      window.removeEventListener('touchmove', handleWindowWheel, { capture: true });
    };
  }, [showCVPreview]);

  return (
    <section
      ref={containerRef}
      className="scrubber-container"
      aria-label="Animated portfolio sequence"
    >
      <div className="scrubber-sticky-wrapper">
        <canvas
          ref={canvasRef}
          className="scrubber-canvas"
          aria-hidden="true"
        />

        {/* Film treatment over the 720p source — see FrameScrubber.css */}
        <div className="scrubber-filmvignette" aria-hidden="true" />
        <div className="scrubber-grain" aria-hidden="true" />

        {/* Background Vignettes behind text content to maximize legibility */}
        <div className="scrubber-vignette hero-vignette" />
        <div className="scrubber-vignette footer-vignette" />

        {/* Floating Hero Content Overlay (fades out on scroll) */}
        <div className="overlay-content hero-content">
          <div className="hero-subtitle">AI & MACHINE LEARNING ENGINEER</div>
          <h1 className="hero-title">Skikri<br />Hassane</h1>
          <p className="hero-desc">
            I build production-ready LLM pipelines, deep learning computer vision systems, and autonomous AI agents.
          </p>
          <div className="hero-actions">
            <a
              ref={heroCta.btnRef}
              onMouseMove={prefersReducedMotion ? undefined : heroCta.handleMouseMove}
              onMouseLeave={prefersReducedMotion ? undefined : heroCta.handleMouseLeave}
              href="mailto:hassaneskikri@gmail.com"
              className="btn btn-primary"
            >
              Get in touch <span className="btn-arrow">→</span>
            </a>
          </div>

          {/* Scroll cue. Renders the CSS indicator until a Lottie is supplied. */}
          <div className="hero-scroll-cue" aria-hidden="true">
            <LottieMark
              src="scroll.json"
              className="scroll-lottie"
              fallback={<span className="scroll-line" />}
              aria-hidden
            />
            <span className="chart-label scroll-word">Scroll</span>
          </div>
        </div>

        {/* Floating Footer Content Overlay (fades in near the end of scroll) */}
        <div className="overlay-content footer-content">
          <div className="section-tagline">
            <span>SELECTED PROOF</span>
            <span className="tagline-divider">—</span>
            <span>CAPABILITIES</span>
          </div>

          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-num">5</div>
              <div className="stat-label">AI & DATA INTERNSHIPS</div>
            </div>
            <div className="stat-item">
              <div className="stat-num">60+</div>
              <div className="stat-label">ML, CV & AGENT PROJECTS</div>
            </div>
          </div>

          <p className="footer-desc">
            Specialized in PyTorch, LangChain, FastAPI, and React. Experienced in deploying local LLMs and Stable Diffusion virtual try-on pipelines.
          </p>

          <div className="footer-actions">
            <a href="#contact" className="btn btn-primary">
              Get in touch <span className="btn-arrow">→</span>
            </a>
            <a
              href={`${import.meta.env.BASE_URL}Skikri_Hassane_CV.pdf`}
              download
              className="btn btn-secondary"
              onMouseEnter={handleButtonMouseEnter}
              onMouseLeave={handleButtonMouseLeave}
            >
              Download my CV
            </a>
          </div>

          {/* Portal: render outside overflow:hidden sticky wrapper */}
          {showCVPreview && ReactDOM.createPortal(
            <div
              ref={modalRef}
              className="cv-preview-floating glass"
              onMouseEnter={handlePreviewMouseEnter}
              onMouseLeave={handlePreviewMouseLeave}
            >
              <div className="cv-preview-header">
                <span className="cv-preview-title">CURRICULUM VITAE</span>
                <button
                  className="cv-preview-close"
                  onClick={() => setShowCVPreview(false)}
                >
                  CLOSE ✕
                </button>
              </div>
              <div className="cv-preview-body">
                <iframe
                  src={`${import.meta.env.BASE_URL}Skikri_Hassane_CV.pdf#toolbar=0&navpanes=0&scrollbar=1`}
                  title="Hassane Skikri CV Preview"
                  className="cv-iframe"
                />
              </div>
            </div>,
            document.body
          )}
        </div>
      </div>
    </section>
  );
};

export default FrameScrubber;
