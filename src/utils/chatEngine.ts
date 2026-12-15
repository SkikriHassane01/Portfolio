import {
  PERSONAL,
  EDUCATION,
  EXPERIENCES,
  MASTERED_TOOLS,
  CERTIFICATIONS,
  LANGUAGES,
} from '../data/portfolio-data';
import {
  ALL_PROJECTS,
  type ProjectCategory,
  type ProjectEntry,
} from '../data/projects-archive';
import {
  askGeminiPortfolio,
  resolveGeminiApiKey,
  type GeminiHistoryTurn,
} from './geminiClient';

export interface ChatAction {
  label: string;
  type: 'scroll' | 'filter-projects' | 'download-cv' | 'external' | 'open-settings';
  target?: string;
  category?: 'All' | ProjectCategory;
  href?: string;
}

export interface ChatResponse {
  reply: string;
  quickReplies: string[];
  actions?: ChatAction[];
  intent: string;
  source?: 'local' | 'gemini';
  model?: string;
  confidence?: number;
  localConfidence?: number;
  geminiError?: string;
}

export const LOCAL_CONFIDENCE_THRESHOLD = 0.72;

const COMPLEX_QUERY_RE =
  /\b(why|compare|difference|versus|vs|explain|summarize|summary|recommend|fit\s+for|suitable|how\s+does|how\s+did|elaborate|tell\s+me\s+more|architecture|pipeline|tradeoff|in\s+french|in\s+arabic|recruiter|cover\s+letter|opinion|think)\b/i;

function scoreIntentConfidence(
  rawMessage: string,
  baseScore: number,
  extraPenalty = 0,
): number {
  const trimmed = rawMessage.trim();
  const q = trimmed.toLowerCase();
  const words = trimmed.split(/\s+/).filter(Boolean);
  let score = baseScore - extraPenalty;

  // Non-ASCII characters (Arabic, accented French, etc.) -> route to Gemini
  if (Array.from(trimmed).some((ch) => ch.charCodeAt(0) > 127)) {
    score -= 0.45;
  }

  // Comparative, explanatory, or nuanced synthesis
  if (COMPLEX_QUERY_RE.test(q)) {
    score -= 0.36;
  }

  // Long or multi-clause prompts reduce deterministic template confidence
  if (words.length >= 11) {
    score -= 0.3;
  } else if (words.length >= 8) {
    score -= 0.14;
  }

  if (/\band\b/i.test(q) && words.length >= 6) {
    score -= 0.14;
  }

  return Math.max(0.05, Math.min(0.99, Math.round(score * 100) / 100));
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'do', 'does', 'did',
  'what', 'which', 'who', 'where', 'when', 'how', 'why', 'can', 'could',
  'would', 'should', 'tell', 'me', 'about', 'you', 'your', 'his', 'he',
  'hassane', 'skikri', 'have', 'has', 'had', 'in', 'on', 'at', 'to',
  'for', 'of', 'with', 'and', 'or', 'some', 'any', 'more', 'please',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0 && !STOP_WORDS.has(w));
}

function formatProjectList(projects: ProjectEntry[], limit = 4): string {
  return projects
    .slice(0, limit)
    .map((p) => {
      const linkPart = p.isPrivate ? ' *(Enterprise NDA)*' : ` — [GitHub](${p.link})`;
      const stack = p.techTags.slice(0, 4).join(', ');
      return `- **${p.title}** (${p.company}, ${p.date.slice(0, 4)})${linkPart}\n  *Stack:* ${stack}`;
    })
    .join('\n');
}

function findMatchingProjectsScored(query: string): Array<{ project: ProjectEntry; score: number }> {
  const q = query.toLowerCase();
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];

  return ALL_PROJECTS.map((p) => {
    let score = 0;
    const hayTitle = p.title.toLowerCase();
    const hayDesc = p.desc.toLowerCase();
    const hayCompany = p.company.toLowerCase();
    const hayTags = p.techTags.map((t) => t.toLowerCase());

    if (hayTitle.includes(q)) score += 10;
    if (hayCompany.includes(q)) score += 8;

    for (const tok of tokens) {
      if (hayTags.some((t) => t === tok || t.includes(tok))) score += 5;
      if (hayTitle.includes(tok)) score += 4;
      if (hayCompany.includes(tok)) score += 4;
      if (hayDesc.includes(tok)) score += 2;
    }
    return { project: p, score };
  })
    .filter((entry) => entry.score >= 4)
    .sort((a, b) => b.score - a.score);
}

