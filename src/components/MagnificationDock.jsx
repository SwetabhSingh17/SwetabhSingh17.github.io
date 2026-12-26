import {
  AnimatePresence,
  motion as Motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useRef,
  useState,
} from 'react';
import '../styles/MagnificationDock.css';

function DockItem({
  children,
  className = '',
  onClick,
  active = false,
  label,
  mouseX,
  spring,
  distance,
  magnification,
  baseItemSize,
  reducedMotion,
}) {
  const ref = useRef(null);
  const isHovered = useMotionValue(0);

  // Measure relative to viewport (clientX matches getBoundingClientRect().x).
  const mouseDistance = useTransform(mouseX, (val) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return Infinity;
    return val - rect.x - rect.width / 2;
  });

  const targetSize = useTransform(
    mouseDistance,
    [-distance, 0, distance],
    [baseItemSize, reducedMotion ? baseItemSize : magnification, baseItemSize]
  );
  const size = useSpring(targetSize, spring);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick?.();
    }
  };

  return (
    <Motion.button
      ref={ref}
      type="button"
      style={{
        width: reducedMotion ? baseItemSize : size,
        height: reducedMotion ? baseItemSize : size,
      }}
      onHoverStart={() => isHovered.set(1)}
      onHoverEnd={() => isHovered.set(0)}
      onFocus={() => isHovered.set(1)}
      onBlur={() => isHovered.set(0)}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      className={`mag-dock-item ${active ? 'is-active' : ''} ${className}`}
      aria-label={typeof label === 'string' ? label : undefined}
      aria-current={active ? 'location' : undefined}
    >
      {Children.map(children, (child) =>
        isValidElement(child) ? cloneElement(child, { isHovered }) : child
      )}
      {active && <span className="mag-dock-active-dot" aria-hidden="true" />}
    </Motion.button>
  );
}

function DockLabel({ children, className = '', isHovered }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!isHovered) return undefined;
    return isHovered.on('change', (latest) => {
      setIsVisible(latest === 1);
    });
  }, [isHovered]);

  return (
    <AnimatePresence>
      {isVisible && (
        <Motion.span
          initial={{ opacity: 0, y: 2 }}
          animate={{ opacity: 1, y: -8 }}
          exit={{ opacity: 0, y: 2 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className={`mag-dock-label ${className}`}
          role="tooltip"
          style={{ x: '-50%' }}
        >
          {children}
        </Motion.span>
      )}
    </AnimatePresence>
  );
}

function DockIcon({ children, className = '' }) {
  return <span className={`mag-dock-icon ${className}`}>{children}</span>;
}

/**
 * MagnificationDock — macOS-inspired spring magnification dock adapted
 * to the portfolio's dark editorial hairline system (pure CSS, clientX fix,
 * keyboard activation, reduced-motion safe, no accent fills or glows).
 */
export function MagnificationDock({
  items,
  className = '',
  spring = { mass: 0.1, stiffness: 150, damping: 12 },
  magnification = 62,
  distance = 170,
  panelHeight = 58,
  baseItemSize = 44,
}) {
  const mouseX = useMotionValue(Infinity);
  const reducedMotion = useReducedMotion();

  return (
    <div className={`mag-dock-outer ${className}`}>
      <Motion.nav
        aria-label="Primary navigation dock"
        className="mag-dock-panel"
        style={{ height: panelHeight }}
        onMouseMove={(e) => {
          mouseX.set(e.clientX);
        }}
        onMouseLeave={() => {
          mouseX.set(Infinity);
        }}
      >
        {items.map((item) => (
          <DockItem
            key={item.id ?? item.label}
            label={item.label}
            active={item.active}
            onClick={item.onClick}
            className={item.className}
            mouseX={mouseX}
            spring={spring}
            distance={distance}
            magnification={magnification}
            baseItemSize={baseItemSize}
            reducedMotion={reducedMotion}
          >
            <DockIcon>{item.icon}</DockIcon>
            <DockLabel>{item.label}</DockLabel>
          </DockItem>
        ))}
      </Motion.nav>
    </div>
  );
}

export default MagnificationDock;
