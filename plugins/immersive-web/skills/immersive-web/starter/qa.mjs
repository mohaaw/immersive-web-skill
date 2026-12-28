#!/usr/bin/env node
/**
 * Visual gate. Run from the project root after `npm run build`:
 *   node qa.mjs            builds nothing, serves dist/, checks everything
 *   node qa.mjs --url URL  checks a running site
 *   node qa.mjs --demo     skips the "starter content still present" check
 * Writes qa/desktop.jpg, qa/mobile.jpg, qa/reduced.jpg (open and LOOK at them) and qa/report.json.
 * Exit code 0 = PASS, 1 = FAIL.
 */
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const value = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const fails = [], warns = [], notes = {};
const fail = (m) => { if (!fails.includes(m)) fails.push(m); };
const warn = (m) => { if (!warns.includes(m)) warns.push(m); };
mkdirSync('qa', { recursive: true });

let server, url = value('--url');
if (!url) {
  if (!existsSync('dist/index.html')) { console.error('No dist/. Run: npm run build'); process.exit(2); }
  const port = 4300 + Math.floor(Math.random() * 500);
  server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore', detached: true });
  url = `http://localhost:${port}/`;
  for (let i = 0; i < 60; i++) { try { if ((await fetch(url)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
}
const chrome = process.env.CHROME || ['/usr/bin/google-chrome-stable', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });

// Source checks
const walk = (d) => (existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)])) : []);
if (existsSync('index.html')) {
  const html = readFileSync('index.html', 'utf8');
  const text = html.replace(/<script[\s\S]*?<\/script>/g, '');
  const src = walk('src').filter((f) => /\.(js|css|ts|tsx|jsx)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
  if (!flag('--demo') && /corvid/i.test(html + src)) fail('Starter content is still present ("Corvid"). Replace name, copy, product and palette.');
  if (!flag('--demo') && /#f7785c/i.test(src) && /#2a0a1c/i.test(src)) fail('Starter palette is still in use. Choose colours for this product.');
  if (/lorem ipsum|your (headline|product|tagline)|placeholder/i.test(text)) fail('Placeholder copy found in index.html.');
  if (/\p{Extended_Pictographic}/u.test(text)) fail('Emoji used in the page. Use real icons or words.');
  if ((html.match(/<h1/g) || []).length !== 1) fail('Page needs exactly one <h1>.');
}
if (existsSync('dist')) {
  notes.distMB = +(walk('dist').reduce((n, f) => n + statSync(f).size, 0) / 1e6).toFixed(2);
  if (notes.distMB > 25) warn(`dist is ${notes.distMB} MB. Reduce frames or image sizes.`);
}

const lab = await browser.newPage(); // image maths happen in here
await lab.goto('about:blank');
const stats = (png, prev) => lab.evaluate(async ([a, b]) => {
  const read = async (s) => { const i = new Image(); i.src = `data:image/jpeg;base64,${s}`; await i.decode(); const c = new OffscreenCanvas(96, 60).getContext('2d'); c.drawImage(i, 0, 0, 96, 60); return c.getImageData(0, 0, 96, 60).data; };
  const p = await read(a), q = b && await read(b); let sum = 0, sq = 0, diff = 0; const n = p.length / 4;
  for (let i = 0; i < p.length; i += 4) { const l = (p[i] + p[i + 1] + p[i + 2]) / 3; sum += l; sq += l * l; if (q) diff += (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2])) / 3; }
  return { spread: Math.sqrt(sq / n - (sum / n) ** 2), diff: diff / n };
}, [png, prev]);

