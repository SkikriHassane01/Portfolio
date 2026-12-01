import React, { useEffect, useState, useCallback } from 'react';
import { PERSONAL } from '../../data/portfolio-data';
import './HudNavbar.css';

interface HudSectionDef {
  id: string;
  index: string;
  label: string;
  meta: string;
}

const HUD_SECTIONS: HudSectionDef[] = [
  { id: 'hero', index: '01', label: 'HOME', meta: '3D ROOM · INTRO' },
  { id: 'testimonials', index: '02', label: 'EXPERIENCE', meta: '05 AI/ML ROLES' },
  { id: 'reviews', index: '03', label: 'TRACK RECORD', meta: 'VERIFIED PROOF' },
  { id: 'work', index: '04', label: 'SELECTED WORK', meta: '30+ SYSTEMS' },
  { id: 'pricing', index: '05', label: 'CAPABILITIES', meta: '60+ TOOLS' },
  { id: 'process', index: '06', label: 'PROCESS', meta: '4-STEP LAUNCH' },
  { id: 'recognition', index: '07', label: 'RECOGNITION', meta: '09 CREDENTIALS' },
  { id: 'contact', index: '08', label: 'CONTACT', meta: 'THE BRIEF' },
];

interface HudNavbarProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const HudNavbar: React.FC<HudNavbarProps> = ({ theme, onToggleTheme }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);
  const [marks, setMarks] = useState<{ id: string; label: string; pct: number }[]>([]);

  const computeMarks = useCallback(() => {
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const next = HUD_SECTIONS.map((s) => {
      const el = document.getElementById(s.id);
      const top = el ? el.getBoundingClientRect().top + window.scrollY : 0;
      return {
        id: s.id,
        label: `${s.index} ${s.label}`,
        pct: Math.min(100, Math.max(0, (top / docH) * 100)),
      };
    });
    setMarks(next);
  }, []);

  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const scrollY = window.scrollY;
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (scrollY / docH) * 100));
      setScrollPct(pct);

      const probe = scrollY + window.innerHeight * 0.35;
      let current = 0;
      for (let i = 0; i < HUD_SECTIONS.length; i++) {
        const el = document.getElementById(HUD_SECTIONS[i].id);
        if (el && el.offsetTop <= probe) {
          current = i;
        }
      }
      setActiveIdx(current);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    computeMarks();
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', computeMarks, { passive: true });
    const t = window.setTimeout(computeMarks, 800);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', computeMarks);
      window.clearTimeout(t);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [computeMarks]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const jumpTo = (id: string) => {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const active = HUD_SECTIONS[activeIdx] ?? HUD_SECTIONS[0];
  const totalStr = String(HUD_SECTIONS.length).padStart(2, '0');
  const pctStr = `${String(Math.round(scrollPct)).padStart(3, '0')}%`;

  return (
    <header id="top" className="hud-nav" aria-label="Site navigation">
      <div className="hud-nav__bar">
        {/* Left Brand */}
        <a
          href="#hero"
          className="hud-nav__brand"
          onClick={(e) => {
            e.preventDefault();
            jumpTo('hero');
          }}
        >
          <span className="hud-nav__monogram ed-display" aria-hidden="true">SH</span>
          <span className="hud-nav__brand-name ed-display">HASSANE</span>
          <span className="hud-nav__divider" aria-hidden="true" />
          <span className="hud-nav__sub ed-mono">
            <span>AI &amp; ML ENGINEER</span>
            <span className="hud-nav__sub-dim">LLMS · VISION · AGENTS</span>
          </span>
        </a>

        {/* Center Live Section Telemetry */}
        <div className="hud-nav__center" aria-live="polite">
          <span className="hud-nav__idx ed-dot">{active.index}</span>
          <span className="hud-nav__slash ed-mono">/ {totalStr}</span>
          <span className="hud-nav__sep" aria-hidden="true" />
          <span className="hud-nav__sec-name ed-display">{active.label}</span>
        </div>

        {/* Right Controls */}
        <div className="hud-nav__right">
          <button
            type="button"
            className="hud-nav__theme ed-mono"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title="Toggle Day / Night Mode"
          >
            {theme === 'dark' ? '☀ DAY' : '☾ NIGHT'}
          </button>

          <a
            href="#contact"
            className="hud-nav__cta ed-mono"
            onClick={(e) => {
              e.preventDefault();
              jumpTo('contact');
            }}
          >
            HIRE ME
          </a>

          <span className="hud-nav__pct ed-dot" aria-label="Scroll progress">
            {pctStr}
          </span>

          <button
            type="button"
            className="hud-nav__burger"
            aria-expanded={menuOpen}
            aria-controls="hud-drawer"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="hud-nav__burger-line" />
            <span className="hud-nav__burger-line" />
          </button>
        </div>
      </div>

      {/* Precision Ruler Track */}
      <div className="hud-nav__ruler" aria-hidden="false">
        <div className="hud-nav__ticks" />
        <div
          className="hud-nav__fill"
          style={{ transform: `scaleX(${scrollPct / 100})` }}
        />
        <div className="hud-nav__marks">
          {marks.map((m) => (
            <button
              key={m.id}
              type="button"
              className="hud-nav__mark"
              style={{ left: `${m.pct}%` }}
              data-name={m.label}
              data-past={scrollPct >= m.pct - 0.5 ? 'true' : 'false'}
              aria-label={`Jump to ${m.label}`}
              onClick={() => jumpTo(m.id)}
            />
          ))}
        </div>
      </div>

      {/* Full-Screen Swiss Editorial Index Drawer */}
      <div
        id="hud-drawer"
        className={`hud-drawer ${menuOpen ? 'is-open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <div className="hud-drawer__inner ed-container">
          <nav className="hud-drawer__list" aria-label="Full section index">
            {HUD_SECTIONS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`hud-drawer__link ${i === activeIdx ? 'is-active' : ''}`}
                onClick={() => jumpTo(s.id)}
              >
                <span className="hud-drawer__idx ed-dot">{s.index}</span>
                <span className="hud-drawer__word ed-display">{s.label}</span>
                <span className="hud-drawer__meta ed-mono">{s.meta}</span>
                <span className="hud-drawer__arrow" aria-hidden="true">↗</span>
              </button>
            ))}
          </nav>

          <div className="hud-drawer__foot">
            <div className="hud-drawer__status ed-mono">
              <span className="hud-drawer__dot" />
              {PERSONAL.availability.label} · {PERSONAL.availability.detail}
            </div>
            <div className="hud-drawer__socials ed-mono">
              <a href={PERSONAL.githubUrl} target="_blank" rel="noreferrer">GITHUB ↗</a>
              <a href={PERSONAL.linkedinUrl} target="_blank" rel="noreferrer">LINKEDIN ↗</a>
              <a href={`mailto:${PERSONAL.email}`}>EMAIL ↗</a>
              <a href={`${import.meta.env.BASE_URL}Skikri_Hassane_CV.pdf`} target="_blank" rel="noreferrer">
                CV PDF ↗
              </a>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
