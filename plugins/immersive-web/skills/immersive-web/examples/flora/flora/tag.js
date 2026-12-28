import * as THREE from 'three';
import { lathe, roundedBox } from '../engine/geometry.js';
import { V3, canvasTex } from './helpers.js';

function spaced(g, text, cx, y, gap) {
  let total = -gap;
  for (const ch of text) total += g.measureText(ch).width + gap;
  let x = cx - total / 2;
  g.textAlign = 'left';
  for (const ch of text) { g.fillText(ch, x, y); x += g.measureText(ch).width + gap; }
}

/** Printed parchment tag with the shop name, edition mark and strand count. */
export function makeTagTexture() {
  return canvasTex(512, 768, (g, w, h) => {
    const paper = g.createLinearGradient(0, 0, w, h);
    paper.addColorStop(0, '#f0e4ca'); paper.addColorStop(0.55, '#e8dabd'); paper.addColorStop(1, '#d9c8a6');
    g.fillStyle = paper; g.fillRect(0, 0, w, h);
    // parchment mottling
    for (let i = 0; i < 380; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 2 + Math.random() * 12;
      g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,246,224' : '112,82,42'},${0.02 + Math.random() * 0.04})`;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    const edge = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.78);
    edge.addColorStop(0, 'rgba(80,48,18,0)'); edge.addColorStop(1, 'rgba(80,48,18,.2)');
    g.fillStyle = edge; g.fillRect(0, 0, w, h);

    const ink = '#173b31';
    g.strokeStyle = ink; g.fillStyle = ink;
    g.globalAlpha = 0.9; g.lineWidth = 5; g.strokeRect(24, 24, w - 48, h - 48);
    g.globalAlpha = 0.65; g.lineWidth = 2; g.strokeRect(37, 37, w - 74, h - 74);

    g.textBaseline = 'alphabetic';
    g.font = '900 92px "Fraunces Variable", Georgia, serif';
    spaced(g, 'FLORA', w / 2, 132, 7);
    g.font = '600 20px "Schibsted Grotesk Variable", sans-serif';
    g.globalAlpha = 0.86; spaced(g, 'LARKSPUR LANE', w / 2, 172, 4.4);
    g.globalAlpha = 0.6; g.lineWidth = 2; g.beginPath(); g.moveTo(108, 198); g.lineTo(w - 108, 198); g.stroke();

    g.globalAlpha = 0.95; g.font = '600 64px "Fraunces Variable", Georgia, serif';
    spaced(g, 'No. 03', w / 2, 282, 2);
    g.font = '700 23px "Schibsted Grotesk Variable", sans-serif';
    spaced(g, 'THE THREE GIFTS', w / 2, 328, 4);
    g.globalAlpha = 0.6; g.beginPath(); g.moveTo(150, 356); g.lineTo(w - 150, 356); g.stroke();

    g.globalAlpha = 0.9; g.font = '600 18px "Schibsted Grotesk Variable", sans-serif';
    spaced(g, 'HAND-TIED', w / 2, 424, 4);
    g.globalAlpha = 0.7; spaced(g, '21 STEMS', w / 2, 454, 4);
  });
}

export function buildTag(knot = [0.04, -1.31, 0.5]) {
  const printMat = new THREE.MeshPhysicalMaterial({ map: makeTagTexture(), roughness: 0.64, clearcoat: 0.06, metalness: 0 });
  const holder = new THREE.Object3D();
  holder.position.set(0.43, -2.06, 0.73);
  holder.rotation.set(-0.035, 0.16, -0.22, 'YXZ');
  holder.updateMatrix();
  const tagM = holder.matrix.clone();

  const paper = [roundedBox(0.54, 0.82, 0.035, 0.06).applyMatrix4(tagM)];
  let front = new THREE.PlaneGeometry(0.5, 0.78);
  front.translate(0, 0, 0.019); front.applyMatrix4(tagM);

  // Oxblood wax seal, front face along +Z.
  const waxLocal = [];
  let wax = lathe([[0, -0.02], [0.1, -0.02], [0.112, -0.008], [0.108, 0.012], [0.085, 0.024], [0, 0.027]], 36);
  wax.rotateX(Math.PI / 2); wax.translate(0, -0.245, 0.034); waxLocal.push(wax.applyMatrix4(tagM));
  let rim = new THREE.TorusGeometry(0.099, 0.019, 8, 36);
  rim.scale(1, 1, 0.72); rim.translate(0, -0.245, 0.05); waxLocal.push(rim.applyMatrix4(tagM));

  // Gilded monogram F and hanging eyelet.
  const goldLocal = [];
  const zF = 0.074;
  goldLocal.push(roundedBox(0.026, 0.108, 0.018, 0.006).translate(-0.03, -0.245, zF).applyMatrix4(tagM));
  goldLocal.push(roundedBox(0.075, 0.026, 0.018, 0.006).translate(0.008, -0.204, zF).applyMatrix4(tagM));
  goldLocal.push(roundedBox(0.052, 0.024, 0.018, 0.006).translate(-0.004, -0.245, zF).applyMatrix4(tagM));
  let eyelet = new THREE.TorusGeometry(0.042, 0.014, 8, 24);
  eyelet.translate(0, 0.33, 0); goldLocal.push(eyelet.applyMatrix4(tagM));

  // Gold cord from the bow to the eyelet.
  const hole = V3(0, 0.33, 0).applyMatrix4(tagM);
  const k = V3(...knot);
  const mid = hole.clone().lerp(k, 0.5); mid.z += 0.07; mid.y -= 0.02;
  const cord = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([generic(hole), mid, k], false, 'centripetal'), 14, 0.014, 6, false);
  goldLocal.push(cord);

  return { paper, front, printMat, wax: waxLocal, gold: goldLocal };
}

function generic(v) { return new THREE.Vector3(v.x, v.y, v.z); }
