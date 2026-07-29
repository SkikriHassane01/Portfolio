# Design Spec: 3D Interactive Experience Timeline Integration

**Date:** 2026-07-29  
**Status:** Approved  

---

## 1. Overview
The goal is to update the Experience section of the portfolio to match the **3D Interactive Timeline** template style, incorporating curated Unsplash technology images for each experience entry, responsive 3D tilt effects, floating category badges, and domain icons.

---

## 2. Unsplash Image Mapping & Data Pipeline

Each experience in `portfolio-data.ts` (or mapped in `ExperienceTimeline.tsx`) is assigned a high-resolution, relevant Unsplash image:

| Experience ID | Role / Company | Image Topic | Unsplash Image URL | Category Tag |
|---|---|---|---|---|
| `lear` | PFE — Intelligent RAG System (Lear Corp) | Data Analytics / AI Dashboard | `https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80` | `PFE` |
| `3dsf` | PFE — AI System for Course Gen (3D Smart Factory) | AI EdTech & Neural Code | `https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80` | `PFE` |
| `technocolabs` | Deep Learning Internship (Technocolabs) | Computer Vision & GenAI | `https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=1200&q=80` | `INTERNSHIP` |
| `capgemini` | Data Analysis Internship (Capgemini) | Automotive Variation Data | `https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80` | `INTERNSHIP` |
| `wws` | Machine Learning Internship (WWS) | Healthcare AI Diagnostics | `https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80` | `INTERNSHIP` |

---

## 3. UI Component Structure & Specifications

### `ExperienceTimeline.tsx`
- Maps `EXPERIENCES` to `TimelineEvent[]` including `image`, `category`, `icon`, `bullets`, and `techTags`.
- Passes `showImages={true}` to `Timeline3D`.

### `Timeline3D.tsx` (`TimelineItem`)
- **Card Banner Image:**
  - Renders top image container (`h-44 md:h-48`) when `showImages` and `event.image` are present.
  - Image features zoom animation on active/hover state (`scale: 1.05`).
  - Bottom gradient overlay (`from-slate-900/90 via-slate-900/40 to-transparent`) for seamless transition.
  - Category badge overlay in top-right corner (`PFE` / `INTERNSHIP`) with glowing accent background.
- **Card Content:**
  - Period date badge + Category tag.
  - Company name & location pin.
  - Role title in font-display.
  - Expandable bullet points and tech chips.
- **3D Tilt & Lighting:**
  - `perspective(1000px) rotateY(...) rotateX(...)` based on container mouse position.
  - Central timeline axis with glowing pin nodes containing React Icons (`TbBrain`, `TbSparkles`, `TbEye`, `TbChartHistogram`, `TbHeartbeat`).

---

## 4. Theme & Responsiveness
- Uses CSS design tokens (`var(--clr-bg)`, `var(--clr-card)`, `var(--clr-border)`, `var(--clr-accent)`) to ensure complete compatibility across dark and light themes.
- Responsive breakpoints (`md:w-1/2`, alternating left/right alignment, single column stacked layout on mobile `<768px`).

---

## 5. Verification Plan
- `npm run build`: Verify zero TypeScript or Vite build errors.
- `npm run lint`: Confirm no oxlint warnings/errors.
