/**
 * SlowFireOpener - Book V, The Slow Fire. An evening kitchen: under the pot, three small flames
 * catch one by one and stay low and steady - a slow fire, not a blaze. In the bowl beside it, drops
 * of oil fall on the water, drift, and gather into a ring: a wall that builds itself.
 * Config for shared/ColdOpenScene.js (format: shared/ColdOpenScene.md); world 1344 x 768.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';

const ART = '../../media/cold-open/';
const BOWL = [360, 222];   // middle of the water's surface in the bowl
const FL = { src: ART + 'prop-diya.webp', crop: [0.377, 0.02, 0.658, 0.428], anchor: [0.5, 1], h: 40,
  flicker: 1, front: true, light: 170, lightAt: 0.5 };
const hz = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

// Oil beads on the water drift, then line up on a ring: the wall.
function wall(ctx, { t, tones }) {
  const n = 22;
  for (let i = 0; i < n; i++) {
    const t0 = 4.4 + (i % 5) * 0.35;
    if (t < t0) continue;
    const a = (i / n) * Math.PI * 2;
    const x0 = (hz(i, 1) - 0.5) * 200, y0 = (hz(i, 2) - 0.5) * 40;
    const x1 = Math.cos(a) * 112, y1 = Math.sin(a) * 30;
    const u = sm(cl((t - 6.8 - hz(i, 3) * 0.6) / 1.8));
    const x = x0 + (x1 - x0) * u + Math.sin(t * 1.3 + i) * 5 * (1 - u);
    const y = y0 + (y1 - y0) * u;
    ctx.fillStyle = tones.dark;
    ctx.beginPath(); ctx.ellipse(x, y, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = tones.gold;
    ctx.beginPath(); ctx.ellipse(x, y, 9, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  }
}

export class SlowFireOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film for Book V. In an evening kitchen three small flames catch one by one '
    + 'under a pot and burn low and steady. In a bowl of water beside it, drops of oil fall, drift, and '
    + 'gather into a ring. The title appears: Book V, The Slow Fire.';
  static OPEN = {
    world: [1344, 768],
    backdrop: '../../media/part-05/opener-bg.jpg',
    duration: 12,
    tail: 5,
    night: [[0, 0.5], [1.4, 0.5], [3.4, 0.3], [4.6, 0.16], [12, 0.16]],
    camera: [
      [0, 900, 250, 1.6], [3.4, 900, 260, 1.55], [4.6, 400, 230, 1.6, 'inOut'],
      [9.6, 380, 230, 1.55], [11.0, 672, 384, 1.0, 'inOut'],
    ],
    layers: [
      { id: 'wall', kind: 'draw', at: BOWL, draw: wall },
      { id: 'oil', kind: 'drops', at: [300, 20], to: [0, 200], r: 9, tone: 'gold', dur: 0.55, times: [4.3, 4.9] },
      { id: 'oil2', kind: 'drops', at: [420, 20], to: [0, 205], r: 9, tone: 'gold', dur: 0.55, times: [4.6, 5.3] },
      { id: 'steam1', kind: 'smoke', at: [1240, 300], t0: 2.4, dur: 2.2, rise: 160 },
      { id: 'steam2', kind: 'smoke', at: [1240, 300], t0: 6.0, dur: 2.2, rise: 160 },
      { id: 'kabir', space: 'screen', src: ART + 'kabir-peer.webp', at: [1, 1], anchor: [1, 1], h: 0.42,
        x: [[5.4, 0.5], [6.2, 0, 'back']] },
      { id: 'heat', kind: 'glow', front: true, at: [920, 315], r: 230, tone: 'flame',
        alpha: [[1.0, 0], [3.0, 1]], scale: [[3, 1], [12, 1.06]] },
      { ...FL, id: 'f1', at: [856, 330], scale: [[1.0, 0], [1.4, 1, 'back']] },
      { ...FL, id: 'f2', at: [920, 334], scale: [[1.7, 0], [2.1, 1, 'back']] },
      { ...FL, id: 'f3', at: [984, 330], scale: [[2.4, 0], [2.8, 1, 'back']] },
      { id: 'built', kind: 'ring', at: BOWL, t0: 8.8, r: 160, tone: 'gold' },
    ],
    letters: {
      at: [0.5, 0.16], size: 44, t0: 9.6, per: 0.16,
      lines: [[['Book', 'gold'], ['V', 'gold']], [['The'], ['Slow'], ['Fire', 'flame']]],
    },
  };
}
