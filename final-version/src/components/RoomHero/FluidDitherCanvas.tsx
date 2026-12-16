import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface FluidViewState {
  scale: number;
  originX: number;
  originY: number;
  pitch?: number;
}

export interface FluidDitherHandle {
  setView: (view: FluidViewState) => void;
  splat: (u: number, v: number, dx: number, dy: number) => void;
}

export interface FluidDitherProps {
  className?: string;
  baseColor?: string;
  markColor?: string;
  trailColor?: string;
  pitch?: number;
}

const DEFAULTS = {
  baseColor: '#0B0B0E',
  markColor: '#202026',
  trailColor: '#C5A880',
  pitch: 6,
  maxDpr: 1.5,
  maxPixels: 4_500_000,
  sceneScale: 0.5,
  fluid: {
    simResolution: 128,
    dyeResolution: 384,
    velocityDissipation: 1.6,
    dyeDissipation: 2.0,
    curl: 18,
    pressureIterations: 10,
    splatForce: 2400,
    splatDye: 0.26,
    brushRadius: 60,
  },
} as const;

const HEADER = `#version 300 es
precision highp float;
`;

const VERT_SRC = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const CNOISE_GLSL = `
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
vec2 fade(vec2 t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }

float cnoise(vec2 P) {
  vec4 Pi = floor(P.xyxy) + vec4(0.0, 0.0, 1.0, 1.0);
  vec4 Pf = fract(P.xyxy) - vec4(0.0, 0.0, 1.0, 1.0);
  Pi = mod289(Pi);
  vec4 ix = Pi.xzxz;
  vec4 iy = Pi.yyww;
  vec4 fx = Pf.xzxz;
  vec4 fy = Pf.yyww;
  vec4 i = permute(permute(ix) + iy);
  vec4 gx = fract(i * (1.0 / 41.0)) * 2.0 - 1.0;
  vec4 gy = abs(gx) - 0.5;
  vec4 tx = floor(gx + 0.5);
  gx = gx - tx;
  vec2 g00 = vec2(gx.x, gy.x);
  vec2 g10 = vec2(gx.y, gy.y);
  vec2 g01 = vec2(gx.z, gy.z);
  vec2 g11 = vec2(gx.w, gy.w);
  vec4 norm = taylorInvSqrt(vec4(dot(g00, g00), dot(g01, g01), dot(g10, g10), dot(g11, g11)));
  g00 *= norm.x;
  g01 *= norm.y;
  g10 *= norm.z;
  g11 *= norm.w;
  float n00 = dot(g00, vec2(fx.x, fy.x));
  float n10 = dot(g10, vec2(fx.y, fy.y));
  float n01 = dot(g01, vec2(fx.z, fy.z));
  float n11 = dot(g11, vec2(fx.w, fy.w));
  vec2 fadeXY = fade(Pf.xy);
  vec2 nX = mix(vec2(n00, n01), vec2(n10, n11), fadeXY.x);
  return 2.3 * mix(nX.x, nX.y, fadeXY.y);
}`;

const BAYER4_GLSL = `
const float BAYER4[16] = float[16](
   0.0,  8.0,  2.0, 10.0,
  12.0,  4.0, 14.0,  6.0,
   3.0, 11.0,  1.0,  9.0,
  15.0,  7.0, 13.0,  5.0
);
float bayer4(vec2 cell) {
  ivec2 c = ivec2(mod(cell, 4.0));
  return (BAYER4[c.y * 4 + c.x] + 0.5) / 16.0;
}`;

const TONE_FRAG = `${HEADER}
uniform float uTime;
uniform float uPxPerTexel;
out vec4 outColor;
${CNOISE_GLSL}
float tone(vec2 p, float t) {
  vec2 q = p / 620.0;
  float a = cnoise(q + vec2(-t * 0.02, t * 0.012));
  float b = cnoise(q * 2.4 + a + vec2(t * 0.018, 0.0));
  return clamp(0.36 + 0.34 * a + 0.2 * b, 0.0, 0.84);
}
void main() {
  float value = tone(gl_FragCoord.xy * uPxPerTexel, uTime);
  outColor = vec4(clamp(value, 0.0, 1.0), 0.0, 0.0, 1.0);
}`;

