# 3D Interactive Timeline Experience Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enhance the portfolio's Experience section with curated Unsplash tech images, glowing category badges, 3D tilt effects, and design system integration using Framer Motion.

**Architecture:** Update `ExperienceTimeline.tsx` to supply image URLs and category metadata from `EXPERIENCES` to `Timeline3D`, then update `3d-interactive-timeline.tsx` to render the image header, category badge, and styling.

**Tech Stack:** React 19, TypeScript, Framer Motion, Tailwind CSS, oxlint, Vite.

## Global Constraints

- Must type-check with zero errors via `npm run build` (`tsc -b`).
- Must pass linting with zero warnings/errors via `npm run lint` (`oxlint`).
- Must preserve responsive 3D tilt perspective and smooth expandable bullet toggling.
- All styles must respect portfolio CSS variables (`var(--clr-bg)`, `var(--clr-accent)`, etc.) or clean Tailwind utility classes.

---

### Task 1: Update `ExperienceTimeline.tsx` with Unsplash Images & Metadata

**Files:**
- Modify: `src/components/ExperienceTimeline/ExperienceTimeline.tsx`

**Interfaces:**
- Consumes: `EXPERIENCES` from `src/data/portfolio-data.ts`, `TimelineEvent` from `src/components/ui/3d-interactive-timeline.tsx`.
- Produces: `timelineEvents` array with `image` and `category` fields populated, and `showImages={true}` passed to `Timeline3D`.

- [ ] **Step 1: Inspect `ExperienceTimeline.tsx` mapping logic**

Check existing mapping of `EXPERIENCES` to `TimelineEvent[]`.

- [ ] **Step 2: Add image URLs and category assignment**

Update `ExperienceTimeline.tsx`:

```tsx
import React from 'react';
import Timeline3D, { type TimelineEvent } from '../ui/3d-interactive-timeline';
import { EXPERIENCES } from '../../data/portfolio-data';
import { TbBrain, TbSparkles, TbEye, TbChartHistogram, TbHeartbeat } from 'react-icons/tb';
import './ExperienceTimeline.css';

const EVENT_ICONS: Record<string, React.ReactNode> = {
  lear: <TbBrain className="text-amber-300 text-xl" />,
  '3dsf': <TbSparkles className="text-sky-300 text-xl" />,
  technocolabs: <TbEye className="text-purple-300 text-xl" />,
  capgemini: <TbChartHistogram className="text-blue-300 text-xl" />,
  wws: <TbHeartbeat className="text-emerald-300 text-xl" />,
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
        <Timeline3D
          events={timelineEvents}
          backgroundColor="bg-transparent"
          showImages={true}
        />
      </div>
    </section>
  );
};

export default ExperienceTimeline;
```

- [ ] **Step 3: Run build to verify type safety**

Run: `npm run build`
Expected: PASS (`tsc -b` completes with 0 errors).

- [ ] **Step 4: Commit changes**

```bash
git add src/components/ExperienceTimeline/ExperienceTimeline.tsx
git commit -m "feat(experience): map Unsplash images and category metadata to timeline events"
```

---

### Task 2: Update `3d-interactive-timeline.tsx` UI Layout & Category Badges

**Files:**
- Modify: `src/components/ui/3d-interactive-timeline.tsx`

**Interfaces:**
- Consumes: `TimelineEvent` (with `image`, `category`, `bullets`, `techTags`).
- Produces: Enhanced 3D timeline item cards featuring top image headers, glowing category chips, and mouse tilt perspective.

- [ ] **Step 1: Update `TimelineItem` rendering in `3d-interactive-timeline.tsx`**

Enhance the card layout to render the image header with gradient fade overlay and category tag chip:

```tsx
{showImages && event.image && (
  <div className="relative h-44 sm:h-48 overflow-hidden border-b border-[var(--clr-border)]">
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
    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/40 to-transparent" />
    
    {event.category && (
      <div className="absolute top-3 right-3 z-10">
        <span className="bg-emerald-500/90 backdrop-blur-md text-white font-mono text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-lg border border-emerald-400/30">
          {event.category}
        </span>
      </div>
    )}
  </div>
)}
```

- [ ] **Step 2: Verify `npm run build` and `npm run lint`**

Run: `npm run build && npm run lint`
Expected: Both commands complete successfully with 0 errors.

- [ ] **Step 3: Commit changes**

```bash
git add src/components/ui/3d-interactive-timeline.tsx
git commit -m "style(experience): enhance Timeline3D cards with image headers and category badges"
```

---

### Task 4: Final Build & Lint Verification

**Files:**
- Touch: `src/components/ExperienceTimeline/ExperienceTimeline.tsx`, `src/components/ui/3d-interactive-timeline.tsx`

- [ ] **Step 1: Run full production build**

Run: `npm run build`
Expected: Exit code 0.

- [ ] **Step 2: Run linter**

Run: `npm run lint`
Expected: Exit code 0.

- [ ] **Step 3: Final Commit & Push**

```bash
git add .
git commit -m "feat(experience): complete 3D interactive experience timeline integration"
git push origin main
```
