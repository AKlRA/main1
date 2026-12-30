import { useEffect, useRef } from 'react';
import { engine, roll } from '../../art/engine';
import { damp, frameLoop } from '../../scenes/loop';
import { useReducedMotion } from '../../hooks/useMediaQuery';

/** The calculating machine on its own, working out a price. */
export default function Calculator({ value, className = '' }: { value: number; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const digits = useRef<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);
  const goal = useRef(value);
  const reduced = useReducedMotion();
  useEffect(() => { goal.current = value; }, [value]);
  useEffect(() => {
    const el = canvas.current!;
    const m = engine(el, ['₹', '']);
    const to = () => String(goal.current).padStart(8, '0').split('').map(Number);
    const s = { turn: 0, digits: digits.current, lift: 0 };
    let speed = 0;
    if (reduced) {
      s.digits = to();
      const ro = new ResizeObserver(() => { m.size(el.clientWidth); m.draw(s); });
      ro.observe(el);
      return () => ro.disconnect();
    }
    return frameLoop(el, (dt) => {
      const want = to();
      const busy = want.some((v, i) => Math.abs(v - s.digits[i]) > 0.01);
      roll(s.digits, want, dt);
      speed = damp(speed, busy ? 2.4 : 0.16, 4, dt);
      s.turn += speed * dt;
      m.draw(s);
    }, (w) => { m.size(w); m.draw(s); });
  }, [reduced]);
  return <canvas ref={canvas} role="img" aria-label="Engraving of a brass calculating machine working out a price" className={className} />;
}
