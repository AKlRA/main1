import { faqData } from '../../data/faq';
import QuoteForm from '../ui/QuoteForm';
import Drafted from '../ui/Drafted';
import Tiles, { type Cell } from '../ui/Tiles';

const WIDE: Cell[] = [[0, -2, 13], [0, -1, 'ink'], [1, -1, 3], [2, -1, 'line'], [8, -1, 6], [19, 2, 5], [19, 3, 'ink'], [19, -2, 9], [19, -1, 'line']];
const DEPENDS = [
  { name: 'What it has to do', text: 'A page that explains your offer is a smaller job than a system your team works in all day.' },
  { name: 'What it connects to', text: 'Payments, stock, a CRM or an older database each add work, and some add more than others.' },
  { name: 'What exists already', text: 'Finished copy, photos and a brand save time. We can also start from nothing.' },
  { name: 'When you need it', text: 'A fixed date can change what we build first and what waits for a second release.' },
];

export default function Quote() {
  return (
    <div className="pb-(--u)">
      <section className="grid-lines relative overflow-clip border-b border-rule pt-(--nav)">
        <Tiles cells={WIDE} small={[]} />
        <div className="relative grid gap-10 px-(--gutter) py-12 lg:grid-cols-[1fr_minmax(0,calc(var(--u)*9))] lg:gap-(--u) lg:py-[calc(var(--u)*0.9)] lg:pr-[calc(var(--u)*1.5)]">
          <div className="lg:pt-[calc(var(--u)*0.6)]">
            <Drafted as="h1" text="Let’s talk about your idea" className="max-w-[11ch] text-display" />
            <p className="mt-6 max-w-[40ch] text-lead text-soft">We don’t publish a price list, because no two projects are the same size. Tell us what you want to build. The scope and the price come back in writing, free of charge, and you decide from there.</p>
          </div>
          <div id="quote-form" className="scroll-mt-[calc(var(--nav)+1rem)] border border-ink bg-white p-6 md:p-9">
            <QuoteForm source="Quotation page" />
          </div>
        </div>
      </section>

      <section className="grid gap-x-(--u) gap-y-10 px-(--gutter) pt-24 lg:grid-cols-12 lg:pt-32">
        <Drafted text="What the price depends on" className="max-w-[12ch] text-title lg:col-span-4" />
        <dl className="grid gap-x-(--u) gap-y-10 sm:grid-cols-2 lg:col-span-8">
          {DEPENDS.map((d) => <div key={d.name}><dt className="display low text-head">{d.name}</dt><dd className="mt-2 max-w-[44ch] text-soft">{d.text}</dd></div>)}
        </dl>
      </section>

      <section className="grid gap-x-(--u) gap-y-10 px-(--gutter) pt-24 lg:grid-cols-12 lg:pt-32">
        <Drafted text="Common questions" className="text-title lg:col-span-4" />
        <dl className="border-t border-rule lg:col-span-8">
          {faqData.map((f) => <div key={f.q} className="border-b border-rule py-7"><dt className="display low text-head">{f.q}</dt><dd className="mt-3 max-w-[66ch] text-soft">{f.a}</dd></div>)}
        </dl>
      </section>
    </div>
  );
}
