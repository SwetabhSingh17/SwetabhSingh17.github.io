import { useEffect, useRef } from 'react';
import LiquidEther from './LiquidEther';
import '../styles/IntroHero.css';

// Module-scoped palette so LiquidEther never recreates its WebGL context.
const HERO_ETHER_COLORS = ['#0A0C0E', '#2E6B72', '#4E949B', '#E8913C'];

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * 160vh Sticky Split-Aperture Hero:
 * - Two opaque #0A0C0E front panels slide horizontally left/right on scroll.
 * - Centered dark hardware/engineering lab photograph scales 1.15 -> 1.0.
 * - Split wordmark (SWETABH | SINGH) grows, tightens tracking, and parts.
 * - Amber (#E8913C) and Teal (#2E6B72) accent dots drift toward opposite corners.
 */
export default function IntroHero() {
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

      if (photoRef.current) {
        photoRef.current.style.transform = `scale(${lerp(1.15, 1.0, p).toFixed(4)})`;
      }

      if (washRef.current) {
        washRef.current.style.opacity = lerp(0, 0.34, p).toFixed(3);
      }

      const doorPct = lerp(0, 108, p);
      if (panelLeftRef.current) {
        panelLeftRef.current.style.transform = `translate3d(${(-doorPct).toFixed(3)}%, 0, 0)`;
      }
      if (panelRightRef.current) {
        panelRightRef.current.style.transform = `translate3d(${doorPct.toFixed(3)}%, 0, 0)`;
      }

      if (dotAmberRef.current) {
        dotAmberRef.current.style.transform = `translate3d(${(-p * 42).toFixed(3)}vw, ${(-p * 34).toFixed(3)}vh, 0)`;
      }
      if (dotTealRef.current) {
        dotTealRef.current.style.transform = `translate3d(${(p * 42).toFixed(3)}vw, ${(p * 34).toFixed(3)}vh, 0)`;
      }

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
      className="intro-track"
      id="home"
      ref={trackRef}
      aria-label="Swetabh Singh Portfolio Home"
    >
      <div className="intro-stage">
        <img
          ref={photoRef}
          src="/hero-tech.jpg"
          alt="Dark hardware and software engineering lab with matte smartphone chassis, laptop edge, and server glass"
          className="intro-photo"
          loading="eager"
          decoding="async"
        />

        {/* Subtle interactive amber/teal WebGL fluid currents behind the portal */}
        <div className="intro-ether" aria-hidden="true">
          <LiquidEther
            colors={HERO_ETHER_COLORS}
            mouseForce={22}
            cursorSize={110}
            resolution={0.42}
            autoDemo={true}
            autoSpeed={0.48}
            autoIntensity={2.2}
            BFECC={true}
          />
        </div>

        <div className="intro-wash" ref={washRef} aria-hidden="true" />
        <div className="intro-veil" aria-hidden="true" />

        <div className="intro-panel intro-panel--left" ref={panelLeftRef} aria-hidden="true" />
        <div className="intro-panel intro-panel--right" ref={panelRightRef} aria-hidden="true" />

        <span className="intro-dot intro-dot--amber" ref={dotAmberRef} aria-hidden="true" />
        <span className="intro-dot intro-dot--teal" ref={dotTealRef} aria-hidden="true" />

        <div className="intro-title-wrap">
          <h1 className="intro-title" ref={titleRef}>
            <span className="intro-half intro-half--left" ref={halfLeftRef}>
              SWETABH
            </span>
            <span className="intro-half intro-half--right" ref={halfRightRef}>
              SINGH
            </span>
          </h1>
        </div>

        <div className="intro-meta intro-meta--tl" aria-hidden="true">
          LUCKNOW, IN · MCA CANDIDATE
        </div>
        <div className="intro-meta intro-meta--tr" aria-hidden="true">
          <span className="pf-amber">ONEPLUS</span> CO-CREATOR
        </div>
        <div className="intro-meta intro-meta--bl" aria-hidden="true">
          MOBILE · OS INTERNALS · AI
        </div>
        <div className="intro-meta intro-meta--br" ref={promptRef} aria-hidden="true">
          SCROLL TO EXPLORE ↓
        </div>
      </div>
    </section>
  );
}
