// hand-tuned (P-105-03): the spoon of soda, the fizz, the sour tint fading out of the water
/**
 * StopDropOpener - lesson 03-07-03 opener (motif: stir-calm). A glass of sour, cloudy-yellow water
 * stands on a low table. A spoon of baking soda tips in; the glass fizzes hard, then goes calm and
 * clear.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, bubbles, cast, foam, kv, pour, ring, vessel } from '../shared/OpenerKit.js';

const S = 580, X = 700, W = 150, H = 200, LV = 0.7;
const sour = { id: 'sour', kind: 'draw', at: [X, S], draw(ctx, { t, tones }) {
  const a = kv([[2.6, 1], [4.6, 0]], t);
  if (a <= 0) return;
  ctx.globalAlpha *= a * 0.9; ctx.fillStyle = tones.warm;
  ctx.fillRect(-W / 2 + 6, -6 - (H - 18) * LV, W - 12, (H - 18) * LV);
} };
const spoon = { id: 'spoon', kind: 'draw', at: [X + 30, S - 300], draw(ctx, { t, tones }) {
  const a = kv([[1.0, 0], [1.2, 1], [2.8, 1], [3.1, 0]], t);
  if (a <= 0) return;
  ctx.globalAlpha *= a; ctx.rotate(kv([[1.2, 0], [1.5, -0.6]], t));
  ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(-30, 0, 34, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.ellipse(-30, -4, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 9; ctx.strokeStyle = tones.glass; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(120, -10); ctx.stroke();
} };

export class StopDropOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A glass of sour, cloudy-yellow water stands on a low table in the evening. '
    + 'A spoon of baking soda tips in. The glass fizzes hard, then the bubbles die down and the water '
    + 'goes calm and clear. Kabir looks glum. The question appears: Where did the acid go?';
  static OPEN = opener({
    backdrop: '../../media/L03-07-03/open-bg.jpg',
    question: 'Where did the acid go?',
    duration: 10,
    camera: [[0,672,384,1],[1,700,468,1.35],[6.5,700,468,1.35],[8,672,384,1]],
    night: [[0,0.2]],
    layers: [
      ...vessel('glass', [X, S], { w: W, h: H, level: LV, tone: 'water' }),
      sour,
      ...pour('soda', [X + 6, S - 272], [X - 4, S - 140], { on: [[1.5, 2.5]], tone: 'lite' }),
      ...bubbles([X, S - 12], { t0: 2.0, dur: 2.2, n: 44, w: W - 40, rise: 120 }),
      ...foam([X, S - 6 - (H - 18) * LV], { t0: 2.1, grow: 0.6, w: W - 20, up: 18, n: 16, fade: 3.6 }),
      spoon,
      ...ring([X, S - 90], { t0: 4.7, r: 110, tone: 'gold' }),
      ...cast('kabir-glum', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
