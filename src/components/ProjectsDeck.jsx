import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, MoveHorizontal } from 'lucide-react';
import { PROJECTS_DECK } from '../data/portfolioData';
import LiquidEther from './LiquidEther';
import '../styles/ProjectsDeck.css';

const PROJECTS_ETHER_COLORS = ['#0A0C0E', '#2E6B72', '#4E949B', '#E8913C'];

/**
 * Throwable swipe left/right Projects Deck (400×400px cards, 4px radius)
 * over the ambient amber/teal LiquidEther WebGL layer:
 * - Bold fanned stack offset so upcoming cards clearly peek behind.
 * - Flanking circular Prev/Next arrow buttons.
 * - On-card "DRAG / SWIPE" pill badge + subtle one-time scroll-in nudge.
 * - Live drag stamp & amber threshold lock once drag exceeds 15% of width.
 */
export default function ProjectsDeck() {
  const deckRef = useRef(null);
  const startRef = useRef(null);
  const timerRef = useRef(null);

  const [order, setOrder] = useState(() => PROJECTS_DECK.map((_, i) => i));
  const [drag, setDrag] = useState({ x: 0, y: 0, width: 400, dragging: false });
  const [throwing, setThrowing] = useState(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [shouldNudge, setShouldNudge] = useState(false);

  const active = PROJECTS_DECK[order[0]];
  const activeIdx = order[0];
  const threshold = drag.width * 0.15;
  const pastThreshold = drag.dragging && Math.abs(drag.x) >= threshold;
  const dragRatio = Math.min(1, Math.abs(drag.x) / Math.max(threshold, 1));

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

  const throwCard = (dir) => {
    if (throwing) return;
    setHasInteracted(true);
    setShouldNudge(false);
    const topIdx = order[0];
    setDrag((prev) => ({ ...prev, x: 0, y: 0, dragging: false }));
    setThrowing({ idx: topIdx, dir });

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setOrder((prev) => [...prev.slice(1), prev[0]]);
      setThrowing(null);
    }, 580);
  };

  const stepPrev = () => {
    if (throwing) return;
    setHasInteracted(true);
    setShouldNudge(false);
    setOrder((prev) => [prev[prev.length - 1], ...prev.slice(0, prev.length - 1)]);
  };

  const jumpTo = (targetIdx) => {
    if (throwing || order[0] === targetIdx) return;
    setHasInteracted(true);
    setShouldNudge(false);
    setOrder((prev) => {
      const pos = prev.indexOf(targetIdx);
      if (pos <= 0) return prev;
      return [...prev.slice(pos), ...prev.slice(0, pos)];
    });
  };

  const onPointerDown = (e) => {
    if (throwing || e.button > 0) return;
    setHasInteracted(true);
    setShouldNudge(false);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    startRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    const width = deckRef.current?.offsetWidth || 400;
    setDrag({ x: 0, y: 0, width, dragging: true });
  };

  const onPointerMove = (e) => {
    const start = startRef.current;
    if (!start || start.id !== e.pointerId) return;
    setDrag((prev) => ({
      ...prev,
      x: e.clientX - start.x,
      y: (e.clientY - start.y) * 0.3,
      dragging: true,
    }));
  };

  const onPointerUp = (e) => {
    const start = startRef.current;
    if (!start || start.id !== e.pointerId) return;
    startRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    const dx = e.clientX - start.x;
    const width = deckRef.current?.offsetWidth || 400;

    if (Math.abs(dx) >= width * 0.15) {
      throwCard(dx > 0 ? 1 : -1);
    } else {
      setDrag({ x: 0, y: 0, width, dragging: false });
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      throwCard(1);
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
            buttons beside the deck.
          </p>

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
              onClick={() => throwCard(1)}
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
                const offX = depth * 19;
                const offY = -depth * 11;
                const rot = depth * 3.8;
                const scale = 1 - depth * 0.045;

                let transform = `translate(${offX}px, ${offY}px) scale(${scale}) rotate(${rot}deg)`;
                let opacity = stackPos > 3 ? 0 : 1 - depth * 0.16;
                let transition =
                  'transform 0.6s cubic-bezier(0.23, 1, 0.32, 1), opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1), border-color 0.2s ease';

                if (isTop && drag.dragging) {
                  const dragRot = drag.x * 0.08;
                  transform = `translate(${drag.x.toFixed(1)}px, ${drag.y.toFixed(1)}px) scale(1.02) rotate(${dragRot.toFixed(2)}deg)`;
                  transition = 'border-color 0.15s ease';
                } else if (isThrowing) {
                  const dir = throwing.dir;
                  transform = `translate(${dir * 600}px, -100px) rotate(${dir * 45}deg)`;
                  opacity = 0;
                  transition =
                    'transform 0.6s cubic-bezier(0.23, 1, 0.32, 1), opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1)';
                }

                return (
                  <article
                    key={card.code}
                    className={`project-card ${isTop ? 'is-top' : ''} ${
                      isTop && shouldNudge && !hasInteracted && !drag.dragging
                        ? 'is-nudging'
                        : ''
                    } ${isTop && pastThreshold ? 'is-ready-throw' : ''}`}
                    style={{
                      zIndex: PROJECTS_DECK.length - stackPos,
                      transform,
                      opacity,
                      transition,
                      backgroundImage: `url(${card.image})`,
                    }}
                    onPointerDown={isTop ? onPointerDown : undefined}
                    onPointerMove={isTop ? onPointerMove : undefined}
                    onPointerUp={isTop ? onPointerUp : undefined}
                    onPointerCancel={isTop ? onPointerUp : undefined}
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

                      {isTop && !drag.dragging && (
                        <span className="deck-swipe-pill" aria-hidden="true">
                          <MoveHorizontal size={12} strokeWidth={2} />
                          <span>Drag / Swipe</span>
                        </span>
                      )}
                    </div>

                    {isTop && drag.dragging && Math.abs(drag.x) > 12 && (
                      <div
                        className={`deck-throw-stamp ${
                          drag.x > 0 ? 'is-right' : 'is-left'
                        } ${pastThreshold ? 'is-armed' : ''}`}
                        style={{ opacity: Math.max(0.25, dragRatio) }}
                        aria-hidden="true"
                      >
                        {pastThreshold
                          ? drag.x > 0
                            ? 'Release · Next →'
                            : '← Release · Next'
                          : drag.x > 0
                            ? 'Keep Dragging →'
                            : '← Keep Dragging'}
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
              onClick={() => throwCard(1)}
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
                onClick={() => throwCard(1)}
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
