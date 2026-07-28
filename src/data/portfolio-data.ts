// ─── Portfolio Data ──────────────────────────────────────────
// All CV-extracted content as typed TypeScript constants.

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
  icon: string; // emoji
  description: string;
  items: string[];
}

export interface Certification {
  id: string;
  title: string;
  issuer: string;
}

export interface ContactLink {
  id: string;
  label: string;
  value: string;
  href: string;
  icon: string; // emoji
}

// ── Personal ─────────────────────────────────────────────────
export const PERSONAL = {
  name: 'Skikri Hassane',
  title: 'Computer Science Engineering Student — AI & Machine Learning',
  email: 'hassaneskikri@gmail.com',
  phone: '+212 635 607 145',
  linkedin: 'linkedin.com/in/hassane-skikri',
  github: 'github.com/SkikriHassane01',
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
    techTags: ['RAG', 'ReAct Agent', 'FastAPI', 'ChromaDB', 'Mistral 7B', 'React'],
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

// ── Skills ───────────────────────────────────────────────────
export const SKILLS: SkillCategory[] = [
  { id: 'lang', name: 'Languages', icon: '💻', description: 'Core languages for building reliable, production-grade software — from scripting to structured data.', items: ['Python', 'Java', 'SQL'] },
  { id: 'ml', name: 'Machine Learning', icon: '🧠', description: 'Classical algorithms and ensemble techniques for prediction, classification, and pattern discovery.', items: ['Supervised & Unsupervised Learning', 'Ensemble Models', 'Scikit-learn'] },
  { id: 'dl', name: 'Deep Learning & CV', icon: '👁️', description: 'Neural architectures and vision pipelines for image understanding and real-time detection.', items: ['PyTorch', 'TensorFlow', 'CNN', 'Transformers', 'RNN', 'OpenCV', 'YOLO', 'U-Net'] },
  { id: 'genai', name: 'Generative AI & LLM', icon: '✨', description: 'LLM pipelines, retrieval-augmented generation, and autonomous agents built on modern transformer stacks.', items: ['Transformer Architectures', 'Fine-tuning', 'RAG', 'LangChain', 'LangGraph', 'AI Agents'] },
  { id: 'viz', name: 'Data Visualization', icon: '📊', description: 'Turning raw numbers into clear, decision-ready dashboards, interactive plots, and reports.', items: ['Power BI', 'Tableau', 'Excel', 'VBA', 'Matplotlib', 'Seaborn', 'Plotly'] },
  { id: 'db', name: 'Databases', icon: '🗄️', description: 'Designing, querying, and maintaining relational and vector data stores at scale.', items: ['MySQL', 'Oracle DB', 'SQL Server', 'ChromaDB', 'Pinecone'] },
  { id: 'fw', name: 'Frameworks & APIs', icon: '⚡', description: 'Full-stack frameworks and RESTful APIs connecting intelligent models to usable interfaces.', items: ['FastAPI', 'Flask', 'Django', 'Streamlit', 'React', 'RESTful APIs'] },
  { id: 'devops', name: 'Tools & DevOps', icon: '🔧', description: 'Version control, containerization, and cloud infrastructure for deploying production AI.', items: ['Git', 'Docker', 'MLFlow', 'AWS', 'Azure'] },
];

// ── Certifications ───────────────────────────────────────────
export const CERTIFICATIONS: Certification[] = [
  { id: 'ibm-ds', title: 'IBM Data Science Professional Certificate', issuer: 'Coursera' },
  { id: 'ml-andrew', title: 'Machine Learning Specialization', issuer: 'Andrew Ng · Coursera' },
  { id: 'ds-ml-cc', title: 'Data Science & ML Professional', issuer: 'Codecademy' },
  { id: 'genai-boot', title: 'Complete Data Science & Generative AI Bootcamp', issuer: 'Udemy' },
  { id: 'gh-found', title: 'GitHub Foundations Certification', issuer: 'GitHub' },
  { id: 'sql-dc', title: 'SQL Associate', issuer: 'DataCamp' },
  { id: 'excel-mq', title: 'Excel for Business', issuer: 'Macquarie University' },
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
  { num: '5+', label: 'Professional Internships' },
  { num: '7', label: 'Industry Certifications' },
  { num: '3', label: 'Languages Spoken' },
] as const;

export interface Project {
  id: string;
  title: string;
  desc: string;
  link: string;
  company: string;
  isPrivate: boolean;
  techTags: string[];
}

// ── Projects with Improved Professional Titles ───────────────
export const PROJECTS: Project[] = [
  {
    id: 'pfe-lear',
    title: 'AI-Driven Enterprise Data Analytics Agent',
    company: 'Lear Corporation',
    desc: 'An intelligent RAG application and ReAct AI Agent developed to enable natural language querying, automated statistical analysis, and dynamic visualization over complex production datasets using a local Mistral-7B model, FastAPI, ChromaDB, and React.',
    link: '#',
    isPrivate: true,
    techTags: ['FastAPI', 'ChromaDB', 'Mistral-7B', 'RAG', 'AI Agent', 'React'],
  },
  {
    id: 'virtual-tryon',
    title: 'Deep Learning Virtual Fashion Fitting System',
    company: 'Technocolabs',
    desc: 'A virtual try-on system that combines DeepLab human body segmentation with Stable Diffusion for text-to-image garment generation, served via a clean web interface.',
    link: 'https://github.com/SkikriHassane01/Deep-Learning-Driven-Virtual-Fashion-Fitting-Final',
    isPrivate: false,
    techTags: ['Stable Diffusion', 'DeepLab', 'Computer Vision', 'Django', 'React'],
  },
  {
    id: 'neat-flappy',
    title: 'Autonomous Game Mastery via NeuroEvolution (NEAT)',
    company: 'Personal Project',
    desc: 'An implementation of the NEAT evolutionary algorithm to train artificial neural networks to autonomously master gameplay mechanics in real-time.',
    link: 'https://github.com/SkikriHassane01/Flappy-Bird-AI-with-NEAT',
    isPrivate: false,
    techTags: ['NEAT', 'Neural Networks', 'AI', 'Python', 'NeuroEvolution'],
  },
  {
    id: 'healthcare-ai',
    title: 'Automated Healthcare AI Diagnostics Network',
    company: 'World Wise Solutions',
    desc: 'An end-to-end medical prediction network integrating six machine learning architectures to provide multi-disease diagnosis paired with a history tracking module.',
    link: 'https://github.com/SkikriHassane01/Healthcare-AI-Diagnostic-System',
    isPrivate: false,
    techTags: ['Machine Learning', 'Flask', 'React', 'Docker', 'Healthcare AI'],
  },
  {
    id: 'spring-detection',
    title: 'Automotive Mechanical Variation Detection Engine',
    company: 'Capgemini',
    desc: 'A high-performance data analysis tool engineered utilizing Streamlit to parse, compare, and isolate mechanical variation patterns in production line records.',
    link: 'https://github.com/SkikriHassane01/Spring-Change-Detection-Application',
    isPrivate: false,
    techTags: ['Python', 'Streamlit', 'Data Analysis', 'Pandas', 'Automotive AI'],
  },
  {
    id: 'portfolio-chatbot',
    title: 'Personal Portfolio with Local AI Copilot',
    company: 'Personal Project',
    desc: 'A custom-designed minimalist professional portfolio equipped with an interactive AI agent running locally to act as a responsive digital assistant for profile queries.',
    link: 'https://github.com/SkikriHassane01/Hassane_Portfolio_With_Chatbot',
    isPrivate: false,
    techTags: ['React', 'AI Agent', 'Local LLM', 'Tailwind', 'Vite'],
  },
];

