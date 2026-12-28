import * as THREE from 'three';
import { COL, TAU, smooth, rng, gridGeo, canvasTex } from './helpers.js';

/** Fan sheet: narrow at the tie, wide at the rim, curved forward at the edges. */
function makeFan(o) {
  const folds = o.folds || 9;
  const point = (u, v) => {
    const topY = o.top + o.edgeLift * v * v - o.centerDip * Math.exp(-v * v * 9);
    const y = o.bottom + u * (topY - o.bottom);
    const halfW = 0.15 + (o.width - 0.15) * Math.pow(u, 1.05);
    const pleat = (o.pleat || 0) * Math.sin(v * Math.PI * folds + (o.seed || 0)) * Math.pow(u, 0.75);
    return [
      v * halfW + 0.035 * Math.sin(u * 5 + v * 2 + (o.seed || 0)) * u * v,
      y,
      o.z + o.bow * v * v * Math.pow(u, 0.85) + o.wave * Math.sin(v * Math.PI * 3 + u * 2.2 + (o.seed || 0)) * u - 0.14 * Math.sin(u * Math.PI) * (1 - v * v) + pleat,
    ];
  };
  const geo = gridGeo(o.nu || 22, o.nv || 30, point, (u, v, c) => {
    c.copy(COL.wrapBase).lerp(COL.wrapMid, smooth(0.15, 0.9, v * v) * 0.55 + smooth(0.35, 1, u) * 0.3);
    c.lerp(COL.wrapEdge, smooth(0.78, 1, Math.abs(v)) * 0.5 + smooth(0.9, 1, u) * 0.35);
    if (o.pleat) c.multiplyScalar(0.84 + 0.24 * (0.5 + 0.5 * Math.cos(v * Math.PI * folds + (o.seed || 0))));
  });
  return { geo, point };
}

function curveTube(points, radius, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
  return new THREE.TubeGeometry(curve, Math.max(18, points.length * 2), radius, 6, closed);
}

export function buildWrap() {
  const outer = makeFan({
    width: 2.55, top: 1.32, edgeLift: 0.5, centerDip: 0.18, bottom: -1.42,
    z: -0.9, bow: 0.56, wave: 0.03, nu: 24, nv: 48, seed: 0.4, pleat: 0.022, folds: 9,
  });
  const trim = [];
  // gilded top rim
  const rim = [];
  for (let i = 0; i <= 72; i++) rim.push(new THREE.Vector3(...outer.point(1, -1 + (2 * i) / 72)));
  trim.push(curveTube(rim, 0.026));
  // two side seams
  for (const v of [-1, 1]) {
    const seam = [];
    for (let i = 0; i <= 16; i++) seam.push(new THREE.Vector3(...outer.point(0.08 + (0.92 * i) / 16, v)));
    trim.push(curveTube(seam, 0.013));
  }
  // two scored fold lines, darker than the rim but still catching light
  for (const v of [-0.42, 0.46]) {
    const fold = [];
    for (let i = 0; i <= 24; i++) fold.push(new THREE.Vector3(...outer.point(0.12 + (0.86 * i) / 24, v)));
    trim.push(curveTube(fold, 0.011));
  }
  return { sheet: outer.geo, trim };
}

export function buildLining() {
  const inner = makeFan({
    width: 1.95, top: 1.1, edgeLift: 0.41, centerDip: 0.13, bottom: -1.25,
    z: -0.84, bow: 0.51, wave: 0.036, nu: 22, nv: 30, seed: 1.9,
  });
  const trim = [];
  const rim = [];
  for (let i = 0; i <= 32; i++) rim.push(new THREE.Vector3(...inner.point(1, -1 + (2 * i) / 32)));
  trim.push(curveTube(rim, 0.018));
  for (const v of [-1, 1]) {
    const seam = [];
    for (let i = 0; i <= 12; i++) seam.push(new THREE.Vector3(...inner.point(0.06 + (0.94 * i) / 12, v)));
    trim.push(curveTube(seam, 0.012));
  }
  return { sheet: inner.geo, trim };
}

