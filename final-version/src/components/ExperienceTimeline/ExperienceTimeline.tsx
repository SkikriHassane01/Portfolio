import React from 'react';
import Timeline3D, { type TimelineEvent } from '../ui/3d-interactive-timeline';
import { EXPERIENCES } from '../../data/portfolio-data';
import { TbBrain, TbSparkles, TbEye, TbChartHistogram, TbHeartbeat } from 'react-icons/tb';
import learImage from '../../assets/experiences/lear-corporation.jpeg';
import smartFactoryImage from '../../assets/experiences/3d-smart-factory.jpeg';
import technocolabsImage from '../../assets/experiences/technocolabs.jpeg';
import capgeminiImage from '../../assets/experiences/capgemini.jpeg';
import worldWiseSolutionsImage from '../../assets/experiences/world-wise-solutions.jpeg';
import './ExperienceTimeline.css';

// Custom domain icons for each experience role
const EVENT_ICONS: Record<string, React.ReactNode> = {
  lear: <TbBrain size={20} style={{ color: 'var(--clr-accent)' }} />,
  '3dsf': <TbSparkles size={20} style={{ color: 'var(--clr-accent-2)' }} />,
  technocolabs: <TbEye size={20} style={{ color: 'var(--clr-accent)' }} />,
  capgemini: <TbChartHistogram size={20} style={{ color: 'var(--clr-accent-2)' }} />,
  wws: <TbHeartbeat size={20} style={{ color: 'var(--clr-accent)' }} />,
};

// Company/role imagery per experience, stored under src/assets/experiences
const EVENT_IMAGES: Record<string, string> = {
  lear: learImage,
  '3dsf': smartFactoryImage,
  technocolabs: technocolabsImage,
  capgemini: capgeminiImage,
  wws: worldWiseSolutionsImage,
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
