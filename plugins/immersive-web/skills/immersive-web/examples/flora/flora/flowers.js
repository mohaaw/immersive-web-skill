import * as THREE from 'three';
import { lathe } from '../engine/geometry.js';
import { COL, V3, TAU, clamp01, smooth, rng, gridGeo, paint, applyM, pose, rod, orientGeo, leafGeo } from './helpers.js';

const STEM_SEGMENTS = 26;

/** Stem from a flower base to the tie point, with optional thorns and leaves. */
function addStem(stems, leaves, base, tie, r, seed, { color, thorns = false, leafSpecs = [] }) {
  const rnd = rng(seed * 7 + 3);
  const end = V3(...tie);
  const mid = base.clone().lerp(end, 0.55);
  mid.x += (rnd() - 0.5) * 0.35; mid.z += (rnd() - 0.5) * 0.25 + 0.04;
  const curve = new THREE.CatmullRomCurve3([base, mid, end], false, 'centripetal');
  stems.push(paint(new THREE.TubeGeometry(curve, STEM_SEGMENTS, r, 6, false), color));
  if (thorns) {
    [0.36, 0.56, 0.72].forEach((u, i) => {
      const p = curve.getPoint(u);
      const dir = V3((i % 2 ? 1 : -1) * (0.8 + rnd() * 0.4), 0.25, 0.35 + rnd() * 0.35).normalize();
      const g = new THREE.ConeGeometry(r * 1.15, r * 4, 5);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir));
      g.translate(p.x + dir.x * r * 0.8, p.y + dir.y * r * 0.8, p.z + dir.z * r * 0.8);
      stems.push(paint(g, color.clone().multiplyScalar(0.88)));
    });
  }
  leafSpecs.forEach((ls, i) => {
    const p = curve.getPoint(ls.t);
    const dir = V3(ls.side, ls.rise ?? 0.42, ls.z ?? 0.3).normalize();
    leaves.push(orientGeo(leafGeo({ ...ls.geo, seed: seed + i * 3.1 }), p, dir, V3(0, 0.2, 1).normalize(), ls.twist ?? 0.12));
  });
  return curve;
}

// ── Nightrose ───────────────────────────────────────────────────────────────
const ROSE_RINGS = [
  { n: 3, tilt: [0.1, 0.24], len: 0.46, wid: 0.34, rad: 0.045, y: 0.12, curl: -0.34, cup: 0.26 },
  { n: 4, tilt: [0.3, 0.46], len: 0.54, wid: 0.44, rad: 0.07, y: 0.08, curl: -0.16, cup: 0.24 },
  { n: 5, tilt: [0.58, 0.8], len: 0.62, wid: 0.54, rad: 0.085, y: 0.04, curl: 0.04, cup: 0.22 },
  { n: 6, tilt: [0.9, 1.12], len: 0.68, wid: 0.6, rad: 0.08, y: 0, curl: 0.24, cup: 0.19 },
  { n: 7, tilt: [1.22, 1.46], len: 0.72, wid: 0.62, rad: 0.04, y: -0.03, curl: 0.44, cup: 0.16 },
];

function rosePetalGeo({ length, width, curl, cup, wave, seed, ringIdx }) {
  return gridGeo(14, 12, (u, v) => {
    // Obovate petal: widest above the middle, rounded lip with a soft notch at the centre.
    const w = width * Math.pow(Math.sin(Math.PI * (0.05 + 0.89 * Math.pow(u, 0.72))), 0.56);
    const notch = length * 0.05 * smooth(0.82, 1, u) * Math.max(0, 1 - Math.abs(v) * 2.2);
    return [
      v * w + 0.04 * Math.sin(u * 2.8 + seed) * u * v,
      u * length - notch,
      curl * length * Math.pow(u, 2.1) - cup * w * v * v * (0.45 + 0.55 * u) + wave * u * Math.sin(v * 4.2 + u * 5 + seed) * Math.abs(v),
    ];
  }, (u, v, c) => {
    const e = clamp01(smooth(0.05, 0.55, u) * 0.72 + 0.28 * Math.abs(v));
    c.copy(COL.roseBase).lerp(COL.roseMid, smooth(0, 0.5, e)).lerp(COL.roseEdge, smooth(0.45, 0.95, e));
    if (ringIdx >= 3) c.lerp(COL.roseHi, 0.22 * smooth(0.5, 0.95, e) * (ringIdx - 2) / 2);
    const rim = Math.max(smooth(0.9, 1, Math.abs(v)), smooth(0.9, 1, u));
    c.lerp(COL.roseGold, rim * (0.3 + 0.12 * ringIdx));
  });
}

