import React, { useEffect, useRef } from 'react';
import { CERTIFICATIONS } from '../../data/portfolio-data';
import { useScrollVelocity } from '../../hooks/useScrollVelocity';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useReveal } from '../../hooks/useReveal';
import './CertificationsMarquee.css';

/**
 * Certifications as a photographic plate archive.
 *
 * Before digital sensors, observations were catalogued as glass plates in
 * numbered sleeves. That is the right frame for a certification list: dated,
 * issued, filed. Each entry gets a catalog designation and a plate-edge
 * treatment instead of the scroll emoji it had.
 *
 * The two rows counter-scroll, and their speed answers to yours: scroll
 * faster and the archive runs faster; scroll up and it reverses.
 */

/** Baseline drift, px per frame, when the page is still. */
const IDLE_SPEED = 0.35;

interface RowProps {
  items: typeof CERTIFICATIONS;
  direction: 1 | -1;
  offset: number;
}

const PlateRow: React.FC<RowProps> = ({ items, direction, offset }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const velocity = useScrollVelocity();
  const prefersReducedMotion = usePrefersReducedMotion();
  const pausedRef = useRef(false);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const track = trackRef.current;
    if (!track) return;

    // The track holds two copies; one copy's width is the wrap point.
    let x = 0;
    let raf = 0;

    const step = () => {
      if (!pausedRef.current) {
        const half = track.scrollWidth / 2;
        // Scroll velocity adds to the idle drift, and can overpower it
        // entirely — which is what makes the row reverse on scroll-up.
        const speed = (IDLE_SPEED + velocity.current * 0.9) * direction;
        x -= speed;
        // Wrap without a seam: the second copy takes over exactly.
        if (half > 0) x = ((x % half) + half) % half;
        track.style.transform = `translate3d(${-x}px, 0, 0)`;
      }
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [direction, velocity, prefersReducedMotion]);

  return (
    <div
      className="plate-row"
      onMouseEnter={() => { pausedRef.current = true; }}
      onMouseLeave={() => { pausedRef.current = false; }}
    >
      <div ref={trackRef} className="plate-track">
        {[...items, ...items].map((cert, idx) => {
          const n = (idx % items.length) + 1 + offset;
          return (
            <article
              key={`${cert.id}-${idx}`}
              className="plate"
              // The duplicate copy is decorative — hide it from the a11y tree.
              aria-hidden={idx >= items.length ? 'true' : undefined}
            >
              <div className="plate-edge" aria-hidden="true" />
              <div className="plate-body">
                <span className="chart-label plate-designation">
                  PL-{String(n).padStart(3, '0')}
                </span>
                <h3 className="plate-title">{cert.title}</h3>
                <span className="chart-label plate-issuer">{cert.issuer}</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

export const CertificationsMarquee: React.FC = () => {
  const titleRef = useReveal<HTMLHeadingElement>();
  const row1 = CERTIFICATIONS.slice(0, 4);
  const row2 = CERTIFICATIONS.slice(4);

  return (
    <section className="certs-section" id="certifications" data-section="certifications">
      <header className="certs-header">
        <p className="chart-label certs-designation">
          Archive · {CERTIFICATIONS.length} plates · verified
        </p>
        <h2 ref={titleRef} className="certs-title reveal-mask">
          Filed and <em>catalogued</em>.
        </h2>
      </header>

      <div className="certs-archive">
        <PlateRow items={row1} direction={1} offset={0} />
        <PlateRow items={row2} direction={-1} offset={row1.length} />
      </div>
    </section>
  );
};

export default CertificationsMarquee;
