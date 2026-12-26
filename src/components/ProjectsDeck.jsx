import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { PROJECTS_DECK } from '../data/portfolioData';
import CardSwap, { Card } from './CardSwap';
import LiquidEther from './LiquidEther';
import '../styles/ProjectsDeck.css';

const PROJECTS_ETHER_COLORS = ['#0A0C0E', '#2E6B72', '#4E949B', '#E8913C'];

/**
 * Selected Projects Showcase powered by GSAP 3D perspective CardSwap:
 * - Automated perspective drop-and-promote cycling with pauseOnHover.
 * - Full manual control (Prev/Next arrows, Next Project button, dots,
 *   keyboard Left/Right, click any card, and explicit Play/Pause toggle).
 * - Synced left editorial metadata panel displaying active repo details.
 */
export default function ProjectsDeck() {
  const swapRef = useRef(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 620 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 620);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const active = PROJECTS_DECK[activeIdx] ?? PROJECTS_DECK[0];

  const handleNext = () => swapRef.current?.next();
  const handlePrev = () => swapRef.current?.prev();
  const handleJump = (idx) => swapRef.current?.goTo(idx);

  const handleCardClick = (idx) => {
    if (idx === activeIdx) {
      handleNext();
    } else {
      handleJump(idx);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    } else if (e.key === ' ') {
      e.preventDefault();
      setPaused((p) => !p);
    }
  };

  const cardW = isMobile ? 276 : 380;
  const cardH = isMobile ? 256 : 340;
  const distX = isMobile ? 16 : 34;
  const distY = isMobile ? 16 : 32;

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
        {/* Left column: synced editorial metadata + pill buttons */}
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
            Six engineering builds cycling in 3D perspective. Hover any card to
            pause, click to bring forward, or step manually with the arrows.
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
              onClick={handleNext}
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

        {/* Right column: GSAP 3D perspective CardSwap arena */}
        <div
          className="deck-right reveal"
          style={{ '--stagger': 2 }}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="3D perspective project card showcase. Use Left and Right arrows to cycle, Space to pause."
          onKeyDown={handleKeyDown}
        >
          <div className="deck-swap-arena">
            <CardSwap
              ref={swapRef}
              width={cardW}
              height={cardH}
              cardDistance={distX}
              verticalDistance={distY}
              delay={4200}
              pauseOnHover={true}
              paused={paused}
              skewAmount={4}
              easing="elastic"
              onActiveChange={setActiveIdx}
              onCardClick={handleCardClick}
            >
              {PROJECTS_DECK.map((card) => (
                <Card key={card.code}>
                  <div
                    className="swap-project-inner"
                    style={{ backgroundImage: `url(${card.image})` }}
                  >
                    <div className="swap-project-gradient" aria-hidden="true" />
                    <div className="swap-project-top">
                      <span
                        className={
                          card.accent === 'amber'
                            ? 'swap-project-code pf-amber'
                            : 'swap-project-code pf-teal'
                        }
                      >
                        {card.code} · {card.category}
                      </span>
                    </div>
                    <div className="swap-project-bottom">
                      <span className="swap-project-meta">{card.meta}</span>
                      <h3 className="swap-project-title">{card.title}</h3>
                    </div>
                  </div>
                </Card>
              ))}
            </CardSwap>
          </div>

          {/* Crisp manual controls + counter + play/pause + progress dots */}
          <div className="deck-foot">
            <span className="deck-counter">
              <strong className="pf-amber">
                {String(activeIdx + 1).padStart(2, '0')}
              </strong>{' '}
              / {String(PROJECTS_DECK.length).padStart(2, '0')}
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
                  onClick={() => handleJump(i)}
                />
              ))}
            </div>

            <div className="deck-ctrl-group">
              <button
                type="button"
                className="deck-arrow"
                onClick={handlePrev}
                aria-label="Previous project"
              >
                <ArrowLeft size={15} strokeWidth={1.8} />
              </button>
              <button
                type="button"
                className="deck-arrow"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume auto cycling' : 'Pause auto cycling'}
                aria-pressed={paused}
              >
                {paused ? (
                  <Play size={13} strokeWidth={2} />
                ) : (
                  <Pause size={13} strokeWidth={2} />
                )}
              </button>
              <button
                type="button"
                className="deck-arrow"
                onClick={handleNext}
                aria-label="Next project"
              >
                <ArrowRight size={15} strokeWidth={1.8} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
