import { ALL_PROJECTS, type ProjectEntry } from './projects-archive';

// ─── Portfolio Data ──────────────────────────────────────────
// Single source of truth for personal profile, experience,
// mastered tools, certifications, and flagship projects.

export interface Experience {
  id: string;
  period: string;
  role: string;
  company: string;
  location: string;
  bullets: string[];
  techTags: string[];
}

export interface SkillCategory {
  id: string;
  name: string;
  icon: string;
  description: string;
  items: string[];
}

export type ToolTier = 'Mastery' | 'Advanced' | 'Working';

export interface MasteredTool {
  name: string;
  categoryId: string;
  categoryLabel: string;
  tier: ToolTier;
  level: number;
}

export interface Certification {
  id: string;
  title: string;
  issuer: string;
  date?: string;
  verificationLink?: string;
}

export interface ContactLink {
  id: string;
  label: string;
  value: string;
  href: string;
  icon: string;
}

export type Project = ProjectEntry;

// ── Personal ─────────────────────────────────────────────────
export const PERSONAL = {
  name: 'Skikri Hassane',
  title: 'Computer Science Engineering Student — AI & Machine Learning',
  email: 'hassaneskikri@gmail.com',
  phone: '+212 635 607 145',
  linkedin: 'linkedin.com/in/hassane-skikri',
  linkedinUrl: 'https://linkedin.com/in/hassane-skikri',
  github: 'github.com/SkikriHassane01',
  githubUrl: 'https://github.com/SkikriHassane01',
  location: 'Fez, Morocco',
  bio: 'Computer Science Engineering student at ENSA Fez, specializing in Artificial Intelligence, Deep Learning, and Generative AI. Hands-on experience building LLM-based pipelines, computer vision systems, and autonomous AI agents using PyTorch, LangChain, and RAG architectures.',
  /** One line, used where the full bio is too long. */
  tagline: 'I build systems that find structure in noise.',
  availability: {
    open: true,
    label: 'Open to AI engineering roles',
    detail: 'Morocco or remote · from 2026',
  },
} as const;

// ── Education ────────────────────────────────────────────────
export const EDUCATION = [
  {
    period: '2021 – 2026',
    degree: 'Engineering Degree in Computer Science',
    institution: 'National School of Applied Sciences of Fez (ENSA Fez)',
  },
  {
    period: '2019 – 2021',
    degree: 'Baccalaureate in Mathematical Sciences A',
    institution: 'Lalla Salma High School, Rissani',
  },
] as const;

// ── Experience ───────────────────────────────────────────────
export const EXPERIENCES: Experience[] = [
  {
    id: 'lear',
    period: 'Feb 2026 – Present',
    role: 'PFE — Intelligent RAG System for Data Analysis with LLMs',
    company: 'Lear Corporation',
    location: 'Meknes, Morocco',
    bullets: [
      'Developing a chatbot based on RAG and a ReAct AI agent for natural language querying, statistical analysis, and visualization from Excel datasets.',
      'Designing a scalable AI pipeline using FastAPI, ChromaDB, and a local LLM (Mistral 7B via Ollama) with secure inference and React interface.',
    ],
    techTags: ['RAG', 'ReAct Agent', 'FastAPI', 'ChromaDB', 'Mistral 7B', 'Ollama', 'React'],
  },
  {
    id: '3dsf',
    period: 'Feb 2026 – Present',
    role: 'PFE — AI System for Automated Course Generation',
    company: '3D Smart Factory',
    location: 'Remote',
    bullets: [
      'Designing an AI-driven system combining LLMs, RAG pipelines, and AI agents to automatically generate structured and personalized educational content.',
      'Implementing semantic retrieval using vector databases (Chroma/Pinecone) with full-stack FastAPI + LangChain + React.',
    ],
    techTags: ['LLMs', 'RAG', 'AI Agents', 'LangChain', 'Pinecone', 'FastAPI'],
  },
  {
    id: 'technocolabs',
    period: 'Aug – Oct 2025',
    role: 'Deep Learning Internship — Computer Vision & Generative AI',
    company: 'Technocolabs',
    location: 'Remote',
    bullets: [
      'Developed a virtual try-on system integrating DeepLab body segmentation with auto-correction and text-to-image garment generation using Stable Diffusion.',
      'Built a Django web application enabling users to generate realistic clothing visualizations from images and text prompts.',
    ],
    techTags: ['Stable Diffusion', 'DeepLab', 'Computer Vision', 'Django', 'GANs'],
  },
  {
    id: 'capgemini',
    period: 'Jun – Jul 2025',
    role: 'Data Analysis Internship',
    company: 'Capgemini',
    location: 'Fez, Morocco',
    bullets: [
      'Developed a data analysis tool to automatically detect automotive spring changes.',
      'Implemented a Streamlit application for automated PTA file comparison, simplifying data import, analysis, and reporting.',
    ],
    techTags: ['Python', 'Streamlit', 'Data Analysis', 'Pandas'],
  },
  {
    id: 'wws',
    period: 'Jul – Oct 2024',
    role: 'Machine Learning Internship — Healthcare AI',
    company: 'World Wise Solutions',
    location: 'Remote',
    bullets: [
      'Developed an AI-based medical diagnosis system integrating six machine learning models for disease prediction.',
      'Designed a patient diagnostic history tracking system.',
    ],
    techTags: ['ML Models', 'Flask', 'React', 'Docker', 'Healthcare AI'],
  },
];

