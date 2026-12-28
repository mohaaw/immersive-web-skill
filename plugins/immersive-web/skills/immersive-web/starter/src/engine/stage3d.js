import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createMaterials } from './materials.js';

// Runs after OutputPass, on display colours: edge softness, lens fringing, vignette, dithered grain.
const FinishShader = {
  uniforms: { tDiffuse: { value: null }, uFringe: { value: 0.0014 }, uSoft: { value: 0.6 }, uVignette: { value: 0.1 }, uGrain: { value: 0.02 }, uTime: { value: 0 }, uAspect: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uFringe, uSoft, uVignette, uGrain, uTime, uAspect; varying vec2 vUv;
    float rand(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
    void main(){
      vec2 d = vUv - 0.5; float r2 = dot(d, d);
      vec2 off = d * r2 * uFringe * 8.0;
      float edge = smoothstep(0.26, 0.52, abs(d.y)) * uSoft;
      vec3 c = vec3(0.0); float total = 0.0;
      for (int i = -3; i <= 3; i++) {
        float w = 1.0 - abs(float(i)) * 0.22;
        vec2 o = vec2(float(i) * 0.0012 / uAspect, float(i) * 0.0022) * edge;
        c += w * vec3(texture2D(tDiffuse, vUv + off + o).r, texture2D(tDiffuse, vUv + o).g, texture2D(tDiffuse, vUv - off + o).b);
        total += w;
      }
      c /= total;
      c *= 1.0 - uVignette * smoothstep(0.12, 0.55, r2);
      c += (rand(vUv) - 0.5) * uGrain;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

/** Photo-studio reflections: dark room, big softboxes. This is what makes metal and glass look expensive. */
function studioEnvironment(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#26262b');
  const box = new THREE.BoxGeometry();
  const panel = (power, pos, scale, tint = '#ffffff') => {
    const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power) }));
    m.position.set(...pos); m.scale.set(...scale); m.lookAt(0, 0, 0); room.add(m);
  };
  panel(6, [0, 9, 2], [10, 4, 0.1]);              // overhead key
  panel(4.5, [-9, 2, 4], [1.6, 9, 0.1], '#fff4e8'); // warm strip, left
  panel(5, [9, 1, 3], [1.2, 9, 0.1], '#e8f1ff');  // cool strip, right
  panel(2, [0, 1, 10], [6, 2, 0.1]);              // front fill
  panel(4, [4, 3, -9], [7, 1.2, 0.1]);            // rim
  panel(1.2, [0, -9, 0], [12, 12, 0.1]);          // floor bounce
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0.02);
  pmrem.dispose(); box.dispose();
  return target;
}

function wordmarkMesh() {
  const canvas = document.createElement('canvas');
  canvas.width = 4096; canvas.height = 1024;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), new THREE.ShaderMaterial({
    // Opaque on purpose: glass only refracts opaque objects. Empty areas repeat the background colour.
    depthWrite: false,
    uniforms: { map: { value: texture }, uBg: { value: new THREE.Color() }, uInk: { value: new THREE.Color() }, uOn: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 uBg, uInk; uniform float uOn; varying vec2 vUv; void main(){ gl_FragColor = vec4(mix(uBg, uInk, texture2D(map, vUv).a * uOn), 1.0); }',
  }));
  mesh.renderOrder = -1;
  return {
    mesh,
    draw({ text, font, color, stretch = 'normal' }) {
      const g = canvas.getContext('2d');
      g.clearRect(0, 0, 4096, 1024);
      g.fontStretch = stretch; g.direction = document.documentElement.dir || 'ltr';
      g.font = font.replace('SIZE', '600px');
      const m = g.measureText(text);
      const size = Math.min(600 * (4040 / m.width), 1250);
      g.font = font.replace('SIZE', `${size}px`);
      const b = g.measureText(text);
      mesh.material.uniforms.uInk.value.set(color);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillText(text, 2048, 512 + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2);
      texture.needsUpdate = true;
    },
  };
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Real-time stage. `createProduct(materials)` returns
 * { group, parts: [{ name, object, away: [x, y, z], roll? }], update?(state, time) }.
 * Parts are authored in their assembled position; `away` is the offset when exploded.
 */
