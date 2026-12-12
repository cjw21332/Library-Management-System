import { motion } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EASE } from '../lib/motion';

// Section rises 32px and fades in once when it enters the viewport.
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 32 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }} transition={{ duration: 0.7, ease: EASE, delay }}>
      {children}
    </motion.div>
  );
}

// Each word brightens from muted to full colour as it crosses a line 60% down the viewport.
// Pass one string per line so breaks land on meaningful phrases instead of wherever the width cuts.
export function WordReveal({ lines, className }: { lines: string[]; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [lit, setLit] = useState(0);
  const text = lines.join(' ');
  const words = text.split(' ');

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setLit(words.length);
    const spans = ref.current?.querySelectorAll('span[data-i]');
    if (!spans) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setLit((n) => Math.max(n, Number((e.target as HTMLElement).dataset.i) + 1))),
      { rootMargin: '0px 0px -40% 0px' },
    );
    spans.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [words.length]);

  return (
    <p ref={ref} className={className} aria-label={text}>
      {lines.map((line, li) => {
        const offset = lines.slice(0, li).join(' ').split(' ').filter(Boolean).length;
        return (
          <span key={li} className="block [text-wrap:balance]" aria-hidden>
            {line.split(' ').map((w, wi) => {
              const i = offset + wi;
              return (
                <span key={i} data-i={i} className={`transition-opacity duration-500 ease-out ${i < lit ? 'opacity-100' : 'opacity-30'}`}>{w} </span>
              );
            })}
          </span>
        );
      })}
    </p>
  );
}
