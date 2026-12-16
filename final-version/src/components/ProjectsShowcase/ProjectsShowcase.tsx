import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROJECTS, type Project } from '../../data/portfolio-data';
import {
  ALL_PROJECTS,
  PROJECT_CATEGORIES,
  type ProjectCategory,
} from '../../data/projects-archive';
import { useReveal } from '../../hooks/useReveal';
import { useSpotlight } from '../../hooks/useSpotlight';
import './ProjectsShowcase.css';

gsap.registerPlugin(ScrollTrigger);

type SortOption = 'featured' | 'newest' | 'oldest' | 'alpha';

const ITEMS_PER_PAGE = 9;

export const ProjectsShowcase: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const pinnedRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  // Archive filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProjectCategory>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);

  const titleRef = useReveal<HTMLHeadingElement>();
  const archiveTitleRef = useReveal<HTMLHeadingElement>();
  const onSpotlight = useSpotlight();

  // Horizontal GSAP ScrollTrigger on desktop for the flagship pinned band
  useEffect(() => {
    const pinned = pinnedRef.current;
    const track = trackRef.current;
    if (!pinned || !track) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(min-width: 768px)', () => {
        const scrollWidth = track.scrollWidth;
        const windowWidth = window.innerWidth;
        const distance = Math.max(0, scrollWidth - windowWidth + 80);

        gsap.to(track, {
          x: -distance,
          ease: 'none',
          scrollTrigger: {
            trigger: pinned,
            pin: true,
            scrub: 1,
            start: 'top top',
            end: () => `+=${distance + 420}`,
            invalidateOnRefresh: true,
            onUpdate(self) {
              setActiveIndex(
                Math.round(self.progress * (PROJECTS.length - 1)),
              );
            },
          },
        });
      });

      mm.add('(max-width: 767px)', () => {
        const cards = track.querySelectorAll('.project-card');
        cards.forEach((card) => {
          gsap.fromTo(
            card,
            { y: 40, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.6,
              scrollTrigger: {
                trigger: card,
                start: 'top 85%',
                toggleActions: 'play none none reverse',
              },
            },
          );
        });
      });
    }, pinned);

    return () => {
      ctx.revert();
    };
  }, []);

  // Listen for AI Copilot filter events so the assistant can deep-link into categories
  useEffect(() => {
    const handleFilterEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ category?: 'All' | ProjectCategory; query?: string }>).detail;
      if (detail?.category) setSelectedCategory(detail.category);
      if (typeof detail?.query === 'string') setSearchQuery(detail.query);
      setCurrentPage(1);
      const el = document.getElementById('projects-archive');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    };
    window.addEventListener('portfolio:filter-projects', handleFilterEvent);
    return () => window.removeEventListener('portfolio:filter-projects', handleFilterEvent);
  }, []);

  // Reset pagination when archive filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, sortBy, showAll]);

  // Refresh ScrollTrigger whenever archive grid height changes
  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [searchQuery, selectedCategory, sortBy, currentPage, showAll]);

  // Prevent Lenis wheel hijack inside the project detail modal + support Escape close
  useEffect(() => {
    if (!selectedProject) return;

    const handleWheel = (e: Event) => {
      if (modalRef.current && modalRef.current.contains(e.target as Node)) {
        e.stopPropagation();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };

    window.addEventListener('wheel', handleWheel, { capture: true });
    window.addEventListener('touchmove', handleWheel, { capture: true });
    window.addEventListener('keydown', handleKey);

    return () => {
      window.removeEventListener('wheel', handleWheel, { capture: true });
      window.removeEventListener('touchmove', handleWheel, { capture: true });
      window.removeEventListener('keydown', handleKey);
    };
  }, [selectedProject]);

  // Category counts for chips
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    counts.set('All', ALL_PROJECTS.length);
    for (const p of ALL_PROJECTS) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    }
    return counts;
  }, []);

  // Filtered and sorted archive projects
  const filteredArchive = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_PROJECTS.filter((p) => {
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesSearch =
        q === '' ||
        p.title.toLowerCase().includes(q) ||
        p.desc.toLowerCase().includes(q) ||
        p.company.toLowerCase().includes(q) ||
        p.techTags.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    }).sort((a, b) => {
      if (sortBy === 'featured') {
        const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
        if (featDiff !== 0) return featDiff;
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      }
      if (sortBy === 'newest') return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (sortBy === 'oldest') return new Date(a.date).getTime() - new Date(b.date).getTime();
      return a.title.localeCompare(b.title);
    });
  }, [searchQuery, selectedCategory, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredArchive.length / ITEMS_PER_PAGE));
  const visibleArchive = showAll
    ? filteredArchive
    : filteredArchive.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSortBy('featured');
    setShowAll(false);
    setCurrentPage(1);
  };

  return (
    <section ref={sectionRef} className="projects-section" id="projects" data-section="projects">
      {/* ── Tier 1: Pinned Horizontal Flagship Showcase ── */}
      <div ref={pinnedRef} className="projects-pinned-band">
        <div className="projects-header">
          <div className="projects-header-top">
            <div>
              <p className="chart-label projects-designation">
                CHART IV · SELECTED WORK · {PROJECTS.length} FLAGSHIP · {ALL_PROJECTS.length} TOTAL REPOS
              </p>
              <h2 ref={titleRef} className="projects-title reveal-mask">
                Built and <em>shipped</em>.
              </h2>
            </div>

            <div className="projects-header-right">
              <a
                href="#projects-archive"
                className="archive-jump-pill chart-label"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('projects-archive')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Browse all {ALL_PROJECTS.length} projects ↓
              </a>
              <p className="chart-label projects-progress" aria-hidden="true">
                {String(activeIndex + 1).padStart(2, '0')}
                <span className="progress-sep"> / </span>
                {String(PROJECTS.length).padStart(2, '0')}
              </p>
            </div>
          </div>
        </div>

        <div className="projects-viewport">
          <div ref={trackRef} className="projects-track" onMouseMove={onSpotlight}>
            {PROJECTS.map((project, idx) => (
              <article
                key={project.id}
                className={`project-card spotlight${project.isPrivate ? ' is-private' : ''}`}
                onClick={() => setSelectedProject(project)}
              >
                <div className="project-media" aria-hidden="true">
                  <div className="project-media-top">
                    <span className="chart-label project-cat-pill">{project.category}</span>
                    <span className="chart-label project-year">{project.date.slice(0, 4)}</span>
                  </div>
                  <span className="chart-label project-media-note">
                    {project.isPrivate ? 'Under NDA · Enterprise' : project.company}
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
                    {project.techTags.slice(0, 5).map((tag) => (
                      <span key={tag} className="tech-tag">{tag}</span>
                    ))}
                  </div>

                  <div className="project-footer-action">
                    <button
                      type="button"
                      className="project-btn project-btn-plain"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProject(project);
                      }}
                    >
                      Inspect details <span>+</span>
                    </button>

                    {project.isPrivate ? (
                      <span className="project-status chart-label">
                        Confidential
                      </span>
                    ) : (
                      <a
                        href={project.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="project-btn"
                        onClick={(e) => e.stopPropagation()}
                      >
                        GitHub <span aria-hidden="true">↗</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      {/* ── Tier 2: Complete Searchable Project Archive ── */}
      <div className="projects-archive-band" id="projects-archive">
        <header className="archive-header">
          <div>
            <p className="chart-label projects-designation">
              COMPLETE CATALOG · {ALL_PROJECTS.length} REPOSITORIES &amp; CASE STUDIES
            </p>
            <h3 ref={archiveTitleRef} className="archive-title reveal-mask">
              Full Project <em>Archive</em>
            </h3>
          </div>

          <div className="archive-controls-bar">
            <div className="archive-search-wrap">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects, models, or stack (e.g. YOLOv8, RAG, AWS)..."
                className="archive-search-input"
                aria-label="Search all projects"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="archive-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="archive-sort-select"
              aria-label="Sort projects"
            >
              <option value="featured">Featured First</option>
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="alpha">Alphabetical (A–Z)</option>
            </select>
          </div>
        </header>

        {/* Category Filter Pills */}
        <div className="archive-category-bar" role="tablist" aria-label="Filter projects by category">
          {PROJECT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              className={`archive-cat-chip${selectedCategory === cat ? ' is-active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              <span>{cat}</span>
              <span className="archive-cat-count">{categoryCounts.get(cat) ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="archive-results-bar chart-label">
          <span>
            Showing {visibleArchive.length} of {filteredArchive.length} matching projects
          </span>
          <div className="archive-results-actions">
            {(searchQuery !== '' || selectedCategory !== 'All' || sortBy !== 'featured') && (
              <button type="button" className="archive-text-btn chart-label" onClick={clearFilters}>
                Clear filters
              </button>
            )}
            {filteredArchive.length > ITEMS_PER_PAGE && (
              <button
                type="button"
                className="archive-text-btn chart-label"
                onClick={() => setShowAll((prev) => !prev)}
              >
                {showAll ? 'Paginate view' : `Show all ${filteredArchive.length}`}
              </button>
            )}
          </div>
        </div>

        {/* Archive Grid */}
        {visibleArchive.length > 0 ? (
          <>
            <div className="archive-grid" onMouseMove={onSpotlight}>
              {visibleArchive.map((project) => (
                <article
                  key={project.id}
                  className={`archive-card glass spotlight${project.isPrivate ? ' is-private' : ''}`}
                  onClick={() => setSelectedProject(project)}
                >
                  <div className="archive-card-meta">
                    <span className="chart-label archive-card-cat">{project.category}</span>
                    <span className="chart-label archive-card-date">{project.date.slice(0, 7)}</span>
                  </div>

                  <h4 className="archive-card-title">{project.title}</h4>
                  <p className="archive-card-desc">{project.desc}</p>

                  <div className="archive-card-tags">
                    {project.techTags.slice(0, 4).map((tag) => (
                      <span key={tag} className="tech-tag">{tag}</span>
                    ))}
                    {project.techTags.length > 4 && (
                      <span className="tech-tag">+{project.techTags.length - 4}</span>
                    )}
                  </div>

                  <div className="archive-card-footer">
                    <span className="chart-label archive-card-company">{project.company}</span>
                    <div className="archive-card-links">
                      {project.demoLink && (
                        <a
                          href={project.demoLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="project-btn"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Live ↗
                        </a>
                      )}
                      {project.isPrivate ? (
                        <span className="project-status chart-label">NDA</span>
                      ) : (
                        <a
                          href={project.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="project-btn"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Repo ↗
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {!showAll && totalPages > 1 && (
              <div className="archive-pagination">
                <button
                  type="button"
                  className="archive-page-btn chart-label"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  ← Prev
                </button>
                <span className="chart-label archive-page-indicator">
                  Page {String(currentPage).padStart(2, '0')} / {String(totalPages).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  className="archive-page-btn chart-label"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="archive-empty glass">
            <p className="chart-label">No projects matched your filters.</p>
            <button type="button" className="archive-page-btn chart-label" onClick={clearFilters}>
              Reset archive filters
            </button>
          </div>
        )}
      </div>

      {/* ── Project Case Study Modal ── */}
      {selectedProject &&
        ReactDOM.createPortal(
          <div
            className="project-modal-backdrop"
            onClick={() => setSelectedProject(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
          >
            <div
              ref={modalRef}
              className="project-modal-card"
              data-lenis-prevent
              onClick={(e) => e.stopPropagation()}
            >
              <div className="project-modal-header">
                <div className="project-modal-eyebrow">
                  <span className="chart-label project-cat-pill">{selectedProject.category}</span>
                  <span className="chart-label">{selectedProject.company}</span>
                  <span className="chart-label">{selectedProject.date.slice(0, 7)}</span>
                </div>
                <button
                  type="button"
                  className="project-modal-close"
                  onClick={() => setSelectedProject(null)}
                  aria-label="Close project details"
                >
                  ✕
                </button>
              </div>

              <h3 id="project-modal-title" className="project-modal-title">
                {selectedProject.title}
              </h3>

              <p className="project-modal-desc">{selectedProject.desc}</p>

              {selectedProject.highlights && selectedProject.highlights.length > 0 && (
                <div className="project-modal-highlights">
                  <p className="chart-label">Architecture &amp; Key Deliverables</p>
                  <ul>
                    {selectedProject.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="project-modal-tags">
                {selectedProject.techTags.map((tag) => (
                  <span key={tag} className="tech-tag">{tag}</span>
                ))}
              </div>

              <div className="project-modal-actions">
                {selectedProject.demoLink && (
                  <a
                    href={selectedProject.demoLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="project-modal-primary"
                  >
                    Open Live Demo ↗
                  </a>
                )}
                {selectedProject.isPrivate ? (
                  <span className="project-status chart-label">
                    Source withheld · Enterprise NDA
                  </span>
                ) : (
                  <a
                    href={selectedProject.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="project-modal-primary"
                  >
                    View on GitHub ↗
                  </a>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
};

export default ProjectsShowcase;
