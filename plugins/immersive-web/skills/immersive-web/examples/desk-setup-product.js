import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ring, disc, radial, roundedBox, screw, tube, plate } from './engine/geometry.js';
import { printTexture } from './engine/materials.js';

const NAVY = '#0b1a3a', BLUE = '#2450ff', GOLD = '#ffb800', WHITE = '#f4f6fb';
const lerp = THREE.MathUtils.lerp;
const clamp = (x) => Math.min(1, Math.max(0, x));

/** A whole desk. Every product is one part: floating when exploded, on the table when assembled. */
export function createProduct(m) {
  const group = new THREE.Group(), parts = [], items = [];
  const mesh = (g, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
  const set = (...c) => { const g = new THREE.Group(); g.add(...c); return g; };
  const paint = (base, color, more = {}) => { const c = base.clone(); c.color.set(color); return Object.assign(c, more); };
  const satin = (color) => paint(m.steel, color, { roughness: 0.55, roughnessMap: null, envMapIntensity: 1.5 });
  const print = (w, h, px, draw, more = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: printTexture(draw, px), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, ...more }));
  const led = new THREE.MeshBasicMaterial({ color: GOLD });

  const white = paint(m.ceramic, WHITE), blue = paint(m.paint, BLUE), gold = paint(m.paint, GOLD), navy = paint(m.plastic, NAVY, { roughness: 0.42, clearcoat: 0.4 });
  const silver = satin('#d5dae4'), dark = paint(m.plastic, '#14171f');

  const DESK = -1.35;
  /** float / focus: { p: position, r: rotation, s: scale } */
  const add = (name, key, body, home, homeTurn, float, focus) => {
    const object = new THREE.Group(), pose = new THREE.Group();
    pose.add(body); object.add(pose); object.position.set(...home); group.add(object);
    parts.push({ name, object, away: float.p.map((v, i) => v - home[i]) });
    items.push({ object, pose, key, homeTurn, float, focus, at: new THREE.Vector3() });
  };

  // Keyboard: six layers.
  const tiny = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 1, r);
  const U = 0.3, H = 0.2;
  const rows = [Array(15).fill(1), [...Array(13).fill(1), 2], [1.5, ...Array(12).fill(1), 1.5], [1.75, ...Array(11).fill(1), 2.25], [2.25, ...Array(10).fill(1), 1.75, 1], [1.25, 1.25, 1.25, 6.25, 1, 1, 1, 1, 1]];
  const latin = [['Esc', ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`), 'Prt', 'Del'], [...'`1234567890-=', 'Back'], ['Tab', ...'QWERTYUIOP[]', '\\'], ['Caps', ...'ASDFGHJKL;\'', 'Enter'], ['Shift', ...'ZXCVBNM,./', 'Shift', '↑'], ['Ctrl', 'Fn', 'Alt', '', 'Alt', 'Ctrl', '←', '↓', '→']];
  const arabic = { 2: ['', ...'ضصثقفغعهخحجد', ''], 3: ['', ...'شسيبلاتنمكط', ''], 4: ['', 'ئ', 'ء', 'ؤ', 'ر', 'لا', 'ى', 'ة', 'و', 'ز', 'ظ', '', ''] };
  const keys = [];
  rows.forEach((row, r) => { let x = 0; row.forEach((w, c) => { const mod = w !== 1 && w < 6 || r === 0 && (c < 1 || c > 12) || r === 5 && w < 6; keys.push({ x: x + w / 2 - 7.5, z: r - 2.5, w, r, c, tone: (r === 0 && c === 0) || (r === 3 && w === 2.25) ? GOLD : mod ? BLUE : WHITE }); x += w; }); });
  const capGeo = (w) => { const g = roundedBox(w * U - 0.03, H, U - 0.03, 0.045), v = g.attributes.position, half = w * U / 2; for (let i = 0; i < v.count; i++) { const t = v.getY(i) / H + 0.5; v.setX(i, v.getX(i) - Math.sign(v.getX(i)) * 0.03 * t * Math.min(1, Math.abs(v.getX(i)) / half * 1.2)); v.setZ(i, v.getZ(i) * (1 - 0.2 * t)); } return toCreasedNormals(g, 0.7); };
  const instances = (geo, mat, list, y = 0, color) => { const o = new THREE.Object3D(), im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((k, i) => { o.position.set(k.x * U, y, k.z * U); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (color) im.setColorAt(i, new THREE.Color(k.tone)); }); im.frustumCulled = false; return im; };
  const caps = new THREE.Group(), capMat = paint(m.ceramic, '#ffffff', { roughness: 0.45, clearcoat: 0.35 });
  for (const w of new Set(keys.map((k) => k.w))) caps.add(instances(capGeo(w), capMat, keys.filter((k) => k.w === w), 0, true));
  const legends = print(15 * U, 6 * U, [3000, 1200], (g) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const k of keys) {
      const x = (k.x + 7.5) * 200, y = (k.z + 3) * 200, a = arabic[k.r]?.[k.c], l = latin[k.r][k.c];
      g.fillStyle = k.tone === BLUE ? '#ffffff' : NAVY;
      g.font = `600 ${l.length > 1 ? 40 : 66}px "Alexandria Variable", sans-serif`;
      g.fillText(l, a ? x - 34 : x, a ? y - 26 : y - 4);
      if (a) { g.fillStyle = BLUE; g.fillText(a, x + 32, y + 30); }
    }
  });
  legends.rotation.x = -Math.PI / 2; legends.position.y = H / 2 + 0.002; caps.add(legends);
  const switches = set(instances(tiny(0.2, 0.12, 0.2, 0.02), dark, keys), instances(tiny(0.1, 0.12, 0.1, 0.015), gold, keys, 0.1));
  const kbPlate = mesh(roundedBox(4.62, 0.04, 1.92, 0.02), satin('#e9b44a'));
  const pcb = set(mesh(roundedBox(4.58, 0.04, 1.88, 0.02), paint(m.plastic, '#0d5a4c')), instances(tiny(0.08, 0.03, 0.05, 0.01), led, keys, 0.03), mesh(roundedBox(0.4, 0.05, 0.4, 0.01), dark, 1.2, -0.04, 0));
  const pad = mesh(roundedBox(4.56, 0.07, 1.86, 0.03), paint(m.rubber, BLUE));
  const tray = set(mesh(roundedBox(4.86, 0.2, 2.14, 0.09), navy), mesh(roundedBox(4.88, 0.03, 2.16, 0.015), gold, 0, 0.02), mesh(roundedBox(0.3, 0.09, 0.04, 0.02), m.steel, -1.4, 0, -1.07));
  const kb = [[tray, 0.1, -0.75], [pad, 0.19, -0.42], [pcb, 0.22, -0.08], [kbPlate, 0.25, 0.28], [switches, 0.3, 0.62], [caps, 0.44, 1.1]];
  add('كيبورد', 'fKb', set(...kb.map((k) => k[0])), [0, DESK, 1.45], 0, { p: [0.9, -1.75, 1.6], r: [0.95, 0.2, 0.14], s: 1 }, { p: [0, -0.15, 0], r: [0.5, 0.45, 0.06], s: 1.22 });

  // Mouse
  const shell = new THREE.SphereGeometry(1, 72, 48), sv = shell.attributes.position;
  const surf = (x, y, z) => { const w = 0.4 - 0.05 * Math.cos(z * 3); return [Math.sign(x) * Math.abs(x) ** 0.8 * w, y > 0 ? y ** 0.85 * (0.4 + 0.07 * z) : y * 0.09, z * 0.72]; };
  for (let i = 0; i < sv.count; i++) sv.setXYZ(i, ...surf(sv.getX(i), sv.getY(i), sv.getZ(i)));
  shell.computeVertexNormals();
  const seam = []; for (let i = 0; i <= 20; i++) { const a = 0.12 + i / 20 * 1.5; const [, y, z] = surf(0, Math.sin(a), -Math.cos(a)); seam.push([0, y, z]); }
  const belt = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, [x, , z] = surf(Math.cos(a), 0, Math.sin(a)); belt.push([x * 1.005, 0.015, z * 1.005]); }
  const wheel = set(mesh(disc(0.1, 0.09, 0.02, 40), dark), radial(roundedBox(0.02, 0.07, 0.012, 0.004), m.gold, 28, 0.1)); wheel.rotation.z = Math.PI / 2; wheel.position.set(0, 0.29, -0.42);
  add('ماوس', 'fMs', set(mesh(shell, gold, 0, 0.1), mesh(tube(seam, 0.012, 60), dark, 0, 0.1), mesh(tube(belt, 0.02, 160), led, 0, 0.1), wheel), [3.15, DESK, 1.5], -0.12, { p: [-2.3, -1.85, 2.2], r: [0.75, 0.7, -0.15], s: 1.15 }, { p: [0, 0, 0], r: [0.6, 0.6, 0], s: 2 });

  // Headphones: cups open along X.
  const cups = [];
  const g = (ctx, w, h) => { ctx.fillStyle = '#fff'; ctx.font = `700 ${h * 0.86}px Georgia, "Times New Roman", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('d', w / 2, h * 0.42); };
  const cup = (side) => {
    const badge = print(0.5, 0.5, [256, 256], g); badge.rotation.set(-Math.PI / 2, 0, side > 0 ? Math.PI / 2 : -Math.PI / 2); badge.position.y = 0.036;
    const cushion = mesh(new THREE.TorusGeometry(0.4, 0.15, 28, 80), m.leather, 0, 0, 0, Math.PI / 2);
    const driver = set(mesh(disc(0.4, 0.06, 0.015), m.steel), mesh(disc(0.2, 0.09, 0.03), m.copper), radial(disc(0.022, 0.075, 0.004, 12), dark, 22, 0.31), mesh(ring(0.13, 0.08, 0.14, 0.01), m.gold));
    const body = set(mesh(ring(0.62, 0.42, 0.26, 0.09), white), mesh(disc(0.44, 0.1, 0.02), navy, 0, -0.02), radial(roundedBox(0.03, 0.14, 0.012, 0.004), dark, 60, 0.615));
    const light = mesh(ring(0.52, 0.45, 0.05, 0.015), led);
    const cap = set(mesh(disc(0.44, 0.06, 0.025), blue), badge);
    const layers = [[cushion, -0.12, -0.05], [driver, -0.01, 0.38], [body, 0.08, 0.78], [light, 0.21, 1.12], [cap, 0.23, 1.42]];
    cups.push(...layers);
    const c = set(...layers.map((l) => l[0])); c.rotation.z = -side * Math.PI / 2; c.position.set(side * 0.93, -0.5, 0); return c;
  };
  const band = new THREE.TorusGeometry(0.97, 0.1, 24, 96, Math.PI); band.scale(1, 1, 1.9);
  const rail = new THREE.TorusGeometry(1.1, 0.03, 16, 96, Math.PI); rail.scale(1, 1, 5);
  const mic = [[-1.05, -0.75, 0.3], [-1.05, -1, 0.7], [-0.85, -1.12, 1.05], [-0.55, -1.12, 1.25]];
  add('سماعة', 'fHp', set(mesh(band, m.leather, 0, 0.12), mesh(rail, white, 0, 0.12), ...[-1, 1].flatMap((s) => [mesh(roundedBox(0.05, 0.62, 0.2, 0.02), m.brass, s * 1.08, -0.12), cup(s)]), mesh(tube(mic, 0.03), dark), mesh(new THREE.SphereGeometry(0.09, 32, 20), m.rubber, -0.52, -1.12, 1.27)), [-3.85, DESK + 1.13, -0.35], 0.55, { p: [-5.0, 1.55, 0.6], r: [0.2, 0.6, 0.22], s: 1.12 }, { p: [0, 0.1, 0], r: [0.12, 0.55, 0.05], s: 1.55 });

  // Laptop stand with two fans, and the laptop on it.
  const rr = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const topShape = rr(2.75, 2, 0.22);
  const hole = (x, y, r) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); topShape.holes.push(p); };
  hole(-0.52, 0.05, 0.42); hole(0.52, 0.05, 0.42);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const p = new THREE.Path(), x = s * 1.17, y = -0.55 + i * 0.2; p.moveTo(x - 0.1, y); p.lineTo(x + 0.1, y); p.lineTo(x + 0.1, y + 0.08); p.lineTo(x - 0.1, y + 0.08); topShape.holes.push(p); }
  const topGeo = new THREE.ExtrudeGeometry(topShape, { depth: 0.05, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3, curveSegments: 48 }); topGeo.rotateX(-Math.PI / 2);
  const blade = plate([[0.08, -0.03], [0.24, -0.1], [0.385, -0.08], [0.37, 0.07], [0.22, 0.05], [0.08, 0.04]], 0.012, 0.004); blade.rotateX(-Math.PI / 2 + 0.35);
  const fans = [-0.52, 0.52].map((x) => { const f = set(radial(blade, white, 11, 0), mesh(disc(0.12, 0.08, 0.02, 48), white), mesh(disc(0.06, 0.1, 0.02, 32), blue)); f.position.set(x, 0.03, -0.05); return f; });
  const guards = [-0.52, 0.52].flatMap((x) => [mesh(ring(0.43, 0.405, 0.09, 0.01), m.chrome, x, 0.03, -0.05), mesh(ring(0.4, 0.385, 0.03, 0.006), led, x, -0.02, -0.05)]);
  const feet = [[-1.2, -0.82], [1.2, -0.82], [-1.2, 0.82], [1.2, 0.82]].map(([x, z]) => mesh(disc(0.12, 0.03, 0.01, 40), m.rubber, x, 0.075, z));
  const screen = print(2.72, 1.62, [1632, 972], (c, w, h) => {
    const s = c.createLinearGradient(0, 0, w, h); s.addColorStop(0, '#1b46ff'); s.addColorStop(1, '#0a1f8f'); c.fillStyle = s; c.fillRect(0, 0, w, h);
    c.fillStyle = GOLD; c.beginPath(); c.arc(w * 0.27, h * 0.52, h * 0.3, 0, 7); c.fill();
    c.fillStyle = '#1b46ff'; c.font = `700 ${h * 0.5}px Georgia, "Times New Roman", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('d', w * 0.27, h * 0.46);
    c.fillStyle = '#fff'; c.direction = 'rtl'; c.textAlign = 'right'; c.font = '800 150px "Alexandria Variable"'; c.fillText('مكتبك', w * 0.93, h * 0.42);
    c.font = '500 62px "Alexandria Variable"'; c.fillText('كل إكسسوارات كمبيوترك', w * 0.93, h * 0.62);
  }, { transparent: false, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.3 });
  screen.material.emissiveMap = screen.material.map; screen.position.set(0, 0.95, 0.035);
  const lapKeys = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++) lapKeys.push({ x: (c - 6) * 0.6, z: (r - 2) * 0.6 - 1.1 });
  const lid = set(mesh(roundedBox(2.9, 1.86, 0.06, 0.03), silver, 0, 0.93), mesh(roundedBox(2.82, 1.76, 0.02, 0.01), dark, 0, 0.94, 0.025), screen); lid.position.set(0, 0.08, -0.95); lid.rotation.x = -0.3;
  const laptop = set(mesh(roundedBox(2.9, 0.1, 1.95, 0.04), silver, 0, 0.05), instances(tiny(0.155, 0.03, 0.155, 0.01), dark, lapKeys, 0.105), mesh(roundedBox(0.9, 0.012, 0.52, 0.005), satin('#b9c0cd'), 0, 0.1, 0.62), lid);
  const top = set(mesh(topGeo, silver), ...fans, ...guards, ...feet, laptop);
  const arms = [-0.85, 0.85].map((x) => { const a = set(mesh(roundedBox(0.16, 0.07, 1.15, 0.03), silver, 0, 0, 0.5), mesh(disc(0.11, 0.2, 0.02, 40), m.chrome, 0, 0, 0, 0, 0, Math.PI / 2), mesh(disc(0.11, 0.2, 0.02, 40), m.chrome, 0, 0, 1, 0, 0, Math.PI / 2)); a.position.set(x, 0.1, -0.55); return a; });
  add('ستاند لابتوب', 'fSt', set(mesh(roundedBox(2.2, 0.07, 1.6, 0.03), silver, 0, 0.035), mesh(roundedBox(1.9, 0.02, 1.3, 0.01), paint(m.rubber, NAVY), 0, 0.075), ...arms, top), [0, DESK, -1.05], 0, { p: [4.5, 0.35, -0.6], r: [0.3, -0.55, -0.1], s: 0.92 }, { p: [0, -1.5, 0], r: [0.28, 0.5, 0], s: 1.2 });

  // Charger with a see-through body, and its cable.
  const clear = paint(m.frosted, '#e8efff', { roughness: 0.12, thickness: 0.25 });
  const inside = set(mesh(roundedBox(0.06, 0.95, 0.72, 0.01), paint(m.plastic, '#0d5a4c'), -0.3), mesh(roundedBox(0.36, 0.38, 0.38, 0.03), gold, 0, 0.24, -0.1), mesh(ring(0.2, 0.1, 0.16, 0.04), m.copper, 0.02, -0.2, -0.05), radial(roundedBox(0.13, 0.18, 0.03, 0.01), m.copper, 18, 0.15, { y: -0.2 }), mesh(disc(0.09, 0.32, 0.03, 40), blue, 0.23, -0.22, 0.24), mesh(disc(0.09, 0.32, 0.03, 40), blue, 0.25, 0.2, 0.26), mesh(disc(0.04, 0.03, 0.01, 24), led, -0.25, 0.4, 0.3));
  inside.rotation.y = Math.PI;
  const port = (y) => [mesh(roundedBox(0.36, 0.14, 0.03, 0.06), m.steel, 0, y, 0.475), mesh(roundedBox(0.3, 0.085, 0.034, 0.04), dark, 0, y, 0.476)];
  const pin = () => set(mesh(disc(0.055, 0.5, 0.03, 32), m.chrome, 0, 0, 0, Math.PI / 2), mesh(disc(0.058, 0.2, 0.01, 32), dark, 0, 0, 0.18, Math.PI / 2));
  const pins = [-0.2, 0.2].map((x) => { const p = pin(); p.position.set(x, 0, -0.72); return p; });
  const wire = [[0, 0, 0.62], [0, 0, 1], [0.15, -0.12, 1.5], [0.8, -0.35, 1.95], [1.7, -0.2, 1.8], [2.3, 0.3, 1.2], [2.9, 0.4, 0.4], [3.9, 0.1, -0.2], [5.4, 0.2, -0.4], [9, 0.6, -1]];
  const cable = set(mesh(roundedBox(0.29, 0.08, 0.26, 0.04), m.gold, 0, 0, 0.1), mesh(roundedBox(0.42, 0.2, 0.42, 0.07), white, 0, 0, 0.4), mesh(ring(0.085, 0.04, 0.26, 0.02, 40), blue, 0, 0, 0.7, Math.PI / 2), mesh(tube(wire, 0.05, 260), blue));
  cable.position.set(0, 0.2, 0.4);
  const label = print(0.7, 0.22, [512, 160], (c, w, h) => { c.fillStyle = '#fff'; c.font = '700 96px "Alexandria Variable"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('USB-C', w / 2, h / 2); }); label.position.set(0, -0.42, 0.474);
  const charger = set(mesh(roundedBox(0.92, 1.16, 0.8, 0.1), clear), inside, mesh(roundedBox(0.94, 1.18, 0.1, 0.05), navy, 0, 0, 0.42), mesh(roundedBox(0.94, 1.18, 0.12, 0.05), white, 0, 0, -0.42), ...port(0.2), ...port(-0.1), label, ...pins, cable);
  add('شاحن', 'fCh', charger, [3.9, DESK + 0.6, -0.9], -0.5, { p: [0.3, 2.35, 0.2], r: [0.25, -0.55, 0.18], s: 1 }, { p: [-0.5, 0, 0], r: [0.22, 0.75, 0], s: 1.9 });

  // Hard drive with the lid off.
  const platter = set(mesh(disc(0.64, 0.03, 0.008), m.chrome), mesh(disc(0.17, 0.07, 0.015), m.steel, 0, 0.02), radial(screw(0.03, 0.05), m.gold, 6, 0.11, { y: 0.055 }));
  platter.position.set(0, 0.32, -0.3);
  const arm = set(mesh(plate([[-0.13, -0.1], [0.13, -0.1], [0.06, 0.4], [0.02, 0.78], [-0.02, 0.78], [-0.06, 0.4]], 0.03, 0.008), m.brass, 0, 0, 0, -Math.PI / 2), mesh(disc(0.11, 0.12, 0.02, 40), m.steel)); arm.position.set(0.42, 0.36, 0.62);
  const frame = new THREE.Shape(rr(1.5, 2.1, 0.12).getPoints(12)); frame.holes.push(new THREE.Path(rr(1.36, 1.96, 0.1).getPoints(12)));
  const wall = new THREE.ExtrudeGeometry(frame, { depth: 0.16, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }); wall.rotateX(-Math.PI / 2);
  add('هارد', 'fHd', set(mesh(roundedBox(1.52, 0.24, 2.12, 0.05), satin('#aeb6c4'), 0, 0.12), mesh(wall, silver, 0, 0.23), platter, arm, mesh(roundedBox(0.5, 0.06, 0.4, 0.02), dark, -0.35, 0.27, 0.72), ...[[-0.66, -0.96], [0.66, -0.96], [-0.66, 0.96], [0.66, 0.96]].map(([x, z]) => mesh(screw(0.05, 0.1), m.gold, x, 0.41, z))), [-3.4, DESK, 1.65], 0.3, { p: [-5.4, -1.75, 0.3], r: [0.95, 0.35, 0.2], s: 0.95 }, { p: [0, 0, 0], r: [0.8, 0.5, 0], s: 1.8 });

  // Table and mat come up from below. Soft dark patches stand in for contact shadows.
  const wood = paint(m.plastic, '#ffffff', { roughness: 0.55, clearcoat: 0.25, bumpMap: null, map: printTexture((c, w, h) => { c.fillStyle = '#c98f56'; c.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { c.strokeStyle = `rgba(${i % 3 ? '92,52,22' : '255,214,160'},${0.05 + Math.random() * 0.13})`; c.lineWidth = 1 + Math.random() * 4; const y = Math.random() * h, a = Math.random() * 14; c.beginPath(); for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x / 170 + i) * a); c.stroke(); } }, [2048, 512]) });
  const matMesh = mesh(roundedBox(9.4, 0.06, 4.3, 0.03), paint(m.rubber, '#122a66'), 0, -0.03, 0.55);
  const name = print(2.3, 0.4, [1024, 178], (c, w, h) => { c.fillStyle = GOLD; c.font = '700 110px "Alexandria Variable"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('YOUR DESK', w / 2, h / 2); }); name.rotation.x = -Math.PI / 2; name.position.set(-2.9, 0.004, 2.4); name.scale.setScalar(0.7);
  const soft = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, map: printTexture((c, w, h) => { const s = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); s.addColorStop(0, 'rgba(0,4,20,.95)'); s.addColorStop(0.55, 'rgba(0,4,20,.6)'); s.addColorStop(1, 'rgba(0,4,20,0)'); c.fillStyle = s; c.fillRect(0, 0, w, h); }, [256, 256]) });
  const shade = [[0, 1.5, 5.9, 3], [3.15, 1.55, 1.3, 2], [-3.85, -0.35, 3, 1.7], [0, -1.05, 3.6, 2.8], [3.9, -0.9, 1.7, 1.7], [-3.4, 1.65, 2.4, 3]].map(([x, z, w, d]) => { const s = mesh(new THREE.PlaneGeometry(w, d), soft, x, 0.003, z, -Math.PI / 2); return s; });
  const table = set(mesh(roundedBox(11.6, 0.26, 5.7, 0.07), wood, 0, -0.2, 0.2), matMesh, name, ...shade, ...[[-5.2, -2.1], [5.2, -2.1], [-5.2, 2.5], [5.2, 2.5]].flatMap(([x, z]) => [mesh(disc(0.13, 3.4, 0.03, 40), navy, x, -2, z), mesh(ring(0.15, 0.12, 0.16, 0.02, 40), m.gold, x, -3.6, z)]));
  table.position.y = DESK; group.add(table);
  parts.push({ name: 'ترابيزة', object: table, away: [0, -11, 0] });

  const out = new THREE.Vector3(), to = new THREE.Vector3();
  return {
    group, parts, liftAxis: new THREE.Vector3(0, 0.25, 2.6),
    update(s, time) {
      const all = clamp(items.reduce((n, i) => n + (s[i.key] || 0), 0)), e = s.explode;
      items.forEach((it, i) => {
        const f = s[it.key] || 0, gone = Math.max(0, all - f), bob = e * (1 - f);
        // Others leave outward, past the edge of the screen.
        out.set(it.float.p[0], it.float.p[1], 0).normalize().multiplyScalar(gone ** 2.4 * 13);
        it.object.position.x *= 1 - 0.5 * s.narrow * e; it.object.position.y += it.float.p[1] * 0.45 * s.narrow * e; // phones: stack instead of spread
        it.object.position.y += Math.sin(time * 0.9 + i * 1.7) * 0.09 * bob;
        it.object.position.lerp(to.set(...it.focus.p), f).add(out);
        it.object.visible = gone < 0.97;
        it.object.rotation.y *= 1 - f;
        const r = (k) => lerp(lerp(k === 1 ? it.homeTurn : 0, it.float.r[k], e), it.focus.r[k], f);
        it.pose.rotation.set(r(0), r(1) + Math.sin(time * 0.5 + i) * 0.07 * bob, r(2));
        it.pose.scale.setScalar(lerp(lerp(1, it.float.s, e), it.focus.s, f));
      });
      table.visible = e < 0.98;
      kb.forEach(([o, y, up]) => { o.position.y = y + up * s.layers; });
      cups.forEach(([o, y, up]) => { o.position.y = y + up * s.cups; });
      const a = lerp(0.1, 1.15, s.fold); // stand arms swing up
      arms.forEach((o) => { o.rotation.x = -a; });
      top.position.set(0, 0.16 + Math.sin(a), -0.55 + Math.cos(a)); top.rotation.x = 0.26 * s.fold;
      laptop.position.y = 0.09 + s.lap * 1.75;
      fans.forEach((o, i) => { o.rotation.y = time * 9 * (i ? 1 : -1); });
      platter.rotation.y = time * 5;
      cable.position.z = 0.4 + (1 - s.plug) * 1.1;
      led.color.set(GOLD).multiplyScalar(0.9 + s.led * 2.6);
    },
  };
}
