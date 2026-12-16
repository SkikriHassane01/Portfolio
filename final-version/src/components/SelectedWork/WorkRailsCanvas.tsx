import React, { useEffect, useRef } from 'react';

export interface RailItem {
  id: string;
  posterUrl: string;
  title: string;
}

interface WorkRailsCanvasProps {
  items: RailItem[];
  /** Continuous scroll index in [0, items.length - 1] */
  progressRef: React.RefObject<number>;
  activeIdx: number;
  onSelect: (index: number) => void;
}

const VERT_SRC = `#version 300 es
precision highp float;

in vec2 aPos; // [-0.5, 0.5] x [-0.5, 0.5]
in vec2 aUv;

uniform vec2 uViewport;  // (width, height) in CSS px
uniform vec2 uSize;      // card (width, height) in CSS px
uniform vec2 uCenter;    // flat card center (x, y) in CSS px (origin = canvas center, +y up)
uniform float uRadius;   // concave cylinder radius in CSS px
uniform float uDist;     // viewer distance in CSS px
uniform float uEdgeAngle;

out vec2 vUv;
out float vEdge;

void main() {
  vUv = aUv;

  // Flat card vertex position in centered CSS px
  vec2 p = aPos * uSize + uCenter;

  // Exact tovmach.com concave inner-cylinder bend (inline_17.js)
  float a = clamp(p.y / uRadius, -1.42, 1.42);
  float z = uRadius * (1.0 - cos(a));
  float f = uDist / max(20.0, uDist - z);

  // Perspective is taken from each card's own center line so it faces straight ahead
  float x = uCenter.x + (p.x - uCenter.x) * f;
  float y = uRadius * sin(a) * f;

  vEdge = a / uEdgeAngle;

  vec2 ndc = vec2(
    x / (uViewport.x * 0.5),
    y / (uViewport.y * 0.5)
  );
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

uniform sampler2D uMap;
uniform vec2 uSize;
uniform vec3 uAccent;
uniform vec3 uPaper;
uniform float uActive;
uniform float uHover;
uniform float uReady;
uniform float uBlurFrom;
uniform float uDim;

in vec2 vUv;
in float vEdge;
out vec4 outColor;

void main() {
  float e = abs(vEdge);
  if (e > 1.32) discard;

  // Progressive radial blur toward drum edges (exact inline_17.js 5-tap + mip bias)
  float b = smoothstep(uBlurFrom, 1.0, e);
  float bias = b * 2.8;
  vec3 c = texture(uMap, vUv, bias).rgb;
  if (b > 0.01) {
    vec2 r = vec2(0.006, 0.016) * b;
    c = (
      c * 2.0 +
      texture(uMap, vUv + vec2(0.0, r.y), bias).rgb +
      texture(uMap, vUv - vec2(0.0, r.y), bias).rgb +
      texture(uMap, vUv + vec2(r.x, 0.0), bias).rgb +
      texture(uMap, vUv - vec2(r.x, 0.0), bias).rgb
    ) / 6.0;
  }

  // Resting cards subtly muted; active or hovered card lifts to full vibrance
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  float lift = max(uActive, uHover);
  c = mix(mix(vec3(lum), c, 0.80) * 0.82, c, lift);

  // Crisp 1px hairline border resting -> 2.5px Burnished Gold border when active/hovered
  vec2 px = vUv * uSize;
  float d = min(min(px.x, uSize.x - px.x), min(px.y, uSize.y - px.y));
  float bw = mix(1.2, 2.6, lift);
  float edge = 1.0 - smoothstep(bw - 0.6, bw + 0.6, d);
  vec3 borderColor = mix(mix(c, uPaper, 0.24), uAccent, lift);
  c = mix(c, borderColor, edge);

  // Darken & fade out near top/bottom drum edges
  c *= 1.0 - uDim * smoothstep(0.28, 1.05, e);
  float alpha = uReady * (1.0 - smoothstep(1.06, 1.28, e));

  outColor = vec4(c * alpha, alpha);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function buildGridMesh(segX: number, segY: number): { verts: Float32Array; indices: Uint16Array } {
  const verts: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY;
    const y = 0.5 - v; // top = +0.5, bottom = -0.5
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const x = u - 0.5;
      verts.push(x, y, u, v);
    }
  }

  const stride = segX + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  return {
    verts: new Float32Array(verts),
    indices: new Uint16Array(indices),
  };
}

interface HitBox {
  idx: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export const WorkRailsCanvas: React.FC<WorkRailsCanvasProps> = ({
  items,
  progressRef,
  activeIdx,
  onSelect,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeIdxRef = useRef(activeIdx);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    activeIdxRef.current = activeIdx;
  }, [activeIdx]);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return;
    }

    // Subdivided 16×24 quad so the concave cylinder curves smoothly
    const mesh = buildGridMesh(16, 24);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.verts, gl.STATIC_DRAW);

    const ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, 'aPos');
    const aUv = gl.getAttribLocation(prog, 'aUv');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8);
    gl.bindVertexArray(null);

    const uViewport = gl.getUniformLocation(prog, 'uViewport');
    const uSize = gl.getUniformLocation(prog, 'uSize');
    const uCenter = gl.getUniformLocation(prog, 'uCenter');
    const uRadius = gl.getUniformLocation(prog, 'uRadius');
    const uDist = gl.getUniformLocation(prog, 'uDist');
    const uEdgeAngle = gl.getUniformLocation(prog, 'uEdgeAngle');
    const uMap = gl.getUniformLocation(prog, 'uMap');
    const uAccent = gl.getUniformLocation(prog, 'uAccent');
    const uPaper = gl.getUniformLocation(prog, 'uPaper');
    const uActive = gl.getUniformLocation(prog, 'uActive');
    const uHover = gl.getUniformLocation(prog, 'uHover');
    const uReady = gl.getUniformLocation(prog, 'uReady');
    const uBlurFrom = gl.getUniformLocation(prog, 'uBlurFrom');
    const uDim = gl.getUniformLocation(prog, 'uDim');

    const anisoExt = gl.getExtension('EXT_texture_filter_anisotropic');
    const maxAniso = anisoExt
      ? Math.min(8, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4)
      : 1;

    // Upload 1×1 dark placeholder first, then stream real WebP posters
    const textures: { tex: WebGLTexture; ready: number }[] = items.map((item) => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([18, 18, 22, 255])
      );
      const rec = { tex, ready: 0 };

      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (destroyed) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (anisoExt) {
          gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
        }
        rec.ready = 1;
      };
      img.src = item.posterUrl;
      return rec;
    });

    let destroyed = false;
    let visible = true;
    let width = 1;
    let height = 1;
    let smoothCursor = progressRef.current ?? 0;
    let hoveredIdx = -1;
    let hitBoxes: HitBox[] = [];
    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
      },
      { rootMargin: '120px 0px' }
    );
    io.observe(canvas);

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let hit = -1;
      for (let i = hitBoxes.length - 1; i >= 0; i--) {
        const b = hitBoxes[i];
        if (mx >= b.x0 && mx <= b.x1 && my >= b.y0 && my <= b.y1) {
          hit = b.idx;
          break;
        }
      }
      hoveredIdx = hit;
      canvas.style.cursor = hit >= 0 ? 'pointer' : 'default';
    };

    const onPointerLeave = () => {
      hoveredIdx = -1;
      canvas.style.cursor = 'default';
    };

    const onClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      for (let i = hitBoxes.length - 1; i >= 0; i--) {
        const b = hitBoxes[i];
        if (mx >= b.x0 && mx <= b.x1 && my >= b.y0 && my <= b.y1) {
          onSelectRef.current(b.idx);
          break;
        }
      }
    };

    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });
    canvas.addEventListener('click', onClick);

    const render = () => {
      if (destroyed) return;
      rafId = requestAnimationFrame(render);
      if (!visible || document.hidden || width < 1024) return;

      const target = progressRef.current ?? activeIdxRef.current;
      smoothCursor += (target - smoothCursor) * 0.14;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(prog);
      gl.bindVertexArray(vao);

      // Card sizing & concave drum geometry tuned to match tovmach.com 1:1
      const cardW = Math.min(268, Math.max(180, width * 0.172));
      const cardH = cardW * 0.625; // 16:10 matches our 960x600 WebP posters
      const stepY = cardH * 1.38;
      const radius = height * 0.56;
      const dist = radius * 1.24; // concave flare toward edges
      const edgeAngle = 0.88;

      const sideX = width * 0.5 - cardW * 0.5 - Math.max(18, width * 0.022);
      const railXs = [-sideX, sideX];

      gl.uniform2f(uViewport, width, height);
      gl.uniform2f(uSize, cardW, cardH);
      gl.uniform1f(uRadius, radius);
      gl.uniform1f(uDist, dist);
      gl.uniform1f(uEdgeAngle, edgeAngle);
      gl.uniform1i(uMap, 0);
      // Burnished Gold #C5A880 + Warm Paper #EEEDE8
      gl.uniform3f(uAccent, 197 / 255, 168 / 255, 128 / 255);
      gl.uniform3f(uPaper, 238 / 255, 237 / 255, 232 / 255);
      gl.uniform1f(uBlurFrom, 0.44);
      gl.uniform1f(uDim, 0.48);

      const nextHits: HitBox[] = [];
      const count = items.length;
      const curActive = activeIdxRef.current;

      for (let i = 0; i < count; i++) {
        // Compute shortest signed distance so carousel feels balanced
        const delta = i - smoothCursor;
        const flatY = -delta * stepY; // negative delta (previous items) sit ABOVE (+y)
        const angle = flatY / radius;
        if (Math.abs(angle) > 1.34) continue;

        const texRec = textures[i];
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texRec.tex);

        const activeAmt = Math.max(0, 1 - Math.abs(i - smoothCursor) * 1.45);
        const isAct = i === curActive ? Math.max(0.75, activeAmt) : activeAmt * 0.4;
        const isHov = i === hoveredIdx ? 1 : 0;

        gl.uniform1f(uActive, isAct);
        gl.uniform1f(uHover, isHov);
        gl.uniform1f(uReady, texRec.ready ? 1 : 0.35);

        // Compute screen-space bounding box for pointer hit-testing
        const clampedA = Math.max(-1.42, Math.min(1.42, angle));
        const z = radius * (1 - Math.cos(clampedA));
        const f = dist / Math.max(20, dist - z);
        const projY = radius * Math.sin(clampedA) * f;
        const projW = cardW * f;
        const projH = cardH * Math.cos(clampedA) * f;

        for (const cx of railXs) {
          gl.uniform2f(uCenter, cx, flatY);
          gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);

          const screenX = width * 0.5 + cx;
          const screenY = height * 0.5 - projY;
          nextHits.push({
            idx: i,
            x0: screenX - projW * 0.5,
            x1: screenX + projW * 0.5,
            y0: screenY - projH * 0.5,
            y1: screenY + projH * 0.5,
          });
        }
      }

      hitBoxes = nextHits;
      gl.bindVertexArray(null);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('click', onClick);
      textures.forEach((t) => gl.deleteTexture(t.tex));
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ebo);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    };
  }, [items, progressRef]);

  return (
    <canvas
      ref={canvasRef}
      className="sel-work__rails-canvas"
      aria-label="Interactive 3D project preview rails"
    />
  );
};
