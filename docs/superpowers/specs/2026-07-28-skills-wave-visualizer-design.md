# Animated Wave Visualizer Skills Section Design Specification

## Overview
Redesign the Skills section (`src/components/SkillsGrid/SkillsGrid.tsx`) into an interactive, high-impact Skills Showcase featuring:
1. An animated full-canvas wave/frequency spectrum visualizer background (customizable canvas shader rendering glowing indigo wave streams).
2. Glassmorphic 3D skill cards styling based on the `schema-card-with-animated-wave-visualizer` component prompt.
3. Horizontal auto-play carousel that transitions cards every 5 seconds, while supporting manual smooth drag, swipe, and scroll interactions.
4. Seamless integration into the existing React 19 + TypeScript + Vite + hand-written CSS architecture (no Tailwind setup forced unless required, matching native CSS variables and glassmorphic design tokens).

## Architecture & Data Flow
- **Component File Structure:**
  - `src/components/SkillsGrid/WaveVisualizerCanvas.tsx`: Dedicated canvas background component rendering the mathematical wave function stream with high performance (`requestAnimationFrame`).
  - `src/components/SkillsGrid/SkillsGrid.tsx`: Main section composing header, canvas background, horizontal track, navigation controls, and timer logic.
  - `src/components/SkillsGrid/SkillsGrid.css`: Hand-crafted CSS extending existing portfolio design system tokens, animations (`animate-float`, `gradient-border`, `inner-glow`, `glass`), and responsive styling.
  - Optional fallback wrapper at `src/components/ui/schema-card-with-animated-wave-visualizer.tsx` for template/shadcn compatibility.

- **Data Integration:**
  - Uses existing `SKILLS` and `EXPERIENCES` from `src/data/portfolio-data.ts`.
  - Integrates `useSkillUsage` to display real project usage badges on each skill card.

- **Carousel & Timing:**
  - Auto-play timer advances card index every 5000ms.
  - Timer pauses on hover/touch/drag to ensure smooth UX.
  - Manual scroll/drag updates active index and scroll offset dynamically.

## Plan Verification
- Builds cleanly via `npm run build` (`tsc -b`).
- Passes oxlint with zero warnings/errors (`npm run lint`).
