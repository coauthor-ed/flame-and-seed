// hand-tuned (P-105-05 part 2): the poles, shelves, bucket, sparks and the bead are drawn here
/**
 * TwoLiftsOpener - lesson 05-09-03 opener (motif: two-lifts). On the roof at sunset a gold bead
 * waits on the parapet. A spark from the setting sun lifts it to the top of a tall pole. It drops
 * down three small shelves, and at the bottom a second spark lifts it again, higher still, into a
 * bucket on the tallest pole.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball } from '../shared/OpenerKit.js';

const SY = 470, SUN = [330, 392];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
// the bead's stops: parapet, top of pole 1, three shelves down, top of pole 2 (the bucket)
const STOPS = [[480, SY], [540, 300], [610, 334], [680, 368], [750, 402], [870, 250]];
const TIMES = [2.2, 2.6, 3.0, 3.4, 4.8];              // it arrives at stop i + 1 at TIMES[i]
const LIFT = [0, 4];                                   // moves that are lifts (a spark, a long rise)
const SPARK = [1.0, 3.6];

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // poles and shelves, standing on the parapet
  const pole = (x, top) => { ctx.fillStyle = tones.glass; ctx.fillRect(x - 5, top, 10, SY - top); ctx.fillRect(x - 24, SY - 6, 48, 6); };
  pole(540, 300); pole(870, 284);
  for (let i = 0; i < 4; i++) {
    const [x, y] = STOPS[1 + i];
    ctx.fillStyle = i ? tones.warm : tones.gold; ctx.fillRect(x - 34, y, 68, 12);
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.strokeRect(x - 34, y, 68, 12);
    if (i) { ctx.fillStyle = tones.glass; ctx.fillRect(x - 3, y + 12, 6, SY - y - 12); }
  }
  // the bucket on the tall pole
  const [bx, by] = STOPS[5];
  ctx.fillStyle = tones.water;
  ctx.beginPath(); ctx.moveTo(bx - 44, by - 46); ctx.lineTo(bx + 44, by - 46); ctx.lineTo(bx + 32, by + 34); ctx.lineTo(bx - 32, by + 34); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
  // the sparks from the sun: a bright streak that hits the bead
  SPARK.forEach((t0, k) => {
    const u = cl((t - t0) / 0.6), [tx, ty] = STOPS[k ? 4 : 0];
    if (u <= 0 || t > t0 + 1.0) return;
    const hx = SUN[0] + (tx - SUN[0]) * u, hy = SUN[1] + (ty - 14 - SUN[1]) * u;
    ctx.globalAlpha = A * (1 - cl((t - t0 - 0.6) / 0.4)); ctx.strokeStyle = tones.gold; ctx.lineCap = 'round';
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(SUN[0] + (tx - SUN[0]) * Math.max(0, u - 0.35), SUN[1] + (ty - 14 - SUN[1]) * Math.max(0, u - 0.35)); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.arc(hx, hy, 7, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = A;
  // the bead
  let x, y;
  const starts = [SPARK[0] + 0.6, ...TIMES.slice(0, 3), SPARK[1] + 0.6];
  let i = 0; while (i < TIMES.length && t >= TIMES[i]) i++;
  if (i >= TIMES.length) [x, y] = STOPS[5];
  else {
    const t0 = starts[i], t1 = TIMES[i], u = cl((t - t0) / (t1 - t0));
    const [x0, y0] = STOPS[i], [x1, y1] = STOPS[i + 1];
    if (LIFT.includes(i)) { const e = sm(u); x = x0 + (x1 - x0) * e; y = y0 + (y1 - y0) * e; }
    else { x = x0 + (x1 - x0) * u; y = y0 + (y1 - y0) * u * u - Math.sin(Math.PI * u) * 18; }
  }
  // a halo while it is lifted
  const lifted = (t > SPARK[0] + 0.5 && t < TIMES[0] + 0.2) || (t > SPARK[1] + 0.5 && t < TIMES[4] + 0.2);
  if (lifted) { ctx.globalAlpha = A * 0.45; ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(x, y - 14, 26, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = A; }
  ball(ctx, tones, x, y - 14, 13, 'gold', cl((t - 0.4) / 0.4));
  // the bucket's front, so the bead sits inside it at the end
  ctx.globalAlpha = A * cl((t - TIMES[4] + 0.1) / 0.2);
  ctx.fillStyle = tones.water;
  ctx.beginPath(); ctx.moveTo(bx - 38, by - 2); ctx.lineTo(bx + 38, by - 2); ctx.lineTo(bx + 32, by + 34); ctx.lineTo(bx - 32, by + 34); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
  ctx.globalAlpha = A;
} };

export class TwoLiftsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the roof at sunset a gold bead waits on the parapet. A spark '
    + 'from the setting sun lifts it to the top of a tall pole. It drops down three small shelves, '
    + 'and at the bottom a second spark lifts it again, higher still, into a bucket on the tallest '
    + 'pole. Kabir cups his hands. The question appears: Why does the electron need two lifts?';
  static OPEN = opener({
    backdrop: '../../media/L05-09-03/open-bg.jpg',
    question: 'Why does the electron need two lifts?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 360, 1.2], [6.5, 640, 364, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([STOPS[5][0], STOPS[5][1] - 10], { t0: 5.8, r: 80, tone: 'gold' }),
      ...cast('kabir-hands-cupped', 'right', { t: 4.8, h: 0.42 }),
    ],
  });
}
