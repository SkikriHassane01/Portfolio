# Design Spec: Seamless Portfolio Experience Section Integration

**Date:** 2026-07-29  
**Status:** Approved  

---

## 1. Overview
Redesign the Experience section (`3d-interactive-timeline.tsx` & `ExperienceTimeline.tsx`) to seamlessly integrate with the portfolio's stellar classification design tokens (`var(--clr-bg)`, `var(--clr-surface)`, `var(--clr-border)`, `var(--clr-accent)`, `var(--clr-text)`), providing full dark/light theme compatibility, 3D interactive tilt cards, and curated high-resolution technology images.

---

## 2. Token-Driven Visual Design & Theme Compatibility

### Dark Mode (`--clr-bg: #050308`) & Light Mode (`--clr-bg: #FBFBFA`)
- **Card Background:** `background: var(--clr-surface);` with `backdrop-filter: var(--glass-blur);` and `border: var(--glass-border);`.
- **Typography:**
  - Role Title: `font-family: var(--font-display);` using `var(--clr-text)`.
  - Company & Location: `font-family: var(--font-mono);` using `var(--clr-accent-2)`.
  - Period Date Badge: `font-family: var(--font-mono);` using `var(--clr-accent)`.
  - Bullets & Body: `var(--clr-text-dim)`.
- **Category Badges:**
  - `PFE`: Pill badge styled with `var(--clr-accent)` background and dark/contrast text.
  - `INTERNSHIP`: Pill badge styled with `var(--clr-accent-2)` background.
- **Floating Ambient Spheres & Central Line:**
  - Central axis: `background: var(--clr-border);` with glowing box-shadow using `var(--clr-accent)`.
  - Ambient spheres: Soft radial glows using `var(--clr-accent)` and `var(--clr-accent-2)` with 15% opacity.

---

## 3. High-Resolution Technology Image Mapping

Curated Unsplash imagery matching each role:
- **Lear Corporation (`lear`):** RAG & AI Agent Dashboard (`https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80`)
- **3D Smart Factory (`3dsf`):** AI EdTech & Code Tree (`https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80`)
- **Technocolabs (`technocolabs`):** Computer Vision Pose & GenAI (`https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=1200&q=80`)
- **Capgemini (`capgemini`):** Automotive Variation Data (`https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80`)
- **World Wise Solutions (`wws`):** Healthcare AI Diagnostics (`https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80`)

---

## 4. Verification Plan
- `npm run build`: Verify TypeScript compilation.
- `npm run lint`: Verify oxlint pass.
- Push to GitHub main branch.
