import * as THREE from 'three';
import { COL, V3, TAU, smooth, rng, paint, rod, orientGeo, leafGeo } from './helpers.js';

// ── Night Fern: five fronds, 27 leaflets each ───────────────────────────────
export function addFern(stems, leaves, cfg) {
  const rnd = rng(cfg.seed);
  const base = V3(...cfg.base), tip = V3(...cfg.tip), ctrl = base.clone().lerp(tip, 0.55).add(V3(...cfg.bend));
  const curve = new THREE.QuadraticBezierCurve3(base, ctrl, tip);
  stems.push(paint(new THREE.TubeGeometry(curve, 24, 0.022, 6, false), COL.leafDeep.clone().lerp(COL.fernMid, 0.35)));
  const N = 13;
  for (let i = 0; i < N; i++) {
    const t = 0.18 + 0.77 * (i / (N - 1));
    const P = curve.getPoint(t), T = curve.getTangent(t).normalize();
    const side = new THREE.Vector3().crossVectors(T, V3(0, 0, 1));
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0); else side.normalize();
    const prof = Math.pow(Math.sin(Math.PI * Math.pow((i + 1) / (N + 1), 0.72)), 0.55);
    const len = (0.2 + 0.4 * prof) * cfg.leafScale;
    const wid = (0.052 + 0.08 * prof) * cfg.leafScale;
    for (const s of [-1, 1]) {
      const dir = side.clone().multiplyScalar(s * 0.92).addScaledVector(T, 0.38).normalize();
      const g = leafGeo({
        length: len * (0.92 + 0.14 * rnd()), width: wid, curl: 0.13, cup: 0.05, wave: 0.022,
        seed: rnd() * 9, nu: 8, nv: 2, shape: 0.82,
        cBase: COL.fernBase, cMid: COL.fernMid, cEdge: COL.fernEdge, cVein: COL.fernVein,
      });
      leaves.push(orientGeo(g, P.clone().addScaledVector(dir, 0.02), dir, V3(0, 0, 1), s * (0.26 + rnd() * 0.2)));
    }
  }
  // Terminal leaflet (27th).
  const endP = curve.getPoint(0.975), endT = curve.getTangent(0.975).normalize();
  const endLeaf = leafGeo({
    length: 0.36 * cfg.leafScale, width: 0.075 * cfg.leafScale, curl: 0.1, cup: 0.05, seed: 2.4,
    nu: 8, nv: 2, shape: 0.82, cBase: COL.fernBase, cMid: COL.fernMid, cEdge: COL.fernEdge, cVein: COL.fernVein,
  });
  leaves.push(orientGeo(endLeaf, endP, endT, V3(0, 0, 1), 0));
}

export const FERN_FRONDS = [
  { base: [-0.12, -1.15, -0.25], tip: [-2.12, 2.12, -0.55], bend: [-0.34, 0.24, 0.04], leafScale: 1 },
  { base: [0.12, -1.15, -0.25], tip: [2.16, 2.06, -0.55], bend: [0.34, 0.24, 0.04], leafScale: 1 },
  { base: [-0.1, -1.1, -0.32], tip: [-1.02, 2.74, -0.6], bend: [-0.46, 0.18, 0], leafScale: 0.92 },
  { base: [0.1, -1.1, -0.32], tip: [1.06, 2.72, -0.6], bend: [0.46, 0.18, 0], leafScale: 0.92 },
  { base: [-0.02, -1.2, -0.22], tip: [0.12, 2.76, -0.55], bend: [0.42, 0.34, 0.05], leafScale: 0.95 },
];

