import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROJECTS } from '../../data/portfolio-data';
import './ProjectsShowcase.css';

gsap.registerPlugin(ScrollTrigger);

export const ProjectsShowcase: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(min-width: 768px)', () => {
        const scrollWidth = track.scrollWidth;
        const windowWidth = window.innerWidth;
        const xTranslation = -(scrollWidth - windowWidth + 80);

        const mainAnim = gsap.to(track, {
          x: xTranslation,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            pin: true,
            scrub: 1,
            start: 'top top',
            end: () => `+=${scrollWidth - windowWidth + 500}`,
            invalidateOnRefresh: true,
          },
        });

        // Stagger tech pills when entering viewport
        const cards = track.querySelectorAll('.project-card');
        cards.forEach((card) => {
          gsap.fromTo(
            card.querySelectorAll('.tech-tag'),
            { opacity: 0, scale: 0.8 },
            {
              opacity: 1,
              scale: 1,
              stagger: 0.05,
              duration: 0.4,
              scrollTrigger: {
                trigger: card,
                containerAnimation: mainAnim,
                start: 'left 80%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        });
      });

      mm.add('(max-width: 767px)', () => {
        const cards = track.querySelectorAll('.project-card');
        cards.forEach((card) => {
          gsap.fromTo(
            card,
            { y: 50, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.6,
              scrollTrigger: {
                trigger: card,
                start: 'top 80%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        });
      });
    }, section);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <section ref={sectionRef} className="projects-section" id="projects" data-section="projects">
      <div className="projects-header">
        <div className="projects-tagline-container">
          <span className="projects-num-tag">04</span>
          <div className="projects-tagline-line"></div>
          <span className="projects-tagline-text">SELECTED PROOF</span>
        </div>
        <h2 className="projects-title">Highlighted Engineering & AI Projects</h2>
        <div className="projects-underline"></div>
      </div>

      <div className="projects-viewport">
        <div ref={trackRef} className="projects-track">
          {PROJECTS.map((project, idx) => {
            const numStr = (idx + 1).toString().padStart(2, '0');
            return (
              <div key={project.id} className="project-card glass">
                {/* Visual Header */}
                <div className="card-top">
                  <span className="project-number">{numStr}</span>
                  <span className="company-badge">{project.company}</span>
                </div>

                {/* Main Details */}
                <div className="project-main-content">
                  <h3 className="project-title">{project.title}</h3>
                  <p className="project-desc">{project.desc}</p>
                </div>

                {/* Tech Tags Stack */}
                <div className="project-tech-stack">
                  {project.techTags.map((tag) => (
                    <span key={tag} className="tech-tag">
                      {tag}
                    </span>
                  ))}
                </div>

                {/* Action Buttons Link — Appears on hover */}
                <div className="project-footer-action">
                  {project.isPrivate ? (
                    <button className="project-btn private" disabled>
                      🔒 NDA Restricted
                    </button>
                  ) : (
                    <a
                      href={project.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-btn public"
                    >
                      GitHub Repo ↗
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ProjectsShowcase;