const SCREEN_FRAG = `${HEADER}
in vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uDye;
uniform vec2 uResolution;
uniform float uPixelRatio;
uniform float uTrail;
uniform vec3 uView;
uniform float uPitch;
uniform vec3 uGround;
uniform vec3 uGlyph;
uniform vec3 uAccent;
out vec4 outColor;

vec2 fieldCoord() {
  return uView.yz + (gl_FragCoord.xy - uView.yz) / uView.x;
}
${BAYER4_GLSL}

void main() {
  vec2 px = fieldCoord() / uPixelRatio;
  vec2 id = floor(px / uPitch);
  vec2 local = (fract(px / uPitch) - 0.5) * uPitch;
  vec2 uv = (id + 0.5) * uPitch * uPixelRatio / uResolution;

  float tVal = texture(uScene, uv).r;
  float dye = min(texture(uDye, uv).r, 1.5) * uTrail;

  float level = floor(clamp(tVal + dye * 0.9, 0.0, 0.999) * 5.0 + (bayer4(id) - 0.5) * 0.8);
  level = clamp(level, 0.0, 4.0);

  float unit = uPitch / 12.0;
  float fromCentre = max(abs(local.x), abs(local.y));
  float edge = 0.5 / max(uPixelRatio * uView.x, 0.001);
  float stroke = max(0.7 * unit, 0.5 / max(uView.x, 0.001));
  float mark = 0.0;
  if (level > 3.5) {
    mark = 1.0 - smoothstep(4.5 * unit - edge, 4.5 * unit + edge, fromCentre);
  } else if (level > 2.5) {
    mark = 1.0 - smoothstep(stroke - edge, stroke + edge, abs(fromCentre - 3.8 * unit));
  } else if (level > 1.5) {
    mark = 1.0 - smoothstep(2.0 * unit - edge, 2.0 * unit + edge, fromCentre);
  } else if (level > 0.5) {
    mark = 1.0 - smoothstep(1.0 * unit - edge, 1.0 * unit + edge, fromCentre);
  }

  vec3 color = mix(uGlyph, uAccent, smoothstep(0.03, 0.4, dye));
  outColor = vec4(mix(uGround, color, mark), 1.0);
}`;

const SPLAT_FRAG = `${HEADER}
in vec2 vUv;
uniform sampler2D uTarget;
uniform float uAspect;
uniform vec3 uColor;
uniform vec2 uPoint;
uniform float uRadius;
out vec4 outColor;
void main() {
  vec2 p = vUv - uPoint;
  p.x *= uAspect;
  float falloff = exp(-dot(p, p) / uRadius);
  outColor = vec4(texture(uTarget, vUv).xyz + uColor * falloff, 1.0);
}`;

const ADVECT_FRAG = `${HEADER}
in vec2 vUv;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uTexelSize;
uniform float uDt;
uniform float uDissipation;
out vec4 outColor;
void main() {
  vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uTexelSize;
  vec4 result = texture(uSource, coord) / (1.0 + uDissipation * uDt);
  outColor = result;
}`;

const CURL_FRAG = `${HEADER}
in vec2 vUv;
uniform sampler2D uVelocity;
uniform vec2 uTexelSize;
out vec4 outColor;
void main() {
  float L = texture(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).y;
  float R = texture(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).y;
  float T = texture(uVelocity, vUv + vec2(0.0, uTexelSize.y)).x;
  float B = texture(uVelocity, vUv - vec2(0.0, uTexelSize.y)).x;
  outColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`;

const VORTICITY_FRAG = `${HEADER}
in vec2 vUv;
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float uCurlStrength;
uniform float uDt;
uniform vec2 uTexelSize;
out vec4 outColor;
void main() {
  float L = texture(uCurl, vUv - vec2(uTexelSize.x, 0.0)).x;
  float R = texture(uCurl, vUv + vec2(uTexelSize.x, 0.0)).x;
  float T = texture(uCurl, vUv + vec2(0.0, uTexelSize.y)).x;
  float B = texture(uCurl, vUv - vec2(0.0, uTexelSize.y)).x;
  float C = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= uCurlStrength * C;
  force.y *= -1.0;
  vec2 vel = texture(uVelocity, vUv).xy + force * uDt;
  outColor = vec4(clamp(vel, -1000.0, 1000.0), 0.0, 1.0);
}`;

const DIVERGENCE_FRAG = `${HEADER}
in vec2 vUv;
uniform sampler2D uVelocity;
uniform vec2 uTexelSize;
out vec4 outColor;
void main() {
  float L = texture(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).x;
  float R = texture(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).x;
  float T = texture(uVelocity, vUv + vec2(0.0, uTexelSize.y)).y;
  float B = texture(uVelocity, vUv - vec2(0.0, uTexelSize.y)).y;
  outColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`;

const PRESSURE_FRAG = `${HEADER}
in vec2 vUv;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
uniform vec2 uTexelSize;
out vec4 outColor;
void main() {
  float L = texture(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
  float R = texture(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
  float T = texture(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
  float B = texture(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
  float divergence = texture(uDivergence, vUv).x;
  outColor = vec4((L + R + T + B - divergence) * 0.25, 0.0, 0.0, 1.0);
}`;

const GRADIENT_FRAG = `${HEADER}
in vec2 vUv;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
uniform vec2 uTexelSize;
out vec4 outColor;
void main() {
  float L = texture(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
  float R = texture(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
  float T = texture(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
  float B = texture(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
  vec2 vel = texture(uVelocity, vUv).xy - vec2(R - L, T - B);
  outColor = vec4(vel, 0.0, 1.0);
}`;

function parseHexRgb(hex: string): [number, number, number] {
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  }
  if (!/^[0-9a-f]{6}$/i.test(clean)) {
    return [0.043, 0.043, 0.055];
  }
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function fitResolution(base: number, aspect: number): { w: number; h: number } {
  return aspect >= 1
    ? { w: base, h: Math.max(1, Math.round(base / aspect)) }
    : { w: Math.max(1, Math.round(base * aspect)), h: base };
}

interface FboTarget {
  tex: WebGLTexture;
  fbo: WebGLFramebuffer;
  w: number;
  h: number;
}

