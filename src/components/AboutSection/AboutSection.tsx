import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PERSONAL, STATS, EDUCATION } from '../../data/portfolio-data';
import { useMouseTilt } from '../../hooks/useMouseTilt';
import './AboutSection.css';

gsap.registerPlugin(ScrollTrigger);

export const AboutSection: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const bioRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  // Setup 3D mouse tilt refs for the cards
  const tilt0 = useMouseTilt<HTMLDivElement>(12);
  const tilt1 = useMouseTilt<HTMLDivElement>(12);
  const tilt2 = useMouseTilt<HTMLDivElement>(12);
  const tilts = [tilt0, tilt1, tilt2];

  useEffect(() => {
    const section = sectionRef.current;
    const bio = bioRef.current;
    const cards = cardsRef.current;
    if (!section || !bio || !cards) return;

    const ctx = gsap.context(() => {
      // Bio text animation
      gsap.fromTo(
        bio.querySelectorAll('.about-anim-fade'),
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.15,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
            end: 'top 30%',
            scrub: true,
          },
        }
      );

      // Stat cards staggered fade-in
      gsap.fromTo(
        cards.querySelectorAll('.stat-card'),
        { x: 50, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.15,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 75%',
            end: 'top 30%',
            scrub: true,
          },
        }
      );
    }, section);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <section ref={sectionRef} className="about-section" id="about" data-section="about">
      <div className="about-container">
        <div className="about-header">
          <h2 className="about-title">About Me</h2>
          <div className="about-underline"></div>
        </div>

        <div className="about-content">
          <div ref={bioRef} className="about-left">
            <p className="about-bio about-anim-fade">{PERSONAL.bio}</p>

            <div className="about-education about-anim-fade">
              <h3 className="education-title">Education</h3>
              <div className="education-list">
                {EDUCATION.map((edu, idx) => (
                  <div key={idx} className="education-item">
                    <span className="edu-period">{edu.period}</span>
                    <h4 className="edu-degree">{edu.degree}</h4>
                    <p className="edu-inst">{edu.institution}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div ref={cardsRef} className="about-right">
            {STATS.map((stat, idx) => {
              const tilt = tilts[idx];
              return (
                <div
                  key={idx}
                  ref={tilt.cardRef}
                  onMouseMove={tilt.handleMouseMove}
                  onMouseLeave={tilt.handleMouseLeave}
                  className="stat-card glass"
                >
                  <span className="stat-num">{stat.num}</span>
                  <span className="stat-label">{stat.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
