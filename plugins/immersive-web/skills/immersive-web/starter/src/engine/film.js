/**
 * Pre-rendered stage: same interface as createStage3D, but draws WebP frames.
 * Frames with alpha sit in front of the wordmark, and the page colour (beat.bg) shows through.
 * `path(i)` receives a 1-based index. Beats choose the frame with `frame: 0..1`.
 */
export function createFilmStage({ canvas, count, path, wordmark, fit = 'contain' }) {
  const ctx = canvas.getContext('2d');
  const frames = new Array(count);
  let state = null, drawn = '', width = 0, height = 0;

  const load = (i) => new Promise((done) => {
    if (frames[i]) return done();
    const img = new Image();
    img.onload = () => img.decode().catch(() => {}).then(() => { frames[i] = img; drawn = ''; done(); });
    img.onerror = () => { console.error(`film: missing frame ${path(i + 1)}`); done(); };
    img.src = path(i + 1);
  });
  // First frame, then a coarse pass, then the rest: scrubbing works long before everything has loaded.
  const ready = load(0).then(async () => {
    for (const step of [16, 8, 4, 2, 1]) {
      const batch = [];
      for (let i = 0; i < count; i += step) if (!frames[i]) batch.push(i);
      while (batch.length) await Promise.all(batch.splice(0, 8).map(load));
    }
  });

  const nearest = (i) => {
    for (let d = 0; d < count; d++) { if (frames[i - d]) return i - d; if (frames[i + d]) return i + d; }
    return -1;
  };

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    width = canvas.width = Math.round(canvas.clientWidth * dpr);
    height = canvas.height = Math.round(canvas.clientHeight * dpr);
    drawn = '';
  }

  function render() {
    if (!state) return;
    if (word) { word.style.opacity = state.word; word.style.transform = `translate(-50%, calc(-50% - ${state.wordY * 94}vw))`; }
    const i = nearest(Math.round(state.frame * (count - 1)));
    const id = `${i}|${state.zoom}|${state.shift}`;
    if (i < 0 || id === drawn) return;
    drawn = id;
    const img = frames[i];
    const pick = fit === 'cover' ? Math.max : Math.min;
    const k = pick(width / img.naturalWidth, height / img.naturalHeight) * state.zoom;
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, (width - w) / 2 + state.shift[0] * width, (height - h) / 2 - state.shift[1] * height, w, h);
  }

  // The name sits between the page colour and the footage.
  let word = null;
  if (wordmark) {
    word = document.createElement('div');
    word.setAttribute('aria-hidden', 'true');
    word.dataset.stage = '';
    word.textContent = wordmark.text;
    Object.assign(word.style, { position: 'fixed', left: '50%', top: '50%', whiteSpace: 'nowrap', lineHeight: 1, color: wordmark.color, font: wordmark.font.replace('SIZE', '100px'), fontStretch: wordmark.stretch || 'normal' });
    canvas.before(word);
    const fitWord = () => { word.style.fontSize = '100px'; word.style.fontSize = `${(100 * innerWidth * 0.94) / word.offsetWidth}px`; };
    fitWord(); addEventListener('resize', fitWord);
  }
  resize();
  return { apply(s) { state = s; }, render, resize, select() {}, ready, get info() { return { calls: 1, triangles: 0, frames: frames.filter(Boolean).length }; }, dispose() {} };
}
