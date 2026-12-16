import React, { useState, useCallback, useEffect, Suspense, lazy } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PixelLoader } from './components/PixelLoader/PixelLoader';
import { HudNavbar } from './components/HudNavbar/HudNavbar';
import { RoomHero } from './components/RoomHero/RoomHero';
import { ExperienceDeck } from './components/ExperienceDeck/ExperienceDeck';
import { ImpactPaperBand } from './components/ImpactPaperBand/ImpactPaperBand';
import { SelectedWork } from './components/SelectedWork/SelectedWork';
import { CapabilitiesCompare } from './components/CapabilitiesCompare/CapabilitiesCompare';
import { ProcessLaunch } from './components/ProcessLaunch/ProcessLaunch';
import { RecognitionWall } from './components/RecognitionWall/RecognitionWall';
import { ContactSection } from './components/ContactSection/ContactSection';
import { EditorialFooter } from './components/EditorialFooter/EditorialFooter';
import { useEditorialReveals } from './hooks/useEditorialReveals';
import './App.css';

gsap.registerPlugin(ScrollTrigger);

// Lazy-load AI Copilot off the critical render path for instant first paint
const PortfolioChatbot = lazy(() =>
  import('./components/PortfolioChatbot/PortfolioChatbot').then((m) => ({
    default: m.PortfolioChatbot,
  }))
);

type Theme = 'dark' | 'light';

function App(): React.ReactElement {
  const [theme, setTheme] = useState<Theme>('dark');
  const [loaderDone, setLoaderDone] = useState(false);

  // Global declarative GSAP clip-path & transform reveals across sections 02–09
  useEditorialReveals(loaderDone);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Butter-smooth 60fps Lenis scrolling synced with GSAP ScrollTrigger
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleLoaderDone = useCallback(() => {
    setLoaderDone(true);
  }, []);

  return (
    <div className="app" data-theme={theme}>
      {!loaderDone && <PixelLoader onDone={handleLoaderDone} />}

      <HudNavbar theme={theme} onToggleTheme={handleToggleTheme} />

      <main className="app-main">
        <RoomHero />
        <ExperienceDeck />
        <ImpactPaperBand />
        <SelectedWork />
        <CapabilitiesCompare />
        <ProcessLaunch />
        <RecognitionWall />
        <ContactSection />
      </main>

      <EditorialFooter />

      <Suspense fallback={null}>
        <PortfolioChatbot />
      </Suspense>
    </div>
  );
}

export default App;
