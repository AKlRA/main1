import { useEffect, useRef, useState } from 'react';
import type { Plate, PlateOptions, Pose } from '../../engrave/Plate';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import { webglAvailable } from '../../lib/webgl';

interface Props extends Omit<PlateOptions, 'reduced'> {
  pose: Pose;
  className?: string;
  /** Describe the figure when it carries meaning; omit when it is decoration. */
  label?: string;
}

/** Mounts a live engraving. three.js and the model load only once the figure is near the screen. */
export default function Engraving({ pose, className = '', label, cell, accents, dissolve }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const plate = useRef<Plate | null>(null);
  const wanted = useRef(pose);
  const options = useRef({ cell, accents, dissolve });
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    wanted.current = pose;
    plate.current?.show(pose).catch(() => {});
  }, [pose]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let live = true;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        if (!webglAvailable()) { setFailed(true); return; }
        import('../../engrave/Plate')
          .then(({ Plate }) => {
            if (!live) return;
            plate.current = new Plate(el, { ...options.current, reduced });
            return plate.current.show(wanted.current);
          })
          .catch(() => live && setFailed(true));
      },
      { rootMargin: '60% 0px' },
    );
    io.observe(el);
    return () => {
      live = false;
      io.disconnect();
      plate.current?.dispose();
      plate.current = null;
    };
  }, [reduced]);

  if (failed) {
    return <img src={`/figures/${pose.model}.webp`} alt={label ?? ''} className={`object-contain ${className}`} />;
  }
  return <canvas key={String(reduced)} ref={canvas} className={className} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} />;
}
