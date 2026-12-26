import { FOOTER_LINKS } from '../data/portfolioData';
import '../styles/LabelClose.css';

export default function LabelClose() {
  return (
    <footer className="pf-footer" id="contact" aria-labelledby="footer-heading">
      <div className="pf-shell footer-inner">
        <div className="footer-cta-row">
          <div className="footer-cta-left">
            <p className="pf-label reveal" style={{ '--stagger': 0 }}>
              <span className="pf-label-dot" aria-hidden="true" />
              04 · Contact
            </p>
            <h2
              id="footer-heading"
              className="footer-cta-title reveal"
              style={{ '--stagger': 1 }}
            >
              Ready to <span className="pf-amber">deploy?</span>
            </h2>
            <p className="pf-body footer-fine reveal" style={{ '--stagger': 2 }}>
              Direct inquiry · swetabh17@hotmail.com · Lucknow, India.
              Available for full-stack systems engineering, OS QA, and applied AI.
            </p>
          </div>

          <div className="footer-btns reveal" style={{ '--stagger': 2 }}>
            <a href="mailto:swetabh17@hotmail.com" className="pill-btn pill-btn--solid">
              Send Email
            </a>
            <a
              href="https://github.com/SwetabhSingh17"
              target="_blank"
              rel="noreferrer"
              className="pill-btn"
            >
              GitHub ↗
            </a>
          </div>
        </div>

        <div className="footer-links-row reveal" style={{ '--stagger': 3 }}>
          {FOOTER_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noreferrer' : undefined}
              className="footer-link-item"
            >
              <span className="footer-link-label">{item.label}</span>
              <span className="footer-link-val">{item.value} ↗</span>
            </a>
          ))}
        </div>

        <div className="footer-copy-strip">
          <span>© 2026 Swetabh Singh</span>
          <span>Syne &amp; Sora · Dark Editorial Portfolio</span>
          <span>React · Vite · Framer Motion</span>
        </div>
      </div>

      {/* Massive 22vw brand watermark half-clipped at bottom edge, opacity 0.03 */}
      <div className="footer-watermark-wrap" aria-hidden="true">
        <p className="footer-watermark">SWETABH</p>
      </div>
    </footer>
  );
}
