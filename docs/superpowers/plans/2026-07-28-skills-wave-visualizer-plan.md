# Skills Animated Wave Visualizer Showcase Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the Skills section into an interactive card showcase with an animated mathematical wave canvas visualizer background and a 5-second horizontal carousel.

**Architecture:** Create a `WaveVisualizerCanvas` component for the glowing sine-wave background, redesign `SkillsGrid.tsx` into a horizontal scroll/drag carousel with 5-second auto-advancing timer, update `SkillsGrid.css` with 3D glassmorphism visual styling, and ensure responsive touch/desktop behavior.

**Tech Stack:** React 19, TypeScript, Vite, HTML5 Canvas 2D API, custom CSS animations, portfolio design tokens.

## Global Constraints
- `npm run build` (`tsc -b`) must succeed without errors.
- `npm run lint` (`oxlint`) must pass with 0 errors.
- Keep hand-written CSS in `SkillsGrid.css` without breaking global root variable contracts.

---

### Task 1: Create Wave Visualizer Canvas Component

**Files:**
- Create: `src/components/SkillsGrid/WaveVisualizerCanvas.tsx`
- Modify: `src/components/SkillsGrid/SkillsGrid.css`

**Interfaces:**
- Consumes: canvas container dimensions, window resize events.
- Produces: `<WaveVisualizerCanvas />` standalone background canvas rendering 8 animated glowing wave lines.

- [ ] **Step 1: Create `WaveVisualizerCanvas.tsx`**

```tsx
import React, { useEffect, useRef } from 'react';

interface WaveVisualizerCanvasProps {
  className?: string;
}

export const WaveVisualizerCanvas: React.FC<WaveVisualizerCanvasProps> = ({ className }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let time = 0;

    const waveData = Array.from({ length: 8 }).map(() => ({
      value: Math.random() * 0.5 + 0.1,
      targetValue: Math.random() * 0.5 + 0.1,
      speed: Math.random() * 0.02 + 0.01,
    }));

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
      } else {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };

    const updateWaveData = () => {
      waveData.forEach((data) => {
        if (Math.random() < 0.01) {
          data.targetValue = Math.random() * 0.7 + 0.1;
        }
        const diff = data.targetValue - data.value;
        data.value += diff * data.speed;
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      waveData.forEach((data, i) => {
        const freq = data.value * 7;
        ctx.beginPath();
        for (let x = 0; x < canvas.width; x += 2) {
          const nx = (x / canvas.width) * 2 - 1;
          const px = nx + i * 0.04 + freq * 0.03;
          const py = Math.sin(px * 10 + time) * Math.cos(px * 2) * freq * 0.1 * ((i + 1) / 8);
          const y = (py + 1) * (canvas.height / 2);
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        const intensity = Math.min(1, freq * 0.3);
        const r = Math.round(79 + intensity * 100);
        const g = Math.round(70 + intensity * 130);
        const b = 229;
        ctx.lineWidth = 1.5 + i * 0.4;
        ctx.strokeStyle = `rgba(${r},${g},${b},0.45)`;
        ctx.shadowColor = `rgba(${r},${g},${b},0.4)`;
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.shadowBlur = 0;
      });
    };

    const animate = () => {
      time += 0.02;
      updateWaveData();
      draw();
      animationFrameId = requestAnimationFrame(animate);
    };

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className={className || 'wave-canvas'} />;
};
```

- [ ] **Step 2: Add styles to `SkillsGrid.css`**

Add CSS rules for canvas positioning and floating keyframe animation:

```css
@keyframes schemaFloat {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-8px);
  }
}

.wave-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}
```

- [ ] **Step 3: Verify build and lint**

Run: `npm run lint && npm run build`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/SkillsGrid/WaveVisualizerCanvas.tsx src/components/SkillsGrid/SkillsGrid.css
git commit -m "feat(skills): add WaveVisualizerCanvas component and background styles"
```

---

### Task 2: Redesign SkillsGrid with Carousel, Card Visualizer Style & Auto-Play

**Files:**
- Create: `src/components/ui/schema-card-with-animated-wave-visualizer.tsx`
- Modify: `src/components/SkillsGrid/SkillsGrid.tsx`
- Modify: `src/components/SkillsGrid/SkillsGrid.css`

**Interfaces:**
- Consumes: `SKILLS`, `EXPERIENCES`, `WaveVisualizerCanvas`.
- Produces: Interactive skills carousel with 5-second auto-scroll, horizontal manual swipe/drag, 3D float cards, and usage metrics.

- [ ] **Step 1: Create compatibility file `src/components/ui/schema-card-with-animated-wave-visualizer.tsx`**

```tsx
import React from 'react';
import { WaveVisualizerCanvas } from '../SkillsGrid/WaveVisualizerCanvas';

export default function SchemaCard() {
  return (
    <div className="relative w-full overflow-hidden p-6 rounded-2xl bg-black/40 backdrop-blur-md border border-white/10">
      <WaveVisualizerCanvas className="absolute inset-0 w-full h-full pointer-events-none" />
      <div className="relative z-10 text-white">
        <h3 className="text-xl font-bold">Schema Visualizer</h3>
        <p className="text-sm opacity-80">Interactive wave visualizer skill card component.</p>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Update `SkillsGrid.tsx` with 5s horizontal auto-play and drag controls**

Update `src/components/SkillsGrid/SkillsGrid.tsx` to mount `WaveVisualizerCanvas` and manage card scroll/active state with a 5000ms timer.

- [ ] **Step 3: Update `SkillsGrid.css` with 21SDDOTEV/Schema card styling**

Add high-contrast glassmorphic card borders, floating SVG tech connectors, chip tags, indicator dots, and horizontal track styling.

- [ ] **Step 4: Verify build and lint**

Run: `npm run lint && npm run build`
Expected: PASS with 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/schema-card-with-animated-wave-visualizer.tsx src/components/SkillsGrid/SkillsGrid.tsx src/components/SkillsGrid/SkillsGrid.css
git commit -m "feat(skills): implement animated wave visualizer cards with 5s horizontal carousel"
```
