import * as THREE from 'three';
import { C, meshOf } from './flora/helpers.js';
import { addNightrose, addLily, addPoppy } from './flora/flowers.js';
import { addFern, addMoonGrass, addGoldPearls, FERN_FRONDS } from './flora/foliage.js';
import { buildWrap, buildLining, makeLiningTexture } from './flora/wrap.js';
import { buildRibbon, buildPin } from './flora/ribbon.js';
import { buildTag } from './flora/tag.js';
import { buildGuest } from './flora/guest.js';

const NIGHTROSES = [
  { pos: [-0.02, 1.3, 0.42], rx: 1.28, ry: 0.02, rz: 0.15, scale: 1, seed: 1.3, tie: [-0.08, -1.28, 0.04] },
  { pos: [-0.8, 1.84, -0.03], rx: 1, ry: -0.26, rz: -0.22, scale: 0.83, seed: 2.1, tie: [-0.14, -1.28, 0.02] },
  { pos: [1.3, 1.24, 0.04], rx: 1.08, ry: 0.44, rz: 0.32, scale: 0.86, seed: 3.4, tie: [0.08, -1.27, 0.02] },
];
const LILIES = [
  { pos: [-1.58, 0.56, 0.22], rx: 1.2, ry: -0.58, rz: 0.14, scale: 0.98, seed: 4.2, tie: [0, -1.3, 0.03] },
  { pos: [-0.52, 0.34, 0.62], rx: 1.36, ry: -0.18, rz: -0.1, scale: 0.88, seed: 5.7, tie: [0.02, -1.3, 0.04] },
  { pos: [-1.5, 1.44, 0.08], rx: 1, ry: -0.56, rz: -0.16, scale: 0.8, seed: 6.5, tie: [-0.04, -1.29, 0] },
];
const POPPIES = [
  { pos: [0.5, 0.34, 0.6], rx: 1.3, ry: 0.2, rz: 0.12, scale: 0.92, seed: 7.2, tie: [0.1, -1.27, 0.02] },
  { pos: [1.56, 0.64, 0.2], rx: 1.12, ry: 0.55, rz: -0.16, scale: 0.86, seed: 8.4, tie: [0.12, -1.28, 0.03] },
  { pos: [0.58, 2, -0.08], rx: 0.94, ry: 0.22, rz: 0.1, scale: 0.82, seed: 9.1, tie: [0.04, -1.27, 0] },
];

