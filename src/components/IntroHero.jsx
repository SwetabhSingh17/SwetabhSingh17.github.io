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
  const stageRef = useRef(null);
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
    const stage = stageRef.current;
    if (!track || !stage) return undefined;

    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const TRACK_START = 0.09; // em
    const TRACK_END = -0.025; // em
    const BASE_MAX_SCALE = 1.18;

    let metrics = {
      maxScale: 1.12,
      maxShiftPx: 0,
    };

    const measure = () => {
      const title = titleRef.current;
      const leftEl = halfLeftRef.current;
      const rightEl = halfRightRef.current;
      if (!title || !leftEl || !rightEl) return;

      const stageW = stage.clientWidth;
      if (!stageW) return;

      const safePad = Math.max(20, Math.min(56, stageW * 0.045));
      const cushion = 8;
      const targetScale = stageW <= 640 ? 1.1 : BASE_MAX_SCALE;

      const prevTitleTransform = title.style.transform;
      const prevTitleTracking = title.style.letterSpacing;
      const prevLeftTransform = leftEl.style.transform;
      const prevRightTransform = rightEl.style.transform;

      title.style.transform = 'none';
      title.style.letterSpacing = `${TRACK_START}em`;
      leftEl.style.transform = 'none';
      rightEl.style.transform = 'none';

      const titleW = title.offsetWidth;
      const titleCenter = titleW / 2;
      const leftStart = leftEl.offsetLeft;
      const rightEnd = rightEl.offsetLeft + rightEl.offsetWidth;

      const maxFitScale = Math.max(
        1.0,
        (stageW - (safePad + cushion) * 2) / Math.max(titleW, 1)
      );
      const maxScale = Math.min(targetScale, maxFitScale);

      const visualLeftEdge = stageW / 2 + (leftStart - titleCenter) * maxScale;
      const visualRightEdge = stageW / 2 + (rightEnd - titleCenter) * maxScale;

      const maxShiftLeftPx = Math.max(
        0,
        (visualLeftEdge - (safePad + cushion)) / maxScale
      );
      const maxShiftRightPx = Math.max(
        0,
        (stageW - (safePad + cushion) - visualRightEdge) / maxScale
      );

      const idealShiftPx = Math.min(stageW * 0.14, 180);
      metrics = {
        maxScale,
        maxShiftPx: Math.min(maxShiftLeftPx, maxShiftRightPx, idealShiftPx),
      };

      title.style.transform = prevTitleTransform;
      title.style.letterSpacing = prevTitleTracking;
      leftEl.style.transform = prevLeftTransform;
      rightEl.style.transform = prevRightTransform;
    };

    const applyProgress = (rawP) => {
      const p = clamp01(rawP);

      if (photoRef.current) {
        photoRef.current.style.transform = `scale(${lerp(1.12, 1.0, p).toFixed(4)})`;
      }

      if (washRef.current) {
        washRef.current.style.opacity = lerp(0, 0.24, p).toFixed(3);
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

      const shiftPx = p * metrics.maxShiftPx;
      if (titleRef.current) {
        titleRef.current.style.transform = `scale(${lerp(1.0, metrics.maxScale, p).toFixed(4)})`;
        titleRef.current.style.letterSpacing = `${lerp(TRACK_START, TRACK_END, p).toFixed(4)}em`;
      }
      if (halfLeftRef.current) {
        halfLeftRef.current.style.transform = `translate3d(${(-shiftPx).toFixed(2)}px, 0, 0)`;
      }
      if (halfRightRef.current) {
        halfRightRef.current.style.transform = `translate3d(${shiftPx.toFixed(2)}px, 0, 0)`;
      }

      if (promptRef.current) {
        promptRef.current.style.opacity = clamp01(1 - p * 3.5).toFixed(3);
      }
    };

    let rafId = 0;
    const syncLayout = () => {
      rafId = 0;
      measure();
      if (reduced) {
        applyProgress(1);
        return;
      }
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(rect.height - window.innerHeight, 1);
      applyProgress(-rect.top / scrollable);
    };

    const updateScroll = () => {
      rafId = 0;
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(rect.height - window.innerHeight, 1);
      applyProgress(-rect.top / scrollable);
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateScroll);
    };

    const onResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(syncLayout);
    };

    let disposed = false;
    syncLayout();
    document.fonts?.ready?.then(() => {
      if (!disposed) syncLayout();
    });

    if (reduced) {
      window.addEventListener('resize', onResize, { passive: true });
      return () => {
        disposed = true;
        window.removeEventListener('resize', onResize);
        if (rafId) cancelAnimationFrame(rafId);
      };
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      disposed = true;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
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
      <div className="intro-stage" ref={stageRef}>
        <img
          ref={photoRef}
          src="/hero-tech.jpg"
          alt="Dark engineering studio desk featuring an open space-black laptop displaying code, matte-black smartphone, CNC aluminum mechanical keyboard, brushed-steel desk lamp, and smoked architectural glass"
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
