import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SKILLS, EXPERIENCES } from '../../data/portfolio-data';
import { computeSkillUsage } from '../../hooks/useSkillUsage';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useReveal } from '../../hooks/useReveal';
import './SkillsGrid.css';

const DEFAULT_FLIPPED = 'genai';

const usage = computeSkillUsage(SKILLS, EXPERIENCES);
const usageMap = new Map(usage.map((u) => [`${u.categoryId}:${u.skill}`, u]));

export const SkillsGrid: React.FC = () => {
  const [flippedId, setFlippedId] = useState<string | null>(DEFAULT_FLIPPED);
  const [isTouch, setIsTouch] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();
  const titleRef = useReveal<HTMLHeadingElement>();
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    setIsTouch(mq.matches);
    const update = (e: MediaQueryListEvent) => setIsTouch(e.matches);
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const handleEnter = useCallback((id: string) => setFlippedId(id), []);

  const handleGridLeave = useCallback(() => setFlippedId(DEFAULT_FLIPPED), []);

  const handleClick = useCallback(
    (id: string) => setFlippedId((prev) => (prev === id ? null : id)),
    [],
  );

  const handleGridBlur = useCallback((e: React.FocusEvent<HTMLDivElement>) => {
    if (!gridRef.current?.contains(e.relatedTarget as Node)) {
      setFlippedId(DEFAULT_FLIPPED);
    }
  }, []);

  return (
    <section className="skills-grid-section" id="skills" data-section="skills">
      <header className="skills-grid-header">
        <p className="chart-label skills-grid-designation">
          CHART II · TECHNICAL TOOLKIT · {SKILLS.length} DOMAINS
        </p>
        <h2 ref={titleRef} className="skills-grid-title reveal-mask">
          The stack, <em>explored</em>.
        </h2>
        <p className="skills-grid-note">
          Hover any domain to reveal the tools inside.
        </p>
      </header>

      <div
        ref={gridRef}
        className="skills-grid"
        onMouseLeave={isTouch ? undefined : handleGridLeave}
        onBlur={handleGridBlur}
      >
        {SKILLS.map((cat) => {
          const isFlipped = flippedId === cat.id;
          const count = cat.items.length;

          return (
            <article
              key={cat.id}
              className={[
                'skill-card',
                `domain-${cat.id}`,
                isFlipped ? 'is-flipped' : '',
                prefersReducedMotion ? 'reduced-motion' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              role="button"
              tabIndex={0}
              aria-expanded={isFlipped}
              aria-label={`${cat.name} — ${count} skills`}
              onMouseEnter={isTouch ? undefined : () => handleEnter(cat.id)}
              onClick={isTouch ? () => handleClick(cat.id) : undefined}
              onFocus={() => handleEnter(cat.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleClick(cat.id);
                }
              }}
            >
              <div className="skill-card-inner">
                {/* ── Front face ─────────────────────────── */}
                <div className="skill-card-face skill-card-front">
                  <div className="skill-card-icon-ring">
                    <span className="skill-card-emoji" role="img" aria-hidden="true">
                      {cat.icon}
                    </span>
                  </div>
                  <span className="skill-card-name">{cat.name}</span>
                  <span className="skill-card-count">
                    {String(count).padStart(2, '0')} SKILLS
                  </span>
                </div>

                {/* ── Back face ──────────────────────────── */}
                <div className="skill-card-face skill-card-back">
                  <div className="skill-card-back-header">
                    <span className="skill-card-back-icon" role="img" aria-hidden="true">
                      {cat.icon}
                    </span>
                    <span className="skill-card-back-name chart-label">{cat.name}</span>
                  </div>
                  <div className="skill-card-chips">
                    {cat.items.map((skill) => {
                      const u = usageMap.get(`${cat.id}:${skill}`);
                      const used = Boolean(u && u.usageCount > 0);
                      return (
                        <span
                          key={skill}
                          className={`skill-chip${used ? ' skill-chip-used' : ''}`}
                          title={used ? `Used at: ${u!.usedIn.join(', ')}` : undefined}
                        >
                          {skill}
                        </span>
                      );
                    })}
                  </div>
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
