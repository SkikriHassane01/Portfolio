import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PERSONAL } from '../../data/portfolio-data';
import './EditorialFooter.css';

gsap.registerPlugin(ScrollTrigger);

export const EditorialFooter: React.FC = () => {
  const year = new Date().getFullYear();

  const marqueeRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const firstGroupRef = useRef<HTMLDivElement>(null);
  const [groupCount, setGroupCount] = useState(3);

  // Port of tovmach.com inline_28.js:
  // Scroll-velocity-reactive GSAP ticker marquee with direction flip, damped inertia (v *= 0.93),
  // IntersectionObserver offscreen pause, ResizeObserver clone sizing, and reduced-motion safety.
  useEffect(() => {
    const marquee = marqueeRef.current;
    const track = trackRef.current;
    const firstGroup = firstGroupRef.current;
    if (!marquee || !track || !firstGroup) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const setX = gsap.quickSetter(track, 'x', 'px');

    let groupWidth = 0;
    let x = 0;
    let velocity = 0;
    let direction = 1;
    let isVisible = false;
    let tickerActive = false;

    const measure = () => {
      if (mq.matches) {
        groupWidth = 0;
        return;
      }
      const w = firstGroup.getBoundingClientRect().width;
      if (!w) return;
      groupWidth = w;
      const needed = Math.max(2, Math.ceil(marquee.clientWidth / w) + 2);
      setGroupCount((prev) => (prev === needed ? prev : needed));
    };

    const tick = (_time: number, deltaTime: number) => {
      if (!isVisible || !groupWidth) return;
      const dt = Math.min(deltaTime, 50);
      x -= (70 * (1 + velocity) * direction * dt) / 1000;
      x = ((x % groupWidth) - groupWidth) % groupWidth;
      setX(x);
      velocity *= Math.pow(0.93, dt / 16.6667);
      if (velocity < 0.0005) velocity = 0;
    };

    const syncTicker = () => {
      const shouldRun = isVisible && !document.hidden && !mq.matches;
      if (shouldRun && !tickerActive) {
        tickerActive = true;
        gsap.ticker.add(tick);
      } else if (!shouldRun && tickerActive) {
        tickerActive = false;
        gsap.ticker.remove(tick);
      }
    };

    const st = ScrollTrigger.create({
      trigger: marquee,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        if (mq.matches) return;
        velocity = Math.min(8, Math.abs(self.getVelocity()) / 250);
        if (self.direction !== 0) direction = self.direction;
      },
    });

    const io = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      syncTicker();
    });
    io.observe(marquee);

    const ro = new ResizeObserver(measure);
    ro.observe(marquee);
    ro.observe(firstGroup);

    const onReducedChange = () => {
      if (mq.matches) {
        if (tickerActive) {
          tickerActive = false;
          gsap.ticker.remove(tick);
        }
        gsap.set(track, { clearProps: 'transform' });
        x = 0;
        velocity = 0;
      } else {
        measure();
        syncTicker();
      }
    };

    document.addEventListener('visibilitychange', syncTicker);
    mq.addEventListener('change', onReducedChange);
    document.fonts?.ready.then(measure);

    measure();
    syncTicker();

    return () => {
      if (tickerActive) gsap.ticker.remove(tick);
      st.kill();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', syncTicker);
      mq.removeEventListener('change', onReducedChange);
      gsap.set(track, { clearProps: 'transform' });
    };
  }, []);

  return (
    <footer id="footer" className="ed-footer" data-section-name="Footer">
      {/* Scroll-Velocity-Reactive GSAP Kinetic Marquee (Exact tovmach.com inline_28.js) */}
      <div ref={marqueeRef} className="ed-footer__marquee" aria-hidden="true">
        <div ref={trackRef} className="ed-footer__track">
          {Array.from({ length: groupCount }, (_, dup) => (
            <div
              key={dup}
              ref={dup === 0 ? firstGroupRef : undefined}
              className="ed-footer__group"
            >
              <span className="ed-footer__word ed-display">SKIKRI HASSANE</span>
              <span className="ed-footer__star ed-asterisk" />
              <span className="ed-footer__word ed-footer__word--outline ed-display">
                LET&apos;S BUILD
              </span>
              <span className="ed-footer__star ed-asterisk" />
              <span className="ed-footer__word ed-display">AI &amp; ML SYSTEMS</span>
              <span className="ed-footer__star ed-asterisk" />
              <span className="ed-footer__word ed-footer__word--outline ed-display">
                OPEN FOR 2026
              </span>
              <span className="ed-footer__star ed-asterisk" />
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Architectural Bar */}
      <div className="ed-footer__bar ed-container">
        <nav className="ed-footer__links ed-mono" aria-label="Footer navigation">
          <a href="#testimonials">EXPERIENCE</a>
          <a href="#work">WORK</a>
          <a href="#pricing">CAPABILITIES</a>
          <a href="#process">PROCESS</a>
          <a href="#recognition">RECOGNITION</a>
          <a href="#contact">CONTACT</a>
        </nav>

        <div className="ed-footer__right ed-mono">
          <a href={PERSONAL.githubUrl} target="_blank" rel="noreferrer">GITHUB ↗</a>
          <a href={PERSONAL.linkedinUrl} target="_blank" rel="noreferrer">LINKEDIN ↗</a>
          <a href={`mailto:${PERSONAL.email}`}>EMAIL ↗</a>
          <span className="ed-footer__copy">© {year} SKIKRI HASSANE · FEZ, MA</span>
        </div>
      </div>
    </footer>
  );
};
