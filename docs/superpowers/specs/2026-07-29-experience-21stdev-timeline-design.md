# Design Spec: 21st.dev 3D Interactive Timeline Experience Integration

**Date:** 2026-07-29  
**Status:** Approved  

---

## 1. Overview
Rebuild the portfolio's Experience section to faithfully match the **21st.dev 3D Interactive Timeline** component template, including 3D floating background spheres, central glowing axis line, mouse cursor perspective tilt, pulsing state indicators, and generated high-tech sample SVG images customized for each role.

---

## 2. Sample Image Generation (`generateExperienceImage.ts`)

A dedicated utility (`src/utils/generateExperienceImage.ts`) generates custom SVG Data-URI sample illustrations tailored specifically to each role:

| Experience ID | Role & Company | Custom Generated Visual Theme | Accent Palette |
|---|---|---|---|
| `lear` | Lear Corporation (PFE RAG System) | Vector retrieval node graph & RAG LLM pipeline | Indigo / Emerald |
| `3dsf` | 3D Smart Factory (PFE Course Gen) | AI course tree & prompt-driven generation blocks | Violet / Sky |
| `technocolabs` | Technocolabs (Virtual Try-On) | Pose segmentation mesh & garment latent grid | Rose / Amber |
| `capgemini` | Capgemini (Automotive Variation) | Telemetry waveform charts & anomaly metrics | Blue / Cyan |
| `wws` | World Wise Solutions (Healthcare AI) | Diagnostic radar & multi-model biometric signals | Emerald / Teal |

---

## 3. UI Component Structure & Specifications

### `3d-interactive-timeline.tsx`
- **Floating 3D Background Spheres:** 8 animated floating orb divs with blur filters and looping position coordinates.
- **Central Axis Line:** Glowing vertical line with shadow box effects (`boxShadow: 0 0 15px ...`).
- **Interactive Timeline Nodes:** Animated circular pin buttons with hover scaling (`whileHover={{ scale: 1.2 }}`) and pulsing glow effects.
- **Card 3D Tilt:** `perspective(1000px) rotateY(...) rotateX(...)` driven by mouse container tracking.
- **Expandable Content:** Smooth bullet point expansion on card hover/click.
- **Bottom Active Bar:** Animated progress line (`h-1`) filling to 100% on card activation.

### `ExperienceTimeline.tsx`
- Connects portfolio `EXPERIENCES` to `Timeline3D`.
- Passes domain icons, custom SVG sample images, color themes, and category tags.

---

## 4. Verification Plan
- `npm run build`: Verify TypeScript compilation passes with 0 errors.
- `npm run lint`: Confirm clean oxlint status.
- Commit & push to main repository.
