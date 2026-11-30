import React, { useState, useCallback, Suspense, lazy } from 'react';
import { LoadingIntro } from './components/LoadingIntro/LoadingIntro';
import { ThemeToggle } from './components/ThemeToggle/ThemeToggle';
import { Navbar } from './components/Navbar/Navbar';
import { AboutSection } from './components/AboutSection/AboutSection';
import { ExperienceTimeline } from './components/ExperienceTimeline/ExperienceTimeline';
import { SkillsGrid } from './components/SkillsGrid/SkillsGrid';
import { ProjectsShowcase } from './components/ProjectsShowcase/ProjectsShowcase';
import { CertificationsMarquee } from './components/CertificationsMarquee/CertificationsMarquee';
import { ContactFooter } from './components/ContactFooter/ContactFooter';
import { SkyField } from './components/SkyField/SkyField';
import { PortfolioChatbot } from './components/PortfolioChatbot/PortfolioChatbot';
import { useFramePreloader } from './hooks/useFramePreloader';
import './App.css';

// Lazy load the heavy canvas component — not needed until after intro
const FrameScrubber = lazy(
  () => import('./components/FrameScrubber/FrameScrubber'),
);

type Theme = 'dark' | 'light';

function App(): React.ReactElement {
  const [theme, setTheme] = useState<Theme>('dark');
  const [showScrubber, setShowScrubber] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  const { frames, ready, progress, prioritise } = useFramePreloader('dark');

  // Fix A: Set data-theme on html element so SkyField and body background inherit correctly
  React.useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const handleToggle = useCallback(() => {
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      // Jump the new theme to the front of the download queue, so toggling
      // early in the session doesn't leave the scrub coarse.
      prioritise(next);
      return next;
    });
  }, [prioritise]);

  // Mount the hero the moment the intro STARTS exiting, so the reveal
  // uncovers a painted frame instead of an empty canvas.
  const handleIntroExitStart = useCallback(() => {
    setShowScrubber(true);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

  return (
    <div className="app" data-theme={theme}>
      {/* Dynamic Concentric Circle Preloader and Cinematic Reveal Transition */}
      {!introDone && (
        <LoadingIntro
          onComplete={handleIntroComplete}
          onExitStart={handleIntroExitStart}
          loadingProgress={progress}
          isReady={ready}
        />
      )}

      {/* Theme toggle — always mounted so it's accessible after intro */}
      {showScrubber && (
        <ThemeToggle theme={theme} onToggle={handleToggle} />
      )}

      {/* Scroll-driven canvas scrubber & Full Portfolio Content */}
      {showScrubber && (
        <Suspense fallback={null}>
          {/* The sky the hero establishes, continuing behind every section */}
          <SkyField theme={theme} />
          <Navbar />
          <main className="app-main">
            <FrameScrubber theme={theme} frames={frames} />
            <AboutSection />
            <ExperienceTimeline />
            <SkillsGrid />
            <ProjectsShowcase />
            <CertificationsMarquee />
            <ContactFooter />
          </main>
          <PortfolioChatbot />
        </Suspense>
      )}
    </div>
  );
}

export default App;


