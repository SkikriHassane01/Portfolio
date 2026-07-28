import React, { useRef, useEffect } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import './SkyField.css';

/**
 * The sky that continues past the hero.
 *
 * One fixed fullscreen WebGL quad behind every section from About down. It is
 * not a decorative gradient — it is the same sky the hero establishes, and it
 * evolves across the page: dense and cold at About, thinning and warming
 * toward Contact, reaching astronomical dawn at the footer.
 *
 * Cost control, because an always-on fullscreen shader is otherwise a battery
 * drain: renders at half resolution, pauses when the tab is hidden, and
 * pauses when scrolled out of view. Falls back to a static CSS gradient when
 * WebGL is unavailable or the user prefers reduced motion.
 */

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;

out vec4 outColor;

uniform vec2  uRes;
uniform float uTime;
uniform float uScroll;    // 0 at section top, 1 at page bottom
uniform vec2  uMouse;     // lerped, normalised
uniform vec3  uAccent;    // K-type gold
uniform vec3  uAccent2;   // A-type blue-white
uniform vec3  uAccent3;   // M-type warm
uniform vec3  uBg;
uniform float uLight;     // 1.0 in light theme

// ── noise ──────────────────────────────────────────────────
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1, 0)), u.x),
    mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * vnoise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

// One parallax layer of stars. Cell-based so each star has a stable identity
// and can twinkle on its own phase.
float starLayer(vec2 uv, float density, float scale, float seed) {
  vec2 g = uv * scale;
  vec2 id = floor(g);
  vec2 f  = fract(g) - 0.5;

  float h = hash(id + seed);
  if (h > density) return 0.0;

  // jitter position within the cell so the grid never reads as a grid
  vec2 off = vec2(hash(id + seed + 1.0), hash(id + seed + 2.0)) - 0.5;
  float d = length(f - off * 0.7);

  float mag = hash(id + seed + 3.0);            // brightness class
  float twinkle = 0.62 + 0.38 * sin(uTime * (0.4 + mag) + h * 42.0);

  return smoothstep(0.055, 0.0, d) * mag * twinkle;
}

