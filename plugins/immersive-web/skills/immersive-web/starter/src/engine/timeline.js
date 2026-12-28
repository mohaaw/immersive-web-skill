export const DEFAULT_BEAT = {
  cam: [0, 0.6, 12], look: [0, 0, 0], fov: 28, fit: 1.5,
  explode: 0, turn: 0, tilt: 0, roll: 0, shift: [0, 0, 0],
  bg: '#ffffff', ink: '#111111', env: 1, glow: 0, lightColor: '#ffffff', lightPos: [0, 0, 3],
  word: 0, wordY: 0, wordDepth: 4, wordInk: '', soft: 0.6,
  frame: 0, zoom: 1,
};

// Blends in linear light so midpoints between two hues stay clean instead of going grey.
const toLinear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const toHex = (rgb) => `#${rgb.map((v) => Math.round(255 * v ** (1 / 2.2)).toString(16).padStart(2, '0')).join('')}`;
function mix(x, y, t) {
  if (typeof x === 'number') return x + (y - x) * t;
  if (Array.isArray(x)) return x.map((v, i) => mix(v, y[i], t));
  if (typeof x === 'string' && x[0] === '#') { const p = toLinear(x), q = toLinear(y); return toHex(p.map((v, i) => v + (q[i] - v) * t)); }
  return t < 0.5 ? x : y;
}

/**
 * Maps scroll to state. Each beat belongs to <section data-beat="id">.
 * The state holds while its section is centred and moves between sections.
 */
export function createTimeline(beats, { hold = 0.22, mobile = false, extra = {} } = {}) {
  let carry = { ...DEFAULT_BEAT, ...extra };
  const list = beats.map((beat) => {
    const el = document.querySelector(`[data-beat="${beat.id}"]`);
    if (!el) throw new Error(`story.js: beat "${beat.id}" has no <section data-beat="${beat.id}">`);
    const { mobile: small, ...rest } = beat;
    for (const k of ['bg', 'ink', 'lightColor']) if (rest[k] && !/^#[0-9a-f]{6}$/i.test(rest[k])) throw new Error(`story.js: ${k} in beat "${beat.id}" must be a 6-digit hex colour`);
    for (const k of Object.keys(rest)) if (k !== 'id' && !(k in DEFAULT_BEAT) && !(k in extra)) throw new Error(`story.js: unknown key "${k}" in beat "${beat.id}"`);
    carry = { ...carry, ...rest };
    return { el, at: 0, state: { ...carry, ...(mobile ? small : null) } };
  });
  return {
    measure() {
      for (const x of list) { const r = x.el.getBoundingClientRect(); x.at = r.top + scrollY + r.height / 2 - innerHeight / 2; }
      list[0].at = Math.max(0, list[0].at);
    },
    /** Copy belongs to its beat: fully there while the scene holds, gone before the next scene arrives. */
    fadeCopy(y) {
      list.forEach((x, i) => {
        const before = i ? x.at - list[i - 1].at : Infinity, after = i < list.length - 1 ? list[i + 1].at - x.at : Infinity;
        const d = y < x.at ? (x.at - y) / before : (y - x.at) / after;
        const v = Math.min(1, Math.max(0, (0.46 - d) / 0.14));
        x.el.style.setProperty('--near', v.toFixed(3));
        x.el.classList.toggle('is-away', v < 0.05);
      });
    },
    sample(y, snap = false) {
      if (y <= list[0].at) return list[0].state;
      for (let i = 0; i < list.length - 1; i++) {
        const p = list[i], q = list[i + 1];
        if (y > q.at) continue;
        let t = (y - p.at) / Math.max(1, q.at - p.at);
        if (snap) return t < 0.5 ? p.state : q.state;
        t = Math.min(1, Math.max(0, (t - hold) / (1 - hold * 2)));
        t = t * t * (3 - 2 * t);
        const out = {};
        for (const k of Object.keys(p.state)) out[k] = mix(p.state[k], q.state[k], t);
        out.ink = t < 0.5 ? p.state.ink : q.state.ink; // blending dark and light ink passes through unreadable grey
        return out;
      }
      return list.at(-1).state;
    },
  };
}
