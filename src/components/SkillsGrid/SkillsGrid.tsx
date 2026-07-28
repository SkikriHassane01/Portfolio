import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SKILLS, EXPERIENCES } from '../../data/portfolio-data';
import { computeSkillUsage } from '../../hooks/useSkillUsage';
import { useDebounce } from '../../hooks/useDebounce';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useReveal } from '../../hooks/useReveal';
import { WaveVisualizerCanvas } from './WaveVisualizerCanvas';
import './SkillsGrid.css';

interface CarouselConfig {
  visibleRange: number;
  cardWidth: number;
  cardStep: number;
}

const CAROUSEL_BREAKPOINTS: Array<{ minWidth: number } & CarouselConfig> = [
  { minWidth: 1400, visibleRange: 2, cardWidth: 360, cardStep: 400 },
  { minWidth: 900, visibleRange: 1, cardWidth: 360, cardStep: 410 },
  { minWidth: 600, visibleRange: 1, cardWidth: 290, cardStep: 310 },
  { minWidth: 0, visibleRange: 0, cardWidth: 300, cardStep: 0 },
];

function getCarouselConfig(width: number): CarouselConfig {
  const match = CAROUSEL_BREAKPOINTS.find((bp) => width >= bp.minWidth);
  return match ?? CAROUSEL_BREAKPOINTS[CAROUSEL_BREAKPOINTS.length - 1];
}

const usage = computeSkillUsage(SKILLS, EXPERIENCES);
const usageMap = new Map(usage.map((u) => [`${u.categoryId}:${u.skill}`, u]));

