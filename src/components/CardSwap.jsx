import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import gsap from 'gsap';
import '../styles/CardSwap.css';

export const Card = forwardRef(function Card({ customClass = '', className = '', ...rest }, ref) {
  return (
    <div
      ref={ref}
      {...rest}
      className={`cs-swap-card ${customClass} ${className}`.trim()}
    />
  );
});

function makeSlot(i, distX, distY, total) {
  return {
    x: i * distX,
    y: -i * distY,
    z: -i * distX * 1.4,
    zIndex: total - i,
  };
}

function placeNow(el, slot, skew) {
  gsap.set(el, {
    x: slot.x,
    y: slot.y,
    z: slot.z,
    xPercent: -50,
    yPercent: -50,
    skewY: skew,
    transformOrigin: 'center center',
    zIndex: slot.zIndex,
    force3D: true,
    opacity: 1,
  });
}

/**
 * GSAP 3D perspective CardSwap adapted to pure CSS and React 19:
 * - StrictMode-safe cleanup (kills active timeline + clears interval).
 * - Safe pauseOnHover (prevents duplicate stacked intervals).
 * - Imperative API (next / prev / goTo) via ref so parent controls,
 *   metadata panels, counters, and progress dots stay in sync.
 */
export const CardSwap = forwardRef(function CardSwap(
  {
    width = 400,
    height = 360,
    cardDistance = 42,
    verticalDistance = 42,
    delay = 4200,
    pauseOnHover = true,
    paused = false,
    onCardClick,
    onActiveChange,
    skewAmount = 4,
    easing = 'elastic',
    children,
  },
  forwardedRef
) {
  const config = useMemo(
    () =>
      easing === 'elastic'
        ? {
            ease: 'elastic.out(0.6,0.9)',
            durDrop: 1.55,
            durMove: 1.55,
            durReturn: 1.55,
            promoteOverlap: 0.88,
            returnDelay: 0.06,
          }
        : {
            ease: 'power2.inOut',
            durDrop: 0.72,
            durMove: 0.72,
            durReturn: 0.72,
            promoteOverlap: 0.45,
            returnDelay: 0.18,
          },
    [easing]
  );

  const childArr = useMemo(() => Children.toArray(children), [children]);
  const cardNodesRef = useRef([]);
  const orderRef = useRef(childArr.map((_, i) => i));
  const tlRef = useRef(null);
  const intervalRef = useRef(0);
  const isHoveredRef = useRef(false);
  const containerRef = useRef(null);
  const onActiveChangeRef = useRef(onActiveChange);

  useEffect(() => {
    onActiveChangeRef.current = onActiveChange;
  }, [onActiveChange]);

  const stopTimer = () => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = 0;
    }
  };

  const applyOrderInstant = (nextOrder) => {
    const total = childArr.length;
    orderRef.current = nextOrder;
    nextOrder.forEach((cardIdx, slotIdx) => {
      const el = cardNodesRef.current[cardIdx];
      if (el) {
        gsap.killTweensOf(el);
        placeNow(el, makeSlot(slotIdx, cardDistance, verticalDistance, total), skewAmount);
      }
    });
    if (nextOrder.length > 0) {
      onActiveChangeRef.current?.(nextOrder[0]);
    }
  };

  const swapForwardRef = useRef(() => {});
  const swapBackwardRef = useRef(() => {});
  const goToRef = useRef(() => {});

  useImperativeHandle(forwardedRef, () => ({
    next: () => swapForwardRef.current(),
    prev: () => swapBackwardRef.current(),
    goTo: (idx) => goToRef.current(idx),
  }));

  useEffect(() => {
    const total = childArr.length;
    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    orderRef.current = Array.from({ length: total }, (_, i) => i);
    orderRef.current.forEach((cardIdx, slotIdx) => {
      const el = cardNodesRef.current[cardIdx];
      if (el) {
        gsap.killTweensOf(el);
        placeNow(el, makeSlot(slotIdx, cardDistance, verticalDistance, total), skewAmount);
      }
    });

    const animateToOrder = (frontIdx, nextOrder, direction = 'forward') => {
      const elFront = cardNodesRef.current[frontIdx];
      if (!elFront || total < 2) return;

      tlRef.current?.kill();

      if (reduced) {
        applyOrderInstant(nextOrder);
        return;
      }

      orderRef.current = nextOrder;
      onActiveChangeRef.current?.(nextOrder[0]);

      const tl = gsap.timeline();
      tlRef.current = tl;

      const dropY = direction === 'forward' ? '+=320' : '-=120';

      tl.to(elFront, {
        y: dropY,
        opacity: 0,
        duration: config.durDrop * (direction === 'forward' ? 0.58 : 0.42),
        ease: 'power2.in',
      });

      tl.addLabel('promote', `-=${config.durDrop * 0.34}`);
      nextOrder.forEach((cardIdx, slotIdx) => {
        if (cardIdx === frontIdx) return;
        const el = cardNodesRef.current[cardIdx];
        if (!el) return;
        const slot = makeSlot(slotIdx, cardDistance, verticalDistance, total);
        tl.set(el, { zIndex: slot.zIndex }, 'promote');
        tl.to(
          el,
          {
            x: slot.x,
            y: slot.y,
            z: slot.z,
            opacity: 1,
            duration: config.durMove,
            ease: config.ease,
          },
          `promote+=${slotIdx * 0.08}`
        );
      });

      const targetSlotIdx = nextOrder.indexOf(frontIdx);
      const targetSlot = makeSlot(targetSlotIdx, cardDistance, verticalDistance, total);
      tl.addLabel('return', `promote+=${config.durMove * config.returnDelay}`);
      tl.call(() => {
        gsap.set(elFront, { zIndex: targetSlot.zIndex });
      }, undefined, 'return');

      tl.to(
        elFront,
        {
          x: targetSlot.x,
          y: targetSlot.y,
          z: targetSlot.z,
          opacity: 1,
          duration: config.durReturn,
          ease: config.ease,
        },
        'return'
      );
    };

    const swapForward = () => {
      if (orderRef.current.length < 2) return;
      const [front, ...rest] = orderRef.current;
      animateToOrder(front, [...rest, front], 'forward');
    };

    const swapBackward = () => {
      if (orderRef.current.length < 2) return;
      const prevOrder = orderRef.current;
      const last = prevOrder[prevOrder.length - 1];
      animateToOrder(last, [last, ...prevOrder.slice(0, prevOrder.length - 1)], 'backward');
    };

    const goTo = (targetIdx) => {
      const cur = orderRef.current;
      const pos = cur.indexOf(targetIdx);
      if (pos <= 0) return;
      const next = [...cur.slice(pos), ...cur.slice(0, pos)];
      animateToOrder(cur[0], next, 'forward');
    };

    swapForwardRef.current = swapForward;
    swapBackwardRef.current = swapBackward;
    goToRef.current = goTo;

    const startTimer = () => {
      stopTimer();
      if (reduced || paused || isHoveredRef.current || delay <= 0) return;
      intervalRef.current = window.setInterval(swapForward, delay);
    };

    startTimer();

    const node = containerRef.current;
    const onEnter = () => {
      if (!pauseOnHover) return;
      isHoveredRef.current = true;
      tlRef.current?.pause();
      stopTimer();
    };
    const onLeave = () => {
      if (!pauseOnHover) return;
      isHoveredRef.current = false;
      tlRef.current?.play();
      startTimer();
    };

    if (pauseOnHover && node) {
      node.addEventListener('mouseenter', onEnter);
      node.addEventListener('mouseleave', onLeave);
    }

    return () => {
      stopTimer();
      tlRef.current?.kill();
      if (pauseOnHover && node) {
        node.removeEventListener('mouseenter', onEnter);
        node.removeEventListener('mouseleave', onLeave);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [childArr.length, cardDistance, verticalDistance, delay, pauseOnHover, paused, skewAmount, config]);

  const rendered = childArr.map((child, i) =>
    isValidElement(child)
      ? cloneElement(child, {
          key: child.key ?? i,
          ref: (el) => {
            cardNodesRef.current[i] = el;
          },
          style: { width, height, ...(child.props.style ?? {}) },
          onClick: (e) => {
            child.props.onClick?.(e);
            onCardClick?.(i);
          },
        })
      : child
  );

  return (
    <div
      ref={containerRef}
      className="cs-swap-perspective"
      style={{ width, height }}
    >
      <div className="cs-swap-scene">{rendered}</div>
    </div>
  );
});

export default CardSwap;