function findMatchingTools(query: string) {
  const tokens = tokenize(query);
  const q = query.toLowerCase();
  return MASTERED_TOOLS.filter((t) => {
    const name = t.name.toLowerCase();
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wordRe = new RegExp(`(^|[^a-z0-9+#.])${escaped}([^a-z0-9+#.]|$)`, 'i');
    if (wordRe.test(q)) return true;
    return tokens.some((tok) => tok.length >= 2 && (name === tok || (tok.length >= 3 && name.includes(tok))));
  });
}

const CATEGORY_PATTERNS: Array<{ keywords: string[]; category: ProjectCategory; label: string }> = [
  { keywords: ['rag', 'llm', 'agent', 'agents', 'langchain', 'langgraph', 'genai', 'generative', 'ollama', 'mistral', 'chatbot'], category: 'GenAI & Agents', label: 'Generative AI & Agents' },
  { keywords: ['vision', 'opencv', 'yolo', 'yolov8', 'ocr', 'face', 'try-on', 'tryon', 'segmentation', 'camera', 'image'], category: 'Computer Vision', label: 'Computer Vision' },
  { keywords: ['deep learning', 'cnn', 'rnn', 'lstm', 'neural', 'pytorch', 'tensorflow', 'keras', 'mri', 'x-ray', 'neat'], category: 'Deep Learning', label: 'Deep Learning' },
  { keywords: ['machine learning', 'classification', 'regression', 'xgboost', 'h2o', 'kaggle', 'scikit', 'ml'], category: 'Machine Learning', label: 'Machine Learning' },
  { keywords: ['end-to-end', 'e2e', 'deployed', 'deployment', 'production', 'healthcare', 'aws', 'azure'], category: 'End-to-End ML', label: 'End-to-End ML' },
  { keywords: ['data analysis', 'eda', 'tableau', 'power bi', 'plotly', 'sql', 'covid', 'zomato', 'ipl'], category: 'Data Analysis', label: 'Data Analysis & BI' },
  { keywords: ['scraping', 'scraper', 'beautifulsoup', 'wikipedia'], category: 'Web Scraping', label: 'Web Scraping' },
  { keywords: ['java', 'c++', 'javafx', 'flask', 'web', 'crypto', 'rsa', 'desktop'], category: 'Systems & Web', label: 'Systems & Web' },
  { keywords: ['tutorial', 'roadmap', 'guide', 'learn', 'scratch'], category: 'Tutorials', label: 'Open-Source Roadmaps & Guides' },
];

