# Design Spec: Skills Section Redesign — "Gravity Field"

## Context & Objectives

The prior Skills section redesign (Network Constellation + Equalizer Matrix dual-view) technically worked but did not land: the network graph read as low-quality, and the equalizer bars were animated with arbitrary heights that carried no real meaning — a generic effect bolted onto the data rather than derived from it.

The user asked for a complete rethink that:
1. Moves away from the star/constellation metaphor entirely.
2. Feels clean, unique, and premium — "the best of the best" UI/UX.
3. Includes real effects, visualization, and interaction — not static cards.
4. Brings something genuinely new to the site, not a repeat of patterns used elsewhere (tilt+spotlight in About, horizontal pin in Projects, counter-scroll marquee in Certifications).

This spec replaces the entire `SkillsConstellation` component (view toggle, network graph, equalizer matrix) with a single unified concept: **Gravity Field** — an interactive, physics-driven cloud of skill orbs.

**Component will be renamed** from `SkillsConstellation` to `SkillsField` (directory: `src/components/SkillsField/`) since the constellation metaphor and all its code (LANE positions, `buildConstellation`, star/edge SVG rendering, dual-view toggle) are being fully removed, not extended. `App.tsx` will be updated to import and render `SkillsField` in place of `SkillsConstellation`.

---

## 1. Data Model

### 1.1 Real usage cross-reference
Add a new pure utility, `src/hooks/useSkillUsage.ts`, exporting a function:

```ts
export interface SkillUsage {
  skill: string;
  categoryId: string;
  usageCount: number;
  usedIn: string[]; // Experience.company values, in EXPERIENCES order
}

export function computeSkillUsage(
  skills: SkillCategory[],
  experiences: Experience[],
): SkillUsage[]
```

For each `skill` in each category's `items`, scan every `Experience.techTags`. A match is a case-insensitive exact string match (`tag.trim().toLowerCase() === skill.trim().toLowerCase()`). Collect the list of matching `Experience.company` values into `usedIn`, and `usageCount = usedIn.length`. Skills with no matches get `usageCount: 0, usedIn: []` — they remain fully valid entries, not filtered out.

This is a pure function (no hooks inside despite the filename prefix, kept for naming consistency with the rest of `src/hooks/`) so it can be called directly inside `useMemo`.

