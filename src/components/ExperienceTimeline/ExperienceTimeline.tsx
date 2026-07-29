import React from 'react';
import Timeline3D, { type TimelineEvent } from '../ui/3d-interactive-timeline';
import { EXPERIENCES } from '../../data/portfolio-data';
import { TbBrain, TbSparkles, TbEye, TbChartHistogram, TbHeartbeat } from 'react-icons/tb';
import './ExperienceTimeline.css';

// Custom domain icons for each experience role
const EVENT_ICONS: Record<string, React.ReactNode> = {
  lear: <TbBrain className="text-xl" style={{ color: 'var(--clr-accent)' }} />,
  '3dsf': <TbSparkles className="text-xl" style={{ color: 'var(--clr-accent-2)' }} />,
  technocolabs: <TbEye className="text-xl" style={{ color: 'var(--clr-accent)' }} />,
  capgemini: <TbChartHistogram className="text-xl" style={{ color: 'var(--clr-accent-2)' }} />,
  wws: <TbHeartbeat className="text-xl" style={{ color: 'var(--clr-accent)' }} />,
};

// Curated high-resolution Unsplash technology images per role
const EVENT_IMAGES: Record<string, string> = {
  lear: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
  '3dsf': 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
  technocolabs: 'https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=1200&q=80',
  capgemini: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80',
  wws: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80',
};

const timelineEvents: TimelineEvent[] = EXPERIENCES.map((exp) => ({
  id: exp.id,
  date: exp.period,
  title: exp.role,
  company: exp.company,
  location: exp.location,
  description: exp.bullets[0] || '',
  bullets: exp.bullets,
  techTags: exp.techTags,
  icon: EVENT_ICONS[exp.id],
  image: EVENT_IMAGES[exp.id],
  category: exp.id === 'lear' || exp.id === '3dsf' ? 'PFE' : 'INTERNSHIP',
}));

export const ExperienceTimeline: React.FC = () => {
  return (
    <section className="experience-section" id="experience" data-section="experience">
      <header className="experience-header">
        <p className="chart-label experience-eyebrow">CHART III · EXPERIENCE TIMELINE · 5 ROLES</p>
        <h2 className="experience-title">
          Professional journey, <em>visualized</em>.
        </h2>
        <p className="experience-subtitle">
          An interactive timeline tracking engineering roles, intelligent AI pipelines, and deep learning research.
        </p>
      </header>

      <div className="experience-timeline-wrapper">
        <Timeline3D events={timelineEvents} showImages={true} />
      </div>
    </section>
  );
};

export default ExperienceTimeline;
