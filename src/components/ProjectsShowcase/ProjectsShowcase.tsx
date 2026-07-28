import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROJECTS } from '../../data/portfolio-data';
import { useReveal } from '../../hooks/useReveal';
import { useSpotlight } from '../../hooks/useSpotlight';
import './ProjectsShowcase.css';

gsap.registerPlugin(ScrollTrigger);

export const ProjectsShowcase: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const titleRef = useReveal<HTMLHeadingElement>();
  const onSpotlight = useSpotlight();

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

        gsap.to(track, {
          x: xTranslation,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            pin: true,
            scrub: 1,
            start: 'top top',
            end: () => `+=${scrollWidth - windowWidth + 500}`,
            invalidateOnRefresh: true,
            onUpdate(self) {
              setActiveIndex(
                Math.round(self.progress * (PROJECTS.length - 1)),
              );
            },
          },
        });

        // Tech pills used to stagger in via a containerAnimation trigger,
        // which never fired reliably once other pinned sections shifted the
        // page height — the pills stayed at opacity 0. They now simply show;
        // the card itself is what animates.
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
        <p className="chart-label projects-designation">
          Selected work · {PROJECTS.length} entries
        </p>
        <h2 ref={titleRef} className="projects-title reveal-mask">
          Built and <em>shipped</em>.
        </h2>

        {/* Position in the horizontal track */}
        <p className="chart-label projects-progress" aria-hidden="true">
          {String(activeIndex + 1).padStart(2, '0')}
          <span className="progress-sep"> / </span>
          {String(PROJECTS.length).padStart(2, '0')}
        </p>
      </div>

      <div className="projects-viewport">
        <div ref={trackRef} className="projects-track" onMouseMove={onSpotlight}>
          {PROJECTS.map((project, idx) => (
            <article
              key={project.id}
              className={`project-card spotlight${project.isPrivate ? ' is-private' : ''}`}
            >
              {/* Image slot — empty until screenshots exist. Built in now so
                  adding them later is a data change, not a rewrite. */}
              <div className="project-media" aria-hidden="true">
                <span className="chart-label project-media-note">
                  {project.isPrivate ? 'Under NDA' : project.company}
                </span>
              </div>

              <div className="project-body">
                <div className="project-meta">
                  <span className="chart-label project-index">
                    {String(idx + 1).padStart(2, '0')} / {String(PROJECTS.length).padStart(2, '0')}
                  </span>
                  <span className="chart-label project-company">{project.company}</span>
                </div>

                <h3 className="project-title-text">{project.title}</h3>
                <p className="project-desc">{project.desc}</p>

                <div className="project-tech-stack">
                  {project.techTags.map((tag) => (
                    <span key={tag} className="tech-tag">{tag}</span>
                  ))}
                </div>

                <div className="project-footer-action">
                  {project.isPrivate ? (
                    <span className="project-status chart-label">
                      Source withheld · client confidential
                    </span>
                  ) : (
                    <a
                      href={project.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-btn"
                    >
                      View repository <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProjectsShowcase;
