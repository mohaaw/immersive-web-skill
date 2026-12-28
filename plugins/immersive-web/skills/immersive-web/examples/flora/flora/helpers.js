import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TAU = Math.PI * 2;
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const C = (hex) => new THREE.Color(hex);
export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function rng(seed) {
  let s = (seed * 1973 + 9277) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Palette: midnight-green vellum, oxblood silk, antique brass, parchment, glasshouse petals.
export const COL = {
  roseBase: C('#20050b'), roseMid: C('#52101f'), roseEdge: C('#8e1c38'), roseHi: C('#c2405f'), roseGold: C('#e8b55c'),
  callaGreen: C('#778b6c'), callaIvory: C('#f4ead2'), callaWarm: C('#e6b45f'), callaTip: C('#fffaf0'),
  poppyEmber: C('#73201c'), poppyMid: C('#b7aa9b'), poppyEdge: C('#f1e7d4'), poppyEdgeIn: C('#d9cdb9'),
  leafDeep: C('#0e2a20'), leafMid: C('#2a5641'), leafEdge: C('#7a9a73'), leafVein: C('#b7bf90'),
  calyxBase: C('#163426'), calyxMid: C('#315c43'), calyxEdge: C('#688664'),
  roseStem: C('#284b33'), lilyStem: C('#617b5b'), poppyStem: C('#51634f'), grassStem: C('#c9b98e'),
  fernBase: C('#0e2c22'), fernMid: C('#2a5b46'), fernEdge: C('#6e9474'), fernVein: C('#a9ba8f'),
  wrapBase: C('#113329'), wrapMid: C('#256352'), wrapEdge: C('#6fae94'),
  ribbonDark: C('#3f0a1b'), ribbonMid: C('#7c1732'), ribbonEdge: C('#e0af58'),
};

/** Parametric surface: u runs 0→1 up the part, v runs -1→1 across it. */
export function gridGeo(nu, nv, fn, colorFn) {
  const cols = nv + 1, rows = nu + 1, count = rows * cols;
  const pos = new Float32Array(count * 3), uv = new Float32Array(count * 2), col = new Float32Array(count * 3), idx = [];
  const c = new THREE.Color();
  for (let i = 0; i <= nu; i++) {
    const u = i / nu;
    for (let j = 0; j <= nv; j++) {
      const v = -1 + (2 * j) / nv, k = i * cols + j, p = fn(u, v);
      pos[k * 3] = p[0]; pos[k * 3 + 1] = p[1]; pos[k * 3 + 2] = p[2];
      uv[k * 2] = (v + 1) / 2; uv[k * 2 + 1] = u;
      if (colorFn) colorFn(u, v, c, p); else c.setRGB(1, 1, 1);
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
  }
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = i * cols + j, b = (i + 1) * cols + j, cc = a + 1, d = b + 1;
      idx.push(a, d, b, a, cc, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Give any geometry a flat vertex colour so it can merge with painted parts. */
export function paint(geo, color, matrix) {
  const g = geo.clone();
  if (matrix) g.applyMatrix4(matrix);
  const n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = color.r; arr[i * 3 + 1] = color.g; arr[i * 3 + 2] = color.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

/** Merge pieces into one draw call. `color: false` drops vertex colours for plain materials. */
export function bake(list, { color = true } = {}) {
  const norm = list.filter(Boolean).map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.color) {
      const n = g.attributes.position.count, arr = new Float32Array(n * 3).fill(1);
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    if (!color) g.deleteAttribute('color');
    return g;
  });
  const merged = mergeGeometries(norm, false);
  norm.forEach((g) => g.dispose());
  if (!merged) throw new Error('flora: could not merge geometry');
  return merged;
}

export function meshOf(list, mat, { color = true } = {}) {
  return new THREE.Mesh(bake(list, { color }), mat);
}

/** YXZ pose matrix: yaw, then tilt toward +Z, then roll. */
export function pose(pos, rx = 0, ry = 0, rz = 0, s = 1) {
  const o = new THREE.Object3D();
  o.position.set(...pos);
  o.rotation.set(rx, ry, rz, 'YXZ');
  o.scale.setScalar(s);
  o.updateMatrix();
  return o.matrix.clone();
}

export function applyM(geo, matrix) {
  const g = geo.clone();
  g.applyMatrix4(matrix);
  return g;
}

/** Cylinder between two points in the same coordinate space. */
export function rod(a, b, r, radialSeg = 7, rEnd = r) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const dir = end.clone().sub(start), len = dir.length();
  const g = new THREE.CylinderGeometry(rEnd, r, len, radialSeg, 1, false);
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.normalize());
  const m = new THREE.Matrix4().compose(start.add(end).multiplyScalar(0.5), q, V3(1, 1, 1));
  g.applyMatrix4(m);
  return g;
}

/** Place a leaf-shaped geometry (+Y long axis, +Z face) at a point, aimed along dir. */
export function orientGeo(geo, pos, dir, face = V3(0, 0, 1), twist = 0, scale = 1) {
  const yA = dir.clone().normalize();
  let zA = face.clone().addScaledVector(yA, -face.dot(yA));
  if (zA.lengthSq() < 1e-5) zA = V3(1, 0, 0); else zA.normalize();
  if (twist) zA.applyAxisAngle(yA, twist);
  const xA = new THREE.Vector3().crossVectors(yA, zA).normalize();
  const m = new THREE.Matrix4().makeBasis(xA.multiplyScalar(scale), yA.multiplyScalar(scale), zA.multiplyScalar(scale)).setPosition(pos);
  return applyM(geo, m);
}

/** A pointed leaf or petal blade with a painted midrib. */
export function leafGeo({ length = 0.6, width = 0.2, curl = 0.18, cup = 0.06, wave = 0.02, nu = 8, nv = 4, shape = 0.72, seed = 0, cBase, cMid, cEdge, cVein }) {
  return gridGeo(nu, nv, (u, v) => {
    const w = width * Math.pow(Math.sin(Math.PI * Math.pow(u, shape)), 0.72);
    return [
      v * w + 0.015 * Math.sin(u * 5 + seed) * v,
      u * length,
      curl * length * u * u - cup * w * v * v + wave * Math.sin(v * 3 + u * 4 + seed) * u,
    ];
  }, (u, v, c) => {
    c.copy(cBase).lerp(cMid, smooth(0.05, 0.55, u)).lerp(cEdge, smooth(0.55, 1, u));
    const vein = (1 - Math.abs(v)) * smooth(0.08, 0.25, u) * (1 - smooth(0.75, 0.98, u));
    if (cVein) c.lerp(cVein, vein * 0.55);
  });
}

/** Extrude a 2D text/shape outline for a metal pin or seal. */
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
