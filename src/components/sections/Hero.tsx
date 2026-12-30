import { useRef } from 'react';
import { gsap, SplitText, useGSAP } from '../../motion/gsap';
import { openQuote } from '../../data/contact';
import TransitionLink from '../chrome/TransitionLink';
import Bend from '../ui/Bend';
import Rosette from '../ui/Rosette';
import Tiles, { type Cell } from '../ui/Tiles';

const BEHIND: Cell[] = [[0, 1, 5], [1, 2, 'line'], [0, 3, 'ink'], [-1, 0, 13], [-2, 1, 'line'], [4, 0, 9], [-1, 3, 'line']];
const FRONT: Cell[] = [[-1, -1, 7], [-2, -1, 'ink'], [-1, -3, 6], [-3, -2, 3], [-2, -2, 'line'], [-6, -1, 16], [-4, -1, 'line'], [-1, -5, 'ink'], [-8, -1, 1]];
const S_BEHIND: Cell[] = [[0, 0, 5], [1, 1, 'line'], [7, 0, 'ink'], [0, 3, 13]];
const S_FRONT: Cell[] = [[-1, -1, 7], [-1, -2, 'ink'], [-1, -4, 3], [-1, -5, 'line']];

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
    <section ref={root} className="relative flex h-[max(100svh,42rem)] flex-col overflow-clip pt-(--nav) lg:h-[max(100svh,38rem)] flat:h-[max(100svh,20rem)]">
      <div className="absolute inset-x-0 bottom-0 top-(--nav)">
        <Rosette className="absolute right-[-42%] top-[-14%] w-[152%] above:lg:w-[120%] beside:right-[-7%] beside:top-1/2 beside:w-[max(62vw,100svh)] beside:-translate-y-[58%]" />
        <Tiles cells={BEHIND} small={S_BEHIND} />
        {/* Life size and more: he is cropped by the page and stands behind the words, like the portrait on a note. */}
        <div className="absolute aspect-[850/600] above:right-[-14%] above:top-[3%] above:w-[max(140%,76svh)] beside:bottom-0 beside:right-[-2%] beside:h-[94%]">
          <Bend figure="apollo" label="Engraving of a classical statue whose outstretched arm points to your cursor" className="absolute inset-0 size-full" />
        </div>
        <Tiles cells={FRONT} small={S_FRONT} />
      </div>
      <div className="relative mt-auto w-[calc(var(--u)*7)] border-r border-t border-ink bg-paper px-(--gutter) pb-7 pt-6 lg:w-[calc(var(--u)*9.4)] lg:pb-(--u) lg:pt-[calc(var(--u)*0.7)] flat:w-[34rem] flat:pb-5">
        <h1 className="hero-title text-display">Websites, software and AI, engineered to earn their keep.</h1>
        <p className="hero-rest mt-4 max-w-[46ch] flat:hidden text-soft lg:mt-6 lg:text-lead">Axoraa is a small team of engineers in Bengaluru. We design and build the websites, apps and AI tools that businesses run on.</p>
        <div className="hero-rest mt-6 flex gap-2 lg:mt-8">
          <TransitionLink to="/work" className="btn max-lg:px-4">See the work</TransitionLink>
          <button type="button" onClick={openQuote} className="btn btn-line max-lg:px-3.5">Get a free quote</button>
        </div>
      </div>
    </section>
  );
}
