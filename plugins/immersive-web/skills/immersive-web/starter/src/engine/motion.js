import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * DOM motion, declared in HTML:
 *  data-lines            headline lines rise out of a mask when they enter
 *  data-scrub-words      paragraph words light up with scroll
 *  data-wipe             section opens from an inset rounded window to full bleed
 *  data-drift="-80"      parallax in px across the viewport
 *  data-count            number counts up to its own text
 *  data-magnetic         button leans toward the cursor
 */
export function initMotion(reduced = false) {
  if (reduced) return null;
  const mm = gsap.matchMedia();
  mm.add('all', () => {
    gsap.utils.toArray('[data-lines]').forEach((el) => SplitText.create(el, {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: (s) => gsap.from(s.lines, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }),
    }));
    gsap.utils.toArray('[data-scrub-words]').forEach((el) => SplitText.create(el, {
      type: 'words', autoSplit: true,
      onSplit: (s) => gsap.from(s.words, { opacity: 0.18, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: el, start: 'top 100%', end: 'top 82%', scrub: true } }),
    }));
    gsap.utils.toArray('[data-wipe]').forEach((el) => gsap.fromTo(el, { clipPath: 'inset(14% 9% 0% 9% round 36px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 15%', scrub: true } }));
    gsap.utils.toArray('[data-drift]').forEach((el) => gsap.fromTo(el, { y: -Number(el.dataset.drift) }, { y: Number(el.dataset.drift), ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
    gsap.utils.toArray('[data-count]').forEach((el) => {
      const [, pre, num, post] = el.textContent.match(/^(\D*)(\d[\d.,]*)(.*)$/s) || [];
      if (!num) return;
      const places = (num.split('.')[1] || '').length, comma = num.includes(','), v = { n: 0 };
      gsap.to(v, { n: Number(num.replace(/,/g, '')), duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onUpdate: () => { el.textContent = pre + (comma ? Math.round(v.n).toLocaleString('en') : v.n.toFixed(places)) + post; } });
    });
  });
  mm.add('(hover: hover)', () => {
    const off = gsap.utils.toArray('[data-magnetic]').map((el) => {
      const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
      const move = (e) => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.22); y((e.clientY - r.top - r.height / 2) * 0.3); };
      const leave = () => { x(0); y(0); };
      el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
      return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
    });
    return () => off.forEach((f) => f());
  });
  return mm;
}
export { gsap, ScrollTrigger };