interface PingPong {
  read: FboTarget;
  write: FboTarget;
  w: number;
  h: number;
  swap: () => void;
}

interface ProgramInfo {
  program: WebGLProgram;
  loc: (name: string) => WebGLUniformLocation | null;
}

interface TexFormat {
  internal: number;
  format: number;
  type: number;
}

interface FluidState {
  aspect: number;
  splatRadius: number;
  velocity: PingPong;
  dye: PingPong;
  pressure: PingPong;
  curl: FboTarget;
  divergence: FboTarget;
}

// Graceful Canvas2D Bayer4 dot-matrix fallback when WebGL2 is unavailable
function mountCanvas2DFallback(
  canvas: HTMLCanvasElement,
  groundHex: string,
  markHex: string,
  accentHex: string,
  basePitch: number,
  apiRef: { current: FluidDitherHandle },
): () => void {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return () => {};

  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const bayer = [
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5,
  ];

  let w = 1;
  let h = 1;
  let raf = 0;
  let inView = true;
  let t = 0;
  let destroyed = false;
  let curPitch = Math.max(basePitch, 10);
  const trail: { x: number; y: number; life: number }[] = [];

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, Math.floor(rect.width));
    h = Math.max(1, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, DEFAULTS.maxDpr);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const draw = () => {
    if (destroyed) return;
    t += 0.014;
    ctx.fillStyle = groundHex;
    ctx.fillRect(0, 0, w, h);

    for (let i = trail.length - 1; i >= 0; i--) {
      trail[i].life -= 0.025;
      if (trail[i].life <= 0) trail.splice(i, 1);
    }

    const pitch = Math.max(10, Math.round(curPitch * 1.4));
    const cols = Math.ceil(w / pitch);
    const rows = Math.ceil(h / pitch);

    for (let r = 0; r < rows; r++) {
      const cy = r * pitch + pitch * 0.5;
      for (let c = 0; c < cols; c++) {
        const cx = c * pitch + pitch * 0.5;
        const n =
          Math.sin(cx * 0.0085 - t) * Math.cos(cy * 0.0085 + t * 0.65) * 0.32 +
          Math.sin((cx + cy) * 0.005 + t * 0.8) * 0.16 +
          0.36;

        let dye = 0;
        for (let k = 0; k < trail.length; k++) {
          const dx = cx - trail[k].x;
          const dy = cy - trail[k].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 14400) {
            const val = (1 - d2 / 14400) * trail[k].life;
            if (val > dye) dye = val;
          }
        }

        const bv = (bayer[(r & 3) * 4 + (c & 3)] + 0.5) / 16 - 0.5;
        const level = Math.max(
          0,
          Math.min(4, Math.floor(Math.min(0.999, n + dye * 0.9) * 5 + bv * 0.8)),
        );
        if (level === 0) continue;

        ctx.fillStyle = dye > 0.08 ? accentHex : markHex;
        const unit = pitch / 12;
        if (level === 4) {
          const s = 9 * unit;
          ctx.fillRect(cx - s * 0.5, cy - s * 0.5, s, s);
        } else if (level === 3) {
          const s = 7.6 * unit;
          ctx.strokeStyle = dye > 0.08 ? accentHex : markHex;
          ctx.lineWidth = Math.max(1, 1.3 * unit);
          ctx.strokeRect(cx - s * 0.5, cy - s * 0.5, s, s);
        } else if (level === 2) {
          const s = 4 * unit;
          ctx.fillRect(cx - s * 0.5, cy - s * 0.5, s, s);
        } else {
          const s = 2 * unit;
          ctx.fillRect(cx - s * 0.5, cy - s * 0.5, s, s);
        }
      }
    }
  };

  const loop = () => {
    raf = 0;
    if (!inView || document.visibilityState !== 'visible' || reducedMq.matches || destroyed) return;
    draw();
    raf = requestAnimationFrame(loop);
  };

  const syncLoop = () => {
    const active = inView && document.visibilityState === 'visible' && !reducedMq.matches && !destroyed;
    if (active && !raf) {
      raf = requestAnimationFrame(loop);
    } else if (!active && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!inView || reducedMq.matches) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < -40 || x > rect.width + 40 || y < -40 || y > rect.height + 40) return;
    trail.push({ x, y, life: 1 });
    if (trail.length > 22) trail.shift();
  };

  apiRef.current = {
    setView(v) {
      if (v.pitch && v.pitch > 0) curPitch = v.pitch;
    },
    splat(u, v) {
      trail.push({ x: u * w, y: (1 - v) * h, life: 0.9 });
      if (trail.length > 22) trail.shift();
    },
  };

  const ro = new ResizeObserver(() => {
    resize();
    draw();
  });
  const io = new IntersectionObserver(
    (entries) => {
      inView = entries[entries.length - 1]?.isIntersecting ?? false;
      syncLoop();
    },
    { threshold: 0 },
  );

  resize();
  draw();
  ro.observe(canvas);
  io.observe(canvas);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('visibilitychange', syncLoop);
  reducedMq.addEventListener('change', syncLoop);
  syncLoop();

  return () => {
    destroyed = true;
    if (raf) cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    window.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('visibilitychange', syncLoop);
    reducedMq.removeEventListener('change', syncLoop);
  };
}

