import { useEffect, useMemo, useState } from 'react';
import { Award, Cpu, Home, Layers, Mail } from 'lucide-react';
import MagnificationDock from './MagnificationDock';
import '../styles/Navbar.css';

const SECTIONS = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'profile', label: 'Profile', Icon: Cpu },
  { id: 'projects', label: 'Projects', Icon: Layers },
  { id: 'certifications', label: 'Certifications', Icon: Award },
  { id: 'contact', label: 'Contact', Icon: Mail },
];

export default function Navbar() {
  const [activeId, setActiveId] = useState('home');
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 520 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 520);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const elements = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (!elements.length || typeof IntersectionObserver === 'undefined') return undefined;

    const ratios = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        });
        let bestId = null;
        let bestScore = 0;
        ratios.forEach((score, id) => {
          if (score > bestScore) {
            bestScore = score;
            bestId = id;
          }
        });
        if (bestId) setActiveId(bestId);
      },
      { threshold: [0.05, 0.25, 0.5, 0.75] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const dockItems = useMemo(
    () =>
      SECTIONS.map((section) => {
        const IconComp = section.Icon;
        return {
          id: section.id,
          label: section.label,
          active: activeId === section.id,
          icon: <IconComp size={isMobile ? 16 : 18} strokeWidth={1.6} />,
          onClick: () => {
            const el = document.getElementById(section.id);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              setActiveId(section.id);
            }
          },
        };
      }),
    [activeId, isMobile]
  );

  return (
    <>
      <header className="lbl-nav" role="banner">
        <div className="lbl-nav-inner">
          <a href="#home" className="lbl-nav-brand" aria-label="Swetabh Singh — Home">
            SWETABH<span className="lbl-nav-dot" aria-hidden="true">.</span>
          </a>

          <span className="lbl-nav-status" aria-hidden="true">
            MOBILE · OS · AI
          </span>

          <a href="#contact" className="pill-btn">
            Contact
          </a>
        </div>
      </header>

      <MagnificationDock
        items={dockItems}
        panelHeight={isMobile ? 50 : 58}
        baseItemSize={isMobile ? 36 : 42}
        magnification={isMobile ? 42 : 60}
        distance={165}
        spring={{ mass: 0.1, stiffness: 165, damping: 14 }}
      />
    </>
  );
}
