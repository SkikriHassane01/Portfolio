import {
  PERSONAL,
  EDUCATION,
  EXPERIENCES,
  SKILLS,
  MASTERED_TOOLS,
  CERTIFICATIONS,
  LANGUAGES,
} from '../data/portfolio-data';
import { ALL_PROJECTS, type ProjectEntry } from '../data/projects-archive';

const BASE_GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-3.1-flash-lite-preview',
  'gemini-2.5-flash-lite',
] as const;

export function getGeminiModelChain(): string[] {
  const raw = ((import.meta.env.VITE_GEMINI_MODEL as string | undefined) ?? '').trim();
  const configured = raw
    ? raw
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean)
    : [];
  return Array.from(new Set([...configured, ...BASE_GEMINI_MODELS]));
}

const STORAGE_KEY = 'skikri_portfolio_gemini_key';

export interface GeminiHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export function getEnvGeminiKey(): string {
  return ((import.meta.env.VITE_GEMINI_API_KEY as string | undefined) ?? '').trim();
}

export function getStoredGeminiKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(STORAGE_KEY) ?? '').trim();
  } catch {
    return '';
  }
}

export function setStoredGeminiKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = key.trim();
    if (clean) {
      window.localStorage.setItem(STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function resolveGeminiApiKey(): string {
  return getEnvGeminiKey() || getStoredGeminiKey();
}

function selectRelevantProjects(query: string): ProjectEntry[] {
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  const scored = ALL_PROJECTS.map((p) => {
    let score = p.featured ? 2 : 0;
    const hay = `${p.title} ${p.desc} ${p.company} ${p.category} ${p.techTags.join(' ')}`.toLowerCase();
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 3;
    }
    return { project: p, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 14)
    .map((s) => s.project);
}

function buildPortfolioSystemPrompt(query: string): string {
  const relevantProjects = selectRelevantProjects(query);

  const expSummary = EXPERIENCES.map(
    (e) =>
      `- ${e.company} (${e.period}, ${e.location}) — ${e.role}\n  Highlights: ${e.bullets.join(' ')}\n  Stack: ${e.techTags.join(', ')}`,
  ).join('\n');

  const skillsSummary = SKILLS.map(
    (cat) => `- ${cat.name}: ${cat.items.join(', ')}`,
  ).join('\n');

  const masteryTools = MASTERED_TOOLS.filter((t) => t.tier === 'Mastery')
    .map((t) => `${t.name} (${t.level}%)`)
    .join(', ');

  const projectSummary = relevantProjects
    .map(
      (p) =>
        `- ${p.title} [${p.category} | ${p.company} | ${p.date.slice(0, 4)}]: ${p.desc} Stack: ${p.techTags.join(', ')}.${p.isPrivate ? ' (Enterprise NDA)' : ` Repo: ${p.link}`}`,
    )
    .join('\n');

  const certsSummary = CERTIFICATIONS.map(
    (c) => `- ${c.title} (${c.issuer}${c.date ? `, ${c.date}` : ''})`,
  ).join('\n');

  return [
    `You are Skikri Copilot, the official AI portfolio assistant for ${PERSONAL.name}.`,
    `Answer visitors, recruiters, and engineers accurately, concisely, and professionally using ONLY the verified portfolio facts below. Never invent experience, metrics, companies, or repositories that are not listed.`,
    `Format responses cleanly in Markdown (use short '- ' bullet lists, **bold** emphasis, and clickable [Title](url) links; avoid wide ASCII/Markdown tables so replies fit cleanly inside a chat drawer). Reply in the same language the user writes in (English, French, Arabic, etc.).`,
    ``,
    `PROFILE:`,
    `- Name: ${PERSONAL.name}`,
    `- Headline: ${PERSONAL.title}`,
    `- Location: ${PERSONAL.location}`,
    `- Availability: ${PERSONAL.availability.label} (${PERSONAL.availability.detail})`,
    `- Bio: ${PERSONAL.bio}`,
    `- Email: ${PERSONAL.email} | Phone/WhatsApp: ${PERSONAL.phone}`,
    `- GitHub: ${PERSONAL.githubUrl} | LinkedIn: ${PERSONAL.linkedinUrl}`,
    `- Languages: ${LANGUAGES.map((l) => `${l.name} (${l.level})`).join(', ')}`,
    ``,
    `EDUCATION:`,
    ...EDUCATION.map((ed) => `- ${ed.degree} — ${ed.institution} (${ed.period})`),
    ``,
    `EXPERIENCE (${EXPERIENCES.length} ROLES):`,
    expSummary,
    ``,
    `MASTERED TOOLS (${MASTERED_TOOLS.length} TOTAL across ${SKILLS.length} domains):`,
    `Core Mastery: ${masteryTools}`,
    skillsSummary,
    ``,
    `RELEVANT PROJECTS (${ALL_PROJECTS.length} TOTAL IN ARCHIVE):`,
    projectSummary,
    ``,
    `CERTIFICATIONS (${CERTIFICATIONS.length}):`,
    certsSummary,
  ].join('\n');
}

async function callGeminiModel(
  model: string,
  apiKey: string,
  systemPrompt: string,
  contents: Array<{ role: string; parts: Array<{ text: string }> }>,
): Promise<string> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 10000);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents,
        generationConfig: {
          temperature: 0.45,
          maxOutputTokens: 700,
        },
      }),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const msg = data?.error?.message || `HTTP ${response.status}`;
      const isAuthError =
        response.status === 401 ||
        response.status === 403 ||
        /API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(msg);
      const err = new Error(
        `${isAuthError ? 'GEMINI_AUTH_ERROR' : 'GEMINI_API_ERROR'}:${response.status}:${msg}`,
      );
      (err as Error & { fatal?: boolean }).fatal = isAuthError;
      throw err;
    }

    const parts = data?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts)
      ? parts.map((p: { text?: string }) => p.text ?? '').join('').trim()
      : '';

    if (!text) {
      throw new Error(`GEMINI_EMPTY_RESPONSE:${model}`);
    }

    return text;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function askGeminiPortfolio(
  userMessage: string,
  history: GeminiHistoryTurn[],
  explicitKey?: string,
): Promise<{ text: string; model: string; triedModels: string[] }> {
  const apiKey = (explicitKey ?? resolveGeminiApiKey()).trim();
  if (!apiKey) {
    throw new Error('MISSING_GEMINI_KEY');
  }

  const contents = [
    ...history.slice(-6).map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.text }],
    })),
    {
      role: 'user',
      parts: [{ text: userMessage }],
    },
  ];

  const systemPrompt = buildPortfolioSystemPrompt(userMessage);
  const models = getGeminiModelChain();
  const triedModels: string[] = [];
  const failures: string[] = [];

  for (const model of models) {
    triedModels.push(model);
    try {
      const text = await callGeminiModel(model, apiKey, systemPrompt, contents);
      return { text, model, triedModels };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      failures.push(`${model}(${msg})`);
      if ((err as Error & { fatal?: boolean }).fatal) {
        throw err;
      }
    }
  }

  throw new Error(`GEMINI_ALL_MODELS_FAILED:${failures.join(' | ')}`);
}