export const FluidDitherCanvas = forwardRef<FluidDitherHandle, FluidDitherProps>(
  function FluidDitherCanvas(
    {
      className,
      baseColor = DEFAULTS.baseColor,
      markColor = DEFAULTS.markColor,
      trailColor = DEFAULTS.trailColor,
      pitch = DEFAULTS.pitch,
    },
    ref,
  ) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const apiRef = useRef<FluidDitherHandle>({
      setView: () => {},
      splat: () => {},
    });

    useImperativeHandle(ref, () => ({
      setView: (v) => apiRef.current.setView(v),
      splat: (u, v, dx, dy) => apiRef.current.splat(u, v, dx, dy),
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
      });

      if (!gl) {
        return mountCanvas2DFallback(
          canvas,
          baseColor,
          markColor,
          trailColor,
          pitch,
          apiRef,
        );
      }

      const groundRgb = parseHexRgb(baseColor);
      const glyphRgb = parseHexRgb(markColor);
      const accentRgb = parseHexRgb(trailColor);
      const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const coarseMq = window.matchMedia('(pointer: coarse)');
      const maxFps = coarseMq.matches ? 30 : 60;

      let vao: WebGLVertexArrayObject | null = null;
      let quadBuf: WebGLBuffer | null = null;
      let fallbackTex: WebGLTexture | null = null;
      let sceneFbo: FboTarget | null = null;
      let fluid: FluidState | null = null;
      let halfFloatFmt: TexFormat | null = null;
      const rgba8Fmt: TexFormat = {
        internal: gl.RGBA8,
        format: gl.RGBA,
        type: gl.UNSIGNED_BYTE,
      };

      let programs: {
        tone: ProgramInfo;
        screen: ProgramInfo;
        splat: ProgramInfo;
        advect: ProgramInfo;
        curl: ProgramInfo;
        vorticity: ProgramInfo;
        divergence: ProgramInfo;
        pressure: ProgramInfo;
        gradient: ProgramInfo;
      } | null = null;

      let canvasW = 0;
      let canvasH = 0;
      let pixelRatio = 1;
      let pxPerTexel = 1;
      let simTime = 0;
      let rafId = 0;
      let lastFrameMs = 0;
      let fluidActive = false;
      let fluidIdleAge = 0;
      let inView = true;
      let contextLost = false;
      let destroyed = false;

      const pointer = { x: 0, y: 0, hasLast: false };
      const splatQueue: number[] = [];
      const view = { scale: 1, originX: 0, originY: 0, pitch };

      function compileShader(type: number, source: string): WebGLShader {
        const shader = gl!.createShader(type);
        if (!shader) throw new Error('FluidDither: createShader failed');
        gl!.shaderSource(shader, source);
        gl!.compileShader(shader);
        if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS) && !gl!.isContextLost()) {
          const info = gl!.getShaderInfoLog(shader) || 'unknown shader error';
          gl!.deleteShader(shader);
          throw new Error(`FluidDither shader compile failed: ${info}`);
        }
        return shader;
      }

      function createProgram(fragSource: string): ProgramInfo {
        const prog = gl!.createProgram();
        if (!prog) throw new Error('FluidDither: createProgram failed');
        const vs = compileShader(gl!.VERTEX_SHADER, VERT_SRC);
        const fs = compileShader(gl!.FRAGMENT_SHADER, fragSource);
        gl!.attachShader(prog, vs);
        gl!.attachShader(prog, fs);
        gl!.bindAttribLocation(prog, 0, 'aPosition');
        gl!.linkProgram(prog);
        gl!.deleteShader(vs);
        gl!.deleteShader(fs);
        if (!gl!.getProgramParameter(prog, gl!.LINK_STATUS) && !gl!.isContextLost()) {
          const info = gl!.getProgramInfoLog(prog) || 'unknown link error';
          gl!.deleteProgram(prog);
          throw new Error(`FluidDither program link failed: ${info}`);
        }
        const uniformMap = new Map<string, WebGLUniformLocation | null>();
        const count = (gl!.getProgramParameter(prog, gl!.ACTIVE_UNIFORMS) as number) || 0;
        for (let i = 0; i < count; i++) {
          const active = gl!.getActiveUniform(prog, i);
          if (active) {
            uniformMap.set(active.name, gl!.getUniformLocation(prog, active.name));
          }
        }
        return {
          program: prog,
          loc: (name: string) => uniformMap.get(name) ?? null,
        };
      }

      function createFbo(w: number, h: number, fmt: TexFormat, filter: number): FboTarget | null {
        const tex = gl!.createTexture();
        const fbo = gl!.createFramebuffer();
        if (!tex || !fbo) return null;
        gl!.bindTexture(gl!.TEXTURE_2D, tex);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, filter);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, filter);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
        gl!.texImage2D(gl!.TEXTURE_2D, 0, fmt.internal, w, h, 0, fmt.format, fmt.type, null);
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo);
        gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, tex, 0);
        if (gl!.checkFramebufferStatus(gl!.FRAMEBUFFER) !== gl!.FRAMEBUFFER_COMPLETE) {
          gl!.deleteTexture(tex);
          gl!.deleteFramebuffer(fbo);
          return null;
        }
        gl!.viewport(0, 0, w, h);
        gl!.clearColor(0, 0, 0, 0);
        gl!.clear(gl!.COLOR_BUFFER_BIT);
        return { tex, fbo, w, h };
      }

      function createPingPong(w: number, h: number, fmt: TexFormat, filter: number): PingPong | null {
        const read = createFbo(w, h, fmt, filter);
        const write = createFbo(w, h, fmt, filter);
        if (!read || !write) {
          if (read) deleteFbo(read);
          if (write) deleteFbo(write);
          return null;
        }
        const pp: PingPong = {
          read,
          write,
          w,
          h,
          swap() {
            const tmp = pp.read;
            pp.read = pp.write;
            pp.write = tmp;
          },
        };
        return pp;
      }

      function deleteFbo(target: FboTarget | null): void {
        if (!target) return;
        gl!.deleteTexture(target.tex);
        gl!.deleteFramebuffer(target.fbo);
      }

      function bindTex(unit: number, tex: WebGLTexture | null): number {
        gl!.activeTexture(gl!.TEXTURE0 + unit);
        gl!.bindTexture(gl!.TEXTURE_2D, tex);
        return unit;
      }

      function drawPass(target: FboTarget | null): void {
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, target ? target.fbo : null);
        gl!.viewport(0, 0, target ? target.w : canvasW, target ? target.h : canvasH);

        const clip = !target && view.scale < 0.999;
        if (clip) {
          gl!.clearColor(groundRgb[0], groundRgb[1], groundRgb[2], 1);
          gl!.clear(gl!.COLOR_BUFFER_BIT);
          const left = Math.max(0, Math.floor(view.originX * (1 - view.scale) * pixelRatio) - 3);
          const bottom = Math.max(
            0,
            Math.floor(
              canvasH - (view.originY * (1 - view.scale) * pixelRatio + canvasH * view.scale),
            ) - 3,
          );
          const right = Math.min(
            canvasW,
            Math.ceil(view.originX * (1 - view.scale) * pixelRatio + canvasW * view.scale) + 3,
          );
          const top = Math.min(
            canvasH,
            Math.ceil(canvasH - view.originY * (1 - view.scale) * pixelRatio) + 3,
          );
          gl!.enable(gl!.SCISSOR_TEST);
          gl!.scissor(left, bottom, Math.max(0, right - left), Math.max(0, top - bottom));
        }

        gl!.drawArrays(gl!.TRIANGLES, 0, 3);
        if (clip) gl!.disable(gl!.SCISSOR_TEST);
      }

      function destroyFluid(): void {
        fluidActive = false;
        fluidIdleAge = 0;
        if (!fluid) return;
        deleteFbo(fluid.velocity.read);
        deleteFbo(fluid.velocity.write);
        deleteFbo(fluid.dye.read);
        deleteFbo(fluid.dye.write);
        deleteFbo(fluid.pressure.read);
        deleteFbo(fluid.pressure.write);
        deleteFbo(fluid.curl);
        deleteFbo(fluid.divergence);
        fluid = null;
        splatQueue.length = 0;
        pointer.hasLast = false;
      }

      function initFluid(cssW: number, cssH: number): void {
        if (!halfFloatFmt || reducedMq.matches) return;
        const aspect = cssW / Math.max(1, cssH);
        const simDim = fitResolution(DEFAULTS.fluid.simResolution, aspect);
        const dyeDim = fitResolution(DEFAULTS.fluid.dyeResolution, aspect);
        const velocity = createPingPong(simDim.w, simDim.h, halfFloatFmt, gl!.LINEAR);
        const dye = createPingPong(dyeDim.w, dyeDim.h, halfFloatFmt, gl!.LINEAR);
        const pressure = createPingPong(simDim.w, simDim.h, halfFloatFmt, gl!.NEAREST);
        const curl = createFbo(simDim.w, simDim.h, halfFloatFmt, gl!.NEAREST);
        const divergence = createFbo(simDim.w, simDim.h, halfFloatFmt, gl!.NEAREST);

        if (!velocity || !dye || !pressure || !curl || !divergence) {
          if (velocity) {
            deleteFbo(velocity.read);
            deleteFbo(velocity.write);
          }
          if (dye) {
            deleteFbo(dye.read);
            deleteFbo(dye.write);
          }
          if (pressure) {
            deleteFbo(pressure.read);
            deleteFbo(pressure.write);
          }
          deleteFbo(curl);
          deleteFbo(divergence);
          return;
        }

        const radiusNorm = DEFAULTS.fluid.brushRadius / Math.max(1, cssH);
        fluid = {
          aspect,
          splatRadius: radiusNorm * radiusNorm,
          velocity,
          dye,
          pressure,
          curl,
          divergence,
        };
      }

      function initGL(): boolean {
        try {
          const hasFloat = !!(
            gl!.getExtension('EXT_color_buffer_float') ||
            gl!.getExtension('EXT_color_buffer_half_float')
          );
          halfFloatFmt = hasFloat
            ? { internal: gl!.RGBA16F, format: gl!.RGBA, type: gl!.HALF_FLOAT }
            : null;

          vao = gl!.createVertexArray();
          gl!.bindVertexArray(vao);
          quadBuf = gl!.createBuffer();
          gl!.bindBuffer(gl!.ARRAY_BUFFER, quadBuf);
          gl!.bufferData(
            gl!.ARRAY_BUFFER,
            new Float32Array([-1, -1, 3, -1, -1, 3]),
            gl!.STATIC_DRAW,
          );
          gl!.enableVertexAttribArray(0);
          gl!.vertexAttribPointer(0, 2, gl!.FLOAT, false, 0, 0);

          programs = {
            tone: createProgram(TONE_FRAG),
            screen: createProgram(SCREEN_FRAG),
            splat: createProgram(SPLAT_FRAG),
            advect: createProgram(ADVECT_FRAG),
            curl: createProgram(CURL_FRAG),
            vorticity: createProgram(VORTICITY_FRAG),
            divergence: createProgram(DIVERGENCE_FRAG),
            pressure: createProgram(PRESSURE_FRAG),
            gradient: createProgram(GRADIENT_FRAG),
          };

          fallbackTex = gl!.createTexture();
          gl!.bindTexture(gl!.TEXTURE_2D, fallbackTex);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.NEAREST);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.NEAREST);
          gl!.texImage2D(
            gl!.TEXTURE_2D,
            0,
            gl!.RGBA8,
            1,
            1,
            0,
            gl!.RGBA,
            gl!.UNSIGNED_BYTE,
            new Uint8Array(4),
          );

          gl!.disable(gl!.BLEND);
          gl!.disable(gl!.DEPTH_TEST);
          return true;
        } catch {
          return false;
        }
      }

      function applySplat(u: number, v: number, dx: number, dy: number): void {
        if (!fluid || !programs) return;
        const p = programs.splat;
        gl!.useProgram(p.program);
        gl!.uniform1f(p.loc('uAspect'), fluid.aspect);
        gl!.uniform2f(p.loc('uPoint'), u, v);
        gl!.uniform1f(p.loc('uRadius'), fluid.splatRadius);

        gl!.uniform1i(p.loc('uTarget'), bindTex(0, fluid.velocity.read.tex));
        gl!.uniform3f(
          p.loc('uColor'),
          dx * DEFAULTS.fluid.splatForce,
          dy * DEFAULTS.fluid.splatForce,
          0,
        );
        drawPass(fluid.velocity.write);
        fluid.velocity.swap();

        gl!.uniform1i(p.loc('uTarget'), bindTex(0, fluid.dye.read.tex));
        gl!.uniform3f(p.loc('uColor'), DEFAULTS.fluid.splatDye, 0, 0);
        drawPass(fluid.dye.write);
        fluid.dye.swap();
      }

      function stepFluid(dtRaw: number): void {
        if (!fluid || !programs) return;
        const dt = Math.min(Math.max(dtRaw, 0.001), 0.0166);
        const { velocity, dye, curl, divergence, pressure } = fluid;
        const tx = 1 / velocity.w;
        const ty = 1 / velocity.h;

        for (let i = 0; i < splatQueue.length; i += 4) {
          applySplat(splatQueue[i], splatQueue[i + 1], splatQueue[i + 2], splatQueue[i + 3]);
        }
        splatQueue.length = 0;

        // Curl
        let prog = programs.curl;
        gl!.useProgram(prog.program);
        gl!.uniform1i(prog.loc('uVelocity'), bindTex(0, velocity.read.tex));
        gl!.uniform2f(prog.loc('uTexelSize'), tx, ty);
        drawPass(curl);

        // Vorticity confinement
        prog = programs.vorticity;
        gl!.useProgram(prog.program);
        gl!.uniform1i(prog.loc('uVelocity'), bindTex(0, velocity.read.tex));
        gl!.uniform1i(prog.loc('uCurl'), bindTex(1, curl.tex));
        gl!.uniform1f(prog.loc('uCurlStrength'), DEFAULTS.fluid.curl);
        gl!.uniform1f(prog.loc('uDt'), dt);
        gl!.uniform2f(prog.loc('uTexelSize'), tx, ty);
        drawPass(velocity.write);
        velocity.swap();

        // Divergence + Pressure projection (10 iterations)
        prog = programs.divergence;
        gl!.useProgram(prog.program);
        gl!.uniform1i(prog.loc('uVelocity'), bindTex(0, velocity.read.tex));
        gl!.uniform2f(prog.loc('uTexelSize'), tx, ty);
        drawPass(divergence);

        gl!.bindFramebuffer(gl!.FRAMEBUFFER, pressure.read.fbo);
        gl!.clearColor(0, 0, 0, 0);
        gl!.clear(gl!.COLOR_BUFFER_BIT);

        prog = programs.pressure;
        gl!.useProgram(prog.program);
        gl!.uniform1i(prog.loc('uDivergence'), bindTex(1, divergence.tex));
        gl!.uniform2f(prog.loc('uTexelSize'), tx, ty);
        for (let iter = 0; iter < DEFAULTS.fluid.pressureIterations; iter++) {
          gl!.uniform1i(prog.loc('uPressure'), bindTex(0, pressure.read.tex));
          drawPass(pressure.write);
          pressure.swap();
        }

        prog = programs.gradient;
        gl!.useProgram(prog.program);
        gl!.uniform1i(prog.loc('uPressure'), bindTex(0, pressure.read.tex));
        gl!.uniform1i(prog.loc('uVelocity'), bindTex(1, velocity.read.tex));
        gl!.uniform2f(prog.loc('uTexelSize'), tx, ty);
        drawPass(velocity.write);
        velocity.swap();

        // Advect velocity & dye
        prog = programs.advect;
        gl!.useProgram(prog.program);
        gl!.uniform1f(prog.loc('uDt'), dt);
        gl!.uniform1i(prog.loc('uVelocity'), bindTex(0, velocity.read.tex));
        gl!.uniform1i(prog.loc('uSource'), bindTex(1, velocity.read.tex));
        gl!.uniform2f(prog.loc('uTexelSize'), tx, ty);
        gl!.uniform1f(prog.loc('uDissipation'), DEFAULTS.fluid.velocityDissipation);
        drawPass(velocity.write);
        velocity.swap();

        gl!.uniform1i(prog.loc('uVelocity'), bindTex(0, velocity.read.tex));
        gl!.uniform1i(prog.loc('uSource'), bindTex(1, dye.read.tex));
        gl!.uniform2f(prog.loc('uTexelSize'), 1 / dye.w, 1 / dye.h);
        gl!.uniform1f(prog.loc('uDissipation'), DEFAULTS.fluid.dyeDissipation);
        drawPass(dye.write);
        dye.swap();

        // Settle idle fluid cleanly so idle frames skip Navier-Stokes passes
        const minDecay = Math.min(
          DEFAULTS.fluid.dyeDissipation,
          DEFAULTS.fluid.velocityDissipation,
        );
        fluidIdleAge += dt;
        if (fluidIdleAge >= 20 / minDecay) {
          fluidActive = false;
          const targets = [
            velocity.read,
            velocity.write,
            dye.read,
            dye.write,
            pressure.read,
            pressure.write,
            curl,
            divergence,
          ];
          for (const tgt of targets) {
            gl!.bindFramebuffer(gl!.FRAMEBUFFER, tgt.fbo);
            gl!.clearColor(0, 0, 0, 0);
            gl!.clear(gl!.COLOR_BUFFER_BIT);
          }
        }
      }

      function resize(): boolean {
        const cssW = canvas!.clientWidth;
        const cssH = canvas!.clientHeight;
        if (cssW === 0 || cssH === 0) return false;
        let dpr = Math.min(window.devicePixelRatio || 1, DEFAULTS.maxDpr);
        dpr = Math.min(dpr, Math.sqrt(DEFAULTS.maxPixels / (cssW * cssH)));
        const nextW = Math.max(1, Math.floor(cssW * dpr));
        const nextH = Math.max(1, Math.floor(cssH * dpr));
        if (nextW === canvasW && nextH === canvasH) return false;

        canvasW = nextW;
        canvasH = nextH;
        pixelRatio = nextW / cssW;
        canvas!.width = nextW;
        canvas!.height = nextH;

        deleteFbo(sceneFbo);
        const sceneW = Math.max(1, Math.round(cssW * DEFAULTS.sceneScale));
        const sceneH = Math.max(1, Math.round(cssH * DEFAULTS.sceneScale));
        sceneFbo = createFbo(sceneW, sceneH, rgba8Fmt, gl!.LINEAR);
        pxPerTexel = cssW / sceneW;

        destroyFluid();
        initFluid(cssW, cssH);
        return true;
      }

      function render(dt: number): void {
        if (contextLost || destroyed || !canvasW || !canvasH || !programs || !sceneFbo) return;
        gl!.bindVertexArray(vao);
        if (!reducedMq.matches) {
          simTime += Math.min(dt, 0.1);
        }

        if (splatQueue.length > 0) {
          fluidActive = true;
          fluidIdleAge = 0;
        }
        if (fluid && fluidActive) {
          stepFluid(dt);
        }

        // 1. Perlin cnoise tone pass
        const toneProg = programs.tone;
        gl!.useProgram(toneProg.program);
        gl!.uniform1f(toneProg.loc('uTime'), simTime);
        gl!.uniform1f(toneProg.loc('uPxPerTexel'), pxPerTexel);
        drawPass(sceneFbo);

        // 2. Bayer4 dithered dot-matrix screen pass
        const screenProg = programs.screen;
        const cssW = canvas!.clientWidth || canvasW;
        const cssH = canvas!.clientHeight || canvasH;
        gl!.useProgram(screenProg.program);
        gl!.uniform1i(screenProg.loc('uScene'), bindTex(0, sceneFbo.tex));
        gl!.uniform1i(screenProg.loc('uDye'), bindTex(1, fluid ? fluid.dye.read.tex : fallbackTex));
        gl!.uniform2f(screenProg.loc('uResolution'), canvasW, canvasH);
        gl!.uniform1f(screenProg.loc('uPixelRatio'), pixelRatio);
        gl!.uniform1f(screenProg.loc('uTrail'), fluid ? 1 : 0);
        gl!.uniform3f(
          screenProg.loc('uView'),
          view.scale,
          view.originX * (canvasW / cssW),
          canvasH - view.originY * (canvasH / cssH),
        );
        gl!.uniform1f(screenProg.loc('uPitch'), view.pitch);
        gl!.uniform3fv(screenProg.loc('uGround'), groundRgb);
        gl!.uniform3fv(screenProg.loc('uGlyph'), glyphRgb);
        gl!.uniform3fv(screenProg.loc('uAccent'), accentRgb);
        drawPass(null);
      }

      function frame(now: number): void {
        rafId = window.requestAnimationFrame(frame);
        if (maxFps > 0 && lastFrameMs && now - lastFrameMs < 1000 / maxFps - 1) return;
        const dt = lastFrameMs ? (now - lastFrameMs) / 1000 : 0;
        lastFrameMs = now;
        render(dt);
      }

      function syncLoop(): void {
        const shouldRun =
          inView &&
          document.visibilityState === 'visible' &&
          !reducedMq.matches &&
          !contextLost &&
          !destroyed;
        if (shouldRun && !rafId) {
          lastFrameMs = 0;
          rafId = window.requestAnimationFrame(frame);
        } else if (!shouldRun && rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
          splatQueue.length = 0;
          pointer.hasLast = false;
        }
      }

      const onPointerMove = (e: PointerEvent) => {
        if (!fluid || !rafId) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const ox = view.originX / rect.width;
        const oy = 1 - view.originY / rect.height;
        const u = ox + ((e.clientX - rect.left) / rect.width - ox) / view.scale;
        const v = oy + (1 - (e.clientY - rect.top) / rect.height - oy) / view.scale;
        if (u < -0.05 || u > 1.05 || v < -0.05 || v > 1.05) {
          pointer.hasLast = false;
          return;
        }
        if (pointer.hasLast) {
          splatQueue.push(u, v, u - pointer.x, v - pointer.y);
        }
        pointer.x = u;
        pointer.y = v;
        pointer.hasLast = true;
      };

      const onPointerLeave = () => {
        pointer.hasLast = false;
      };

      const onResize = () => {
        if (!contextLost && !destroyed && resize()) {
          render(0);
        }
      };

      const onMotionChange = () => {
        destroyFluid();
        if (!reducedMq.matches && canvasW && canvasH) {
          initFluid(canvas.clientWidth, canvas.clientHeight);
        }
        syncLoop();
        render(0);
      };

      const onContextLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
        syncLoop();
      };

      const onContextRestored = () => {
        contextLost = false;
        sceneFbo = null;
        fluid = null;
        canvasW = 0;
        canvasH = 0;
        if (initGL()) {
          resize();
          render(0);
          syncLoop();
        }
      };

      if (!initGL()) {
        return mountCanvas2DFallback(
          canvas,
          baseColor,
          markColor,
          trailColor,
          pitch,
          apiRef,
        );
      }

      apiRef.current = {
        setView(next) {
          const nextScale = next.scale > 0 ? next.scale : 1;
          const nextOx = Number.isFinite(next.originX) ? next.originX : 0;
          const nextOy = Number.isFinite(next.originY) ? next.originY : 0;
          const nextPitch = next.pitch && next.pitch > 0 ? next.pitch : pitch;
          if (
            nextScale === view.scale &&
            nextOx === view.originX &&
            nextOy === view.originY &&
            nextPitch === view.pitch
          ) {
            return;
          }
          view.scale = nextScale;
          view.originX = nextOx;
          view.originY = nextOy;
          view.pitch = nextPitch;
          if (!rafId) render(0);
        },
        splat(u, v, dx, dy) {
          if (!fluid) return;
          splatQueue.push(u, v, dx, dy);
          fluidActive = true;
          fluidIdleAge = 0;
        },
      };

      const ro = new ResizeObserver(onResize);
      const io = new IntersectionObserver(
        (entries) => {
          inView = entries[entries.length - 1]?.isIntersecting ?? false;
          syncLoop();
        },
        { threshold: 0 },
      );

      resize();
      render(0);
      ro.observe(canvas);
      io.observe(canvas);
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerleave', onPointerLeave);
      document.addEventListener('mouseleave', onPointerLeave);
      document.addEventListener('visibilitychange', syncLoop);
      reducedMq.addEventListener('change', onMotionChange);
      canvas.addEventListener('webglcontextlost', onContextLost);
      canvas.addEventListener('webglcontextrestored', onContextRestored);
      syncLoop();

      return () => {
        destroyed = true;
        if (rafId) window.cancelAnimationFrame(rafId);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener('resize', onResize);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerleave', onPointerLeave);
        document.removeEventListener('mouseleave', onPointerLeave);
        document.removeEventListener('visibilitychange', syncLoop);
        reducedMq.removeEventListener('change', onMotionChange);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);
        if (!contextLost) {
          destroyFluid();
          deleteFbo(sceneFbo);
          if (fallbackTex) gl.deleteTexture(fallbackTex);
          if (programs) {
            Object.values(programs).forEach((p) => gl.deleteProgram(p.program));
          }
          if (quadBuf) gl.deleteBuffer(quadBuf);
          if (vao) gl.deleteVertexArray(vao);
        }
      };
    }, [baseColor, markColor, trailColor, pitch]);

    return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
  },
);
