import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// All turned parts are built around the Y axis.

/** Turned solid from [radius, y] points. Edges sharper than ~30 degrees stay crisp. */
export function lathe(points, segments = 128) {
  const pts = points.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y));
  return toCreasedNormals(new THREE.LatheGeometry(pts, segments), 0.5);
}

/** Hollow tube with chamfered edges. The chamfer catches light; never set it to 0. */
export function ring(outer, inner, height, chamfer = 0.02, segments = 128) {
  const h = height / 2, c = Math.min(chamfer, h * 0.9, (outer - inner) * 0.45);
  return lathe([
    [inner, -h + c], [inner + c, -h], [outer - c, -h], [outer, -h + c],
    [outer, h - c], [outer - c, h], [inner + c, h], [inner, h - c], [inner, -h + c],
  ], segments);
}

/** Solid disc with chamfered edges. */
export function disc(radius, height, chamfer = 0.02, segments = 128) {
  const h = height / 2;
  return lathe([[0, -h], [radius - chamfer, -h], [radius, -h + chamfer], [radius, h - chamfer], [radius - chamfer, h], [0, h]], segments);
}

/** Glass element. Positive bulge = convex face, negative = concave. */
export function lensElement(radius, edge, topBulge, bottomBulge, segments = 96) {
  const pts = [], n = 24;
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([radius * t, -edge / 2 - bottomBulge * (1 - t * t)]); }
  for (let i = n; i >= 0; i--) { const t = i / n; pts.push([radius * t, edge / 2 + topBulge * (1 - t * t)]); }
  return lathe(pts, segments);
}

/** Box with soft edges. */
export const roundedBox = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 4, r);

/** Extruded 2D outline ([x, y] points) with a bevel. */
export function plate(outline, depth, bevel = 0.01) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
}

/** Tube through 3D points: cables, pipes, handles. */
export function tube(points, radius = 0.03, segments = 96) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), segments, radius, 12);
}

/** Repeats a geometry around the Y axis as one draw call: knurling, teeth, screws, vents. */
export function radial(geometry, material, count, radius, { y = 0, arc = Math.PI * 2, start = 0 } = {}) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const o = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const a = start + (arc * i) / count;
    o.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
    o.rotation.set(0, -a, 0);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  return mesh;
}

/** Machine screw, head up along Y. */
export function screw(radius = 0.05, length = 0.2) {
  const head = lathe([[0, 0.02], [radius * 0.45, 0.02], [radius * 0.45, 0.05], [radius * 0.85, 0.05], [radius, 0.03], [radius, 0], [0, 0]], 24);
  const thread = [];
  const turns = 9;
  for (let i = 0; i <= turns * 2; i++) thread.push([radius * (i % 2 ? 0.55 : 0.42), -(length * i) / (turns * 2)]);
  thread.push([0, -length]);
  return mergeGeometries([head, lathe(thread, 16)]);
}
