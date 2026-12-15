import React, { useMemo, useState } from 'react';
import { PERSONAL } from '../../data/portfolio-data';
import { SpatialPortrait3D, type SpatialPortraitVariant } from '../SpatialPortrait3D/SpatialPortrait3D';
import './ContactSection.css';

type EngagementType = 'FULL-TIME' | 'PFE / INTERN' | 'FREELANCE';

const ENGAGEMENTS: { id: EngagementType; sub: string }[] = [
  { id: 'FULL-TIME', sub: 'AI / ML Engineer' },
  { id: 'PFE / INTERN', sub: 'Research & Prod' },
  { id: 'FREELANCE', sub: 'RAG / Agents / CV' },
];

export const ContactSection: React.FC = () => {
  const [name, setName] = useState('');
  const [org, setOrg] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [engagement, setEngagement] = useState<EngagementType | ''>('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const filledCount = useMemo(() => {
    let n = 0;
    if (name.trim()) n++;
    if (org.trim()) n++;
    if (email.trim()) n++;
    if (location.trim()) n++;
    if (engagement) n++;
    if (message.trim()) n++;
    return n;
  }, [name, org, email, location, engagement, message]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(
      `[Portfolio Brief · ${engagement || 'Inquiry'}] from ${name || 'Visitor'}`
    );
    const body = encodeURIComponent(
      `Name: ${name}\nOrganization: ${org}\nEmail: ${email}\nLocation: ${location}\nEngagement: ${engagement}\n\nMessage:\n${message}`
    );
    window.location.href = `mailto:${PERSONAL.email}?subject=${subject}&body=${body}`;
    setSent(true);
    window.setTimeout(() => setSent(false), 4000);
  };

  const openCopilot = () => {
    const fab = document.querySelector<HTMLButtonElement>('.chatbot-fab');
    if (fab) fab.click();
  };

  const portraitVariants = useMemo<SpatialPortraitVariant[]>(
    () => [
      {
        id: 'suit',
        label: '01 · SUIT',
        backdropSrc: `${import.meta.env.BASE_URL}portrait-suit.webp`,
        cutoutSrc: `${import.meta.env.BASE_URL}portrait-suit-cutout.png`,
        alt: 'Skikri Hassane executive suit portrait',
        theme: 'obsidian',
        objectPosition: '50% 15%',
      },
      {
        id: 'grad',
        label: '02 · GRAD',
        backdropSrc: `${import.meta.env.BASE_URL}portrait-grad-studio.webp`,
        cutoutSrc: `${import.meta.env.BASE_URL}portrait-cutout.png`,
        alt: 'Skikri Hassane ENSA Fez 2026 graduation portrait on studio white background',
        theme: 'studio-white',
        objectPosition: '50% 18%',
      },
    ],
    []
  );

  return (
    <section
      id="contact"
      className="contact-ed"
      aria-labelledby="contact-ed-title"
      data-section-name="Contact"
    >
      <div className="ed-container">
        {/* Colossal Editorial Heading (Exact tovmach.com contact--layered) */}
        <header className="contact-ed__head">
          <h2 id="contact-ed-title" className="contact-ed__giant ed-display" data-reveal="up">
            DROP ME A LINE <span className="ed-asterisk" />
          </h2>
        </header>

        <div className="contact-ed__grid">
          {/* Left Editorial Portrait / AI Copilot Card */}
          <aside className="contact-card">
            <div className="contact-card__frame" data-reveal="up">
              <SpatialPortrait3D
                variants={portraitVariants}
                initialVariantId="suit"
                maxTilt={12}
                showCorners
                showModeToggle
              >
                <span className="contact-card__badge ed-mono">AI COPILOT PRESENTATION</span>
                <button
                  type="button"
                  className="contact-card__play"
                  onClick={openCopilot}
                  aria-label="Launch Hassane AI Copilot"
                  title="Ask my AI Copilot anything"
                >
                  ▶
                </button>
                <button
                  type="button"
                  className="contact-card__press ed-mono"
                  onClick={openCopilot}
                >
                  ASK AI COPILOT
                </button>
              </SpatialPortrait3D>
            </div>

            <div className="contact-card__foot ed-mono" data-reveal="fade">
              <span>FIG. 1 · SKIKRI HASSANE, AI &amp; ML ENGINEER</span>
              <a href={PERSONAL.githubUrl} target="_blank" rel="noreferrer">
                GITHUB PROFILE ↗
              </a>
            </div>
          </aside>

          {/* Right: THE BRIEF · SIX LINES */}
          <form className="contact-brief" onSubmit={handleSubmit} data-reveal-group>
            <div className="contact-brief__bar" data-reveal="fade">
              <span className="ed-mono">THE BRIEF · SIX LINES</span>
              <span className="contact-brief__count ed-mono">
                <span className="ed-dot is-accent">0{filledCount}/06</span> FILLED
              </span>
            </div>
            <div className="contact-brief__rule" data-reveal="rule" aria-hidden="true" />

            <label className="brief-row" data-reveal="fade">
              <span className="brief-row__idx ed-dot">01</span>
              <span className="brief-row__label ed-mono">NAME</span>
              <input
                type="text"
                className="brief-row__input"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>

            <label className="brief-row" data-reveal="fade">
              <span className="brief-row__idx ed-dot">02</span>
              <span className="brief-row__label ed-mono">COMPANY</span>
              <input
                type="text"
                className="brief-row__input"
                placeholder="Your team or organization"
                value={org}
                onChange={(e) => setOrg(e.target.value)}
              />
            </label>

            <label className="brief-row" data-reveal="fade">
              <span className="brief-row__idx ed-dot">03</span>
              <span className="brief-row__label ed-mono">EMAIL</span>
              <input
                type="email"
                className="brief-row__input"
                placeholder="Your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label className="brief-row" data-reveal="fade">
              <span className="brief-row__idx ed-dot">04</span>
              <span className="brief-row__label ed-mono">BASED IN</span>
              <input
                type="text"
                className="brief-row__input"
                placeholder="Where are you based?"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </label>

            <div className="brief-row brief-row--choices" data-reveal="fade">
              <span className="brief-row__idx ed-dot">05</span>
              <span className="brief-row__label ed-mono">TRACK</span>
              <div className="brief-choices">
                {ENGAGEMENTS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`brief-choice ${engagement === opt.id ? 'is-selected' : ''}`}
                    onClick={() => setEngagement(opt.id)}
                  >
                    <strong className="ed-display">{opt.id}</strong>
                    <span className="ed-mono">{opt.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            <label className="brief-row brief-row--msg" data-reveal="fade">
              <span className="brief-row__idx ed-dot">06</span>
              <span className="brief-row__label ed-mono">MESSAGE</span>
              <textarea
                rows={3}
                className="brief-row__input brief-row__textarea"
                placeholder="Tell me about the role, system, or AI challenge..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </label>

            <div className="contact-brief__ctas" data-reveal="up">
              <button type="submit" className="brief-cta brief-cta--gold ed-display">
                <span>{sent ? 'OPENING EMAIL CLIENT...' : 'SEND BRIEF'}</span>
                <span aria-hidden="true">↗</span>
              </button>

              <a
                href={`${import.meta.env.BASE_URL}Skikri_Hassane_CV.pdf`}
                target="_blank"
                rel="noreferrer"
                className="brief-cta brief-cta--paper ed-display"
              >
                <span>DOWNLOAD CV</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};
