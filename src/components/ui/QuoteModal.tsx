import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from '@phosphor-icons/react';
import { onOpenQuote } from '../../data/contact';
import QuoteForm from './QuoteForm';
import { EASE } from '../../motion/tokens';
import { useScrollApi } from '../../motion/scrollContext';
import { useIsMobile, useReducedMotion } from '../../hooks/useMediaQuery';

export default function QuoteModal() {
  const [open, setOpen] = useState(false);
  const { lock, unlock, scrollTo } = useScrollApi();
  const mobile = useIsMobile();
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => onOpenQuote(() => {
    // The quotation page already has the form on it.
    const here = document.querySelector<HTMLElement>('main [data-first]');
    if (here) { here.focus({ preventScroll: true }); scrollTo('#quote-form'); return; }
    returnFocus.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  }), [scrollTo]);

  useEffect(() => {
    if (!open) return;
    lock();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => panel.current?.querySelector<HTMLElement>('[data-first]')?.focus(), 60);
    return () => {
      unlock();
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(t);
      returnFocus.current?.focus?.();
    };
  }, [open, lock, unlock]);

  const close = () => setOpen(false);
  const panelMotion = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.2 } }
    : mobile
      ? {
          initial: { transform: 'translateY(100%)' },
          animate: { transform: 'translateY(0%)' },
          exit: { transform: 'translateY(100%)' },
          transition: { duration: 0.5, ease: EASE.drawer },
        }
      : {
          initial: { opacity: 0, transform: 'translateY(16px) scale(0.96)' },
          animate: { opacity: 1, transform: 'translateY(0px) scale(1)' },
          exit: { opacity: 0, transform: 'translateY(8px) scale(0.98)', transition: { duration: 0.18, ease: EASE.out } },
          transition: { duration: 0.28, ease: EASE.out },
        };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 flex items-end justify-center md:items-center md:p-6" style={{ zIndex: 'var(--z-modal)' }}>
          <motion.div
            className="absolute inset-0 bg-deep/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE.out }}
            onClick={close}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            {...panelMotion}
            className="relative flex max-h-[92svh] w-full flex-col overflow-hidden bg-white   md:max-w-2xl"
            style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          >
            <header className="flex items-start justify-between gap-6 px-6 pb-5 pt-5 md:px-9 md:pt-9">
              <div>
                <h2 id={titleId} className="text-title">Let’s talk</h2>
                <p className="mt-2 max-w-sm text-soft">
                  Tell us what you need. One of us will reply within one working day, and the quote is free.
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="grid size-12 shrink-0 place-items-center text-ink transition-colors duration-200 hover:bg-wash"
              >
                <X size={18} weight="bold" />
              </button>
            </header>

            <div data-lenis-prevent className="overflow-y-auto px-6 pb-7 md:px-9 md:pb-9">
              <QuoteForm source="Quote dialog" onClose={close} />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
