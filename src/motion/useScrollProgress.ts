import { useEffect, type RefObject } from 'react';
import { ScrollTrigger } from './gsap';

/** Reports 0..1 progress of a tall section whose sticky child is pinned inside it. */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, onProgress: (p: number) => void) {
  useEffect(() => {
    if (!ref.current) return;
    const st = ScrollTrigger.create({
      trigger: ref.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (s) => onProgress(s.progress),
      onRefresh: (s) => onProgress(s.progress),
    });
    return () => st.kill();
  }, [ref, onProgress]);
}
