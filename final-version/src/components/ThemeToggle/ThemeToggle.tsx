import React from 'react';
import './ThemeToggle.css';

interface ThemeToggleProps {
  theme: 'dark' | 'light';
  onToggle: () => void;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ theme, onToggle }) => {
  const isDark = theme === 'dark';

  return (
    <button
      id="theme-toggle"
      className={`theme-toggle ${isDark ? 'theme-dark' : 'theme-light'}`}
      onClick={onToggle}
      aria-label={isDark ? 'Switch to day mode' : 'Switch to night mode'}
    >
      {/* Central celestial icon & orbit container */}
      <span className="toggle-icon-container">
        {/* Outer orbiting ring */}
        <span className="toggle-ring" aria-hidden="true" />
        
        {/* Central celestial icon */}
        <span className="toggle-icon" aria-hidden="true">
          {isDark ? (
            /* Moon with Craters & Gradient */
            <svg viewBox="0 0 24 24" width="32" height="32" className="celestial-svg">
              <defs>
                <radialGradient id="moonGrad" cx="35%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="60%" stopColor="#E2E8F0" />
                  <stop offset="100%" stopColor="#94A3B8" />
                </radialGradient>
              </defs>
              {/* Soft Moonlight Glow */}
              <circle cx="12" cy="12" r="8" fill="#FFFFFF" opacity="0.15" />
              {/* Moon Sphere */}
              <circle cx="12" cy="12" r="6" fill="url(#moonGrad)" />
              {/* Craters */}
              <circle cx="9.5" cy="10.5" r="0.9" fill="#94A3B8" opacity="0.5" />
              <circle cx="13" cy="14" r="1.1" fill="#94A3B8" opacity="0.5" />
              <circle cx="15.2" cy="9.8" r="0.7" fill="#94A3B8" opacity="0.4" />
            </svg>
          ) : (
            /* Sun with Rays & Gradient */
            <svg viewBox="0 0 24 24" width="32" height="32" className="celestial-svg">
              <defs>
                <radialGradient id="sunGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFFBEB" />
                  <stop offset="60%" stopColor="#FBBF24" />
                  <stop offset="100%" stopColor="#D97706" />
                </radialGradient>
              </defs>
              {/* Soft Sunlight Glow */}
              <circle cx="12" cy="12" r="9" fill="#FBBF24" opacity="0.18" />
              {/* Sun Rays */}
              <g stroke="#FBBF24" strokeWidth="1.6" strokeLinecap="round" opacity="0.85">
                <line x1="12" y1="4.5" x2="12" y2="2.5" />
                <line x1="12" y1="19.5" x2="12" y2="21.5" />
                <line x1="4.5" y1="12" x2="2.5" y2="12" />
                <line x1="19.5" y1="12" x2="21.5" y2="12" />
                <line x1="6.7" y1="6.7" x2="5.3" y2="5.3" />
                <line x1="17.3" y1="17.3" x2="18.7" y2="18.7" />
                <line x1="6.7" y1="17.3" x2="5.3" y2="18.7" />
                <line x1="17.3" y1="6.7" x2="18.7" y2="5.3" />
              </g>
              {/* Sun Sphere */}
              <circle cx="12" cy="12" r="5" fill="url(#sunGrad)" />
            </svg>
          )}
        </span>
      </span>

      {/* DAY / NIGHT label */}
      <span className="toggle-label">
        <span className={`label-day ${!isDark ? 'label-active' : ''}`}>DAY</span>
        <span className="label-slash">/</span>
        <span className={`label-night ${isDark ? 'label-active' : ''}`}>NIGHT</span>
      </span>
    </button>
  );
};

export default ThemeToggle;
