import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  SKILLS,
  EXPERIENCES,
  MASTERED_TOOLS,
  type ToolTier,
} from '../../data/portfolio-data';
import { ALL_PROJECTS } from '../../data/projects-archive';
import { computeSkillUsage } from '../../hooks/useSkillUsage';
import { useDebounce } from '../../hooks/useDebounce';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useReveal } from '../../hooks/useReveal';
import { SkillOrbit } from './SkillOrbit';
import { WaveVisualizerCanvas } from './WaveVisualizerCanvas';
import { getSkillIcon } from './skillIcons';
import './SkillsGrid.css';

gsap.registerPlugin(ScrollTrigger);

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

// Count how many projects in the archive reference each tool (exact or whole-word match)
const projectUsageCount = new Map<string, number>();
for (const tool of MASTERED_TOOLS) {
  const needle = tool.name.toLowerCase();
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wordRe = new RegExp(`(^|[^a-z0-9+#.])${escaped}([^a-z0-9+#.]|$)`, 'i');
  const count = ALL_PROJECTS.filter((p) =>
    p.techTags.some((tag) => {
      const t = tag.toLowerCase();
      if (needle.length <= 3) return t === needle;
      return t === needle || wordRe.test(t);
    }),
  ).length;
  projectUsageCount.set(`${tool.categoryId}:${tool.name}`, count);
}

type ViewMode = 'orbit' | 'matrix';

