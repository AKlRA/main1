import { useRef } from 'react';
import { gsap, SplitText, useGSAP } from '../../motion/gsap';
import { openQuote } from '../../data/contact';
import TransitionLink from '../chrome/TransitionLink';
import Bend from '../ui/Bend';
import Tiles, { type Cell } from '../ui/Tiles';

const BEHIND: Cell[] = [[1, 0, 1], [0, 1, 5], [-11, -1, 13], [-13, -2, 'line'], [-14, -1, 'line'], [-2, -8, 'line'], [-3, -9, 'line'], [-9, -8, 'line']];
const FRONT: Cell[] = [
  [-1, -7, 'ink'], [-5, -4, 3], [-7, -3, 'line'], [-8, -2, 9], [-3, -3, 'line'], [-1, -4, 6], [-2, -5, 'line'],
  [-7, -1, 1], [-6, -1, 16], [-5, -2, 'line'], [-4, -1, 4], [-3, -2, 'ink'], [-2, -1, 13], [-1, -2, 'line'], [-1, -1, 7], [-6, -2, 17], [-9, -1, 'ink'], [-3, -1, 15],
];
const S_BEHIND: Cell[] = [[0, -6, 1], [1, -5, 'line']];
const S_FRONT: Cell[] = [[-1, -1, 13], [-2, -1, 'ink'], [-3, -2, 3], [-1, -3, 'line'], [-4, -1, 6], [-5, -2, 'line'], [-2, -2, 'line'], [-6, -1, 9]];

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const split = SplitText.create('.hero-title', { type: 'lines', mask: 'lines', autoSplit: true, onSplit: (s) => gsap.from(s.lines, { yPercent: 115, duration: 1, stagger: 0.08, ease: 'ax.out' }) });
      gsap.from('.hero-rest', { opacity: 0, y: 14, duration: 0.8, delay: 0.4, stagger: 0.08 });
      return () => split.revert();
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <section ref={root} className="joints joints-up relative overflow-clip lg:h-[max(100svh,calc(var(--u)*9.4))]">
      <Tiles cells={BEHIND} small={S_BEHIND} />
      <div className="relative z-20 px-(--gutter) pt-[calc(var(--nav)+var(--u))] lg:w-[calc(var(--u)*10.5)] lg:pl-[calc(var(--u)*2)] lg:pr-0 lg:pt-[max(calc(var(--u)*2),calc(50svh-var(--u)*3.4))]">
        <h1 className="hero-title max-w-[15ch] text-display">Websites and apps that bring business, not just beauty.</h1>
        <p className="hero-rest mt-6 max-w-[min(38ch,80vw)] lg:max-w-[min(38ch,calc(var(--u)*6.4))] text-lead text-soft">Axoraa is a team of senior developers in Bengaluru. We design and build fast websites, apps and automations that earn their keep.</p>
        <div className="hero-rest mt-8 flex">
          <TransitionLink to="/work" className="btn">See the work</TransitionLink>
          <button type="button" onClick={openQuote} className="btn btn-line">Get a quote</button>
        </div>
      </div>
      <div className="relative z-10 mt-8 aspect-[850/600] w-full lg:absolute lg:bottom-0 lg:right-0 lg:mt-0 lg:w-[calc(var(--u)*11)]">
        <Bend figure="apollo" label="Engraving of a classical statue whose outstretched arm points to your cursor" className="absolute inset-0 size-full" />
      </div>
      <Tiles cells={FRONT} small={S_FRONT} className="z-10" />
    </section>
  );
}
