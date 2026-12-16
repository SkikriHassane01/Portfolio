import React, { useState, useEffect, useRef } from 'react';
import './LoadingIntro.css';

interface LoadingIntroProps {
  /** Called when the exit animation finishes and scrubber should take over */
  onComplete: () => void;
  /** 0–1 overall loading progress from the preloader */
  loadingProgress: number;
  /** True when 100% loaded and decoded */
  isReady: boolean;
  /** Fired the instant the exit animation begins, so the app can mount the
   *  hero behind it. Without this the reveal uncovers an empty canvas. */
  onExitStart?: () => void;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
}

const GREETINGS = [
  { text: 'Hello', lang: 'English' },
  { text: 'Bonjour', lang: 'French' },
  { text: 'Marhaban', lang: 'Arabic' },
  { text: 'Konnichiwa', lang: 'Japanese' },
  { text: 'Hola', lang: 'Spanish' },
  { text: 'Ciao', lang: 'Italian' },
  { text: 'Hallo', lang: 'German' },
  { text: 'Olá', lang: 'Portuguese' },
  { text: 'Welcome', lang: 'Ready' }
];

export const LoadingIntro: React.FC<LoadingIntroProps> = ({
  onComplete,
  loadingProgress,
  isReady,
  onExitStart,
}) => {
  const [displayProgress, setDisplayProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // SVG Circular Loader variables (Bigger size: 300px diameter)
  const radius = 150;
  const stroke = 3.5;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;

  // 1. Track real load progress.
  // This used to run a fake 4.5s timer, which meant a fast connection still
  // waited 4.5s. The ring now eases toward the actual figure from the
  // preloader, so the intro lasts exactly as long as loading does.
  useEffect(() => {
    let animationFrameId: number;
    let settled = false;

    const tick = () => {
      const target = isReady ? 1 : Math.min(loadingProgress, 0.97);
      // Ease toward the target rather than snapping — keeps the ring smooth
      // when several frames resolve in the same instant. Converges faster
      // once loading is done, so a quick connection isn't held by the easing.
      progressRef.current += (target - progressRef.current) * (isReady ? 0.3 : 0.12);

      if (target === 1 && progressRef.current > 0.99) progressRef.current = 1;
      setDisplayProgress(progressRef.current);

      if (progressRef.current < 1) {
        animationFrameId = requestAnimationFrame(tick);
      } else if (!settled) {
        settled = true;
        // Start the exit, and tell the app to mount the hero immediately —
        // it paints behind the intro so the exit animation reveals a
        // finished frame rather than a blank canvas.
        setExiting(true);
        onExitStart?.();
        timerRef.current = setTimeout(onComplete, 900); // matches CSS exit
      }
    };

    animationFrameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isReady, loadingProgress, onComplete, onExitStart]);

  // 2. 3D Globe Particle Simulation (Bigger size: 380px)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let angleY = 0.0035; // speed of Y rotation
    let angleX = 0.0025; // speed of X rotation

    // Screen sizing
    const size = 380;
    canvas.width = size * window.devicePixelRatio;
    canvas.height = size * window.devicePixelRatio;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    // Generate equidistant points on a sphere (Fibonacci Sphere algorithm)
    const points: Point3D[] = [];
    const numPoints = 140; // increased count for bigger size
    const sphereRadius = 110; // bigger radius

    for (let i = 0; i < numPoints; i++) {
      const offset = 2 / numPoints;
      const increment = Math.PI * (3 - Math.sqrt(5)); // golden golden angle

      const y = ((i * offset) - 1) + (offset / 2);
      const r = Math.sqrt(1 - y * y);
      const phi = i * increment;

      const x = Math.cos(phi) * r;
      const z = Math.sin(phi) * r;

      points.push({
        x: x * sphereRadius,
        y: y * sphereRadius,
        z: z * sphereRadius
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const distance = 220;
      const projectionScale = 210;

      // Dynamic Y and X rotation matrix constants
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);

      // 1. Rotate, project, and sort points by depth (painters algorithm)
      const projected = points.map(p => {
        // Rotate around Y-axis
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;

        // Rotate around X-axis
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;

        // Update coordinates in-place to accumulate rotation
        p.x = x1;
        p.y = y2;
        p.z = z2;

        // Perspective Projection
        const depth = 1 / (distance + z2);
        const px = cx + x1 * projectionScale * depth;
        const py = cy + y2 * projectionScale * depth;

        return { px, py, z: z2 };
      });

      // 2. Draw wireframe lines for close neighbors
      ctx.strokeStyle = 'rgba(168, 192, 232, 0.05)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i < numPoints; i++) {
        for (let j = i + 1; j < numPoints; j++) {
          const dx = projected[i].px - projected[j].px;
          const dy = projected[i].py - projected[j].py;
          const dist = Math.sqrt(dx * dx + dy * dy);

          // Only connect nearby points on screen
          if (dist < 45) {
            ctx.beginPath();
            ctx.moveTo(projected[i].px, projected[i].py);
            ctx.lineTo(projected[j].px, projected[j].py);
            ctx.stroke();
          }
        }
      }

      // 3. Draw particles
      projected.forEach(p => {
        // Depth mapping: closer particles are brighter and larger
        const alpha = Math.max(0.1, Math.min(1.0, (p.z + 110) / 220));
        const pSize = Math.max(0.8, (p.z + 110) / 50);

        ctx.fillStyle = `rgba(197, 168, 128, ${alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(p.px, p.py, pSize, 0, Math.PI * 2);
        ctx.fill();

        // Subtle glow core on the front particles
        if (p.z > 50) {
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.35})`;
          ctx.beginPath();
          ctx.arc(p.px, p.py, pSize * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, []);

  // Map progress smoothly to greetings list index with safety fallback
  const greetingIndex = Number.isNaN(displayProgress) ? 0 : Math.min(
    Math.floor(displayProgress * GREETINGS.length),
    GREETINGS.length - 1
  );
  const currentGreeting = GREETINGS[greetingIndex] || GREETINGS[0];

  const strokeDashoffset = circumference - displayProgress * circumference;
  const percentage = Math.round(displayProgress * 100);

  // Dynamic specialized field tags synced to progress
  let statusText = 'COMPUTER SCIENCE';
  if (percentage < 25) {
    statusText = 'COMPUTER SCIENCE';
  } else if (percentage >= 25 && percentage < 50) {
    statusText = 'AI ENGINEERING';
  } else if (percentage >= 50 && percentage < 75) {
    statusText = 'GENERATIVE AI';
  } else if (percentage >= 75) {
    statusText = 'AI AGENTS';
  }

  return (
    <div
      className={`loading-root ${exiting ? 'loading-exit' : ''}`}
      aria-live="polite"
      aria-label="Preloading website graphics"
    >
      {/* 1. Welcome Greeting Wrapper (Above the Shape) */}
      <div className="greeting-wrapper">
        <span key={currentGreeting.text} className="greeting-text">
          {currentGreeting.text}
        </span>
      </div>

      {/* 2. Bigger Circular Shape & Globe Container (Center) */}
      <div className="loader-container">
        {/* HTML5 3D Particle Globe */}
        <canvas ref={canvasRef} className="globe-canvas" />

        {/* Circular SVG Ring */}
        <svg
          height={radius * 2}
          width={radius * 2}
          className="progress-svg"
        >
          <circle
            stroke="rgba(255, 255, 255, 0.015)"
            fill="transparent"
            strokeWidth={stroke}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          <circle
            className="progress-circle-fill"
            stroke="url(#loaderGrad)"
            fill="transparent"
            strokeWidth={stroke}
            strokeDasharray={circumference + ' ' + circumference}
            style={{ strokeDashoffset }}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          <defs>
            <linearGradient id="loaderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" /> {/* Glowing Sky Blue */}
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* 3. Progress percentage and dynamic details (Below the Shape) */}
      <div className="loader-meta">
        <div className="loader-percentage-bar">
          <div className="percentage-num">{percentage}%</div>
          <div className="status-label">{statusText}</div>
        </div>
      </div>
    </div>
  );
};

export default LoadingIntro;