export function generatePortfolioReply(rawMessage: string): ChatResponse {
  const msg = rawMessage.trim();
  const q = msg.toLowerCase();
  const wordCount = msg.split(/\s+/).filter(Boolean).length;

  // 1. Pure short greetings
  if (
    /^(hi|hello|hey|greetings|good\s+(morning|afternoon|evening)|salut|bonjour|salam)\b/i.test(q) &&
    wordCount <= 4 &&
    !/[?]/.test(q)
  ) {
    return {
      intent: 'greeting',
      confidence: scoreIntentConfidence(msg, 0.95),
      reply: `Hello! I'm **Skikri Copilot**, Hassane's built-in portfolio assistant.\n\nI can answer questions about his **${EXPERIENCES.length} AI & Data internships** (including his **18.50/20** PFE at Lear Corporation, Technocolabs, Capgemini & ENSA Fez), **${ALL_PROJECTS.length}+ shipped projects**, **${MASTERED_TOOLS.length}+ mastered tools**, certifications, or how to hire him. What would you like to explore?`,
      quickReplies: [
        'Tell me about his PFE & internships',
        'What tools & frameworks does he master?',
        'Show GenAI & RAG projects',
        'How can I contact or hire him?',
      ],
    };
  }

  // 2. Thanks / Goodbye (only high confidence when standalone)
  if (/\b(thank|thanks|thx|merci|appreciate)\b/i.test(q) && wordCount <= 7) {
    return {
      intent: 'thanks',
      confidence: scoreIntentConfidence(msg, 0.94),
      reply: `You're welcome! Feel free to ask about any specific project, tool, or reach out directly at **${PERSONAL.email}**.`,
      quickReplies: ['Download CV', 'Browse all projects', 'Contact Hassane'],
      actions: [
        { label: 'Download CV (PDF)', type: 'download-cv' },
        { label: 'Contact Section', type: 'scroll', target: 'contact' },
      ],
    };
  }

  if (/^(bye|goodbye|see\s+you|later)\b/i.test(q) && wordCount <= 5) {
    return {
      intent: 'goodbye',
      confidence: scoreIntentConfidence(msg, 0.94),
      reply: `Thanks for visiting **${PERSONAL.name}**'s portfolio! You can reach him anytime via [LinkedIn](${PERSONAL.linkedinUrl}) or **${PERSONAL.email}**.`,
      quickReplies: ['Contact Hassane', 'View GitHub'],
    };
  }

  // 3. Identity / Who is Hassane
  if (/\b(who\s+is|who\s+are\s+you|introduce|about\s+hassane|yourself|bio|background)\b/i.test(q)) {
    return {
      intent: 'about',
      confidence: scoreIntentConfidence(msg, 0.92),
      reply: `**${PERSONAL.name}** is a **Computer Science Engineering graduate from ENSA Fez (2021–2026)** specializing in Artificial Intelligence, Deep Learning, and Generative AI.\n\n- **Focus**: LLM pipelines, RAG architectures, ReAct AI agents, and Computer Vision\n- **Experience**: 4 AI & Data internships across Lear Corporation (PFE 18.50/20), Technocolabs, Capgemini, and ENSA Fez (Healthcare AI)\n- **Languages**: ${LANGUAGES.map((l) => `${l.name} (${l.level})`).join(', ')}\n- **Status**: ${PERSONAL.availability.label} (${PERSONAL.availability.detail})`,
      quickReplies: [
        'Tell me about his internships',
        'What are his top projects?',
        'What tools does he master?',
      ],
      actions: [
        { label: 'About Section', type: 'scroll', target: 'about' },
        { label: 'Download CV (PDF)', type: 'download-cv' },
      ],
    };
  }

  // 4. Contact / Availability / Hire / Interview / CV
  if (/\b(contact|email|mail|phone|whatsapp|reach|hire|hiring|available|availability|interview|cv|resume|linkedin|github|location|located|where)\b/i.test(q)) {
    return {
      intent: 'contact',
      confidence: scoreIntentConfidence(msg, 0.93),
      reply: `**${PERSONAL.name}** is currently **${PERSONAL.availability.label}** (${PERSONAL.availability.detail}).\n\n### Direct Channels\n- **Email**: [${PERSONAL.email}](mailto:${PERSONAL.email})\n- **Phone / WhatsApp**: ${PERSONAL.phone}\n- **LinkedIn**: [${PERSONAL.linkedin}](${PERSONAL.linkedinUrl})\n- **GitHub**: [${PERSONAL.github}](${PERSONAL.githubUrl})\n- **Location**: ${PERSONAL.location}\n\nHe typically responds within 24 hours.`,
      quickReplies: [
        'Download CV',
        'What roles is he looking for?',
        'Tell me about his PFE experience',
      ],
      actions: [
        { label: 'Go to Contact Form', type: 'scroll', target: 'contact' },
        { label: 'Download CV (PDF)', type: 'download-cv' },
      ],
    };
  }

  // 5. Experience / Internships / PFE / Specific Company
  if (/\b(experience|internship|internships|work\s+history|career|pfe|lear|capgemini|technocolabs|smart\s+factory|world\s+wise|job)\b/i.test(q)) {
    const matchedCompanies = EXPERIENCES.filter(
      (e) => q.includes(e.company.toLowerCase()) || q.includes(e.id.toLowerCase()),
    );
    if (matchedCompanies.length > 1) {
      return {
        intent: 'experience_multi',
        confidence: scoreIntentConfidence(msg, 0.52),
        reply: matchedCompanies
          .map(
            (e) =>
              `### ${e.company} — ${e.role}\n*${e.period} · ${e.location}*\n- ${e.bullets.join(' ')}\n- **Stack**: ${e.techTags.slice(0, 6).join(', ')}`,
          )
          .join('\n\n'),
        quickReplies: [
          'Show all 5 experiences',
          'What projects did he build?',
          'How to contact Hassane?',
        ],
        actions: [{ label: 'Jump to Experience Timeline', type: 'scroll', target: 'experience' }],
      };
    }

    if (matchedCompanies.length === 1) {
      const specific = matchedCompanies[0];
      return {
        intent: 'experience_detail',
        confidence: scoreIntentConfidence(msg, 0.91),
        reply: `### ${specific.company} — ${specific.role}\n*${specific.period} · ${specific.location}*\n\n${specific.bullets.map((b) => `- ${b}`).join('\n')}\n\n**Stack**: ${specific.techTags.map((t) => `\`${t}\``).join(' ')}`,
        quickReplies: [
          'Show all 5 experiences',
          'What projects did he build?',
          'How to contact Hassane?',
        ],
        actions: [{ label: 'Jump to Experience Timeline', type: 'scroll', target: 'experience' }],
      };
    }

    return {
      intent: 'experience_all',
      confidence: scoreIntentConfidence(msg, 0.89),
      reply: `Hassane has completed **${EXPERIENCES.length} industry roles & internships**:\n\n${EXPERIENCES.map(
        (e) => `- **${e.company}** (${e.period}) — *${e.role}*\n  Stack: ${e.techTags.slice(0, 4).join(', ')}`,
      ).join('\n')}`,
      quickReplies: [
        'Tell me about Lear Corporation',
        'Tell me about Technocolabs',
        'Tell me about Capgemini',
      ],
      actions: [{ label: 'View 3D Timeline', type: 'scroll', target: 'experience' }],
    };
  }

  // 6. Education & Certifications
  if (/\b(education|degree|university|school|ensa|study|studying|graduate|certificate|certificates|certification|certifications|coursera|codecademy)\b/i.test(q)) {
    return {
      intent: 'education',
      confidence: scoreIntentConfidence(msg, 0.9),
      reply: `### Education\n${EDUCATION.map(
        (ed) => `- **${ed.degree}** — ${ed.institution} (${ed.period})`,
      ).join('\n')}\n\n### Verified Certifications (${CERTIFICATIONS.length})\n${CERTIFICATIONS.slice(0, 6)
        .map((c) =>
          c.verificationLink
            ? `- **${c.title}** — ${c.issuer} ([Verify](${c.verificationLink}))`
            : `- **${c.title}** — ${c.issuer}`,
        )
        .join('\n')}`,
      quickReplies: [
        'What tools does he master?',
        'Tell me about his internships',
        'Download CV',
      ],
      actions: [{ label: 'View Credentials Archive', type: 'scroll', target: 'certifications' }],
    };
  }

  // 7. Specific Tool Check (e.g. "Does he know PyTorch / Docker / LangChain / SQL?")
  const matchedTools = findMatchingTools(msg);
  if (matchedTools.length > 0 && !/\b(project|projects|built|portfolio)\b/i.test(q)) {
    const topTools = matchedTools.slice(0, 6);
    const matchingProjects = findMatchingProjectsScored(msg).map((e) => e.project).slice(0, 3);
    const tokens = tokenize(msg);
    const toolNameText = matchedTools.map((t) => t.name.toLowerCase()).join(' ');
    const unmatchedTokens = tokens.filter(
      (tok) => tok !== 'know' && tok !== 'use' && tok !== 'used' && !toolNameText.includes(tok),
    ).length;
    const projectSnippet =
      matchingProjects.length > 0
        ? `\n\n### Applied In Projects\n${formatProjectList(matchingProjects, 3)}`
        : '';

    return {
      intent: 'tool_lookup',
      confidence: scoreIntentConfidence(msg, 0.9, unmatchedTokens * 0.1),
      reply: `Yes — Hassane actively works with:\n\n${topTools
        .map((t) => `- **${t.name}** (*${t.categoryLabel}*) — **${t.tier}** (${t.level}%)`)
        .join('\n')}${projectSnippet}`,
      quickReplies: [
        'Show all mastered tools',
        'Show related projects',
        'Tell me about his experience',
      ],
      actions: [{ label: 'Open Full Tool Matrix', type: 'scroll', target: 'skills' }],
    };
  }

  // 8. General Skills & Tools Overview
  if (/\b(skill|skills|tool|tools|tech|stack|technologies|programming|language|languages|master|proficient)\b/i.test(q)) {
    const masteryTools = MASTERED_TOOLS.filter((t) => t.tier === 'Mastery')
      .slice(0, 14)
      .map((t) => `\`${t.name}\``)
      .join(' ');

    return {
      intent: 'skills_overview',
      confidence: scoreIntentConfidence(msg, 0.89),
      reply: `Hassane masters **${MASTERED_TOOLS.length}+ tools** across **8 technical domains**:\n\n- **Core Mastery**: ${masteryTools}\n- **Generative AI & Agents**: LangChain, LangGraph, RAG, ReAct Agents, Ollama, HuggingFace, Stable Diffusion\n- **Deep Learning & CV**: PyTorch, TensorFlow, Keras, OpenCV, YOLOv8, DeepLab, U-Net, EasyOCR\n- **Data, BI & Cloud**: Pandas, NumPy, Scikit-learn, XGBoost, Power BI, Tableau, FastAPI, Docker, AWS, Azure\n\nYou can switch the **Toolkit** section to *"All Tools"* to search and inspect every tool.`,
      quickReplies: [
        'Does he know PyTorch & LangChain?',
        'Show GenAI & RAG projects',
        'Show Computer Vision projects',
      ],
      actions: [{ label: 'Jump to Toolkit', type: 'scroll', target: 'skills' }],
    };
  }

  // 9. Category-specific project queries
  for (const cat of CATEGORY_PATTERNS) {
    if (cat.keywords.some((kw) => q.includes(kw))) {
      const catProjects = ALL_PROJECTS.filter((p) => p.category === cat.category);
      if (catProjects.length > 0) {
        return {
          intent: `projects_${cat.category}`,
          confidence: scoreIntentConfidence(msg, 0.86),
          reply: `Here are top **${cat.label}** projects (${catProjects.length} total in archive):\n\n${formatProjectList(catProjects, 4)}`,
          quickReplies: [
            'Show flagship projects',
            'Show Computer Vision projects',
            'Show Machine Learning projects',
          ],
          actions: [
            {
              label: `Filter "${cat.category}" in Archive`,
              type: 'filter-projects',
              category: cat.category,
            },
          ],
        };
      }
    }
  }

  // 10. Specific Project Search across all 70 projects
  const matchedProjectEntries = findMatchingProjectsScored(msg);
  if (matchedProjectEntries.length > 0) {
    const topScore = matchedProjectEntries[0].score;
    const baseProjectConf = topScore >= 12 ? 0.88 : topScore >= 8 ? 0.78 : 0.56;
    const matchedProjects = matchedProjectEntries.map((e) => e.project);
    return {
      intent: 'project_search',
      confidence: scoreIntentConfidence(msg, baseProjectConf),
      reply: `I found **${matchedProjects.length}** matching project${matchedProjects.length > 1 ? 's' : ''} in Hassane's archive:\n\n${formatProjectList(matchedProjects, 4)}`,
      quickReplies: [
        'Browse full project archive',
        'Show GenAI & Agents projects',
        'How to contact Hassane?',
      ],
      actions: [{ label: 'Open Projects Archive', type: 'scroll', target: 'projects-archive' }],
    };
  }

  // 11. General Projects Overview
  if (/\b(project|projects|work|portfolio|built|repos|repositories|showcase)\b/i.test(q)) {
    const flagship = ALL_PROJECTS.filter((p) => p.featured);
    return {
      intent: 'projects_overview',
      confidence: scoreIntentConfidence(msg, 0.87),
      reply: `Hassane has **${ALL_PROJECTS.length}+ projects** across GenAI, End-to-End ML, Computer Vision, Deep Learning, and Data Analytics. Here are his flagship works:\n\n${formatProjectList(flagship, 5)}`,
      quickReplies: [
        'Show GenAI & RAG projects',
        'Show Computer Vision projects',
        'Show Data Analysis projects',
      ],
      actions: [{ label: 'Browse All Projects', type: 'scroll', target: 'projects-archive' }],
    };
  }

  // 12. Work Style / Strengths / Career Goals
  if (/\b(goal|goals|strength|weakness|style|team|challenge|why\s+hire)\b/i.test(q)) {
    return {
      intent: 'work_style',
      confidence: scoreIntentConfidence(msg, 0.74),
      reply: `Hassane combines strong **mathematical & CS engineering fundamentals** (ENSA Fez) with **end-to-end production ownership**:\n\n- **From Research to Deployment**: Not just notebooks — FastAPI/Flask APIs, React UIs, Docker containers, and cloud deployments on AWS & Azure.\n- **Modern AI Stack**: Hands-on with private local LLMs (Mistral 7B / Ollama), ChromaDB/Pinecone RAG, ReAct agents, and real-time Computer Vision.\n- **Target Roles**: AI Engineer, Machine Learning Engineer, GenAI / LLM Engineer (Morocco or Remote, starting 2026).`,
      quickReplies: [
        'Tell me about his internships',
        'Download CV',
        'How to contact Hassane?',
      ],
      actions: [{ label: 'Contact Hassane', type: 'scroll', target: 'contact' }],
    };
  }

  // 13. Low-Confidence Fallback (hands off to Gemini models whenever configured)
  return {
    intent: 'fallback',
    source: 'local',
    confidence: 0.18,
    reply: `I can help you explore **Hassane Skikri's AI & ML engineering portfolio** — including his **4 AI & Data internships**, **70+ shipped projects**, **76+ mastered tools**, verified certifications, and CV.\n\nTry asking a specific question below or open **Browse All Projects** to inspect his work directly:`,
    quickReplies: [
      'Who is Hassane Skikri?',
      'Tell me about his PFE & internships',
      'What tools & frameworks does he master?',
      'Show GenAI & RAG projects',
    ],
    actions: [
      { label: 'Browse All Projects', type: 'scroll', target: 'projects-archive' },
      { label: 'Download CV (PDF)', type: 'download-cv' },
    ],
  };
}

