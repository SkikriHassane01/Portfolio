# Comprehensive Site-Wide Responsiveness Design

**Date:** 2026-07-28  
**Topic:** Audit and refinement of site-wide CSS responsiveness across mobile (<480px), small mobile/tablet (480px-768px), tablet (768px-1024px), desktop (1024px-1440px), and ultra-wide (>1440px).

---

## 1. Goal

Ensure the entire single-page Skikri Portfolio functions flawlessly and renders elegantly on any screen size — from 320px ultra-small smartphones up to 4K ultra-wide monitors.

---

## 2. Breakpoint Architecture & System Standards

We define a 5-tier fluid responsive breakpoint scale applied systematically across all component CSS files:

| Breakpoint Tier | Pixel Range | Primary Target Devices |
|---|---|---|
| **Ultra-Wide** | `> 1440px` | 1440p, 4K monitors, wide desktop screens |
| **Desktop** | `1024px – 1440px` | Standard laptops, desktop displays |
| **Tablet** | `768px – 1023px` | iPads, Android tablets, portrait desktop windows |
| **Mobile** | `480px – 767px` | Large smartphones (iPhone Max, Galaxy Ultra) |
| **Small Mobile** | `< 480px` | Standard & compact smartphones (320px–430px) |

---

## 3. Component-Level Specifications

### 3.1 `SkillsGrid` (`src/components/SkillsGrid/SkillsGrid.css`)
- **Desktop (`≥ 1024px`)**: `grid-template-columns: repeat(4, 1fr)`
- **Tablet (`768px – 1023px`)**: `grid-template-columns: repeat(3, 1fr)`
- **Mobile (`480px – 767px`)**: `grid-template-columns: repeat(2, 1fr)`
- **Small Mobile (`< 480px`)**: `grid-template-columns: 1fr` (Single column layout ensuring long skill names like "Transformer Architectures" or "Supervised & Unsupervised Learning" do not overflow or clip).
- Padding: `10vh 6vw` desktop down to `60px 5vw` on small mobile.

### 3.2 `ThemeToggle` (`src/components/ThemeToggle/ThemeToggle.css`)
- **Desktop**: `top: 36px; right: 36px;`
- **Mobile (`< 600px`)**: `top: 20px; right: 20px; scale: 0.85;` (Prevents overcrowding or overlapping header text on mobile viewports).

### 3.3 `AboutSection` (`src/components/AboutSection/AboutSection.css`)
- **Bento Grid**:
  - `≥ 1000px`: 3-column grid (`portrait`, `bio`, `stats`, `education`, `languages`)
  - `700px – 999px`: 2-column grid
  - `< 700px`: 1-column stack
- **Stats Cell (`< 480px`)**: `flex-direction: row; flex-wrap: wrap; justify-content: space-between; gap: 16px;`.
- Max Width: `1240px` centered with `margin: 0 auto;`.

### 3.4 `ContactFooter` (`src/components/ContactFooter/ContactFooter.css`)
- **Heading Size**: Update title typography from fixed/large values to `clamp(28px, 6.5vw, 68px)` so "Let's build something" never overflows 320px–375px screens.
- **Envelope Container**:
  - `≥ 1024px`: `padding: 64px 60px`
  - `768px – 1023px`: `padding: 44px 36px`
  - `< 768px`: `padding: 32px 20px`
  - `< 480px`: `padding: 24px 16px; border-radius: 16px;`
- **Touch Targets**: Form inputs, message submit, email copy buttons set to `min-height: 44px`.

### 3.5 `ProjectsShowcase` (`src/components/ProjectsShowcase/ProjectsShowcase.css`)
- **Desktop/Tablet (`≥ 768px`)**: Horizontal scroll track. Cards sized at `width: min(460px, 80vw)`.
- **Mobile (`< 768px`)**: Vertical column stack. Cards `width: 100%; height: auto; min-height: 360px; padding: 24px 20px;`.

### 3.6 `ExperienceTimeline` (`src/components/ExperienceTimeline/ExperienceTimeline.css`)
- **Flat Fallback (`is-flat` / `< 768px`)**: Vertical stack. `padding: 64px 5vw;`. Card titles `font-size: clamp(1.4rem, 4vw, 2.2rem)`.

### 3.7 `CertificationsMarquee` (`src/components/CertificationsMarquee/CertificationsMarquee.css`)
- **Plate Width**:
  - `≥ 600px`: `width: 340px`
  - `< 600px`: `width: 280px`
  - `< 400px`: `width: 240px` (Ensures text fits cleanly without horizontal page scroll).

---

## 4. Self-Review

- No TBDs or placeholders.
- 5-tier fluid responsive breakpoint scale clearly defined.
- Breakpoints target real device bounds (320px, 480px, 768px, 1024px, 1440px).
- All component CSS files updated systematically.
- Builds and passes oxlint.
