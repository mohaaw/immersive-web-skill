import * as THREE from 'three';
import { lathe, ring, disc, lensElement, plate, radial, screw, tube, roundedBox } from './engine/geometry.js';
import { printTexture } from './engine/materials.js';

/**
 * EXAMPLE: a 50 mm camera lens. Replace this file with the real product.
 * Contract: return { group, parts, update, liftAxis }.
 *  - parts[].object sits at its ASSEMBLED position; parts[].away is where it goes when exploded.
 *  - Order parts from one end to the other: they leave in that order.
 */
export function createProduct(m) {
  const group = new THREE.Group();
  const axis = new THREE.Group();   // parts are turned around Y; lay the axis along X, front facing left
  axis.rotation.z = Math.PI / 2;
  group.add(axis);

  const parts = [];
  const part = (name, y, awayY, roll, ...meshes) => {
    const object = new THREE.Group();
    object.position.y = y;
    object.add(...meshes);
    axis.add(object);
    parts.push({ name, object, away: [0, awayY, 0], roll });
    return object;
  };
  const mesh = (g, mat, y = 0) => { const o = new THREE.Mesh(g, mat); o.position.y = y; return o; };

  const label = (draw, radius, height, size) => {
    const o = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, height, 128, 1, true),
      new THREE.MeshStandardMaterial({ map: printTexture(draw, size), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    return o;
  };
  const type = (g, size, weight = 600) => { g.font = `${weight} ${size}px "Instrument Sans Variable", sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'center'; };

  // 1. filter ring
  part('Filter ring', 1.25, 3.3, 0.8,
    mesh(ring(1.06, 0.93, 0.2, 0.03), m.anodised),
    radial(new THREE.BoxGeometry(0.02, 0.12, 0.03), m.steel, 96, 1.06),
    mesh(ring(0.95, 0.9, 0.05, 0.01), m.paint, 0.08));

  // 2. front element
  part('Front element', 1.02, 2.5, 0,
    mesh(lensElement(0.86, 0.12, 0.24, 0.05), m.glass),
    mesh(ring(0.92, 0.855, 0.16, 0.02), m.anodised));

  // 3. name ring
  part('Name ring', 0.82, 1.95, -0.5,
    mesh(ring(0.99, 0.82, 0.18, 0.03), m.steel),
    label((g, w, h) => { type(g, 130); g.fillStyle = '#1a1014'; for (let i = 0; i < 3; i++) g.fillText('CORVID  50 mm  f/1.2', w * (i + 0.5) / 3, h / 2); }, 0.993, 0.14, [4096, 200]));

  // 4. second element
  part('Second element', 0.62, 1.5, 0,
    mesh(lensElement(0.72, 0.1, 0.16, -0.05), m.glass),
    mesh(ring(0.8, 0.715, 0.14, 0.02), m.brass));

  // 5. iris: nine blades that really open and close
  const blades = new THREE.Group();
  const outline = [];
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * 2.4; outline.push([Math.cos(a) * 0.86, Math.sin(a) * 0.86]); }
  for (let i = 16; i >= 0; i--) { const a = (i / 16) * 2.4; const r = 0.62; outline.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const bladeGeo = plate(outline, 0.006, 0.002);
  const bladeMat = new THREE.MeshPhysicalMaterial({ color: '#4a4a52', metalness: 0.9, roughness: 0.38, side: THREE.DoubleSide });
  const pivots = [];
  for (let i = 0; i < 9; i++) {
    const seat = new THREE.Group(); seat.rotation.y = (i / 9) * Math.PI * 2;
    const pivot = new THREE.Group(); pivot.position.set(0.76, i * 0.004 - 0.016, 0);
    const b = new THREE.Mesh(bladeGeo, bladeMat); b.rotation.x = -Math.PI / 2 + 0.02; b.position.x = -0.76;
    pivot.add(b); seat.add(pivot); blades.add(seat); pivots.push(pivot);
  }
  part('Iris', 0.38, 0.95, 1.2,
    mesh(ring(0.9, 0.7, 0.1, 0.02), m.anodised, -0.07), blades,
    radial(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 16), m.brass, 9, 0.79, { y: 0.02 }));

  // 6. rear group
  part('Rear element', 0.12, 0.42, 0,
    mesh(lensElement(0.66, 0.12, -0.05, 0.16), m.glass),
    mesh(ring(0.76, 0.655, 0.18, 0.02), m.copper));

  // 7. helicoid: threaded brass
  const threads = [];
  for (let i = 0; i <= 28; i++) threads.push([i % 2 ? 0.93 : 0.885, -0.28 + (0.56 * i) / 28]);
  part('Helicoid', -0.18, -0.35, 1.6,
    mesh(lathe([[0.8, -0.3], [0.88, -0.3], ...threads, [0.88, 0.3], [0.8, 0.3], [0.8, -0.3]]), m.brass));

  // 8. focus ring
  part('Focus ring', 0.12, -1.75, 1,
    mesh(ring(1.08, 0.95, 1.2, 0.04), m.anodised),
    radial(roundedBox(0.07, 0.46, 0.05, 0.018), m.rubber, 72, 1.09, { y: 0.24 }),
    label((g, w, h) => {
      type(g, 118); g.fillStyle = '#f4efe9';
      ['0.45', '0.6', '0.8', '1', '1.5', '2', '3', '5', '∞'].forEach((t, i) => g.fillText(t, w * (0.06 + i * 0.105), h * 0.36));
      g.fillStyle = '#ff7a4d'; ['1.5', '2', '2.6', '3.3', '5', '6.6', '10', '16', 'ft'].forEach((t, i) => g.fillText(t, w * (0.06 + i * 0.105), h * 0.74));
    }, 1.083, 0.4, [4096, 340]).translateY(-0.24));

  // 9. barrel
  part('Barrel', -0.78, -2.35, -0.6,
    mesh(lathe([[0.84, -0.3], [0.95, -0.3], [0.98, -0.27], [0.98, -0.02], [1.05, 0.06], [1.05, 0.27], [1.02, 0.3], [0.84, 0.3], [0.84, -0.3]]), m.anodised),
    mesh(ring(1.055, 1.0, 0.05, 0.01), m.paint, 0.16),
    radial(new THREE.SphereGeometry(0.018, 12, 8), m.chrome, 60, 0.982, { y: -0.15 }));

  // 10. mount
  const contacts = radial(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 16), m.gold, 10, 0.7, { y: -0.1, arc: 1.5, start: 0.4 });
  part('Bayonet mount', -1.18, -2.95, 0.9,
    mesh(ring(0.96, 0.62, 0.1, 0.02), m.chrome),
    mesh(ring(0.78, 0.6, 0.14, 0.02), m.steel, -0.08),
    radial(roundedBox(0.1, 0.05, 0.5, 0.015), m.chrome, 3, 0.82, { y: -0.12 }), contacts);

  // 11. screws, still in formation
  part('Screws', -1.24, -3.75, 2.2, radial(screw(0.05, 0.22).rotateX(Math.PI), m.steel, 8, 0.87));

  // Light path, drawn through the exploded glass.
  const rayMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc48a').multiplyScalar(1.6) });
  const rays = [-0.72, -0.48, -0.24, 0.24, 0.48, 0.72].map((r) => {
    const p = [[8, r], [3.6, r], [2.1, r * 0.8], [1.3, r * 0.62], [0.5, r * 0.5], [-4.6, -r * 0.12]];
    const line = new THREE.CurvePath();
    for (let i = 1; i < p.length; i++) line.add(new THREE.LineCurve3(new THREE.Vector3(p[i - 1][1], p[i - 1][0], 0), new THREE.Vector3(p[i][1], p[i][0], 0)));
    const o = new THREE.Mesh(new THREE.TubeGeometry(line, 160, 0.009, 6), rayMat);
    axis.add(o);
    return o;
  });

  return {
    group, parts,
    liftAxis: new THREE.Vector3(1.7, 0, 0),
    update(s) {
      for (const p of pivots) p.rotation.y = (1 - s.aperture) * 0.78;
      for (const r of rays) { r.visible = s.rays > 0.01; r.geometry.setDrawRange(0, Math.floor(r.geometry.index.count * s.rays / 18) * 18); }
    },
  };
}
