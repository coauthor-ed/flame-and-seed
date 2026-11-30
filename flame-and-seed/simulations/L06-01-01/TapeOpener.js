/**
 * TapeOpener - Book VI, The Tape. A rainy night window over a town: the street lights along the
 * hill come on one by one, like letters read off a line. On the sill a ribbon unspools from its
 * reel, marked in four colours: a tape of instructions. The lamp comes on. Kabir watches.
 * Config for shared/ColdOpenScene.js (format: shared/ColdOpenScene.md); world 1344 x 768.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';

const ART = '../../media/cold-open/';
const LIGHTS = [[35, 435], [136, 424], [195, 423], [248, 418], [299, 413], [349, 408], [392, 405],
  [432, 403], [472, 402], [512, 400], [552, 400], [592, 403], [640, 405], [690, 408], [740, 410]];
const REEL = [420, 598], END = 1100, BAND = 24;
const hz = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
const cl = (v) => Math.max(0, Math.min(1, v));
const TONES = ['flame', 'leaf', 'water', 'gold'];

// A reel on the sill; a ribbon of four-colour marks runs out of it to the right.
function tape(ctx, { t, tones }) {
  const u = cl((t - 6.4) / 3.6);
  const len = (END - REEL[0]) * u;
  ctx.fillStyle = tones.lite;
  ctx.fillRect(0, -BAND / 2, len, BAND);
  for (let i = 0; i * 26 + 20 < len; i++) {
    ctx.fillStyle = tones[TONES[Math.floor(hz(i, 1) * 4)]];
    ctx.fillRect(i * 26 + 8, -BAND / 2 + 4, 14, BAND - 8);
  }
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.strokeRect(0, -BAND / 2, len, BAND);
  const r = 34 - 12 * u;   // the reel gets thinner as it gives up its tape
  ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.arc(0, 0, r + 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.seed;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.rotate(-2.2 * 3.6 * u);
  ctx.fillStyle = tones.dark;
  for (let k = 0; k < 3; k++) {
    ctx.rotate(Math.PI * 2 / 3);
    ctx.beginPath(); ctx.arc(r * 0.55, 0, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export class TapeOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film for Book VI. Through a rainy night window, the street lights along a '
    + 'hill come on one by one. On the sill a ribbon unspools from a reel, marked in four colours. The '
    + 'lamp on the sill comes on and Kabir watches. The title appears: Book VI, The Tape.';
  static OPEN = {
    world: [1344, 768],
    backdrop: '../../media/part-06/opener-bg.jpg',
    duration: 12.5,
    tail: 5,
    night: [[0, 0.62], [12.5, 0.6]],
    camera: [
      [0, 260, 430, 1.6], [5.6, 640, 420, 1.55, 'inOut'], [6.4, 560, 500, 1.4, 'inOut'],
      [9.6, 860, 520, 1.4, 'inOut'], [11.0, 672, 400, 1.0, 'inOut'],
    ],
    layers: [
      { id: 'kabir', space: 'screen', src: ART + 'kabir-chin-in-hands.webp', at: [0, 1], anchor: [0, 1], h: 0.36,
        y: [[9.6, 0.5], [10.3, 0.03, 'back']] },
      ...LIGHTS.map(([x, y], i) => ({
        id: `st${i}`, kind: 'glow', front: true, at: [x, y], r: 46, tone: 'gold', light: 80, lightAt: 0,
        alpha: [[1.0 + i * 0.34, 0], [1.2 + i * 0.34, 1, 'out']],
        scale: [[1.0 + i * 0.34, 0.4], [1.35 + i * 0.34, 1.5, 'out'], [1.8 + i * 0.34, 1]],
      })),
      { id: 'lamp', kind: 'glow', front: true, at: [1160, 440], r: 260, tone: 'warm', light: 420, lightAt: 0,
        alpha: [[9.2, 0], [9.7, 1, 'out']] },
      { id: 'tape', kind: 'draw', front: true, at: REEL, draw: tape },
    ],
    letters: {
      at: [0.5, 0.16], size: 44, t0: 10.2, per: 0.16,
      lines: [[['Book', 'gold'], ['VI', 'gold']], [['The'], ['Tape']]],
    },
  };
}
