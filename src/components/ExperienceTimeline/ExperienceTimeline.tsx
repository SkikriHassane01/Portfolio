import React from 'react';
import Timeline3D, { type TimelineEvent } from '../ui/3d-interactive-timeline';
import { EXPERIENCES } from '../../data/portfolio-data';
import { TbBrain, TbSparkles, TbEye, TbChartHistogram, TbHeartbeat } from 'react-icons/tb';
import './ExperienceTimeline.css';

// Unsplash stock image mappings for each experience domain
const EVENT_IMAGES: Record<string, string> = {
  lear: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
  '3dsf': 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
  technocolabs: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1200&q=80',
  capgemini: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80',
  wws: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80',
};

// Icons per role domain
const EVENT_ICONS: Record<string, React.ReactNode> = {
  lear: <TbBrain className="text-white text-xl" />,
  '3dsf': <TbSparkles className="text-white text-xl" />,
  technocolabs: <TbEye className="text-white text-xl" />,
  capgemini: <TbChartHistogram className="text-white text-xl" />,
  wws: <TbHeartbeat className="text-white text-xl" />,
};

// Color accents per role
const EVENT_COLORS: Record<string, string> = {
  lear: 'amber',
  '3dsf': 'indigo',
  technocolabs: 'violet',
  capgemini: 'blue',
  wws: 'emerald',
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
  image: EVENT_IMAGES[exp.id],
  icon: EVENT_ICONS[exp.id],
  category: exp.id === 'lear' || exp.id === '3dsf' ? 'PFE' : 'Internship',
  color: EVENT_COLORS[exp.id],
}));

export const ExperienceTimeline: React.FC = () => {
  return (
    <section className="experience-section" id="experience" data-section="experience">
      <header className="experience-header">
        <p className="chart-label experience-eyebrow">CHART III · EXPERIENCE TIMELINE · 5 ROLES</p>
        <h2 className="experience-title">
          Professional journey, <em>interactive 3D</em>.
        </h2>
        <p className="experience-subtitle">
          Scroll through internships and engineering roles in a dynamic perspective timeline.
        </p>
      </header>

      <div className="experience-timeline-wrapper">
        <Timeline3D
          events={timelineEvents}
          backgroundColor="bg-transparent"
          primaryColor="bg-amber-600"
          secondaryColor="bg-indigo-600"
          accentColor="bg-amber-500"
          showImages={true}
        />
      </div>
    </section>
  );
};

export default ExperienceTimeline;
