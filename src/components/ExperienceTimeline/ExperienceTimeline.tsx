import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EXPERIENCES } from '../../data/portfolio-data';
import './ExperienceTimeline.css';

gsap.registerPlugin(ScrollTrigger);

export const ExperienceTimeline: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const line = lineRef.current;
    if (!section || !line) return;

    const ctx = gsap.context(() => {
      // Progress line animation (scaleY from 0 to 1)
      gsap.fromTo(
        line,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 50%',
            end: 'bottom 80%',
            scrub: true,
          },
        }
      );

      // Card scroll trigger entry animation
      const cards = section.querySelectorAll('.timeline-card-wrapper');
      cards.forEach((card, idx) => {
        const dot = card.querySelector('.timeline-dot');
        const content = card.querySelector('.timeline-card');
        const isLeft = idx % 2 === 0;

        // Animate Dot node scaling
        if (dot) {
          gsap.fromTo(
            dot,
            { scale: 0, opacity: 0 },
            {
              scale: 1,
              opacity: 1,
              ease: 'back.out(1.7)',
              scrollTrigger: {
                trigger: card,
                start: 'top 85%',
                end: 'top 65%',
                scrub: true,
              },
            }
          );
        }

        // Animate Experience Card sliding in
        if (content) {
          gsap.fromTo(
            content,
            { x: isLeft ? -80 : 80, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 80%',
                end: 'top 55%',
                scrub: true,
              },
            }
          );
        }
      });
    }, section);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <section ref={sectionRef} className="experience-section" id="experience" data-section="experience">
      <div className="experience-container">
        <div className="experience-header">
          <h2 className="experience-title">Experience</h2>
          <div className="experience-underline"></div>
        </div>

        <div className="timeline-wrapper">
          {/* Main timeline track */}
          <div className="timeline-track"></div>
          {/* Animated drawing line */}
          <div ref={lineRef} className="timeline-spine"></div>

          <div className="timeline-list">
            {EXPERIENCES.map((exp, idx) => (
              <div
                key={exp.id}
                className={`timeline-card-wrapper ${idx % 2 === 0 ? 'left' : 'right'}`}
              >
                {/* Visual node on timeline line */}
                <div className="timeline-dot"></div>

                {/* Experience Card */}
                <div className="timeline-card glass">
                  <div className="card-header">
                    <span className="exp-period">{exp.period}</span>
                    <h3 className="exp-company">{exp.company}</h3>
                    <h4 className="exp-role">{exp.role}</h4>
                    <span className="exp-location">{exp.location}</span>
                  </div>

                  <ul className="exp-bullets">
                    {exp.bullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="exp-bullet-item">{bullet}</li>
                    ))}
                  </ul>

                  <div className="exp-tech-tags">
                    {exp.techTags.map((tag) => (
                      <span key={tag} className="tech-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ExperienceTimeline;
