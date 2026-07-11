import { useState, useEffect, useRef } from 'react';

export interface FrameStore {
  dark: (HTMLImageElement | null)[];
  light: (HTMLImageElement | null)[];
}

export interface PreloadResult {
  frames: FrameStore;
  fullyLoaded: boolean;     // true when 100% of all frames are loaded and decoded
  progress: number;         // 0–1 overall progress
}

const DARK_COUNT  = 77;
const LIGHT_COUNT = 64;
const BASE_URL    = import.meta.env.BASE_URL;
const DARK_PATH   = `${BASE_URL}Frames/Dark/scene`;
const LIGHT_PATH  = `${BASE_URL}Frames/White/scene`;

/** Zero-pad a number to 5 digits: 1 → "00001" */
const pad = (n: number): string => String(n).padStart(5, '0');

/** Load a single image and decode it onto the GPU before resolving */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // Decode prepares the image in memory, preventing decode lags on canvas draw
      img.decode()
        .then(() => resolve(img))
        .catch(() => resolve(img)); // fallback if decode is unsupported
    };
    img.onerror = () => reject(new Error(`Failed: ${src}`));
    img.src = src;
  });
}

/**
 * Preloader that loads and GPU-decodes ALL frames for both Dark and Light themes.
 * Handles the step-by-3 indexing structure (scene00001, scene00004, scene00007, etc.).
 */
export function useFramePreloader(): PreloadResult {
  const [fullyLoaded, setFullyLoaded] = useState(false);
  const [progress, setProgress]       = useState(0);

  // Keep references to the Image elements in a ref to prevent garbage collection
  const framesRef = useRef<FrameStore>({
    dark:  new Array(DARK_COUNT).fill(null),
    light: new Array(LIGHT_COUNT).fill(null),
  });

  useEffect(() => {
    let cancelled = false;
    let loadedCount = 0;
    const total = DARK_COUNT + LIGHT_COUNT;

    const onFrameLoaded = () => {
      if (cancelled) return;
      loadedCount++;
      setProgress(loadedCount / total);
    };

    const loadBatch = async (
      theme: 'dark' | 'light',
      basePath: string,
      count: number,
    ): Promise<void> => {
      const promises = Array.from({ length: count }, (_, i) => {
        const frameNum = 1 + i * 3; // 1, 4, 7, 10, ...
        const src = `${basePath}${pad(frameNum)}.jpg`;
        return loadImage(src)
          .then((img) => {
            if (!cancelled) {
              framesRef.current[theme][i] = img;
              onFrameLoaded();
            }
          })
          .catch(() => {
            if (!cancelled) {
              onFrameLoaded(); // count failed images to prevent hanging
            }
          });
      });
      await Promise.all(promises);
    };

    const run = async () => {
      // Load both dark and light frames completely
      await Promise.all([
        loadBatch('dark',  DARK_PATH,  DARK_COUNT),
        loadBatch('light', LIGHT_PATH, LIGHT_COUNT),
      ]);

      if (!cancelled) {
        setFullyLoaded(true);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, []);

  return {
    frames: framesRef.current,
    fullyLoaded,
    progress,
  };
}