/** Contrast of every visible text run against the pixels really behind it. */
async function legibility(page, where) {
  const runs = await page.evaluate(() => {
    const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      if (!n.textContent.trim()) continue;
      const el = n.parentElement, cs = getComputedStyle(el);
      if (el.closest('.visually-hidden,.skip,script,style,canvas,[data-stage]') || cs.visibility === 'hidden') continue;
      let o = 1; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
      if (o < 0.05) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const b of r.getClientRects()) {
        if (b.width < 6 || b.top < 4 || b.bottom > innerHeight - 4) continue;
        const hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.x + b.width / 2)), b.y + b.height / 2);
        if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) continue;
        out.push({ text: n.textContent.trim().slice(0, 40), x: b.x, y: b.y, w: b.width, h: b.height, color: cs.color, size: parseFloat(cs.fontSize), bold: +cs.fontWeight >= 650, dim: o < 0.6, cut: b.right > innerWidth + 2 || b.left < -2 });
      }
    }
    return out;
  });
  const dim = runs.filter((r) => r.dim).map((r) => r.text);
  if (dim.length) fail(`${where}: text is still faded out while its scene is centred: "${dim.slice(0, 6).join(' ')}". Finish the reveal earlier.`);
  for (const r of runs) if (r.cut) fail(`${where}: text cut off at the screen edge: "${r.text}"`);
  const tag = await page.addStyleTag({ content: '*{color:transparent!important;-webkit-text-fill-color:transparent!important;transition:none!important}' });
  await page.waitForTimeout(60);
  const shot = (await page.screenshot({ type: 'png' })).toString('base64');
  await tag.evaluate((e) => e.remove());
  const bad = await lab.evaluate(async ([s, list, vw]) => {
    const img = new Image(); img.src = `data:image/png;base64,${s}`; await img.decode();
    const c = new OffscreenCanvas(img.width, img.height).getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0);
    const k = img.width / vw, lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const probe = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
    return list.map((t) => {
      probe.clearRect(0, 0, 1, 1); probe.fillStyle = t.color; probe.fillRect(0, 0, 1, 1);
      const f = lum(...probe.getImageData(0, 0, 1, 1).data), x = Math.max(0, t.x * k), y = Math.max(0, t.y * k);
      const d = c.getImageData(x, y, Math.max(1, Math.min(t.w * k, img.width - x)), Math.max(1, t.h * k)).data;
      const need = t.size >= 24 || (t.size >= 18.6 && t.bold) ? 3 : 4.5; let low = 0, n = 0;
      for (let i = 0; i < d.length; i += 16) { const b = lum(d[i], d[i + 1], d[i + 2]); if ((Math.max(f, b) + 0.05) / (Math.min(f, b) + 0.05) < need) low++; n++; }
      return { text: t.text, low: Math.round((low / n) * 100), need };
    }).filter((t) => t.low > 15);
  }, [shot, runs.filter((r) => !r.cut && !r.dim), page.viewportSize().width]);
  for (const b of bad) fail(`${where}: "${b.text}" is hard to read, ${b.low}% of it is under ${b.need}:1 contrast. Move the text, move the product (look/shift) or change ink/bg.`);
}

