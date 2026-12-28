// One beat per <section data-beat>. A beat inherits every value it does not set.
export const theme = { accent: '#f0b24a', glassTint: '#fff1cf' };
export const wordmark = { text: 'FLORA', font: '900 SIZE "Fraunces Variable"', stretch: 'normal', color: '#06231e' };

// all: the whole bouquet. rose/lily/poppy: that flower alone. knot: ribbon and pin.
export const extra = { all: 1, rose: 0, lily: 0, poppy: 0, knot: 1, guest: 0, guestAt: [0, -4, -3], guestSize: 1.3, guestTurn: 0, lamp: 0, moon: 0, moonAt: [0, 2, -9] };

const WHOLE = { all: 1, rose: 0, lily: 0, poppy: 0, knot: 1 }, INK = '#f3ead7';

export const beats = [
  { // he stands behind the bouquet he asked for
    id: 'hero', ...WHOLE, turn: 0.2, tilt: 0.06, cam: [0, 0.6, 18], look: [0, 0.5, 0], fit: 1.45,
    bg: '#123c35', ink: INK, env: 0.85, word: 1, wordY: 0.02, wordDepth: 7, wordInk: '#061f1a', soft: 0.5,
    guest: 1, guestAt: [0.1, -3.7, -2.6], guestSize: 1.52, lamp: 1,
    mobile: { turn: 0.16, cam: [0, 0.5, 20], look: [0, -1.3, 0], fit: 0.66, wordY: 0.62 } },
  { // he arrives, lantern dark
    id: 'visitor', all: 0, knot: 0, turn: 0, tilt: 0, cam: [0, 0.2, 15], look: [-2.3, 0.4, 0],
    bg: '#0c2027', env: 0.55, word: 0, soft: 0.7, moon: 1, moonAt: [1.2, 2.3, -7], guestAt: [0, -3.1, 0], guestSize: 1.18, guestTurn: -0.35, lamp: 0,
    mobile: { cam: [0, 0.2, 16.5], look: [0.2, -1.6, 0], fit: 0.62 } },
  { // first gift
    id: 'nightrose', rose: 1, knot: 1, turn: 0.15, tilt: 0.12, cam: [0.2, 0.5, 11], look: [2, 0.5, 0],
    bg: '#5a1128', env: 0.8, glow: 0.25, lightColor: '#ff9d6b', lightPos: [2.2, 2.4, 4.2], moon: 0, guestAt: [-0.9, -4.1, -5], guestSize: 1.5, guestTurn: 0.35,
    mobile: { cam: [0.1, 0.5, 13], look: [0.25, -1, 0], fit: 0.66, guestAt: [-0.6, -4.6, -5] } },
  { // second gift: the lantern is lit
    id: 'lily', rose: 0, lily: 1, turn: 0.25, tilt: 0.08, cam: [0.2, 0.4, 13], look: [-2.1, 0.5, 0],
    bg: '#07110f', env: 0.36, glow: 0.9, lightColor: '#ffb347', lightPos: [-0.7, 0.9, 2.5], guestAt: [1.5, -3.6, -2.4], guestSize: 1.32, guestTurn: -0.8, lamp: 1, soft: 0.6,
    mobile: { cam: [0.1, 0.4, 15.5], look: [0.4, -1.3, 0], fit: 0.66, guestAt: [0.9, -3.4, -2.4] } },
  { // last gift: he walks away
    id: 'poppy', lily: 0, poppy: 1, turn: -0.15, tilt: 0.08, cam: [0, 0.5, 12], look: [2.2, 0.6, 0],
    bg: '#35424a', env: 0.85, glow: 0, moon: 0.95, moonAt: [-2.6, 3.2, -9], guestAt: [-3.2, -2.2, -8], guestSize: 0.95, guestTurn: 2.7, lamp: 1, soft: 0.45,
    mobile: { cam: [0, 0.5, 13.5], look: [0.4, -1, 0], fit: 0.66, moonAt: [-1.2, 3.6, -9], guestAt: [-1.7, -1.3, -8] } },
  { // everything on the counter
    id: 'gifts', ...WHOLE, explode: 1, turn: 0.18, tilt: 0.08, cam: [0, 0.6, 22.2], look: [3.7, -0.05, 0], fit: 1.35,
    bg: '#33202f', env: 1, moon: 0, guest: 0, lamp: 0, soft: 0.5,
    mobile: { turn: 0.14, cam: [0, 0.4, 21], look: [0, -1.26, 0], fit: 0.85 } },
  { // whole again, and the ask
    id: 'end', explode: 0, turn: 0.55 + Math.PI * 2, tilt: 0.13, cam: [0, 0.6, 16], look: [0, 0.08, 0], fit: 1.45,
    bg: '#123c35', env: 1.05, word: 1, wordY: 0.05, wordDepth: 5, soft: 0.55,
    mobile: { turn: 0.45 + Math.PI * 2, cam: [0, 0.5, 17.5], look: [0, -0.55, 0], fit: 0.68, wordY: 0.78 } },
];
