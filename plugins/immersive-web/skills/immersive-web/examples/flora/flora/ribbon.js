import * as THREE from 'three';
import { roundedBox } from '../engine/geometry.js';
import { COL, V3, smooth, gridGeo, rod } from './helpers.js';

function ribbonColor(u, v, c) {
  const body = smooth(0.96, 0.42, Math.abs(v));
  c.copy(COL.ribbonDark).lerp(COL.ribbonMid, body);
  c.lerp(COL.ribbonEdge, smooth(0.78, 1, Math.abs(v)) * 0.95);
}

/** Ribbon strip along a 3D curve; the face lies against the XY plane. */
function strip(points, { closed = false, widthFn, n = 30, nv = 6, normal = V3(0, 0, 1), zCurl = 0.014 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, 'centripetal');
  return gridGeo(n, nv, (u, v) => {
    const P = curve.getPoint(u), T = curve.getTangent(u).normalize();
    const wdir = new THREE.Vector3().crossVectors(normal, T);
    if (wdir.lengthSq() < 1e-5) wdir.set(1, 0, 0); else wdir.normalize();
    const half = widthFn(u) * 0.5 * v;
    return [P.x + wdir.x * half, P.y + wdir.y * half, P.z + wdir.z * half + zCurl * (0.35 - v * v)];
  }, ribbonColor);
}

function bandGeo() {
  const rx = 0.4, rz = 0.35, yc = -1.32, half = 0.13;
  return gridGeo(28, 2, (u, v) => {
    const a = u * Math.PI * 2, rip = 1 + 0.035 * Math.sin(a * 3 + 0.4);
    return [Math.sin(a) * rx * rip, yc + v * half + 0.012 * Math.sin(a * 2), Math.cos(a) * rz * rip];
  }, ribbonColor);
}

export function buildRibbon() {
  const band = bandGeo();
  const leftLoop = strip([
    [-0.08, -1.27, 0.5], [-0.26, -1.08, 0.52], [-0.58, -1.02, 0.5],
    [-0.74, -1.22, 0.48], [-0.53, -1.41, 0.5], [-0.22, -1.34, 0.53],
  ], { closed: true, widthFn: (t) => 0.11 + 0.19 * Math.pow(Math.abs(Math.sin(Math.PI * t)), 0.7), n: 36 });
  const rightLoop = strip([
    [0.1, -1.27, 0.52], [0.29, -1.09, 0.55], [0.6, -1.02, 0.53],
    [0.76, -1.2, 0.5], [0.55, -1.41, 0.52], [0.23, -1.34, 0.55],
  ], { closed: true, widthFn: (t) => 0.11 + 0.19 * Math.pow(Math.abs(Math.sin(Math.PI * t)), 0.7), n: 36 });
  const tailLeft = strip([
    [0.0, -1.31, 0.51], [-0.12, -1.5, 0.57], [-0.3, -1.73, 0.62], [-0.22, -1.95, 0.64], [-0.43, -2.27, 0.66],
  ], { widthFn: (t) => 0.19 + 0.045 * Math.sin(Math.PI * t), n: 26 });
  const tailRight = strip([
    [0.07, -1.31, 0.52], [0.2, -1.52, 0.58], [0.36, -1.74, 0.62], [0.26, -1.96, 0.64], [0.46, -2.2, 0.66],
  ], { widthFn: (t) => 0.19 + 0.045 * Math.sin(Math.PI * t), n: 26 });
  const knot = roundedBox(0.29, 0.22, 0.2, 0.075);
  knot.translate(0.02, -1.27, 0.53);
  return { strips: [band, leftLoop, rightLoop, tailLeft, tailRight], knot };
}

export function buildPin() {
  const A = V3(-0.38, -1.66, 0.58), B = V3(0.5, -1.1, 0.6);
  const dir = B.clone().sub(A).normalize();
  const gold = [];
  gold.push(rod([A.x, A.y, A.z], [B.x, B.y, B.z], 0.02, 10, 0.026));
  const tip = new THREE.SphereGeometry(0.024, 8, 6); tip.translate(A.x, A.y, A.z); gold.push(tip);
  // fluted collar
  gold.push(rod([...B.clone().addScaledVector(dir, -0.1).toArray()], [...B.clone().addScaledVector(dir, 0.05).toArray()], 0.045, 12, 0.055));
  const t1 = new THREE.TorusGeometry(0.06, 0.016, 6, 18); t1.rotateX(Math.PI / 2); t1.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir)); t1.translate(...B.clone().addScaledVector(dir, -0.04).toArray()); gold.push(t1);
  const t2 = t1.clone(); t2.translate(...dir.clone().multiplyScalar(0.045).toArray()); gold.push(t2);

  // six-petal rosette facing the viewer
  const H = B.clone().addScaledVector(dir, 0.085);
  const zAxis = V3(0.16, 0.12, 1).normalize();
  const xAxis = V3(1, 0, 0).addScaledVector(zAxis, -zAxis.x).normalize();
  const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
  const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis).setPosition(H);
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2 + 0.25;
    const local = new THREE.Matrix4().makeRotationZ(a)
      .multiply(new THREE.Matrix4().makeTranslation(0.125, 0, 0.045))
      .multiply(new THREE.Matrix4().makeScale(0.095, 0.04, 0.026));
    const petal = new THREE.SphereGeometry(1, 10, 7);
    petal.applyMatrix4(basis.clone().multiply(local));
    gold.push(petal);
  }
  const bezel = new THREE.TorusGeometry(0.086, 0.025, 8, 28);
  bezel.applyMatrix4(basis.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.06)));
  gold.push(bezel);
  const gem = new THREE.SphereGeometry(0.075, 16, 12);
  gem.scale(1, 1, 0.7); gem.translate(0, 0, 0.07); gem.applyMatrix4(basis);
  return { gold, garnet: [gem] };
}