void main() {
  vec2 uv  = gl_FragCoord.xy / uRes;
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  vec2 p   = uv * asp;

  // Cursor and scroll both shift the field — the sky answers to you.
  vec2 par = uMouse * 0.02 + vec2(0.0, uScroll * 0.35);

  // ── nebula: domain-warped fbm ────────────────────────────
  vec2 q = vec2(fbm(p * 1.6 + par + uTime * 0.012),
                fbm(p * 1.6 + par + 5.2 + uTime * 0.009));
  vec2 r = vec2(fbm(p * 1.6 + 3.4 * q + 1.7),
                fbm(p * 1.6 + 3.4 * q + 9.2));
  float neb = fbm(p * 1.6 + 3.2 * r);
  neb = smoothstep(0.28, 0.92, neb);

  // Colour temperature travels across the page: cold blue-white at the top,
  // warming toward dawn at the bottom.
  float warm = smoothstep(0.35, 1.0, uScroll);
  vec3 nebCol = mix(uAccent2, mix(uAccent, uAccent3, warm * 0.7), warm);

  // Density thins as you descend — the sky opens up.
  float nebAmt = neb * mix(0.16, 0.05, uScroll);

  vec3 col = uBg + nebCol * nebAmt;

  // ── stars: three parallax layers ─────────────────────────
  float s = 0.0;
  s += starLayer(p + par * 0.30, 0.055, 26.0, 0.0)  * 0.55;
  s += starLayer(p + par * 0.65, 0.040, 46.0, 7.0)  * 0.80;
  s += starLayer(p + par * 1.00, 0.028, 74.0, 19.0) * 1.00;

  // Star count falls off toward the footer, matching the nebula thinning.
  s *= mix(1.0, 0.35, smoothstep(0.5, 1.0, uScroll));

  vec3 starCol = mix(uAccent2, uAccent, 0.35);
  col += starCol * s;

  // ── dawn: the sequence resolves ──────────────────────────
  float dawn = smoothstep(0.72, 1.0, uScroll);
  col = mix(col, col + uAccent3 * 0.05 * (1.0 - uv.y), dawn);

  // In light theme the sky is a faint wash, not a starfield.
  col = mix(col, uBg + nebCol * nebAmt * 0.35, uLight);

  outColor = vec4(col, 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn('SkyField shader:', gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

/** Read a CSS custom property as a normalised rgb triple. */
function cssRGB(name: string, fallback: [number, number, number]) {
  if (typeof window === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const hex = v.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] as [
      number,
      number,
      number,
    ];
  }
  const rgb = v.match(/(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  if (rgb) {
    return [+rgb[1] / 255, +rgb[2] / 255, +rgb[3] / 255] as [number, number, number];
  }
  return fallback;
}

interface SkyFieldProps {
  theme: 'dark' | 'light';
}

export const SkyField: React.FC<SkyFieldProps> = ({ theme }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    // Reduced motion gets the CSS gradient fallback and no render loop at all.
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'low-power',
      depth: false,
    });
    if (!gl) return; // CSS fallback stays visible

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;

    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('SkyField link:', gl.getProgramInfoLog(prog));
      return;
    }
    gl.useProgram(prog);

    // Fullscreen triangle pair
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = {
      res: gl.getUniformLocation(prog, 'uRes'),
      time: gl.getUniformLocation(prog, 'uTime'),
      scroll: gl.getUniformLocation(prog, 'uScroll'),
      mouse: gl.getUniformLocation(prog, 'uMouse'),
      accent: gl.getUniformLocation(prog, 'uAccent'),
      accent2: gl.getUniformLocation(prog, 'uAccent2'),
      accent3: gl.getUniformLocation(prog, 'uAccent3'),
      bg: gl.getUniformLocation(prog, 'uBg'),
      light: gl.getUniformLocation(prog, 'uLight'),
    };

    // Half resolution: a soft nebula shows no visible loss, and it halves
    // fragment cost outright.
    const SCALE = 0.5;
    const resize = () => {
      const w = Math.max(1, Math.round(window.innerWidth * SCALE));
      const h = Math.max(1, Math.round(window.innerHeight * SCALE));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(u.res, w, h);
    };
    resize();
    window.addEventListener('resize', resize);

    // Palette follows the theme tokens rather than being hardcoded here.
    let palette = { a: [0, 0, 0], b: [0, 0, 0], c: [0, 0, 0], bg: [0, 0, 0] };
    const readPalette = () => {
      palette = {
        a: cssRGB('--clr-accent', [0.77, 0.66, 0.5]),
        b: cssRGB('--clr-accent-2', [0.66, 0.75, 0.91]),
        c: cssRGB('--clr-accent-3', [0.91, 0.66, 0.49]),
        bg: cssRGB('--clr-bg', [0.02, 0.01, 0.03]),
      };
    };
    readPalette();

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: MouseEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('mousemove', onMove, { passive: true });

    // Pause when off-screen or backgrounded — this is the difference between
    // an ambient background and a battery complaint.
    let visible = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && raf === 0) raf = requestAnimationFrame(frame);
      },
      { threshold: 0 },
    );
    io.observe(canvas);

    const onVisibility = () => {
      if (!document.hidden && visible && raf === 0) {
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    let raf = 0;
    let start = performance.now();
    let lastTheme = themeRef.current;

    const frame = (now: number) => {
      if (!visible || document.hidden) {
        raf = 0;
        return;
      }

      if (themeRef.current !== lastTheme) {
        lastTheme = themeRef.current;
        readPalette();
      }

      // Ease the cursor so the parallax glides instead of snapping.
      mouse.x += (mouse.tx - mouse.x) * 0.045;
      mouse.y += (mouse.ty - mouse.y) * 0.045;

      const max = document.documentElement.scrollHeight - window.innerHeight;
      const scroll = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;

      gl.uniform1f(u.time, (now - start) / 1000);
      gl.uniform1f(u.scroll, scroll);
      gl.uniform2f(u.mouse, mouse.x, mouse.y);
      gl.uniform3fv(u.accent, palette.a);
      gl.uniform3fv(u.accent2, palette.b);
      gl.uniform3fv(u.accent3, palette.c);
      gl.uniform3fv(u.bg, palette.bg);
      gl.uniform1f(u.light, themeRef.current === 'light' ? 1 : 0);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('visibilitychange', onVisibility);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
      // Deliberately NOT calling loseContext(): the canvas element survives
      // this effect, and StrictMode's double-invoke would then hand the
      // second mount a dead context. Deleting the resources above is enough;
      // the context goes with the element.
    };
  }, [prefersReducedMotion]);

  return (
    <div className="skyfield" aria-hidden="true">
      <canvas ref={canvasRef} className="skyfield-canvas" />
    </div>
  );
};

export default SkyField;
