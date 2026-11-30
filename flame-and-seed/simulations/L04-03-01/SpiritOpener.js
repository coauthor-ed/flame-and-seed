// hand-tuned (P-105-04): what the two pours do in the water is drawn here
/**
 * SpiritOpener - lesson 04-03-01 opener (motif: mix-or-float). Two glasses of water on the shop
 * counter. A thread of green spirit pours into the left one and swirls all through it; a thread
 * of gold kerosene pours into the right one and stays as a layer on top.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, vessel, pour } from '../shared/OpenerKit.js';

const S = 525, L = 480, R = 864, W = 150, H = 170, LV = 0.6;
const TOP = S - 6 - (H - 18) * LV;   // the water's surface
const cl = (v) => Math.max(0, Math.min(1, v));
const insides = { id: 'insides', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // left: green curls sink and spread, then the whole glass turns evenly green
  const mix = cl((t - 1.7) / 2.6);
  if (mix > 0) {
    ctx.fillStyle = tones.leaf;
    ctx.globalAlpha = A * 0.45 * mix * mix;
    ctx.fillRect(L - W / 2 + 6, TOP, W - 12, S - 6 - TOP);
    ctx.globalAlpha = A * 0.7 * Math.sin(Math.PI * Math.min(1, mix * 1.1));
    ctx.strokeStyle = tones.leaf; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      for (let s = 0; s <= 20; s++) {
        const u = s / 20, d = mix * (S - 18 - TOP);
        const x = L + Math.sin(u * 6 + k * 2.1 + t * 1.5) * (14 + 34 * mix) * u;
        const y = TOP + 4 + d * u;
        if (s) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  }
  // right: the gold gathers into a layer that floats on the water
  const lay = cl((t - 1.7) / 1.8);
  if (lay > 0) {
    ctx.globalAlpha = A;
    ctx.fillStyle = tones.gold;
    const th = 26 * lay;
    ctx.fillRect(R - W / 2 + 6, TOP - th, W - 12, th + 2);
    ctx.globalAlpha = A * 0.5; ctx.fillStyle = tones.lite;
    ctx.fillRect(R - W / 2 + 14, TOP - th + 4, (W - 28) * lay, 4);
  }
  ctx.globalAlpha = A;
} };

export class SpiritOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two glasses of water stand on a shop counter. A thread of green spirit '
    + 'pours into the left glass and swirls down until the whole glass is evenly green. A thread of gold '
    + 'kerosene pours into the right glass and stays as a gold layer on top of the water. Ajji folds her '
    + 'arms. The question appears: Why does spirit mix with water but kerosene floats?';
  static OPEN = opener({
    backdrop: '../../media/L04-03-01/open-bg.jpg',
    question: 'Why does spirit mix with water but kerosene floats?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 410, 1.2], [6.5, 672, 416, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...vessel('water-1', [L, S], { w: W, h: H, level: LV, tone: 'water' }),
      ...vessel('water-2', [R, S], { w: W, h: H, level: LV, tone: 'water' }),
      insides,
      ...pour('spirit', [L, 230], [L, TOP], { on: [[1.2, 2.4]], tone: 'leaf', liquid: true }),
      ...pour('kero', [R, 230], [R, TOP - 10], { on: [[1.2, 2.4]], tone: 'gold', liquid: true }),
      ...ring([R, TOP], { t0: 5.4, r: 120, tone: 'gold' }),
      ...cast('ajji-arms-folded', 'right', { t: 5.0, h: 0.43 }),
    ],
  });
}
