import { useRef } from 'react';
import { gsap, SplitText, useGSAP } from '../../motion/gsap';
import { openQuote } from '../../data/contact';
import { FIGURES } from '../../engrave/figures';
import TransitionLink from '../chrome/TransitionLink';
import Engraving from '../ui/Engraving';

/** Tile size follows the figure so the grid behind it and the tiles that turn always line up. */
const cell = (w: number) => w / (window.matchMedia('(min-width: 1024px)').matches ? 10 : 7);
const ACCENTS: [number, number][] = [[0.75, 0.05], [0.95, 0.35], [0.05, 0.75], [0.35, 0.95], [0.85, 0.85]];

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const split = SplitText.create('.hero-title', { type: 'lines', mask: 'lines', autoSplit: true, onSplit: (s) => gsap.from(s.lines, { yPercent: 105, duration: 1.1, stagger: 0.09, ease: 'ax.out' }) });
      gsap.from('.hero-rest', { opacity: 0, y: 16, duration: 0.9, delay: 0.45, stagger: 0.08 });
      gsap.to('.hero-figure', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 } });
      return () => split.revert();
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <section ref={root} className="relative overflow-hidden">
      <div className="relative flex min-h-[100svh] flex-col lg:block">
        <div className="hero-figure relative order-2 mx-auto mt-4 aspect-square w-full max-w-[38rem] [--cell:calc(100%/7)] lg:absolute lg:right-0 lg:top-(--nav) lg:mt-0 lg:h-[calc(100svh-var(--nav))] lg:w-auto lg:max-w-[62vw] lg:[--cell:10%]">
          <div className="tile-grid absolute inset-0" aria-hidden />
          <Engraving pose={FIGURES.horse} cell={cell} accents={ACCENTS} dissolve={0.75} className="absolute inset-0 size-full" label="Engraving of an ancient Greek bronze horse's head that turns to follow your pointer" />
        </div>
        <div className="wrap pointer-events-none relative order-1 flex flex-col justify-center pt-28 lg:min-h-[100svh] lg:pb-16">
          <h1 className="hero-title max-w-[11.5ch] text-[clamp(2.75rem,6vw,6rem)] leading-[1.0]">Websites and apps that bring business, not just beauty.</h1>
          <p className="hero-rest mt-7 max-w-[40ch] text-lead text-soft">Axoraa is a team of senior developers in Bengaluru. We design and build fast websites, apps and automations that earn their keep.</p>
          <div className="hero-rest pointer-events-auto mt-9 flex flex-wrap gap-3">
            <button type="button" onClick={openQuote} className="btn">Get a quote</button>
            <TransitionLink to="/#work" className="btn btn-line">See the work</TransitionLink>
          </div>
        </div>
      </div>
    </section>
  );
}
