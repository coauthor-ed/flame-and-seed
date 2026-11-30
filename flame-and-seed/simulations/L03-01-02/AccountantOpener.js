// hand-tuned (P-105-03): the molecules on the pans and the missing-oxygen ghost are drawn here
/**
 * AccountantOpener - lesson 03-01-02 opener (motif: count-level). Two oxygens go on one pan, one
 * comes out on the other, and the beam will not tip.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, panAt, ring, weigh } from '../shared/OpenerKit.js';

const AT = [810, 600];
const BAL = { w: 360, left: [[1.2, 0], [1.7, 1.2], [2.3, -0.6], [2.9, 0.2], [3.4, 0]], right: 0, full: 6 };
const ball = (ctx, tones, x, y, r, tone) => {
  ctx.fillStyle = tones[tone]; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= 0.5;
};
const atoms = { id: 'atoms', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const [lx, ly] = panAt(AT, BAL, -1, t), [rx, ry] = panAt(AT, BAL, 1, t);
  // left pan: O=O and H-H drop on at 0.8 / 1.1
  const d1 = kv([[0.6, -160], [1.2, 0, 'out']], t), d2 = kv([[0.9, -160], [1.5, 0, 'out']], t);
  ctx.globalAlpha = A * kv([[0.6, 0], [0.8, 1]], t);
  ball(ctx, tones, lx - 30, ly - 22 + d1, 21, 'flame'); ball(ctx, tones, lx - 2, ly - 22 + d1, 21, 'flame');
  ctx.globalAlpha = A * kv([[0.9, 0], [1.1, 1]], t);
  ball(ctx, tones, lx + 34, ly - 14 + d2, 13, 'lite'); ball(ctx, tones, lx + 58, ly - 14 + d2, 13, 'lite');
  // right pan: H-O-H, one oxygen only
  const d3 = kv([[1.4, -160], [2.0, 0, 'out']], t);
  ctx.globalAlpha = A * kv([[1.4, 0], [1.6, 1]], t);
  ball(ctx, tones, rx - 28, ry - 30 + d3, 13, 'lite'); ball(ctx, tones, rx + 28, ry - 30 + d3, 13, 'lite');
  ball(ctx, tones, rx, ry - 24 + d3, 21, 'flame');
  // the count: the two left oxygens pulse, then a dashed ghost waits for the second one on the right
  const p = kv([[3.4, 0], [3.8, 1], [4.2, 0], [4.6, 1], [5.0, 0.6]], t);
  if (p > 0) {
    ctx.globalAlpha = A * p; ctx.strokeStyle = tones.gold; ctx.lineWidth = 5;
    for (const x of [lx - 30, lx - 2]) { ctx.beginPath(); ctx.arc(x, ly - 22, 28, 0, Math.PI * 2); ctx.stroke(); }
  }
  const g = kv([[4.4, 0], [5.0, 1]], t);
  if (g > 0) {
    ctx.globalAlpha = A * g; ctx.strokeStyle = tones.gold; ctx.lineWidth = 4; ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.arc(rx + 2, ry - 66, 21, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.globalAlpha = A;
} };

export class AccountantOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A beam balance stands on a table. Two hydrogens and two joined oxygens '
    + 'drop on the left pan; one water, with a single oxygen, drops on the right. The beam '
    + 'wobbles and settles level. The two left oxygens glow, and an empty dashed circle waits '
    + 'on the right pan. Kabir peers at it. The question appears: Where did the other oxygen go?';
  static OPEN = opener({
    backdrop: '../../media/L03-01-02/open-bg.jpg',
    question: 'Where did the other oxygen go?',
    duration: 10,
    camera: [[0,672,384,1],[1,790,450,1.35],[6.5,790,450,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...weigh(AT, { ...BAL, coins: false, tone: 'gold' }),
      atoms,
      ...ring([810, 410], { t0: 3.4, r: 230, tone: 'gold' }),
      ...cast('kabir-peer', 'left', { t: 4.5, h: 0.38 }),
    ],
  });
}
