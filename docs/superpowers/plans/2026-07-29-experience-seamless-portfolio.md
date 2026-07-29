# Seamless Experience Section Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor `3d-interactive-timeline.tsx` and `ExperienceTimeline.tsx` to use native portfolio CSS design tokens, eliminating hardcoded dark slate classes and integrating curated technology imagery for full Dark/Light theme compatibility.

**Architecture:** Remove Tailwind `bg-slate-*` and `border-slate-*` classes from `3d-interactive-timeline.tsx`. Replace with portfolio CSS variables (`var(--clr-bg)`, `var(--glass-bg)`, `var(--clr-surface)`, `var(--clr-border)`, `var(--clr-text)`). Connect high-resolution Unsplash images in `ExperienceTimeline.tsx`.

**Tech Stack:** React 19, TypeScript, Framer Motion, CSS Variables, oxlint, Vite.

## Global Constraints

- Must type-check with zero errors via `npm run build` (`tsc -b`).
- Must pass linting with zero warnings/errors via `npm run lint` (`oxlint`).
- Must fully support both Dark Mode (`--clr-bg: #050308`) and Light Mode (`--clr-bg: #FBFBFA`).

---

### Task 1: Refactor `3d-interactive-timeline.tsx` to Native Portfolio Design Tokens

**Files:**
- Modify: `src/components/ui/3d-interactive-timeline.tsx`

- [ ] **Step 1: Replace hardcoded slate classes with CSS design tokens**

Update `3d-interactive-timeline.tsx`:

