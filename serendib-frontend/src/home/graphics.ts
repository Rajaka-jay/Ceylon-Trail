import { useEffect, useState, type RefObject } from 'react';

export type Quality = 'high' | 'balanced' | 'low';
export type GraphicsPreference = 'auto' | Quality;

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return reduced;
}

export function useGraphics() {
  const [preference, setPreference] = useState<GraphicsPreference>(() => {
    try {
      const saved = localStorage.getItem('ceylon-graphics');
      if (saved === 'high' || saved === 'balanced' || saved === 'low') return saved;
    } catch { /* The setting still works for this visit. */ }
    return 'auto';
  });
  const [driver, setDriver] = useState<'none' | 'hardware' | 'software'>('none');
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || preference === 'low') return;
    const frame = requestAnimationFrame(() => {
      const canvas = document.createElement('canvas');
      try {
        const context = canvas.getContext('webgl2');
        const debug = context?.getExtension('WEBGL_debug_renderer_info');
        const renderer = debug ? String(context?.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : '';
        setDriver(!context ? 'none' : /swiftshader|llvmpipe|software/i.test(renderer) ? 'software' : 'hardware');
        context?.getExtension('WEBGL_lose_context')?.loseContext();
      } catch { setDriver('none'); }
    });
    return () => cancelAnimationFrame(frame);
  }, [preference, reduced]);

  function choose(value: GraphicsPreference) {
    setPreference(value);
    try { localStorage.setItem('ceylon-graphics', value); } catch { /* Optional persistence. */ }
  }

  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const mobile = matchMedia('(pointer: coarse)').matches;
  const autoQuality: Quality = driver === 'software' || memory < 4 ? 'low'
    : mobile || memory < 8 || navigator.hardwareConcurrency < 8 ? 'balanced' : 'high';
  const quality: Quality = driver === 'none' || reduced ? 'low' : preference === 'auto' ? autoQuality : preference;
  return { quality, reduced, preference, choose, software: driver === 'software' };
}

export function useVisible(target: RefObject<HTMLElement | null>, margin = '0px') {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!target.current || !('IntersectionObserver' in window)) return;
    let inView = false;
    const update = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    }, { rootMargin: margin });
    observer.observe(target.current);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [target, margin]);
  return visible;
}
