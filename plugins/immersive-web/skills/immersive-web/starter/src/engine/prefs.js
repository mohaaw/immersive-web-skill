// System "reduce motion" is respected by default, but the visitor can switch motion on for this site.
// Many desktops report it just because window animations are off. ?motion=on and ?motion=off also work.
const asked = new URLSearchParams(location.search).get('motion');
const store = { get: () => { try { return localStorage.getItem('motion'); } catch { return null; } }, set: (v) => { try { localStorage.setItem('motion', v); } catch {} } };
if (asked === 'on' || asked === 'off') store.set(asked);
const choice = asked || store.get();
const system = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const reduced = choice === 'on' ? false : choice === 'off' ? true : system;

const LABELS = { en: ['Play with motion', 'Turn motion off'], ar: ['شغّل الحركة', 'أوقف الحركة'] };

/** Shown only to people whose system asks for less motion. */
export function motionSwitch() {
  if (!system) return;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'motion-switch';
  b.textContent = (LABELS[document.documentElement.lang.slice(0, 2)] || LABELS.en)[reduced ? 0 : 1];
  b.addEventListener('click', () => {
    store.set(reduced ? 'on' : 'off');
    const url = new URL(location.href); url.searchParams.delete('motion');
    history.replaceState(null, '', url); location.reload();
  });
  document.body.append(b);
}
