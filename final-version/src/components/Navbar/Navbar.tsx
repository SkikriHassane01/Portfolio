import React, { useEffect, useState, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './Navbar.css';

gsap.registerPlugin(ScrollTrigger);

interface NavSection {
  id: string;
  num: string;
  label: string;
}

const NAV_SECTIONS: NavSection[] = [
  { id: 'intro', num: '00', label: 'INTRO' },
  { id: 'about', num: '01', label: 'BACKGROUND' },
  { id: 'experience', num: '02', label: 'EXPERIENCE' },
  { id: 'skills', num: '03', label: 'TOOLKIT' },
  { id: 'projects', num: '04', label: 'PRODUCTS' },
  { id: 'certifications', num: '05', label: 'CREDENTIALS' },
  { id: 'contact', num: '06', label: 'CONTACT' },
];

export const Navbar: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let visibilityTrigger: ScrollTrigger | null = null;
    const activeTriggers: ScrollTrigger[] = [];

    // Defer ScrollTrigger setup until DOM elements are fully mounted and registered in the tree
    const timer = setTimeout(() => {
      const aboutSection = document.getElementById('about');
      if (!aboutSection) return;

      visibilityTrigger = ScrollTrigger.create({
        trigger: aboutSection,
        start: 'top 80%', // appears when About section scrolls into viewport
        onEnter: () => setIsVisible(true),
        onLeaveBack: () => setIsVisible(false),
      });

      NAV_SECTIONS.forEach((sec, idx) => {
        const element = sec.id === 'intro' ? document.querySelector('.scrubber-container') : document.getElementById(sec.id);
        if (!element) return;

        const trigger = ScrollTrigger.create({
          trigger: element,
          start: 'top 50%',
          end: 'bottom 50%',
          onToggle: (self) => {
            if (self.isActive) {
              setActiveIndex(idx);
            }
          },
        });
        activeTriggers.push(trigger);
      });
    }, 150);

    return () => {
      clearTimeout(timer);
      if (visibilityTrigger) visibilityTrigger.kill();
      activeTriggers.forEach((t) => t.kill());
    };
  }, []);

  const handleNavClick = (id: string) => {
    if (id === 'intro') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <nav
      ref={navRef}
      className={`vertical-navbar glass ${isVisible ? 'nav-visible' : ''}`}
      aria-label="Side navigation"
    >
      <div className="nav-items-container">
        {NAV_SECTIONS.map((sec, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={sec.id}
              onClick={() => handleNavClick(sec.id)}
              className={`nav-item ${isActive ? 'active' : ''}`}
              aria-label={`Scroll to ${sec.label}`}
            >
              {/* Active Highlight Pill wrapper */}
              {isActive && <span className="active-capsule" />}
              
              <span className="nav-num">{sec.num}</span>
              
              {/* Expanding Label details */}
              <span className="nav-details">
                <span className="nav-divider">──</span>
                <span className="nav-label">{sec.label}</span>
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default Navbar;
