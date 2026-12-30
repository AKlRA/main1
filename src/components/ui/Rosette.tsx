import { useEffect, useRef } from 'react';
import { ink } from '../../art/palette';

/** Middle radius, swing, lobes, and how many copies weave the band, all relative to the edge at 1. */
type Band = [number, number, number, number];
const LAYERS: Band[][] = [
  [[0.84, 0.13, 26, 9], [0.5, 0.15, 14, 8]],
  [[0.67, 0.2, 18, 10], [0.27, 0.13, 8, 7]],
];

/** The woven line pattern from the background of a banknote. Printed once on two sheets, which CSS then turns against each other. */
export default function Rosette({ className = '', alpha = 0.34 }: { className?: string; alpha?: number }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sheets = Array.from(root.current!.querySelectorAll('canvas'));
    const print = () => {
      const w = root.current!.clientWidth, d = Math.min(window.devicePixelRatio || 1, 2);
      if (!w) return;
      sheets.forEach((c, k) => {
        c.width = c.height = Math.round(w * d);
        const g = c.getContext('2d')!, R = (c.width / 2) * 0.98;
        g.translate(c.width / 2, c.height / 2);
        g.strokeStyle = ink(alpha); g.lineWidth = Math.max(0.7, w / 1100) * d;
        LAYERS[k].forEach(([mid, swing, lobes, copies]) => {
          for (let i = 0; i < copies; i++) {
            g.beginPath();
            const n = lobes * 28;
            for (let j = 0; j <= n; j++) {
              const a = (j / n) * Math.PI * 2, r = R * (mid + swing * Math.cos(lobes * a + (i / copies) * Math.PI * 2));
              g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            g.stroke();
          }
        });
      });
    };
    let t = 0;
    const ro = new ResizeObserver(() => { window.clearTimeout(t); t = window.setTimeout(print, sheets[0].width > 300 ? 160 : 0); });
    ro.observe(root.current!);
    return () => { ro.disconnect(); window.clearTimeout(t); };
  }, [alpha]);
  return (
    <div ref={root} aria-hidden className={`pointer-events-none aspect-square ${className}`}>
      <canvas className="turn absolute inset-0 size-full" />
      <canvas className="turn turn-back absolute inset-0 size-full" />
    </div>
  );
}
