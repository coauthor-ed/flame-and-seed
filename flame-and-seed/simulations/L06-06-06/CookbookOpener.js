// hand-tuned (P-105-06): the cookbook, the two seeds and the live seed's split are drawn here
/**
 * CookbookOpener - lesson 06-06-06 opener (motif: book-vs-seed). On the sill at dusk, by a lit diya: a
 * cookbook, a boiled seed and a live seed. The cookbook's pages flutter in the draught but nothing
 * else happens to it; the boiled seed stays as it is. The live seed swells, splits, and a sprout grows
 * up out of it.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, flame, prop, ring } from '../shared/OpenerKit.js';

const SY = 604, BKX = 560, S1 = 700, S2 = 820;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

function seed(ctx, tones, A, x, tone, swell, split) {
  const rx = 22 * (1 + 0.25 * swell), ry = 15 * (1 + 0.25 * swell);
  ctx.globalAlpha = A * 0.3; ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.ellipse(x, SY - 2, rx + 4, 5, 0, 0, Math.PI * 2); ctx.fill();
  for (const s of split > 0 ? [-1, 1] : [0]) {
    ctx.save(); ctx.translate(x + s * split * 10, SY - ry); ctx.rotate(s * split * 0.5);
    ctx.globalAlpha = A; ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.ellipse(0, 0, rx + 3, ry + 3, 0, s < 0 ? Math.PI / 2 : -Math.PI / 2, s < 0 ? Math.PI * 1.5 : Math.PI / 2, false); ctx.fill();
    if (!s) { ctx.beginPath(); ctx.ellipse(0, 0, rx + 3, ry + 3, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = tones[tone];
    ctx.beginPath(); if (s) ctx.ellipse(0, 0, rx, ry, 0, s < 0 ? Math.PI / 2 : -Math.PI / 2, s < 0 ? Math.PI * 1.5 : Math.PI / 2, false); else ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = A;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, a = cl((t - 0.1) / 0.4);
  // the cookbook: a closed cover with a page edge; one page lifts in the draught and falls back
  ctx.globalAlpha = A * a * 0.3; ctx.fillStyle = tones.dark; ctx.fillRect(BKX - 76, SY - 6, 156, 8);
  ctx.globalAlpha = A * a; ctx.fillStyle = tones.dark; ctx.fillRect(BKX - 76, SY - 46, 152, 46);
  ctx.fillStyle = tones.lite; ctx.fillRect(BKX - 70, SY - 40, 144, 22);
  ctx.fillStyle = tones.warm; ctx.fillRect(BKX - 72, SY - 20, 146, 16); ctx.fillRect(BKX - 72, SY - 46, 146, 8);
  const flap = Math.sin(Math.PI * cl((t - 3.2) / 1.2)) * 0.9;
  if (flap > 0.01) {
    ctx.save(); ctx.translate(BKX - 70, SY - 40); ctx.rotate(-flap);
    ctx.fillStyle = tones.lite; ctx.fillRect(0, -2, 140, 4); ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.strokeRect(0, -2, 140, 4);
    ctx.restore();
  }
  // the seeds
  const swell = sm(cl((t - 1.4) / 1.0)), split = sm(cl((t - 2.4) / 0.6));
  seed(ctx, tones, A * a, S1, 'seed', 0, 0);
  seed(ctx, tones, A * a, S2, 'leaf', swell, split);
  ctx.globalAlpha = A;
} };

export class CookbookOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the window sill at dusk, by a lit diya, sit a cookbook, a boiled '
    + 'seed and a live seed. A page of the cookbook lifts in the draught and falls back; nothing else '
    + 'happens to it, and the boiled seed stays as it is. The live seed swells, splits, and a sprout grows '
    + 'up out of it. Ajji points. The question appears: Is a cookbook alive by our Ledger?';
  static OPEN = opener({
    backdrop: '../../media/L04-03-03/open-bg.jpg',
    question: 'Is a cookbook alive by our Ledger?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 461, 1.25], [6.5, 660, 461, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.2]],
    layers: [
      ...flame([410, SY], { t0: 0.4, h: 84 }),
      film,
      ...prop('prop-moong-sprout', [S2, SY - 10], { h: 150, alpha: [[2.6, 0], [3.4, 1]], scale: [[2.6, 0.4], [3.6, 1]] }),
      ...ring([680, SY - 50], { t0: 5.8, r: 190, tone: 'warm' }),
      ...cast('ajji-point-explain', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
