export const theme = { accent: '#e8452c', glassTint: '#f4fff9' };
export const wordmark = { text: 'TOCK', font: '800 SIZE "Bricolage Grotesque Variable"', color: '#0f5c4c' };
export const extra = { press: 0, led: 0 };

export const beats = [
  { id: 'hero', explode: 1, roll: 1.32, turn: 0.35, tilt: 0.3, cam: [0, 0.3, 19], look: [0.4, 0, 0],
    bg: '#8fd3b6', ink: '#0b2b25', word: 1, wordY: 0.02, wordDepth: 6,
    mobile: { roll: 0.5, turn: 0.6, cam: [0, 0.3, 20], look: [0, -1.2, 0], fit: 0.62, wordY: 0.62 } },
  { id: 'spring', roll: 0.12, turn: 0.55, tilt: 0.25, cam: [0, 0.6, 8.6], look: [-1.5, 1.3, 0], soft: 0.5,
    bg: '#f7e3a1', ink: '#143a34', word: 0,
    mobile: { cam: [0, 0.3, 15], look: [0, -1.9, 0], fit: 0.6 } },
  { id: 'press', explode: 0, roll: 0, turn: 0.7, tilt: 0.42, press: 1, cam: [0, 0.4, 9.5], look: [1.6, 0.3, 0],
    bg: '#fa6a4c', ink: '#240604',
    mobile: { look: [0, -0.9, 0], fit: 0.6 } },
  { id: 'glow', explode: 0.45, press: 0, turn: 0.95, tilt: 0.12, cam: [0, 0.3, 11], look: [-1.8, 0, 0],
    bg: '#0b2b25', ink: '#f7e3a1', env: 0.35, glow: 0.9, lightColor: '#ffb84d', lightPos: [0.6, 0.6, 2.2], led: 1,
    mobile: { cam: [0, 0.3, 12.5], look: [0, -1.6, 0], fit: 0.6 } },
  { id: 'parts', explode: 1, roll: 1.4, turn: 0.15, tilt: 0.45, cam: [0, 0.6, 19], look: [0.4, -0.7, 0],
    bg: '#f7e3a1', ink: '#143a34', env: 1, glow: 0, led: 0,
    mobile: { roll: 0.35, turn: 0.6, cam: [0, 0.3, 21], look: [0, -0.9, 0], fit: 0.62 } },
  { id: 'end', explode: 0, roll: 0, turn: 0.7 + Math.PI * 2, tilt: 0.4, cam: [0, 0.3, 11], look: [0, 0.4, 0],
    bg: '#8fd3b6', ink: '#0b2b25', word: 1, wordY: 0, wordDepth: 4,
    mobile: { cam: [0, 0.3, 12.5], look: [0, -1.1, 0], fit: 0.62, wordY: 0.6 } },
];
