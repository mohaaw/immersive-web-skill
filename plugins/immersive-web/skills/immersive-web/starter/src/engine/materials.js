import * as THREE from 'three';

function canvasTexture(size, paint, srgb = false) {
  const [w, h] = Array.isArray(size) ? size : [size, size];
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const grain = (contrast) => canvasTexture(256, (g, w, h) => {
  const d = g.createImageData(w, h);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * contrast;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
});

const pebble = () => canvasTexture(512, (g, w, h) => {
  g.fillStyle = '#555'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 5 + Math.random() * 9;
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, 'rgba(255,255,255,.5)'); s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
});

/** Physically based library. Every surface has roughness variation; plain colours look like plastic toys. */
export function createMaterials({ glassTint = '#ffffff', accent = '#ff5a36' } = {}) {
  const P = (o) => new THREE.MeshPhysicalMaterial(o);
  const fine = grain(70), coarse = grain(150), leatherMap = pebble();
  coarse.repeat.set(4, 4); fine.repeat.set(3, 3); leatherMap.repeat.set(3, 3);
  return {
    // metals
    anodised: P({ color: '#17171b', metalness: 0.85, roughness: 0.42, bumpMap: coarse, bumpScale: 0.25, clearcoat: 0.15, clearcoatRoughness: 0.5 }),
    steel: P({ color: '#c9ccd2', metalness: 1, roughness: 0.24, roughnessMap: fine }),
    chrome: P({ color: '#f2f4f7', metalness: 1, roughness: 0.07 }),
    brass: P({ color: '#d9a24a', metalness: 1, roughness: 0.27, roughnessMap: fine }),
    copper: P({ color: '#d9794c', metalness: 1, roughness: 0.25, roughnessMap: fine }),
    gold: P({ color: '#ffc861', metalness: 1, roughness: 0.16 }),
    // solids
    plastic: P({ color: '#1c1c20', roughness: 0.55, bumpMap: coarse, bumpScale: 0.2, clearcoat: 0.1 }),
    ceramic: P({ color: '#f3f0ea', roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.12 }),
    rubber: P({ color: '#101012', roughness: 0.85, bumpMap: coarse, bumpScale: 0.5, sheen: 0.4, sheenRoughness: 0.6 }),
    leather: P({ color: '#241a17', roughness: 0.55, bumpMap: leatherMap, bumpScale: 1.6, clearcoat: 0.12, clearcoatRoughness: 0.5 }),
    paint: P({ color: accent, roughness: 0.38, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 }),
    // transparent
    glass: P({ color: glassTint, roughness: 0, transmission: 1, thickness: 0.6, ior: 1.52, dispersion: 0.6, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessMinimum: 240, iridescenceThicknessMaximum: 240, envMapIntensity: 1.3 }),
    frosted: P({ color: glassTint, roughness: 0.38, transmission: 1, thickness: 0.8, ior: 1.45, envMapIntensity: 1.1 }),
    tinted: P({ color: '#ffffff', roughness: 0.04, transmission: 1, thickness: 1, ior: 1.5, attenuationColor: new THREE.Color(accent), attenuationDistance: 0.6 }),
    // light source: values above 1 trigger bloom
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(accent).multiplyScalar(5), toneMapped: true }),
  };
}

/** Engraved or printed text as a transparent texture. Great for scales, serials and labels. */
export function printTexture(draw, [w, h] = [2048, 256]) {
  return canvasTexture([w, h], (g) => { g.clearRect(0, 0, w, h); draw(g, w, h); }, true);
}
