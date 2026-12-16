import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  CARD_COUNT,
  CARD_META,
  createCardTextures,
  type CardTextureSet,
} from './cardTextures';

export interface PanoramaInputState {
  ring: number;
  tiltX: number;
  tiltY: number;
  motion: boolean;
}

export interface HeroPanoramaHandle {
  setState: (state: PanoramaInputState) => void;
}

export interface HeroPanoramaProps {
  className?: string;
  portraitUrl: string;
  onActiveCardChange?: (index: number) => void;
}

const DEG2RAD = Math.PI / 180;
const CARD_ASPECT = 1.431;
const SEGMENTS_X = 28;
const MAX_DPR = 1.5;

// Exact monotone-cubic helical height spline ported from tovmach.com inline_12.js
const HELIX_PATH: readonly [number, number][] = [
  [-330, 0.8],
  [-285, 0.8],
  [-240, 0.805],
  [-195, 0.735],
  [-150, 0.6],
  [-105, 0.43],
  [-60, 0.26],
  [-15, 0.07],
  [30, -0.14],
  [75, -0.31],
  [120, -0.47],
  [165, -0.56],
  [210, -0.665],
  [255, -0.735],
  [300, -0.74],
];

const DESKTOP_CFG = {
  stepDeg: 29.4,
  arcDeg: 28.2,
  camDist: 1.745,
  tanHalfH: 0.8407,
  minRadius: 0.45,
  cutDeg: 345,
  margin: 3,
  smooth: 0.11,
  corner: 0.017,
  parallax: 0.1,
} as const;

const COMPACT_CFG = {
  arcDeg: 41.6,
  stepDeg: 43,
  radius: 0.51,
  maxScale: 0.82,
  depth: 0.94,
  parallax: 0.025,
  shortRadius: 0.58,
  zoom: 1.8,
  maxFront: 1,
  cutDeg: 285,
} as const;

interface ManifestoRowSpec {
  text: string;
  width: number;
  serif?: boolean;
  gold?: boolean;
}

const MANIFESTO_ROWS: readonly ManifestoRowSpec[] = [
  { text: 'SKIKRI', width: 178 },
  { text: 'HASSANE', width: 222 },
  { text: 'AI & ML', width: 184, gold: true },
  { text: 'ENGINEER', width: 236 },
  { text: 'FROM', width: 124 },
  { text: '20', width: 46, serif: true },
  { text: '21', width: 42, serif: true },
  { text: 'DESIGNING', width: 244 },
  { text: 'A', width: 32 },
  { text: 'N', width: 26 },
  { text: 'D', width: 28 },
  { text: 'BUILDING', width: 210 },
  { text: 'AI SYSTEMS', width: 286 },
  { text: 'THAT', width: 116 },
  { text: 'SHIP', width: 122, gold: true },
];

const MANIFESTO_BOX = 720;
const MANIFESTO_ROW_H = 34;
const MANIFESTO_ROW_STEP = 38.8;
const MANIFESTO_TOP_PAD = 66;
const MANIFESTO_MARGIN = 4;
const ATLAS_W = 768;
const ATLAS_SLOT_H = 128;
const ATLAS_H = ATLAS_SLOT_H * MANIFESTO_ROWS.length;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

// Fritsch-Carlson monotone cubic Hermite spline (exact port of Pt in inline_12.js)
function createMonotoneSpline(pts: readonly [number, number][]): (deg: number) => number {
  const n = pts.length;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const secants: number[] = [];
  const tangents = new Array<number>(n).fill(0);

  for (let i = 0; i < n - 1; i++) {
    secants.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  }
  for (let i = 1; i < n - 1; i++) {
    tangents[i] = secants[i - 1] * secants[i] <= 0 ? 0 : (secants[i - 1] + secants[i]) / 2;
  }
  tangents[0] = secants[0];
  tangents[n - 1] = secants[n - 2];

  for (let i = 0; i < n - 1; i++) {
    if (secants[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      continue;
    }
    const alpha = tangents[i] / secants[i];
    const beta = tangents[i + 1] / secants[i];
    const mag = Math.hypot(alpha, beta);
    if (mag > 3) {
      tangents[i] = (3 * alpha * secants[i]) / mag;
      tangents[i + 1] = (3 * beta * secants[i]) / mag;
    }
  }

  return (deg: number) => {
    if (deg <= xs[0]) return ys[0];
    if (deg >= xs[n - 1]) return ys[n - 1];
    let p = 0;
    while (deg > xs[p + 1]) p++;
    const h = xs[p + 1] - xs[p];
    const u = (deg - xs[p]) / h;
    const u2 = u * u;
    const u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * ys[p] +
      (u3 - 2 * u2 + u) * h * tangents[p] +
      (-2 * u3 + 3 * u2) * ys[p + 1] +
      (u3 - u2) * h * tangents[p + 1]
    );
  };
}

const evalHelixY = createMonotoneSpline(HELIX_PATH);

interface CardFrame {
  angle: number;
  y: number;
  cs: number;
  sn: number;
  width: number;
  height: number;
}

function evalCardFrame(deg: number, arcDeg: number, out: CardFrame): void {
  const slope = Math.atan((evalHelixY(deg + 0.5) - evalHelixY(deg - 0.5)) / DEG2RAD);
  out.angle = deg * DEG2RAD;
  out.y = evalHelixY(deg);
  out.cs = Math.cos(slope);
  out.sn = Math.sin(slope);
  out.width = arcDeg * DEG2RAD;
  out.height = out.width / CARD_ASPECT;
}

