import React, { useState } from 'react';
import type { SkillCategory } from '../../data/portfolio-data';
import type { SkillUsage } from '../../hooks/useSkillUsage';
import { getSkillIcon } from './skillIcons';

interface SkillOrbitProps {
  category: SkillCategory;
  usageMap: Map<string, SkillUsage>;
  prefersReducedMotion?: boolean;
}

export const SkillOrbit: React.FC<SkillOrbitProps> = ({
  category,
  usageMap,
  prefersReducedMotion = false,
}) => {
  const [pausedNodes, setPausedNodes] = useState<Set<string>>(new Set());

  const togglePause = (skillName: string, e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    setPausedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(skillName)) {
        next.delete(skillName);
      } else {
        next.add(skillName);
      }
      return next;
    });
  };

  const items = category.items.slice(0, 8);
  const isMultiRing = items.length > 4;

  const innerItems = isMultiRing ? items.slice(0, Math.ceil(items.length / 2)) : items;
  const outerItems = isMultiRing ? items.slice(Math.ceil(items.length / 2)) : [];

  const renderRing = (
    ringItems: string[],
    radiusVar: string,
    durationSec: number,
    direction: 'normal' | 'reverse',
  ) => {
    const total = ringItems.length;
    return ringItems.map((skill, idx) => {
      const angle = (idx / total) * 360;
      const isPaused = pausedNodes.has(skill);
      const IconComponent = getSkillIcon(skill);
      const usage = usageMap.get(`${category.id}:${skill}`);
      const reachText = usage && usage.usageCount > 0
        ? `Used at: ${usage.usedIn.join(', ')}`
        : 'Core skill';

      return (
        <button
          key={skill}
          type="button"
          className={`orbit-node${isPaused ? ' is-paused' : ''}${prefersReducedMotion ? ' reduced-motion' : ''}`}
          style={
            {
              '--angle': angle,
              '--radius': radiusVar,
              '--duration': `${durationSec}s`,
              '--direction': direction,
            } as React.CSSProperties
          }
          onClick={(e) => togglePause(skill, e)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              togglePause(skill, e);
            }
          }}
          aria-label={`${skill} (${reachText}). ${isPaused ? 'Click to resume orbit' : 'Click to pause orbit'}`}
        >
          <span className="orbit-node-visual">
            <IconComponent className="orbit-icon-svg" aria-hidden="true" />
            <span className="orbit-tooltip">
              <span className="tooltip-name">{skill}</span>
              <span className="tooltip-reach">{reachText}</span>
            </span>
          </span>
        </button>
      );
    });
  };

  return (
    <div className="skill-orbit-box" aria-label={`${category.name} interactive skill orbits`}>
      <div className="visual-grid-bg" />

      {/* Inner Glowing Orbit Track Ring */}
      <div
        className="orbit-glow-ring inner-glow-ring"
        style={{
          width: isMultiRing ? 'calc(var(--card-width, 360px) * 0.44)' : 'calc(var(--card-width, 360px) * 0.60)',
          height: isMultiRing ? 'calc(var(--card-width, 360px) * 0.44)' : 'calc(var(--card-width, 360px) * 0.60)',
        }}
      />

      {/* Outer Glowing Orbit Track Ring */}
      {isMultiRing && (
        <div
          className="orbit-glow-ring outer-glow-ring"
          style={{
            width: 'calc(var(--card-width, 360px) * 0.72)',
            height: 'calc(var(--card-width, 360px) * 0.72)',
            animationDelay: '1.5s',
          }}
        />
      )}

      {/* Center Glowing Hub */}
      <div className="visual-icon-container center-orbit-node">
        <div className="center-glow-cyan" />
        <div className="center-glow-purple" />
        <span className="visual-emoji" role="img" aria-hidden="true">
          {category.icon}
        </span>
      </div>

      {/* Inner Ring Nodes */}
      <div className="orbit-ring inner-ring">
        {renderRing(
          innerItems,
          isMultiRing ? 'calc(var(--card-width, 360px) * 0.22)' : 'calc(var(--card-width, 360px) * 0.30)',
          18,
          'normal',
        )}
      </div>

      {/* Outer Ring Nodes */}
      {isMultiRing && (
        <div className="orbit-ring outer-ring">
          {renderRing(
            outerItems,
            'calc(var(--card-width, 360px) * 0.36)',
            26,
            'reverse',
          )}
        </div>
      )}
    </div>
  );
};
