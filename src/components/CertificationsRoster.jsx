import { CERTIFICATIONS_LIST } from '../data/portfolioData';
import MagnetLines from './MagnetLines';
import '../styles/CertificationsRoster.css';

export default function CertificationsRoster() {
  return (
    <section
      className="pf-section pf-section--surface certs-section"
      id="certifications"
      aria-labelledby="certifications-heading"
    >
      <div className="certs-magnet-bg" aria-hidden="true">
        <MagnetLines
          rows={14}
          columns={16}
          lineColor="rgba(232, 145, 60, 0.32)"
          lineWidth="1.5px"
          lineHeight="26px"
          baseAngle={0}
        />
      </div>
      <div className="pf-shell certs-shell">
        <div className="certs-head">
          <div>
            <p className="pf-label reveal" style={{ '--stagger': 0 }}>
              <span className="pf-label-dot" aria-hidden="true" />
              03 · Certifications
            </p>
            <h2
              id="certifications-heading"
              className="pf-heading certs-heading reveal"
              style={{ '--stagger': 1 }}
            >
              Verified <span className="pf-teal">credentials.</span>
            </h2>
          </div>

          <div className="certs-head-right reveal" style={{ '--stagger': 2 }}>
            <p className="pf-body certs-sub">
              Seven Google Cloud Skills Boost badges and one IBM SkillsBuild
              credential covering Generative AI, Vertex AI, Spark, and cloud
              networking.
            </p>
            <a
              href="https://www.credly.com/users/swetabhsingh/badges"
              target="_blank"
              rel="noreferrer"
              className="pill-btn"
            >
              Verify on Credly ↗
            </a>
          </div>
        </div>

        <ul className="certs-list reveal" style={{ '--stagger': 2 }}>
          {CERTIFICATIONS_LIST.map((cert) => (
            <li className="certs-row" key={cert.num}>
              <div className="certs-row-main">
                <div className="certs-row-top">
                  <span
                    className={
                      cert.accent === 'amber'
                        ? 'certs-issuer pf-amber'
                        : 'certs-issuer pf-teal'
                    }
                  >
                    {cert.issuer}
                  </span>
                  <span className="certs-year">{cert.year}</span>
                </div>
                <h3 className="certs-title">{cert.title}</h3>
                <p className="certs-skills">{cert.skills}</p>
              </div>
              <span className="certs-num" aria-hidden="true">
                {cert.num}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
