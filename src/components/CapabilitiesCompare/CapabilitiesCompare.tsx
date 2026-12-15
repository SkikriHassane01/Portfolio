import React, { useMemo, useState } from 'react';
import { MASTERED_TOOLS, SKILLS } from '../../data/portfolio-data';
import { SpatialPortrait3D, type SpatialPortraitVariant } from '../SpatialPortrait3D/SpatialPortrait3D';
import './CapabilitiesCompare.css';

const COMPARE_ROWS = [
  {
    label: 'CORE STRENGTH',
    left: '95% MASTERY',
    right: '90% MASTERY',
    isDot: true,
  },
  {
    label: 'PRIMARY ARCHITECTURE',
    left: 'RAG Pipelines, ReAct & Multi-Agent Orchestration',
    right: 'Segmentation (DeepLab/U-Net), YOLO & Stable Diffusion',
    isDot: false,
  },
  {
    label: 'CORE FRAMEWORKS',
    left: 'LangChain, LangGraph, Ollama, HuggingFace, Mistral 7B',
    right: 'PyTorch, TensorFlow, OpenCV, Scikit-learn, XGBoost',
    isDot: false,
  },
  {
    label: 'DATA & VECTOR STORES',
    left: 'ChromaDB, Pinecone, PostgreSQL, Semantic Indexing',
    right: 'Pandas, NumPy, Apache Spark, MySQL, MongoDB, Firebase',
    isDot: false,
  },
  {
    label: 'PRODUCTION DELIVERY',
    left: 'FastAPI, React, Streaming Tool-Calling & Local LLMs',
    right: 'Docker, MLflow, ZenML, DVC, Django, Streamlit, AWS/Azure',
    isDot: false,
  },
  {
    label: 'VERIFIED IMPACT',
    left: 'Lear Corp PFE (18.50/20) Secure Local RAG & ReAct System',
    right: 'Technocolabs Virtual Try-On, Capgemini PTA & ENSA Fez Healthcare AI',
    isDot: false,
  },
];