function evalCardPoint(
  u: number,
  v: number,
  frame: CardFrame,
  out: [number, number, number],
): void {
  const F = (u - 0.5) * frame.width;
  const tt = (v - 0.5) * frame.height;
  const S = frame.angle + F * frame.cs - tt * frame.sn;
  out[0] = Math.sin(S);
  out[1] = frame.y + F * frame.sn + tt * frame.cs;
  out[2] = Math.cos(S);
}

// ── Shaders ──────────────────────────────────────────────────────────────
const CARD_VERT_SRC = `#version 300 es
in vec3 aPos;
in vec2 aUv;
uniform vec3 uScale;
uniform vec2 uOffset;
uniform vec3 uCamPos;
uniform mat4 uProj;
out vec2 vUv;
out float vDepth;
void main() {
  vUv = aUv;
  vec3 world = vec3(aPos.x * uScale.x + uOffset.x, aPos.y * uScale.y + uOffset.y, aPos.z * uScale.z);
  vDepth = world.z;
  vec3 view = world - uCamPos;
  gl_Position = uProj * vec4(view, 1.0);
}`;

const CARD_FRAG_SRC = `#version 300 es
precision highp float;
uniform sampler2D uMap;
uniform float uAspect;
uniform float uCorner;
uniform float uSide;
in vec2 vUv;
in float vDepth;
out vec4 outColor;
void main() {
  if (vDepth * uSide < 0.0) discard;
  vec2 uv = vUv;
  if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  vec2 q = abs(p) - (vec2(uAspect, 1.0) * 0.5 - uCorner);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uCorner;
  float alpha = clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0);
  if (alpha < 0.01) discard;
  vec3 rgb = texture(uMap, uv).rgb;
  outColor = vec4(rgb * alpha, alpha);
}`;

const MANIFESTO_VERT_SRC = `#version 300 es
in vec3 aPos;
in vec2 aUv;
uniform float uHalfOrthoW;
out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = vec4(aPos.x / uHalfOrthoW, aPos.y / 360.0, -aPos.z / 1000.0, 1.0);
}`;

const MANIFESTO_FRAG_SRC = `#version 300 es
precision highp float;
uniform sampler2D uAtlas;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec4 tex = texture(uAtlas, vUv);
  if (tex.a < 0.01) discard;
  outColor = vec4(tex.rgb * tex.a, tex.a);
}`;

function buildManifestoAtlas(): {
  canvas: HTMLCanvasElement;
  uvs: { u0: number; u1: number; v0: number; v1: number; planeW: number; planeH: number }[];
} {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W;
  canvas.height = ATLAS_H;
  const ctx = canvas.getContext('2d');
  const uvs: { u0: number; u1: number; v0: number; v1: number; planeW: number; planeH: number }[] =
    [];

  if (!ctx) return { canvas, uvs };
  ctx.clearRect(0, 0, ATLAS_W, ATLAS_H);

  const sansFont = '700 46px "Hanken Grotesk", "Arial", "Helvetica Neue", sans-serif';
  const serifFont = '400 48px "Instrument Serif", "Times New Roman", Georgia, serif';

  MANIFESTO_ROWS.forEach((row, idx) => {
    const planeW = row.width + MANIFESTO_MARGIN * 2;
    const planeH = MANIFESTO_ROW_H + MANIFESTO_MARGIN * 2;
    const slotY = idx * ATLAS_SLOT_H;
    const drawScale = 2; // 2x HiDPI crisp rasterization

    ctx.save();
    ctx.fillStyle = row.gold ? '#DFC49A' : '#F3F2ED';
    ctx.shadowColor = 'rgba(11, 11, 14, 0.82)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;
    ctx.font = row.serif ? serifFont : sansFont;
    ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText(row.text);
    const leftB = Number.isFinite(m.actualBoundingBoxLeft) ? m.actualBoundingBoxLeft : 0;
    const rightB = Number.isFinite(m.actualBoundingBoxRight) ? m.actualBoundingBoxRight : m.width;
    const ascent = Number.isFinite(m.actualBoundingBoxAscent) ? m.actualBoundingBoxAscent : 34;
    const descent = Number.isFinite(m.actualBoundingBoxDescent) ? m.actualBoundingBoxDescent : 4;
    const measuredW = Math.max(1, leftB + rightB);
    const measuredH = Math.max(1, ascent + descent);

    ctx.translate(MANIFESTO_MARGIN * drawScale, slotY + MANIFESTO_MARGIN * drawScale);
    ctx.scale((row.width * drawScale) / measuredW, (MANIFESTO_ROW_H * drawScale) / measuredH);
    ctx.fillText(row.text, leftB, ascent);
    ctx.restore();

    // UV coords for UNPACK_FLIP_Y_WEBGL = true (canvas y=0 -> v=1, canvas y=ATLAS_H -> v=0)
    const u0 = 0;
    const u1 = (planeW * drawScale) / ATLAS_W;
    const vTop = 1 - slotY / ATLAS_H;
    const vBot = 1 - (slotY + planeH * drawScale) / ATLAS_H;
    uvs.push({ u0, u1, v0: vBot, v1: vTop, planeW, planeH });
  });

  return { canvas, uvs };
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type);
  if (!s) throw new Error('HeroPanorama: createShader failed');
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    const info = gl.getShaderInfoLog(s) || 'shader error';
    gl.deleteShader(s);
    throw new Error(`HeroPanorama shader error: ${info}`);
  }
  return s;
}