```tsx
import React, { useState, useEffect, useRef } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { useInView } from 'react-intersection-observer';

export interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  icon?: React.ReactNode;
  image?: string;
  category?: string;
  color?: string;
  link?: {
    url: string;
    text: string;
  };
  company?: string;
  location?: string;
  bullets?: string[];
  techTags?: string[];
}

interface Timeline3DProps {
  events: TimelineEvent[];
  showImages?: boolean;
  className?: string;
}

export const Timeline3D: React.FC<Timeline3DProps> = ({
  events,
  showImages = true,
  className = '',
}) => {
  const [activeEvent, setActiveEvent] = useState<string | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      setMousePosition({
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((e.clientY - rect.top) / rect.height) * 2 - 1,
      });
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('mousemove', handleMouseMove);
    }

    return () => {
      if (container) {
        container.removeEventListener('mousemove', handleMouseMove);
      }
    };
  }, []);

  return (
    <div
      className={`w-full py-12 px-4 sm:px-6 lg:px-8 overflow-hidden ${className}`}
      ref={containerRef}
    >
      <div className="max-w-7xl mx-auto relative">
        {/* Decorative elements - Floating ambient spheres using portfolio accent tokens */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full"
              animate={{
                x: [
                  `${20 + i * 12}%`,
                  `${32 + i * 8}%`,
                  `${18 + i * 10}%`,
                  `${20 + i * 12}%`,
                ],
                y: [
                  `${10 + i * 14}%`,
                  `${22 + i * 10}%`,
                  `${32 + i * 8}%`,
                  `${10 + i * 14}%`,
                ],
                scale: [1, 1.25, 1.1, 1],
              }}
              transition={{
                duration: 18 + i * 3,
                ease: 'easeInOut',
                repeat: Infinity,
                repeatType: 'loop',
              }}
              style={{
                width: `${60 + i * 25}px`,
                height: `${60 + i * 25}px`,
                background: i % 2 === 0 ? 'var(--clr-accent)' : 'var(--clr-accent-2)',
                opacity: 0.12,
                filter: 'blur(20px)',
                zIndex: 0,
              }}
            />
          ))}
        </div>

        {/* Main timeline content */}
        <motion.div
          className="relative z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
        >
          <div className="relative">
            {/* Central timeline axis line using design tokens */}
            <div
              className="absolute left-1/2 transform -translate-x-1/2 h-full w-[2px] rounded-full"
              style={{
                background: 'var(--clr-border)',
                boxShadow: '0 0 12px var(--clr-accent)',
              }}
            />

            {/* Timeline events */}
            {events.map((event, index) => {
              const isEven = index % 2 === 0;

              return (
                <TimelineItem
                  key={event.id}
                  event={event}
                  index={index}
                  isEven={isEven}
                  mousePosition={mousePosition}
                  activeEvent={activeEvent}
                  setActiveEvent={setActiveEvent}
                  showImages={showImages}
                />
              );
            })}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

interface TimelineItemProps {
  event: TimelineEvent;
  index: number;
  isEven: boolean;
  mousePosition: { x: number; y: number };
  activeEvent: string | null;
  setActiveEvent: React.Dispatch<React.SetStateAction<string | null>>;
  showImages: boolean;
}

const TimelineItem: React.FC<TimelineItemProps> = ({
  event,
  index,
  isEven,
  mousePosition,
  activeEvent,
  setActiveEvent,
  showImages,
}) => {
  const [ref, inView] = useInView({
    threshold: 0.15,
    triggerOnce: false,
  });
  const controls = useAnimation();

  useEffect(() => {
    if (inView) {
      controls.start('visible');
    }
  }, [controls, inView]);

  return (
    <motion.div
      ref={ref}
      className={`relative mb-14 md:mb-20 ${isEven ? 'md:ml-auto' : 'md:mr-auto'} md:w-1/2 flex ${
        isEven ? 'md:justify-start' : 'md:justify-end'
      }`}
      initial="hidden"
      animate={controls}
      variants={{
        hidden: {
          opacity: 0,
          x: isEven ? 40 : -40,
          y: 20,
        },
        visible: {
          opacity: 1,
          x: 0,
          y: 0,
          transition: {
            duration: 0.6,
            ease: 'easeOut',
          },
        },
      }}
    >
      {/* Central Node Pin */}
      <div
        className={`absolute left-1/2 md:left-auto ${
          isEven ? 'md:left-0' : 'md:right-0'
        } top-0 transform -translate-x-1/2 ${
          isEven ? 'md:-translate-x-1/2' : 'md:translate-x-1/2'
        } z-20`}
      >
        <motion.div
          className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer shadow-lg border"
          style={{
            background: 'var(--clr-bg)',
            borderColor: activeEvent === event.id ? 'var(--clr-accent)' : 'var(--clr-border)',
            color: 'var(--clr-accent)',
          }}
          whileHover={{ scale: 1.2 }}
          onClick={() => setActiveEvent(activeEvent === event.id ? null : event.id)}
          animate={{
            boxShadow:
              activeEvent === event.id
                ? '0 0 20px var(--clr-accent)'
                : '0 0 0px transparent',
          }}
          transition={{
            duration: 0.3,
          }}
        >
          {event.icon || (
            <span className="font-mono text-xs font-bold" style={{ color: 'var(--clr-accent)' }}>
              {index + 1}
            </span>
          )}
        </motion.div>
      </div>

      {/* Content Glass Card */}
      <motion.div
        className={`relative z-10 glass rounded-2xl overflow-hidden shadow-xl w-full md:w-[calc(100%-2.5rem)] ${
          isEven ? 'md:ml-10' : 'md:mr-10'
        }`}
        style={{
          transformStyle: 'preserve-3d',
          transform: `perspective(1000px) rotateY(${
            mousePosition.x * (isEven ? -2.5 : 2.5)
          }deg) rotateX(${mousePosition.y * -2.5}deg)`,
          borderColor: activeEvent === event.id ? 'var(--clr-accent)' : 'var(--clr-border)',
        }}
        whileHover={{
          y: -4,
          transition: { duration: 0.25 },
        }}
        onMouseEnter={() => setActiveEvent(event.id)}
        onMouseLeave={() => setActiveEvent(null)}
      >
        {showImages && event.image && (
          <div className="relative h-44 sm:h-48 overflow-hidden border-b" style={{ borderColor: 'var(--clr-border)' }}>
            <motion.img
              src={event.image}
              alt={event.title}
              className="w-full h-full object-cover"
              initial={{ scale: 1.1 }}
              animate={{
                scale: activeEvent === event.id ? 1.05 : 1,
              }}
              transition={{ duration: 0.5 }}
            />
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(to top, var(--clr-bg) 0%, transparent 80%)',
              }}
            />

            {event.category && (
              <div className="absolute top-3 right-3 z-10">
                <span
                  className="font-mono text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-md border"
                  style={{
                    background: event.category === 'PFE' ? 'var(--clr-accent)' : 'var(--clr-accent-2)',
                    color: 'var(--clr-bg)',
                    borderColor: 'rgba(255,255,255,0.2)',
                  }}
                >
                  {event.category}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="p-6 md:p-7">
          <div className="flex items-center justify-between mb-2">
            <span
              className="font-mono text-xs font-semibold tracking-wider"
              style={{ color: 'var(--clr-accent)' }}
            >
              {event.date}
            </span>

            <motion.div
              className="w-2.5 h-2.5 rounded-full"
              style={{ background: 'var(--clr-accent)' }}
              animate={{
                scale: [1, 1.4, 1],
                opacity: [0.6, 1, 0.6],
              }}
              transition={{
                repeat: Infinity,
                duration: 2,
                repeatType: 'reverse',
              }}
            />
          </div>

          {event.company && (
            <h4
              className="text-xs font-mono font-semibold mb-1 uppercase tracking-wide opacity-90"
              style={{ color: 'var(--clr-accent-2)' }}
            >
              {event.company} {event.location ? `· ${event.location}` : ''}
            </h4>
          )}

          <h3
            className="text-xl md:text-2xl font-display font-medium mb-3 leading-snug"
            style={{ color: 'var(--clr-text)' }}
          >
            {event.title}
          </h3>

          {event.bullets && event.bullets.length > 0 ? (
            <ul
              className="space-y-2 mt-3 pt-3 border-t"
              style={{ borderColor: 'var(--clr-border)' }}
            >
              {event.bullets.map((bullet, bi) => (
                <li
                  key={bi}
                  className="text-xs md:text-sm leading-relaxed flex items-start gap-2.5"
                  style={{ color: 'var(--clr-text-dim)' }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 opacity-80"
                    style={{ background: 'var(--clr-accent)' }}
                  />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p
              className="text-xs md:text-sm leading-relaxed mt-2"
              style={{ color: 'var(--clr-text-dim)' }}
            >
              {event.description}
            </p>
          )}

          {event.techTags && event.techTags.length > 0 && (
            <div
              className="flex flex-wrap gap-1.5 mt-4 pt-3 border-t"
              style={{ borderColor: 'var(--clr-border)' }}
            >
              {event.techTags.map((tag) => (
                <span
                  key={tag}
                  className="font-mono text-[11px] px-2.5 py-0.5 rounded-full border"
                  style={{
                    background: 'var(--clr-surface)',
                    color: 'var(--clr-text-dim)',
                    borderColor: 'var(--clr-border)',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <motion.div
          className="absolute bottom-0 left-0 h-1"
          style={{ background: 'var(--clr-accent)' }}
          initial={{ width: '0%' }}
          animate={{ width: activeEvent === event.id ? '100%' : '0%' }}
          transition={{ duration: 0.4 }}
        />
      </motion.div>
    </motion.div>
  );
};

export default Timeline3D;
```