// ── Skills (8 Orbit Domains) ─────────────────────────────────
export const SKILLS: SkillCategory[] = [
  {
    id: 'lang',
    name: 'Languages',
    icon: '💻',
    description: 'Core languages for building reliable, production-grade software — from scripting and systems programming to structured queries.',
    items: ['Python', 'SQL', 'Java', 'C', 'C++', 'C#', '.NET', 'JavaScript', 'TypeScript', 'HTML5', 'CSS3', 'VBA'],
  },
  {
    id: 'ml',
    name: 'Machine Learning',
    icon: '🧠',
    description: 'Classical algorithms, gradient boosting ensembles, and hyperparameter optimization for prediction and classification.',
    items: ['Scikit-learn', 'XGBoost', 'LightGBM', 'CatBoost', 'H2O AutoML', 'Optuna', 'Ensemble Models'],
  },
  {
    id: 'dl',
    name: 'Deep Learning & CV',
    icon: '👁️',
    description: 'Neural architectures and vision pipelines for segmentation, object detection, OCR, and medical imaging.',
    items: ['PyTorch', 'TensorFlow', 'Keras', 'CNN', 'Transformers', 'RNN', 'OpenCV', 'YOLO', 'U-Net', 'DeepLab', 'EasyOCR', 'MediaPipe'],
  },
  {
    id: 'genai',
    name: 'Generative AI & LLM',
    icon: '✨',
    description: 'LLM pipelines, retrieval-augmented generation, NLP toolkits, and autonomous ReAct agents.',
    items: ['LangChain', 'LangGraph', 'RAG', 'AI Agents', 'HuggingFace', 'NLTK', 'spaCy', 'Fine-tuning', 'Stable Diffusion', 'Ollama'],
  },
  {
    id: 'viz',
    name: 'Data Science & BI',
    icon: '📊',
    description: 'Transforming raw datasets into analytical pipelines, statistical visuals, and executive BI dashboards.',
    items: ['Pandas', 'NumPy', 'Power BI', 'Tableau', 'Plotly', 'Matplotlib', 'Seaborn', 'Excel'],
  },
  {
    id: 'db',
    name: 'Databases & Vectors',
    icon: '🗄️',
    description: 'Designing, querying, and indexing relational, NoSQL, and high-dimensional vector stores at scale.',
    items: ['MySQL', 'PostgreSQL', 'MongoDB', 'Oracle DB', 'SQL Server', 'ChromaDB', 'Pinecone', 'Firebase'],
  },
  {
    id: 'fw',
    name: 'Frameworks & APIs',
    icon: '⚡',
    description: 'Full-stack frameworks and RESTful APIs connecting intelligent models to clean interactive interfaces.',
    items: ['FastAPI', 'Flask', 'Django', 'Streamlit', 'React', 'JEE', 'RESTful APIs'],
  },
  {
    id: 'devops',
    name: 'Cloud, Big Data & MLOps',
    icon: '🔧',
    description: 'Version control, experiment tracking, distributed processing, and cloud deployment for production AI.',
    items: ['Git', 'GitHub', 'Docker', 'MLflow', 'ZenML', 'DVC', 'Airflow', 'Apache Spark', 'Apache Hadoop', 'AWS', 'Azure', 'UML'],
  },
];

