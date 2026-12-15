import React from 'react';
import { EDUCATION, PERSONAL, STATS } from '../../data/portfolio-data';
import './ImpactPaperBand.css';

const PROOF_CARDS = [
  {
    score: '18.5',
    tag: 'PFE DISTINCTION · LEAR CORP',
    quote:
      'Engineered an on-premise RAG & ReAct AI agent over production Excel datasets using Mistral 7B (Ollama), FastAPI, ChromaDB, and React — awarded 18.50/20.',
    author: 'PFE · Feb – Jul 2026 · Meknes, MA',
  },
  {
    score: '5.0',
    tag: 'COMPUTER VISION · TECHNOCOLABS',
    quote:
      'Built an end-to-end virtual fashion try-on Django app uniting DeepLab semantic segmentation with Stable Diffusion garment synthesis.',
    author: 'Deep Learning Internship · Aug – Oct 2025',
  },
  {
    score: '5.0',
    tag: 'AUTOMOTIVE DATA · CAPGEMINI',
    quote:
      'Delivered an automated specification-variation detector and interactive Streamlit PTA comparison platform for industrial automotive datasets.',
    author: 'Data Analysis Internship · Jun – Jul 2025 · Fez',
  },
  {
    score: '5.0',
    tag: 'HEALTHCARE AI · ENSA FEZ',
    quote:
      'Built a 6-model Scikit-learn multi-pathology clinical diagnostic prototype paired with structured patient diagnostic history tracking.',
    author: `${EDUCATION[0].institution} · Jul – Oct 2024`,
  },
];

const TORN_PATH =
  'M0,22 L0,10 L28,16 L54,6 L82,14 L112,4 L144,15 L178,7 L212,17 L248,5 L286,14 L322,6 L360,16 L398,5 L436,15 L474,7 L512,16 L552,4 L590,15 L630,7 L670,17 L710,6 L750,14 L790,5 L830,16 L872,7 L912,15 L954,6 L996,17 L1038,5 L1080,14 L1122,7 L1164,16 L1200,8 L1200,22 Z';

export const ImpactPaperBand: React.FC = () => {
  return (
    <section
      id="reviews"
      className="paper-band"
      aria-labelledby="reviews-title"
      data-section-name="Track Record"
    >
      {/* Top Torn Paper Edge */}
      <div className="torn-edge torn-edge--top" aria-hidden="true">
        <svg viewBox="0 0 1200 22" preserveAspectRatio="none">
          <path d={TORN_PATH} fill="#EEEDE8" />
        </svg>
      </div>

      <div className="paper-band__body">
        <div className="ed-container">
          <header className="paper-band__head">
            <div>
              <h2 id="reviews-title" className="paper-band__title ed-display" data-reveal="up">
                ENGINEERING TRACK RECORD
              </h2>
              <p className="paper-band__sub ed-mono" data-reveal="fade">
                {STATS.map((s) => `${s.num} ${s.label.toUpperCase()}`).join(' · ')}
              </p>
            </div>

            <div className="paper-band__links" data-reveal="fade">
              <a
                href={`${import.meta.env.BASE_URL}Skikri_Hassane_CV.pdf`}
                target="_blank"
                rel="noreferrer"
                className="paper-band__link ed-mono"
              >
                Download CV ↗
              </a>
              <a
                href={PERSONAL.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="paper-band__link ed-mono"
              >
                LinkedIn Profile ↗
              </a>
            </div>
          </header>

          <div className="paper-band__panel">
            <div className="paper-band__panel-bar" data-reveal="across">
              <div className="paper-band__panel-title">
                <strong>Skikri Hassane — Verified Engineering Highlights</strong>
                <span className="paper-band__rating">
                  <span className="paper-band__score">5.0</span>
                  <span className="paper-band__stars" aria-hidden="true">★★★★★</span>
                  <span className="paper-band__count">ENSA Fez · 4 Roles · 9 Certs</span>
                </span>
              </div>
              <span className="ed-mono paper-band__badge">PRODUCTION VERIFIED</span>
            </div>

            <div className="paper-band__cards" data-reveal-group>
              {PROOF_CARDS.map((card, i) => (
                <article key={i} className="paper-card" data-reveal="up">
                  <div className="paper-card__top">
                    <span className="paper-card__num">{card.score}</span>
                    <span className="paper-card__stars" aria-hidden="true">★★★★★</span>
                  </div>
                  <div className="paper-card__tag ed-mono">{card.tag}</div>
                  <p className="paper-card__quote">“{card.quote}”</p>
                  <div className="paper-card__foot">
                    <span className="paper-card__author">{card.author}</span>
                    <span className="paper-card__verified">✓ Verified Milestone</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Torn Paper Edge */}
      <div className="torn-edge torn-edge--bottom" aria-hidden="true">
        <svg viewBox="0 0 1200 22" preserveAspectRatio="none">
          <path d={TORN_PATH} fill="#EEEDE8" transform="scale(1, -1) translate(0, -22)" />
        </svg>
      </div>
    </section>
  );
};