export function addNightrose(petals, stems, leaves, cfg) {
  const fm = pose(cfg.pos, cfg.rx, cfg.ry, cfg.rz, cfg.scale);
  const rnd = rng(cfg.seed);
  // Tight central bud so the heart of the rose never shows daylight.
  const bud = new THREE.SphereGeometry(0.1, 10, 8);
  bud.scale(0.8, 1.5, 0.8); bud.translate(0, 0.3, 0);
  petals.push(applyM(paint(bud, COL.roseBase.clone().lerp(COL.roseMid, 0.55)), fm));
  ROSE_RINGS.forEach((ring, ri) => {
    for (let j = 0; j < ring.n; j++) {
      const phi = (j / ring.n) * TAU + ri * 0.55 + (rnd() - 0.5) * 0.25;
      const tilt = ring.tilt[0] + (ring.tilt[1] - ring.tilt[0]) * rnd();
      const g = rosePetalGeo({
        length: ring.len * (0.94 + 0.12 * rnd()), width: ring.wid * (0.94 + 0.12 * rnd()),
        curl: ring.curl, cup: ring.cup, wave: 0.03, seed: rnd() * 9 + j, ringIdx: ri,
      });
      const seat = new THREE.Object3D();
      seat.position.set(ring.rad * Math.sin(phi), ring.y, ring.rad * Math.cos(phi));
      seat.rotation.set(tilt, phi, (rnd() - 0.5) * 0.3, 'YXZ');
      seat.updateMatrix();
      g.applyMatrix4(seat.matrix); g.applyMatrix4(fm);
      petals.push(g);
    }
  });
  // Sepals cup the base of each rose.
  for (let j = 0; j < 5; j++) {
    const phi = (j / 5) * TAU + 0.3;
    const g = leafGeo({ length: 0.34, width: 0.13, curl: 0.5, cup: 0.1, wave: 0.02, seed: j + cfg.seed, shape: 0.7, cBase: COL.calyxBase, cMid: COL.calyxMid, cEdge: COL.calyxEdge, cVein: COL.leafVein });
    const seat = new THREE.Object3D();
    seat.position.set(0.06 * Math.sin(phi), -0.02, 0.06 * Math.cos(phi));
    seat.rotation.set(1.35, phi, 0, 'YXZ'); seat.updateMatrix();
    leaves.push(applyM(applyM(g, seat.matrix), fm));
  }
  const base = new THREE.Vector3(0, -0.1, 0).applyMatrix4(fm);
  addStem(stems, leaves, base, cfg.tie, 0.036, cfg.seed, {
    color: COL.roseStem, thorns: true,
    leafSpecs: [{
      t: 0.42, side: 0.85, rise: 0.5, z: 0.45,
      geo: { length: 0.56, width: 0.21, curl: 0.2, shape: 0.78, cBase: COL.leafDeep, cMid: COL.leafMid, cEdge: COL.leafEdge, cVein: COL.leafVein },
    }],
  });
}

