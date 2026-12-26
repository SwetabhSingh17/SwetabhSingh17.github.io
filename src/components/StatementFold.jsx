import { useEffect, useRef } from 'react';
import '../styles/StatementFold.css';

/**
 * 70vh 12-column Statement Fold:
 * - Left 8 cols: large display statement (clamp(24px, 3.6vw, 52px)) with
 *   italicized highlights and Amber accents.
 * - Right 4 cols: large outlined sequence numeral ('01') partially overlapped
 *   by a circular image container drifting & rotating on scroll.
 */
export default function StatementFold() {
  const sectionRef = useRef(null);
  const discRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const disc = discRef.current;
    if (!section || !disc) return undefined;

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
      const rotate = (p - 0.5) * 84;
      disc.style.transform = `translate3d(0, ${driftY.toFixed(1)}px, 0) rotate(${rotate.toFixed(2)}deg)`;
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
      className="statement-fold"
      id="statement"
      ref={sectionRef}
      aria-labelledby="statement-heading"
    >
      <div className="pf-shell statement-grid">
        {/* Left 8 columns */}
        <div className="statement-left">
          <p className="pf-label reveal" style={{ '--stagger': 0 }}>
            <span className="pf-label-dot" aria-hidden="true" />
            01 · Statement
          </p>

          <h2
            id="statement-heading"
            className="statement-text reveal"
            style={{ '--stagger': 1 }}
          >
            Bridging <em>hardware internals</em> and{' '}
            <span className="pf-amber">applied AI</span> to ship software that
            performs where real users notice.
          </h2>

          <p className="pf-body statement-sub reveal" style={{ '--stagger': 2 }}>
            MCA candidate at Integral University, Lucknow · Beta Software Tester
            for OnePlus · QA across POCO, BlackBerry, and LeEco · Founder of
            Binary Battalion coding club.
          </p>
        </div>

        {/* Right 4 columns: outlined '01' partially overlapped by circular image */}
        <div className="statement-right reveal" style={{ '--stagger': 2 }}>
          <span className="statement-num" aria-hidden="true">
            01
          </span>
          <div className="statement-disc-wrap" aria-hidden="true">
            <div className="statement-disc" ref={discRef}>
              <img
                src="/label-vinyl.jpg"
                alt=""
                className="statement-disc-img"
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
