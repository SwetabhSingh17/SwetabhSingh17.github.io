import { useEffect, useRef } from 'react';
import '../styles/MagnetLines.css';

/**
 * MagnetLines — Interactive cursor-tracking magnetic line grid adapted
 * to the dark editorial portfolio system (pure CSS, rAF-throttled,
 * IntersectionObserver-gated, reduced-motion safe).
 */
export function MagnetLines({
  rows = 9,
  columns = 9,
  containerSize,
  width = '100%',
  height = '100%',
  lineColor = 'rgba(237, 231, 220, 0.13)',
  lineWidth = '1px',
  lineHeight = '26px',
  baseAngle = -10,
  className = '',
  style = {},
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced) return undefined;

    const items = Array.from(container.querySelectorAll('.magnet-line'));
    if (!items.length) return undefined;

    let isVisible = true;
    let rafId = 0;
    let pointer = null;

    const updateAngles = () => {
      rafId = 0;
      if (!isVisible || !pointer) return;
      const { x, y } = pointer;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const rect = item.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const angle = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
        item.style.setProperty('--rotate', `${angle.toFixed(1)}deg`);
      }
    };

    const schedule = (x, y) => {
      pointer = { x, y };
      if (!rafId && isVisible) {
        rafId = requestAnimationFrame(updateAngles);
      }
    };

    const handlePointerMove = (e) => {
      schedule(e.clientX, e.clientY);
    };

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? false;
      },
      { threshold: 0.02 }
    );
    io.observe(container);

    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    // Seed initial subtle field converging near the section center-right
    const box = container.getBoundingClientRect();
    schedule(box.left + box.width * 0.68, box.top + box.height * 0.48);

    return () => {
      io.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [rows, columns]);

  const total = rows * columns;

  return (
    <div
      ref={containerRef}
      className={`magnet-lines-grid ${className}`.trim()}
      style={{
        gridTemplateColumns: `repeat(${columns}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
        width: containerSize ?? width,
        height: containerSize ?? height,
        ...style,
      }}
      aria-hidden="true"
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className="magnet-line"
          style={{
            backgroundColor: lineColor,
            width: lineWidth,
            height: lineHeight,
            '--rotate': `${baseAngle}deg`,
          }}
        />
      ))}
    </div>
  );
}

export default MagnetLines;
