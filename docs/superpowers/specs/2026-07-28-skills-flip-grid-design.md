# Skills Section Redesign — Flip Card Grid

**Date:** 2026-07-28  
**Replaces:** `SkillsField` (physics-gravity orb cloud)  
**New component:** `SkillsGrid`

---

## Goal

Replace the physics-based orb cloud with a 3D CSS flip-card grid. 8 cards — one per skill category. Each card has a visually rich front face and a skill-chip back face revealed on hover. One card starts pre-flipped on load. Only one card is open at a time. Fully responsive across all screen sizes.

---

## Component Architecture

**New files:**
- `src/components/SkillsGrid/SkillsGrid.tsx`
- `src/components/SkillsGrid/SkillsGrid.css`

**Modified files:**
- `src/App.tsx` — swap `<SkillsField />` for `<SkillsGrid />`

**Deleted files:**
- `src/components/SkillsField/SkillsField.tsx`
- `src/components/SkillsField/SkillsField.css`
- `src/hooks/useGravityField.ts` — no longer consumed
- `src/hooks/useFieldLayout.ts` — no longer consumed

**Kept files:**
- `src/hooks/useSkillUsage.ts` — still used by `SkillsGrid` to mark "battle-tested" chips
- `src/hooks/usePrefersReducedMotion.ts` — still used for motion fallback
- `src/hooks/useReveal.ts` — still used for the section title reveal animation

**Data sources:**
- `SKILLS` from `portfolio-data.ts` — 8 categories, each with `{ id, name, icon, items[] }`
- `EXPERIENCES` from `portfolio-data.ts` — passed to `computeSkillUsage` to identify which skills appear in real roles

---

## Card HTML Structure

Each card uses a three-layer DOM pattern for CSS 3D flipping:

```
<article class="skill-card" aria-expanded="false|true" aria-label="Deep Learning & CV — 8 skills">
  <div class="skill-card-scene">        ← sets perspective
    <div class="skill-card-inner">      ← rotates on flip; transform-style: preserve-3d
      <div class="skill-card-front">   ← visible at rest; backface-visibility: hidden
      <div class="skill-card-back">    ← visible when flipped; rotateY(180deg) pre-applied
    </div>
  </div>
</article>
```

The `article` is `role="button"` with `tabIndex=0` for keyboard access.

---

## Front Face Design

Centered vertically and horizontally. Three elements stacked:

1. **Icon ring** — emoji character inside a 92×92px circle. The circle uses a semi-transparent accent-colored background (`rgba(var(--clr-accent-rgb), 0.12)`) with a `box-shadow: 0 0 28px rgba(var(--clr-accent-rgb), 0.18)` outer glow. Emoji rendered at 40px.

2. **Category name** — Bodoni Moda, `1.25rem`, `font-weight: 600`, `color: var(--clr-text)`. 16px margin below the icon ring.

3. **Skill count** — IBM Plex Mono, `0.7rem`, `letter-spacing: var(--tracking-mono)`, `color: var(--clr-text-dim)`. Format: `08 SKILLS` (zero-padded, uppercase). 10px margin below the name.

Card background: `var(--glass-bg)` + `backdrop-filter: blur(16px)` + `border: 1px solid var(--clr-border)`. Border-radius: `var(--radius-lg)` (24px). A subtle accent-tinted top border line (`2px solid rgba(var(--clr-accent-rgb), 0.3)`) distinguishes the card from a plain glass panel.

---

## Back Face Design

Two sections stacked:

**Header (top ~28px):**
- Category emoji + name in a small row
- IBM Plex Mono eyebrow style (`0.65rem`, `letter-spacing: var(--tracking-mono)`, `color: var(--clr-accent)`)
- 1px separator line beneath

**Skill chips (flex-wrap):**
- Each skill rendered as a pill: `font-family: var(--font-mono)`, `font-size: 0.68rem`, `padding: 5px 12px`, `border-radius: var(--radius-full)`, `border: 1px solid var(--clr-border)`, `background: rgba(var(--clr-bg-rgb), 0.6)`
- "Battle-tested" chips — those with `usageCount > 0` from `computeSkillUsage` — get a `::after` pulsing dot (3×3px, `var(--clr-accent-3)`, uses the shared `availPulse` keyframes already in `index.css`)
- Gap: 6px between chips

