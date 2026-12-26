import { useEffect, useRef } from 'react';
import MagnetLines from './MagnetLines';
import '../styles/ProfileSection.css';

/**
 * 70vh 12-column Profile Section:
 * - Left 8 cols: engineering statement with italicized highlight & Amber accent.
 * - Right 4 cols: outlined sequence numeral ('01') partially overlapped by
 *   a circular hardware optic / silicon macro drifting & rotating on scroll.
 */
export default function ProfileSection() {
  const sectionRef = useRef(null);
  const opticRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const optic = opticRef.current;
    if (!section || !optic) return undefined;

    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced) return undefined;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const rect = section.getBoundingClientRect();
      const total = Math.max(window.innerHeight + rect.height, 1);
      const p = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / total));
      const driftY = (p - 0.5) * -68;
      const rotate = (p - 0.5) * 64;
      optic.style.transform = `translate3d(0, ${driftY.toFixed(1)}px, 0) rotate(${rotate.toFixed(2)}deg)`;
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      className="profile-section"
      id="profile"
      ref={sectionRef}
      aria-labelledby="profile-heading"
    >
      <div className="section-magnet-bg" aria-hidden="true">
        <MagnetLines
          rows={8}
          columns={16}
          lineColor="rgba(78, 148, 155, 0.44)"
          lineWidth="1.5px"
          lineHeight="28px"
          baseAngle={0}
        />
      </div>
      <div className="pf-shell profile-grid">
        <div className="profile-left">
          <p className="pf-label reveal" style={{ '--stagger': 0 }}>
            <span className="pf-label-dot" aria-hidden="true" />
            01 · Profile
          </p>

          <h2
            id="profile-heading"
            className="profile-text reveal"
            style={{ '--stagger': 1 }}
          >
            Bridging <em>mobile hardware</em> and{' '}
            <span className="pf-amber">applied AI</span> to ship software that
            performs where real users notice.
          </h2>

          <p className="pf-body profile-sub reveal" style={{ '--stagger': 2 }}>
            MCA candidate at Integral University, Lucknow · Beta Software Tester
            and Community Co-Creator for OnePlus · QA across POCO, BlackBerry,
            and LeEco · Google AI/ML &amp; IBM Cloud certified · Founder of the
            Binary Battalion coding club.
          </p>
        </div>

        <div className="profile-right reveal" style={{ '--stagger': 2 }}>
          <span className="profile-num" aria-hidden="true">
            01
          </span>
          <div className="profile-optic-wrap" aria-hidden="true">
            <div className="profile-optic" ref={opticRef}>
              <img
                src="/profile-silicon.jpg"
                alt=""
                className="profile-optic-img"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