// ── Lantern Lily ────────────────────────────────────────────────────────────
function callaGeo(seed) {
  const ARC = 4.9, L = 0.98;
  return gridGeo(18, 22, (u, v) => {
    const vv = (v + 1) / 2;
    const a = Math.PI + (vv - 0.5) * ARC;
    const lip = Math.pow(smooth(0.58, 1, vv), 1.6);
    const body = 0.085 + 0.29 * Math.pow(u, 1.05) + 0.11 * Math.pow(smooth(0.6, 1, u), 1.8);
    const r = body + lip * 0.12 * Math.pow(u, 2.1) + 0.028 * Math.sin(vv * TAU + u * 4.2 + seed) * u + 0.012 * Math.sin(vv * 10 + u * 2);
    return [
      Math.sin(a) * r - 0.05 * lip * Math.pow(u, 2.6),
      u * L + lip * 0.055 * Math.pow(u, 2.5) + 0.02 * Math.sin(vv * 7.5 + seed) * u - 0.035 * Math.pow(u, 5),
      Math.cos(a) * r + lip * 0.12 * Math.pow(u, 2.4) + 0.018 * Math.sin(vv * 8 + seed) * u,
    ];
  }, (u, v, c) => {
    const vv = (v + 1) / 2, edge = Math.abs(vv - 0.5) * 2;
    c.copy(COL.callaGreen).lerp(COL.callaIvory, smooth(0.04, 0.3, u));
    c.lerp(COL.callaWarm, (1 - smooth(0.2, 0.45, u)) * smooth(0.0, 0.12, u) * 0.65);
    c.lerp(COL.callaWarm, smooth(0.45, 1, edge) * smooth(0.12, 0.7, u) * 0.6);
    c.lerp(COL.callaTip, smooth(0.8, 1, u) * 0.6);
  });
}

function spadixGeo() {
  const g = lathe([[0.02, 0], [0.062, 0.03], [0.078, 0.14], [0.07, 0.36], [0.05, 0.52], [0.03, 0.62], [0, 0.68]], 28);
  g.translate(0, 0.14, 0.06);
  return g;
}

export function addLily(bracts, spadices, stems, leaves, cfg) {
  const fm = pose(cfg.pos, cfg.rx, cfg.ry, cfg.rz, cfg.scale);
  bracts.push(applyM(callaGeo(cfg.seed), fm));
  spadices.push(applyM(spadixGeo(), fm));
  const base = new THREE.Vector3(0, -0.08, 0).applyMatrix4(fm);
  addStem(stems, leaves, base, cfg.tie, 0.04, cfg.seed, {
    color: COL.lilyStem,
    leafSpecs: [
      { t: 0.36, side: -0.9, rise: 0.42, z: 0.35, geo: { length: 0.74, width: 0.17, curl: 0.24, shape: 0.68, cBase: COL.leafDeep, cMid: COL.lilyStem, cEdge: COL.leafEdge, cVein: COL.leafVein } },
      { t: 0.56, side: 0.85, rise: 0.55, z: 0.25, twist: -0.2, geo: { length: 0.55, width: 0.14, curl: 0.2, shape: 0.68, cBase: COL.leafDeep, cMid: COL.leafMid, cEdge: COL.leafEdge, cVein: COL.leafVein } },
    ],
  });
}

// ── Ash Poppy ───────────────────────────────────────────────────────────────
const POPPY_RINGS = [
  { n: 4, tilt: [1.08, 1.22], len: 0.6, wid: 0.58, rad: 0.03, y: 0.02, curl: 0.1, cup: 0.1, outer: false },
  { n: 5, tilt: [1.34, 1.52], len: 0.68, wid: 0.64, rad: 0.02, y: -0.01, curl: 0.07, cup: 0.08, outer: true },
];

