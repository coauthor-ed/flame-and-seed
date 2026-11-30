// hand-tuned (P-105-07): the band marks, the nudging arrows and the sugar used up in play are drawn here
/**
 * SteadySugarOpener - lesson 07-01-03 opener (motif: level-band). A tall jar of golden liquid stands on
 * the verandah with two marks on its side. A meal pours in and the level rises to the top mark, where a
 * gold arrow pushes it back. Play uses sugar up and the level falls to the bottom mark, where an arrow
 * pushes it up again. It always stays between the marks.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, vessel, pour, ball, kv } from '../shared/OpenerKit.js';

const SY = 540, X = 672, W = 150, H = 230, IN = H - 18;
const LV = [[0, 0.5], [1.0, 0.5], [1.9, 0.69], [2.5, 0.6], [3.5, 0.31], [4.2, 0.42], [5.2, 0.5]];
const markY = (f) => SY - 6 - IN * f;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function arrow(ctx, tones, x, y, dir, a) {
  if (a <= 0.01) return;
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * a; ctx.fillStyle = tones.gold; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - dir * 34); ctx.lineTo(x + 9, y - dir * 34); ctx.lineTo(x + 9, y - dir * 4);
  ctx.lineTo(x + 22, y - dir * 4); ctx.lineTo(x, y + dir * 22); ctx.lineTo(x - 22, y - dir * 4); ctx.lineTo(x - 9, y - dir * 4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.globalAlpha = A;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.2) / 0.4);
  // the two marks of the band, each glowing while its arrow works
  [[0.7, 1.7, 2.6], [0.3, 3.3, 4.2]].forEach(([f, a0, a1]) => {
    const y = markY(f), on = cl((t - a0) / 0.2) * (1 - cl((t - a1) / 0.3));
    ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 6 + 4 * on; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(X - W / 2 - 34, y); ctx.lineTo(X + W / 2 + 34, y); ctx.stroke();
  });
  ctx.globalAlpha = A;
  // the arrows: down at the top mark, up at the bottom mark
  const top = cl((t - 1.7) / 0.2) * (1 - cl((t - 2.6) / 0.3));
  const low = cl((t - 3.3) / 0.2) * (1 - cl((t - 4.2) / 0.3));
  arrow(ctx, tones, X + W / 2 + 70, markY(0.7) - 30 + 10 * sm(cl((t - 1.7) / 0.6)), 1, top);
  arrow(ctx, tones, X + W / 2 + 70, markY(0.3) + 30 - 10 * sm(cl((t - 3.3) / 0.6)), -1, low);
  // play uses sugar up: beads leave the top of the liquid between 2.6 and 3.4 s
  const lvl = kv(LV, t);
  for (let i = 0; i < 7; i++) {
    const t0 = 2.6 + i * 0.12, u = cl((t - t0) / 0.8);
    if (u <= 0 || u >= 1) continue;
    const x = lerp(X - 30 + i * 10, X - 300 + i * 18, sm(u)), y = lerp(markY(lvl), 300 + i * 8, sm(u));
    ball(ctx, tones, x, y, 8, 'gold', 1 - u * u);
  }
} };

export class SteadySugarOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A tall jar of golden liquid stands on the verandah with two marks '
    + 'on its side. A meal pours in and the level rises to the top mark, where a gold arrow pushes it '
    + 'back down. Play uses sugar up and the level falls to the bottom mark, where an arrow pushes it '
    + 'up again. It always stays between the marks. Ajji watches. The question appears: How does the '
    + 'body keep sugar in a band?';
  static OPEN = opener({
    backdrop: '../../media/L01-05-03/open-bg.jpg',
    question: 'How does the body keep sugar in a band?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 418, 1.25], [6.5, 672, 423, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...vessel('blood', [X, SY], { w: W, h: H, level: LV, tone: 'gold' }),
      ...pour('meal', [X, 250], [X, 330], { on: [[1.0, 1.7]], tone: 'gold', n: 12 }),
      film,
      ...ring([X, 420], { t0: 5.8, r: 190, tone: 'gold' }),
      ...cast('ajji-stand-watch', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
