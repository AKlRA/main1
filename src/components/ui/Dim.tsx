import { useEffect, useRef } from 'react';

/** A drafting dimension line that states the real length of the box it spans. */
export default function Dim({ vertical = false, className = '' }: { vertical?: boolean; className?: string }) {
  const root = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => { text.current!.textContent = String(Math.round(vertical ? e.contentRect.height : e.contentRect.width)); });
    ro.observe(root.current!);
    return () => ro.disconnect();
  }, [vertical]);
  return (
    <span ref={root} aria-hidden className={`pointer-events-none absolute grid place-items-center text-[0.6875rem] leading-none text-[#8ea0ff] ${vertical ? 'w-3 border-y border-[#5b70f5] bg-[linear-gradient(#5b70f5,#5b70f5)] bg-[length:1px_100%] bg-center bg-no-repeat' : 'h-3 border-x border-[#5b70f5] bg-[linear-gradient(#5b70f5,#5b70f5)] bg-[length:100%_1px] bg-center bg-no-repeat'} ${className}`}>
      <span ref={text} className={`tabular bg-night px-1.5 ${vertical ? '-rotate-90' : ''}`} />
    </span>
  );
}