// ── Moon Grass: seven pale stalks with bead seed heads ──────────────────────
export const GRASS_TIPS = [
  { tip: [-2.55, 1.68, 0.14], bend: [-0.46, 0.1, 0.1] },
  { tip: [-2.22, 2.52, -0.05], bend: [-0.4, 0.3, 0.05] },
  { tip: [-1.42, 2.92, 0], bend: [-0.25, 0.34, 0.05] },
  { tip: [-0.2, 3.02, 0.08], bend: [-0.05, 0.3, 0.1] },
  { tip: [0.82, 2.92, 0.05], bend: [0.25, 0.34, 0.05] },
  { tip: [1.96, 2.62, -0.02], bend: [0.35, 0.3, 0.05] },
  { tip: [2.56, 1.82, 0.12], bend: [0.46, 0.15, 0.1] },
];

export function addMoonGrass(stems, seeds) {
  const rnd = rng(71);
  GRASS_TIPS.forEach((cfg, i) => {
    const base = V3(-0.12 + i * 0.04, -1.24, 0.02 - i * 0.012);
    const tip = V3(...cfg.tip);
    const ctrl = base.clone().lerp(tip, 0.56).add(V3(...cfg.bend));
    const curve = new THREE.QuadraticBezierCurve3(base, ctrl, tip);
    stems.push(paint(new THREE.TubeGeometry(curve, 36, 0.015, 5, false), COL.grassStem));
    const beads = 9;
    for (let j = 0; j < beads; j++) {
      const t = 0.74 + (0.25 * j) / (beads - 1);
      const P = curve.getPoint(t), T = curve.getTangent(t).normalize();
      const side = new THREE.Vector3().crossVectors(T, V3(0, 0, 1));
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0); else side.normalize();
      const off = Math.sin(j * 2.4 + i) * (0.028 + 0.02 * smooth(0.7, 1, t));
      const r = (0.042 + 0.02 * rnd()) * (j === beads - 1 ? 1.15 : 1);
      const g = new THREE.SphereGeometry(r, 8, 6);
      g.scale(0.92, 1.45, 0.92);
      g.translate(P.x + side.x * off, P.y + off * 0.55, P.z + side.z * off + 0.02);
      seeds.push(g);
    }
  });
}

// ── Gold Pearls: nine gilded berries on a branching sprig ───────────────────
export function addGoldPearls(goldGeos) {
  const hub = V3(0.02, 0.72, 0.9);
  const base = V3(0.02, -1.2, 0.14);
  const mainCurve = new THREE.CatmullRomCurve3([base, V3(0.02, -0.55, 0.45), V3(0.01, 0.18, 0.74), hub], false, 'centripetal');
  goldGeos.push(new THREE.TubeGeometry(mainCurve, 26, 0.018, 6, false));
  const berries = [
    [-0.24, 0.12, 0.02, 0.075], [0.0, 0.23, 0.03, 0.082], [0.23, 0.14, 0.02, 0.072],
    [-0.32, -0.06, 0.0, 0.064], [-0.13, -0.05, 0.04, 0.07], [0.09, -0.06, 0.05, 0.068],
    [0.3, -0.08, 0.0, 0.064], [-0.06, 0.03, 0.08, 0.062], [0.16, 0.04, 0.08, 0.066],
  ];
  for (const [dx, dy, dz, r] of berries) {
    const c = [hub.x + dx, hub.y + dy, hub.z + dz];
    goldGeos.push(rod([hub.x + dx * 0.35, hub.y + dy * 0.35 - 0.02, hub.z + dz * 0.35 - 0.04], c, 0.013, 5));
    const g = new THREE.SphereGeometry(r, 12, 8);
    g.scale(1, 1.08, 1); g.translate(...c);
    goldGeos.push(g);
  }
  // A small star of gold leaves under the berries.
  for (let i = 0; i < 3; i++) {
    const g = new THREE.SphereGeometry(0.085, 8, 5);
    g.scale(1, 0.28, 0.5); g.rotateZ(-0.6 + i * 0.6); g.translate(hub.x + (i - 1) * 0.18, hub.y - 0.2, hub.z - 0.03);
    goldGeos.push(g);
  }
}