// ── Complete Mastered Tools Inventory (with proficiency tier) ─
const TOOL_METADATA: Record<string, { tier: ToolTier; level: number }> = {
  // Languages
  Python: { tier: 'Mastery', level: 95 },
  SQL: { tier: 'Mastery', level: 88 },
  Java: { tier: 'Advanced', level: 78 },
  C: { tier: 'Advanced', level: 80 },
  'C++': { tier: 'Working', level: 68 },
  'C#': { tier: 'Advanced', level: 78 },
  '.NET': { tier: 'Working', level: 70 },
  JavaScript: { tier: 'Advanced', level: 78 },
  TypeScript: { tier: 'Advanced', level: 76 },
  HTML5: { tier: 'Advanced', level: 85 },
  CSS3: { tier: 'Advanced', level: 80 },
  VBA: { tier: 'Working', level: 70 },
  // ML
  'Scikit-learn': { tier: 'Mastery', level: 90 },
  XGBoost: { tier: 'Advanced', level: 82 },
  LightGBM: { tier: 'Advanced', level: 78 },
  CatBoost: { tier: 'Advanced', level: 76 },
  'H2O AutoML': { tier: 'Advanced', level: 75 },
  Optuna: { tier: 'Advanced', level: 75 },
  'Ensemble Models': { tier: 'Mastery', level: 88 },
  // DL & CV
  PyTorch: { tier: 'Mastery', level: 86 },
  TensorFlow: { tier: 'Advanced', level: 80 },
  Keras: { tier: 'Advanced', level: 80 },
  CNN: { tier: 'Mastery', level: 88 },
  Transformers: { tier: 'Advanced', level: 84 },
  RNN: { tier: 'Advanced', level: 80 },
  OpenCV: { tier: 'Mastery', level: 86 },
  YOLO: { tier: 'Advanced', level: 84 },
  'U-Net': { tier: 'Advanced', level: 76 },
  DeepLab: { tier: 'Advanced', level: 78 },
  EasyOCR: { tier: 'Advanced', level: 80 },
  MediaPipe: { tier: 'Advanced', level: 76 },
  // GenAI
  LangChain: { tier: 'Mastery', level: 90 },
  LangGraph: { tier: 'Advanced', level: 82 },
  RAG: { tier: 'Mastery', level: 92 },
  'AI Agents': { tier: 'Mastery', level: 90 },
  HuggingFace: { tier: 'Advanced', level: 80 },
  NLTK: { tier: 'Advanced', level: 76 },
  spaCy: { tier: 'Advanced', level: 74 },
  'Fine-tuning': { tier: 'Advanced', level: 78 },
  'Stable Diffusion': { tier: 'Advanced', level: 80 },
  Ollama: { tier: 'Mastery', level: 88 },
  // Data Science & BI
  Pandas: { tier: 'Mastery', level: 96 },
  NumPy: { tier: 'Mastery', level: 95 },
  'Power BI': { tier: 'Advanced', level: 76 },
  Tableau: { tier: 'Advanced', level: 76 },
  Plotly: { tier: 'Advanced', level: 84 },
  Matplotlib: { tier: 'Mastery', level: 90 },
  Seaborn: { tier: 'Mastery', level: 90 },
  Excel: { tier: 'Mastery', level: 88 },
  // Databases
  MySQL: { tier: 'Mastery', level: 85 },
  PostgreSQL: { tier: 'Advanced', level: 76 },
  MongoDB: { tier: 'Advanced', level: 78 },
  'Oracle DB': { tier: 'Advanced', level: 75 },
  'SQL Server': { tier: 'Advanced', level: 75 },
  ChromaDB: { tier: 'Mastery', level: 90 },
  Pinecone: { tier: 'Advanced', level: 82 },
  Firebase: { tier: 'Working', level: 70 },
  // Frameworks
  FastAPI: { tier: 'Mastery', level: 90 },
  Flask: { tier: 'Mastery', level: 88 },
  Django: { tier: 'Advanced', level: 76 },
  Streamlit: { tier: 'Mastery', level: 88 },
  React: { tier: 'Advanced', level: 82 },
  JEE: { tier: 'Working', level: 70 },
  'RESTful APIs': { tier: 'Mastery', level: 90 },
  // Cloud & DevOps
  Git: { tier: 'Mastery', level: 96 },
  GitHub: { tier: 'Mastery', level: 96 },
  Docker: { tier: 'Advanced', level: 80 },
  MLflow: { tier: 'Advanced', level: 78 },
  ZenML: { tier: 'Working', level: 70 },
  DVC: { tier: 'Working', level: 65 },
  Airflow: { tier: 'Working', level: 62 },
  'Apache Spark': { tier: 'Working', level: 65 },
  'Apache Hadoop': { tier: 'Working', level: 62 },
  AWS: { tier: 'Advanced', level: 75 },
  Azure: { tier: 'Advanced', level: 76 },
  UML: { tier: 'Advanced', level: 82 },
};

