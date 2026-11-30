// hand-tuned (P-105-04): the three dishes and what is in them are drawn here, on the round table
/**
 * LedgerOpener - lesson 04-08-06 opener (motif: three-dishes). Under a hanging lamp, three small
 * dishes sit in a row on a round table: one of oil, one of dry seeds, one of boiled seeds that
 * still steam. A ring lights over each dish in turn.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, steam, hz } from '../shared/OpenerKit.js';

const S = 618, XS = [540, 710, 880], RW = 70, RIM = S - 40;
const cl = (v) => Math.max(0, Math.min(1, v));

function seedAt(ctx, tones, x, y, rx, ry, rot, tone) {
  ctx.fillStyle = tone; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

const dishes = { id: 'dishes', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  XS.forEach((x, d) => {
    const a = cl((t - 0.4 - d * 0.25) / 0.4);
    if (a <= 0) return;
    ctx.globalAlpha = A * a;
    // shadow and body of the dish
    ctx.globalAlpha = A * a * 0.3; ctx.fillStyle = tones.dark;
    ctx.beginPath(); ctx.ellipse(x, S - 2, RW, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * a; ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - RW, RIM); ctx.bezierCurveTo(x - RW + 8, S, x + RW - 8, S, x + RW, RIM);
    ctx.ellipse(x, RIM, RW, 14, 0, 0, Math.PI, true); ctx.closePath(); ctx.fill(); ctx.stroke();
    // what is in it
    ctx.fillStyle = d === 0 ? tones.gold : tones.seed;
    ctx.beginPath(); ctx.ellipse(x, RIM, RW - 6, 10, 0, 0, Math.PI * 2); ctx.fill();
    if (d === 0) {
      ctx.globalAlpha = A * a * 0.6; ctx.fillStyle = tones.lite;
      ctx.beginPath(); ctx.ellipse(x - 20, RIM - 2, 18, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = A * a;
    } else {
      const big = d === 2;
      for (let i = 0; i < 9; i++) {
        const sx = x + (hz(i, d) - 0.5) * (RW * 1.4), sy = RIM - 4 - hz(i, d + 3) * 12 - (Math.abs(sx - x) < 30 ? 8 : 0);
        seedAt(ctx, tones, sx, sy, big ? 15 : 11, big ? 10 : 7, (hz(i, d + 7) - 0.5) * 1.2, big ? tones.warm : tones.seed);
      }
    }
    // the front lip, over the contents
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, RIM, RW, 14, 0, 0, Math.PI, false); ctx.stroke();
  });
  ctx.globalAlpha = A;
} };

export class LedgerOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Under a hanging lamp, three small dishes sit in a row on a round table: '
    + 'one of oil, one of dry seeds, and one of boiled seeds that still steam. A ring lights over each dish '
    + 'in turn. Ajji watches. The question appears: What molecules fill oil, a seed, a boiled seed?';
  static OPEN = opener({
    backdrop: '../../media/L04-08-06/open-bg.jpg',
    question: 'What molecules fill oil, a seed, a boiled seed?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 710, 440, 1.2], [6.5, 710, 444, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      dishes,
      ...steam([XS[2], RIM - 14], { t0: 1.0, t1: 10, n: 4, rise: 110, w: 100, a: 0.4 }),
      ...ring([XS[0], RIM - 6], { t0: 2.0, r: 90, tone: 'gold' }),
      ...ring([XS[1], RIM - 6], { t0: 3.4, r: 90, tone: 'leaf' }),
      ...ring([XS[2], RIM - 6], { t0: 4.8, r: 90, tone: 'warm' }),
      ...cast('ajji-stand-watch', 'left', { t: 5.2, h: 0.43 }),
    ],
  });
}
