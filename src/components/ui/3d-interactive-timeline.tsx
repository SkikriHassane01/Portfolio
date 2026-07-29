import React, { useState, useEffect, useRef } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { useInView } from 'react-intersection-observer';

export interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  icon?: React.ReactNode;
  image?: string;
  category?: string;
  color?: string;
  link?: {
    url: string;
    text: string;
  };
  company?: string;
  location?: string;
  bullets?: string[];
  techTags?: string[];
}

interface Timeline3DProps {
  events: TimelineEvent[];
  backgroundColor?: string;
  showImages?: boolean;
  className?: string;
}

interface TimelineItemProps {
  event: TimelineEvent;
  index: number;
  mousePosition: { x: number; y: number };
  showImages: boolean;
  activeEvent: string | null;
  setActiveEvent: React.Dispatch<React.SetStateAction<string | null>>;
}

const TimelineItem: React.FC<TimelineItemProps> = ({
  event,
  index,
  mousePosition,
  showImages,
  activeEvent,
  setActiveEvent,
}) => {
  const [ref, inView] = useInView({
    threshold: 0.15,
    triggerOnce: false,
  });
  const controls = useAnimation();

  useEffect(() => {
    if (inView) {
      controls.start('visible');
    }
  }, [controls, inView]);

  const isEven = index % 2 === 0;

  return (
    <motion.div
      key={event.id}
      ref={ref}
      className={`relative mb-12 md:mb-20 ${isEven ? 'md:ml-auto' : 'md:mr-auto'} md:w-1/2 flex ${
        isEven ? 'md:justify-start' : 'md:justify-end'
      }`}
      initial="hidden"
      animate={controls}
      variants={{
        hidden: {
          opacity: 0,
          x: isEven ? 40 : -40,
          y: 20,
        },
        visible: {
          opacity: 1,
          x: 0,
          y: 0,
          transition: {
            duration: 0.6,
            ease: 'easeOut',
          },
        },
      }}
    >
      {/* Timeline central node pin */}
      <div
        className={`absolute left-1/2 md:left-auto ${
          isEven ? 'md:-left-5' : 'md:-right-5'
        } top-6 transform -translate-x-1/2 md:translate-x-0 z-20`}
      >
        <motion.div
          className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer timeline-node-pin"
          whileHover={{ scale: 1.15 }}
          onClick={() => setActiveEvent(activeEvent === event.id ? null : event.id)}
          animate={{
            boxShadow:
              activeEvent === event.id
                ? '0 0 25px rgba(197, 168, 128, 0.8), 0 0 10px rgba(168, 192, 232, 0.5)'
                : '0 0 12px rgba(197, 168, 128, 0.25)',
          }}
          transition={{
            duration: 0.3,
          }}
        >
          {event.icon || (
            <span className="font-mono text-xs font-bold text-[var(--clr-accent)]">
              {String(index + 1).padStart(2, '0')}
            </span>
          )}
        </motion.div>
      </div>

      {/* Content card */}
      <motion.div
        className={`relative z-10 timeline-glass-card rounded-2xl overflow-hidden w-full md:w-[calc(100%-2.5rem)] ${
          isEven ? 'md:ml-8' : 'md:mr-8'
        }`}
        whileHover={{
          y: -4,
          transition: { duration: 0.25 },
        }}
        style={{
          transformStyle: 'preserve-3d',
          transform: `perspective(1000px) rotateY(${
            mousePosition.x * (isEven ? -2 : 2)
          }deg) rotateX(${mousePosition.y * -2}deg)`,
        }}
        onMouseEnter={() => setActiveEvent(event.id)}
        onMouseLeave={() => setActiveEvent(null)}
      >
        {showImages && event.image && (
          <div className="relative h-44 sm:h-48 overflow-hidden border-b border-[var(--clr-border)]">
            <motion.img
              src={event.image}
              alt={event.title}
              className="w-full h-full object-cover"
              initial={{ scale: 1.1 }}
              animate={{
                scale: activeEvent === event.id ? 1.05 : 1,
              }}
              transition={{ duration: 0.5 }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--clr-bg)] via-transparent to-transparent opacity-90" />
            {event.category && (
              <div className="absolute top-3 right-3 z-10">
                <span className="bg-emerald-500/90 backdrop-blur-md text-white font-mono text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-lg border border-emerald-400/30">
                  {event.category}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="p-6 md:p-7">
          {/* Top metadata bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="timeline-date-badge font-mono text-xs font-medium">
              {event.date}
            </span>

            {event.category && (
              <span className="timeline-category-tag font-mono text-[10px] uppercase tracking-wider">
                {event.category}
              </span>
            )}
          </div>

          {/* Company & Role titles */}
          {event.company && (
            <h4 className="text-sm font-mono text-[var(--clr-accent-2)] font-semibold mb-1 tracking-wide">
              {event.company}
            </h4>
          )}

          <h3 className="text-xl md:text-2xl font-display text-[var(--clr-text)] font-medium mb-2 leading-snug">
            {event.title}
          </h3>

          {event.location && (
            <p className="text-xs font-mono text-[var(--clr-text-dim)] opacity-70 mb-4">
              📍 {event.location}
            </p>
          )}

          {/* Description & bullet details */}
          {event.bullets && event.bullets.length > 0 ? (
            <ul className="space-y-2 mt-3 pt-3 border-t border-[var(--clr-border)]">
              {event.bullets.map((bullet, bi) => (
                <li key={bi} className="text-xs md:text-sm text-[var(--clr-text-dim)] leading-relaxed flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--clr-accent)] mt-1.5 shrink-0 opacity-80" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs md:text-sm text-[var(--clr-text-dim)] leading-relaxed mt-2">
              {event.description}
            </p>
          )}

          {/* Tech tags */}
          {event.techTags && event.techTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-5 pt-3 border-t border-[var(--clr-border)]">
              {event.techTags.map((tag) => (
                <span
                  key={tag}
                  className="timeline-tech-chip font-mono text-[11px]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {event.link && (
            <a
              href={event.link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-4 text-xs font-mono text-[var(--clr-accent)] hover:underline"
            >
              <span>{event.link.text}</span>
              <span>→</span>
            </a>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export const Timeline3D: React.FC<Timeline3DProps> = ({
  events,
  backgroundColor = 'bg-transparent',
  showImages = false,
  className = '',
}) => {
  const [activeEvent, setActiveEvent] = useState<string | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      setMousePosition({
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((e.clientY - rect.top) / rect.height) * 2 - 1,
      });
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('mousemove', handleMouseMove);
    }

    return () => {
      if (container) {
        container.removeEventListener('mousemove', handleMouseMove);
      }
    };
  }, []);

  return (
    <div
      className={`w-full ${backgroundColor} py-8 px-2 sm:px-4 lg:px-6 overflow-hidden ${className}`}
      ref={containerRef}
    >
      <div className="max-w-6xl mx-auto relative">
        {/* Main timeline content */}
        <motion.div
          className="relative z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
        >
          <div className="relative">
            {/* Central glowing vertical timeline axis */}
            <div className="absolute left-1/2 transform -translate-x-1/2 h-full w-[2px] timeline-axis-line" />

            {/* Timeline events */}
            {events.map((event, index) => (
              <TimelineItem
                key={event.id}
                event={event}
                index={index}
                mousePosition={mousePosition}
                showImages={showImages}
                activeEvent={activeEvent}
                setActiveEvent={setActiveEvent}
              />
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Timeline3D;
