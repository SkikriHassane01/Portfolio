import type { SkillCategory } from '../data/portfolio-data';
import type { SkillUsage } from './useSkillUsage';

export interface FieldOrb {
  id: string;
  categoryId: string;
  label: string;
  x: number;
  y: number;
  weight: number;
}

/** mulberry32 — small, fast, and stable across runs for a given seed. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Loose deterministic home zone per category — a bias, not a rigid grid. */
const ZONES: Record<string, { cx: number; cy: number }> = {
  lang:   { cx: 0.14, cy: 0.28 },
  ml:     { cx: 0.34, cy: 0.62 },
  dl:     { cx: 0.56, cy: 0.22 },
  genai:  { cx: 0.78, cy: 0.55 },
  viz:    { cx: 0.20, cy: 0.78 },
  db:     { cx: 0.62, cy: 0.82 },
  fw:     { cx: 0.86, cy: 0.20 },
  devops: { cx: 0.42, cy: 0.42 },
};

const ZONE_RADIUS = 0.16;
const MIN_DIST = 0.07;

/**
 * Deterministic scattered layout: each skill gets a stable (x, y) in 0–1
 * canvas space, biased toward its category's zone, placed via Poisson-ish
 * rejection sampling so same-domain orbs cluster loosely without overlap.
 */
export function buildFieldLayout(
  skills: SkillCategory[],
  _usage: SkillUsage[],
): FieldOrb[] {
  const orbs: FieldOrb[] = [];

  for (const cat of skills) {
    const zone = ZONES[cat.id] ?? { cx: 0.5, cy: 0.5 };
    const placed: { x: number; y: number }[] = [];

    for (const label of cat.items) {
      const id = `${cat.id}:${label}`;
      const rand = rng(hashString(id));

      let best = { x: zone.cx, y: zone.cy, d: -1 };
      for (let attempt = 0; attempt < 24; attempt++) {
        const angle = rand() * Math.PI * 2;
        const radius = rand() * ZONE_RADIUS;
        const x = Math.min(0.95, Math.max(0.05, zone.cx + Math.cos(angle) * radius));
        const y = Math.min(0.95, Math.max(0.05, zone.cy + Math.sin(angle) * radius));

        let nearest = Infinity;
        for (const p of placed) {
          const d = Math.hypot(p.x - x, p.y - y);
          if (d < nearest) nearest = d;
        }

        if (placed.length === 0 || nearest > MIN_DIST) {
          best = { x, y, d: nearest };
          break;
        }
        if (nearest > best.d) best = { x, y, d: nearest };
      }

      placed.push({ x: best.x, y: best.y });

      const weightRand = rng(hashString(`${id}:weight`));
      const weight = 0.85 + weightRand() * 0.3;

      orbs.push({ id, categoryId: cat.id, label, x: best.x, y: best.y, weight });
    }
  }

  return orbs;
}
