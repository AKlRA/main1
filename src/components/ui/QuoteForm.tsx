import { useId, useState, type FormEvent } from 'react';
import { ArrowUpRight, Check, EnvelopeSimple, WhatsappLogo } from '@phosphor-icons/react';
import { CONTACT, QUOTE_ENDPOINT } from '../../data/contact';

const services = [
  'Website / Web App',
  'Mobile Application',
  'AI & Automations',
  'Custom Software / CRM',
  'Other / Consultation',
];

type Fields = { name: string; email: string; phone: string; message: string };
type Errors = Partial<Record<keyof Fields, string>>;
type Status = 'idle' | 'sending' | 'sent' | 'whatsapp' | 'error';

const EMPTY: Fields = { name: '', email: '', phone: '', message: '' };

function validate(f: Fields): Errors {
  const e: Errors = {};
  if (!f.name.trim()) e.name = 'Add your name so we know who to reply to.';
  if (!f.email.trim()) e.email = 'Add an email address.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'That email address looks incomplete.';
  return e;
}

function summary(service: string, f: Fields) {
  return [
    'Hi Axoraa, I want to talk about a project.',
    '',
    `Service: ${service}`,
    `Name: ${f.name}`,
    `Email: ${f.email}`,
    f.phone && `Phone: ${f.phone}`,
    f.message && `Details: ${f.message}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** The request form, on the quotation page and in the dialog. */
export default function QuoteForm({ source, onClose }: { source: string; onClose?: () => void }) {
  const [service, setService] = useState(services[0]);
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>('idle');
  const id = useId();

  const set = (key: keyof Fields) => (e: { target: { value: string } }) => {
    setFields((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const text = summary(service, fields);
  const whatsappHref = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`;
  const mailHref = `mailto:${CONTACT.email}?subject=${encodeURIComponent(`Project enquiry: ${service}`)}&body=${encodeURIComponent(text)}`;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = validate(fields);
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`${id}-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    if (!QUOTE_ENDPOINT) {
      window.open(whatsappHref, '_blank', 'noopener,noreferrer');
      setStatus('whatsapp');
      return;
    }
    setStatus('sending');
    try {
      const body = new FormData();
      Object.entries({ ...fields, service, source }).forEach(([k, v]) => body.append(k, v));
      const res = await fetch(QUOTE_ENDPOINT, { method: 'POST', body });
      setStatus(res.ok ? 'sent' : 'error');
    } catch {
      setStatus('error');
    }
  };

  return status === 'sent' || status === 'whatsapp' ? (
  <div className="py-6">
    <div className="mb-5 grid size-12 place-items-center bg-ink text-white">
      <Check size={22} weight="bold" />
    </div>
    <h3 className="text-head">
      {status === 'sent' ? 'Request received' : 'Finish in WhatsApp'}
    </h3>
    <p className="mt-3 max-w-md text-soft">
      {status === 'sent'
        ? `Thanks, ${fields.name.split(' ')[0]}. We will reply to ${fields.email} within one working day.`
        : 'We opened WhatsApp with your details filled in. Press send there and we will pick it up.'}
    </p>
    <div className="mt-7 flex flex-wrap gap-3">
      {status === 'whatsapp' && (
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn">
          <WhatsappLogo size={18} weight="fill" /> Open <span className="keep -mx-1.5">WhatsApp</span> again
        </a>
      )}
      <a href={mailHref} className="btn btn-line">
        <EnvelopeSimple size={18} /> Email instead
      </a>
      <button type="button" onClick={onClose ?? (() => setStatus('idle'))} className="px-5 py-3 font-medium text-ink">{onClose ? 'Close' : 'Back to the form'}</button>
    </div>
  </div>
) : (
  <form onSubmit={submit} noValidate className="flex flex-col gap-5">
    <fieldset>
      <legend className="mb-3 font-medium">What do you need?</legend>
      <div className="flex flex-wrap gap-2">
        {services.map((svc) => {
          const on = svc === service;
          return (
            <button
              key={svc}
              type="button"
              aria-pressed={on}
              onClick={() => setService(svc)}
              className={`min-h-11 border px-4 transition-colors  duration-200 ${
                on ? 'border-ink bg-ink text-white' : 'text-ink border-ink/50 hover:bg-wash'
              }`}
            >
              {svc}
            </button>
          );
        })}
      </div>
    </fieldset>

    <div className="flex flex-col gap-2">
      <label htmlFor={`${id}-name`} className="font-medium">Name</label>
      <input data-first id={`${id}-name`} autoComplete="name" value={fields.name} onChange={set('name')} aria-invalid={!!errors.name} aria-describedby={errors.name ? `${id}-name-err` : undefined} className="field" />
      {errors.name && <p id={`${id}-name-err`} className="text-[#b3123a]">{errors.name}</p>}
    </div>

    <div className="grid gap-5 sm:grid-cols-2">
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-email`} className="font-medium">Email</label>
        <input id={`${id}-email`} type="email" autoComplete="email" autoCapitalize="none" value={fields.email} onChange={set('email')} aria-invalid={!!errors.email} aria-describedby={errors.email ? `${id}-email-err` : undefined} className="field" />
        {errors.email && <p id={`${id}-email-err`} className="text-[#b3123a]">{errors.email}</p>}
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-phone`} className="font-medium">
          Phone or WhatsApp <span className="font-normal text-soft">(optional)</span>
        </label>
        <input id={`${id}-phone`} type="tel" inputMode="tel" autoComplete="tel" value={fields.phone} onChange={set('phone')} className="field" />
      </div>
    </div>

    <div className="flex flex-col gap-2">
      <label htmlFor={`${id}-message`} className="font-medium">
        Project details <span className="font-normal text-soft">(optional)</span>
      </label>
      <textarea id={`${id}-message`} rows={3} value={fields.message} onChange={set('message')} placeholder="Goals, timeline, links to anything you like" className="field resize-none" />
    </div>

    {status === 'error' && (
      <p role="alert" className="text-[#b3123a]">
        The request didn&apos;t go through. Try again, or send it on WhatsApp.
      </p>
    )}

    <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
      <button
        type="submit"
        disabled={status === 'sending'}
        className="btn"
      >
        {QUOTE_ENDPOINT ? (
          <>{status === 'sending' ? 'Sending' : 'Send request'} <ArrowUpRight size={16} weight="bold" /></>
        ) : (
          <><WhatsappLogo size={18} weight="fill" /> Send on <span className="keep -ml-1.5">WhatsApp</span></>
        )}
      </button>
      <a href={mailHref} className="link inline-flex items-center justify-center gap-2 px-2 py-3 text-ink">
        <EnvelopeSimple size={16} /> Email us instead
      </a>
    </div>

    <p className="border-t border-rule pt-5 text-soft">
      Prefer a call?{' '}
      <a href={CONTACT.phoneHref} className="link tabular text-ink">{CONTACT.phoneDisplay}</a>
    </p>
  </form>
);
}
