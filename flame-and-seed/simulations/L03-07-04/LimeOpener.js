// hand-tuned (P-105-03): lime powder clouds the left glass; a straw breathes into the right one
/**
 * LimeOpener - lesson 03-07-04 opener (motif: two-oxides). Two glasses of water on a concrete slab.
 * White lime powder pours into the left one and it turns milky. A straw breathes bubbles into the
 * right one. Two oxides, two different waters.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, bubbles, cast, kv, pour, ring, vessel } from '../shared/OpenerKit.js';

const S = 560, LX = 560, RX = 800, W = 140, H = 190, LV = 0.7;
const milky = { id: 'milky', kind: 'draw', at: [LX, S], draw(ctx, { t, tones }) {
  ctx.globalAlpha *= 0.85 * kv([[1.7, 0], [3.2, 1]], t); ctx.fillStyle = tones.lite;
  ctx.fillRect(-W / 2 + 6, -6 - (H - 18) * LV, W - 12, (H - 18) * LV);
} };
const scoop = { id: 'scoop', kind: 'draw', at: [LX + 20, S - 290], draw(ctx, { t, tones }) {
  const a = kv([[1.0, 0], [1.2, 1], [3.0, 1], [3.3, 0]], t);
  if (a <= 0) return;
  ctx.globalAlpha *= a; ctx.rotate(kv([[1.2, 0], [1.5, -0.5]], t));
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-40, -10); ctx.lineTo(50, -24); ctx.lineTo(56, 14); ctx.lineTo(-30, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
} };
const straw = { id: 'straw', kind: 'draw', at: [RX, S], draw(ctx, { t, tones }) {
  const a = kv([[2.2, 0], [2.6, 1]], t);
  if (a <= 0) return;
  ctx.globalAlpha *= a; ctx.lineCap = 'round';
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(20, -22); ctx.lineTo(70, -300); ctx.stroke();
  ctx.strokeStyle = tones.flame; ctx.lineWidth = 9; ctx.stroke();
} };

export class LimeOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two glasses of clear water stand on a concrete slab at a building site. '
    + 'White lime powder pours into the left glass and the water turns milky. A straw dips into the '
    + 'right glass and breath bubbles through it. Kabir looks through his lens. The question appears: '
    + 'Why does lime feel slippery and breath turn sour?';
  static OPEN = opener({
    backdrop: '../../media/L03-07-04/open-bg.jpg',
    question: 'Why does lime feel slippery and breath turn sour?',
    duration: 10,
    camera: [[0,672,384,1],[1,690,448,1.35],[6.5,690,448,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...vessel('lime', [LX, S], { w: W, h: H, level: LV, tone: 'water' }),
      milky,
      ...pour('lime-pour', [LX - 14, S - 282], [LX - 10, S - 140], { on: [[1.5, 2.8]], tone: 'lite', n: 18 }),
      scoop,
      ...vessel('breath', [RX, S], { w: W, h: H, level: LV, tone: 'water' }),
      ...bubbles([RX + 22, S - 24], { t0: 3.0, dur: 4, n: 30, w: 30, rise: 120 }),
      straw,
      ...ring([RX, S - 100], { t0: 3.3, r: 110, tone: 'gold' }),
      ...cast('kabir-lens', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