export const CapabilitiesCompare: React.FC = () => {
  const [selectedDomain, setSelectedDomain] = useState<string>(SKILLS[3].id); // Default to GenAI & LLM
  const activeSkill = SKILLS.find((s) => s.id === selectedDomain) ?? SKILLS[0];
  const domainTools = MASTERED_TOOLS.filter((t) => t.categoryId === activeSkill.id);
  const portraitVariants = useMemo<SpatialPortraitVariant[]>(
    () => [
      {
        id: 'suit',
        label: 'SUIT',
        backdropSrc: `${import.meta.env.BASE_URL}portrait-suit.webp`,
        cutoutSrc: `${import.meta.env.BASE_URL}portrait-suit-cutout.png`,
        alt: 'Skikri Hassane engineering dual track portrait',
        theme: 'obsidian',
        objectPosition: '50% 15%',
      },
    ],
    []
  );

  return (
    <section
      id="pricing"
      className="cap-vs"
      aria-labelledby="cap-vs-title"
      data-section-name="Capabilities"
    >
      <div className="ed-container">
        {/* Top Boxing-Poster VS Header (Exact tovmach.com pricing--n2) */}
        <header className="cap-vs__bill">
          <div className="cap-vs__corner cap-vs__corner--left">
            <h2 id="cap-vs-title" className="cap-vs__side-title ed-display" data-reveal="up">
              GENAI &amp;<br />AGENTS
            </h2>
            <p className="cap-vs__italic ed-serif-italic" data-reveal="fade">
              “LLMs, RAG &amp; autonomous workflows”
            </p>
            <a href="#contact" className="cap-vs__pill ed-mono" data-reveal="fade">
              EXPLORE GENAI TRACK
            </a>
          </div>

          <div className="cap-vs__center">
            <div className="cap-vs__portrait-box" data-reveal="up">
              <SpatialPortrait3D
                variants={portraitVariants}
                maxTilt={11}
                showCorners
                showDepthBadge
              >
                <span className="cap-vs__badge ed-display" aria-hidden="true">VS</span>
              </SpatialPortrait3D>
            </div>
            <div className="cap-vs__caption ed-mono" data-reveal="fade">
              <span>ENGINEER: SKIKRI HASSANE</span>
              <span>{SKILLS.length} DOMAINS · {MASTERED_TOOLS.length}+ MASTERED TOOLS</span>
            </div>
          </div>

          <div className="cap-vs__corner cap-vs__corner--right">
            <div className="cap-vs__side-title is-accent ed-display" data-reveal="up">
              VISION &amp;<br />MLOPS
            </div>
            <p className="cap-vs__italic ed-serif-italic" data-reveal="fade">
              “Deep learning, CV &amp; production APIs”
            </p>
            <a href="#contact" className="cap-vs__pill ed-mono" data-reveal="fade">
              EXPLORE MLOPS TRACK
            </a>
          </div>
        </header>

        {/* Central Precision Ruler Comparison Table */}
        <div className="cap-vs__table" data-reveal-group>
          <div className="cap-vs__table-rule" data-reveal="rule" aria-hidden="true" />
          <div className="cap-vs__table-head" data-reveal="fade">
            <span className="cap-vs__compare-tag ed-mono">COMPARE TRACKS</span>
          </div>

          {COMPARE_ROWS.map((row) => (
            <div key={row.label} className="cap-vs__row" data-reveal="fade">
              <div className={`cap-vs__cell cap-vs__cell--left ${row.isDot ? 'ed-dot is-metric' : ''}`}>
                {row.left}
              </div>

              <div className="cap-vs__spine">
                <span className="cap-vs__ticks is-left" aria-hidden="true" />
                <span className="cap-vs__row-label ed-mono">{row.label}</span>
                <span className="cap-vs__ticks is-right" aria-hidden="true" />
              </div>

              <div className={`cap-vs__cell cap-vs__cell--right ${row.isDot ? 'ed-dot is-metric is-accent' : ''}`}>
                {row.right}
              </div>
            </div>
          ))}
        </div>

        {/* Full 8-Domain / 60+ Mastered Tools Explorer */}
        <div className="cap-tools">
          <div className="cap-tools__head">
            <span className="ed-mono cap-tools__kicker" data-reveal="fade">
              <span className="ed-asterisk" /> COMPLETE TECHNICAL INVENTORY ({MASTERED_TOOLS.length} TOOLS)
            </span>
            <div className="cap-tools__tabs" role="tablist" aria-label="Skill domains" data-reveal="fade">
              {SKILLS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={s.id === activeSkill.id}
                  className={`cap-tools__tab ed-mono ${s.id === activeSkill.id ? 'is-active' : ''}`}
                  onClick={() => setSelectedDomain(s.id)}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>

          <div className="cap-tools__panel" key={activeSkill.id}>
            <div className="cap-tools__desc-col">
              <h3 className="ed-display cap-tools__domain-title">{activeSkill.name}</h3>
              <p className="cap-tools__domain-desc">{activeSkill.description}</p>
            </div>

            <div className="cap-tools__grid">
              {domainTools.map((tool, idx) => (
                <div
                  key={tool.name}
                  className="cap-tool"
                  style={{ '--tool-delay': `${Math.min(idx * 24, 240)}ms` } as React.CSSProperties}
                >
                  <div className="cap-tool__top">
                    <span className="cap-tool__name">{tool.name}</span>
                    <span className="cap-tool__lvl ed-dot">{tool.level}%</span>
                  </div>
                  <div className="cap-tool__bar">
                    <div
                      className="cap-tool__fill"
                      style={{ '--fill-scale': tool.level / 100 } as React.CSSProperties}
                    />
                  </div>
                  <span className="cap-tool__tier ed-mono">{tool.tier}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
