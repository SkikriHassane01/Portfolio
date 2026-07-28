import React, { useEffect, useRef } from 'react';
import { useDebounce } from '../../hooks/useDebounce';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

interface WaveVisualizerCanvasProps {
  className?: string;
}

export const WaveVisualizerCanvas: React.FC<WaveVisualizerCanvasProps> = ({ className }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isVisibleRef = useRef<boolean>(true);
  const prefersReducedMotion = usePrefersReducedMotion();

  // IntersectionObserver: Pause canvas redraws when the component scrolls off-screen
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
      },
      { rootMargin: '200px' },
    );

    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const handleResize = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (parent) {
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    } else {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
  };

  const debouncedResize = useDebounce(handleResize, 150);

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

    handleResize();

    // If reduced motion is requested, render one static initial frame and stop
    if (prefersReducedMotion) {
      draw();
      return;
    }

    const animate = () => {
      // Only execute CPU/GPU math & canvas clears if visible on screen
      if (isVisibleRef.current) {
        time += 0.02;
        updateWaveData();
        draw();
      }
      animationFrameId = requestAnimationFrame(animate);
    };

    window.addEventListener('resize', debouncedResize);
    animate();

    return () => {
      window.removeEventListener('resize', debouncedResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [debouncedResize, prefersReducedMotion]);

  return <canvas ref={canvasRef} className={className || 'wave-canvas'} />;
};