function linkProgram(
  gl: WebGL2RenderingContext,
  vertSrc: string,
  fragSrc: string,
  attribs: [number, string][],
): WebGLProgram {
  const p = gl.createProgram();
  if (!p) throw new Error('HeroPanorama: createProgram failed');
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  for (const [loc, name] of attribs) {
    gl.bindAttribLocation(p, loc, name);
  }
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
    const info = gl.getProgramInfoLog(p) || 'link error';
    gl.deleteProgram(p);
    throw new Error(`HeroPanorama link error: ${info}`);
  }
  return p;
}

function setPerspectiveFrustum(
  out: Float32Array,
  left: number,
  right: number,
  bottom: number,
  top: number,
  near: number,
  far: number,
): void {
  const rl = right - left;
  const tb = top - bottom;
  const fn = far - near;
  out.fill(0);
  out[0] = (2 * near) / rl;
  out[5] = (2 * near) / tb;
  out[8] = (right + left) / rl;
  out[9] = (top + bottom) / tb;
  out[10] = -(far + near) / fn;
  out[11] = -1;
  out[14] = -(2 * far * near) / fn;
}

// ── Graceful CSS 3D Fallback when WebGL2 is unavailable ──────────────────
interface FallbackCardTransform {
  id: string;
  dataUrl: string;
  title: string;
  visible: boolean;
  isFront: boolean;
  style: React.CSSProperties;
}

