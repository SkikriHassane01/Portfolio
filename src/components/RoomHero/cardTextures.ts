// 8 zero-external-request 1024x716 offscreen HTML5 Canvas editorial card textures
// tailored 100% to Skikri Hassane in Obsidian (#0B0B0E), Warm Paper (#EEEDE8),
// Burnished Gold (#C5A880), and Stellar Blue (#A8C0E8) — zero orange/amber.

export const CARD_WIDTH = 1024;
export const CARD_HEIGHT = 716; // Math.round(1024 / 1.431)
export const CARD_COUNT = 8;

const C = {
  obsidian: '#0B0B0E',
  obsidian2: '#131319',
  obsidian3: '#1B1B24',
  paper: '#EEEDE8',
  paper2: '#DFDDD4',
  gold: '#C5A880',
  goldBright: '#D8BE98',
  goldDeep: '#8E7048',
  blue: '#A8C0E8',
  ruleLight: 'rgba(238, 237, 232, 0.16)',
  ruleLightStrong: 'rgba(238, 237, 232, 0.34)',
  ruleDark: 'rgba(11, 11, 14, 0.16)',
  mutedLight: 'rgba(238, 237, 232, 0.62)',
  mutedDark: 'rgba(11, 11, 14, 0.62)',
} as const;

const F = {
  display: '"Antonio", "Arial Narrow", Impact, sans-serif',
  sans: '"Hanken Grotesk", system-ui, -apple-system, sans-serif',
  mono: '"Red Hat Mono", ui-monospace, Menlo, monospace',
  dot: '"Doto", "Red Hat Mono", monospace',
  serif: '"Instrument Serif", Georgia, serif',
} as const;

export interface CardMeta {
  id: string;
  index: string;
  title: string;
  subtitle: string;
}

export const CARD_META: readonly CardMeta[] = [
  { id: '01', index: '(01)', title: 'SKIKRI HASSANE', subtitle: 'AI & ML Engineer' },
  { id: '02', index: '(02)', title: '70+ SYSTEMS', subtitle: 'AI, GenAI, CV & ML' },
  { id: '03', index: '(03)', title: 'LEAR CORPORATION', subtitle: 'Mistral-7B RAG & ReAct' },
  { id: '04', index: '(04)', title: '3D SMART FACTORY', subtitle: 'Multi-Agent Course Pipeline' },
  { id: '05', index: '(05)', title: 'COMPUTER VISION', subtitle: 'Virtual Try-On & YOLOv8' },
  { id: '06', index: '(06)', title: '5 AI & ML ROLES', subtitle: '2024 — 2026 Experience' },
  { id: '07', index: '(07)', title: '09 CREDENTIALS', subtitle: 'IBM · Stanford · GitHub' },
  { id: '08', index: '(08)', title: 'OPEN FOR 2026', subtitle: 'ENSA Fez · Ready to Ship' },
];

function createCanvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('cardTextures: 2D context unavailable');
  }
  return [canvas, ctx];
}

function drawDotGrid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
  color: string,
  size = 1.6,
): void {
  ctx.save();
  ctx.fillStyle = color;
  for (let py = y + step * 0.5; py < y + h; py += step) {
    for (let px = x + step * 0.5; px < x + w; px += step) {
      ctx.fillRect(px, py, size, size);
    }
  }
  ctx.restore();
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  borderColor: string,
  textColor: string,
  bgColor?: string,
): number {
  ctx.save();
  ctx.font = `600 13px ${F.mono}`;
  const metrics = ctx.measureText(text);
  const padX = 14;
  const h = 28;
  const w = Math.ceil(metrics.width + padX * 2);
  drawRoundRect(ctx, x, y, w, h, 3);
  if (bgColor) {
    ctx.fillStyle = bgColor;
    ctx.fill();
  }
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.fillStyle = textColor;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padX, y + h * 0.52);
  ctx.restore();
  return w;
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

function drawFrameBorder(ctx: CanvasRenderingContext2D, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, CARD_WIDTH - 2, CARD_HEIGHT - 2);
  ctx.restore();
}

// Convert loaded portrait image into crisp high-contrast editorial B&W cutout
function buildGrayscalePortrait(img: HTMLImageElement): HTMLCanvasElement {
  const pw = Math.min(900, img.naturalWidth || 640);
  const ph = Math.round(pw * ((img.naturalHeight || 900) / (img.naturalWidth || 640)));
  const off = document.createElement('canvas');
  off.width = pw;
  off.height = ph;
  const octx = off.getContext('2d');
  if (!octx) return off;
  octx.drawImage(img, 0, 0, pw, ph);
  try {
    const data = octx.getImageData(0, 0, pw, ph);
    const buf = data.data;
    for (let i = 0; i < buf.length; i += 4) {
      if (buf[i + 3] < 10) continue;
      // Editorial high-contrast luminance curve with subtle warm paper tint
      const lum = 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2];
      const boosted = Math.max(0, Math.min(255, (lum - 118) * 1.32 + 128));
      buf[i] = Math.min(255, boosted * 1.01);
      buf[i + 1] = boosted;
      buf[i + 2] = Math.max(0, boosted * 0.96);
    }
    octx.putImageData(data, 0, 0);
  } catch {
    // Fallback if canvas tainted — keep original image
  }
  return off;
}

