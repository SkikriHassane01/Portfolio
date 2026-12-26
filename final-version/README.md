# Skikri Hassane — AI & Machine Learning Portfolio (Final Version)

> **Live Demo:** **[https://skikrihassane01.github.io/Hassane_Portfolio_With_Chatbot/](https://skikrihassane01.github.io/Hassane_Portfolio_With_Chatbot/)**

<div align="center">
  <a href="https://skikrihassane01.github.io/Hassane_Portfolio_With_Chatbot/">
    <img src="../assets/final-preview.png" alt="Skikri Hassane — Final Version Portfolio Preview" width="880" />
  </a>
</div>

An immersive, scroll-driven portfolio built with React 19, TypeScript, Vite, GSAP, and Lenis — uniting all projects, technical tools, verified credentials, and an interactive AI Portfolio Copilot in one place.

---

## Key Features

- **Cinematic Preloader & 3D Scroll Scrubber**: Fibonacci particle sphere intro and a dual-theme (Dark/Light) HTML5 Canvas frame scrubber mapped seamlessly to scroll progress.
- **About & 3D Interactive Timeline**: 3D-tilting portrait bento section and an interactive timeline covering 5 AI & Data engineering roles (Lear Corporation, 3D Smart Factory, Technocolabs, Capgemini, World Wise Solutions).
- **Technical Toolkit (8 Domains · 76+ Mastered Tools)**: Orbital wave visualizer carousel paired with a searchable, filterable Full Tool Matrix showing proficiency tiers and real usage across roles and projects.
- **Flagship Showcase + Complete Project Archive (70 Projects)**: Pinned horizontal GSAP case-study track followed by a searchable, categorized archive with sorting, pagination, and detailed project modals.
- **Verified Credentials Archive**: Counter-scrolling photographic plate marquee with direct verification links to Coursera and Codecademy credentials.
- **Skikri Copilot (Hybrid AI Assistant)**: Built-in portfolio assistant running instantaneously client-side with an automatic **Gemini 2.5 Flash** API fallback for complex, comparative, or multilingual questions (`Ctrl/Cmd + K`).
- **Live Contact Portal**: Direct submission via Web3Forms / FormSubmit fallback, one-click email copy, and CV download.

---

## Environment Variables (Optional)

Copy `.env.example` to `.env.local` for local customization, or add repository secrets in GitHub Settings (`Settings → Secrets and variables → Actions`):

- `VITE_WEB3FORMS_KEY` — Web3Forms access key for the contact form
- `VITE_GEMINI_API_KEY` — Google Gemini API key enabling Gemini 2.5 Flash fallback in Skikri Copilot (visitors can also supply their own key via the in-chat settings gear)

---

## Technology Stack

- **Framework**: React 19 + TypeScript
- **Bundler**: Vite 8
- **Animation**: GSAP + ScrollTrigger, Lenis, Framer Motion
- **Styling**: Custom CSS design system (`Observation` dark/light tokens)

---

## Local Development

```bash
git clone https://github.com/SkikriHassane01/Hassane_Portfolio_With_Chatbot.git
cd Hassane_Portfolio_With_Chatbot/final-version
npm install
npm run dev
```

Build & lint:

```bash
npm run build
npm run lint
```
