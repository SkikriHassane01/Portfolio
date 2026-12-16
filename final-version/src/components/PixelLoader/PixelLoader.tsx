import React, { useEffect, useState } from 'react';
import './PixelLoader.css';

interface PixelLoaderProps {
  onDone: () => void;
}

export const PixelLoader: React.FC<PixelLoaderProps> = ({ onDone }) => {
  const [pct, setPct] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-page-loading', 'true');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      document.documentElement.removeAttribute('data-page-loading');
      onDone();
      return;
    }

    let raf = 0;
    const start = performance.now();
    const duration = 420; // Blazing fast — never stalls the user

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setPct(Math.round(eased * 100));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setLeaving(true);
        window.setTimeout(() => {
          document.documentElement.removeAttribute('data-page-loading');
          onDone();
        }, 560);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.removeAttribute('data-page-loading');
    };
  }, [onDone]);

  return (
    <div
      className={`pixel-loader ${leaving ? 'is-leaving' : ''}`}
      role="status"
      aria-label="Loading portfolio"
    >
      <div className="pixel-loader__inner">
        <div className="pixel-loader__grid" aria-hidden="true">
          <span className="pixel-loader__cell" />
          <span className="pixel-loader__cell" />
          <span className="pixel-loader__cell" />
          <span className="pixel-loader__cell" />
          <span className="pixel-loader__cell is-accent" />
          <span className="pixel-loader__cell" />
          <span className="pixel-loader__cell" />
          <span className="pixel-loader__cell" />
          <span className="pixel-loader__cell" />
        </div>
        <div className="pixel-loader__meta">
          <span className="pixel-loader__brand ed-mono">SKIKRI HASSANE</span>
          <span className="pixel-loader__pct ed-dot">
            {String(pct).padStart(3, '0')}%
          </span>
        </div>
      </div>
    </div>
  );
};
