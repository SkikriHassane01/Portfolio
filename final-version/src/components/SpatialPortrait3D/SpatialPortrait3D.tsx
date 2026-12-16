import React, { useEffect, useRef, useState, useCallback } from 'react';
import './SpatialPortrait3D.css';

export interface SpatialPortraitVariant {
  id: string;
  label: string;
  backdropSrc: string;
  cutoutSrc: string;
  alt: string;
  theme: 'obsidian' | 'studio-white';
  objectPosition?: string;
}

interface SpatialPortrait3DProps {
  variants: SpatialPortraitVariant[];
  initialVariantId?: string;
  className?: string;
  maxTilt?: number;
  showCorners?: boolean;
  showModeToggle?: boolean;
  showDepthBadge?: boolean;
  children?: React.ReactNode;
}

/**
 * Multi-layer 3D spatial portrait stage.
 * Separates studio backdrop, floating alpha-matted subject, dynamic specular
 * lighting, and foreground HUD across true CSS3D Z-planes with damped RAF tilt.
 */
export const SpatialPortrait3D: React.FC<SpatialPortrait3DProps> = ({
  variants,
  initialVariantId,
  className = '',
  maxTilt = 12,
  showCorners = true,
  showModeToggle = false,
  showDepthBadge = false,
  children,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string>(
    initialVariantId ?? variants[0]?.id ?? 'default'
  );
  const [isFlipping, setIsFlipping] = useState(false);

  const activeVariant =
    variants.find((v) => v.id === activeId) ?? variants[0];

  const handleSelectVariant = useCallback(
    (id: string) => {
      if (id === activeId) return;
      setIsFlipping(true);
      window.setTimeout(() => {
        setActiveId(id);
      }, 170);
      window.setTimeout(() => {
        setIsFlipping(false);
      }, 420);
    },
    [activeId]
  );

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMq.matches) return;

    let targetRx = 0;
    let targetRy = 0;
    let targetPx = 50;
    let targetPy = 40;
    let curRx = 0;
    let curRy = 0;
    let curPx = 50;
    let curPy = 40;
    let hovering = false;
    let rafId = 0;
    let visible = true;

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(el);

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      hovering = true;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      targetRy = (nx - 0.5) * 2 * maxTilt;
      targetRx = (0.5 - ny) * 2 * maxTilt;
      targetPx = Math.max(0, Math.min(100, nx * 100));
      targetPy = Math.max(0, Math.min(100, ny * 100));
    };

    const onPointerLeave = () => {
      hovering = false;
      targetRx = 0;
      targetRy = 0;
      targetPx = 50;
      targetPy = 36;
    };

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (!visible) return;

      // Subtle living 3D idle motion when pointer is away
      const idleRy = hovering ? 0 : Math.sin(now * 0.0009) * 2.4;
      const idleRx = hovering ? 0 : Math.cos(now * 0.0007) * 1.6;

      const goalRx = targetRx + idleRx;
      const goalRy = targetRy + idleRy;

      curRx += (goalRx - curRx) * 0.1;
      curRy += (goalRy - curRy) * 0.1;
      curPx += (targetPx - curPx) * 0.12;
      curPy += (targetPy - curPy) * 0.12;

      el.style.setProperty('--sp-rx', `${curRx.toFixed(2)}deg`);
      el.style.setProperty('--sp-ry', `${curRy.toFixed(2)}deg`);
      el.style.setProperty('--sp-px', `${curPx.toFixed(1)}%`);
      el.style.setProperty('--sp-py', `${curPy.toFixed(1)}%`);
      el.style.setProperty('--sp-shx', `${(-curRy * 1.35).toFixed(1)}px`);
      el.style.setProperty('--sp-shy', `${(curRx * 1.1 + 14).toFixed(1)}px`);
    };

    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('pointerleave', onPointerLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      io.disconnect();
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [maxTilt]);

  if (!activeVariant) return null;

  return (
    <div
      ref={stageRef}
      className={`spatial-portrait spatial-portrait--${activeVariant.theme} ${
        isFlipping ? 'is-flipping' : ''
      } ${className}`}
    >
      <div className="spatial-portrait__card">
        {/* Z = -20px: Blurred / Studio Architectural Backdrop */}
        <div className="spatial-portrait__backdrop" aria-hidden="true">
          <img
            src={activeVariant.backdropSrc}
            alt=""
            className="spatial-portrait__backdrop-img"
            style={{ objectPosition: activeVariant.objectPosition ?? '50% 18%' }}
            decoding="async"
          />
          <div className="spatial-portrait__backdrop-grid" />
          <div className="spatial-portrait__backdrop-vignette" />
        </div>

        {/* Z = +6px: Subtle Orbiting Gold Depth Ring */}
        <div className="spatial-portrait__ring" aria-hidden="true" />

        {/* Z = +20px: Alpha-Matted 3D Floating Subject */}
        <div className="spatial-portrait__subject">
          <img
            src={activeVariant.cutoutSrc}
            alt={activeVariant.alt}
            className="spatial-portrait__cutout"
            decoding="async"
          />
        </div>

        {/* Z = +28px: Dynamic Pointer Specular Sheen */}
        <div className="spatial-portrait__sheen" aria-hidden="true" />

        {/* Z = +34px: Architectural Corner Registration Marks */}
        {showCorners && (
          <div className="spatial-portrait__corners" aria-hidden="true">
            <span className="sp-corner sp-corner--tl" />
            <span className="sp-corner sp-corner--tr" />
            <span className="sp-corner sp-corner--bl" />
            <span className="sp-corner sp-corner--br" />
          </div>
        )}

        {/* Z = +42px: Optional 3D Depth Telemetry Badge */}
        {showDepthBadge && (
          <span className="spatial-portrait__depth-tag ed-mono" aria-hidden="true">
            3D · DEPTH
          </span>
        )}

        {/* Z = +44px: Optional Interactive Dual-Portrait Toggle */}
        {showModeToggle && variants.length > 1 && (
          <div
            className="spatial-portrait__switcher"
            role="tablist"
            aria-label="Switch portrait style"
          >
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={v.id === activeVariant.id}
                className={`spatial-portrait__tab ed-mono ${
                  v.id === activeVariant.id ? 'is-active' : ''
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectVariant(v.id);
                }}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}

        {/* Z = +46px: Slot for section-specific foreground overlays (VS badge, AI Copilot CTA, etc.) */}
        {children && <div className="spatial-portrait__overlay">{children}</div>}
      </div>
    </div>
  );
};
