import React, { useState, useCallback, Suspense, lazy } from 'react';
import { LoadingIntro } from './components/LoadingIntro/LoadingIntro';
import { ThemeToggle } from './components/ThemeToggle/ThemeToggle';
import { Navbar } from './components/Navbar/Navbar';
import { AboutSection } from './components/AboutSection/AboutSection';
import { ExperienceTimeline } from './components/ExperienceTimeline/ExperienceTimeline';
import { SkillsConstellation } from './components/SkillsConstellation/SkillsConstellation';
import { ProjectsShowcase } from './components/ProjectsShowcase/ProjectsShowcase';
import { CertificationsMarquee } from './components/CertificationsMarquee/CertificationsMarquee';
import { ContactFooter } from './components/ContactFooter/ContactFooter';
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

  const { frames, fullyLoaded, progress } = useFramePreloader();

  const handleToggle = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleIntroComplete = useCallback(() => {
    setShowScrubber(true);
  }, []);

  return (
    <div className="app" data-theme={theme}>
      {/* Dynamic Concentric Circle Preloader and Cinematic Reveal Transition */}
      {!showScrubber && (
        <LoadingIntro
          onComplete={handleIntroComplete}
          loadingProgress={progress}
          isReady={fullyLoaded}
        />
      )}

      {/* Theme toggle — always mounted so it's accessible after intro */}
      {showScrubber && (
        <ThemeToggle theme={theme} onToggle={handleToggle} />
      )}

      {/* Scroll-driven canvas scrubber & Full Portfolio Content */}
      {showScrubber && (
        <Suspense fallback={null}>
          <Navbar />
          <main className="app-main">
            <FrameScrubber theme={theme} frames={frames} />
            <AboutSection />
            <ExperienceTimeline />
            <SkillsConstellation />
            <ProjectsShowcase />
            <CertificationsMarquee />
            <ContactFooter />
          </main>
        </Suspense>
      )}
    </div>
  );
}

export default App;