function poppyPetalGeo({ length, width, curl, cup, seed, outer }) {
  return gridGeo(12, 10, (u, v) => {
    const prof = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.5) * (1 + 0.06 * Math.sin(u * 6 + seed));
    const w = width * prof;
    const ruffle = 0.07 * Math.pow(u, 1.5) * Math.sin(v * 6.5 + seed + u * 5.5) * (0.35 + 0.65 * Math.abs(v));
    return [
      v * w + 0.025 * Math.sin(seed + u * 3) * v * u,
      u * length * (1 - 0.06 * v * v * (1 - u)),
      curl * length * u * u - cup * w * v * v * (0.5 + 0.5 * u) + ruffle,
    ];
  }, (u, v, c) => {
    c.copy(COL.poppyEmber).lerp(COL.poppyMid, smooth(0.02, 0.42, u)).lerp(outer ? COL.poppyEdge : COL.poppyEdgeIn, smooth(0.32, 0.9, u) * (0.72 + 0.28 * Math.abs(v)));
    c.multiplyScalar(0.92 + 0.08 * (0.5 + 0.5 * Math.cos(v * 6 + seed + u * 2)));
    c.lerp(COL.poppyEmber, (1 - smooth(0.0, 0.2, u)) * 0.35);
  });
}

export function addPoppy(petals, embers, cores, stems, leaves, cfg) {
  const fm = pose(cfg.pos, cfg.rx, cfg.ry, cfg.rz, cfg.scale);
  const rnd = rng(cfg.seed);
  POPPY_RINGS.forEach((ring, ri) => {
    for (let j = 0; j < ring.n; j++) {
      const phi = (j / ring.n) * TAU + ri * 0.62 + (rnd() - 0.5) * 0.22;
      const tilt = ring.tilt[0] + (ring.tilt[1] - ring.tilt[0]) * rnd();
      const g = poppyPetalGeo({ length: ring.len * (0.94 + 0.12 * rnd()), width: ring.wid * (0.94 + 0.1 * rnd()), curl: ring.curl, cup: ring.cup, seed: rnd() * 9 + j, outer: ring.outer });
      const seat = new THREE.Object3D();
      seat.position.set(ring.rad * Math.sin(phi), ring.y, ring.rad * Math.cos(phi));
      seat.rotation.set(tilt, phi, (rnd() - 0.5) * 0.28, 'YXZ');
      seat.updateMatrix();
      petals.push(applyM(applyM(g, seat.matrix), fm));
    }
  });
  // Dark seed head.
  const core = new THREE.SphereGeometry(0.16, 16, 10);
  core.scale(1, 0.36, 1); core.translate(0, 0.1, 0);
  cores.push(applyM(core, fm));
  // Ring of 18 ember-tipped stamens.
  for (let j = 0; j < 18; j++) {
    const phi = j * 2.399 + cfg.seed * 0.7;
    const r1 = 0.2 + 0.035 * Math.sin(j * 1.9 + cfg.seed);
    const a = [0.105 * Math.sin(phi), 0.12, 0.105 * Math.cos(phi)];
    const b = [r1 * Math.sin(phi), 0.255 + 0.02 * Math.cos(j * 2.3), r1 * Math.cos(phi)];
    embers.push(applyM(applyM(rod(a, b, 0.011, 5, 0.008), new THREE.Matrix4()), fm));
    const bead = new THREE.SphereGeometry(0.032, 7, 5);
    bead.scale(0.9, 1.4, 0.9); bead.translate(b[0], b[1], b[2]);
    embers.push(applyM(bead, fm));
  }
  const base = new THREE.Vector3(0, -0.06, 0).applyMatrix4(fm);
  addStem(stems, leaves, base, cfg.tie, 0.034, cfg.seed, {
    color: COL.poppyStem,
    leafSpecs: [{
      t: 0.5, side: -0.9, rise: 0.5, z: 0.3,
      geo: { length: 0.5, width: 0.16, curl: 0.22, shape: 0.76, cBase: COL.leafDeep, cMid: COL.poppyStem, cEdge: COL.leafEdge, cVein: COL.leafVein },
    }],
  });
}
