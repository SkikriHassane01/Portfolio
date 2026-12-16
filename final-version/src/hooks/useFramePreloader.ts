import { useState, useEffect, useRef, useCallback } from 'react';

export interface FrameStore {
  dark: (HTMLImageElement | null)[];
  light: (HTMLImageElement | null)[];
}

export interface PreloadResult {
  frames: FrameStore;
  /** True once the first tier has landed — the site is usable from here. */
  ready: boolean;
  /** Progress of the first tier only, 0–1. Drives the intro. */
  progress: number;
  /** True when every frame of every theme is in memory. */
  fullyLoaded: boolean;
  /** Call when the theme changes, to prioritise that theme's remaining frames. */
  prioritise: (theme: 'dark' | 'light') => void;
}

const BASE_URL = import.meta.env.BASE_URL;

/** Frames shown before the site becomes interactive. Spread across the whole
 *  sequence so the scrub covers the full arc immediately, if coarsely. */
const TIER_1_COUNT = 12;

const COUNTS = { dark: 77, light: 64 } as const;

type Theme = 'dark' | 'light';

/** AVIF where supported, WebP otherwise. Resolved once.
 *
 *  Probes the first frame we actually ship rather than an inline test image:
 *  a synthetic 1px probe only proves the decoder exists, and it costs a
 *  request we then repeat anyway. This request is one the preloader needs
 *  regardless, so detection is effectively free — and if it succeeds we've
 *  already warmed the HTTP cache for tier 1's first frame. */
let formatPromise: Promise<'avif' | 'webp'> | null = null;
function detectFormat(size: 'full' | 'half'): Promise<'avif' | 'webp'> {
  if (formatPromise) return formatPromise;

  formatPromise = (async () => {
    try {
      const res = await fetch(`${BASE_URL}frames/dark/${size}/000.avif`);
      if (!res.ok) return 'webp';
      const bmp = await createImageBitmap(await res.blob());
      bmp.close?.();
      return 'avif';
    } catch {
      return 'webp';
    }
  })();

  return formatPromise;
}

/** Half-width frames on small screens and metered connections. */
function pickSize(): 'full' | 'half' {
  if (typeof window === 'undefined') return 'full';
  const conn = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return 'half';
  if (window.matchMedia('(max-width: 768px)').matches) return 'half';
  return 'full';
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // decode() moves the work off the first canvas draw, so scrubbing
      // doesn't stutter the moment a new frame is reached.
      img.decode().then(() => resolve(img)).catch(() => resolve(img));
    };
    img.onerror = () => reject(new Error(`Failed: ${src}`));
    img.src = src;
  });
}

/** Indices spread evenly across a sequence, always including first and last. */
function spread(total: number, want: number): number[] {
  if (want >= total) return Array.from({ length: total }, (_, i) => i);
  const out: number[] = [];
  for (let i = 0; i < want; i++) {
    out.push(Math.round((i * (total - 1)) / (want - 1)));
  }
  return [...new Set(out)];
}

/**
 * Loads the hero frame sequence in three tiers, so the site becomes usable
 * long before all 141 frames have arrived.
 *
 *   Tier 1  12 frames of the initial theme    → site is interactive
 *   Tier 2  the rest of that theme            → scrub gets smooth
 *   Tier 3  the other theme                   → theme toggle is instant
 *
 * The scrubber tolerates gaps: it snaps to the nearest loaded frame, so
 * scrolling is never blocked on a pending image.
 */
export function useFramePreloader(initialTheme: Theme = 'dark'): PreloadResult {
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fullyLoaded, setFullyLoaded] = useState(false);

  const framesRef = useRef<FrameStore>({
    dark: new Array(COUNTS.dark).fill(null),
    light: new Array(COUNTS.light).fill(null),
  });

  // Themes whose remaining frames should be fetched next.
  const queueRef = useRef<Theme[]>([]);
  const prioritise = useCallback((theme: Theme) => {
    queueRef.current = [theme, ...queueRef.current.filter((t) => t !== theme)];
  }, []);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      const size = pickSize();
      const format = await detectFormat(size);
      const url = (theme: Theme, i: number) =>
        `${BASE_URL}frames/${theme}/${size}/${String(i).padStart(3, '0')}.${format}`;

      const fetchInto = async (theme: Theme, indices: number[], onEach?: () => void) => {
        await Promise.all(
          indices.map(async (i) => {
            if (framesRef.current[theme][i]) {
              onEach?.();
              return;
            }
            try {
              const img = await loadImage(url(theme, i));
              if (!cancelled) framesRef.current[theme][i] = img;
            } catch {
              // A missing frame is survivable — the scrubber falls back to the
              // nearest loaded one. Swallow so one 404 can't stall the tier.
            }
            onEach?.();
          }),
        );
      };

      // ── Tier 1 ──────────────────────────────────────────────
      const tier1 = spread(COUNTS[initialTheme], TIER_1_COUNT);
      let done = 0;
      await fetchInto(initialTheme, tier1, () => {
        if (!cancelled) setProgress(++done / tier1.length);
      });
      if (cancelled) return;
      setReady(true);

      // ── Tiers 2 and 3 ───────────────────────────────────────
      // Yield to the browser first so the intro can exit and paint.
      await new Promise((r) => setTimeout(r, 0));

      queueRef.current = [
        initialTheme,
        initialTheme === 'dark' ? 'light' : 'dark',
      ];

      while (queueRef.current.length && !cancelled) {
        const theme = queueRef.current.shift()!;
        const remaining = Array.from({ length: COUNTS[theme] }, (_, i) => i).filter(
          (i) => !framesRef.current[theme][i],
        );
        // Small batches keep the main thread responsive and let a theme
        // toggle jump the queue between batches.
        for (let i = 0; i < remaining.length; i += 8) {
          if (cancelled) return;
          await fetchInto(theme, remaining.slice(i, i + 8));
        }
      }

      if (!cancelled) setFullyLoaded(true);
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [initialTheme]);

  return { frames: framesRef.current, ready, progress, fullyLoaded, prioritise };
}
