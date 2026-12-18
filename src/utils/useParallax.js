import { useEffect } from 'react';

// Scroll-linked drift: elements with data-depth move up/down at different
// speeds as they cross the screen, so round photos feel like they float.
// Sets --drift (px) on each element. Skipped for reduced motion.
export function useParallax(deps = []) {
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const els = Array.from(document.querySelectorAll('[data-depth]'));
    if (!els.length) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const mid = window.innerHeight / 2;
      els.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
        const depth = parseFloat(el.dataset.depth) || 0;
        const offset = (r.top + r.height / 2 - mid) * depth;
        const clamped = Math.max(-28, Math.min(28, offset));
        el.style.setProperty('--drift', `${clamped.toFixed(1)}px`);
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
