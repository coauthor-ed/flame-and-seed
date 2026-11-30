// hand-tuned (P-105-06): the gut cell, the needle, the swapped nucleus and the dividing egg are drawn here
/**
 * GurdonOpener - lesson 06-06-01 opener (motif: nucleus-swap). A large egg rests on the pond ledge,
 * a dark centre in it. A glass needle lifts the centre out and away. The needle then takes the gold
 * centre from a small gut cell beside it and puts it into the egg. The egg splits into two cells, each with a gold centre.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, cells, ring, rod } from '../shared/OpenerKit.js';

const SY = 440, EX = 700, ER = 100, EY = SY - ER + 4;   // the middle of the ledge top (its back edge is at 410)
const GX = 470, GY = SY - 34;                              // the gut cell
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const SPLIT = [4.4];

// the needle tip's path: [t, x, y]
const PATH = [[0.3, 900, 120], [0.9, EX, EY], [1.4, 960, 90], [1.9, GX + 20, GY - 70], [2.3, GX, GY], [2.8, GX + 40, GY - 120], [3.4, EX, EY], [3.9, 940, 110]];
function tip(t) {
  if (t <= PATH[0][0]) return [PATH[0][1], PATH[0][2]];
  for (let i = 1; i < PATH.length; i++) {
    const [t1, x1, y1] = PATH[i], [t0, x0, y0] = PATH[i - 1];
    if (t <= t1) { const u = sm((t - t0) / (t1 - t0)); return [lerp(x0, x1, u), lerp(y0, y1, u)]; }
  }
  const L = PATH[PATH.length - 1]; return [L[1], L[2]];
}

const front = { id: 'front', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the gut cell: a long green cell with a gold centre (taken at 2.3)
  const ga = cl((t - 0.2) / 0.4);
  ctx.globalAlpha = A * ga; ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.ellipse(GX, GY, 62, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.leaf; ctx.beginPath(); ctx.ellipse(GX, GY, 57, 29, 0, 0, Math.PI * 2); ctx.fill();
  const [nx, ny] = tip(t);
  // the egg's own centre: in the egg, then carried out on the needle, then gone
  const own = t < 0.9 ? [EX, EY] : [nx, ny];
  const oa = cl((t - 0.2) / 0.4) * (1 - cl((t - 1.2) / 0.3));
  ctx.globalAlpha = A * oa; ctx.fillStyle = tones.warm; ctx.beginPath(); ctx.arc(own[0], own[1], 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
  // the gut cell's gold centre: in the cell, then on the needle, then in the egg until it splits
  const gc = t < 2.3 ? [GX, GY] : t < 3.4 ? [nx, ny] : [EX, EY];
  const gr = t < 3.4 ? 15 : lerp(15, 24, sm(cl((t - 3.4) / 0.6)));
  ctx.globalAlpha = A * ga * (1 - cl((t - SPLIT[0] + 0.2) / 0.3)); ctx.fillStyle = tones.gold;
  ctx.beginPath(); ctx.arc(gc[0], gc[1], gr, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
  // after the split: a gold centre in every cell
  const a2 = cl((t - SPLIT[0] - 1.0) / 0.4);
  if (a2 > 0) {
    const span = (ER / Math.SQRT2) * 2.3;
    for (const c of [-0.5, 0.5]) {
      ctx.globalAlpha = A * a2; ctx.fillStyle = tones.gold;
      ctx.beginPath(); ctx.arc(EX + c * span, EY, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
    }
  }
  // the needle
  const na = cl((t - 0.2) / 0.3) * (1 - cl((t - 3.9) / 0.4));
  rod(ctx, tones, nx, ny, nx + 140, ny - 170, 8, 'glass', na);
  ctx.globalAlpha = A;
} };

export class GurdonOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A large pale egg rests on the pond ledge, a dark centre inside it. A '
    + 'glass needle lifts the centre out and away. The needle then takes the gold centre out of a small '
    + 'green gut cell beside it and puts it into the egg. The egg splits into two cells, each with a gold centre. Ajji '
    + 'points. The question appears: Does a gut cell keep all its genes?';
  static OPEN = opener({
    backdrop: '../../media/L06-06-01/open-bg.jpg',
    question: 'Does a gut cell keep all its genes?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 340, 1.25], [6.5, 660, 344, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...cells([EX, EY], { r: ER, splits: SPLIT, threads: 0, tone: 'gold' }),
      front,
      ...ring([EX, EY], { t0: 5.8, r: 160, tone: 'gold' }),
      ...cast('ajji-point-explain', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
