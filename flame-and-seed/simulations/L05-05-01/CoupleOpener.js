// hand-tuned (P-105-05): the coins and the stone ride the pans (panAt)
/**
 * CoupleOpener - lesson 05-05-01 opener (motif: seesaw). A beam balance stands on the ledge, a
 * stone on its right pan holding it down. Coins drop one by one into the left pan; it falls, and
 * the stone on the right is lifted up.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, weigh, panAt } from '../shared/OpenerKit.js';

const SY = 650, BX = 700;
const DROPS = [1.0, 1.35, 1.7, 2.05, 2.4, 2.75, 3.1];
const cl = (v) => Math.max(0, Math.min(1, v));
const W = { w: 420, left: DROPS.map((t, i) => [t + 0.35, i + 1]), right: 3.2, full: 6 };
W.left.unshift([0.9, 0]);

const loads = { id: 'loads', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const [lx, ly] = panAt([BX, SY], W, -1, t), [rx, ry] = panAt([BX, SY], W, 1, t);
  // the stone on the right pan
  ctx.fillStyle = tones.seed;
  ctx.beginPath(); ctx.ellipse(rx, ry - 30, 52, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * 0.4; ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.ellipse(rx - 16, ry - 44, 16, 8, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
  // coins: each falls into the left pan and stays there in a heap
  DROPS.forEach((t0, i) => {
    const u = cl((t - t0) / 0.35);
    if (t < t0 - 0.1) return;
    const hx = lx + ((i % 4) - 1.5) * 26 + (i > 3 ? 13 : 0), hy = ly - 10 - (i > 3 ? 14 : 0);
    const y = hy - (1 - u * u) * 240;
    ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.45;
    ctx.beginPath(); ctx.ellipse(hx, y + 3, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A; ctx.fillStyle = tones.gold;
    ctx.beginPath(); ctx.ellipse(hx, y, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = A;
} };

export class CoupleOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A beam balance stands on the ledge, a heavy stone on its right pan '
    + 'holding that side down. Gold coins drop one by one into the left pan. The left pan falls, '
    + 'and the stone on the right pan is lifted up. Kabir works with busy hands. The question '
    + 'appears: What joins a falling reaction to a rising one?';
  static OPEN = opener({
    backdrop: '../../media/L04-08-05/open-bg.jpg',
    question: 'What joins a falling reaction to a rising one?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 440, 1.25], [6.5, 700, 444, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...weigh([BX, SY], { ...W, coins: false }),
      loads,
      ...ring([BX + 200, SY - 200], { t0: 5.6, r: 100, tone: 'gold' }),
      ...cast('kabir-hands-busy', 'left', { t: 4.6, h: 0.43 }),
    ],
  });
}
