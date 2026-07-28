import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SKILLS, EXPERIENCES } from '../../data/portfolio-data';
import { computeSkillUsage } from '../../hooks/useSkillUsage';
import { buildFieldLayout } from '../../hooks/useFieldLayout';
import { useGravityField } from '../../hooks/useGravityField';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useReveal } from '../../hooks/useReveal';
import './SkillsField.css';

/**
 * Skills as a field you disturb, rather than a chart you read. Every skill
 * is a real DOM button, positioned by a hand-rolled spring/repulsion
 * simulation; hovering shows real usage (drawn from EXPERIENCES.techTags),
 * never a fabricated proficiency number.
 */
export const SkillsField: React.FC = () => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [isCompact, setIsCompact] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeOrbId, setActiveOrbId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const titleRef = useReveal<HTMLHeadingElement>();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px)');
    const update = () => setIsCompact(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const flat = isCompact || prefersReducedMotion;

  const usage = useMemo(() => computeSkillUsage(SKILLS, EXPERIENCES), []);
  const usageById = useMemo(
    () => new Map(usage.map((u) => [`${u.categoryId}:${u.skill}`, u])),
    [usage],
  );
  const orbs = useMemo(() => buildFieldLayout(SKILLS, usage), [usage]);

  const positions = useGravityField({
    orbs,
    containerRef,
    activeCategory,
    disabled: flat,
  });

  const showDetail = (id: string) => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    setActiveOrbId(id);
  };

  const hideDetail = () => {
    hideTimerRef.current = setTimeout(() => setActiveOrbId(null), 150);
  };

  const activeOrb = orbs.find((o) => o.id === activeOrbId) ?? null;
  const activeUsage = activeOrb ? usageById.get(activeOrb.id) : undefined;
  const activeCategoryName = activeOrb
    ? SKILLS.find((c) => c.id === activeOrb.categoryId)?.name
    : undefined;
  const activePos = activeOrb ? positions.get(activeOrb.id) : undefined;

  const orbLabel = (
    label: string,
    categoryName: string | undefined,
    u: ReturnType<typeof usageById.get>,
  ) =>
    `${label}, ${categoryName ?? ''}${
      u && u.usageCount > 0 ? `, used in ${u.usageCount} role${u.usageCount > 1 ? 's' : ''}` : ''
    }`;

  return (
    <section className="skills-field-section" id="skills" data-section="skills">
      <header className="skills-field-header">
        <p className="chart-label skills-field-designation">
          CHART II · TECHNICAL TOOLKIT · {SKILLS.length} DOMAINS
        </p>
        <h2 ref={titleRef} className="skills-field-title reveal-mask">
          The stack, <em>in motion</em>.
        </h2>
        <p className="skills-field-note">
          Every skill is real. Hover to see where it&apos;s been used.
        </p>
      </header>

      <div className="field-filter-bar" role="tablist" aria-label="Filter skills by domain">
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === null}
          className={`field-filter-chip${activeCategory === null ? ' is-active' : ''}`}
          onClick={() => setActiveCategory(null)}
        >
          All
        </button>
        {SKILLS.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={activeCategory === cat.id}
            className={`field-filter-chip${activeCategory === cat.id ? ' is-active' : ''}`}
            onClick={() => setActiveCategory(cat.id)}
          >
            <span className="field-filter-icon">{cat.icon}</span> {cat.name}
          </button>
        ))}
      </div>

      {flat ? (
        <div className="skills-field-flat">
          {SKILLS.map((cat) => (
            <div key={cat.id} className="field-flat-group">
              <h3 className="field-flat-heading">
                <span className="field-flat-icon">{cat.icon}</span> {cat.name}
              </h3>
              <div className="field-flat-orbs">
                {cat.items.map((label) => {
                  const id = `${cat.id}:${label}`;
                  const u = usageById.get(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`field-orb domain-${cat.id}${
                        u && u.usageCount > 0 ? ' has-usage' : ''
                      }${activeOrbId === id ? ' is-active' : ''}`}
                      aria-label={orbLabel(label, cat.name, u)}
                      onFocus={() => showDetail(id)}
                      onBlur={hideDetail}
                      onMouseEnter={() => showDetail(id)}
                      onMouseLeave={hideDetail}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              {activeOrbId?.startsWith(`${cat.id}:`) && activeUsage && activeUsage.usageCount > 0 && (
                <p className="field-flat-detail chart-label">
                  Used in: {activeUsage.usedIn.join(', ')}
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="skills-field-canvas" ref={containerRef}>
          {orbs.map((orb) => {
            const pos = positions.get(orb.id);
            const u = usageById.get(orb.id);
            const categoryName = SKILLS.find((c) => c.id === orb.categoryId)?.name;
            return (
              <button
                key={orb.id}
                type="button"
                className={`field-orb domain-${orb.categoryId}${
                  u && u.usageCount > 0 ? ' has-usage' : ''
                }${activeOrbId === orb.id ? ' is-active' : ''}`}
                style={{
                  transform: pos
                    ? `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`
                    : undefined,
                  opacity: pos ? pos.opacity : 1,
                  ['--orb-weight' as string]: orb.weight,
                }}
                aria-label={orbLabel(orb.label, categoryName, u)}
                onFocus={() => showDetail(orb.id)}
                onBlur={hideDetail}
                onMouseEnter={() => showDetail(orb.id)}
                onMouseLeave={hideDetail}
              >
                {orb.label}
              </button>
            );
          })}

          {activeOrb && activePos && (
            <div
              className={`orb-detail-card glass ${
                activeOrb.y < 0.5 ? 'detail-below' : 'detail-above'
              }`}
              style={{
                transform: `translate3d(${activePos.x}px, ${activePos.y}px, 0)`,
              }}
            >
              <span className="detail-skill">{activeOrb.label}</span>
              <span className="detail-category chart-label">{activeCategoryName}</span>
              {activeUsage && activeUsage.usageCount > 0 && (
                <span className="detail-usage chart-label">
                  Used in: {activeUsage.usedIn.join(', ')}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default SkillsField;
