import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { ring, disc, plate, radial, roundedBox, screw, tube } from './engine/geometry.js';
import { printTexture } from './engine/materials.js';

/** One key of a mechanical keyboard, cut out of the board. Stacked along Y, keycap on top. */
export function createProduct(m) {
  const group = new THREE.Group(), parts = [];
  const mesh = (g, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); return o; };
  const part = (name, y, away, roll, ...items) => {
    const object = new THREE.Group(); object.position.y = y; object.add(...items); group.add(object);
    parts.push({ name, object, away: [0, away, 0], roll }); return object;
  };
  const paint = (base, color) => { const c = base.clone(); c.color.set(color); return c; };
  // Large flat metal mirrors one dark patch of the studio; a satin finish picks up all the lights.
  const satin = (base) => { const c = base.clone(); c.roughness = 0.6; c.roughnessMap = null; c.envMapIntensity = 1.8; return c; };
  const flatBrass = satin(m.brass), flatCopper = satin(m.copper);
  const corners = (geo, mat, d, y) => radial(geo, mat, 4, d * Math.SQRT2, { y, start: Math.PI / 4 });

  // Keycap: a soft box that narrows toward the top, dished like a real one.
  const cap = roundedBox(1.9, 1, 1.9, 0.16), v = cap.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const t = v.getY(i) + 0.5, k = 1 - 0.3 * t, x = v.getX(i) * k, z = v.getZ(i) * k;
    v.setXYZ(i, x, v.getY(i) - (t > 0.9 ? 0.09 * Math.max(0, 1 - (x * x + z * z) / 0.5) : 0), z - 0.06 * t);
  }
  const legend = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshStandardMaterial({
    map: printTexture((g, w, h) => { g.fillStyle = '#143a34'; g.font = '700 330px "Bricolage Grotesque Variable"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('T', w / 2, h / 2); }, [512, 512]),
    transparent: true, roughness: 0.6,
  }));
  legend.rotation.x = -Math.PI / 2; legend.position.set(0, 0.512, -0.06);
  const keycap = part('Keycap', 1.62, 2.6, 0.5, mesh(toCreasedNormals(cap, 0.6), paint(m.ceramic, '#f7e3a1')), legend);

  // Stem: slider with the cross that holds the cap.
  const red = paint(m.paint, '#e8452c');
  const stem = part('Stem', 0.92, 1.95, 0, mesh(roundedBox(0.74, 0.34, 0.62, 0.05), red), mesh(roundedBox(0.42, 0.42, 0.12, 0.02), red, 0, 0.34), mesh(roundedBox(0.12, 0.42, 0.42, 0.02), red, 0, 0.34), mesh(roundedBox(0.16, 0.4, 0.8, 0.03), red, 0, -0.12));

  // Upper housing: clear, so the light gets through.
  const wall = (w, h, t, r = 0.04) => [mesh(roundedBox(w, h, t, r), m.frosted, 0, 0, w / 2 - t / 2), mesh(roundedBox(w, h, t, r), m.frosted, 0, 0, -w / 2 + t / 2)];
  part('Clear housing', 0.6, 1.35, 0, ...wall(1.4, 0.55, 0.2), mesh(roundedBox(0.2, 0.55, 1.05, 0.04), m.frosted, 0.6), mesh(roundedBox(0.2, 0.55, 1.05, 0.04), m.frosted, -0.6), corners(disc(0.05, 0.06, 0.01, 24), m.steel, 0.58, 0.29));

  // Spring
  const coil = []; for (let i = 0; i <= 150; i++) { const a = (i / 150) * Math.PI * 2 * 8; coil.push([Math.cos(a) * 0.22, -0.42 + (i / 150) * 0.84, Math.sin(a) * 0.22]); }
  const spring = part('Spring', 0.42, 0.72, 2, mesh(tube(coil, 0.026, 700), m.gold));

  // Contact leaves
  const leaf = plate([[-0.2, -0.3], [0.2, -0.3], [0.2, 0.05], [0.09, 0.05], [0.09, 0.34], [-0.09, 0.34], [-0.09, 0.05], [-0.2, 0.05]], 0.03, 0.006);
  part('Contacts', 0.2, 0.12, 0, mesh(leaf, flatCopper, 0, 0, 0.42), mesh(leaf, flatCopper, 0.05, 0.02, 0.32), mesh(new THREE.SphereGeometry(0.045, 24, 16), m.gold, 0, 0.24, 0.4), mesh(roundedBox(0.03, 0.5, 0.12, 0.01), m.copper, 0, -0.35, 0.44));

  // Lower housing
  const dark = paint(m.plastic, '#1d4a43');
  part('Lower housing', 0.05, -0.45, 0, mesh(roundedBox(1.38, 0.12, 1.38, 0.04), dark, 0, -0.24), mesh(roundedBox(1.38, 0.5, 0.12, 0.04), dark, 0, 0, 0.63), mesh(roundedBox(1.38, 0.5, 0.12, 0.04), dark, 0, 0, -0.63), mesh(roundedBox(0.12, 0.5, 1.38, 0.04), dark, 0.63), mesh(roundedBox(0.12, 0.5, 1.38, 0.04), dark, -0.63), mesh(ring(0.18, 0.1, 0.4, 0.02, 48), dark), mesh(disc(0.16, 0.3, 0.03, 48), dark, 0, -0.42), mesh(disc(0.035, 0.4, 0.01, 16), m.gold, 0.35, -0.42, 0.2), mesh(disc(0.035, 0.4, 0.01, 16), m.gold, -0.3, -0.42, 0.35));

  // Brass plate with the switch cut-out
  const sq = (s) => [[-s, -s], [s, -s], [s, s], [-s, s]];
  const shape = new THREE.Shape(sq(1.35).map(([x, y]) => new THREE.Vector2(x, y))); shape.holes.push(new THREE.Path(sq(0.7).map(([x, y]) => new THREE.Vector2(x, y))));
  const brass = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3 }); brass.rotateX(-Math.PI / 2);
  part('Brass plate', 0.12, -1.15, 0, mesh(brass, flatBrass), corners(screw(0.09, 0.3), m.steel, 1.15, 0.09));

  // Circuit board
  const board = part('Circuit board', -0.42, -1.5, 0, mesh(roundedBox(2.7, 0.08, 2.7, 0.03), paint(m.plastic, '#0f6a55')), mesh(roundedBox(0.5, 0.1, 0.5, 0.02), m.plastic, -0.85, 0.09, 0.75), corners(ring(0.13, 0.07, 0.1, 0.01, 32), m.gold, 1.15, 0));
  const pads = new THREE.InstancedMesh(roundedBox(0.09, 0.05, 0.05, 0.01), m.chrome, 44), o = new THREE.Object3D();
  for (let i = 0; i < 44; i++) { const chip = i < 20; o.position.set(chip ? -0.85 + (i % 2 ? 0.29 : -0.29) : 0.7 + (i % 4) * 0.15, 0.06, chip ? 0.57 + Math.floor(i / 2) * 0.04 : -0.95 + Math.floor((i - 20) / 4) * 0.3); o.updateMatrix(); pads.setMatrixAt(i, o.matrix); }
  const led = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  board.add(pads, mesh(roundedBox(0.26, 0.09, 0.2, 0.02), led, 0, 0.08, -0.42));

  // Damper and case
  part('Damper', -0.6, -1.95, 0, mesh(roundedBox(2.6, 0.16, 2.6, 0.06), paint(m.rubber, '#e8452c')));
  part('Case', -0.85, -2.45, 0, mesh(roundedBox(2.9, 0.3, 2.9, 0.12), paint(m.anodised, '#1d4a43')), corners(disc(0.16, 0.08, 0.02, 32), m.rubber, 1.1, -0.17), mesh(roundedBox(1.1, 0.06, 0.06, 0.02), m.brass, 0, 0, 1.45));

  return {
    group, parts, liftAxis: new THREE.Vector3(1.9, 0, 0.6),
    update(s) {
      keycap.position.y -= s.press * 0.3; stem.position.y -= s.press * 0.3;
      spring.scale.y = 1 - s.press * 0.4;
      led.color.set('#ffd28a').multiplyScalar(0.6 + s.led * 5);
    },
  };
}
