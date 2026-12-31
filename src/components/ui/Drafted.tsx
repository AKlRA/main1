import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { arrived } from '../../motion/arrival';
import { gsap } from '../../motion/gsap';
import { columns, unit } from '../../lib/grid';
import { useReducedMotion } from '../../hooks/useMediaQuery';

/** Names that keep their capitals. */
const NAMES = /^(AI|Axoraa|Zoviq|Bengaluru)\W*$/;

interface Props {
  as?: 'h1' | 'h2' | 'p';
  text: string;
  className?: string;
  style?: CSSProperties;
  /** Put every line in a paper cell of its own that ends on the grid. */
  cells?: boolean;
  /** Where to break the text, where it matters. Otherwise the browser decides. */
  breaks?: { small: string[]; wide: string[] };
}

/** A heading that is measured, then drawn: a dimension line goes across the top and a pen runs along every line of text. */
export default function Drafted({ as: Tag = 'h2', text, className = '', style, cells, breaks }: Props) {
  const root = useRef<HTMLHeadingElement>(null);
  const done = useRef(false);
  const reduced = useReducedMotion();
  const words = text.split(' ');
  // Which words share a line. Null while the browser is asked.
  const [lines, setLines] = useState<string[][] | null>(null);

  useLayoutEffect(() => {
    if (lines) return;
    if (breaks) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLines((columns() === 6 ? breaks.small : breaks.wide).map((l) => l.split(' ')));
      return;
    }
    const out: string[][] = [];
    let top = -1e9;
    root.current!.querySelectorAll<HTMLElement>('[data-w]').forEach((w) => {
      if (Math.abs(w.offsetTop - top) > 4) { out.push([]); top = w.offsetTop; }
      out[out.length - 1].push(w.textContent!);
    });
    // Where the lines break is only known once the browser has set them.
    setLines(out);
  }, [lines, breaks]);
  useEffect(() => {
    let w = window.innerWidth;
    const again = () => { if (window.innerWidth !== w) { w = window.innerWidth; setLines(null); } };
    window.addEventListener('resize', again);
    if (!document.fonts.check("400 20px 'Special Gothic Variable'")) void document.fonts.ready.then(() => setLines(null));
    return () => window.removeEventListener('resize', again);
  }, [text]);

  useLayoutEffect(() => {
    if (!lines) return;
    const el = root.current!;
    const rows = Array.from(el.querySelectorAll<HTMLElement>('.drafted-line')), inks = rows.map((r) => r.querySelector<HTMLElement>('[data-ink]')!), pens = rows.map((r) => r.querySelector<HTMLElement>('.drafted-pen')!);
    const widths = inks.map((i) => i.querySelector<HTMLElement>('[data-text]')!.offsetWidth);
    if (cells) {
      const u = unit(), lh = rows[0].offsetHeight;
      inks.forEach((c, i) => { c.style.width = `${Math.ceil((widths[i] + u * 0.62) / u) * u}px`; });
      // The last cell reaches down to the next line of the grid.
      const all = lh * rows.length;
      inks[inks.length - 1].style.height = `${lh + Math.ceil(all / u - 0.02) * u - all}px`;
      el.style.height = `${Math.ceil(all / u - 0.02) * u}px`;
    }
    if (reduced || done.current) return;
    const pad = cells ? unit() / 2 : 0, wide = Math.max(...widths), ruler = el.querySelector<HTMLElement>('[data-ruler]')!;
    ruler.style.left = `${pad}px`; ruler.style.width = `${wide}px`; ruler.querySelector('[data-n]')!.textContent = String(Math.round(wide));
    gsap.set(inks, { clipPath: 'inset(0 100% 0 0)' });
    let tl: gsap.core.Timeline | undefined, live = true;
    const draw = () => {
      done.current = true;
      tl = gsap.timeline();
      tl.set(ruler, { opacity: 1 }).fromTo(ruler, { clipPath: 'inset(-20px 100% -20px 0)' }, { clipPath: 'inset(-20px -2px -20px -2px)', duration: 0.5, ease: 'ax.inOut' });
      rows.forEach((_, i) => {
        const at = { x: 0 }, note = pens[i].firstElementChild as HTMLElement, cell = inks[i].offsetWidth, y = (i * 100 + 76.8).toFixed(1);
        const place = () => {
          pens[i].style.transform = `translateX(${pad + at.x}px)`;
          note.textContent = `X ${at.x.toFixed(1).padStart(6, '0')} Y ${y.padStart(5, '0')}`;
          inks[i].style.clipPath = `inset(0 ${Math.max(0, cell - pad - at.x)}px 0 0)`;
        };
        const go = 0.3 + i * 0.17;
        tl!.set(pens[i], { opacity: 1 }, go)
          .to(at, { x: widths[i], duration: 0.5 + widths[i] / 900, ease: 'power2.inOut', onStart: place, onUpdate: place }, go)
          .to(inks[i], { clipPath: 'inset(0 0px 0 0)', duration: 0.25 })
          .to(pens[i], { opacity: 0, duration: 0.35 }, '>-0.1');
      });
      // The readings go once they have been read, so that copying the heading copies only the heading.
      tl.to(ruler, { opacity: 0, duration: 0.5 }, '>0.5').add(() => el.querySelectorAll('.note').forEach((n) => { n.textContent = ''; }));
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); void arrived().then(() => { if (live) draw(); }); } }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(el);
    return () => { live = false; io.disconnect(); tl?.kill(); gsap.set(inks, { clipPath: 'none' }); gsap.set([...pens, ruler], { opacity: 0 }); };
  }, [lines, cells, reduced]);

  const word = (w: string) => (NAMES.test(w) ? <span className="keep">{w}</span> : w);
  return (
    <Tag ref={root} className={`relative [--mark:var(--color-ink)] [[data-surface=night]_&]:[--mark:rgb(255_255_255/0.75)] ${className}`} style={style}>
      {!lines ? words.map((w, i) => <Fragment key={i}><span data-w className="inline-block">{word(w)}</span> </Fragment>) : (
        <>
          <span data-ruler aria-hidden className="pointer-events-none absolute -top-3 h-2.5 border-x border-(--mark) opacity-0"><span className="absolute inset-x-0 top-1/2 h-px bg-(--mark)" /><span data-n className="note absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-(--mark)" /></span>
          {lines.map((l, i) => (
            <span key={i} className="drafted-line whitespace-nowrap">
              <span data-ink className={cells ? 'drafted-cell block' : 'block'}><span data-text className="inline-block">{l.map((w, k) => <Fragment key={k}>{word(w)}{k < l.length - 1 ? ' ' : ''}</Fragment>)}</span>{' '}</span>
              <span aria-hidden className="drafted-pen"><span className="note absolute bottom-full left-1 mb-0.5 text-(--mark)" /></span>
            </span>
          ))}
        </>
      )}
    </Tag>
  );
}