export function createProduct() {
  const group = new THREE.Group();
  const parts = [];
  const addPart = (name, away, roll, ...meshes) => {
    const object = new THREE.Group();
    meshes.forEach((m) => object.add(m));
    group.add(object);
    parts.push({ name, object, away, roll });
  };

  // Materials, all built from the shop's palette.
  const rosePetalMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.48, clearcoat: 0.22, clearcoatRoughness: 0.4, sheen: 1, sheenColor: C('#ff7d9a'), sheenRoughness: 0.35, side: THREE.DoubleSide });
  const lilyPetalMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.3, sheen: 0.8, sheenColor: C('#ffe3a6'), sheenRoughness: 0.3, side: THREE.DoubleSide, emissive: C('#ffb257'), emissiveIntensity: 0.06 });
  const poppyPetalMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, clearcoat: 0.06, sheen: 0.6, sheenColor: C('#fff5e0'), sheenRoughness: 0.5, side: THREE.DoubleSide });
  const leafMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.32, clearcoatRoughness: 0.35, sheen: 0.45, sheenColor: C('#c5d9ad'), side: THREE.DoubleSide });
  const wrapMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.12, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.5, sheenColor: C('#4e8d79'), side: THREE.DoubleSide });
  const liningMat = new THREE.MeshPhysicalMaterial({ map: makeLiningTexture(), roughness: 0.4, metalness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.3, envMapIntensity: 1.25, side: THREE.DoubleSide });
  const ribbonMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.26, clearcoat: 0.55, clearcoatRoughness: 0.16, sheen: 1, sheenColor: C('#ff8aa1'), sheenRoughness: 0.22, side: THREE.DoubleSide });
  const ribbonKnotMat = new THREE.MeshPhysicalMaterial({ color: '#6b132c', roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2, sheen: 0.9, sheenColor: C('#ff8aa1'), sheenRoughness: 0.25 });
  const goldMat = new THREE.MeshPhysicalMaterial({ color: '#d9a441', metalness: 1, roughness: 0.24, clearcoat: 0.18, envMapIntensity: 1.3 });
  const seedMat = new THREE.MeshPhysicalMaterial({ color: '#dcc185', metalness: 0.55, roughness: 0.3, clearcoat: 0.35, envMapIntensity: 1.25 });
  const waxMat = new THREE.MeshPhysicalMaterial({ color: '#6b1228', roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.22 });
  const tagPaperMat = new THREE.MeshPhysicalMaterial({ color: '#e3d5b4', roughness: 0.72, sheen: 0.25, sheenColor: C('#fff3d2'), sheenRoughness: 0.6 });
  const poppyCoreMat = new THREE.MeshPhysicalMaterial({ color: '#1b1110', roughness: 0.72, clearcoat: 0.05 });
  const emberMat = new THREE.MeshStandardMaterial({ color: '#e9a168', emissive: C('#ff6a24'), emissiveIntensity: 1, roughness: 0.45, metalness: 0.15 });
  const spadixMat = new THREE.MeshBasicMaterial({ color: C('#ffbf55'), toneMapped: true });
  const garnetMat = new THREE.MeshPhysicalMaterial({ color: '#7d1029', roughness: 0.12, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.4 });

  // 1. Nightrose
  const rosePetals = [], roseFoliage = [];
  NIGHTROSES.forEach((cfg) => addNightrose(rosePetals, roseFoliage, roseFoliage, cfg));
  addPart('Nightrose', [0, 1.5, 0.35], 0.12, meshOf(rosePetals, rosePetalMat), meshOf(roseFoliage, leafMat));

  // 2. Lantern Lily
  const lilyBracts = [], lilySpadices = [], lilyFoliage = [];
  LILIES.forEach((cfg) => addLily(lilyBracts, lilySpadices, lilyFoliage, lilyFoliage, cfg));
  addPart('Lantern Lily', [-1.35, 1.05, 0.45], -0.12, meshOf(lilyBracts, lilyPetalMat), meshOf([...lilySpadices], spadixMat, { color: false }), meshOf(lilyFoliage, leafMat));

  // 3. Ash Poppy
  const poppyPetals = [], poppyEmbers = [], poppyCores = [], poppyFoliage = [];
  POPPIES.forEach((cfg) => addPoppy(poppyPetals, poppyEmbers, poppyCores, poppyFoliage, poppyFoliage, cfg));
  addPart('Ash Poppy', [1.35, 1, 0.35], 0.14, meshOf(poppyPetals, poppyPetalMat), meshOf(poppyEmbers, emberMat, { color: false }), meshOf(poppyCores, poppyCoreMat, { color: false }), meshOf(poppyFoliage, leafMat));

  // 4. Night Fern
  const fern = [], fernFoliage = [];
  FERN_FRONDS.forEach((f, i) => addFern(fern, fernFoliage, { ...f, seed: 11 + i * 2.3 }));
  addPart('Night Fern', [0.1, 1.35, -1.9], 0.1, meshOf([...fern, ...fernFoliage], leafMat));

  // 5. Moon Grass
  const grassStems = [], grassSeeds = [];
  addMoonGrass(grassStems, grassSeeds);
  addPart('Moon Grass', [0.45, 1.55, -1.5], -0.12, meshOf(grassStems, leafMat), meshOf(grassSeeds, seedMat, { color: false }));

  // 6. Gold Pearls
  const pearls = [];
  addGoldPearls(pearls);
  addPart('Gold Pearls', [-2.88, -3.1, 1.7], 0.2, meshOf(pearls, goldMat, { color: false }));

  // 7. Vellum Wrap
  const wrap = buildWrap();
  addPart('Vellum Wrap', [1.55, -0.95, -1.55], 0.12, meshOf([wrap.sheet], wrapMat), meshOf(wrap.trim, goldMat, { color: false }));

  // 8. Gilt Lining
  const lining = buildLining();
  addPart('Gilt Lining', [-1.55, -0.85, -1.25], -0.12, meshOf([lining.sheet], liningMat, { color: false }), meshOf(lining.trim, goldMat, { color: false }));

  // 9. Silk Ribbon
  const ribbon = buildRibbon();
  addPart('Silk Ribbon', [-1.3, -1.45, 1.15], 0.18, meshOf(ribbon.strips, ribbonMat), new THREE.Mesh(ribbon.knot, ribbonKnotMat));

  // 10. Brass Pin
  const pin = buildPin();
  addPart('Brass Pin', [1.65, -1.5, 1.2], 0.28, meshOf(pin.gold, goldMat, { color: false }), meshOf(pin.garnet, garnetMat, { color: false }));

  // 11. Wax Seal Tag
  const tag = buildTag();
  addPart('Wax Seal Tag', [0.25, -1.8, 1.3], -0.22,
    meshOf(tag.paper, tagPaperMat, { color: false }),
    new THREE.Mesh(tag.front, tag.printMat),
    meshOf(tag.wax, waxMat, { color: false }),
    meshOf(tag.gold, goldMat, { color: false }));

  const guest = buildGuest();
  group.add(guest.figure, guest.moon);
  const ALONE = { Nightrose: 'rose', 'Lantern Lily': 'lily', 'Ash Poppy': 'poppy', 'Silk Ribbon': 'knot', 'Brass Pin': 'knot' };
  const TIE = new THREE.Vector3(0, -1.28, 0);

  const SPADIX = C('#ffbf55');
  return {
    group, parts,
    liftAxis: new THREE.Vector3(0, 1, 0),
    update(s, time) {
      // Flowers that are not in the scene fold back into the knot.
      parts.forEach((p) => {
        const v = Math.min(1, (p.name in ALONE && ALONE[p.name] === 'knot' ? 0 : s.all) + (s[ALONE[p.name]] || 0));
        p.object.visible = v > 0.01;
        p.object.scale.setScalar(Math.max(v, 0.01));
        p.object.position.addScaledVector(TIE, 1 - v);
      });
      guest.update(s, time);
      const pulse = 0.5 + 0.5 * Math.sin(time * 1.8);
      spadixMat.color.copy(SPADIX).multiplyScalar(0.95 + s.glow * (1.85 + 0.35 * pulse));
      lilyPetalMat.emissiveIntensity = 0.05 + s.glow * (0.3 + 0.08 * pulse);
      emberMat.emissiveIntensity = 0.85 + s.glow * 2.4 + 0.12 * Math.sin(time * 2.2 + 1);
    },
  };
}