export const HeroPanorama = forwardRef<HeroPanoramaHandle, HeroPanoramaProps>(
  function HeroPanorama({ className, portraitUrl, onActiveCardChange }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [fallbackMode, setFallbackMode] = useState(false);
    const [fallbackCards, setFallbackCards] = useState<FallbackCardTransform[]>([]);

    const inputRef = useRef<PanoramaInputState>({
      ring: 0,
      tiltX: 0,
      tiltY: 0,
      motion: true,
    });
    const notifyRef = useRef<(() => void) | null>(null);
    const activeCardCbRef = useRef(onActiveCardChange);
    activeCardCbRef.current = onActiveCardChange;

    useImperativeHandle(ref, () => ({
      setState(next: PanoramaInputState) {
        inputRef.current = next;
        notifyRef.current?.();
      },
    }));

    // Primary WebGL2 3-Pass Renderer (Back Cards -> Kinetic 3D Manifesto -> Front Cards)
    useEffect(() => {
      if (fallbackMode) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
        depth: true,
        premultipliedAlpha: true,
        powerPreference: 'high-performance',
      });

      if (!gl) {
        setFallbackMode(true);
        return;
      }

      let destroyed = false;
      let contextLost = false;
      let inView = true;
      let rafId = 0;
      let lastMs = 0;
      let manifestoTime = 0;
      let smoothedRing: number | null = null;
      let lastBuiltRingAngle = NaN;
      let lastReportedCard = -1;

      const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const coarseMq = window.matchMedia('(pointer: coarse)');
      const frameInterval = 1000 / (coarseMq.matches ? 30 : 60);

      // Anisotropy extension for ultra-crisp grazing-angle card text
      const anisoExt =
        gl.getExtension('EXT_texture_filter_anisotropic') ||
        gl.getExtension('WEBKIT_EXT_TEXTURE_FILTER_ANISOTROPIC');
      const maxAniso = anisoExt
        ? Math.min(8, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number)
        : 1;

      let cardProg: WebGLProgram;
      let manifestoProg: WebGLProgram;
      try {
        cardProg = linkProgram(gl, CARD_VERT_SRC, CARD_FRAG_SRC, [
          [0, 'aPos'],
          [1, 'aUv'],
        ]);
        manifestoProg = linkProgram(gl, MANIFESTO_VERT_SRC, MANIFESTO_FRAG_SRC, [
          [0, 'aPos'],
          [1, 'aUv'],
        ]);
      } catch {
        setFallbackMode(true);
        return;
      }

      const cardLoc = {
        uScale: gl.getUniformLocation(cardProg, 'uScale'),
        uOffset: gl.getUniformLocation(cardProg, 'uOffset'),
        uCamPos: gl.getUniformLocation(cardProg, 'uCamPos'),
        uProj: gl.getUniformLocation(cardProg, 'uProj'),
        uMap: gl.getUniformLocation(cardProg, 'uMap'),
        uAspect: gl.getUniformLocation(cardProg, 'uAspect'),
        uCorner: gl.getUniformLocation(cardProg, 'uCorner'),
        uSide: gl.getUniformLocation(cardProg, 'uSide'),
      };
      const manLoc = {
        uHalfOrthoW: gl.getUniformLocation(manifestoProg, 'uHalfOrthoW'),
        uAtlas: gl.getUniformLocation(manifestoProg, 'uAtlas'),
      };

      // Build shared index buffer for 28-segment curved card strip
      const vertsPerCard = (SEGMENTS_X + 1) * 2;
      const indexCount = SEGMENTS_X * 6;
      const indices = new Uint16Array(indexCount);
      for (let col = 0; col < SEGMENTS_X; col++) {
        const bl = col * 2;
        const tl = col * 2 + 1;
        const br = (col + 1) * 2;
        const tr = (col + 1) * 2 + 1;
        const off = col * 6;
        indices[off] = bl;
        indices[off + 1] = br;
        indices[off + 2] = tr;
        indices[off + 3] = bl;
        indices[off + 4] = tr;
        indices[off + 5] = tl;
      }

      const staticUvs = new Float32Array(vertsPerCard * 2);
      for (let col = 0; col <= SEGMENTS_X; col++) {
        const u = col / SEGMENTS_X;
        const base = col * 4;
        staticUvs[base] = u;
        staticUvs[base + 1] = 0; // bottom
        staticUvs[base + 2] = u;
        staticUvs[base + 3] = 1; // top
      }

      const cardEbo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cardEbo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

      const cardUvBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, cardUvBuf);
      gl.bufferData(gl.ARRAY_BUFFER, staticUvs, gl.STATIC_DRAW);

      interface CardMesh {
        vao: WebGLVertexArrayObject;
        posBuf: WebGLBuffer;
        posData: Float32Array;
        tex: WebGLTexture;
        visible: boolean;
        centerZ: number;
      }

      function uploadTexture(tex: WebGLTexture, source: HTMLCanvasElement): void {
        gl!.bindTexture(gl!.TEXTURE_2D, tex);
        gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, true);
        gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, source);
        gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, false);
        gl!.generateMipmap(gl!.TEXTURE_2D);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
        if (anisoExt && maxAniso > 1) {
          gl!.texParameterf(gl!.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
        }
      }

      const cards: CardMesh[] = [];
      for (let i = 0; i < CARD_COUNT; i++) {
        const vao = gl.createVertexArray();
        const posBuf = gl.createBuffer();
        const tex = gl.createTexture();
        if (!vao || !posBuf || !tex) {
          setFallbackMode(true);
          return;
        }
        const posData = new Float32Array(vertsPerCard * 3);
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, posData.byteLength, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, cardUvBuf);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cardEbo);

        cards.push({ vao, posBuf, posData, tex, visible: false, centerZ: 0 });
      }
      gl.bindVertexArray(null);

      // Generate all 8 bespoke Skikri Hassane editorial card textures
      let textureSet: CardTextureSet | null = null;
      try {
        textureSet = createCardTextures(portraitUrl, (idx, cardCanvas) => {
          if (destroyed || contextLost || !cards[idx]) return;
          uploadTexture(cards[idx].tex, cardCanvas);
          wakeLoop();
        });
        for (let i = 0; i < CARD_COUNT; i++) {
          uploadTexture(cards[i].tex, textureSet.canvases[i]);
        }
      } catch {
        setFallbackMode(true);
        return;
      }

      // Build Kinetic 3D Revolving Manifesto Atlas & Dynamic Geometry (Pass 2)
      let manifestoAtlas = buildManifestoAtlas();
      const manifestoTex = gl.createTexture();
      if (!manifestoTex) {
        setFallbackMode(true);
        return;
      }
      uploadTexture(manifestoTex, manifestoAtlas.canvas);

      // Max 15 rows * 2 faces * 6 vertices * 5 floats (x, y, z, u, v)
      const manVerts = new Float32Array(MANIFESTO_ROWS.length * 2 * 6 * 5);
      const manVao = gl.createVertexArray();
      const manBuf = gl.createBuffer();
      if (!manVao || !manBuf) {
        setFallbackMode(true);
        return;
      }
      gl.bindVertexArray(manVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, manBuf);
      gl.bufferData(gl.ARRAY_BUFFER, manVerts.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
      gl.bindVertexArray(null);

      // Re-rasterize manifesto atlas once webfonts finish loading
      if (document.fonts && document.fonts.ready) {
        void document.fonts.ready.then(() => {
          if (destroyed || contextLost) return;
          manifestoAtlas = buildManifestoAtlas();
          uploadTexture(manifestoTex, manifestoAtlas.canvas);
          wakeLoop();
        });
      }

      // Layout & Camera state (exact port of inline_12.js D(), h(), R())
      let cssW = 1;
      let cssH = 1;
      let dpr = 1;
      let isCompact = false;
      let cutDeg: number = DESKTOP_CFG.cutDeg;
      let stepDeg: number = DESKTOP_CFG.stepDeg;
      let arcDeg: number = DESKTOP_CFG.arcDeg;
      let parallaxAmt: number = DESKTOP_CFG.parallax;
      let groupScaleX = 1;
      let groupScaleY = 1;
      let groupScaleZ = 1;
      let groupPosX = 0;
      let groupPosY = 0;
      let tanHalfFov = DESKTOP_CFG.tanHalfH;
      let pxToWorld = 1;
      let startAngle = 300;
      let endAngle = -520;
      let camX = 0;
      let camY = 0;
      const projMat = new Float32Array(16);

      // Art box (viewport for the centered manifesto)
      let artX = 0;
      let artY = 0;
      let artW = 1;
      let artH = 1;

      const tmpFrame: CardFrame = { angle: 0, y: 0, cs: 1, sn: 0, width: 0, height: 0 };
      const tmpPt: [number, number, number] = [0, 0, 0];
      const samplePts: [number, number][] = [];
      for (let t = 0; t <= 4; t++) {
        for (let n = 0; n <= 2; n++) {
          samplePts.push([t / 4, n / 2]);
        }
      }

      function updateCamera(tiltX: number, tiltY: number): void {
        camX = tiltX * parallaxAmt;
        camY = -tiltY * parallaxAmt;
        const near = 0.05;
        const far = 20;
        const aspect = cssW / Math.max(1, cssH);
        const top0 = near * tanHalfFov;
        const frustumH = 2 * top0;
        const frustumW = aspect * frustumH;
        const left0 = -0.5 * frustumW;
        const offX = -camX / pxToWorld;
        const offY = camY / pxToWorld;
        const left = left0 + (offX * frustumW) / cssW;
        const top = top0 - (offY * frustumH) / cssH;
        setPerspectiveFrustum(projMat, left, left + frustumW, top - frustumH, top, near, far);
      }

      function isCardVisibleAt(deg: number): boolean {
        evalCardFrame(deg, arcDeg, tmpFrame);
        for (let i = 0; i < samplePts.length; i++) {
          evalCardPoint(samplePts[i][0], samplePts[i][1], tmpFrame, tmpPt);
          const wx = tmpPt[0] * groupScaleX + groupPosX;
          const wy = tmpPt[1] * groupScaleY + groupPosY;
          const wz = tmpPt[2] * groupScaleZ;
          const vx = wx - camX;
          const vy = wy - camY;
          const vz = wz - DESKTOP_CFG.camDist;
          const clipW = -vz;
          if (clipW <= 0.001) continue;
          const ndcX = (projMat[0] * vx + projMat[8] * vz) / clipW;
          const ndcY = (projMat[5] * vy + projMat[9] * vz) / clipW;
          const ndcZ = (projMat[10] * vz + projMat[14]) / clipW;
          if (Math.abs(ndcX) <= 1 && Math.abs(ndcY) <= 1 && ndcZ < 1) {
            return true;
          }
        }
        return false;
      }

      function computeAngleBounds(): void {
        let maxDeg: number | null = null;
        let minDeg: number | null = null;
        const corners: [number, number][] = [
          [0, 0],
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ];
        for (const [tx, ty] of corners) {
          updateCamera(tx, ty);
          for (let u = cutDeg - 1; u > -cutDeg; u--) {
            if (isCardVisibleAt(u)) {
              maxDeg = maxDeg === null ? u : Math.max(maxDeg, u);
              break;
            }
          }
          for (let u = -cutDeg + 1; u < cutDeg; u++) {
            if (isCardVisibleAt(u)) {
              minDeg = minDeg === null ? u : Math.min(minDeg, u);
              break;
            }
          }
        }
        updateCamera(inputRef.current.tiltX, inputRef.current.tiltY);
        if (maxDeg !== null && minDeg !== null) {
          startAngle = Math.min(cutDeg, maxDeg + DESKTOP_CFG.margin);
          endAngle = Math.max(-cutDeg, minDeg - DESKTOP_CFG.margin) - (CARD_COUNT - 1) * stepDeg;
        }
      }

      function layout(): void {
        cssW = Math.max(1, canvas!.clientWidth);
        cssH = Math.max(1, canvas!.clientHeight);
        dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
        const bw = Math.max(1, Math.floor(cssW * dpr));
        const bh = Math.max(1, Math.floor(cssH * dpr));
        if (canvas!.width !== bw || canvas!.height !== bh) {
          canvas!.width = bw;
          canvas!.height = bh;
        }

        const aspect = cssW / cssH;
        const isShort = cssW <= 1000 && cssH <= 480 && aspect >= 1;
        isCompact = (cssW <= 900 && aspect <= 0.84) || isShort;

        stepDeg = isCompact ? COMPACT_CFG.stepDeg : DESKTOP_CFG.stepDeg;
        arcDeg = isCompact ? COMPACT_CFG.arcDeg : DESKTOP_CFG.arcDeg;
        parallaxAmt = isCompact ? COMPACT_CFG.parallax : DESKTOP_CFG.parallax;
        cutDeg = isCompact && !isShort ? COMPACT_CFG.cutDeg : DESKTOP_CFG.cutDeg;

        // Centered square (or 2:3 mobile portrait) artwork box for the revolving manifesto
        const artAspect = cssW <= 900 && aspect <= 0.84 ? 2 / 3 : 1;
        artH = Math.min(cssH * 0.88, (cssW * 0.92) / artAspect);
        artW = artH * artAspect;
        artX = (cssW - artW) * 0.5;
        artY = (cssH - artH) * 0.5;

        let F = DESKTOP_CFG.tanHalfH / aspect;
        const maxTan = Math.tan(37.5 * DEG2RAD);
        let S = 1;
        if (F > maxTan) {
          S = (maxTan * aspect) / DESKTOP_CFG.tanHalfH;
          F = maxTan;
        }

        pxToWorld = (2 * DESKTOP_CFG.camDist * F) / cssH;
        let depthScale = 1;
        let zoom = 1;
        if (isCompact) {
          const radPx = isShort ? COMPACT_CFG.shortRadius * cssH : COMPACT_CFG.radius * cssW;
          S = Math.min(COMPACT_CFG.maxScale, radPx * pxToWorld);
          depthScale = COMPACT_CFG.depth;
          const halfArc = (COMPACT_CFG.arcDeg * DEG2RAD) / 2;
          const Ct =
            (S * Math.sin(halfArc)) /
            ((DESKTOP_CFG.camDist - S * depthScale * Math.cos(halfArc)) * F * aspect);
          const At = (S * halfArc) / CARD_ASPECT / ((DESKTOP_CFG.camDist - S * depthScale) * F);
          zoom = clamp(COMPACT_CFG.maxFront / Math.max(Ct, At), 1, COMPACT_CFG.zoom);
        } else if (S < 1) {
          S = Math.max(S, Math.min(1, DESKTOP_CFG.minRadius * cssW * pxToWorld));
        }

        groupScaleX = S;
        groupScaleY = S;
        groupScaleZ = S * depthScale;
        tanHalfFov = F / zoom;
        pxToWorld /= zoom;
        groupPosX = 0;
        groupPosY = 0;

        computeAngleBounds();
        lastBuiltRingAngle = NaN;
      }

      function rebuildCardMesh(mesh: CardMesh, deg: number): void {
        evalCardFrame(deg, arcDeg, tmpFrame);
        const pos = mesh.posData;
        for (let col = 0; col <= SEGMENTS_X; col++) {
          const u = col / SEGMENTS_X;
          evalCardPoint(u, 0, tmpFrame, tmpPt);
          const b0 = col * 6;
          pos[b0] = tmpPt[0];
          pos[b0 + 1] = tmpPt[1];
          pos[b0 + 2] = tmpPt[2];

          evalCardPoint(u, 1, tmpFrame, tmpPt);
          pos[b0 + 3] = tmpPt[0];
          pos[b0 + 4] = tmpPt[1];
          pos[b0 + 5] = tmpPt[2];
        }
        mesh.centerZ = Math.cos(tmpFrame.angle);
        gl!.bindBuffer(gl!.ARRAY_BUFFER, mesh.posBuf);
        gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, pos);
      }

      function updateCards(ringProgress: number): void {
        updateCamera(inputRef.current.tiltX, inputRef.current.tiltY);
        const leadDeg = startAngle + (endAngle - startAngle) * ringProgress;
        if (leadDeg === lastBuiltRingAngle) return;
        lastBuiltRingAngle = leadDeg;

        let closestIdx = 0;
        let closestDist = Infinity;
        for (let i = 0; i < CARD_COUNT; i++) {
          const deg = leadDeg + i * stepDeg;
          const visible = deg < cutDeg && deg > -cutDeg;
          cards[i].visible = visible;
          if (visible) {
            rebuildCardMesh(cards[i], deg);
            const dist = Math.abs(deg);
            if (dist < closestDist) {
              closestDist = dist;
              closestIdx = i;
            }
          }
        }
        if (closestIdx !== lastReportedCard && ringProgress > 0.01 && ringProgress < 0.99) {
          lastReportedCard = closestIdx;
          activeCardCbRef.current?.(closestIdx);
        }
      }

      const drawOrder = Array.from({ length: CARD_COUNT }, (_, i) => i);

      function renderCardsPass(side: -1 | 1): void {
        gl!.viewport(0, 0, canvas!.width, canvas!.height);
        gl!.enable(gl!.DEPTH_TEST);
        gl!.depthMask(true);
        gl!.depthFunc(gl!.LEQUAL);
        gl!.enable(gl!.BLEND);
        gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);

        gl!.useProgram(cardProg);
        gl!.uniform3f(cardLoc.uScale, groupScaleX, groupScaleY, groupScaleZ);
        gl!.uniform2f(cardLoc.uOffset, groupPosX, groupPosY);
        gl!.uniform3f(cardLoc.uCamPos, camX, camY, DESKTOP_CFG.camDist);
        gl!.uniformMatrix4fv(cardLoc.uProj, false, projMat);
        gl!.uniform1f(cardLoc.uAspect, CARD_ASPECT);
        gl!.uniform1f(cardLoc.uCorner, DESKTOP_CFG.corner);
        gl!.uniform1f(cardLoc.uSide, side);
        gl!.uniform1i(cardLoc.uMap, 0);

        // Sort back-to-front so rounded anti-aliased SDF edges composite cleanly
        drawOrder.sort((a, b) => cards[a].centerZ - cards[b].centerZ);

        gl!.activeTexture(gl!.TEXTURE0);
        for (let i = 0; i < CARD_COUNT; i++) {
          const mesh = cards[drawOrder[i]];
          if (!mesh.visible) continue;
          gl!.bindTexture(gl!.TEXTURE_2D, mesh.tex);
          gl!.bindVertexArray(mesh.vao);
          gl!.drawElements(gl!.TRIANGLES, indexCount, gl!.UNSIGNED_SHORT, 0);
        }
        gl!.bindVertexArray(null);
      }

      function renderManifestoPass(timeSec: number): void {
        const vx = Math.round(artX * dpr);
        const vy = Math.round((cssH - artY - artH) * dpr);
        const vw = Math.max(1, Math.round(artW * dpr));
        const vh = Math.max(1, Math.round(artH * dpr));
        gl!.viewport(vx, vy, vw, vh);

        const halfOrthoW = (MANIFESTO_BOX / 2) * (artW / Math.max(1, artH));
        const phase = (timeSec * 30) % 60;
        let ptr = 0;

        for (let row = 0; row < MANIFESTO_ROWS.length; row++) {
          const uv = manifestoAtlas.uvs[row];
          if (!uv) continue;
          const D = 24 + row * 0.73;
          const N = phase / D;
          const raw =
            phase < D
              ? 0.3 * N + 0.7 * Math.pow(N, 3.5)
              : 2 - Math.pow((60 - phase) / (60 - D), 3);
          const theta = (raw % 1) * (Math.PI / 2);

          const halfW = uv.planeW * 0.5;
          const halfH = uv.planeH * 0.5;
          const radius = Math.max(21, halfW);
          const yCenter =
            MANIFESTO_BOX * 0.5 - MANIFESTO_TOP_PAD - row * MANIFESTO_ROW_STEP - MANIFESTO_ROW_H * 0.5;

          const angles = [-theta, Math.PI / 2 - theta];
          for (let f = 0; f < 2; f++) {
            const angle = angles[f];
            const cosA = Math.cos(angle);
            if (cosA <= 0.015) continue;
            const sinA = Math.sin(angle);

            const cx = radius * sinA;
            const cz = radius * (cosA - 1);
            const dx = halfW * cosA;
            const dz = -halfW * sinA;

            const x0 = cx - dx;
            const z0 = cz - dz;
            const x1 = cx + dx;
            const z1 = cz + dz;
            const y0 = yCenter - halfH;
            const y1 = yCenter + halfH;

            // Triangle 1: (x0,y0) -> (x1,y0) -> (x1,y1)
            manVerts[ptr++] = x0;
            manVerts[ptr++] = y0;
            manVerts[ptr++] = z0;
            manVerts[ptr++] = uv.u0;
            manVerts[ptr++] = uv.v0;

            manVerts[ptr++] = x1;
            manVerts[ptr++] = y0;
            manVerts[ptr++] = z1;
            manVerts[ptr++] = uv.u1;
            manVerts[ptr++] = uv.v0;

            manVerts[ptr++] = x1;
            manVerts[ptr++] = y1;
            manVerts[ptr++] = z1;
            manVerts[ptr++] = uv.u1;
            manVerts[ptr++] = uv.v1;

            // Triangle 2: (x0,y0) -> (x1,y1) -> (x0,y1)
            manVerts[ptr++] = x0;
            manVerts[ptr++] = y0;
            manVerts[ptr++] = z0;
            manVerts[ptr++] = uv.u0;
            manVerts[ptr++] = uv.v0;

            manVerts[ptr++] = x1;
            manVerts[ptr++] = y1;
            manVerts[ptr++] = z1;
            manVerts[ptr++] = uv.u1;
            manVerts[ptr++] = uv.v1;

            manVerts[ptr++] = x0;
            manVerts[ptr++] = y1;
            manVerts[ptr++] = z0;
            manVerts[ptr++] = uv.u0;
            manVerts[ptr++] = uv.v1;
          }
        }

        const vertCount = ptr / 5;
        if (vertCount === 0) return;

        gl!.disable(gl!.DEPTH_TEST);
        gl!.depthMask(false);
        gl!.enable(gl!.BLEND);
        gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);

        gl!.useProgram(manifestoProg);
        gl!.uniform1f(manLoc.uHalfOrthoW, halfOrthoW);
        gl!.uniform1i(manLoc.uAtlas, 0);
        gl!.activeTexture(gl!.TEXTURE0);
        gl!.bindTexture(gl!.TEXTURE_2D, manifestoTex);

        gl!.bindVertexArray(manVao);
        gl!.bindBuffer(gl!.ARRAY_BUFFER, manBuf);
        gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, manVerts.subarray(0, ptr));
        gl!.drawArrays(gl!.TRIANGLES, 0, vertCount);
        gl!.bindVertexArray(null);
        gl!.depthMask(true);
      }

      function drawFrame(dt: number): boolean {
        if (contextLost || destroyed) return false;
        const targetRing =
          inputRef.current.motion && !reducedMq.matches
            ? clamp(inputRef.current.ring, 0, 1)
            : 0;

        if (smoothedRing === null) {
          smoothedRing = targetRing;
        } else {
          const next =
            smoothedRing + (targetRing - smoothedRing) * (1 - Math.exp(-Math.max(0, dt) / DESKTOP_CFG.smooth));
          smoothedRing = Math.abs(targetRing - next) < 1e-4 ? targetRing : next;
        }
        const ringSettling = smoothedRing !== targetRing;
        const ringVisible = smoothedRing > 0 && smoothedRing < 1;

        const animateManifesto = inView && !reducedMq.matches && !document.hidden;
        if (animateManifesto) {
          manifestoTime += dt;
        }

        gl!.viewport(0, 0, canvas!.width, canvas!.height);
        gl!.depthMask(true);
        gl!.clearColor(0, 0, 0, 0);
        gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);

        if (ringVisible) {
          updateCards(smoothedRing);
          // PASS 1: Back half of helical cylinder (vDepth < 0 -> BEHIND manifesto)
          renderCardsPass(-1);
        }

        // PASS 2: Kinetic 3D Revolving Manifesto sandwiched between back & front cards
        gl!.clear(gl!.DEPTH_BUFFER_BIT);
        renderManifestoPass(reducedMq.matches ? 0 : manifestoTime);

        if (ringVisible) {
          // PASS 3: Front half of helical cylinder (vDepth > 0 -> IN FRONT OF manifesto)
          gl!.clear(gl!.DEPTH_BUFFER_BIT);
          renderCardsPass(1);
        }

        return animateManifesto || ringSettling;
      }

      function tick(now: number): void {
        rafId = 0;
        if (lastMs && now - lastMs < frameInterval - 1) {
          rafId = window.requestAnimationFrame(tick);
          return;
        }
        const dt = lastMs ? Math.min(0.1, (now - lastMs) / 1000) : 0;
        lastMs = now;
        const keepRunning = drawFrame(dt);
        if (inView && !document.hidden && !contextLost && !destroyed && keepRunning) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          lastMs = 0;
        }
      }

      function wakeLoop(): void {
        if (!rafId && inView && !document.hidden && !contextLost && !destroyed) {
          rafId = window.requestAnimationFrame(tick);
        }
      }

      notifyRef.current = wakeLoop;

      const onVisibility = () => {
        if (document.hidden) {
          lastMs = 0;
        }
        wakeLoop();
      };

      const onContextLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      };

      const onContextRestored = () => {
        setFallbackMode(true);
      };

      const ro = new ResizeObserver(() => {
        layout();
        drawFrame(0);
        wakeLoop();
      });
      const io = new IntersectionObserver(
        (entries) => {
          inView = entries[entries.length - 1]?.isIntersecting ?? false;
          if (!inView) lastMs = 0;
          wakeLoop();
        },
        { threshold: 0 },
      );

      layout();
      drawFrame(0);
      ro.observe(canvas);
      io.observe(canvas);
      document.addEventListener('visibilitychange', onVisibility);
      reducedMq.addEventListener('change', wakeLoop);
      canvas.addEventListener('webglcontextlost', onContextLost);
      canvas.addEventListener('webglcontextrestored', onContextRestored);
      wakeLoop();

      return () => {
        destroyed = true;
        notifyRef.current = null;
        if (rafId) window.cancelAnimationFrame(rafId);
        ro.disconnect();
        io.disconnect();
        document.removeEventListener('visibilitychange', onVisibility);
        reducedMq.removeEventListener('change', wakeLoop);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);
        textureSet?.destroy();
        if (!contextLost) {
          cards.forEach((c) => {
            gl.deleteVertexArray(c.vao);
            gl.deleteBuffer(c.posBuf);
            gl.deleteTexture(c.tex);
          });
          gl.deleteBuffer(cardEbo);
          gl.deleteBuffer(cardUvBuf);
          gl.deleteTexture(manifestoTex);
          gl.deleteVertexArray(manVao);
          gl.deleteBuffer(manBuf);
          gl.deleteProgram(cardProg);
          gl.deleteProgram(manifestoProg);
        }
      };
    }, [fallbackMode, portraitUrl]);

    // Graceful CSS 3D fallback loop when WebGL2 is unavailable
    useEffect(() => {
      if (!fallbackMode) return;
      let destroyed = false;
      const urls = new Array<string>(CARD_COUNT).fill('');

      const computeFallback = () => {
        if (destroyed) return;
        const ring = clamp(inputRef.current.ring, 0, 1);
        const start = 240;
        const end = -240 - (CARD_COUNT - 1) * DESKTOP_CFG.stepDeg;
        const lead = start + (end - start) * ring;

        const next: FallbackCardTransform[] = CARD_META.map((meta, idx) => {
          const deg = lead + idx * DESKTOP_CFG.stepDeg;
          const visible = ring > 0.005 && ring < 0.995 && deg > -260 && deg < 260;
          const rad = deg * DEG2RAD;
          const xPct = Math.sin(rad) * 44;
          const yPct = -evalHelixY(deg) * 38;
          const z = Math.cos(rad);
          const scale = 0.62 + (z + 1) * 0.24;
          const rotY = -deg * 0.42;
          return {
            id: meta.id,
            dataUrl: urls[idx],
            title: `${meta.index} ${meta.title}`,
            visible,
            isFront: z >= 0,
            style: {
              transform: `translate3d(${xPct.toFixed(1)}vw, ${yPct.toFixed(1)}vh, 0) scale(${scale.toFixed(3)}) perspective(900px) rotateY(${rotY.toFixed(1)}deg)`,
              opacity: visible ? clamp(0.45 + (z + 1) * 0.35, 0.2, 1) : 0,
            },
          };
        });
        setFallbackCards(next);
      };

      const texSet = createCardTextures(portraitUrl, (idx, c) => {
        if (destroyed) return;
        urls[idx] = c.toDataURL('image/png');
        computeFallback();
      });
      texSet.canvases.forEach((c, idx) => {
        urls[idx] = c.toDataURL('image/png');
      });
      computeFallback();

      notifyRef.current = computeFallback;
      return () => {
        destroyed = true;
        notifyRef.current = null;
        texSet.destroy();
      };
    }, [fallbackMode, portraitUrl]);

    if (fallbackMode) {
      return (
        <div className={`hero-panorama-fallback ${className ?? ''}`} aria-hidden="true">
          <div className="hero-panorama-fallback__layer is-back">
            {fallbackCards
              .filter((c) => c.visible && !c.isFront)
              .map((card) => (
                <div key={card.id} className="hero-panorama-fallback__card" style={card.style}>
                  {card.dataUrl && <img src={card.dataUrl} alt="" />}
                </div>
              ))}
          </div>

          <div className="hero-panorama-fallback__manifesto">
            {MANIFESTO_ROWS.map((row, idx) => (
              <span
                key={`${row.text}-${idx}`}
                className={`hero-panorama-fallback__line${row.serif ? ' is-serif' : ''}${row.gold ? ' is-gold' : ''}`}
              >
                {row.text}
              </span>
            ))}
          </div>

          <div className="hero-panorama-fallback__layer is-front">
            {fallbackCards
              .filter((c) => c.visible && c.isFront)
              .map((card) => (
                <div key={card.id} className="hero-panorama-fallback__card" style={card.style}>
                  {card.dataUrl && <img src={card.dataUrl} alt="" />}
                </div>
              ))}
          </div>
        </div>
      );
    }

    return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
  },
);
