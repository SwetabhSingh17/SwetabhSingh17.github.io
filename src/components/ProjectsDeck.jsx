import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, MoveHorizontal } from 'lucide-react';
import { PROJECTS_DECK } from '../data/portfolioData';
import LiquidEther from './LiquidEther';
import '../styles/ProjectsDeck.css';

const PROJECTS_ETHER_COLORS = ['#0A0C0E', '#2E6B72', '#4E949B', '#E8913C'];

/**
 * High-performance GPU-composited swipe left/right Projects Deck:
 * - Drag tracking runs strictly via refs + requestAnimationFrame + translate3d
 *   so mobile devices get 60fps swipes with zero per-frame React re-renders.
 * - Metadata panel uses a locked min-height + overflow-anchor:none so
 *   switching cards never jumps the page vertically.
 */
export default function ProjectsDeck() {
  const deckRef = useRef(null);
  const topCardRef = useRef(null);
  const gestureRef = useRef({
    active: false,
    id: null,
    startX: 0,
    startY: 0,
    dx: 0,
    dy: 0,
    width: 400,
    lockedAxis: null, // 'x' | 'y' | null
    rafId: 0,
  });
  const timerRef = useRef(null);

  const [order, setOrder] = useState(() => PROJECTS_DECK.map((_, i) => i));
  const [throwing, setThrowing] = useState(null);
  const [dragUI, setDragUI] = useState({ active: false, dir: 0, armed: false });
  const [hasInteracted, setHasInteracted] = useState(false);
  const [shouldNudge, setShouldNudge] = useState(false);

  const active = PROJECTS_DECK[order[0]];
  const activeIdx = order[0];

  // Clear pending timers/rAF on unmount
  useEffect(() => {
    const g = gestureRef.current;
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (g.rafId) cancelAnimationFrame(g.rafId);
    };
  }, []);

  // One-time subtle nudge on first scroll into view
  useEffect(() => {
    const el = deckRef.current;
    if (!el || hasInteracted) return undefined;
    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldNudge(true);
          observer.disconnect();
        }
      },
      { threshold: 0.45 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasInteracted]);

  const resetTopCardStyle = () => {
    const el = topCardRef.current;
    if (!el) return;
    el.style.transition =
      'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.38s ease, border-color 0.2s ease';
    el.style.transform = 'translate3d(0px, 0px, 0px) scale(1) rotate(0deg)';
  };

  const commitThrow = (dir) => {
    if (throwing) return;
    setHasInteracted(true);
    setShouldNudge(false);
    setDragUI({ active: false, dir: 0, armed: false });

    const topIdx = order[0];
    setThrowing({ idx: topIdx, dir });

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setOrder((prev) => [...prev.slice(1), prev[0]]);
      setThrowing(null);
    }, 420);
  };

  const stepPrev = () => {
    if (throwing) return;
    setHasInteracted(true);
    setShouldNudge(false);
    setDragUI({ active: false, dir: 0, armed: false });
    setOrder((prev) => [prev[prev.length - 1], ...prev.slice(0, prev.length - 1)]);
  };

  const jumpTo = (targetIdx) => {
    if (throwing || order[0] === targetIdx) return;
    setHasInteracted(true);
    setShouldNudge(false);
    setDragUI({ active: false, dir: 0, armed: false });
    setOrder((prev) => {
      const pos = prev.indexOf(targetIdx);
      if (pos <= 0) return prev;
      return [...prev.slice(pos), ...prev.slice(0, pos)];
    });
  };

  const applyDragTransform = () => {
    const g = gestureRef.current;
    g.rafId = 0;
    const el = topCardRef.current;
    if (!el || !g.active) return;

    const rot = g.dx * 0.065;
    const liftY = Math.max(-28, Math.min(28, g.dy * 0.22));
    el.style.transition = 'border-color 0.15s ease';
    el.style.transform = `translate3d(${g.dx.toFixed(1)}px, ${liftY.toFixed(1)}px, 0px) scale(1.02) rotate(${rot.toFixed(2)}deg)`;
  };

  const onPointerDown = (e) => {
    if (throwing || (e.pointerType === 'mouse' && e.button !== 0)) return;
    setHasInteracted(true);
    setShouldNudge(false);

    const g = gestureRef.current;
    g.active = true;
    g.id = e.pointerId;
    g.startX = e.clientX;
    g.startY = e.clientY;
    g.dx = 0;
    g.dy = 0;
    g.lockedAxis = null;
    g.width = deckRef.current?.offsetWidth || 320;

    if (e.pointerType === 'mouse') {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
  };

  const onPointerMove = (e) => {
    const g = gestureRef.current;
    if (!g.active || g.id !== e.pointerId) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

    // Determine scroll vs swipe intent cleanly on first few pixels
    if (!g.lockedAxis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      g.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (g.lockedAxis === 'y') {
        // Yield immediately to vertical page scrolling on mobile
        g.active = false;
        return;
      }
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }

    g.dx = dx;
    g.dy = dy;

    if (!g.rafId) {
      g.rafId = requestAnimationFrame(applyDragTransform);
    }

    // Only re-render React when crossing visibility/threshold state boundaries
    const threshold = g.width * 0.14;
    const nextDir = dx > 12 ? 1 : dx < -12 ? -1 : 0;
    const nextArmed = Math.abs(dx) >= threshold;
    setDragUI((prev) =>
      prev.active === true && prev.dir === nextDir && prev.armed === nextArmed
        ? prev
        : { active: true, dir: nextDir, armed: nextArmed }
    );
  };

  const finishGesture = (e) => {
    const g = gestureRef.current;
    if (!g.active || g.id !== e.pointerId) return;
    g.active = false;
    if (g.rafId) {
      cancelAnimationFrame(g.rafId);
      g.rafId = 0;
    }
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore if pointer capture wasn't acquired
    }

    const threshold = g.width * 0.14;
    if (g.lockedAxis === 'x' && Math.abs(g.dx) >= threshold) {
      commitThrow(g.dx > 0 ? 1 : -1);
    } else {
      setDragUI({ active: false, dir: 0, armed: false });
      resetTopCardStyle();
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      commitThrow(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepPrev();
    }
  };

  return (
    <section
      className="pf-section pf-section--ground deck-section"
      id="projects"
      aria-labelledby="projects-heading"
    >
      <div className="section-ether" aria-hidden="true">
        <LiquidEther
          colors={PROJECTS_ETHER_COLORS}
          mouseForce={20}
          cursorSize={105}
          resolution={0.34}
          autoDemo={true}
          autoSpeed={0.42}
          autoIntensity={2.0}
          BFECC={true}
        />
      </div>

      <div className="pf-shell deck-layout">
        <div className="deck-copy">
          <p className="pf-label reveal" style={{ '--stagger': 0 }}>
            <span className="pf-label-dot pf-label-dot--teal" aria-hidden="true" />
            02 · Selected Projects
          </p>

          <h2
            id="projects-heading"
            className="pf-heading reveal"
            style={{ '--stagger': 1 }}
          >
            Shipped <span className="pf-amber">builds deck.</span>
          </h2>

          <p className="pf-body deck-intro reveal" style={{ '--stagger': 2 }}>
            Six engineering builds stacked as interactive cards.{' '}
            <strong className="deck-intro-em">
              Drag any card left or right
            </strong>{' '}
            to throw it aside and reveal the next build — or use the arrow
            buttons.
          </p>

          {/* Fixed min-height eliminates vertical page jumps when switching cards */}
          <div className="deck-meta reveal" style={{ '--stagger': 2 }}>
            <div className="deck-meta-row">
              <span
                className={
                  active.accent === 'amber'
                    ? 'deck-meta-cat pf-amber'
                    : 'deck-meta-cat pf-teal'
                }
              >
                {active.code} · {active.category}
              </span>
              <span className="deck-meta-tag">{active.meta}</span>
            </div>
            <div className="deck-meta-title">{active.title}</div>
            <div className="deck-meta-sub">{active.subtitle}</div>
            <p className="deck-meta-desc">{active.desc}</p>
          </div>

          <div className="deck-buttons reveal" style={{ '--stagger': 3 }}>
            <button
              type="button"
              className="pill-btn pill-btn--solid"
              onClick={() => commitThrow(1)}
            >
              Next Project →
            </button>
            <a
              href={active.href}
              target="_blank"
              rel="noreferrer"
              className="pill-btn"
            >
              {active.href.includes('github.com') ? 'View Repo ↗' : 'View Profile ↗'}
            </a>
          </div>
        </div>

        <div className="deck-right reveal" style={{ '--stagger': 2 }}>
          <div className="deck-arena">
            <button
              type="button"
              className="deck-arrow deck-arrow--prev deck-arrow--desktop"
              onClick={stepPrev}
              aria-label="Previous project card"
            >
              <ArrowLeft size={18} strokeWidth={1.75} />
            </button>

            <div
              className="deck-stack"
              ref={deckRef}
              tabIndex={0}
              role="region"
              aria-roledescription="carousel"
              aria-label="Project cards deck. Drag left or right, click arrows, or use Left and Right arrow keys."
              onKeyDown={onKeyDown}
            >
              {[...order].reverse().map((cardIdx) => {
                const stackPos = order.indexOf(cardIdx);
                const card = PROJECTS_DECK[cardIdx];
                const isTop = stackPos === 0;
                const isThrowing = throwing?.idx === cardIdx;

                const depth = Math.min(stackPos, 3);
                const offX = depth * 17;
                const offY = -depth * 10;
                const rot = depth * 3.5;
                const scale = 1 - depth * 0.042;

                let transform = `translate3d(${offX}px, ${offY}px, 0px) scale(${scale}) rotate(${rot}deg)`;
                let opacity = stackPos > 3 ? 0 : 1 - depth * 0.16;
                let transition =
                  'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.34s ease, border-color 0.2s ease';

                if (isThrowing) {
                  const dir = throwing.dir;
                  transform = `translate3d(${dir * 125}%, -48px, 0px) rotate(${dir * 26}deg)`;
                  opacity = 0;
                  transition =
                    'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.34s ease';
                }

                return (
                  <article
                    key={card.code}
                    ref={isTop ? topCardRef : null}
                    className={`project-card ${isTop ? 'is-top' : ''} ${
                      isTop && shouldNudge && !hasInteracted && !dragUI.active
                        ? 'is-nudging'
                        : ''
                    } ${isTop && dragUI.armed ? 'is-ready-throw' : ''}`}
                    style={{
                      zIndex: PROJECTS_DECK.length - stackPos,
                      transform,
                      opacity,
                      transition,
                      backgroundImage: `url(${card.image})`,
                    }}
                    onPointerDown={isTop ? onPointerDown : undefined}
                    onPointerMove={isTop ? onPointerMove : undefined}
                    onPointerUp={isTop ? finishGesture : undefined}
                    onPointerCancel={isTop ? finishGesture : undefined}
                  >
                    <div className="project-card-gradient" aria-hidden="true" />

                    <div className="project-card-top">
                      <span
                        className={
                          card.accent === 'amber'
                            ? 'project-card-code pf-amber'
                            : 'project-card-code pf-teal'
                        }
                      >
                        {card.code} · {card.category}
                      </span>

                      {isTop && !dragUI.active && (
                        <span className="deck-swipe-pill" aria-hidden="true">
                          <MoveHorizontal size={12} strokeWidth={2} />
                          <span>Drag / Swipe</span>
                        </span>
                      )}
                    </div>

                    {isTop && dragUI.active && dragUI.dir !== 0 && (
                      <div
                        className={`deck-throw-stamp ${
                          dragUI.armed ? 'is-armed' : ''
                        }`}
                        aria-hidden="true"
                      >
                        {dragUI.armed
                          ? dragUI.dir > 0
                            ? 'Release · Next →'
                            : '← Release · Next'
                          : dragUI.dir > 0
                            ? 'Keep Swiping →'
                            : '← Keep Swiping'}
                      </div>
                    )}

                    <div className="project-card-bottom">
                      <span className="project-card-meta">{card.meta}</span>
                      <h3 className="project-card-title">{card.title}</h3>
                    </div>
                  </article>
                );
              })}
            </div>

            <button
              type="button"
              className="deck-arrow deck-arrow--next deck-arrow--desktop"
              onClick={() => commitThrow(1)}
              aria-label="Throw card and show next project"
            >
              <ArrowRight size={18} strokeWidth={1.75} />
            </button>

            <div className="deck-mobile-controls">
              <button
                type="button"
                className="deck-arrow deck-arrow--prev"
                onClick={stepPrev}
                aria-label="Previous project card"
              >
                <ArrowLeft size={18} strokeWidth={1.75} />
              </button>
              <span className="deck-mobile-counter" aria-hidden="true">
                <strong className="pf-amber">
                  {String(activeIdx + 1).padStart(2, '0')}
                </strong>{' '}
                / {String(PROJECTS_DECK.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                className="deck-arrow deck-arrow--next"
                onClick={() => commitThrow(1)}
                aria-label="Throw card and show next project"
              >
                <ArrowRight size={18} strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className="deck-foot">
            <span className="deck-counter">
              <strong className="pf-amber">
                {String(activeIdx + 1).padStart(2, '0')}
              </strong>{' '}
              / {String(PROJECTS_DECK.length).padStart(2, '0')}
            </span>

            <span className="deck-hint">
              <MoveHorizontal size={13} strokeWidth={1.8} aria-hidden="true" />
              Drag left or right · or use arrows
            </span>

            <div className="deck-dots" role="tablist" aria-label="Select project">
              {PROJECTS_DECK.map((card, i) => (
                <button
                  key={card.code}
                  type="button"
                  role="tab"
                  aria-selected={activeIdx === i}
                  aria-label={`Show project ${card.code} ${card.title}`}
                  className={`deck-dot ${activeIdx === i ? 'is-active' : ''}`}
                  onClick={() => jumpTo(i)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
