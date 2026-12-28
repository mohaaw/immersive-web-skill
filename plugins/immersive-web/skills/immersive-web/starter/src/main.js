import '@fontsource-variable/anybody/wdth.css';
import '@fontsource-variable/instrument-sans/wdth.css';
import 'lenis/dist/lenis.css';
import './style.css';
import Lenis from 'lenis';
import { gsap, ScrollTrigger, initMotion } from './engine/motion.js';
import { reduced, motionSwitch } from './engine/prefs.js';
import { createTimeline } from './engine/timeline.js';
import { beats, theme, wordmark, extra } from './story.js';

const root = document.documentElement;
const small = matchMedia('(max-width: 760px)');
const canvas = document.getElementById('stage');

let timeline = createTimeline(beats, { mobile: small.matches, extra });
let stage = null;

if (!reduced) {
  const lenis = new Lenis({ autoRaf: false, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

const covers = [...document.querySelectorAll('[data-cover]')];
const bar = document.querySelector('.bar');
const footer = document.querySelector('footer');
let lastInk = '', lastY = 0;
let settle = 30;
function frame(time) {
  const s = timeline.sample(scrollY, reduced);
  if (s.ink !== lastInk) { root.style.setProperty('--ink', s.ink); lastInk = s.ink; }
  root.style.setProperty('--bg', s.bg);
  if (!reduced) timeline.fadeCopy(scrollY);
  // The bar steps aside while reading down and returns on the way up.
  if (Math.abs(scrollY - lastY) > 6) { bar.classList.toggle('away', scrollY > lastY && scrollY > 80); lastY = scrollY; }
  const over = covers.find((el) => { const r = el.getBoundingClientRect(); return r.top < 40 && r.bottom > 40; });
  bar.style.setProperty('--ink', over ? getComputedStyle(over).color : s.ink);
  bar.style.setProperty('--bg', over ? getComputedStyle(over).backgroundColor : s.bg);
  // The scene rides up with the footer, so closing copy never slides over the product.
  if (footer) canvas.style.transform = `translateY(${Math.min(0, footer.getBoundingClientRect().top - innerHeight)}px)`;
  // The stage sleeps while an opaque section covers it or the tab is hidden.
  const covered = covers.some((el) => { const r = el.getBoundingClientRect(); return r.top <= 0 && r.bottom >= innerHeight; });
  if (!stage || covered || document.hidden) return;
  stage.apply(s);
  stage.render(time, settle-- < 0);
}

async function startStage() {
  try {
    // Fonts first: the wordmark and engraved labels are painted into textures.
    await Promise.all([document.fonts.load('900 40px "Anybody Variable"', wordmark.text), document.fonts.load('600 40px "Instrument Sans Variable"')]);
    const [{ createStage3D }, { createProduct }] = await Promise.all([import('./engine/stage3d.js'), import('./product.js')]);
    stage = createStage3D({ canvas, createProduct, theme, wordmark, reduced });
    // Pre-rendered or AI footage instead of real-time 3D? Swap the two lines above for:
    // const { createFilmStage } = await import('./engine/film.js');
    // stage = createFilmStage({ canvas, wordmark, count: 120, path: (i) => `/film/${String(i).padStart(3, '0')}.webp` });
    timeline.measure();
    frame(0);
    root.classList.add('stage-ready');
  } catch (err) {
    console.error('stage failed, showing static page', err);
    root.classList.add('no-stage');
  }
}

initMotion(reduced);
motionSwitch();
const remeasure = () => { timeline.measure(); stage?.resize(); };
addEventListener('resize', remeasure);
small.addEventListener('change', () => { timeline = createTimeline(beats, { mobile: small.matches, extra }); remeasure(); });
ScrollTrigger.addEventListener('refresh', () => timeline.measure());
gsap.ticker.add(frame);
startStage().then(() => ScrollTrigger.refresh());

// Part picker
const picker = document.querySelector('[data-picker]');
picker?.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-part]');
  if (!button) return;
  const on = button.getAttribute('aria-pressed') !== 'true';
  picker.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === button && on)));
  stage?.select(on ? button.dataset.part : null);
  document.querySelector('[data-part-note]').textContent = on ? button.dataset.note : picker.dataset.empty;
});

// Read by scripts/qa.mjs
window.__immersive = { get stage() { return stage; }, get state() { return timeline.sample(scrollY, reduced); }, beats: beats.map((b) => b.id) };
