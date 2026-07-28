import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SKILLS, EXPERIENCES } from '../../data/portfolio-data';
import { computeSkillUsage } from '../../hooks/useSkillUsage';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useReveal } from '../../hooks/useReveal';
import { WaveVisualizerCanvas } from './WaveVisualizerCanvas';
import './SkillsGrid.css';

const usage = computeSkillUsage(SKILLS, EXPERIENCES);
const usageMap = new Map(usage.map((u) => [`${u.categoryId}:${u.skill}`, u]));

export const SkillsGrid: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeftState, setScrollLeftState] = useState(0);

  const prefersReducedMotion = usePrefersReducedMotion();
  const titleRef = useReveal<HTMLHeadingElement>();
  const trackRef = useRef<HTMLDivElement>(null);
  const autoPlayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const activeCategory = SKILLS[activeIndex];

  // Auto-play 5-second interval
  useEffect(() => {
    if (prefersReducedMotion || isPaused || isDragging) return;

    autoPlayTimerRef.current = setInterval(() => {
      setActiveIndex((prevIndex) => (prevIndex + 1) % SKILLS.length);
    }, 5000);

    return () => {
      if (autoPlayTimerRef.current) {
        clearInterval(autoPlayTimerRef.current);
      }
    };
  }, [isPaused, isDragging, prefersReducedMotion]);

  // Scroll active card into view smoothly
  useEffect(() => {
    if (!trackRef.current) return;
    const cardEl = trackRef.current.children[activeIndex] as HTMLElement;
    if (cardEl) {
      const track = trackRef.current;
      const cardOffsetLeft = cardEl.offsetLeft;
      const cardWidth = cardEl.clientWidth;
      const trackWidth = track.clientWidth;
      const targetScroll = cardOffsetLeft - trackWidth / 2 + cardWidth / 2;

      track.scrollTo({
        left: targetScroll,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  }, [activeIndex, prefersReducedMotion]);

  // Drag controls
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!trackRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - trackRef.current.offsetLeft);
    setScrollLeftState(trackRef.current.scrollLeft);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
    setIsPaused(false);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !trackRef.current) return;
    e.preventDefault();
    const x = e.pageX - trackRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    trackRef.current.scrollLeft = scrollLeftState - walk;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!trackRef.current) return;
    setIsDragging(true);
    setStartX(e.touches[0].pageX - trackRef.current.offsetLeft);
    setScrollLeftState(trackRef.current.scrollLeft);
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || !trackRef.current) return;
    const x = e.touches[0].pageX - trackRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    trackRef.current.scrollLeft = scrollLeftState - walk;
  };

  const handleSelectCard = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  return (
    <section className="skills-grid-section" id="skills" data-section="skills">
      <header className="skills-grid-header">
        <p className="chart-label skills-grid-designation">
          CHART II · TECHNICAL TOOLKIT · {SKILLS.length} DOMAINS
        </p>
        <h2 ref={titleRef} className="skills-grid-title reveal-mask">
          The stack, <em>visualized</em>.
        </h2>
        <p className="skills-grid-note">
          Explore technical domains, tool usage metrics, and live signal waves.
        </p>
      </header>

      {/* Main Showcase Stage with Animated Wave Canvas */}
      <div
        className="schema-showcase-stage"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <WaveVisualizerCanvas className="schema-stage-canvas" />

        <div className="schema-stage-overlay">
          <div className="schema-stage-header">
            <div className="schema-stage-badge">
              <span className="schema-stage-icon">{activeCategory.icon}</span>
              <span className="schema-stage-domain">{activeCategory.name}</span>
            </div>
            <div className="schema-stage-status">
              <span className="live-signal-pulse"></span>
              <span className="live-signal-label">WAVE HARMONICS</span>
            </div>
          </div>

          <div className="schema-stage-body">
            <div className="schema-stage-chips">
              {activeCategory.items.map((skill) => {
                const u = usageMap.get(`${activeCategory.id}:${skill}`);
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

          <div className="schema-stage-footer">
            <span className="schema-meta-count">
              {String(activeCategory.items.length).padStart(2, '0')} ACTIVE TOOLS
            </span>
            <div className="schema-carousel-nav">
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
          </div>
        </div>
      </div>

      {/* Horizontal Scrollable Carousel Cards Track */}
      <div
        ref={trackRef}
        className={`skills-carousel-track${isDragging ? ' is-dragging' : ''}`}
        onMouseDown={handleMouseDown}
        onMouseLeave={handleMouseLeave}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMouseMove}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchMove={handleTouchMove}
        onMouseEnter={() => setIsPaused(true)}
      >
        {SKILLS.map((cat, index) => {
          const isActive = index === activeIndex;
          const count = cat.items.length;

          return (
            <article
              key={cat.id}
              className={[
                'schema-card-item',
                `domain-${cat.id}`,
                isActive ? 'is-active' : '',
                prefersReducedMotion ? 'reduced-motion' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              role="button"
              tabIndex={0}
              aria-selected={isActive}
              aria-label={`${cat.name} — ${count} skills`}
              onClick={() => handleSelectCard(index)}
              onFocus={() => {
                setIsPaused(true);
                handleSelectCard(index);
              }}
              onBlur={() => setIsPaused(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSelectCard(index);
                }
              }}
            >
              <div className="schema-card-inner">
                <div className="schema-card-glow" />
                <div className="schema-card-top">
                  <div className="schema-card-icon-ring">
                    <span className="schema-card-emoji" role="img" aria-hidden="true">
                      {cat.icon}
                    </span>
                  </div>
                  <span className="schema-card-count">
                    {String(count).padStart(2, '0')} SKILLS
                  </span>
                </div>
                <h3 className="schema-card-title">{cat.name}</h3>
                <div className="schema-card-chips-preview">
                  {cat.items.slice(0, 3).map((skill) => (
                    <span key={skill} className="schema-mini-pill">
                      {skill}
                    </span>
                  ))}
                  {cat.items.length > 3 && (
                    <span className="schema-mini-pill schema-mini-more">
                      +{cat.items.length - 3}
                    </span>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default SkillsGrid;