/** Gilded lining print: fern sprays, scattered stars and a double rule border. */
export function makeLiningTexture() {
  return canvasTex(1024, 1024, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#c99b48'); bg.addColorStop(0.55, '#aa7d33'); bg.addColorStop(1, '#7b5623');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);

    const rnd = rng(23);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${rnd() > 0.5 ? '255,236,186' : '54,36,12'},${0.02 + rnd() * 0.05})`;
      g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 4, 0, TAU); g.fill();
    }

    // rule border
    g.strokeStyle = '#f6d996'; g.globalAlpha = 0.78; g.lineWidth = 9; g.strokeRect(36, 36, w - 72, h - 72);
    g.globalAlpha = 0.55; g.lineWidth = 2.5; g.strokeRect(56, 56, w - 112, h - 112);

    // a quiet sun disc behind the blooms
    g.save(); g.globalAlpha = 0.2; g.strokeStyle = '#ffeab5';
    [150, 188, 226, 264].forEach((r, i) => { g.lineWidth = i % 2 ? 2 : 4; g.beginPath(); g.arc(w * 0.5, h * 0.46, r, 0, TAU); g.stroke(); });
    g.globalAlpha = 0.16; g.fillStyle = '#ffeab5'; g.beginPath(); g.arc(w * 0.5, h * 0.46, 112, 0, TAU); g.fill();
    g.restore();

    const frond = (x0, y0, ang, len, alpha = 0.72, scale = 1) => {
      g.save(); g.translate(x0, y0); g.rotate(ang);
      g.strokeStyle = '#f8e0a4'; g.globalAlpha = alpha; g.lineWidth = 4.2 * scale; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.08, -len * 0.5, len * 0.1, -len); g.stroke();
      for (let i = 1; i <= 9; i++) {
        const t = i / 10, yy = -len * t, xx = len * 0.08 * Math.sin(Math.PI * t) + len * 0.1 * t;
        const ll = (30 + 44 * Math.sin(Math.PI * Math.pow(t, 0.8))) * scale;
        const rr = 0.95 - 0.55 * t;
        g.lineWidth = 3 * scale;
        g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx - ll * 0.55, yy - ll * 0.05 * rr, xx - ll * rr, yy - ll * 0.55 * rr); g.stroke();
        g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + ll * 0.55, yy - ll * 0.05 * rr, xx + ll * rr, yy - ll * 0.55 * rr); g.stroke();
      }
      g.restore();
    };
    frond(w * 0.5, h - 74, 0, 610, 0.78, 1.15);
    frond(w * 0.5, h - 74, -0.62, 520, 0.72, 1.02);
    frond(w * 0.5, h - 74, 0.62, 520, 0.72, 1.02);
    frond(w * 0.5, h - 74, -1.08, 390, 0.6, 0.92);
    frond(w * 0.5, h - 74, 1.08, 390, 0.6, 0.92);
    frond(w * 0.14, h - 80, -0.32, 360, 0.5, 0.85);
    frond(w * 0.86, h - 80, 0.32, 360, 0.5, 0.85);

    const star = (x, y, r, a = 0.8) => {
      g.save(); g.translate(x, y); g.fillStyle = '#fbe6ae'; g.globalAlpha = a;
      g.beginPath();
      for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.32 : r; const ang = (i / 8) * TAU - Math.PI / 2; g.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
      g.closePath(); g.fill(); g.restore();
    };
    [[130, 150, 17], [894, 150, 17], [200, 300, 11], [824, 300, 11], [152, 540, 12], [872, 540, 12], [118, 830, 10], [906, 830, 10], [248, 122, 9], [776, 122, 9], [330, 210, 7], [694, 210, 7]].forEach(([x, y, r]) => star(x, y, r, 0.72));
    for (let i = 0; i < 46; i++) {
      const x = 76 + rnd() * (w - 152), y = 76 + rnd() * (h - 152);
      g.fillStyle = 'rgba(251,230,174,.55)'; g.beginPath(); g.arc(x, y, 2.2 + rnd() * 2.2, 0, TAU); g.fill();
    }

    // small maker's mark low on the fan where the blooms will not cover it
    g.save(); g.translate(w * 0.5, h - 104); g.fillStyle = '#fbe6ae'; g.globalAlpha = 0.8; g.textAlign = 'center';
    g.font = '600 27px "Schibsted Grotesk Variable", sans-serif'; g.fillText('F L O R A   ·   T H R E E   G I F T S', 0, 0);
    g.restore();
  });
}