function inferActionsFromText(query: string, reply: string): ChatAction[] {
  const combined = `${query} ${reply}`.toLowerCase();
  const actions: ChatAction[] = [];

  if (/\b(cv|resume|pdf)\b/.test(combined)) {
    actions.push({ label: 'Download CV (PDF)', type: 'download-cv' });
  }
  if (/\b(contact|email|hire|reach|linkedin|whatsapp|phone)\b/.test(combined)) {
    actions.push({ label: 'Contact Section', type: 'scroll', target: 'contact' });
  }
  if (/\b(project|projects|repo|repository|github|archive)\b/.test(combined)) {
    actions.push({ label: 'Open Projects Archive', type: 'scroll', target: 'projects-archive' });
  }
  if (/\b(tool|tools|skill|skills|stack|pytorch|langchain|docker)\b/.test(combined) && actions.length < 2) {
    actions.push({ label: 'Open Full Tool Matrix', type: 'scroll', target: 'skills' });
  }

  return actions.slice(0, 2);
}

export async function resolvePortfolioReply(
  rawMessage: string,
  history: GeminiHistoryTurn[],
  preferGemini = false,
): Promise<ChatResponse> {
  const localResult = generatePortfolioReply(rawMessage);
  const localConfidence = localResult.confidence ?? 0;
  const hasGeminiKey = Boolean(resolveGeminiApiKey());

  // Score first: only bypass Gemini when local AI confidence >= threshold (unless user forces Gemini)
  const shouldHandOffToGemini = preferGemini || localConfidence < LOCAL_CONFIDENCE_THRESHOLD;

  if (shouldHandOffToGemini && hasGeminiKey) {
    try {
      const geminiRes = await askGeminiPortfolio(rawMessage, history);
      const actions =
        localResult.actions && localResult.actions.length > 0
          ? localResult.actions.filter((a) => a.type !== 'open-settings')
          : inferActionsFromText(rawMessage, geminiRes.text);

      return {
        intent: 'gemini',
        source: 'gemini',
        model: geminiRes.model,
        confidence: 0.96,
        localConfidence,
        reply: geminiRes.text,
        actions,
        quickReplies: [
          'Compare his PFE projects',
          'Summarize his AI stack for a recruiter',
          'How can I contact Hassane?',
        ],
      };
    } catch (err) {
      // Graceful fallback to local answer if every Gemini model throttles/errors/times out
      return {
        ...localResult,
        source: 'local',
        localConfidence,
        geminiError: err instanceof Error ? err.message : 'GEMINI_FAILED',
      };
    }
  }

  return {
    ...localResult,
    source: 'local',
    localConfidence,
  };
}
