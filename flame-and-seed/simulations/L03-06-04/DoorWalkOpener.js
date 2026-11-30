// hand-tuned (P-105-03): two rooms with a door, dots that hop through it, two count bars
/**
 * DoorWalkOpener - lesson 03-06-04 opener (motif: door-walk). Twenty dots start in the left room of
 * a two-room box. They wander through the door until the rooms hold ten each, and the count bars
 * go level. Dots keep crossing both ways after that, yet the bars stay level.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring } from '../shared/OpenerKit.js';

const S = 560, L0 = 440, MIDX = 680, R1 = 920, TOP = S - 110, HOP = 0.5;
// hops: [start time, dot, to side (0 left, 1 right)]
const EV = [];
for (let k = 0; k < 10; k++) EV.push([2.0 + 0.22 * k, k, 1]);
[[4.6, 3, 0], [4.75, 12, 1], [5.4, 15, 1], [5.55, 7, 0], [6.2, 0, 0], [6.35, 18, 1], [7.0, 12, 0], [7.15, 14, 1]]
  .forEach((e) => EV.push(e));
const slot = (i, side) => {
  const c = i % 5, r = Math.floor(i / 5);
  return [(side ? MIDX + 20 : L0 + 10) + 22 + c * 43, S - 18 - r * 22];
};
function where(i, t) {
  let side = 0, from = null, t0 = -1;
  for (const [te, d, to] of EV) if (d === i && te <= t) { from = side; side = to; t0 = te; }
  const jig = (q) => [q[0] + Math.sin(t * 2.3 + i * 1.7) * 4, q[1] + Math.cos(t * 1.9 + i) * 3];
  if (from == null || t - t0 >= HOP) return jig(slot(i, side));
  const u = (t - t0) / HOP, a = slot(i, from), b = slot(i, side), door = [MIDX, S - 26];
  const p = u < 0.5 ? [a, door, u * 2] : [door, b, u * 2 - 1];
  return [p[0][0] + (p[1][0] - p[0][0]) * p[2], p[0][1] + (p[1][1] - p[0][1]) * p[2] - Math.sin(p[2] * Math.PI) * 12];
}
const count = (t) => { let r = 0; for (let i = 0; i < 20; i++) if (where(i, t)[0] > MIDX) r++; return r; };
const box = { id: 'box', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.fillStyle = tones.lite; ctx.globalAlpha = A * 0.55; ctx.fillRect(L0, TOP, R1 - L0, S - TOP);
  ctx.globalAlpha = A; ctx.strokeStyle = tones.dark; ctx.lineWidth = 6; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(L0, TOP); ctx.lineTo(L0, S); ctx.lineTo(R1, S); ctx.lineTo(R1, TOP); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(MIDX, TOP); ctx.lineTo(MIDX, S - 52); ctx.stroke();   // the wall, with its door below
  for (let i = 0; i < 20; i++) {
    const [x, y] = where(i, t);
    ctx.fillStyle = tones.water; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
  }
  // the count bars, one over each room
  const r = count(t), sm = kv([[1.6, 0], [2.0, 1]], t);
  for (const [x, n] of [[(L0 + MIDX) / 2, 20 - r], [(MIDX + R1) / 2, r]]) {
    const h = n * 6.5 * sm;
    ctx.fillStyle = tones.gold; ctx.fillRect(x - 22, TOP - 16 - h, 44, h);
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.strokeRect(x - 22, TOP - 16 - h, 44, h);
  }
  ctx.globalAlpha = A * 0.4 * kv([[4.2, 0], [4.6, 1]], t); ctx.strokeStyle = tones.dark; ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(L0 + 20, TOP - 16 - 65); ctx.lineTo(R1 - 20, TOP - 16 - 65); ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = A;
} };

export class DoorWalkOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Twenty dots sit in the left room of a two-room box, with a gold bar over '
    + 'each room for its count. Dots wander through the door one by one until each room holds ten and '
    + 'the bars are level. Dots keep crossing both ways, but the bars stay level. Kabir counts on his '
    + 'fingers. The question appears: Have they stopped walking, or just evened out?';
  static OPEN = opener({
    backdrop: '../../media/L03-06-04/open-bg.jpg',
    question: 'Have they stopped walking, or just evened out?',
    duration: 10,
    camera: [[0,672,384,1],[1,700,448,1.35],[6.5,700,448,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      box,
      ...ring([MIDX, S - 30], { t0: 4.7, r: 80, tone: 'gold' }),
      ...cast('kabir-count-fingers', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