// ── CARD 01: (01) SKIKRI HASSANE — Portrait Editorial Card ──────────────
function drawCard01(
  ctx: CanvasRenderingContext2D,
  portrait: HTMLCanvasElement | null,
): void {
  const splitX = 376;

  // Left Obsidian panel
  ctx.fillStyle = C.obsidian;
  ctx.fillRect(0, 0, splitX, CARD_HEIGHT);
  drawDotGrid(ctx, 0, 0, splitX, CARD_HEIGHT, 18, 'rgba(238,237,232,0.06)', 1.4);

  // Kicker
  ctx.fillStyle = C.gold;
  ctx.font = `600 13px ${F.mono}`;
  ctx.textBaseline = 'top';
  ctx.fillText('(01) SKIKRI HASSANE · AI & ML', 34, 34);

  // Intro copy
  ctx.fillStyle = C.paper;
  ctx.font = `500 24px ${F.sans}`;
  let y = drawWrappedText(
    ctx,
    'Skikri Hassane — AI & ML engineer building LLM pipelines, vision models & autonomous agents.',
    34,
    102,
    splitX - 68,
    33,
  );

  // Pills
  y += 22;
  let px = 34;
  px += drawPill(ctx, px, y, 'LLMS', C.ruleLightStrong, C.paper) + 10;
  px += drawPill(ctx, px, y, 'VISION', C.ruleLightStrong, C.paper) + 10;
  drawPill(ctx, px, y, 'AGENTS', C.gold, C.gold);

  // Mid rule + metadata
  ctx.strokeStyle = C.ruleLight;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(34, 496);
  ctx.lineTo(splitX - 34, 496);
  ctx.stroke();

  ctx.fillStyle = C.mutedLight;
  ctx.font = `500 12px ${F.mono}`;
  ctx.fillText('ENSA FEZ · CS ENGINEERING', 34, 514);
  ctx.fillStyle = C.paper;
  ctx.fillText('FEZ, MOROCCO · 2026', 34, 536);

  // Monogram mark bottom-left
  ctx.fillStyle = C.gold;
  ctx.fillRect(34, 592, 68, 68);
  ctx.fillStyle = C.obsidian;
  ctx.font = `700 44px ${F.display}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('SH', 49, 628);

  ctx.fillStyle = C.paper;
  ctx.font = `700 52px ${F.display}`;
  ctx.fillText('SKIKRI', 118, 628);

  // Right Burnished Gold panel
  const rightW = CARD_WIDTH - splitX;
  ctx.save();
  ctx.beginPath();
  ctx.rect(splitX, 0, rightW, CARD_HEIGHT);
  ctx.clip();

  ctx.fillStyle = C.gold;
  ctx.fillRect(splitX, 0, rightW, CARD_HEIGHT);

  // Halftone matrix texture on Gold field
  drawDotGrid(ctx, splitX, 0, rightW, CARD_HEIGHT, 10, 'rgba(11,11,14,0.11)', 2.0);

  // Diagonal torn Warm Paper band across the gold background (tovmach energy, Hassane palette)
  ctx.fillStyle = C.paper;
  ctx.beginPath();
  ctx.moveTo(splitX - 20, 446);
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const tx = splitX - 20 + t * (rightW + 40);
    const jitter = Math.sin(i * 4.7) * 7 + Math.cos(i * 11.3) * 4;
    ctx.lineTo(tx, 446 - t * 228 + jitter);
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const tx = splitX - 20 + t * (rightW + 40);
    const jitter = Math.cos(i * 5.3) * 7 + Math.sin(i * 9.7) * 4;
    ctx.lineTo(tx, 620 - t * 218 + jitter);
  }
  ctx.closePath();
  ctx.fill();

  // Top-right micro-stamp
  ctx.fillStyle = C.obsidian;
  ctx.font = `600 13px ${F.mono}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'right';
  ctx.fillText('MOROCCO · SINCE 2021', CARD_WIDTH - 30, 34);
  ctx.textAlign = 'left';

  // Portrait cutout
  if (portrait) {
    const targetH = CARD_HEIGHT * 0.96;
    const scale = targetH / portrait.height;
    const drawW = portrait.width * scale;
    const drawH = portrait.height * scale;
    const drawX = splitX + (rightW - drawW) * 0.52;
    const drawY = CARD_HEIGHT - drawH + 14;
    ctx.drawImage(portrait, drawX, drawY, drawW, drawH);
  } else {
    // Crisp architectural silhouette fallback while image decodes
    ctx.fillStyle = 'rgba(11, 11, 14, 0.22)';
    ctx.beginPath();
    ctx.arc(splitX + rightW * 0.5, 290, 96, 0, Math.PI * 2);
    ctx.fill();
    drawRoundRect(ctx, splitX + rightW * 0.2, 404, rightW * 0.6, 330, 90);
    ctx.fill();
  }

  // Dark bottom gradient vignette so monumental display text pops
  const grad = ctx.createLinearGradient(0, CARD_HEIGHT - 240, 0, CARD_HEIGHT);
  grad.addColorStop(0, 'rgba(11, 11, 14, 0)');
  grad.addColorStop(1, 'rgba(11, 11, 14, 0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(splitX, CARD_HEIGHT - 240, rightW, 240);

  // Monumental bottom wordmark
  ctx.fillStyle = C.paper;
  ctx.font = `700 176px ${F.display}`;
  ctx.textBaseline = 'bottom';
  ctx.fillText('HASSANE', splitX + 18, CARD_HEIGHT + 16);

  ctx.restore();

  // Vertical crisp divider
  ctx.fillStyle = C.obsidian;
  ctx.fillRect(splitX - 2, 0, 4, CARD_HEIGHT);
  drawFrameBorder(ctx, C.ruleLight);
}

// ── CARD 02: (02) 70+ SYSTEMS — Shipped AI, GenAI, CV & ML Showcase ─────
function drawCard02(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = C.obsidian;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  drawDotGrid(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, 16, 'rgba(238,237,232,0.055)', 1.5);

  // Top header row
  ctx.fillStyle = C.gold;
  ctx.font = `600 14px ${F.mono}`;
  ctx.textBaseline = 'top';
  ctx.fillText('(02) PORTFOLIO · GENAI · VISION · ML', 44, 38);

  ctx.fillStyle = C.mutedLight;
  ctx.textAlign = 'right';
  ctx.fillText('SHIPPED END-TO-END · 2021—2026', CARD_WIDTH - 44, 38);
  ctx.textAlign = 'left';

  // Editorial intro left
  ctx.fillStyle = C.paper;
  ctx.font = `500 28px ${F.sans}`;
  drawWrappedText(
    ctx,
    'Production RAG agents, deep-learning vision pipelines & full-stack ML tools.',
    44,
    92,
    460,
    38,
  );

  // Giant Burnished Gold hero stat
  ctx.fillStyle = C.gold;
  ctx.font = `700 184px ${F.display}`;
  ctx.textBaseline = 'top';
  ctx.fillText('70+', 40, 266);

  ctx.fillStyle = C.paper;
  ctx.font = `700 32px ${F.display}`;
  ctx.fillText('AI, GENAI, CV & ML SYSTEMS SHIPPED.', 44, 464);

  // Spec ledger rows bottom-left
  const rows: [string, string][] = [
    ['GENAI & LLMS', 'RAG · ReAct Agents · LangGraph'],
    ['VISION & DL', 'YOLOv8 · DeepLab · Stable Diffusion'],
    ['STACK & OPS', 'PyTorch · FastAPI · Docker · MLflow'],
  ];
  let ry = 532;
  for (const [k, v] of rows) {
    ctx.strokeStyle = C.ruleLight;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(44, ry);
    ctx.lineTo(494, ry);
    ctx.stroke();

    ctx.fillStyle = C.mutedLight;
    ctx.font = `500 13px ${F.mono}`;
    ctx.fillText(k, 44, ry + 14);
    ctx.fillStyle = C.paper;
    ctx.textAlign = 'right';
    ctx.fillText(v, 494, ry + 14);
    ctx.textAlign = 'left';
    ry += 48;
  }

  // Right framed dark telemetry window
  const wx = 536;
  const wy = 104;
  const ww = 444;
  const wh = 568;
  drawRoundRect(ctx, wx, wy, ww, wh, 8);
  ctx.fillStyle = C.obsidian2;
  ctx.fill();
  ctx.strokeStyle = C.ruleLightStrong;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Window bar
  ctx.fillStyle = C.obsidian3;
  ctx.fillRect(wx + 1, wy + 1, ww - 2, 42);
  ctx.fillStyle = C.blue;
  ctx.beginPath();
  ctx.arc(wx + 24, wy + 22, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.gold;
  ctx.beginPath();
  ctx.arc(wx + 42, wy + 22, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.mutedLight;
  ctx.font = `500 12px ${F.mono}`;
  ctx.fillText('SYSTEM_TELEMETRY.JSON', wx + 64, wy + 15);

  // Split preview inside window: Gold metric tile + Obsidian graph tile
  ctx.fillStyle = C.gold;
  ctx.fillRect(wx + 22, wy + 64, 190, 212);
  ctx.fillStyle = C.obsidian;
  ctx.font = `600 12px ${F.mono}`;
  ctx.fillText('MASTERED TOOLS', wx + 36, wy + 80);
  ctx.font = `700 84px ${F.display}`;
  ctx.fillText('68+', wx + 36, wy + 114);
  ctx.font = `600 15px ${F.sans}`;
  drawWrappedText(ctx, 'Across 8 engineering domains', wx + 36, wy + 216, 160, 20);

  // Stellar blue neural signal card
  ctx.fillStyle = C.obsidian3;
  ctx.fillRect(wx + 228, wy + 64, 194, 212);
  ctx.strokeStyle = C.ruleLight;
  ctx.strokeRect(wx + 228, wy + 64, 194, 212);
  ctx.fillStyle = C.blue;
  ctx.font = `600 12px ${F.mono}`;
  ctx.fillText('SIGNAL / NOISE', wx + 244, wy + 80);

  // Smooth loss/signal curve
  ctx.strokeStyle = C.blue;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const gx = wx + 244 + t * 162;
    const gy = wy + 236 - Math.pow(t, 0.58) * 108 - Math.sin(t * 9) * 8;
    if (i === 0) ctx.moveTo(gx, gy);
    else ctx.lineTo(gx, gy);
  }
  ctx.stroke();

  ctx.fillStyle = C.paper;
  ctx.font = `700 26px ${F.dot}`;
  ctx.fillText('99.2%', wx + 244, wy + 232);

  // Bottom bar matrix inside window
  ctx.fillStyle = C.obsidian;
  ctx.fillRect(wx + 22, wy + 296, ww - 44, 248);
  ctx.strokeStyle = C.ruleLight;
  ctx.strokeRect(wx + 22, wy + 296, ww - 44, 248);

  ctx.fillStyle = C.mutedLight;
  ctx.font = `600 12px ${F.mono}`;
  ctx.fillText('DOMAIN DISTRIBUTION', wx + 40, wy + 314);

  const bars: [string, number, string][] = [
    ['GENAI / RAG', 0.92, C.gold],
    ['COMPUTER VISION', 0.86, C.blue],
    ['ML ENSEMBLES', 0.9, C.paper],
    ['BACKEND & MLOPS', 0.84, C.goldBright],
  ];
  let by = wy + 354;
  for (const [label, pct, col] of bars) {
    ctx.fillStyle = C.paper;
    ctx.font = `500 12px ${F.mono}`;
    ctx.fillText(label, wx + 40, by);
    ctx.fillStyle = C.obsidian3;
    ctx.fillRect(wx + 40, by + 20, 360, 10);
    ctx.fillStyle = col;
    ctx.fillRect(wx + 40, by + 20, Math.round(360 * pct), 10);
    by += 44;
  }

  drawFrameBorder(ctx, C.ruleLight);
}

// ── CARD 03: (03) LEAR CORPORATION — On-Premise Mistral-7B RAG & ReAct ──
function drawCard03(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = C.obsidian;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  drawDotGrid(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, 18, 'rgba(238,237,232,0.05)', 1.5);

  // Top meta
  ctx.fillStyle = C.gold;
  ctx.font = `600 14px ${F.mono}`;
  ctx.textBaseline = 'top';
  ctx.fillText('(03) LEAR CORPORATION · PFE 2026', 44, 38);

  ctx.fillStyle = C.mutedLight;
  ctx.textAlign = 'right';
  ctx.fillText('MEKNES, MOROCCO · ON-PREMISE AI', CARD_WIDTH - 44, 38);
  ctx.textAlign = 'left';

  // Crisp Warm Paper enterprise badge
  drawRoundRect(ctx, 44, 92, 412, 72, 6);
  ctx.fillStyle = C.paper;
  ctx.fill();
  ctx.fillStyle = C.obsidian;
  ctx.fillRect(62, 110, 36, 36);
  ctx.fillStyle = C.gold;
  ctx.font = `700 22px ${F.display}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('LR', 71, 129);
  ctx.fillStyle = C.obsidian;
  ctx.font = `700 32px ${F.display}`;
  ctx.fillText('LEAR CORPORATION', 114, 129);

  // Right status pill
  drawPill(ctx, 738, 114, '● ZERO CLOUD LEAK', C.blue, C.blue, 'rgba(168,192,232,0.1)');

  // Massive Burnished Gold poster banner
  ctx.fillStyle = C.gold;
  ctx.fillRect(0, 206, CARD_WIDTH, 212);
  ctx.fillStyle = C.obsidian;
  ctx.font = `700 166px ${F.display}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('MISTRAL-7B RAG', 40, 316);

  // Massive high-contrast sub-headline
  ctx.fillStyle = C.paper;
  ctx.font = `700 144px ${F.display}`;
  ctx.textBaseline = 'top';
  ctx.fillText('REACT AGENT', 40, 444);

  ctx.fillStyle = C.gold;
  ctx.font = `700 144px ${F.display}`;
  ctx.textAlign = 'right';
  ctx.fillText('2026', CARD_WIDTH - 40, 444);
  ctx.textAlign = 'left';

  // Bottom specification rule
  ctx.strokeStyle = C.ruleLight;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(44, 622);
  ctx.lineTo(CARD_WIDTH - 44, 622);
  ctx.stroke();

  ctx.fillStyle = C.mutedLight;
  ctx.font = `500 14px ${F.mono}`;
  ctx.fillText('FASTAPI · CHROMADB · OLLAMA · NATURAL-LANGUAGE EXCEL ANALYTICS & CHARTS', 44, 646);

  drawFrameBorder(ctx, C.ruleLight);
}

// ── CARD 04: (04) 3D SMART FACTORY — Multi-Agent Automated Course Gen ───
function drawCard04(ctx: CanvasRenderingContext2D): void {
  // High-contrast Warm Paper upper half + Obsidian lower blueprint half
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, CARD_WIDTH, 326);
  ctx.fillStyle = C.obsidian;
  ctx.fillRect(0, 326, CARD_WIDTH, CARD_HEIGHT - 326);
  drawDotGrid(ctx, 0, 326, CARD_WIDTH, CARD_HEIGHT - 326, 16, 'rgba(168,192,232,0.08)', 1.5);

  // Top header
  ctx.fillStyle = C.goldDeep;
  ctx.font = `600 14px ${F.mono}`;
  ctx.textBaseline = 'top';
  ctx.fillText('(04) 3D SMART FACTORY · PFE 2026', 44, 36);

  drawPill(ctx, 730, 30, '● MULTI-AGENT RAG', C.obsidian, C.obsidian);

  // Monumental paper headline
  ctx.fillStyle = C.obsidian;
  ctx.font = `700 110px ${F.display}`;
  ctx.fillText('AUTOMATED COURSE', 40, 86);
  ctx.fillStyle = C.goldDeep;
  ctx.fillText('GENERATION PIPELINE', 40, 196);

  // Lower dark schematic: 4-stage multi-agent flow
  ctx.fillStyle = C.blue;
  ctx.font = `600 13px ${F.mono}`;
  ctx.fillText('EXECUTION ARCHITECTURE // AUTONOMOUS ORCHESTRATION', 44, 358);

  const stages = [
    { num: '01', name: 'INGEST', sub: 'Docs + Syllabus', accent: C.paper },
    { num: '02', name: 'VECTOR RAG', sub: 'Chroma & Pinecone', accent: C.gold },
    { num: '03', name: 'AGENT GRAPH', sub: 'LangChain Planners', accent: C.blue },
    { num: '04', name: 'SYNTHESIS', sub: 'Personalized Modules', accent: C.goldBright },
  ];

  const boxW = 212;
  const boxH = 166;
  const gap = 28;
  const startX = 44;
  const boxY = 412;

  stages.forEach((st, idx) => {
    const bx = startX + idx * (boxW + gap);
    drawRoundRect(ctx, bx, boxY, boxW, boxH, 6);
    ctx.fillStyle = C.obsidian2;
    ctx.fill();
    ctx.strokeStyle = idx === 1 || idx === 2 ? st.accent : C.ruleLightStrong;
    ctx.lineWidth = idx === 1 || idx === 2 ? 2 : 1.25;
    ctx.stroke();

    // Top bar inside card
    ctx.fillStyle = st.accent;
    ctx.fillRect(bx, boxY, boxW, 5);

    ctx.fillStyle = st.accent;
    ctx.font = `700 30px ${F.dot}`;
    ctx.fillText(st.num, bx + 18, boxY + 24);

    ctx.fillStyle = C.paper;
    ctx.font = `700 32px ${F.display}`;
    ctx.fillText(st.name, bx + 18, boxY + 76);

    ctx.fillStyle = C.mutedLight;
    ctx.font = `500 14px ${F.sans}`;
    ctx.fillText(st.sub, bx + 18, boxY + 124);

    // Connector arrow
    if (idx < stages.length - 1) {
      const ax = bx + boxW + 4;
      const ay = boxY + boxH / 2;
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + gap - 10, ay);
      ctx.stroke();
      ctx.fillStyle = C.gold;
      ctx.beginPath();
      ctx.moveTo(ax + gap - 4, ay);
      ctx.lineTo(ax + gap - 13, ay - 5);
      ctx.lineTo(ax + gap - 13, ay + 5);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Footer stack
  ctx.fillStyle = C.mutedLight;
  ctx.font = `500 13px ${F.mono}`;
  ctx.fillText('FASTAPI · LANGCHAIN · CHROMADB · PINECONE · REACT · PERSONALIZED CURRICULUM AI', 44, 636);

  drawFrameBorder(ctx, C.ruleLight);
}

// ── CARD 05: (05) COMPUTER VISION — Virtual Try-On + YOLOv8 + DeepLab ───
function drawCard05(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = C.obsidian;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  drawDotGrid(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, 16, 'rgba(238,237,232,0.06)', 1.4);

  // Header
  ctx.fillStyle = C.gold;
  ctx.font = `600 14px ${F.mono}`;
  ctx.textBaseline = 'top';
  ctx.fillText('(05) COMPUTER VISION & DEEP LEARNING', 44, 38);
  ctx.fillStyle = C.blue;
  ctx.textAlign = 'right';
  ctx.fillText('PYTORCH · OPENCV · DIFFUSION', CARD_WIDTH - 44, 38);
  ctx.textAlign = 'left';

  // Left stacked title
  ctx.fillStyle = C.paper;
  ctx.font = `700 108px ${F.display}`;
  ctx.fillText('COMPUTER', 40, 88);
  ctx.fillStyle = C.gold;
  ctx.fillText('VISION', 40, 190);

  // 3 Vision Systems
  const systems: [string, string, string][] = [
    ['01 // VIRTUAL TRY-ON', 'Technocolabs · DeepLab + Stable Diffusion', C.gold],
    ['02 // YOLOV8 ANPR', 'Real-Time License Plate + EasyOCR', C.blue],
    ['03 // DEEPLAB & U-NET', 'Semantic Body & Medical Segmentation', C.paper],
  ];
  let sy = 336;
  for (const [title, desc, col] of systems) {
    ctx.fillStyle = C.obsidian2;
    ctx.fillRect(44, sy, 444, 96);
    ctx.fillStyle = col;
    ctx.fillRect(44, sy, 5, 96);
    ctx.strokeStyle = C.ruleLight;
    ctx.strokeRect(44, sy, 444, 96);

    ctx.fillStyle = col;
    ctx.font = `700 14px ${F.mono}`;
    ctx.fillText(title, 66, sy + 20);
    ctx.fillStyle = C.paper;
    ctx.font = `500 20px ${F.sans}`;
    ctx.fillText(desc, 66, sy + 52);
    sy += 112;
  }

  // Right CV Reticle Viewport
  const vx = 524;
  const vy = 96;
  const vw = 456;
  const vh = 564;
  ctx.fillStyle = C.obsidian2;
  ctx.fillRect(vx, vy, vw, vh);
  drawDotGrid(ctx, vx, vy, vw, vh, 24, 'rgba(168,192,232,0.12)', 2);
  ctx.strokeStyle = C.ruleLightStrong;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(vx, vy, vw, vh);

  // Stylized segmentation polygon / silhouette grid
  ctx.save();
  ctx.strokeStyle = 'rgba(197, 168, 128, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(vx + 228, vy + 92);
  ctx.lineTo(vx + 318, vy + 186);
  ctx.lineTo(vx + 354, vy + 408);
  ctx.lineTo(vx + 228, vy + 468);
  ctx.lineTo(vx + 102, vy + 408);
  ctx.lineTo(vx + 138, vy + 186);
  ctx.closePath();
  ctx.fillStyle = 'rgba(197, 168, 128, 0.12)';
  ctx.fill();
  ctx.stroke();

  // Bounding Box 1 (Stellar Blue)
  const bx1 = vx + 84;
  const by1 = vy + 76;
  const bw1 = 288;
  const bh1 = 310;
  ctx.strokeStyle = C.blue;
  ctx.lineWidth = 2;
  ctx.strokeRect(bx1, by1, bw1, bh1);
  ctx.fillStyle = C.blue;
  ctx.fillRect(bx1, by1 - 24, 210, 24);
  ctx.fillStyle = C.obsidian;
  ctx.font = `700 12px ${F.mono}`;
  ctx.fillText('SEGMENT_MASK  0.98', bx1 + 8, by1 - 19);

  // Bounding Box 2 (Burnished Gold ANPR Plate)
  const bx2 = vx + 134;
  const by2 = vy + 414;
  const bw2 = 250;
  const bh2 = 96;
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(bx2, by2, bw2, bh2);
  ctx.fillStyle = C.gold;
  ctx.fillRect(bx2, by2 - 24, 190, 24);
  ctx.fillStyle = C.obsidian;
  ctx.fillText('YOLOV8_ANPR  60FPS', bx2 + 8, by2 - 19);

  ctx.fillStyle = C.paper;
  ctx.font = `700 34px ${F.dot}`;
  ctx.fillText('18426 | A | 15', bx2 + 18, by2 + 32);

  // Corner reticle marks
  const cLen = 22;
  ctx.strokeStyle = C.paper;
  ctx.lineWidth = 2.5;
  const corners: [number, number, number, number][] = [
    [vx + 14, vy + 14, 1, 1],
    [vx + vw - 14, vy + 14, -1, 1],
    [vx + 14, vy + vh - 14, 1, -1],
    [vx + vw - 14, vy + vh - 14, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * cLen, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * cLen);
    ctx.stroke();
  }
  ctx.restore();

  drawFrameBorder(ctx, C.ruleLight);
}

// ── CARD 06: (06) 5 AI & ML ROLES — Experience Ledger ───────────────────
function drawCard06(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = C.obsidian;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  drawDotGrid(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, 18, 'rgba(238,237,232,0.05)', 1.4);

  // Header
  ctx.fillStyle = C.gold;
  ctx.font = `600 14px ${F.mono}`;
  ctx.textBaseline = 'top';
  ctx.fillText('(06) FIELD EXPERIENCE · 2024—2026', 44, 36);

  ctx.fillStyle = C.paper;
  ctx.font = `700 44px ${F.display}`;
  ctx.textAlign = 'right';
  ctx.fillText('5 AI & ML ROLES', CARD_WIDTH - 44, 24);
  ctx.textAlign = 'left';

  const roles = [
    {
      num: '01',
      company: 'LEAR CORPORATION',
      role: 'PFE · Mistral-7B RAG & ReAct Analytics Agent',
      date: '2026',
      highlight: true,
    },
    {
      num: '02',
      company: '3D SMART FACTORY',
      role: 'PFE · Multi-Agent Automated Course Pipeline',
      date: '2026',
      highlight: false,
    },
    {
      num: '03',
      company: 'TECHNOCOLABS',
      role: 'Deep Learning · Virtual Try-On & Stable Diffusion',
      date: '2025',
      highlight: false,
    },
    {
      num: '04',
      company: 'CAPGEMINI',
      role: 'Data Analysis · Automated Automotive PTA Tool',
      date: '2025',
      highlight: false,
    },
    {
      num: '05',
      company: 'WORLD WISE SOLUTIONS',
      role: 'Machine Learning · 6-Model Medical Diagnosis AI',
      date: '2024',
      highlight: false,
    },
  ];

  let ry = 108;
  const rowH = 104;
  const rowGap = 12;

  for (const r of roles) {
    drawRoundRect(ctx, 44, ry, CARD_WIDTH - 88, rowH, 5);
    ctx.fillStyle = r.highlight ? C.gold : C.obsidian2;
    ctx.fill();
    ctx.strokeStyle = r.highlight ? C.gold : C.ruleLight;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Index
    ctx.fillStyle = r.highlight ? C.obsidian : C.gold;
    ctx.font = `700 26px ${F.dot}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(r.num, 70, ry + rowH / 2);

    // Company
    ctx.fillStyle = r.highlight ? C.obsidian : C.paper;
    ctx.font = `700 46px ${F.display}`;
    ctx.fillText(r.company, 136, ry + rowH / 2 + 2);

    // Role subtitle
    ctx.fillStyle = r.highlight ? 'rgba(11,11,14,0.82)' : C.mutedLight;
    ctx.font = `500 17px ${F.sans}`;
    ctx.fillText(r.role, 514, ry + rowH / 2);

    // Year stamp right
    ctx.fillStyle = r.highlight ? C.obsidian : C.blue;
    ctx.font = `700 15px ${F.mono}`;
    ctx.textAlign = 'right';
    ctx.fillText(r.date, CARD_WIDTH - 68, ry + rowH / 2);
    ctx.textAlign = 'left';

    ry += rowH + rowGap;
  }

  drawFrameBorder(ctx, C.ruleLight);
}

// ── CARD 07: (07) 09 CREDENTIALS — Verified Certifications Grid ─────────
function drawCard07(ctx: CanvasRenderingContext2D): void {
  const leftW = 356;

  // Left Burnished Gold editorial slab
  ctx.fillStyle = C.gold;
  ctx.fillRect(0, 0, leftW, CARD_HEIGHT);
  drawDotGrid(ctx, 0, 0, leftW, CARD_HEIGHT, 12, 'rgba(11,11,14,0.1)', 1.8);

  ctx.fillStyle = C.obsidian;
  ctx.font = `600 13px ${F.mono}`;
  ctx.textBaseline = 'top';
  ctx.fillText('(07) VERIFIED CERTIFICATIONS', 32, 36);

  ctx.font = `700 208px ${F.display}`;
  ctx.fillText('09', 26, 98);

  ctx.font = `700 58px ${F.display}`;
  ctx.fillText('VERIFIED', 32, 336);
  ctx.fillText('CREDENTIALS', 32, 396);

  ctx.strokeStyle = C.ruleDark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(32, 488);
  ctx.lineTo(leftW - 32, 488);
  ctx.stroke();

  ctx.font = `500 18px ${F.sans}`;
  drawWrappedText(
    ctx,
    'IBM Data Science, Stanford & DeepLearning.AI ML, GitHub Foundations & systems engineering.',
    32,
    514,
    leftW - 64,
    27,
  );

  ctx.font = `700 14px ${F.mono}`;
  ctx.fillText('COURSERA · GITHUB · DATACAMP', 32, 654);

  // Right Obsidian 3x3 Swiss tile grid
  ctx.fillStyle = C.obsidian;
  ctx.fillRect(leftW, 0, CARD_WIDTH - leftW, CARD_HEIGHT);

  const certs: [string, string, string, boolean][] = [
    ['IBM', 'Data Science Pro', '2024', true],
    ['STANFORD', 'DeepLearning.AI ML', '2024', true],
    ['GITHUB', 'Foundations Cert', '2024', true],
    ['CODECADEMY', 'DS & ML Pro', '2024', false],
    ['DATACAMP', 'SQL Associate', '2024', false],
    ['UDEMY', 'GenAI Bootcamp', '2024', false],
    ['MACQUARIE', 'Excel for Business', '2024', false],
    ['PYTHON 3', 'Codecademy Cert', '2024', false],
    ['C++ SYS', 'Systems Prog.', '2024', false],
  ];

  const pad = 28;
  const gap = 16;
  const gridW = CARD_WIDTH - leftW - pad * 2;
  const gridH = CARD_HEIGHT - pad * 2;
  const cellW = (gridW - gap * 2) / 3;
  const cellH = (gridH - gap * 2) / 3;

  certs.forEach(([issuer, title, year, featured], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = leftW + pad + col * (cellW + gap);
    const y = pad + row * (cellH + gap);

    drawRoundRect(ctx, x, y, cellW, cellH, 6);
    ctx.fillStyle = featured ? C.paper : C.obsidian2;
    ctx.fill();
    ctx.strokeStyle = featured ? C.paper : C.ruleLightStrong;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Top badge dot
    ctx.fillStyle = featured ? C.goldDeep : C.gold;
    ctx.font = `600 11px ${F.mono}`;
    ctx.textBaseline = 'top';
    ctx.fillText(`0${i + 1} // ${year}`, x + 16, y + 18);

    ctx.fillStyle = featured ? C.obsidian : C.paper;
    ctx.font = `700 34px ${F.display}`;
    ctx.fillText(issuer, x + 16, y + 72);

    ctx.fillStyle = featured ? C.mutedDark : C.mutedLight;
    ctx.font = `500 15px ${F.sans}`;
    ctx.fillText(title, x + 16, y + 124);

    // Verified tick bar
    ctx.fillStyle = featured ? C.obsidian : C.blue;
    ctx.fillRect(x + 16, y + cellH - 22, 34, 4);
  });

  drawFrameBorder(ctx, C.ruleLight);
}

// ── CARD 08: (08) OPEN FOR 2026 — ENSA Fez · Morocco or Remote ──────────
function drawCard08(ctx: CanvasRenderingContext2D): void {
  // Bright Warm Paper editorial finale for stark rhythm contrast
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  drawDotGrid(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, 18, 'rgba(11,11,14,0.065)', 1.5);

  // Header row
  ctx.fillStyle = C.obsidian;
  ctx.font = `600 14px ${F.mono}`;
  ctx.textBaseline = 'top';
  ctx.fillText('(08) AVAILABILITY · CLASS OF 2026', 44, 38);

  drawPill(ctx, 738, 30, '● OPEN TO AI ROLES', C.obsidian, C.paper, C.obsidian);

  // Monumental stacked center block
  ctx.fillStyle = C.obsidian;
  ctx.font = `700 176px ${F.display}`;
  ctx.fillText('OPEN FOR', 40, 102);

  // Huge Obsidian + Burnished Gold accent bar
  ctx.fillStyle = C.obsidian;
  ctx.fillRect(44, 302, CARD_WIDTH - 88, 178);
  ctx.fillStyle = C.gold;
  ctx.font = `700 146px ${F.display}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('2026 · READY TO SHIP', 70, 396);

  // 3-column Swiss architectural footer
  const cols: [string, string, string][] = [
    ['EDUCATION', 'ENSA FEZ', 'CS Engineering · 2021—2026'],
    ['LOCATION', 'MOROCCO / REMOTE', 'Fez · Global Collaboration'],
    ['CORE FOCUS', 'PRODUCTION AI', 'LLMs · RAG · CV · Agents'],
  ];

  const colW = (CARD_WIDTH - 88) / 3;
  ctx.strokeStyle = C.ruleDark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(44, 524);
  ctx.lineTo(CARD_WIDTH - 44, 524);
  ctx.stroke();

  cols.forEach(([kicker, head, sub], idx) => {
    const cx = 44 + idx * colW;
    ctx.fillStyle = C.goldDeep;
    ctx.font = `600 12px ${F.mono}`;
    ctx.textBaseline = 'top';
    ctx.fillText(kicker, cx, 548);

    ctx.fillStyle = C.obsidian;
    ctx.font = `700 34px ${F.display}`;
    ctx.fillText(head, cx, 574);

    ctx.fillStyle = C.mutedDark;
    ctx.font = `500 16px ${F.sans}`;
    ctx.fillText(sub, cx, 622);
  });

  drawFrameBorder(ctx, C.ruleDark);
}

const DRAWERS = [
  drawCard02,
  drawCard03,
  drawCard04,
  drawCard05,
  drawCard06,
  drawCard07,
  drawCard08,
];

export interface CardTextureSet {
  canvases: HTMLCanvasElement[];
  redrawAll: () => void;
  destroy: () => void;
}

export function createCardTextures(
  portraitUrl: string,
  onCardUpdated: (index: number, canvas: HTMLCanvasElement) => void,
): CardTextureSet {
  let destroyed = false;
  let portraitCanvas: HTMLCanvasElement | null = null;

  const pairs = Array.from({ length: CARD_COUNT }, () => createCanvas());
  const canvases = pairs.map(([c]) => c);

  const renderCard = (idx: number) => {
    const ctx = pairs[idx][1];
    ctx.clearRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
    if (idx === 0) {
      drawCard01(ctx, portraitCanvas);
    } else {
      DRAWERS[idx - 1](ctx);
    }
  };

  const redrawAll = () => {
    if (destroyed) return;
    for (let i = 0; i < CARD_COUNT; i++) {
      renderCard(i);
      onCardUpdated(i, canvases[i]);
    }
  };

  // Immediate first draw so cards are ready on frame 0 with zero network latency
  for (let i = 0; i < CARD_COUNT; i++) {
    renderCard(i);
  }

  // Load local portrait cutout asynchronously and upgrade Card 01 seamlessly
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    if (destroyed) return;
    portraitCanvas = buildGrayscalePortrait(img);
    renderCard(0);
    onCardUpdated(0, canvases[0]);
  };
  img.src = portraitUrl;

  // Re-render once Google Fonts finish loading so Antonio / Red Hat Mono / Doto lock in crisply
  if (document.fonts && document.fonts.ready) {
    void document.fonts.ready.then(() => {
      if (!destroyed) redrawAll();
    });
  }

  return {
    canvases,
    redrawAll,
    destroy: () => {
      destroyed = true;
    },
  };
}
