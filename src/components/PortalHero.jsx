import { useEffect, useRef } from 'react';
import '../styles/PortalHero.css';

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * 160vh Sticky Portal Hero:
 * - Two opaque #0A0C0E front panels slide horizontally left/right on scroll.
 * - Centered image behind panels scales smoothly from 1.15 to 1.0.
 * - Split wordmark (SWETABH | SINGH) grows slightly, tightens tracking,
 *   and parts outward horizontally.
 * - Floating amber (#E8913C) and teal (#2E6B72) accent dots drift to corners.
 */
export default function PortalHero() {
  const trackRef = useRef(null);
  const photoRef = useRef(null);
  const washRef = useRef(null);
  const panelLeftRef = useRef(null);
  const panelRightRef = useRef(null);
  const dotAmberRef = useRef(null);
  const dotTealRef = useRef(null);
  const titleRef = useRef(null);
  const halfLeftRef = useRef(null);
  const halfRightRef = useRef(null);
  const promptRef = useRef(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const applyProgress = (rawP) => {
      const p = clamp01(rawP);

      // Background image scales from 1.15 -> 1.0
      if (photoRef.current) {
        photoRef.current.style.transform = `scale(${lerp(1.15, 1.0, p).toFixed(4)})`;
      }

      if (washRef.current) {
        washRef.current.style.opacity = lerp(0, 0.34, p).toFixed(3);
      }

      // Split opaque panels slide horizontally outward
      const doorPct = lerp(0, 108, p);
      if (panelLeftRef.current) {
        panelLeftRef.current.style.transform = `translate3d(${(-doorPct).toFixed(3)}%, 0, 0)`;
      }
      if (panelRightRef.current) {
        panelRightRef.current.style.transform = `translate3d(${doorPct.toFixed(3)}%, 0, 0)`;
      }

      // Floating accent dots drift toward opposite corners
      if (dotAmberRef.current) {
        dotAmberRef.current.style.transform = `translate3d(${(-p * 42).toFixed(3)}vw, ${(-p * 34).toFixed(3)}vh, 0)`;
      }
      if (dotTealRef.current) {
        dotTealRef.current.style.transform = `translate3d(${(p * 42).toFixed(3)}vw, ${(p * 34).toFixed(3)}vh, 0)`;
      }

      // Split wordmark grows, tightens tracking, and separates horizontally
      if (titleRef.current) {
        titleRef.current.style.transform = `scale(${lerp(1.0, 1.24, p).toFixed(4)})`;
        titleRef.current.style.letterSpacing = `${lerp(0.11, -0.03, p).toFixed(4)}em`;
      }
      if (halfLeftRef.current) {
        halfLeftRef.current.style.transform = `translate3d(${(-p * 42).toFixed(3)}%, 0, 0)`;
      }
      if (halfRightRef.current) {
        halfRightRef.current.style.transform = `translate3d(${(p * 42).toFixed(3)}%, 0, 0)`;
      }

      if (promptRef.current) {
        promptRef.current.style.opacity = clamp01(1 - p * 3.5).toFixed(3);
      }
    };

    if (reduced) {
      applyProgress(1);
      return undefined;
    }

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(rect.height - window.innerHeight, 1);
      applyProgress(-rect.top / scrollable);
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
      className="portal-track"
      id="portal"
      ref={trackRef}
      aria-label="Swetabh Singh Portal Hero"
    >
      <div className="portal-stage">
        {/* Centered background image scaling 1.15 -> 1.0 */}
        <img
          ref={photoRef}
          src="/label-hero.jpg"
          alt="Dark brutalist studio lit by warm amber tungsten and deep muted teal haze"
          className="portal-photo"
          loading="eager"
          decoding="async"
        />

        <div className="portal-wash" ref={washRef} aria-hidden="true" />
        <div className="portal-veil" aria-hidden="true" />

        {/* Two opaque #0A0C0E front panels splitting left and right */}
        <div className="portal-panel portal-panel--left" ref={panelLeftRef} aria-hidden="true" />
        <div className="portal-panel portal-panel--right" ref={panelRightRef} aria-hidden="true" />

        {/* Floating accent dots (#E8913C & #2E6B72) drifting toward corners */}
        <span className="portal-dot portal-dot--amber" ref={dotAmberRef} aria-hidden="true" />
        <span className="portal-dot portal-dot--teal" ref={dotTealRef} aria-hidden="true" />

        {/* Split wordmark */}
        <div className="portal-title-wrap">
          <h1 className="portal-title" ref={titleRef}>
            <span className="portal-half portal-half--left" ref={halfLeftRef}>
              SWETABH
            </span>
            <span className="portal-half portal-half--right" ref={halfRightRef}>
              SINGH
            </span>
          </h1>
        </div>

        <div className="portal-meta portal-meta--tl" aria-hidden="true">
          LUCKNOW, IN · MCA CANDIDATE
        </div>
        <div className="portal-meta portal-meta--tr" aria-hidden="true">
          <span className="pf-amber">ONEPLUS</span> CO-CREATOR
        </div>
        <div className="portal-meta portal-meta--bl" aria-hidden="true">
          OS INTERNALS · FULL-STACK · AI
        </div>
        <div className="portal-meta portal-meta--br" ref={promptRef} aria-hidden="true">
          SCROLL TO OPEN ↓
        </div>
      </div>
    </section>
  );
}
