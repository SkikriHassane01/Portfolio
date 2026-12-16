import React, { useEffect, useState, Suspense, lazy } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

// lottie-react is ~50 KB — keep it out of the initial bundle. It only loads
// if a mark is actually rendered with a file that exists.
const Lottie = lazy(() => import('lottie-react'));

interface LottieMarkProps {
  /** File name inside public/lottie/, e.g. "neural.json" */
  src: string;
  className?: string;
  loop?: boolean;
  autoplay?: boolean;
  /** Rendered when the file is absent, still loading, or motion is reduced. */
  fallback?: React.ReactNode;
  'aria-hidden'?: boolean;
}

/**
 * Renders a Lottie animation if the file exists, and the fallback if it
 * doesn't.
 *
 * The slots are wired before the files are: dropping a .json into
 * public/lottie/ activates a mark with no code change, and until then the
 * site shows the fallback rather than a broken player. Reduced motion always
 * gets the fallback.
 */
export const LottieMark: React.FC<LottieMarkProps> = ({
  src,
  className,
  loop = true,
  autoplay = true,
  fallback = null,
  'aria-hidden': ariaHidden,
}) => {
  const [data, setData] = useState<object | null>(null);
  const [failed, setFailed] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;
    let cancelled = false;

    fetch(`${import.meta.env.BASE_URL}lottie/${src}`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((json) => { if (!cancelled) setData(json); })
      // A missing file is the expected case until one is supplied — not an
      // error worth surfacing.
      .catch(() => { if (!cancelled) setFailed(true); });

    return () => { cancelled = true; };
  }, [src, prefersReducedMotion]);

  if (prefersReducedMotion || failed || !data) return <>{fallback}</>;

  return (
    <Suspense fallback={<>{fallback}</>}>
      <Lottie
        animationData={data}
        loop={loop}
        autoplay={autoplay}
        className={className}
        aria-hidden={ariaHidden}
      />
    </Suspense>
  );
};

export default LottieMark;
