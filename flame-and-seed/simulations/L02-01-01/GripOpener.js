/**
 * GripOpener - Book II, The Grip. A sunny courtyard bench. A hammer comes down on a lump of rock
 * salt: it shatters into pieces that scatter on the ground. The same hammer comes down on a scrap
 * of copper: it only dents. Two grips, two answers. Config for shared/ColdOpenScene.js
 * (format: shared/ColdOpenScene.md); world units are the backdrop's pixels (1344 x 768).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';

const ART = '../../media/cold-open/';
const SALT = [1196, 300];     // top of the salt lumps in the clay bowl
const COPPER = [404, 386];    // the copper sheet on the ground
const HAND = 210;             // handle length, pivot to head
const hz = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
const cl = (v) => Math.max(0, Math.min(1, v));

// A hammer drawn round its pivot (the hand, off to the right): rot 0 puts the head on the target.
function hammer(ctx, { p, tones }) {
  ctx.rotate(p.rot || 0);
  ctx.lineCap = 'round';
  ctx.strokeStyle = tones.dark;
  ctx.lineWidth = 20;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-HAND, 0); ctx.stroke();
  ctx.strokeStyle = tones.seed;
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-HAND + 4, 0); ctx.stroke();
  ctx.fillStyle = tones.dark;
  ctx.fillRect(-HAND - 22, -46, 44, 80);
  ctx.fillStyle = tones.smoke;
  ctx.fillRect(-HAND - 15, -39, 30, 66);
  ctx.fillStyle = tones.lite;
  ctx.fillRect(-HAND - 11, -35, 7, 58);
}

// The salt flies apart and the pieces come to rest on the ground; they stay there.
function shards(ctx, { t, tones }) {
  const T0 = 3.6;
  if (t < T0) return;
  for (let i = 0; i < 18; i++) {
    const vx = (hz(i, 1) - 0.5) * 560, vy = -180 - hz(i, 2) * 260;
    const land = 70 + hz(i, 3) * 50;               // the ground, below the bowl
    // time to land under gravity g: vy*tl + g tl^2 / 2 = land
    const g = 1500, tl = (-vy + Math.sqrt(vy * vy + 2 * g * land)) / g;
    const tt = Math.min(t - T0, tl);
    const x = vx * tt, y = vy * tt + 0.5 * g * tt * tt;
    const s = 6 + hz(i, 4) * 9;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(hz(i, 5) * 3 + tt * 8 * (hz(i, 6) - 0.5));
    ctx.fillStyle = tones.dark;
    ctx.fillRect(-s / 2 - 2, -s / 2 - 2, s + 4, s + 4);
    ctx.fillStyle = tones.lite;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.restore();
  }
}

// The copper takes the blow and keeps its shape: a dent, nothing more.
function dent(ctx, { t, tones }) {
  const u = cl((t - 8.2) / 0.25);
  if (u <= 0) return;
  ctx.strokeStyle = tones.dark;
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-34, -2);
  ctx.quadraticCurveTo(0, 6 + 10 * u, 34, -2);
  ctx.stroke();
}

const strike = (t0) => [[t0 - 1.8, 1.25], [t0 - 0.7, 1.3], [t0, 0, 'in'], [t0 + 0.25, 0.14, 'out'], [t0 + 0.8, 0.1], [t0 + 1.6, 1.5, 'inOut']];

export class GripOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film for Book II. On a sunny courtyard bench a hammer comes down on a lump '
    + 'of rock salt and it shatters into pieces. The hammer comes down on a scrap of copper and it only '
    + 'dents. The title appears: Book II, The Grip.';
  static OPEN = {
    world: [1344, 768],
    backdrop: '../../media/part-02/opener-bg.jpg',
    duration: 12.5,
    tail: 5,
    camera: [
      [0, 672, 384, 1.0], [1.6, 1110, 330, 1.6, 'inOut'], [5.4, 1100, 330, 1.55],
      [6.7, 480, 370, 1.6, 'inOut'], [9.8, 480, 370, 1.55], [11.2, 800, 384, 1.0, 'inOut'],
    ],
    layers: [
      { id: 'shards', kind: 'draw', at: SALT, draw: shards },
      { id: 'dent', kind: 'draw', at: COPPER, draw: dent },
      { id: 'h1', kind: 'draw', at: [SALT[0] + HAND, SALT[1] - 40], draw: hammer, rot: strike(3.6),
        alpha: [[1.4, 0], [1.8, 1], [5.2, 1], [5.5, 0]] },
      { id: 'h2', kind: 'draw', at: [COPPER[0] + HAND, COPPER[1] - 40], draw: hammer, rot: strike(8.2),
        alpha: [[6.4, 0], [6.8, 1], [9.7, 1], [10.0, 0]] },
      { id: 'crack', kind: 'ring', at: SALT, t0: 3.6, r: 130, tone: 'lite' },
      { id: 'clang', kind: 'ring', at: COPPER, t0: 8.2, r: 100, tone: 'warm' },
      { id: 'kabir', space: 'screen', src: ART + 'kabir-startled.webp', at: [0, 1], anchor: [0, 1], h: 0.5,
        x: [[3.7, -0.5], [4.2, 0, 'back'], [6.2, 0], [6.7, -0.5, 'in']] },
      { id: 'peer', space: 'screen', src: ART + 'kabir-peer.webp', at: [1, 1], anchor: [1, 1], h: 0.42,
        x: [[8.5, 0.5], [9.2, 0, 'back']] },
    ],
    letters: {
      at: [0.5, 0.16], size: 44, t0: 10.0, per: 0.16,
      lines: [[['Book', 'gold'], ['II', 'gold']], [['The'], ['Grip']]],
    },
  };
}
