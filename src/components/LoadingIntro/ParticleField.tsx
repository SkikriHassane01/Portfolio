import './ParticleField.css';

interface Particle {
  id: number;
  x: number;   // vw %
  y: number;   // vh %
  size: number; // px
  duration: number; // animation seconds
  delay: number;
  driftX: number; // px drift
  driftY: number; // px drift
}

/** Deterministic pseudo-random based on seed */
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

const COUNT = 30;
const rand = seededRandom(137); // different seed for a new look

const PARTICLES: Particle[] = Array.from({ length: COUNT }, (_, i) => ({
  id: i,
  x:        rand() * 100,
  y:        rand() * 100,
  size:     rand() * 2.5 + 1,
  duration: rand() * 8 + 6,
  delay:    rand() * -10,
  driftX:   (rand() - 0.5) * 80,
  driftY:   (rand() - 0.5) * 80,
}));

export function ParticleField(): React.ReactElement {
  return (
    <div className="particle-field" aria-hidden="true">
      {PARTICLES.map((p) => (
        <span
          key={p.id}
          className="particle"
          style={{
            left:              `${p.x}vw`,
            top:               `${p.y}vh`,
            width:             `${p.size}px`,
            height:            `${p.size}px`,
            animationDuration: `${p.duration}s`,
            animationDelay:    `${p.delay}s`,
            '--drift-x':       `${p.driftX}px`,
            '--drift-y':       `${p.driftY}px`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
