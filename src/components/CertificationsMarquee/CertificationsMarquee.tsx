import React from 'react';
import { CERTIFICATIONS } from '../../data/portfolio-data';
import './CertificationsMarquee.css';

export const CertificationsMarquee: React.FC = () => {
  // Split certifications for two rows
  // Row 1 uses first 4, Row 2 uses last 3
  const row1Items = [...CERTIFICATIONS.slice(0, 4), ...CERTIFICATIONS.slice(0, 4)];
  const row2Items = [...CERTIFICATIONS.slice(4), ...CERTIFICATIONS.slice(4)];

  return (
    <section className="certs-section" id="certifications" data-section="certifications">
      <div className="certs-container">
        <div className="certs-header">
          <h2 className="certs-title">Certifications</h2>
          <div className="certs-underline"></div>
        </div>

        <div className="certs-marquee-wrapper">
          {/* Row 1: Scrolling Left */}
          <div className="certs-marquee-row left">
            <div className="marquee-track">
              {row1Items.map((cert, idx) => (
                <div key={`${cert.id}-r1-${idx}`} className="cert-badge glass">
                  <span className="cert-icon">📜</span>
                  <div className="cert-info">
                    <h3 className="cert-title">{cert.title}</h3>
                    <span className="cert-issuer">{cert.issuer}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Row 2: Scrolling Right */}
          <div className="certs-marquee-row right">
            <div className="marquee-track">
              {row2Items.map((cert, idx) => (
                <div key={`${cert.id}-r2-${idx}`} className="cert-badge glass">
                  <span className="cert-icon">📜</span>
                  <div className="cert-info">
                    <h3 className="cert-title">{cert.title}</h3>
                    <span className="cert-issuer">{cert.issuer}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CertificationsMarquee;
