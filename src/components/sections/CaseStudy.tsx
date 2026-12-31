import { useCallback, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { ArrowsLeftRight } from '@phosphor-icons/react';
import { testimonials } from '../../data';
import Drafted from '../ui/Drafted';
import { gsap, useGSAP } from '../../motion/gsap';

export default function CaseStudy() {
  const t = testimonials[0];
  const box = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLImageElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const pos = useRef(0.5);
  const goal = useRef({ v: 0.5 });
  const held = useRef(false);

  const apply = useCallback((v: number) => {
    pos.current = Math.min(0.98, Math.max(0.02, v));
    top.current!.style.clipPath = `inset(0 0 0 ${pos.current * 100}%)`;
    bar.current!.style.left = `${pos.current * 100}%`;
    bar.current!.setAttribute('aria-valuenow', String(Math.round(pos.current * 100)));
  }, []);
  // The handle trails the pointer slightly, so dragging feels weighted rather than stiff.
  const glide = useCallback((v: number) => {
    gsap.to(goal.current, { v, duration: 0.45, ease: 'ax.out', overwrite: true, onUpdate: () => apply(goal.current.v) });
  }, [apply]);

  useGSAP(() => {
    apply(0.5);
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(goal.current, { v: 0.86 }, { v: 0.42, duration: 1.8, ease: 'ax.inOut', immediateRender: false, onUpdate: () => apply(goal.current.v), scrollTrigger: { trigger: box.current, start: 'top 65%', once: true } });
    });
    return () => mm.revert();
  }, { scope: box });

  const at = (e: PointerEvent) => { const b = box.current!.getBoundingClientRect(); glide((e.clientX - b.left) / b.width); };
  const key = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -0.05, ArrowRight: 0.05, Home: -1, End: 1 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    glide(Math.min(0.98, Math.max(0.02, pos.current + step)));
  };

  return (
    <section className="grid-lines border-t border-rule py-[calc(var(--u)*1.5)]">
      <div className="wrap grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <div
            ref={box}
            className="relative aspect-[16/10] cursor-ew-resize touch-pan-y select-none overflow-hidden border border-tint  "
            onPointerDown={(e) => { held.current = true; e.currentTarget.setPointerCapture(e.pointerId); at(e); }}
            onPointerMove={(e) => { if (held.current) at(e); }}
            onPointerUp={() => { held.current = false; }}
            onPointerCancel={() => { held.current = false; }}
          >
            <img src={t.beforeImage} alt="Recreation of the old Zoviq website" draggable={false} loading="lazy" className="absolute inset-0 size-full object-cover" />
            <img ref={top} src={t.afterImage} alt="The new Zoviq website" draggable={false} loading="lazy" className="absolute inset-0 size-full object-cover" />
            <div ref={bar} role="slider" tabIndex={0} aria-label="Compare before and after" aria-valuemin={0} aria-valuemax={100} aria-valuenow={50} onKeyDown={key} className="absolute inset-y-0 left-1/2 -ml-px w-0.5 bg-ink">
              <span className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center bg-ink text-white"><ArrowsLeftRight size={22} /></span>
            </div>
          </div>
          <p className="mt-4 flex justify-between gap-6 text-soft"><span>Before (recreated for illustration)</span><span className="text-right">After</span></p>
        </div>
        <div className="flex flex-col justify-between gap-10 lg:col-span-5">
          <div>
            <Drafted text="A new face for Zoviq" className="max-w-[12ch] text-title" />
            <blockquote className="mt-8 text-head text-text">
              <p>“{t.content}”</p>
            </blockquote>
            <p className="mt-6">{t.clientName}, {t.clientRole.toLowerCase()} of {t.companyName}</p>
          </div>
          <dl className="grid grid-cols-2 border-t border-tint">
            {t.growthStats.map((s) => (
              <div key={s.label} className="flex flex-col pt-5">
                <dt className="order-last text-soft">{s.label}</dt>
                <dd className="display tabular text-title text-ink">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
