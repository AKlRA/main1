import { useState } from 'react';
import { Check, Minus } from '@phosphor-icons/react';
import { pricingPlans } from '../../data';
import { comparisonData, faqData, type PlanId, type Tier } from '../../data/pricing';
import Calculator from '../ui/Calculator';
import Tiles, { type Cell } from '../ui/Tiles';
import { openQuote } from '../../data/contact';

const WIDE: Cell[] = [[18, 1, 5], [19, 2, 'line'], [17, 2, 'line'], [19, 4, 'ink'], [18, 5, 3], [11, 2, 'line'], [12, 1, 9], [0, 4, 13], [0, 5, 'line'], [11, 5, 'ink']];
const SMALL: Cell[] = [];
/** What the machine shows for each plan, in rupees. */
const FROM: Record<string, number> = { landing: 20000, custom: 45000, software: 0 };

const PLANS: { id: PlanId; short: string }[] = [{ id: 'landing', short: 'Landing page' }, { id: 'custom', short: 'Custom website' }, { id: 'software', short: 'Software and CRM' }];

function Cell({ text, status }: { text: string; status: Tier }) {
  if (status === 'none') return <span className="inline-flex items-center gap-2 text-soft"><Minus size={16} className="shrink-0" /> Not included</span>;
  return <span className="inline-flex items-start gap-2"><Check size={16} weight="bold" className="mt-1 shrink-0 text-ink" /> {text}</span>;
}

export default function Pricing() {
  const [shown, setShown] = useState<PlanId>('custom');
  const [sum, setSum] = useState(FROM.landing);
  return (
    <div className="joints relative overflow-clip px-(--gutter) pb-(--u)">
      <Tiles cells={WIDE} small={SMALL} />
      <div className="relative -mx-(--gutter) flex flex-col px-(--gutter) pt-[calc(var(--nav)+var(--u))] lg:block lg:h-[calc(var(--u)*7)]">
      <Calculator value={sum} className="aspect-[2040/1100] w-full max-lg:order-last max-lg:mt-8 lg:absolute lg:bottom-[calc(var(--u)*-0.18)] lg:right-[calc(var(--u)*0.6)] lg:w-[calc(var(--u)*10)]" />
      <div className="relative lg:ml-(--u)">
      <h1 className="max-w-[13ch] text-display">Pay once. <br />Own everything.</h1>
      <p className="mt-7 max-w-[50ch] text-lead text-soft">One fixed price for the project and no subscription to us afterwards. Every plan includes three years of free maintenance.</p>
      </div>
      </div>

      <ul className="relative mt-10 grid gap-3 lg:mt-0 lg:grid-cols-3">
        {pricingPlans.map((p) => (
          <li key={p.id} data-surface={p.recommended ? 'ink' : undefined} onPointerEnter={() => setSum(FROM[p.id])} onFocus={() => setSum(FROM[p.id])} className={`leaf even:leaf-alt flex flex-col border border-ink/50 p-7 lg:p-10 ${p.recommended ? 'bg-ink text-white' : 'bg-paper'}`}>
            <h2 className="text-head">{p.name}</h2>
            <p className="tabular mt-6 text-[clamp(1.9rem,2.7vw,2.75rem)] leading-tight tracking-[-0.035em]">{p.price}</p>
            <p className={`tabular min-h-7 ${p.recommended ? '' : 'text-soft'}`}>{p.originalPrice && <>Usually <s>{p.originalPrice}</s></>}</p>
            <p className={`mt-6 ${p.recommended ? '' : 'text-soft'}`}>{p.description}</p>
            <ul className={`mb-10 mt-8 flex flex-col gap-3 border-t pt-7 ${p.recommended ? 'border-white/35' : 'border-rule'}`}>
              {p.features.map((f) => <li key={f} className="flex items-start gap-3"><Check size={18} weight="bold" className={`mt-1 shrink-0 ${p.recommended ? '' : 'text-ink'}`} /> {f}</li>)}
            </ul>
            <button type="button" onClick={openQuote} className={`btn mt-auto w-full ${p.recommended ? 'btn-paper' : 'btn-line'}`}>Get a quote</button>
          </li>
        ))}
      </ul>

      <section className="mt-28 lg:mt-40">
        <h2 className="text-title">Compare the plans</h2>
        <table className="mt-12 hidden w-full table-fixed border-collapse text-left lg:table">
          <thead>
            <tr className="border-b border-ink">
              <th scope="col" className="w-[34%] pb-4 font-medium"><span className="sr-only">Feature</span></th>
              {PLANS.map((p) => <th key={p.id} scope="col" className="pb-4 pr-6 font-medium text-ink">{p.short}</th>)}
            </tr>
          </thead>
          <tbody>
            {comparisonData.map((r) => (
              <tr key={r.feature} className="border-b border-rule align-top transition-colors duration-200 hover:bg-wash">
                <th scope="row" className="py-6 pr-12 font-normal"><span className="font-medium">{r.feature}</span><span className="mt-1 block text-soft">{r.description}</span></th>
                {PLANS.map((p) => <td key={p.id} className="py-6 pr-6"><Cell {...r[p.id]} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-8 lg:hidden">
          <div role="group" aria-label="Plan to show" className="grid grid-cols-3 outline outline-ink">
            {PLANS.map((p) => <button key={p.id} type="button" aria-pressed={shown === p.id} onClick={() => setShown(p.id)} className="min-h-14 px-2 text-sm font-medium leading-tight text-ink transition-colors aria-pressed:bg-ink aria-pressed:text-white">{p.short}</button>)}
          </div>
          <dl className="mt-4">
            {comparisonData.map((r) => (
              <div key={r.feature} className="border-b border-rule py-5"><dt className="font-medium">{r.feature}</dt><dd className="mt-1"><Cell {...r[shown]} /></dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mt-28 grid gap-10 lg:mt-40 lg:grid-cols-12">
        <h2 className="text-title lg:col-span-4">Common questions</h2>
        <dl className="border-t border-rule lg:col-span-8">
          {faqData.map((f) => (
            <div key={f.q} className="border-b border-rule py-7"><dt className="text-head">{f.q}</dt><dd className="mt-3 max-w-[66ch] text-soft">{f.a}</dd></div>
          ))}
        </dl>
      </section>
    </div>
  );
}
