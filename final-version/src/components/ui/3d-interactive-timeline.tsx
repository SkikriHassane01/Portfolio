import React, { useState, useEffect, useRef } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import './3d-interactive-timeline.css';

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
  showImages?: boolean;
  className?: string;
}

export const Timeline3D: React.FC<Timeline3DProps> = ({
  events,
  showImages = true,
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
    <div className={`timeline3d-root ${className}`} ref={containerRef}>
      <div className="timeline3d-container">
        {/* Decorative elements - Floating ambient spheres using portfolio accent tokens */}
        <div className="timeline3d-spheres">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="timeline3d-sphere"
              animate={{
                x: [
                  `${20 + i * 12}%`,
                  `${32 + i * 8}%`,
                  `${18 + i * 10}%`,
                  `${20 + i * 12}%`,
                ],
                y: [
                  `${10 + i * 14}%`,
                  `${22 + i * 10}%`,
                  `${32 + i * 8}%`,
                  `${10 + i * 14}%`,
                ],
                scale: [1, 1.25, 1.1, 1],
              }}
              transition={{
                duration: 18 + i * 3,
                ease: 'easeInOut',
                repeat: Infinity,
                repeatType: 'loop',
              }}
              style={{
                width: `${60 + i * 25}px`,
                height: `${60 + i * 25}px`,
                background: i % 2 === 0 ? 'var(--clr-accent)' : 'var(--clr-accent-2)',
                opacity: 0.12,
                zIndex: 0,
              }}
            />
          ))}
        </div>

        {/* Main timeline content */}
        <motion.div
          className="timeline3d-content"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
        >
          <div className="timeline3d-track">
            {/* Central timeline axis line using design tokens */}
            <div className="timeline3d-axis" />

            {/* Timeline events */}
            {events.map((event, index) => {
              const isEven = index % 2 === 0;

              return (
                <TimelineItem
                  key={event.id}
                  event={event}
                  index={index}
                  isEven={isEven}
                  mousePosition={mousePosition}
                  activeEvent={activeEvent}
                  setActiveEvent={setActiveEvent}
                  showImages={showImages}
                />
              );
            })}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

interface TimelineItemProps {
  event: TimelineEvent;
  index: number;
  isEven: boolean;
  mousePosition: { x: number; y: number };
  activeEvent: string | null;
  setActiveEvent: React.Dispatch<React.SetStateAction<string | null>>;
  showImages: boolean;
}

const TimelineItem: React.FC<TimelineItemProps> = ({
  event,
  index,
  isEven,
  mousePosition,
  activeEvent,
  setActiveEvent,
  showImages,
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

  return (
    <motion.div
      ref={ref}
      className={`timeline-item ${isEven ? 'timeline-item--even' : 'timeline-item--odd'}`}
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
      {/* Central Node Pin */}
      <div className="timeline-item-node">
        <motion.div
          className="timeline-item-node-circle"
          style={{
            background: 'var(--clr-bg)',
            border: `1px solid ${activeEvent === event.id ? 'var(--clr-accent)' : 'var(--clr-border)'}`,
            color: 'var(--clr-accent)',
          }}
          whileHover={{ scale: 1.2 }}
          onClick={() => setActiveEvent(activeEvent === event.id ? null : event.id)}
          animate={{
            boxShadow:
              activeEvent === event.id
                ? '0 0 20px var(--clr-accent)'
                : '0 0 0px transparent',
          }}
          transition={{
            duration: 0.3,
          }}
        >
          {event.icon || (
            <span className="timeline-item-index" style={{ color: 'var(--clr-accent)' }}>
              {index + 1}
            </span>
          )}
        </motion.div>
      </div>

      {/* Content Glass Card */}
      <motion.div
        className="timeline-item-card glass"
        style={{
          transformStyle: 'preserve-3d',
          transform: `perspective(1000px) rotateY(${
            mousePosition.x * (isEven ? -2.5 : 2.5)
          }deg) rotateX(${mousePosition.y * -2.5}deg)`,
          borderColor: activeEvent === event.id ? 'var(--clr-accent)' : undefined,
        }}
        whileHover={{
          y: -4,
          transition: { duration: 0.25 },
        }}
        onMouseEnter={() => setActiveEvent(event.id)}
        onMouseLeave={() => setActiveEvent(null)}
      >
        {showImages && event.image && (
          <div className="timeline-item-image">
            <motion.img
              src={event.image}
              alt={event.title}
              initial={{ scale: 1.1 }}
              animate={{
                scale: activeEvent === event.id ? 1.05 : 1,
              }}
              transition={{ duration: 0.5 }}
            />
            <div className="timeline-item-image-gradient" />

            {event.category && (
              <div className="timeline-item-badge">
                <span
                  style={{
                    background: event.category === 'PFE' ? 'var(--clr-accent)' : 'var(--clr-accent-2)',
                    color: 'var(--clr-bg)',
                  }}
                >
                  {event.category}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="timeline-item-body">
          <div className="timeline-item-meta">
            <span className="timeline-item-date">{event.date}</span>

            <motion.div
              className="timeline-item-pulse"
              animate={{
                scale: [1, 1.4, 1],
                opacity: [0.6, 1, 0.6],
              }}
              transition={{
                repeat: Infinity,
                duration: 2,
                repeatType: 'reverse',
              }}
            />
          </div>

          {event.company && (
            <h4 className="timeline-item-company">
              {event.company} {event.location ? `· ${event.location}` : ''}
            </h4>
          )}

          <h3 className="timeline-item-title">{event.title}</h3>

          {event.bullets && event.bullets.length > 0 ? (
            <ul className="timeline-item-bullets">
              {event.bullets.map((bullet, bi) => (
                <li key={bi} className="timeline-item-bullet">
                  <span className="timeline-item-bullet-dot" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="timeline-item-description">{event.description}</p>
          )}

          {event.techTags && event.techTags.length > 0 && (
            <div className="timeline-item-tags">
              {event.techTags.map((tag) => (
                <span key={tag} className="timeline-item-tag">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <motion.div
          className="timeline-item-progress"
          initial={{ width: '0%' }}
          animate={{ width: activeEvent === event.id ? '100%' : '0%' }}
          transition={{ duration: 0.4 }}
        />
      </motion.div>
    </motion.div>
  );
};

export default Timeline3D;