### 1.2 Deterministic orb weight
Reuse the existing seeded-RNG pattern (`rng`/`hashString` from `src/hooks/useSeededConstellation.ts` — exported for reuse, or duplicated locally if exporting changes that file's public surface unacceptably; duplication is acceptable here since the functions are ~10 lines and constellation code is being deleted anyway, so **duplicate them locally** into the new field-layout module rather than importing from a file slated for removal).

Orb weight: `0.85 + hashedRandom(skill) * 0.3` → a 0.85×–1.15× scale multiplier applied to a base orb size. Deterministic per skill name string, stable across re-renders and reloads.

### 1.3 Home position layout
New module `src/hooks/useFieldLayout.ts`:

```ts
export interface FieldOrb {
  id: string;         // skill name, used as React key
  categoryId: string;
  label: string;
  x: number;           // 0–1, fraction of canvas width
  y: number;           // 0–1, fraction of canvas height
  weight: number;       // 0.85–1.15
}

export function buildFieldLayout(
  skills: SkillCategory[],
  usage: SkillUsage[],
): FieldOrb[]
```

Positions are generated with the same Poisson-ish rejection-sampling approach as `buildConstellation` (seed = hash of the skill's `id` — i.e. `${categoryId}:${label}` — for full-layout stability), but instead of one shared 0–1 canvas, each category is assigned a **soft home zone**: the 8 categories are laid out in a fixed, deterministic loose grid of zone centers (not a rigid visible grid — just bias values), e.g.:

```ts
const ZONES: Record<string, { cx: number; cy: number }> = {
  lang:    { cx: 0.14, cy: 0.28 },
  ml:      { cx: 0.34, cy: 0.62 },
  dl:      { cx: 0.56, cy: 0.22 },
  genai:   { cx: 0.78, cy: 0.55 },
  viz:     { cx: 0.20, cy: 0.78 },
  db:      { cx: 0.62, cy: 0.82 },
  fw:      { cx: 0.86, cy: 0.20 },
  devops:  { cx: 0.42, cy: 0.42 },
};
```

Each skill's final `(x, y)` is `zoneCenter + rejection-sampled offset within a radius (e.g. 0.16)`, clamped to `[0.05, 0.95]` on both axes so no orb sits flush against the canvas edge. This keeps same-domain orbs visually loose-clustered (not overlapping, not gridded) without needing a rigid grid.

---

## 2. Component Structure

**Files:**
- Create: `src/components/SkillsField/SkillsField.tsx`
- Create: `src/components/SkillsField/SkillsField.css`
- Create: `src/hooks/useSkillUsage.ts`
- Create: `src/hooks/useFieldLayout.ts`
- Create: `src/hooks/useGravityField.ts` (the physics simulation, see §3)
- Delete: `src/components/SkillsConstellation/SkillsConstellation.tsx`
- Delete: `src/components/SkillsConstellation/SkillsConstellation.css`
- Delete: `src/hooks/useSeededConstellation.ts` (only consumer was `SkillsConstellation`)
- Modify: `src/App.tsx` — swap the `SkillsConstellation` import/usage for `SkillsField`

### 2.1 Header
Kept structurally similar to the current section (reusing established site rhythm — eyebrow + `reveal-mask` title), but copy and controls change:
- Eyebrow: `CHART II · TECHNICAL TOOLKIT · {SKILLS.length} DOMAINS`
- Title: `The stack, in motion.` (replaces "mapped & measured" — no more chart/measurement framing since there's no fake chart)
- Note: `Every skill is real. Hover to see where it's been used.`
- **No view-mode toggle** — Gravity Field is the only view; the toggle UI is removed entirely along with the equalizer code path.

### 2.2 Filter chips
A horizontal row of glassmorphic pill buttons (reusing the `.skills-view-toggle`/`.toggle-btn` visual language, renamed to `.field-filter-bar`/`.field-filter-chip` since it's a different control): `All` (default active) plus one chip per `SKILLS` category (`cat.icon` + `cat.name`). Clicking sets `activeCategory: string | null` state (`null` = "All").

### 2.3 Canvas
A full-width, fixed-aspect-ratio (`min-height: 62vh` on desktop, matching the old viewport height so section rhythm/spacing on the page doesn't shift) relatively-positioned container. Each `FieldOrb` renders as an absolutely-positioned `<button>` (real interactive element, not a styled `div`) at its **current simulated position** (see §3), sized by `weight`, labeled with the skill name.

---

## 3. Physics Simulation — `useGravityField`

```ts
export interface GravityFieldOptions {
  orbs: FieldOrb[];             // home positions, 0–1 space
  containerRef: RefObject<HTMLDivElement>;
  disabled: boolean;             // true under reduced-motion / compact
}

export function useGravityField(options: GravityFieldOptions): {
  positions: Map<string, { x: number; y: number }>; // live pixel positions, keyed by orb.id
}
```

Implementation approach (no new dependency — plain `requestAnimationFrame` loop, consistent with `useScrollVelocity`/`useReveal`'s existing polling style):
- On mount/resize, convert each orb's `(x, y)` fraction into pixel-space home coordinates based on `containerRef`'s current `getBoundingClientRect()`.
- Maintain a mutable `{ x, y, vx, vy }` per orb in a ref (not React state — state updates would thrash re-renders at 60fps).
- Each animation frame:
  1. **Spring-to-home:** `ax = (homeX - x) * SPRING_K`, same for `ay`. `SPRING_K ≈ 0.02`.
  2. **Cursor repulsion:** track pointer position via a `pointermove` listener on the container (falls back to no repulsion if pointer is outside). If `dist(orb, pointer) < REPEL_RADIUS` (e.g. 110px), apply a force inversely proportional to distance, capped at a max magnitude, pushing the orb away from the pointer.
  3. **Damping:** `vx *= DAMPING` (`≈0.85`) each frame to prevent oscillation/jitter.
  4. Integrate: `vx += ax; vy += ay; x += vx; y += vy`.
- Positions are pushed into a `Map` ref and mirrored into React state at a **throttled** rate (e.g. via `flushSync`-free plain `setState` called every frame is fine here since the map reference changes, not 41 individual re-renders — React batches; if profiling later shows jank, this is the one place allowed to diverge from "no premature optimization," documented inline).
- When `activeCategory` changes (filter chip clicked), don't re-run the whole hook — instead expose a `setTargetOverride(id, {x,y} | null)` style escape hatch: simplest correct approach is that `useGravityField` recomputes each orb's **effective home position** as `activeCategory === null || orb.categoryId === activeCategory ? clusterPosition(orb) : edgePosition(orb)`, recalculated via `useMemo` keyed on `activeCategory`. Non-matching orbs' `homeX/homeY` become a position near the canvas edge (deterministic per orb, pushed outward from center) and their target opacity (tracked alongside position) drops to `0.15`; matching orbs' home becomes a tighter packed cluster around the canvas center. The spring simulation naturally animates the transition since it always eases toward whatever the current home is — no separate animation code path needed.
- `disabled: true` short-circuits the whole rAF loop; positions are simply the raw home `(x,y)*canvasSize` with no simulation, updated once on layout and on resize.

**Constants** (`SPRING_K`, `DAMPING`, `REPEL_RADIUS`, repulsion max magnitude) live as named constants at the top of the hook file, not magic numbers inline, so they're easy to tune during implementation without hunting through the simulation loop.

---

## 4. Orb Detail (hover/focus)

- On `mouseenter`/`focus` of an orb button, set `activeOrbId` state.
- Render a single glass detail card (`.orb-detail-card`, reusing `.glass` utility) absolutely positioned near the active orb's live pixel position (offset above/below depending on which half of the canvas the orb is in, so it never clips off-screen).
- Card content: skill name (bold), category name (chart-label style), and — only if `usageCount > 0` — `Used in: {usedIn.join(', ')}`. If `usageCount === 0`, omit the "Used in" line entirely (no "Used in: —" placeholder text).
- `mouseleave`/`blur` clears `activeOrbId` after a short delay (150ms) so moving from the orb into the card itself (if ever needed) doesn't flicker — implemented as a `setTimeout` cleared on re-entry, matching the toast-dismiss pattern already used in `ContactFooter.tsx`.

---

## 5. Visual Style

- Orbs: `.field-orb` — glass pill (`.glass` utility class), `border-radius: var(--radius-full)`, padding scaled by `weight`, font `var(--font-mono)` at `0.75rem`, `letter-spacing: var(--tracking-mono)`.
- Domain color-coding: each category maps to one of the three existing accent tokens (`--clr-accent`, `--clr-accent-2`, `--clr-accent-3`) cycling in a fixed assignment (not random) so the mapping is stable — e.g. `lang/dl/db → --clr-accent`, `ml/genai → --clr-accent-2`, `viz/fw/devops → --clr-accent-3` grouped so visually adjacent zones don't collide on the same color. Border color uses the mapped accent at low opacity by default, full opacity + subtle `box-shadow` glow on hover/focus/active.
- "Battle-tested" marker (`usageCount > 0`): small filled dot (`::after`, 6px, `--clr-accent-3`) at the orb's top-right corner with a slow `availPulse`-style animation (reuse the existing `@keyframes availPulse` already defined in `ContactFooter.css` — move it to a shared location, `src/index.css`, since it's now used by two components; update `ContactFooter.css` to remove the now-duplicate definition and both components reference the shared one).
- Canvas has no visible border/background — fully transparent, sits directly on the page's `SkyField` backdrop like the rest of the site's sections.
- Filter chip bar styled identically to the current `.skills-view-toggle`/`.toggle-btn` (class names updated as noted in §2.2), so it inherits the already-approved glassmorphic segmented-control look.

---

## 6. Responsive & Accessibility Fallback

- `flat = isCompact (max-width: 900px) || prefersReducedMotion` — same detection pattern as the current component.
- When `flat`, `useGravityField` runs with `disabled: true` (static home positions, no rAF loop, no pointer tracking).
- Additionally, when `flat`, the canvas layout switches from absolute-positioned scatter to a **grouped static flow layout**: one heading per category (`cat.icon` + `cat.name`), followed by its skill orbs as a wrapped flex row beneath — same orb component, same hover/tap detail card, zero motion. This reuses the filter-chip data grouping logic already needed for the desktop cluster view, so no new grouping code — just a different container/layout for the same `FieldOrb[]` array, gated by `flat`.
- All orbs remain real `<button>` elements in both modes, keyboard-focusable in DOM order (grouped by category), each with `aria-label="{skill}, {category}{usageCount > 0 ? \`, used in ${usageCount} role(s)\` : ''}"` so the usage data is available to screen readers even though the visual detail card is not.
- Filter chips are a `role="tablist"`/`role="tab"` group (same pattern as the previous view toggle) with `aria-selected`.

---

## 7. Explicitly Out of Scope

- No fabricated proficiency percentages, star ratings, or skill levels — the design intentionally only surfaces real, derivable data (category membership, real usage-in-experience count).
- No drag-to-reposition orbs — the field is cursor-reactive but not user-rearrangeable; keeps interaction simple and avoids persistence/state-reset complexity.
- No canvas/WebGL rendering — orbs are DOM elements (buttons), keeping the accessibility and hit-testing model simple and consistent with the rest of the site (no other section uses canvas/WebGL for interactive content; `SkyField` is a decorative background only).
