// THE FILE YOU EDIT MOST. One beat per <section data-beat>. A beat inherits every value it does not set.
export const theme = { accent: '#ff5a36', glassTint: '#fff6f0' };

export const wordmark = { text: 'CORVID', font: '900 SIZE "Anybody Variable"', stretch: 'ultra-expanded', color: '#5a0f22' };

// Your own animatable values, read in product.js update(). Give each a default here.
export const extra = { aperture: 1, rays: 0 };

export const beats = [
  { // everything in pieces, name behind it
    id: 'hero', explode: 1, turn: 0.42, tilt: 0.16, cam: [0, 0.4, 17], look: [0, 0, 0],
    bg: '#f7785c', ink: '#2b0812', word: 1, wordY: 0.05, wordDepth: 6, env: 1,
    mobile: { turn: 0.95, roll: 0.35, cam: [0, 0.4, 15], look: [0, -0.6, 0], fit: 0.8, wordY: 0.5 },
  },
  { // inside: lights down, light path draws itself
    id: 'light', turn: 0.62, tilt: 0.1, cam: [-1, 0.1, 10.5], look: [-0.3, -1.05, 0],
    bg: '#2a0a1c', ink: '#ffe9dc', word: 0, env: 0.42, glow: 1, lightColor: '#ff8a4a', lightPos: [-2, 2.6, 3.4], rays: 1, soft: 0.8,
    mobile: { turn: 1.0, cam: [-1.4, 1.1, 8], look: [-0.6, -1, 0], fit: 0.8 },
  },
  { // parts close up
    id: 'close', explode: 0, turn: 0.75, tilt: 0.22, cam: [0, 0.3, 10.5], look: [1.7, 0, 0],
    bg: '#f4d5cd', ink: '#3a0d1a', env: 1, glow: 0, rays: 0, soft: 0.4,
    mobile: { look: [0, -1, 0], fit: 0.6 },
  },
  { // straight into the glass, iris closing
    id: 'iris', turn: Math.PI / 2 - 0.12, tilt: 0.06, cam: [0, 0, 7], look: [-1.45, 0, 0], aperture: 0.12,
    bg: '#8f1d33', ink: '#ffe9dc', env: 0.85, glow: 0.35, lightColor: '#ffb27a', lightPos: [2, 2, 4],
    mobile: { look: [0, -0.9, 0], cam: [0, 0, 7.4], fit: 0.62 },
  },
  { // interactive line-up
    id: 'parts', explode: 1, turn: 0.2, tilt: 0.3, aperture: 0.6, cam: [0, 1.2, 17.5], look: [0, -0.7, 0],
    bg: '#f4d5cd', ink: '#3a0d1a', env: 1.05, glow: 0,
    mobile: { turn: 1.05, roll: 0.3, cam: [0, 0.6, 14], look: [0, -1.4, 0], fit: 0.75 },
  },
  { // whole again, one more turn
    id: 'end', explode: 0, turn: 0.7 + Math.PI * 2, tilt: 0.2, cam: [0, 0.3, 11], look: [0, 0.15, 0], aperture: 1,
    bg: '#f7785c', ink: '#2b0812', word: 1, wordY: 0, wordDepth: 4,
    mobile: { fit: 0.62, look: [0, -0.7, 0], wordY: 0.62 },
  },
];
