export const theme = { accent: '#ffb800', glassTint: '#ffffff' };
export const wordmark = { text: 'مكتبك', font: '800 SIZE "Alexandria Variable"', color: '#ffb800' };

// f*: which product has the stage. The rest move its parts.
export const extra = { fKb: 0, fMs: 0, fHp: 0, fSt: 0, fCh: 0, fHd: 0, layers: 0, cups: 0, fold: 1, lap: 0, plug: 1, led: 0, narrow: 0 };

const BLUE = '#1f49f5', NAVY = '#0b1a3a', GOLD = '#ffbe1a', PALE = '#dfe6f4';

export const beats = [
  { id: 'hero', explode: 1, cam: [0, 0.2, 20], look: [0, -0.35, 0], tilt: 0.04, turn: -0.06, bg: BLUE, ink: '#ffffff', word: 1, wordY: 0.02, wordDepth: 5, soft: 0.4,
    mobile: { narrow: 1, cam: [0, 0.2, 21], look: [0, -1.9, 0], fit: 0.74, wordY: 0.24 } },
  { id: 'keyboard', fKb: 1, layers: 1, cam: [0, 0.5, 14.2], look: [2, 0.15, 0], tilt: 0, turn: 0, bg: GOLD, ink: NAVY, word: 0,
    mobile: { narrow: 1, cam: [0, 0.4, 15], look: [0, -2.1, 0], fit: 0.85 } },
  { id: 'headphones', fKb: 0, layers: 0, fHp: 1, cups: 0.62, cam: [0, 0.2, 14], look: [-2.2, 0, 0], turn: 0.1, bg: '#070f24', ink: '#ffffff', env: 0.42, glow: 0.7, lightColor: '#ffb84d', lightPos: [2.6, 0.6, 2.4], led: 1,
    mobile: { narrow: 1, cam: [0, 0.2, 15], look: [0, -2.1, 0], fit: 0.8 } },
  { id: 'stand', fHp: 0, cups: 0, fSt: 1, lap: 1, cam: [0, 1.2, 17], look: [2.2, 1.15, 0], turn: 0, bg: PALE, ink: NAVY, env: 1, glow: 0, led: 0.2,
    mobile: { narrow: 1, cam: [0, 1, 17], look: [0, -0.9, 0], fit: 0.66 } },
  { id: 'charger', fSt: 0, lap: 0, fCh: 1, plug: 1, cam: [0, 0.3, 11.5], look: [-1.5, 0, 0], bg: BLUE, ink: '#ffffff', led: 0.6,
    mobile: { narrow: 1, cam: [0, 0.3, 14], look: [0, -1.7, 0], fit: 0.66 } },
  { id: 'pick', fCh: 0, cam: [0, 0.2, 22], look: [0, -1.3, 0], tilt: 0.1, turn: 0.08, bg: PALE, ink: NAVY, led: 0,
    mobile: { narrow: 1, cam: [0, 0.2, 22], look: [0, -2.2, 0], fit: 0.76 } },
  { id: 'end', explode: 0, cam: [0, 1.6, 25], look: [0, -1.1, 0], tilt: 0.3, turn: -0.32, bg: GOLD, ink: NAVY, word: 1, wordInk: '#ffffff', wordY: 0.08, wordDepth: 6, led: 0.3,
    mobile: { cam: [0, 1.6, 21], look: [0, -4.2, 0], fit: 1.08, wordY: 0.52 } },
];