- [ ] **Step 2: Update `ExperienceTimeline.tsx` to use Unsplash imagery**

Update `ExperienceTimeline.tsx`:

```tsx
import React from 'react';
import Timeline3D, { type TimelineEvent } from '../ui/3d-interactive-timeline';
import { EXPERIENCES } from '../../data/portfolio-data';
import { TbBrain, TbSparkles, TbEye, TbChartHistogram, TbHeartbeat } from 'react-icons/tb';
import './ExperienceTimeline.css';

const EVENT_ICONS: Record<string, React.ReactNode> = {
  lear: <TbBrain className="text-xl" style={{ color: 'var(--clr-accent)' }} />,
  '3dsf': <TbSparkles className="text-xl" style={{ color: 'var(--clr-accent-2)' }} />,
  technocolabs: <TbEye className="text-xl" style={{ color: 'var(--clr-accent)' }} />,
  capgemini: <TbChartHistogram className="text-xl" style={{ color: 'var(--clr-accent-2)' }} />,
  wws: <TbHeartbeat className="text-xl" style={{ color: 'var(--clr-accent)' }} />,
};

const EVENT_IMAGES: Record<string, string> = {
  lear: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
  '3dsf': 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
  technocolabs: 'https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=1200&q=80',
  capgemini: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80',
  wws: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80',
};

const timelineEvents: TimelineEvent[] = EXPERIENCES.map((exp) => ({
  id: exp.id,
  date: exp.period,
  title: exp.role,
  company: exp.company,
  location: exp.location,
  description: exp.bullets[0] || '',
  bullets: exp.bullets,
  techTags: exp.techTags,
  icon: EVENT_ICONS[exp.id],
  image: EVENT_IMAGES[exp.id],
  category: exp.id === 'lear' || exp.id === '3dsf' ? 'PFE' : 'INTERNSHIP',
}));

export const ExperienceTimeline: React.FC = () => {
  return (
    <section className="experience-section" id="experience" data-section="experience">
      <header className="experience-header">
        <p className="chart-label experience-eyebrow">CHART III · EXPERIENCE TIMELINE · 5 ROLES</p>
        <h2 className="experience-title">
          Professional journey, <em>visualized</em>.
        </h2>
        <p className="experience-subtitle">
          An interactive timeline tracking engineering roles, intelligent AI pipelines, and deep learning research.
        </p>
      </header>

      <div className="experience-timeline-wrapper">
        <Timeline3D events={timelineEvents} showImages={true} />
      </div>
    </section>
  );
};

export default ExperienceTimeline;
```

- [ ] **Step 3: Build & Lint Verification**

Run: `npm run build && npm run lint`
Expected: 0 errors.

- [ ] **Step 4: Commit and Push**

```bash
git add src/components/ui/3d-interactive-timeline.tsx src/components/ExperienceTimeline/ExperienceTimeline.tsx
git commit -m "style(experience): integrate 3D timeline seamlessly with native design tokens and curated imagery"
git push origin main
```