async function run(name, viewport, { reduced = false, mobile = false } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') fail(`${name}: console error: ${m.text().slice(0, 200)}`); });
  page.on('pageerror', (e) => fail(`${name}: script error: ${e.message.slice(0, 200)}`));
  page.on('response', (r) => { if (r.status() >= 400) fail(`${name}: ${r.status()} ${r.url()}`); });
  await page.goto(url, { waitUntil: 'load' });
  const ready = await page.waitForFunction(() => document.documentElement.classList.contains('stage-ready') || document.documentElement.classList.contains('no-stage'), null, { timeout: 30000 }).then(() => true, () => false);
  if (!ready) fail(`${name}: the stage never became ready.`);
  if (await page.evaluate(() => document.documentElement.classList.contains('no-stage'))) fail(`${name}: the 3D stage failed and the fallback is showing.`);
  await page.waitForTimeout(1800);

  const size = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth, vw: innerWidth }));
  if (size.w > size.vw + 1) fail(`${name}: page scrolls sideways (${size.w}px wide on a ${size.vw}px screen).`);

  // Stops: the centre of every beat, the point between beats, and every other section.
  const stops = await page.evaluate(() => {
    const max = document.documentElement.scrollHeight - innerHeight, mid = (e) => { const r = e.getBoundingClientRect(); return r.top + scrollY + r.height / 2 - innerHeight / 2; };
    const list = [...document.querySelectorAll('main > section')].map((e, i) => ({ id: e.dataset.beat || e.id || `section ${i + 1}`, y: Math.min(max, Math.max(0, mid(e))), beat: !!e.dataset.beat }));
    const out = []; list.forEach((s, i) => { out.push(s); const n = list[i + 1]; if (n) out.push({ id: `${s.id} > ${n.id}`, y: (s.y + n.y) / 2, between: true }); });
    out.push({ id: 'bottom', y: max, between: true }); return out;
  });
  const shots = []; let prev = null;
  for (const s of stops) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), s.y);
    await page.waitForTimeout(reduced ? 250 : 1300);
    const jpg = (await page.screenshot({ type: 'jpeg', quality: 82 })).toString('base64');
    const m = await stats(jpg, prev);
    shots.push({ ...s, jpg }); prev = jpg;
    if (s.beat && m.spread < 6) fail(`${name}: "${s.id}" is nearly blank. Check cam/look, or the product is out of frame.`);
    if (s.beat && shots.length > 1 && m.diff < 2.5 && !reduced) warn(`${name}: "${s.id}" looks almost the same as the step before it. Change camera, light, colour or explode.`);
    if (!s.between) await legibility(page, `${name} / ${s.id}`);
  }

  if (!reduced && !mobile) {
    // Real wheel scrolling, frame times recorded.
    await page.evaluate(() => { scrollTo({ top: 0, behavior: 'instant' }); window.__t = []; let p = performance.now(); const f = (n) => { window.__t.push(n - p); p = n; window.__r = requestAnimationFrame(f); }; requestAnimationFrame(f); });
    for (let i = 0; i < 60; i++) { await page.mouse.wheel(0, size.h / 60); await page.waitForTimeout(45); }
    const t = await page.evaluate(() => { cancelAnimationFrame(window.__r); return window.__t.slice(5).sort((a, b) => a - b); });
    const at = (q) => +t[Math.floor(t.length * q)].toFixed(1);
    notes.frameMs = { median: at(0.5), p95: at(0.95) };
    notes.render = await page.evaluate(() => window.__immersive?.stage?.info);
    notes.gpu = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
    const soft = /swiftshader|llvmpipe/i.test(notes.gpu);
    if (notes.frameMs.median > 34) (soft ? warn : fail)(`Scrolling runs at ${Math.round(1000 / notes.frameMs.median)} fps (median). Fewer glass parts, fewer segments, or lower DPR.`);
  }
  if (reduced) {
    const hidden = await page.evaluate(() => [...document.querySelectorAll('main h2:not(.visually-hidden), main p, main dd')].filter((e) => +getComputedStyle(e).opacity < 0.5).map((e) => e.textContent.trim().slice(0, 40)));
    // Desktops with animations off land here, so the way back to full motion has to work.
    const sw = page.locator('.motion-switch');
    if (!(await sw.count())) fail('reduced motion: there is no button to switch motion on.');
    else {
      await Promise.all([page.waitForEvent('load'), sw.click()]);
      await page.waitForSelector('.stage-ready', { timeout: 30000 }).catch(() => {});
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(300); // reload restores the old position
      const turn = () => page.evaluate(() => JSON.stringify(window.__immersive?.state));
      const seen = new Set();
      for (let i = 0; i < 14; i++) { await page.mouse.wheel(0, 130); await page.waitForTimeout(70); seen.add(await turn()); }
      if (seen.size < 5) fail('reduced motion: "Play with motion" was pressed but the scene does not follow scroll.');
    }
    for (const h of hidden) fail(`reduced motion: text stays invisible: "${h}"`);
  }

  const cols = mobile ? 7 : 4, w = mobile ? 230 : 440;
  await lab.setViewportSize({ width: cols * (w + 8) + 8, height: 600 });
  await lab.setContent(`<body style="margin:8px;background:#777;display:grid;grid-template-columns:repeat(${cols},${w}px);gap:8px;font:600 13px sans-serif;color:#fff">${shots.map((s) => `<figure style="margin:0"><img style="width:100%;display:block" src="data:image/jpeg;base64,${s.jpg}"><figcaption>${s.id.replace(/>/g, '&gt;')}</figcaption></figure>`).join('')}</body>`);
  await lab.waitForTimeout(200);
  await lab.screenshot({ path: `qa/${name}.jpg`, type: 'jpeg', quality: 85, fullPage: true });
  await ctx.close();
}

try {
  await run('desktop', { width: 1440, height: 900 });
  await run('mobile', { width: 390, height: 844 }, { mobile: true });
  await run('reduced', { width: 1440, height: 900 }, { reduced: true });
} catch (e) { fail(`QA stopped: ${e.message.split('\n')[0]}`); }
await browser.close();
if (server) { try { process.kill(-server.pid); } catch {} }

const verdict = fails.length ? 'FAIL' : 'PASS';
writeFileSync('qa/report.json', JSON.stringify({ verdict, fails, warns, notes }, null, 2));
console.log(`\n${verdict}  ${fails.length} problems, ${warns.length} warnings`);
fails.forEach((f) => console.log('  FAIL ', f)); warns.forEach((f) => console.log('  warn ', f));
console.log('  info ', JSON.stringify(notes));
console.log('\nNow open qa/desktop.jpg and qa/mobile.jpg and judge them. A PASS here only means nothing is broken.');
process.exit(fails.length ? 1 : 0);
