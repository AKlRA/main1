import { useMemo } from 'react';

/** A banknote rosette: a few closed curves, phase-shifted, that weave into a lace ring. */
export default function Rosette({ inner = 0.8, petals = 18, strands = 9, className = '' }: { inner?: number; petals?: number; strands?: number; className?: string }) {
  const paths = useMemo(() => {
    const mid = (1 + inner) / 2;
    const amp = (1 - inner) / 2;
    return Array.from({ length: strands }, (_, s) => {
      const phase = (s / strands) * Math.PI * 2;
      let d = '';
      for (let i = 0; i <= 720; i++) {
        const t = (i / 720) * Math.PI * 2;
        const r = 100 * (mid + amp * 0.98 * Math.sin(petals * t + phase) * (0.72 + 0.28 * Math.cos((petals / 2) * t)));
        d += `${i ? 'L' : 'M'}${(Math.cos(t) * r).toFixed(2)} ${(Math.sin(t) * r).toFixed(2)}`;
      }
      return `${d}Z`;
    });
  }, [inner, petals, strands]);
  return (
    <svg viewBox="-101 -101 202 202" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="0.32">
      {paths.map((d) => <path key={d.slice(0, 24)} d={d} />)}
    </svg>
  );
}