export const SkillsGrid: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('orbit');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [startX, setStartX] = useState(0);
  const [carouselConfig, setCarouselConfig] = useState<CarouselConfig>(() =>
    getCarouselConfig(typeof window !== 'undefined' ? window.innerWidth : 1200),
  );

  // Full Tool Matrix filters
  const [toolSearch, setToolSearch] = useState('');
  const [selectedDomain, setSelectedDomain] = useState<string>('all');
  const [selectedTier, setSelectedTier] = useState<'All' | ToolTier>('All');

  const prefersReducedMotion = usePrefersReducedMotion();
  const titleRef = useReveal<HTMLHeadingElement>();
  const viewportRef = useRef<HTMLDivElement>(null);
  const autoPlayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const N = SKILLS.length;

  // Refresh ScrollTrigger whenever section height changes between orbit/matrix or filter updates
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(id);
  }, [viewMode, selectedDomain, selectedTier, toolSearch]);

  // Responsive window resize listener debounced via existing useDebounce hook
  const handleResize = useCallback(() => {
    setCarouselConfig(getCarouselConfig(window.innerWidth));
  }, []);

  const debouncedResize = useDebounce(handleResize, 150);

  useEffect(() => {
    window.addEventListener('resize', debouncedResize);
    return () => window.removeEventListener('resize', debouncedResize);
  }, [debouncedResize]);

  // Auto-play 3-second interval in Orbit mode
  useEffect(() => {
    if (viewMode !== 'orbit' || prefersReducedMotion || isPaused || isDragging) return;

    autoPlayTimerRef.current = setInterval(() => {
      setActiveIndex((prevIndex) => (prevIndex + 1) % N);
    }, 3000);

    return () => {
      if (autoPlayTimerRef.current) {
        clearInterval(autoPlayTimerRef.current);
      }
    };
  }, [viewMode, isPaused, isDragging, prefersReducedMotion, N]);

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
    setDragOffset(e.clientX - startX);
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
    setDragOffset(e.touches[0].clientX - startX);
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

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    return MASTERED_TOOLS.filter((t) => {
      const matchesDomain = selectedDomain === 'all' || t.categoryId === selectedDomain;
      const matchesTier = selectedTier === 'All' || t.tier === selectedTier;
      const matchesSearch =
        q === '' ||
        t.name.toLowerCase().includes(q) ||
        t.categoryLabel.toLowerCase().includes(q);
      return matchesDomain && matchesTier && matchesSearch;
    });
  }, [toolSearch, selectedDomain, selectedTier]);

  return (
    <section className="skills-grid-section" id="skills" data-section="skills">
      <header className="skills-grid-header-row">
        <div className="skills-grid-header">
          <p className="chart-label skills-grid-designation">
            CHART II · TECHNICAL TOOLKIT · {N} DOMAINS · {MASTERED_TOOLS.length} TOOLS
          </p>
          <h2 ref={titleRef} className="skills-grid-title reveal-mask">
            The stack, <em>visualized</em>.
          </h2>
          <p className="skills-grid-note">
            Explore orbital domain constellations or inspect all {MASTERED_TOOLS.length} mastered languages, frameworks, and cloud tools.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="toolkit-mode-switch glass" role="tablist" aria-label="Toolkit view mode">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'orbit'}
            className={`toolkit-mode-btn${viewMode === 'orbit' ? ' is-active' : ''}`}
            onClick={() => setViewMode('orbit')}
          >
            Orbital View
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'matrix'}
            className={`toolkit-mode-btn${viewMode === 'matrix' ? ' is-active' : ''}`}
            onClick={() => setViewMode('matrix')}
          >
            All Tools ({MASTERED_TOOLS.length})
          </button>
        </div>
      </header>

      {viewMode === 'orbit' ? (
        <>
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
                    aria-label={`${cat.name} — ${cat.items.length} tools`}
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
                    <div className="peek-card-visual">
                      <SkillOrbit
                        category={cat}
                        usageMap={usageMap}
                        prefersReducedMotion={prefersReducedMotion}
                      />
                    </div>

                    <div className="peek-card-divider" />

                    <div className="peek-card-body">
                      <span className="peek-card-badge">Skill Domain</span>
                      <h3 className="peek-card-title">{cat.name}</h3>
                      <p className="peek-card-description">{cat.description}</p>
                    </div>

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

                      <button
                        type="button"
                        className="peek-card-status peek-card-status-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDomain(cat.id);
                          setViewMode('matrix');
                        }}
                        title={`Inspect all ${cat.items.length} tools in ${cat.name}`}
                      >
                        <span className="live-signal-pulse" />
                        <span className="live-signal-label">
                          {String(cat.items.length).padStart(2, '0')} TOOLS ↗
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="skills-orbit-footer">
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
            <button
              type="button"
              className="toolkit-expand-link chart-label"
              onClick={() => {
                setSelectedDomain('all');
                setViewMode('matrix');
              }}
            >
              Inspect all {MASTERED_TOOLS.length} mastered tools &amp; proficiency levels →
            </button>
          </div>
        </>
      ) : (
        /* ── Full Mastered Tools Matrix ─────────────────────── */
        <div className="tools-matrix-panel glass">
          <div className="tools-matrix-controls">
            <div className="tools-search-wrap">
              <input
                type="text"
                value={toolSearch}
                onChange={(e) => setToolSearch(e.target.value)}
                placeholder="Filter tools (e.g. PyTorch, FastAPI, Docker, SQL...)"
                className="tools-search-input"
                aria-label="Filter mastered tools"
              />
              {toolSearch && (
                <button
                  type="button"
                  className="tools-search-clear"
                  onClick={() => setToolSearch('')}
                  aria-label="Clear tool search"
                >
                  ×
                </button>
              )}
            </div>

            <div className="tools-tier-pills" role="group" aria-label="Filter by proficiency tier">
              {(['All', 'Mastery', 'Advanced', 'Working'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  className={`tools-tier-btn chart-label${selectedTier === tier ? ' is-active' : ''}`}
                  onClick={() => setSelectedTier(tier)}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          <div className="tools-domain-tabs" role="tablist" aria-label="Filter tools by domain">
            <button
              type="button"
              role="tab"
              aria-selected={selectedDomain === 'all'}
              className={`tools-domain-chip${selectedDomain === 'all' ? ' is-active' : ''}`}
              onClick={() => setSelectedDomain('all')}
            >
              All ({MASTERED_TOOLS.length})
            </button>
            {SKILLS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedDomain === cat.id}
                className={`tools-domain-chip${selectedDomain === cat.id ? ' is-active' : ''}`}
                onClick={() => setSelectedDomain(cat.id)}
              >
                <span aria-hidden="true">{cat.icon}</span>
                <span>{cat.name}</span>
                <span className="chip-count">{cat.items.length}</span>
              </button>
            ))}
          </div>

          <div className="tools-matrix-meta chart-label">
            <span>Showing {filteredTools.length} of {MASTERED_TOOLS.length} tools</span>
            {(toolSearch || selectedDomain !== 'all' || selectedTier !== 'All') && (
              <button
                type="button"
                className="tools-reset-btn chart-label"
                onClick={() => {
                  setToolSearch('');
                  setSelectedDomain('all');
                  setSelectedTier('All');
                }}
              >
                Reset filters
              </button>
            )}
          </div>

          {filteredTools.length > 0 ? (
            <div className="tools-matrix-grid">
              {filteredTools.map((tool) => {
                const Icon = getSkillIcon(tool.name);
                const expUsage = usageMap.get(`${tool.categoryId}:${tool.name}`);
                const projCount = projectUsageCount.get(`${tool.categoryId}:${tool.name}`) ?? 0;

                return (
                  <article key={`${tool.categoryId}:${tool.name}`} className="tool-card">
                    <div className="tool-card-top">
                      <div className="tool-icon-box" aria-hidden="true">
                        <Icon className="tool-icon-svg" />
                      </div>
                      <div className="tool-title-block">
                        <h3 className="tool-name">{tool.name}</h3>
                        <span className="chart-label tool-domain-label">{tool.categoryLabel}</span>
                      </div>
                      <span className={`tool-tier-badge tier-${tool.tier.toLowerCase()} chart-label`}>
                        {tool.tier}
                      </span>
                    </div>

                    <div className="tool-meter-track" aria-hidden="true">
                      <div
                        className="tool-meter-fill"
                        style={{ width: `${tool.level}%` }}
                      />
                    </div>

                    <div className="tool-card-footer chart-label">
                      <span>{tool.level}% proficiency</span>
                      <span>
                        {expUsage && expUsage.usageCount > 0
                          ? `Used at ${expUsage.usedIn[0]}`
                          : projCount > 0
                            ? `${projCount} project${projCount > 1 ? 's' : ''}`
                            : 'Production toolkit'}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="tools-empty-state">
              <p className="chart-label">No tools matched "{toolSearch}".</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default SkillsGrid;
