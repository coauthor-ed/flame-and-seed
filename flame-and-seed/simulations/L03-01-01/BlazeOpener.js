/**
 * BlazeOpener - Book III, The Blaze. A bright kitchen counter: a lemon rolls in beside a sealed
 * bottle of lemon juice and soda standing on a balance. The bottle starts to fizz, faster and
 * faster, foam climbs to the cork, and still the balance does not move: the atoms only re-grip.
 * Config for shared/ColdOpenScene.js (format: shared/ColdOpenScene.md); world 1344 x 768.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';

const ART = '../../media/cold-open/';
const LIQ = [669, 416];    // bottom middle of the juice in the bottle (it is 110 wide, 160 tall)
const hz = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
const cl = (v) => Math.max(0, Math.min(1, v));

// Bubbles rise through the juice, more and more of them; foam gathers under the cork.
function fizz(ctx, { t, tones }) {
  const start = 2.6;
  if (t < start) return;
  const n = 34;
  for (let i = 0; i < n; i++) {
    const t0 = start + (i / n) * 3.2 * (0.6 + 0.4 * hz(i, 1));   // they come faster as it goes
    const per = 0.9 + hz(i, 2) * 0.7;
    if (t < t0) continue;
    const u = ((t - t0) / per) % 1;
    const x = (hz(i, 3) - 0.5) * 88 + Math.sin(u * 7 + i) * 4;
    const y = -u * 150;
    const r = 3 + 4 * hz(i, 4) * (0.5 + u);
    ctx.strokeStyle = tones.lite;
    ctx.globalAlpha = 0.9 * Math.min(1, u * 5);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const foam = cl((t - 4.0) / 3.0);
  ctx.fillStyle = tones.lite;
  for (let i = 0; i < 9; i++) {
    const x = -44 + i * 11;
    const y = -160 - foam * (24 + 10 * hz(i, 5)) * (0.7 + 0.3 * Math.sin(t * 3 + i));
    ctx.beginPath(); ctx.arc(x, y, 7 + 5 * foam, 0, Math.PI * 2); ctx.fill();
  }
}

export class BlazeOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film for Book III. On a bright kitchen counter a lemon rolls up beside a '
    + 'sealed bottle standing on a balance. The juice inside starts to fizz, faster and faster, and foam '
    + 'climbs to the cork, but the balance does not move. The title appears: Book III, The Blaze.';
  static OPEN = {
    world: [1344, 768],
    backdrop: '../../media/part-03/opener-bg.jpg',
    duration: 12,
    tail: 5,
    camera: [
      [0, 672, 384, 1.0], [2.2, 640, 330, 1.6, 'inOut'], [8.2, 660, 320, 1.7],
      [10.0, 672, 384, 1.0, 'inOut'],
    ],
    layers: [
      { id: 'lemon', src: ART + 'prop-lemon-half.webp', at: [470, 470], anchor: [0.5, 1], h: 96,
        x: [[0.6, -560], [2.0, 0, 'out']], rot: [[0.6, -4.5], [2.0, 0, 'out']] },
      { id: 'fizz', kind: 'draw', at: LIQ, draw: fizz },
      { id: 'press', kind: 'ring', at: [669, 330], t0: 6.4, r: 120, tone: 'water' },
      { id: 'level', kind: 'ring', at: [669, 440], t0: 8.0, r: 170, tone: 'gold' },
      { id: 'kabir', space: 'screen', src: ART + 'kabir-lens.webp', at: [1, 1], anchor: [1, 1], h: 0.46,
        x: [[4.0, 0.5], [4.8, 0, 'back']] },
    ],
    letters: {
      at: [0.5, 0.16], size: 44, t0: 9.6, per: 0.16,
      lines: [[['Book', 'gold'], ['III', 'gold']], [['The'], ['Blaze', 'flame']]],
    },
  };
}
