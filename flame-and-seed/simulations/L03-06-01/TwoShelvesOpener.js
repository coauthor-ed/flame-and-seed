// hand-tuned (P-105-03): sun patch, milk glasses, bubbles and curds in the warm one only
/**
 * TwoShelvesOpener - lesson 03-06-01 opener (motif: two-shelves). Two glasses of the same milk: one
 * in a patch of warm sun, one in the cool air by the fridge. Only the warm one bubbles and curdles.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, foam, hz, kv, ring, sun, vessel } from '../shared/OpenerKit.js';

const S = 480, WX = 500, CX = 860, W = 130, H = 180;
const sour = { id: 'sour', kind: 'draw', at: [WX, S], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, top = -6 - (H - 18) * 0.75;
  // bubbles climbing through the warm milk
  for (let i = 0; i < 14; i++) {
    const u = ((t - 2.5 - hz(i, 1) * 2) / 1.4);
    if (u < 0) continue;
    const k = u % 1, y = -14 + (top + 20) * k, x = (hz(i, 2) - 0.5) * (W - 40);
    ctx.globalAlpha = A * Math.min(1, k * 6) * 0.9; ctx.strokeStyle = tones.glass; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, 4 + 4 * hz(i, 3), 0, Math.PI * 2); ctx.stroke();
  }
  // curds gather: small lumps that grow in the milk
  const c = kv([[3.2, 0], [5.5, 1]], t);
  ctx.fillStyle = tones.warm;
  for (let i = 0; i < 11; i++) {
    ctx.globalAlpha = A * 0.55 * c;
    ctx.beginPath(); ctx.arc((hz(i, 4) - 0.5) * (W - 34), top + 14 + hz(i, 5) * (-top - 40), (5 + 6 * hz(i, 6)) * c, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };
const cool = { id: 'cool', kind: 'draw', at: [CX, S], draw(ctx, { t, tones }) {
  // beads of cold water on the glass, and a little cold breath from the fridge side
  const A = ctx.globalAlpha;
  ctx.fillStyle = tones.water;
  for (let i = 0; i < 7; i++) {
    ctx.globalAlpha = A * 0.8;
    ctx.beginPath(); ctx.ellipse((i % 2 ? 1 : -1) * (W / 2 - 4), -30 - hz(i, 7) * 120 + kv([[0, 0], [9, 10]], t) * hz(i, 8), 4, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class TwoShelvesOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two glasses of the same milk stand on a kitchen counter: one in a warm '
    + 'patch of sun, one in the cool air by the fridge. Bubbles start rising in the warm glass, lumps '
    + 'gather and froth creeps over its rim. The cool glass stays smooth. Ajji folds her arms. The '
    + 'question appears: Why does warm milk turn sour faster?';
  static OPEN = opener({
    backdrop: '../../media/L03-06-01/open-bg.jpg',
    question: 'Why does warm milk turn sour faster?',
    duration: 10,
    camera: [[0,672,384,1],[1,680,368,1.35],[6.5,680,368,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...sun([[0, WX, S - 120]], { r: 230, alpha: 0.55 }),
      ...vessel('warm', [WX, S], { w: W, h: H, level: 0.75, tone: 'lite' }),
      sour,
      ...foam([WX, S - H + 2], { t0: 4.0, grow: 1.6, w: W - 10, up: 26, n: 18 }),
      ...vessel('cool', [CX, S], { w: W, h: H, level: 0.75, tone: 'lite' }),
      cool,
      ...ring([WX, S - 110], { t0: 4.2, r: 120, tone: 'warm' }),
      ...cast('ajji-arms-folded', 'right', { t: 4.5, h: 0.44 }),
    ],
  });
}
