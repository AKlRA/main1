import { ArrowUp } from '@phosphor-icons/react';
import { CONTACT, openQuote } from '../../data/contact';
import { useScrollApi } from '../../motion/scrollContext';
import TransitionLink from '../chrome/TransitionLink';
import Bend from '../ui/Bend';
import Mark from '../ui/Mark';
import Tiles, { type Cell } from '../ui/Tiles';

const WIDE: Cell[] = [
  [1, 1, 9], [2, 2, 'line'], [3, 1, 'ink'], [0, 3, 13], [5, 0, 'line'], [6, 1, 3],
  [9, 2, 'line'], [18, 1, 0], [18, 2, 'line'], [19, 3, 'ink'], [12, 7, 'line'], [13, 8, 17], [15, 8, 'hatch', 2, 1], [18, 8, 4], [19, 7, 6], [11, 9, 'ink'], [17, 9, 'line'], [18, 9, 'ink', 2, 1], [10, 8, 11],
];
const SMALL: Cell[] = [[0, 0, 9], [1, 0, 'ink'], [6, 0, 5], [0, -2, 'line'], [7, -1, 'ink'], [6, -2, 6]];
const PAGES = [
  { label: 'Work', to: '/work' }, { label: 'Services', to: '/#services' }, { label: 'Process', to: '/#process' }, { label: 'Team', to: '/team' }, { label: 'Pricing', to: '/pricing' },
];

export default function Footer() {
  const { scrollTo } = useScrollApi();
  return (
    <footer id="contact" className="relative overflow-clip">
      <section className="joints relative lg:h-[calc(var(--u)*10)]">
        <Tiles cells={WIDE} small={SMALL} />
        <div className="relative z-10 pt-[calc(var(--nav)+var(--u)/2)] lg:static lg:pt-0">
          {/* The headline sits on a stepped block of tiles, which the iron hand reaches for. */}
          <div data-surface="ink" className="leaf-alt relative bg-ink text-white [--leaf:min(calc(var(--u)*1.2),3.5rem)] lg:[--leaf:calc(var(--u)*1.2)] max-lg:mx-(--gutter) lg:absolute lg:left-[calc(var(--u)*10)] lg:top-[calc(var(--u)*2)] lg:h-[calc(var(--u)*4)] lg:w-[calc(var(--u)*8)]">
            <span aria-hidden className="leaf absolute -bottom-(--u) -left-(--u) size-(--u) bg-ink max-lg:hidden" />
            <div className="flex h-full flex-col justify-center gap-[clamp(0.75rem,1.4vw,1.75rem)] p-6 text-right lg:px-(--u) lg:py-4">
              <h2 className="text-display">Put your idea <br className="max-lg:hidden" /><span className="font-semibold">in good hands</span></h2>
              <p className="ml-auto max-w-[36ch] text-lead">Tell us what you want to build. An engineer reads every request and replies within one working day.</p>
            </div>
          </div>
          <div className="flex justify-end max-lg:mx-(--gutter) lg:absolute lg:left-[calc(var(--u)*14)] lg:top-[calc(var(--u)*6)]">
            <button type="button" onClick={openQuote} className="btn btn-night">Get a quote</button>
            <TransitionLink to="/work" className="btn btn-line">See the work</TransitionLink>
          </div>
        </div>
        <div className="relative z-10 mt-6 aspect-[1480/1240] w-[112%] lg:absolute lg:bottom-0 lg:left-0 lg:mt-0 lg:w-[calc(var(--u)*11.4)]">
          <Bend figure="iron" label="Engraving of a sixteenth-century mechanical arm whose hand follows your pointer" className="absolute inset-0 size-full" />
        </div>
      </section>

      <div data-surface="ink" className="relative z-20 bg-night text-white">
        <div className="grid lg:grid-cols-[calc(var(--u)*3)_1fr]">
          <TransitionLink to="/" aria-label="Axoraa, home" className="grid h-[calc(var(--u)*3)] place-items-center bg-ink outline-offset-[-6px] max-lg:w-[calc(var(--u)*3)]"><Mark className="size-1/2" /></TransitionLink>
          <div className="grid content-center gap-x-(--u) gap-y-8 px-(--gutter) py-10 sm:grid-cols-2 lg:grid-cols-4">
            <div><p>Axoraa</p><p className="mt-2 text-white/75">{CONTACT.city}</p></div>
            <div className="flex flex-col items-start gap-2">
              <a href={`mailto:${CONTACT.email}`} className="link">{CONTACT.email}</a>
              <a href={CONTACT.phoneHref} className="link tabular">{CONTACT.phoneDisplay}</a>
              <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noopener noreferrer" className="link">WhatsApp</a>
            </div>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2">
              {PAGES.map((p) => <li key={p.to}><TransitionLink to={p.to} className="link">{p.label}</TransitionLink></li>)}
            </ul>
            <div className="flex flex-col items-start gap-2">
              <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" className="link">LinkedIn</a>
              <a href={CONTACT.github} target="_blank" rel="noopener noreferrer" className="link">GitHub</a>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 px-(--gutter) py-3 text-sm text-white/75">
          <p>© 2026 Axoraa. Engravings from the <a href="https://wellcomecollection.org/" target="_blank" rel="noopener noreferrer" className="link">Wellcome Collection</a>, the Cleveland Museum of Art and the Art Institute of Chicago.</p>
          <button type="button" onClick={() => scrollTo(0)} className="inline-flex min-h-11 items-center gap-2 text-white">Back to top <ArrowUp size={16} /></button>
        </div>
      </div>
    </footer>
  );
}
