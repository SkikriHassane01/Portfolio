import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SKILLS } from '../../data/portfolio-data';
import './SkillsConstellation.css';

gsap.registerPlugin(ScrollTrigger);

// Pre-defined constellation points for each card index to make the line drawings unique
const CONSTELLATION_SCHEMES = [
  {
    dots: [
      { cx: '15%', cy: '45%' },
      { cx: '45%', cy: '35%' },
      { cx: '75%', cy: '55%' },
      { cx: '60%', cy: '75%' },
    ],
    lines: [
      { x1: '15%', y1: '45%', x2: '45%', y2: '35%' },
      { x1: '45%', y1: '35%', x2: '75%', y2: '55%' },
      { x1: '75%', y1: '55%', x2: '60%', y2: '75%' },
    ],
  },
  {
    dots: [
      { cx: '25%', cy: '25%' },
      { cx: '75%', cy: '30%' },
      { cx: '55%', cy: '65%' },
      { cx: '30%', cy: '80%' },
    ],
    lines: [
      { x1: '25%', y1: '25%', x2: '75%', y2: '30%' },
      { x1: '75%', y1: '30%', x2: '55%', y2: '65%' },
      { x1: '55%', y1: '65%', x2: '30%', y2: '80%' },
    ],
  },
  {
    dots: [
      { cx: '20%', cy: '30%' },
      { cx: '80%', cy: '25%' },
      { cx: '50%', cy: '50%' },
      { cx: '20%', cy: '75%' },
      { cx: '80%', cy: '75%' },
    ],
    lines: [
      { x1: '20%', y1: '30%', x2: '50%', y2: '50%' },
      { x1: '50%', y1: '50%', x2: '80%', y2: '25%' },
      { x1: '50%', y1: '50%', x2: '20%', y2: '75%' },
      { x1: '50%', y1: '50%', x2: '80%', y2: '75%' },
    ],
  },
  {
    dots: [
      { cx: '30%', cy: '30%' },
      { cx: '70%', cy: '40%' },
      { cx: '40%', cy: '70%' },
      { cx: '80%', cy: '80%' },
    ],
    lines: [
      { x1: '30%', y1: '30%', x2: '70%', y2: '40%' },
      { x1: '70%', y1: '40%', x2: '40%', y2: '70%' },
      { x1: '40%', y1: '70%', x2: '80%', y2: '80%' },
    ],
  },
];

export const SkillsConstellation: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const grid = gridRef.current;
    if (!section || !grid) return;

    const ctx = gsap.context(() => {
      // Skills header animation
      gsap.fromTo(
        section.querySelectorAll('.skills-header-anim'),
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      // Skills cards entrance animation
      gsap.fromTo(
        grid.querySelectorAll('.skill-card'),
        { y: 50, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: grid,
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }, section);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <section ref={sectionRef} className="skills-section" id="skills" data-section="skills">
      <div className="skills-container">
        {/* Section Header similar to screenshot */}
        <div className="skills-header">
          <div className="skills-tagline-container skills-header-anim">
            <span className="skills-num-tag">03</span>
            <div className="skills-tagline-line"></div>
            <span className="skills-tagline-text">TECHNICAL TOOLKIT</span>
          </div>

          <h2 className="skills-main-title skills-header-anim">
            The stack <span className="title-italic">under the hood.</span>
          </h2>

          <p className="skills-subtitle skills-header-anim">
            HASSANE'S WORKING DISCIPLINES, CARRIED FROM FIRST SKETCH TO SHIPPED SYSTEM.
          </p>
        </div>

        {/* Skills Cards Grid */}
        <div ref={gridRef} className="skills-cards-grid">
          {SKILLS.map((cat, idx) => {
            const indexStr = (idx + 1).toString().padStart(2, '0');
            // Select one of the pre-defined constellation schemes cyclically
            const scheme = CONSTELLATION_SCHEMES[idx % CONSTELLATION_SCHEMES.length];

            return (
              <div key={cat.id} className="skill-card glass">
                {/* Constellation SVG Overlay */}
                <svg className="constellation-svg" aria-hidden="true">
                  <g className="constellation-lines-group">
                    {scheme.lines.map((line, lIdx) => (
                      <line
                        key={lIdx}
                        x1={line.x1}
                        y1={line.y1}
                        x2={line.x2}
                        y2={line.y2}
                        className="constellation-line"
                      />
                    ))}
                  </g>
                  <g className="constellation-dots-group">
                    {scheme.dots.map((dot, dIdx) => (
                      <circle
                        key={dIdx}
                        cx={dot.cx}
                        cy={dot.cy}
                        className="constellation-dot"
                      />
                    ))}
                  </g>
                </svg>

                {/* Card Header */}
                <div className="card-meta">
                  <span className="card-index">T.{indexStr}</span>
                  <span className="card-stars">{cat.items.length} SKILLS</span>
                </div>

                {/* Card Title */}
                <h3 className="card-title-text">{cat.name}</h3>

                {/* Tech Pills */}
                <div className="card-tech-tags">
                  {cat.items.map((tech) => (
                    <span key={tech} className="tech-pill-tag">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default SkillsConstellation;
