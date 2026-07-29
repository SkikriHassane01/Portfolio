// Custom SVG Data-URI Sample Image Generator for Experience Cards

export const generateExperienceImage = (id: string): string => {
  const configs: Record<string, { title: string; color1: string; color2: string; icon: string }> = {
    lear: {
      title: 'RAG & AI Agent Pipeline',
      color1: '#6366f1', // Indigo
      color2: '#10b981', // Emerald
      icon: '🧠',
    },
    '3dsf': {
      title: 'Automated Course Gen System',
      color1: '#8b5cf6', // Violet
      color2: '#38bdf8', // Sky
      icon: '⚡',
    },
    technocolabs: {
      title: 'Virtual Try-On & Stable Diffusion',
      color1: '#f43f5e', // Rose
      color2: '#f59e0b', // Amber
      icon: '👁️',
    },
    capgemini: {
      title: 'Automotive Data Variation Engine',
      color1: '#3b82f6', // Blue
      color2: '#06b6d4', // Cyan
      icon: '📊',
    },
    wws: {
      title: 'Healthcare AI Diagnostic Network',
      color1: '#10b981', // Emerald
      color2: '#14b8a6', // Teal
      icon: '🩺',
    },
  };

  const config = configs[id] || {
    title: 'AI Engineering Project',
    color1: '#6366f1',
    color2: '#8b5cf6',
    icon: '💻',
  };

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" width="100%" height="100%">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0f172a" />
        <stop offset="50%" stop-color="#1e293b" />
        <stop offset="100%" stop-color="#0f172a" />
      </linearGradient>
      <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${config.color1}" />
        <stop offset="100%" stop-color="${config.color2}" />
      </linearGradient>
      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#334155" stroke-width="1" opacity="0.3" />
      </pattern>
    </defs>

    <rect width="800" height="400" fill="url(#bg)" />
    <rect width="800" height="400" fill="url(#grid)" />

    <!-- Ambient glowing spheres -->
    <circle cx="150" cy="120" r="90" fill="${config.color1}" opacity="0.25" filter="blur(40px)" />
    <circle cx="650" cy="280" r="110" fill="${config.color2}" opacity="0.2" filter="blur(50px)" />

    <!-- Network nodes & connection lines -->
    <g stroke="url(#accent)" stroke-width="2" opacity="0.6">
      <line x1="200" y1="200" x2="350" y2="140" />
      <line x1="350" y1="140" x2="500" y2="220" />
      <line x1="500" y1="220" x2="650" y2="150" />
      <line x1="350" y1="140" x2="450" y2="280" />
    </g>

    <circle cx="200" cy="200" r="8" fill="${config.color1}" />
    <circle cx="350" cy="140" r="10" fill="${config.color2}" />
    <circle cx="500" cy="220" r="9" fill="${config.color1}" />
    <circle cx="650" cy="150" r="8" fill="${config.color2}" />
    <circle cx="450" cy="280" r="7" fill="${config.color1}" />

    <!-- Central HUD badge -->
    <rect x="220" y="290" width="360" height="50" rx="25" fill="#1e293b" stroke="url(#accent)" stroke-width="1.5" opacity="0.9" />
    <text x="400" y="322" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-size="16" font-weight="600" letter-spacing="1">
      ${config.icon} ${config.title}
    </text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};
