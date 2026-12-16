import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PERSONAL } from '../../data/portfolio-data';
import './ContactFooter.css';

gsap.registerPlugin(ScrollTrigger);

// Web3Forms is recommended for high reliability. Get a free access key instantly at https://web3forms.com
// If left empty, the form will fall back to FormSubmit.co
// Public-by-design key, but it belongs in config rather than in source.
// Set VITE_WEB3FORMS_KEY in .env — see .env.example.
// Falls back to FormSubmit.co when empty (handled below).
const WEB3FORMS_ACCESS_KEY = import.meta.env.VITE_WEB3FORMS_KEY ?? '';

const TOPICS = ['AI ROLE', 'GENAI', 'RESEARCH', 'OTHER'] as const;

  export const ContactFooter: React.FC = () => {
    const sectionRef = useRef<HTMLDivElement>(null);
    const envelopeRef = useRef<HTMLDivElement>(null);
    const giantNameRef = useRef<HTMLDivElement>(null);
    const giantNameInnerRef = useRef<HTMLSpanElement>(null);

    const [selectedTopic, setSelectedTopic] = useState<typeof TOPICS[number]>('AI ROLE');
    const [formData, setFormData] = useState({ name: '', email: '', note: '' });
    const [copied, setCopied] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' } | null>(null);

    useEffect(() => {
      if (toast && toast.show) {
        const timer = setTimeout(() => {
          setToast(null);
        }, 4000);
        return () => clearTimeout(timer);
      }
    }, [toast]);

    useEffect(() => {
      const section = sectionRef.current;
      const envelope = envelopeRef.current;
      const giantNameInner = giantNameInnerRef.current;
      if (!section || !envelope || !giantNameInner) return;

      // Polled rects rather than ScrollTrigger. Pinned sections earlier in the
      // page change its height after this mounts, so ScrollTrigger's start
      // positions were computed against a stale layout and these never fired —
      // leaving the whole contact section invisible.
      const targets: Array<[HTMLElement, number]> = [
        [envelope, 60],
        [giantNameInner, 80],
      ];

    targets.forEach(([el, y]) => {
      el.style.opacity = '0';
      el.style.transform = `translateY(${y}px)`;
      el.style.transition =
        'opacity 1s cubic-bezier(0.16,1,0.3,1), transform 1s cubic-bezier(0.16,1,0.3,1)';
    });

    let raf = 0;
    const check = () => {
      let remaining = false;
      targets.forEach(([el]) => {
        if (el.dataset.revealed) return;
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.9 && r.bottom > 0) {
          el.dataset.revealed = '1';
          el.style.opacity = '1';
          el.style.transform = 'none';
        } else {
          remaining = true;
        }
      });
      if (remaining) raf = requestAnimationFrame(check);
    };

    raf = requestAnimationFrame(check);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(PERSONAL.email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 8000); // 8-second timeout

    try {
      let response;
      if (WEB3FORMS_ACCESS_KEY) {
        // Use Web3Forms
        response = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify({
            access_key: WEB3FORMS_ACCESS_KEY,
            name: formData.name,
            email: formData.email,
            subject: `Portfolio Contact - ${selectedTopic}`,
            message: formData.note,
            topic: selectedTopic
          }),
          signal: controller.signal
        });
      } else {
        // Fallback to FormSubmit.co
        response = await fetch("https://formsubmit.co/ajax/hassaneskikri@gmail.com", {
          method: "POST",
          headers: { 
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({
            Name: formData.name,
            Email: formData.email,
            Topic: selectedTopic,
            Message: formData.note,
            "_subject": `Portfolio Contact - ${selectedTopic}`
          }),
          signal: controller.signal
        });
      }

      clearTimeout(id);

      if (response.ok) {
        setFormData({ name: '', email: '', note: '' });
        setToast({
          show: true,
          message: 'Message sent successfully! ✨',
          type: 'success'
        });
      } else {
        throw new Error('Response not OK');
      }
    } catch (err: any) {
      clearTimeout(id);
      if (err.name === 'AbortError') {
        setToast({
          show: true,
          message: 'Connection timed out. Please copy my email instead. ⚠️',
          type: 'error'
        });
      } else {
        setToast({
          show: true,
          message: 'Failed to send. Please try again or copy email. ⚠️',
          type: 'error'
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer ref={sectionRef} className="contact-section" id="contact" data-section="contact">
      <div className="contact-container">
        
        {/* Giant Main Envelope Box Container wrapping all content */}
        <div ref={envelopeRef} className="contact-envelope glass">
          
          {/* Top Header Row of the Envelope */}
          <div className="envelope-top-bar">
            <div className="envelope-header-left">
              <span className="envelope-num">06</span>
              <div className="envelope-line"></div>
              <span className="envelope-title-text">CONTACT & AVAILABILITY</span>
            </div>
            <div className="envelope-header-right">
              <span className="envelope-vol-tag">VOL. 06 - '26</span>
            </div>
          </div>

          {/* Heading and Intro Paragraph inside the envelope */}
          <div className="contact-intro">
            <h2 className="contact-heading">
              Let's build<br />
              <span className="title-italic">something good.</span>
            </h2>
            {/* Live status. --clr-accent-3 appears here and nowhere else. */}
            {PERSONAL.availability.open && (
              <p className="availability-pill">
                <span className="availability-dot" aria-hidden="true" />
                <span className="chart-label">
                  {PERSONAL.availability.label} · {PERSONAL.availability.detail}
                </span>
              </p>
            )}

            <p className="contact-subtext">
              Open to AI engineering and machine learning roles where <strong>craft and ownership</strong> matter.
              Reply within 24h.
            </p>
          </div>

          {/* Two Column Layout Grid inside the envelope */}
          <div className="contact-panels-grid">
            
            {/* Left Panel: Send a Note Form */}
            <div className="contact-panel note-panel glass">
              <div className="panel-header">
                <span className="panel-tag"><span className="bullet">¶</span> SEND A NOTE</span>
                <span className="panel-sub-tag">DIRECT SUBMISSION</span>
              </div>

              <form onSubmit={handleSubmit} className="panel-form">
                {/* Topics Selection chips */}
                <div className="form-topics">
                  {TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setSelectedTopic(topic)}
                      className={`topic-chip ${selectedTopic === topic ? 'active' : ''}`}
                    >
                      {topic}
                    </button>
                  ))}
                </div>

                {/* Input Fields Row */}
                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="form-name">NAME</label>
                    <input
                      id="form-name"
                      type="text"
                      required
                      placeholder="Your Name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="form-email">EMAIL</label>
                    <input
                      id="form-email"
                      type="email"
                      required
                      placeholder="your.email@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                </div>

                {/* Note textarea */}
                <div className="form-field full-width">
                  <label htmlFor="form-note">NOTE</label>
                  <textarea
                    id="form-note"
                    required
                    rows={4}
                    placeholder="Tell me about the role, team, and what you'd want me leading."
                    value={formData.note}
                    onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  />
                </div>

                {/* Actions Footer */}
                <div className="form-footer-actions">
                  <button type="submit" className="btn-send-message" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>SENDING... <span className="arrow pulsing">→</span></>
                    ) : (
                      <>SEND MESSAGE <span className="arrow">→</span></>
                    )}
                  </button>
                  <button type="button" onClick={handleCopyEmail} className="btn-copy-email">
                    {copied ? 'COPIED!' : 'COPY EMAIL'}
                  </button>
                </div>
              </form>
            </div>

            {/* Right Panel: Correspondence Channels */}
            <div className="contact-panel correspondence-panel glass">
              <div className="panel-header">
                <span className="panel-tag"><span className="bullet">¶</span> CORRESPONDENCE</span>
                <span className="panel-sub-tag">DIRECT CHANNELS</span>
              </div>

              <div className="correspondence-list">
                {/* Email link */}
                <a href={`mailto:${PERSONAL.email}`} className="corr-item">
                  <span className="corr-label">EMAIL</span>
                  <span className="corr-value">{PERSONAL.email}</span>
                  <span className="corr-arrow">→</span>
                </a>

                {/* Phone / WhatsApp */}
                <a href={`tel:${PERSONAL.phone.replace(/\s+/g, '')}`} className="corr-item">
                  <span className="corr-label">PHONE</span>
                  <span className="corr-value">{PERSONAL.phone}</span>
                  <span className="corr-arrow">→</span>
                </a>

                {/* LinkedIn Link */}
                <a href={PERSONAL.linkedinUrl} target="_blank" rel="noopener noreferrer" className="corr-item">
                  <span className="corr-label">LINKEDIN</span>
                  <span className="corr-value">{PERSONAL.linkedin}</span>
                  <span className="corr-arrow">↗</span>
                </a>

                {/* GitHub Link */}
                <a href={PERSONAL.githubUrl} target="_blank" rel="noopener noreferrer" className="corr-item">
                  <span className="corr-label">GITHUB</span>
                  <span className="corr-value">{PERSONAL.github}</span>
                  <span className="corr-arrow">↗</span>
                </a>

                {/* CV PDF */}
                <a
                  href={`${import.meta.env.BASE_URL}Skikri_Hassane_CV.pdf`}
                  download="Skikri_Hassane_CV.pdf"
                  className="corr-item"
                >
                  <span className="corr-label">RESUME</span>
                  <span className="corr-value">Skikri_Hassane_CV.pdf</span>
                  <span className="corr-arrow">↓</span>
                </a>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Massive Name Display Footer */}
      <div ref={giantNameRef} className="footer-giant-name">
        <span ref={giantNameInnerRef} className="footer-giant-name-inner">Skikri</span>
      </div>

      {/* Global Copyright Footnote */}
      <div className="footer-bottom-copyright">
        <p>© {new Date().getFullYear()} {PERSONAL.name}. All rights reserved.</p>
      </div>

      {toast && toast.show && (
        <div className={`toast-notification ${toast.type}`}>
          <div className="toast-content">
            <span className="toast-icon">{toast.type === 'success' ? '✨' : '⚠️'}</span>
            <span className="toast-message">{toast.message}</span>
          </div>
          <button type="button" className="toast-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </footer>
  );
};

export default ContactFooter;
