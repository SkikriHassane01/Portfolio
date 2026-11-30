import React, { useEffect, useRef } from 'react';
import { CERTIFICATIONS, type Certification } from '../../data/portfolio-data';
import { useScrollVelocity } from '../../hooks/useScrollVelocity';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useReveal } from '../../hooks/useReveal';
import './CertificationsMarquee.css';

/** Baseline drift, px per frame, when the page is still. */
const IDLE_SPEED = 0.35;

interface RowProps {
  items: Certification[];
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

    let x = 0;
    let raf = 0;

    const step = () => {
      if (!pausedRef.current) {
        const half = track.scrollWidth / 2;
        const speed = (IDLE_SPEED + velocity.current * 0.9) * direction;
        x -= speed;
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
          const isDuplicate = idx >= items.length;
          const cardContent = (
            <>
              <div className="plate-edge" aria-hidden="true" />
              <div className="plate-body">
                <div className="plate-top-row">
                  <span className="chart-label plate-designation">
                    PL-{String(n).padStart(3, '0')}
                  </span>
                  {cert.verificationLink && (
                    <span className="chart-label plate-verify">Verify ↗</span>
                  )}
                </div>
                <h3 className="plate-title">{cert.title}</h3>
                <div className="plate-bottom-row">
                  <span className="chart-label plate-issuer">{cert.issuer}</span>
                  {cert.date && <span className="chart-label plate-date">{cert.date}</span>}
                </div>
              </div>
            </>
          );

          if (cert.verificationLink) {
            return (
              <a
                key={`${cert.id}-${idx}`}
                href={cert.verificationLink}
                target="_blank"
                rel="noopener noreferrer"
                className="plate plate-link"
                aria-hidden={isDuplicate ? 'true' : undefined}
                tabIndex={isDuplicate ? -1 : undefined}
              >
                {cardContent}
              </a>
            );
          }

          return (
            <article
              key={`${cert.id}-${idx}`}
              className="plate"
              aria-hidden={isDuplicate ? 'true' : undefined}
            >
              {cardContent}
            </article>
          );
        })}
      </div>
    </div>
  );
};

export const CertificationsMarquee: React.FC = () => {
  const titleRef = useReveal<HTMLHeadingElement>();
  const splitAt = Math.ceil(CERTIFICATIONS.length / 2);
  const row1 = CERTIFICATIONS.slice(0, splitAt);
  const row2 = CERTIFICATIONS.slice(splitAt);

  return (
    <section className="certs-section" id="certifications" data-section="certifications">
      <header className="certs-header">
        <p className="chart-label certs-designation">
          CHART V · ARCHIVE · {CERTIFICATIONS.length} PLATES · VERIFIED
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
