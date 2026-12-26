import { CONTACT_LINKS } from '../data/portfolioData';
import LiquidEther from './LiquidEther';
import '../styles/FooterSection.css';

const CONTACT_ETHER_COLORS = ['#0A0C0E', '#2E6B72', '#4E949B', '#E8913C'];

export default function FooterSection() {
  return (
    <footer className="pf-footer" id="contact" aria-labelledby="contact-heading">
      <div className="footer-ether" aria-hidden="true">
        <LiquidEther
          colors={CONTACT_ETHER_COLORS}
          mouseForce={20}
          cursorSize={110}
          resolution={0.34}
          autoDemo={true}
          autoSpeed={0.38}
          autoIntensity={2.1}
          BFECC={true}
        />
      </div>
      <div className="pf-shell footer-inner">
        <div className="footer-cta-row">
          <div className="footer-cta-left">
            <p className="pf-label reveal" style={{ '--stagger': 0 }}>
              <span className="pf-label-dot" aria-hidden="true" />
              04 · Contact
            </p>
            <h2
              id="contact-heading"
              className="footer-cta-title reveal"
              style={{ '--stagger': 1 }}
            >
              Ready to <span className="pf-amber">deploy?</span>
            </h2>
            <p className="pf-body footer-fine reveal" style={{ '--stagger': 2 }}>
              Direct inquiry · swetabh17@hotmail.com · Lucknow, India.
              Available for full-stack systems engineering, Android/OS QA, and
              applied AI projects.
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
          {CONTACT_LINKS.map((item) => (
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

      <div className="footer-watermark-wrap" aria-hidden="true">
        <p className="footer-watermark">SWETABH</p>
      </div>
    </footer>
  );
}