export function createStage3D({ canvas, createProduct, theme, wordmark, reduced = false }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.info.autoReset = false;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#ffffff');
  const env = studioEnvironment(renderer);
  scene.environment = env.texture;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

  const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(-4, 7, 6);
  const rim = new THREE.DirectionalLight('#ffffff', 1.6); rim.position.set(5, 3, -6);
  const accent = new THREE.PointLight('#ffffff', 0, 14, 1.6);
  scene.add(key, rim, accent);

  const materials = createMaterials(theme);
  const product = createProduct(materials);
  const rig = new THREE.Group(); rig.add(product.group); scene.add(rig);
  const parts = product.parts.map((p) => ({ ...p, home: p.object.position.clone(), rest: p.object.rotation.clone(), away: new THREE.Vector3(...p.away), lift: 0 }));

  const word = wordmarkMesh();
  if (wordmark) { word.draw(wordmark); scene.add(word.mesh); }

  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.5, 2.2);
  const finish = new ShaderPass(FinishShader);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(finish);

  let state = null, width = 0, height = 0, lost = false, slow = 0, last = 0;
  let quality = Math.min(devicePixelRatio || 1, 1.75);
  let selected = null;
  const pointer = new THREE.Vector2(), drift = new THREE.Vector2();
  const look = new THREE.Vector3();

  const onPointer = (e) => { if (e.pointerType === 'mouse') pointer.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); };
  const onLost = (e) => { e.preventDefault(); lost = true; document.documentElement.classList.add('no-stage'); };
  if (!reduced) addEventListener('pointermove', onPointer, { passive: true });
  canvas.addEventListener('webglcontextlost', onLost);

  function resize() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    renderer.setPixelRatio(quality); renderer.setSize(width, height, false);
    composer.setPixelRatio(quality); composer.setSize(width, height);
    camera.aspect = width / height; camera.updateProjectionMatrix();
    finish.uniforms.uAspect.value = camera.aspect;
  }

  function render(time, animating) {
    if (!state || lost) return;
    const s = state;
    // Drop resolution, never the experience, when frames run long.
    if (animating && last) {
      const dt = time - last;
      slow = dt > 0.026 && dt < 0.2 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 24 && quality > 0.8) { quality = Math.max(0.8, quality * 0.8); slow = 0; resize(); }
    }
    last = animating ? time : 0;

    scene.background.set(s.bg);
    scene.environmentIntensity = s.env;
    key.intensity = 2.2 * s.env; rim.intensity = 1.6 * s.env + s.glow * 1.5;
    accent.color.set(s.lightColor); accent.intensity = s.glow * 14;
    accent.position.set(...s.lightPos);

    const n = parts.length;
    parts.forEach((p, i) => {
      // Staggered, so parts leave one after another instead of all at once.
      const from = (i / n) * 0.35;
      const e = smooth(from, from + 0.65, s.explode);
      p.lift += ((selected === p.name ? 1 : 0) - p.lift) * (reduced ? 1 : 0.12);
      p.object.position.copy(p.home).addScaledVector(p.away, e);
      p.object.rotation.y = p.rest.y + (p.roll || 0) * e + p.lift * 0.6;
      if (p.lift > 0.001) p.object.position.addScaledVector(product.liftAxis || new THREE.Vector3(0, 1, 0), p.lift);
    });

    drift.lerp(pointer, 0.06);
    const float = reduced ? 0 : Math.sin(time * 0.8) * 0.025;
    rig.rotation.set(s.tilt + drift.y * 0.12, s.turn + drift.x * 0.22, s.roll);
    rig.position.set(s.shift[0], s.shift[1] + float, s.shift[2]);
    product.update?.(s, reduced ? 0 : time);

    // Portrait screens: pull back so the authored width still fits.
    const back = camera.aspect < s.fit ? s.fit / camera.aspect : 1;
    look.set(...s.look);
    camera.fov = s.fov; camera.updateProjectionMatrix();
    camera.position.set(...s.cam).sub(look).multiplyScalar(back).add(look);
    camera.lookAt(look);

    if (wordmark) {
      const m = word.mesh;
      m.visible = s.word > 0.003;
      if (m.visible) {
        // Sits behind the product and always fills the same share of the screen width.
        const dir = camera.getWorldDirection(new THREE.Vector3());
        const dist = camera.position.distanceTo(look) + s.wordDepth;
        const w = 2 * Math.tan(THREE.MathUtils.degToRad(s.fov / 2)) * dist * camera.aspect * 0.94;
        m.position.copy(camera.position).addScaledVector(dir, dist);
        m.quaternion.copy(camera.quaternion);
        m.scale.setScalar(w);
        m.translateY(s.wordY * w);
        m.material.uniforms.uOn.value = s.word;
        m.material.uniforms.uInk.value.set(s.wordInk || wordmark.color);
        m.material.uniforms.uBg.value.copy(scene.background);
      }
    }
    bloom.strength = 0.06 + s.glow * 0.16;
    finish.uniforms.uSoft.value = s.soft;
    finish.uniforms.uTime.value = reduced ? 0 : time % 10;
    renderer.info.reset();
    composer.render();
  }

  resize();
  return {
    apply(next) { state = next; },
    render, resize,
    select(name) { selected = name; },
    get info() { return { ...renderer.info.render, quality, parts: parts.length }; },
    dispose() {
      removeEventListener('pointermove', onPointer);
      canvas.removeEventListener('webglcontextlost', onLost);
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => m.dispose()); });
      env.dispose(); composer.dispose(); renderer.dispose();
    },
  };
}
