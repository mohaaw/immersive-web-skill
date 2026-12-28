import * as THREE from 'three';
import { ring, disc, radial, roundedBox } from '../engine/geometry.js';

/** The Quiet Guest: a cloak, a dark hood and a lantern. No face, no hands. Feet at y = 0, about 5 units tall. */
export function buildGuest() {
  const cloth = new THREE.MeshPhysicalMaterial({ color: '#18211f', roughness: 0.86, sheen: 1, sheenColor: new THREE.Color('#6f8f88'), sheenRoughness: 0.45, side: THREE.DoubleSide });
  const brass = new THREE.MeshPhysicalMaterial({ color: '#c99a45', metalness: 1, roughness: 0.3, envMapIntensity: 1.5 });
  const mix = THREE.MathUtils.lerp;

  // Cloth falls in folds that deepen toward a ragged hem.
  const drape = (profile, folds, depth, ragged, seed) => {
    const U = 220, V = 60, pos = [], index = [];
    const curve = new THREE.CatmullRomCurve3(profile.map(([r, y]) => new THREE.Vector3(r, y, 0)));
    for (let j = 0; j <= V; j++) {
      const t = j / V, p = curve.getPoint(t);
      for (let i = 0; i <= U; i++) {
        const a = (i / U) * Math.PI * 2;
        const fold = Math.sin(a * folds + seed + Math.sin(a * 3 + seed) * 1.1) * 0.65 + Math.sin(a * (folds * 2 + 1) + t * 2) * 0.35;
        const r = p.x * (1 + fold * depth * t ** 1.3);
        const y = p.y + (Math.sin(a * 17 + seed) * 0.5 + Math.sin(a * 31) * 0.5) * ragged * t ** 10;
        pos.push(Math.cos(a) * r * 1.08, y, Math.sin(a) * r * 0.86);
      }
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + U + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
    return new THREE.Mesh(g, cloth);
  };
  const robe = drape([[0.3, 4.05], [0.78, 3.6], [0.98, 2.4], [1.25, 1.1], [1.72, 0.05]], 11, 0.13, 0.16, 0.4);
  const cape = drape([[0.34, 4.2], [0.74, 3.95], [1.08, 3.4], [1.28, 2.55]], 9, 0.1, 0.12, 2.1);

  // Hood: a drawn-back point with an opening where a face should be.
  const hoodGeo = new THREE.SphereGeometry(0.72, 96, 64, Math.PI / 2 + 0.7, Math.PI * 2 - 1.4), v = hoodGeo.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i), y = v.getY(i) / 0.72, z = v.getZ(i), up = Math.max(0, y);
    v.setXYZ(i, x * (1 - 0.28 * up * up), y * 0.86 + up ** 3 * 0.2, z * 1.05 - up ** 3 * 0.42 + (z > 0.3 ? 0.16 * (1 - Math.abs(y)) : 0));
  }
  hoodGeo.computeVertexNormals();
  const hood = new THREE.Mesh(hoodGeo, cloth); hood.position.y = 4.5;
  const dark = new THREE.Mesh(new THREE.SphereGeometry(0.6, 48, 32), new THREE.MeshBasicMaterial({ color: '#010303' })); dark.position.set(0, 4.44, -0.04); dark.scale.set(0.95, 1.12, 0.9);

  // One sleeve reaches out with the lantern.
  const arm = drape([[0.2, 0], [0.26, -0.5], [0.36, -1.1], [0.5, -1.6]], 6, 0.1, 0.08, 1); arm.position.set(0.8, 3.45, 0.25); arm.rotation.set(-0.75, 0, 0.72);
  const flame = new THREE.MeshBasicMaterial({ color: '#ffb347' });
  const lantern = new THREE.Group();
  const at = (o, y) => { o.position.y = y; return o; };
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 12, 48), brass);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.6, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: '#ffe9c4', transparent: true, opacity: 0.16, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  const fire = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 24), flame); fire.scale.y = 1.8;
  lantern.add(at(handle, -0.18), at(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.26, 48), brass), -0.45), at(new THREE.Mesh(ring(0.33, 0.24, 0.06, 0.02), brass), -0.6), at(glass, -0.9), radial(roundedBox(0.03, 0.62, 0.03, 0.01), brass, 6, 0.28, { y: -0.9 }), at(new THREE.Mesh(disc(0.35, 0.1, 0.03), brass), -1.24), at(fire, -0.94));
  lantern.position.set(1.85, 2.5, 1.42);
  const light = new THREE.PointLight('#ffb347', 0, 9, 1.5); light.position.y = -0.9; lantern.add(light);

  const figure = new THREE.Group(); figure.add(robe, cape, hood, dark, arm, lantern);

  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const s = g.createRadialGradient(256, 256, 0, 256, 256, 256); s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(0.62, 'rgba(255,255,255,1)'); s.addColorStop(0.64, 'rgba(255,255,255,.3)'); s.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = s; g.fillRect(0, 0, 512, 512);
  g.globalCompositeOperation = 'source-atop';
  for (const [x, y, r] of [[190, 190, 46], [300, 160, 26], [320, 290, 60], [210, 320, 34], [260, 235, 18], [370, 220, 22]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(120,135,130,.32)'); q.addColorStop(1, 'rgba(120,135,130,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map, color: '#dfe3d2', transparent: true, depthWrite: false }));

  return {
    figure, moon,
    update(st, time) {
      figure.visible = st.guest > 0.01;
      // He rises like fog and leaves the same way.
      figure.position.set(st.guestAt[0], st.guestAt[1] - (1 - st.guest) * 9 + Math.sin(time * 0.6) * 0.04, st.guestAt[2]);
      figure.scale.setScalar(st.guestSize); figure.rotation.y = st.guestTurn + Math.sin(time * 0.35) * 0.03;
      lantern.rotation.z = Math.sin(time * 1.3) * 0.07;
      const flick = 0.92 + 0.08 * Math.sin(time * 11) * Math.sin(time * 7.3);
      flame.color.set('#ffb347').multiplyScalar(0.04 + st.lamp * 3.2 * flick); light.intensity = st.lamp * 26 * flick;
      moon.visible = st.moon > 0.01; moon.material.opacity = st.moon;
      moon.position.set(...st.moonAt);
    },
  };
}