export const MASTERED_TOOLS: MasteredTool[] = SKILLS.flatMap((cat) =>
  cat.items.map((name) => {
    const meta = TOOL_METADATA[name] ?? { tier: 'Advanced' as ToolTier, level: 75 };
    return {
      name,
      categoryId: cat.id,
      categoryLabel: cat.name,
      tier: meta.tier,
      level: meta.level,
    };
  }),
);

// ── Certifications ───────────────────────────────────────────
export const CERTIFICATIONS: Certification[] = [
  {
    id: 'ibm-ds',
    title: 'IBM Data Science Professional Certificate',
    issuer: 'IBM · Coursera',
    date: '2024',
    verificationLink: 'https://www.coursera.org/account/accomplishments/verify/9FA7AQBB3CFZ',
  },
  {
    id: 'ml-andrew',
    title: 'Machine Learning Specialization',
    issuer: 'DeepLearning.AI & Stanford · Coursera',
    date: 'Nov 2024',
    verificationLink: 'https://www.coursera.org/account/accomplishments/verify/3VXZF58EYKMR',
  },
  {
    id: 'ds-ml-cc',
    title: 'Data Science: Machine Learning Professional',
    issuer: 'Codecademy',
    date: 'May 2024',
    verificationLink: 'https://www.codecademy.com/profiles/HassaneSkikri/certificates/8e9e59de3f924b33ad2371faf667129b',
  },
  {
    id: 'genai-boot',
    title: 'Complete Data Science & Generative AI Bootcamp',
    issuer: 'Udemy',
    date: '2024',
  },
  {
    id: 'gh-found',
    title: 'GitHub Foundations Certification',
    issuer: 'GitHub',
    date: '2024',
  },
  {
    id: 'sql-dc',
    title: 'SQL Associate & Database Querying',
    issuer: 'DataCamp · Codecademy',
    date: 'Mar 2024',
    verificationLink: 'https://www.codecademy.com/profiles/HassaneSkikri/certificates/042a4e5884e3eb6ea1f2a12be6abb851',
  },
  {
    id: 'excel-mq',
    title: 'Excel Skills for Business',
    issuer: 'Macquarie University · Coursera',
    date: 'Apr 2024',
    verificationLink: 'https://www.coursera.org/account/accomplishments/verify/CVL3U8PS8XBE',
  },
  {
    id: 'python-cc',
    title: 'Python 3 Programming Certification',
    issuer: 'Codecademy',
    date: '2024',
    verificationLink: 'https://www.codecademy.com/profiles/HassaneSkikri/certificates/6c152bd262967f8c941c9707ed636bda',
  },
  {
    id: 'cpp-cc',
    title: 'C++ Systems Programming',
    issuer: 'Codecademy',
    date: '2024',
    verificationLink: 'https://www.codecademy.com/profiles/HassaneSkikri/certificates/b74a2390dfc4127fa5d43fe147425ad0',
  },
];

// ── Contact Links ────────────────────────────────────────────
export const CONTACT_LINKS: ContactLink[] = [
  { id: 'email', label: 'Email', value: 'hassaneskikri@gmail.com', href: 'mailto:hassaneskikri@gmail.com', icon: '✉️' },
  { id: 'linkedin', label: 'LinkedIn', value: 'hassane-skikri', href: 'https://linkedin.com/in/hassane-skikri', icon: '🔗' },
  { id: 'github', label: 'GitHub', value: 'SkikriHassane01', href: 'https://github.com/SkikriHassane01', icon: '🐙' },
  { id: 'phone', label: 'Phone', value: '+212 635 607 145', href: 'tel:+212635607145', icon: '📱' },
];

// ── Languages ────────────────────────────────────────────────
export const LANGUAGES = [
  { name: 'Arabic', level: 'Native' },
  { name: 'French', level: 'B2' },
  { name: 'English', level: 'B2' },
] as const;

// ── Stats for About Section ──────────────────────────────────
export const STATS = [
  { num: String(EXPERIENCES.length), label: 'AI & Data Roles' },
  { num: `${ALL_PROJECTS.length}+`, label: 'Shipped Projects' },
  { num: `${MASTERED_TOOLS.length}+`, label: 'Mastered Tools' },
  { num: String(CERTIFICATIONS.length), label: 'Verified Credentials' },
] as const;

// ── Flagship Projects (Pinned Horizontal Track) ──────────────
export const PROJECTS: Project[] = ALL_PROJECTS.filter((p) => p.featured);
