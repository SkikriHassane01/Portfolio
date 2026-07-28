import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { FieldOrb } from './useFieldLayout';

export interface GravityFieldOptions {
  orbs: FieldOrb[];
  containerRef: RefObject<HTMLDivElement | null>;
  activeCategory: string | null;
  disabled: boolean;
}

export interface OrbPosition {
  x: number;
  y: number;
  opacity: number;
}

interface OrbState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  opacity: number;
}

interface HomePoint {
  x: number;
  y: number;
  opacity: number;
}

const SPRING_K = 0.02;
const DAMPING = 0.85;
const REPEL_RADIUS = 110;
const REPEL_STRENGTH = 7;
const CLUSTER_RADIUS = 0.22;
const EDGE_PUSH = 0.46;
const CENTER = { x: 0.5, y: 0.5 };

/**
 * Custom lightweight force simulation — no physics dependency. Each orb
 * springs toward a "home" position (its scattered layout spot, or a
 * clustered/edge position when a category filter is active) and is
 * repelled by the cursor. Positions are pixel-space, relative to the
 * container, computed fresh each animation frame.
 */
export function useGravityField({
  orbs,
  containerRef,
  activeCategory,
  disabled,
}: GravityFieldOptions): Map<string, OrbPosition> {
  const stateRef = useRef<Map<string, OrbState>>(new Map());
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const sizeRef = useRef({ w: 0, h: 0 });
  const rafRef = useRef(0);
  const [, forceRender] = useState(0);

  // Each orb's effective target position, depending on the active filter.
  const homes = useMemo(() => {
    const map = new Map<string, HomePoint>();

    for (const orb of orbs) {
      const isActive = activeCategory === null || orb.categoryId === activeCategory;

      if (activeCategory === null) {
        map.set(orb.id, { x: orb.x, y: orb.y, opacity: 1 });
        continue;
      }

      const angle = Math.atan2(orb.y - CENTER.y, orb.x - CENTER.x);

      if (isActive) {
        const dist = Math.min(CLUSTER_RADIUS, Math.hypot(orb.x - CENTER.x, orb.y - CENTER.y));
        map.set(orb.id, {
          x: CENTER.x + Math.cos(angle) * dist,
          y: CENTER.y + Math.sin(angle) * dist,
          opacity: 1,
        });
      } else {
        map.set(orb.id, {
          x: CENTER.x + Math.cos(angle) * EDGE_PUSH,
          y: CENTER.y + Math.sin(angle) * EDGE_PUSH,
          opacity: 0.15,
        });
      }
    }

    return map;
  }, [orbs, activeCategory]);

  // Measure the container synchronously before paint, so orbs don't flash
  // at (0, 0) on first render.
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const readSize = () => {
      const rect = container.getBoundingClientRect();
      sizeRef.current = { w: rect.width, h: rect.height };
    };
    readSize();

    const ro = new ResizeObserver(readSize);
    ro.observe(container);
    return () => ro.disconnect();
  }, [containerRef]);

  // Seed / prune per-orb simulation state.
  useEffect(() => {
    const map = stateRef.current;
    for (const orb of orbs) {
      if (!map.has(orb.id)) {
        const home = homes.get(orb.id) ?? { x: orb.x, y: orb.y, opacity: 1 };
        const { w, h } = sizeRef.current;
        map.set(orb.id, {
          x: home.x * w,
          y: home.y * h,
          vx: 0,
          vy: 0,
          opacity: home.opacity,
        });
      }
    }
    for (const id of Array.from(map.keys())) {
      if (!orbs.some((o) => o.id === id)) map.delete(id);
    }
  }, [orbs, homes]);

  // Track pointer position relative to the container.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || disabled) return;

    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onLeave = () => {
      pointerRef.current = null;
    };

    container.addEventListener('pointermove', onMove);
    container.addEventListener('pointerleave', onLeave);
    return () => {
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerleave', onLeave);
    };
  }, [containerRef, disabled]);

  // Simulation loop.
  useEffect(() => {
    if (disabled) {
      const map = stateRef.current;
      const { w, h } = sizeRef.current;
      for (const orb of orbs) {
        const home = homes.get(orb.id) ?? { x: orb.x, y: orb.y, opacity: 1 };
        map.set(orb.id, { x: home.x * w, y: home.y * h, vx: 0, vy: 0, opacity: home.opacity });
      }
      forceRender((t) => t + 1);
      return;
    }

    const step = () => {
      const { w, h } = sizeRef.current;
      const map = stateRef.current;
      const pointer = pointerRef.current;

      for (const orb of orbs) {
        const s = map.get(orb.id);
        if (!s) continue;
        const home = homes.get(orb.id) ?? { x: orb.x, y: orb.y, opacity: 1 };
        const homeX = home.x * w;
        const homeY = home.y * h;

        let ax = (homeX - s.x) * SPRING_K;
        let ay = (homeY - s.y) * SPRING_K;

        if (pointer) {
          const dx = s.x - pointer.x;
          const dy = s.y - pointer.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          if (dist < REPEL_RADIUS) {
            const strength = (1 - dist / REPEL_RADIUS) * REPEL_STRENGTH;
            ax += (dx / dist) * strength;
            ay += (dy / dist) * strength;
          }
        }

        s.vx = (s.vx + ax) * DAMPING;
        s.vy = (s.vy + ay) * DAMPING;
        s.x += s.vx;
        s.y += s.vy;
        s.opacity += (home.opacity - s.opacity) * 0.08;
      }

      forceRender((t) => t + 1);
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [orbs, homes, disabled]);

  const positions = new Map<string, OrbPosition>();
  const { w, h } = sizeRef.current;
  for (const orb of orbs) {
    const s = stateRef.current.get(orb.id);
    positions.set(
      orb.id,
      s ? { x: s.x, y: s.y, opacity: s.opacity } : { x: orb.x * w, y: orb.y * h, opacity: 1 },
    );
  }

  return positions;
}