Back face background: slightly darker than front — `rgba(var(--clr-bg-rgb), 0.85)` + same blur + accent border (`1px solid rgba(var(--clr-accent-rgb), 0.25)`).

---

## Interaction Model

**State:** `flippedId: string | null` — the `id` of the currently open category card. Initialized to `'genai'` (Generative AI & LLM — the user's core specialty, position 3 in the 4-col grid).

**Hover (pointer: fine):**
- `onMouseEnter` card → `setFlippedId(cat.id)`
- `onMouseLeave` the *entire grid container* → `setFlippedId('genai')` (reset to default, not null, so the section never looks empty)

**Touch / click (pointer: coarse):**
- `onClick` → toggle: if already open, close it (`setFlippedId(null)`); else open it (`setFlippedId(cat.id)`)

**Keyboard:**
- `onFocus` card → `setFlippedId(cat.id)` (same as hover)
- `onBlur` grid container → `setFlippedId('genai')` (reset to default)

**`aria-expanded`:** set to `"true"` on the currently open card, `"false"` on all others.

---

## Animation

**Flip:** CSS transition on `.skill-card-inner`:
```css
transition: transform 0.55s var(--ease-out);
```
Flipped state adds class `is-flipped` → `transform: rotateY(180deg)`.

**`prefers-reduced-motion`:** Disable the rotation entirely. Instead crossfade front/back using `opacity` transitions (`0.25s ease`). Front face opacity goes `1→0`; back face opacity `0→1`. No perspective transform.

**Hover lift:** Non-flipped cards get a subtle `translateY(-4px)` + slightly brighter border on `hover` — signals interactivity without obscuring the grid.

---

## Grid Layout & Responsive Breakpoints

```
≥ 1024px  →  4 columns × 2 rows   card min-height: 220px
640–1023px →  3 columns × 3 rows   card min-height: 240px  (8th card spans or is centered)
< 640px   →  2 columns × 4 rows   card min-height: 260px
```

Gap between cards: `16px` desktop, `12px` mobile.

Section structure:
```
<section id="skills" data-section="skills">
  <header>          ← designation eyebrow + h2 + note
  <div.skills-grid> ← the 8 cards
</section>
```

Section padding: `12vh 6vw 10vh` (identical to other full-bleed sections in the site).

For the 8th card in 3-col layout (which leaves a gap in row 3): it is left-aligned, no centering hack — a natural wrap is cleaner than a forced center.

---

## Accent Color RGB Variables

The existing CSS already defines `--clr-accent`, `--clr-accent-2`, `--clr-accent-3` but not their RGB splits. The component will use inline `rgba()` with hardcoded dark-theme values for the glow effects, or add `--clr-accent-rgb: 197, 168, 128` to `:root` in `index.css` to enable `rgba(var(--clr-accent-rgb), 0.18)` syntax. The spec calls for adding this token to keep CSS clean.

Light theme value: `--clr-accent-rgb: 140, 115, 85` (matches existing `#8C7355` light accent).

---

## What Does NOT Change

- The section `id="skills"` and `data-section="skills"` attributes — navbar scroll targeting and GSAP ScrollTrigger hooks depend on these
- The `chart-label` and `reveal-mask` utility classes — used in the section header
- `useReveal` on the `<h2>` — entrance animation on scroll
- The `availPulse` keyframes in `index.css` — reused for battle-tested chip dots
- All other sections of the portfolio — this is a self-contained component swap

---

## Self-Review

- No TBDs or placeholders.
- Accent RGB token addition is explicit and scoped to `:root` + `[data-theme='light']`.
- Interaction model covers hover, touch, and keyboard explicitly with no ambiguity.
- Responsive breakpoints are concrete pixel values, not vague "small/medium/large".
- 8th card in 3-col layout explicitly decided (left-align, no centering hack).
- `prefers-reduced-motion` fallback is fully specified (crossfade, not just "disable animation").
- Files to delete are enumerated; no dead code left behind.
- `SkillsGrid` is self-contained — no new dependencies, no global state.
