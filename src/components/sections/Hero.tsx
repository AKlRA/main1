import { useRef } from 'react';
import { arrived } from '../../motion/arrival';
import { gsap, useGSAP } from '../../motion/gsap';
import TransitionLink from '../chrome/TransitionLink';
import Bend from '../ui/Bend';
import Drafted from '../ui/Drafted';
import Tiles, { type Cell } from '../ui/Tiles';

const BEHIND: Cell[] = [[1, 0, 9], [0, 1, 5], [0, 2, 'ink'], [-1, 2, 13], [6, 2, 4], [3, 1, 'line']];
const FRONT: Cell[] = [[-1, -1, 7], [-2, -1, 'ink'], [-1, -4, 6], [-3, -2, 3], [-5, -1, 'line'], [-7, -1, 16], [-9, -2, 1], [-1, -6, 'line']];
const S_BEHIND: Cell[] = [[1, 0, 9], [0, 1, 5], [0, 2, 'ink'], [5, 2, 13]];
const S_FRONT: Cell[] = [[-1, -3, 7], [-1, -4, 'line'], [-2, -2, 16], [-1, -2, 'ink'], [-3, -1, 3], [-1, -1, 9], [0, -1, 1]];

const LINES = {
  small: ['Websites,', 'software and AI,', 'engineered', 'to earn', 'their keep.'],
  wide: ['Websites, software and AI,', 'engineered to earn', 'their keep.'],
};

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  useGSAP((_, contextSafe) => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.set('.hero-words > *', { opacity: 0, y: 10 });
      gsap.set('.hero-door', { clipPath: 'inset(0 0 100% 0)' });
      void arrived().then(contextSafe!(() => {
        gsap.to('.hero-words > *', { opacity: 1, y: 0, duration: 0.8, delay: 1.25 });
        gsap.to('.hero-door', { clipPath: 'inset(0 0 0% 0)', duration: 0.5, delay: 1.4, stagger: 0.12, ease: 'ax.inOut' });
      }));
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <section ref={root} className="hero grid-lines relative overflow-clip">
      <Tiles wait={700} cells={BEHIND} small={S_BEHIND} />
      {/* He is larger than the page and stands behind the words, which cut into him along the grid. */}
      <div className="absolute aspect-[850/600] above:right-[-24%] above:top-[calc(var(--u)*0.55)] above:w-[max(205%,105svh)] beside:bottom-0 beside:right-[-1%] beside:h-[calc(100%-var(--u)*0.6)]">
        <Bend figure="apollo" eager label="Engraving of a classical statue whose outstretched arm points to your cursor" className="absolute inset-0 size-full" />
      </div>
      <Tiles wait={700} cells={FRONT} small={S_FRONT} />
      <div className="absolute inset-x-0 bottom-(--u) flat:bottom-0">
        <Drafted as="h1" cells breaks={LINES} text="Websites, software and AI, engineered to earn their keep." className="hero-type" />
        <div className="hero-words flex h-[calc(var(--u)*2)] w-[calc(var(--u)*5)] items-center border border-rule bg-paper px-[calc(var(--u)/2)] sm:w-[calc(var(--u)*7)] flat:hidden">
          <p className="max-w-[44ch] leading-[1.4] lg:text-lead">Axoraa is a small team of engineers in Bengaluru. We build the websites, apps and AI tools that businesses run on.</p>
        </div>
        <div className="flex">
          <TransitionLink to="/work" className="hero-door btn h-(--u)">Our work</TransitionLink>
          <TransitionLink to="/team" className="hero-door btn btn-line h-(--u)">Meet the team</TransitionLink>
        </div>
      </div>
    </section>
  );
}