export const SkillsGrid: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [startX, setStartX] = useState(0);
  const [carouselConfig, setCarouselConfig] = useState<CarouselConfig>(() =>
    getCarouselConfig(typeof window !== 'undefined' ? window.innerWidth : 1200),
  );

  const prefersReducedMotion = usePrefersReducedMotion();
  const titleRef = useReveal<HTMLHeadingElement>();
  const viewportRef = useRef<HTMLDivElement>(null);
  const autoPlayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const N = SKILLS.length;

  // Responsive window resize listener debounced via existing useDebounce hook
  const handleResize = useCallback(() => {
    setCarouselConfig(getCarouselConfig(window.innerWidth));
  }, []);

  const debouncedResize = useDebounce(handleResize, 150);

  useEffect(() => {
    window.addEventListener('resize', debouncedResize);
    return () => window.removeEventListener('resize', debouncedResize);
  }, [debouncedResize]);

  // Auto-play 3-second interval
  useEffect(() => {
    if (prefersReducedMotion || isPaused || isDragging) return;

    autoPlayTimerRef.current = setInterval(() => {
      setActiveIndex((prevIndex) => (prevIndex + 1) % N);
    }, 3000);

    return () => {
      if (autoPlayTimerRef.current) {
        clearInterval(autoPlayTimerRef.current);
      }
    };
  }, [isPaused, isDragging, prefersReducedMotion, N]);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % N);
  }, [N]);

  const handleSelectCard = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  // Drag gesture handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setStartX(e.clientX);
    setDragOffset(0);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const delta = e.clientX - startX;
    setDragOffset(delta);
  };

  const handleMouseUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    const THRESHOLD = 80;
    if (dragOffset < -THRESHOLD) {
      setActiveIndex((prev) => (prev + 1) % N);
    } else if (dragOffset > THRESHOLD) {
      setActiveIndex((prev) => (prev - 1 + N) % N);
    }
    setDragOffset(0);
  };

  const handleMouseLeave = () => {
    if (isDragging) {
      setIsDragging(false);
      setDragOffset(0);
    }
    setIsPaused(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    setStartX(e.touches[0].clientX);
    setDragOffset(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    const delta = e.touches[0].clientX - startX;
    setDragOffset(delta);
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);
    const THRESHOLD = 60;
    if (dragOffset < -THRESHOLD) {
      setActiveIndex((prev) => (prev + 1) % N);
    } else if (dragOffset > THRESHOLD) {
      setActiveIndex((prev) => (prev - 1 + N) % N);
    }
    setDragOffset(0);
  };

  return (
    <section className="skills-grid-section" id="skills" data-section="skills">
      <header className="skills-grid-header">
        <p className="chart-label skills-grid-designation">
          CHART II · TECHNICAL TOOLKIT · {N} DOMAINS
        </p>
        <h2 ref={titleRef} className="skills-grid-title reveal-mask">
          The stack, <em>visualized</em>.
        </h2>
        <p className="skills-grid-note">
          Explore technical domains, tool usage metrics, and live signal waves.
        </p>
      </header>

      {/* Peek Carousel Viewport with Wave Canvas Background */}
      <div
        ref={viewportRef}
        className={`skills-peek-viewport${isDragging ? ' is-dragging' : ''}`}
        style={
          {
            '--card-width': `${carouselConfig.cardWidth}px`,
            '--card-step': `${carouselConfig.cardStep}px`,
          } as React.CSSProperties
        }
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={handleMouseLeave}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <WaveVisualizerCanvas className="peek-viewport-canvas" />

        <div className="peek-cards-container">
          {SKILLS.map((cat, idx) => {
            // Compute circular distance relative to activeIndex
            const offset = ((idx - activeIndex + N + Math.floor(N / 2)) % N) - Math.floor(N / 2);
            const absOffset = Math.abs(offset);
            const isCenter = offset === 0;
            const isVisible = absOffset <= carouselConfig.visibleRange;

            if (!isVisible) return null;

            return (
              <article
                key={cat.id}
                className={[
                  'peek-card',
                  `domain-${cat.id}`,
                  isCenter ? 'is-active' : 'is-peeking',
                  offset < 0 ? 'peek-left' : '',
                  offset > 0 ? 'peek-right' : '',
                  prefersReducedMotion ? 'reduced-motion' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={
                  {
                    '--offset': offset,
                    '--abs-offset': absOffset,
                    '--drag-px': `${dragOffset}px`,
                  } as React.CSSProperties
                }
                role="button"
                tabIndex={0}
                aria-selected={isCenter}
                aria-label={`${cat.name} — ${cat.items.length} skills`}
                onClick={() => {
                  if (!isCenter && !isDragging) {
                    handleSelectCard(idx);
                  }
                }}
                onFocus={() => {
                  setIsPaused(true);
                  handleSelectCard(idx);
                }}
                onBlur={() => setIsPaused(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectCard(idx);
                  }
                }}
              >
                {/* 1. Visual Box with Animated Grid & Wave Visualizer Header */}
                <div className="peek-card-visual">
                  <div className="visual-grid-bg" />
                  <div className="visual-icon-container">
                    <span className="visual-emoji" role="img" aria-hidden="true">
                      {cat.icon}
                    </span>
                  </div>
                  {/* Decorative glowing data connector lines */}
                  <svg className="visual-svg-connectors" viewBox="0 0 200 120" fill="none">
                    <path
                      d="M20 60 C 60 20, 140 100, 180 60"
                      stroke="rgba(168, 192, 232, 0.35)"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                    <path
                      d="M20 60 C 80 100, 120 20, 180 60"
                      stroke="rgba(232, 168, 124, 0.35)"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>

                {/* Card Divider Gradient */}
                <div className="peek-card-divider" />

                {/* 2-5. Card Main Info Content */}
                <div className="peek-card-body">
                  <span className="peek-card-badge">Skill Domain</span>
                  <h3 className="peek-card-title">{cat.name}</h3>
                  <p className="peek-card-description">{cat.description}</p>

                  <div className="peek-card-chips">
                    {cat.items.map((skill) => {
                      const u = usageMap.get(`${cat.id}:${skill}`);
                      const used = Boolean(u && u.usageCount > 0);
                      return (
                        <span
                          key={skill}
                          className={`schema-chip${used ? ' schema-chip-used' : ''}`}
                          title={used ? `Used at: ${u!.usedIn.join(', ')}` : undefined}
                        >
                          {skill}
                          {used && <span className="schema-chip-indicator" />}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* 6. Card Footer with Next Domain Trigger & Live Status */}
                <div className="peek-card-footer">
                  <button
                    type="button"
                    className="peek-card-next-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNext();
                    }}
                  >
                    <span>Next domain</span>
                    <svg className="next-arrow" viewBox="0 0 24 24" fill="none" width="14" height="14">
                      <path
                        d="M5 12H19M19 12L12 5M19 12L12 19"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>

                  <span className="peek-card-status">
                    <span className="live-signal-pulse" />
                    <span className="live-signal-label">
                      {String(cat.items.length).padStart(2, '0')} TOOLS
                    </span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Indicator Dots Below Viewport */}
      <div className="skills-carousel-dots">
        {SKILLS.map((cat, idx) => (
          <button
            key={cat.id}
            type="button"
            className={`carousel-dot${idx === activeIndex ? ' is-active' : ''}`}
            onClick={() => handleSelectCard(idx)}
            aria-label={`Go to ${cat.name}`}
          />
        ))}
      </div>
    </section>
  );
};

export default SkillsGrid;
