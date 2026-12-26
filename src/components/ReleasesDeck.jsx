import { useRef, useState } from 'react';
import { SERVICES_DECK } from '../data/portfolioData';
import '../styles/ReleasesDeck.css';

/**
 * Interactive Throwable Services Deck (400×400px cards, 4px radius):
 * - Offset stack (5px, 10px, 15px...) with subtle rotation.
 * - Pointer drag with grab/grabbing cursors and 15% width throw threshold.
 * - Dismiss animation: translate(±600px, -100px) rotate(±45deg), opacity 0,
 *   transition 0.6s cubic-bezier(0.23, 1, 0.32, 1).
 * - Keyboard accessible (ArrowLeft / ArrowRight) and touch-action: pan-y.
 */
export default function ReleasesDeck() {
  const deckRef = useRef(null);
  const startRef = useRef(null);
  const timerRef = useRef(null);

  const [order, setOrder] = useState(() => SERVICES_DECK.map((_, i) => i));
  const [drag, setDrag] = useState({ x: 0, y: 0, dragging: false });
  const [throwing, setThrowing] = useState(null);

  const active = SERVICES_DECK[order[0]];
  const activeIdx = order[0];

  const throwCard = (dir) => {
    if (throwing) return;
    const topIdx = order[0];
    setDrag({ x: 0, y: 0, dragging: false });
    setThrowing({ idx: topIdx, dir });

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setOrder((prev) => [...prev.slice(1), prev[0]]);
      setThrowing(null);
    }, 580);
  };

  const stepPrev = () => {
    if (throwing) return;
    setOrder((prev) => [prev[prev.length - 1], ...prev.slice(0, prev.length - 1)]);
  };

  const jumpTo = (targetIdx) => {
    if (throwing || order[0] === targetIdx) return;
    setOrder((prev) => {
      const pos = prev.indexOf(targetIdx);
      if (pos <= 0) return prev;
      return [...prev.slice(pos), ...prev.slice(0, pos)];
    });
  };

  const onPointerDown = (e) => {
    if (throwing || e.button > 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    startRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    setDrag({ x: 0, y: 0, dragging: true });
  };

  const onPointerMove = (e) => {
    const start = startRef.current;
    if (!start || start.id !== e.pointerId) return;
    setDrag({
      x: e.clientX - start.x,
      y: (e.clientY - start.y) * 0.3,
      dragging: true,
    });
  };

  const onPointerUp = (e) => {
    const start = startRef.current;
    if (!start || start.id !== e.pointerId) return;
    startRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    const dx = e.clientX - start.x;
    const width = deckRef.current?.offsetWidth || 400;
    const threshold = width * 0.15; // exact 15% threshold

    if (Math.abs(dx) >= threshold) {
      throwCard(dx > 0 ? 1 : -1);
    } else {
      setDrag({ x: 0, y: 0, dragging: false });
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
      className="pf-section pf-section--ground"
      id="services"
      aria-labelledby="services-heading"
    >
      <div className="pf-shell deck-layout">
        {/* Left column: static header, description, active card brief, pill buttons */}
        <div className="deck-copy">
          <p className="pf-label reveal" style={{ '--stagger': 0 }}>
            <span className="pf-label-dot pf-label-dot--teal" aria-hidden="true" />
            02 · Toolkit &amp; Shipped Work
          </p>

          <h2
            id="services-heading"
            className="pf-heading reveal"
            style={{ '--stagger': 1 }}
          >
            Interactive <span className="pf-amber">services deck.</span>
          </h2>

          <p className="pf-body deck-intro reveal" style={{ '--stagger': 2 }}>
            Six engineering capabilities backed by deployed repositories — from
            full-stack campus platforms and clinical Android apps to applied
            GenAI and kernel-level QA. Drag any card left or right to dismiss.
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
              Throw Card →
            </button>
            <a
              href={active.href}
              target="_blank"
              rel="noreferrer"
              className="pill-btn"
            >
              Inspect Source ↗
            </a>
          </div>
        </div>

        {/* Right column: 400×400px throwable card stack */}
        <div className="deck-right reveal" style={{ '--stagger': 2 }}>
          <div
            className="deck-stack"
            ref={deckRef}
            tabIndex={0}
            role="region"
            aria-roledescription="carousel"
            aria-label="Throwable service cards. Drag left or right, or use Left and Right arrow keys."
            onKeyDown={onKeyDown}
          >
            {[...order].reverse().map((cardIdx) => {
              const stackPos = order.indexOf(cardIdx);
              const card = SERVICES_DECK[cardIdx];
              const isTop = stackPos === 0;
              const isThrowing = throwing?.idx === cardIdx;

              const offset = Math.min(stackPos, 4) * 5; // 0, 5, 10, 15, 20px
              const rot = Math.min(stackPos, 4) * 2.2 * (cardIdx % 2 === 0 ? 1 : -1);
              const scale = 1 - Math.min(stackPos, 4) * 0.032;

              let transform = `translate(${offset}px, ${offset}px) scale(${scale}) rotate(${rot}deg)`;
              let opacity = stackPos > 4 ? 0 : 1 - Math.min(stackPos, 4) * 0.14;
              let transition = 'transform 0.6s cubic-bezier(0.23, 1, 0.32, 1), opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1)';

              if (isTop && drag.dragging) {
                const dragRot = drag.x * 0.075;
                transform = `translate(${drag.x.toFixed(1)}px, ${drag.y.toFixed(1)}px) scale(1.02) rotate(${dragRot.toFixed(2)}deg)`;
                transition = 'none';
              } else if (isThrowing) {
                const dir = throwing.dir;
                transform = `translate(${dir * 600}px, -100px) rotate(${dir * 45}deg)`;
                opacity = 0;
                transition = 'transform 0.6s cubic-bezier(0.23, 1, 0.32, 1), opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1)';
              }

              return (
                <article
                  key={card.code}
                  className={`service-card ${isTop ? 'is-top' : ''}`}
                  style={{
                    zIndex: SERVICES_DECK.length - stackPos,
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
                  <div className="service-card-gradient" aria-hidden="true" />
                  <div className="service-card-top">
                    <span
                      className={
                        card.accent === 'amber'
                          ? 'service-card-code pf-amber'
                          : 'service-card-code pf-teal'
                      }
                    >
                      {card.code} · {card.category}
                    </span>
                  </div>
                  <div className="service-card-bottom">
                    <span className="service-card-meta">{card.meta}</span>
                    <h3 className="service-card-title">{card.title}</h3>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="deck-foot">
            <span className="deck-hint">Drag 15%+ to throw · ← / → keys</span>
            <div className="deck-dots" role="tablist" aria-label="Select card">
              {SERVICES_DECK.map((card, i) => (
                <button
                  key={card.code}
                  type="button"
                  role="tab"
                  aria-selected={activeIdx === i}
                  aria-label={`Show card ${card.code} ${card.title}`}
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
