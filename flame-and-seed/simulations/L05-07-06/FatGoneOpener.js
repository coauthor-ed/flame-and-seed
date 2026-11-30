// hand-tuned (P-105-05 part 2): the lumps and weights ride the pans (panAt); the puffs are drawn here
/**
 * FatGoneOpener - lesson 05-07-06 opener (motif: lighter-pan). A heap of pale lumps on the left pan
 * of a balance weighs the same as the weights on the right. The lumps shrink away one by one; with
 * each, a grey puff and a few small drops rise into the air. The left pan swings up, nearly empty.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, weigh, panAt } from '../shared/OpenerKit.js';

const SY = 490, BX = 640;
const cl = (v) => Math.max(0, Math.min(1, v));
const GONE = [2.4, 2.9, 3.4, 3.9, 4.4];                  // lump i shrinks away at GONE[i]
const W = { w: 400, left: [[0.5, 6], [2.4, 6], [4.8, 1]], right: 6, full: 6 };
const LUMPS = [[-46, 0, 26], [0, 0, 28], [44, 0, 25], [-24, -26, 24], [22, -26, 24], [0, -48, 22]];

const loads = { id: 'loads', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const [lx, ly] = panAt([BX, SY], W, -1, t), [rx, ry] = panAt([BX, SY], W, 1, t);
  // the weights on the right pan: three stacked blocks
  for (let i = 0; i < 3; i++) {
    const w = 90 - i * 18;
    ctx.fillStyle = tones.glass; ctx.fillRect(rx - w / 2, ry - 16 - 28 * (i + 1) + 16, w, 26);
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.strokeRect(rx - w / 2, ry - 16 - 28 * (i + 1) + 16, w, 26);
  }
  // the lumps on the left pan; five of them shrink away, the top one goes first
  LUMPS.forEach(([dx, dy, r], i) => {
    const k = 5 - i, g = k < GONE.length ? 1 - cl((t - GONE[k]) / 0.45) : 1;
    if (g <= 0) return;
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.warm; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(lx + dx, ly - r * g + dy, r * g, r * 0.85 * g, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });
  // with each lump, a grey puff (rising, widening) and three small water drops float up
  GONE.forEach((t0, k) => {
    const v = cl((t - t0) / 2.0);
    if (t < t0 || v >= 1) return;
    const [dx, dy] = LUMPS[5 - k], x = lx + dx, y = ly - 30 + dy - 220 * v;
    ctx.globalAlpha = A * 0.7 * (1 - v); ctx.fillStyle = tones.smoke;
    for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(x + (j - 1) * 14 * (1 + v), y - (j === 1 ? 8 : 0), 12 + 10 * v, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = tones.water;
    for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(x + 40 + j * 12, y + 30 - j * 16 - 40 * v, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = A;
  });
  ctx.globalAlpha = A;
} };

export class FatGoneOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A heap of pale lumps sits on the left pan of a balance, level with '
    + 'the weights on the right pan. One by one the lumps shrink away, and with each a grey puff and '
    + 'a few small drops of water rise into the air. The left pan swings up, nearly empty. Kabir '
    + 'shrugs. The question appears: Where did the ten kilograms of fat go?';
  static OPEN = opener({
    backdrop: '../../media/L03-02-01/open-bg.jpg',
    question: 'Where did the ten kilograms of fat go?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 670, 360, 1.2], [6.5, 670, 364, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...weigh([BX, SY], { ...W, coins: false, tone: 'gold' }),
      loads,
      ...ring([BX - 200, SY - 260], { t0: 5.8, r: 130, tone: 'lite' }),
      ...cast('kabir-shrug', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
