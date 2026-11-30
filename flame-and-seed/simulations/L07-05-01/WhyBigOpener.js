// hand-tuned (P-105-07): the doubling heap, the signals between cells and the move into a patterned body
/**
 * WhyBigOpener - lesson 07-05-01 opener (motif: heap-to-body). On the stone platform one cell divides
 * again and again into a shapeless heap of sixteen, all alike. Gold signals pass between them. Then the
 * heap arranges itself into a neat body: an outer layer of green cells round a core of orange ones.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, hz } from '../shared/OpenerKit.js';

const SY = 575, CX = 672, R = 22;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const ROWS = [[-110, -66, -22, 22, 66, 110], [-88, -44, 0, 44, 88], [-44, 0, 44], [-22, 22]];
const HEAP = ROWS.flatMap((xs, r) => xs.map((x, i) => [CX + x + (hz(r * 7 + i, 3) - 0.5) * 10, SY - R - r * 37 + (hz(r * 7 + i, 4) - 0.5) * 6]))
  .sort((a, b) => Math.hypot(a[0] - CX, (a[1] - SY) * 1.6) - Math.hypot(b[0] - CX, (b[1] - SY) * 1.6));
const BY = SY - 92;
const BODY = [
  ...Array.from({ length: 10 }, (_, k) => [CX + Math.cos(k * Math.PI / 5) * 160, BY + Math.sin(k * Math.PI / 5) * 66]),
  [CX - 66, BY - 21], [CX, BY - 21], [CX + 66, BY - 21], [CX - 66, BY + 21], [CX, BY + 21], [CX + 66, BY + 21],
];
// sort the body places by x so cells move to places near them
const ORDER = HEAP.map((p, k) => k).sort((a, b) => HEAP[a][0] - HEAP[b][0]);
const SLOT = (() => { const bs = BODY.map((p, k) => k).sort((a, b) => BODY[a][0] - BODY[b][0]); const s = []; ORDER.forEach((h, i) => { s[h] = bs[i]; }); return s; })();
const born = (k) => (k === 0 ? 0.4 : 0.4 + 0.7 * (Math.floor(Math.log2(k)) + 1));
const parent = (k) => k - (1 << Math.floor(Math.log2(k)));
const SIGNALS = Array.from({ length: 7 }, (_, i) => [Math.floor(hz(i, 9) * 16), Math.floor(hz(i, 10) * 16), 3.5 + i * 0.12]);

function where(k, t) {
  if (k > 0 && t < born(k) + 0.45) {
    const u = sm(cl((t - born(k)) / 0.45));
    const p = where(parent(k), born(k));
    return [lerp(p[0], HEAP[k][0], u), lerp(p[1], HEAP[k][1], u)];
  }
  const u = sm(cl((t - 4.2 - k * 0.02) / 1.0));
  const b = BODY[SLOT[k]];
  return [lerp(HEAP[k][0], b[0], u), lerp(HEAP[k][1], b[1], u) - Math.sin(Math.PI * u) * 30];
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  for (let k = 15; k >= 0; k--) {
    if (t < born(k)) continue;
    const [x, y] = where(k, t), a = cl((t - born(k)) / 0.2);
    const core = SLOT[k] >= 10 ? sm(cl((t - 4.4) / 0.8)) : 0;
    ctx.globalAlpha = A * a * 0.45; ctx.fillStyle = tones.leaf;
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    if (core > 0) { ctx.globalAlpha = A * a * core; ctx.fillStyle = tones.warm; ctx.fill(); }
    ctx.globalAlpha = A * a; ctx.strokeStyle = core > 0.5 ? tones.warm : tones.leaf; ctx.lineWidth = 4; ctx.stroke();
  }
  // gold signals pass between the cells
  for (const [i, j, t0] of SIGNALS) {
    const u = cl((t - t0) / 0.4);
    if (u <= 0 || u >= 1 || i === j) continue;
    const p = where(i, t), q = where(j, t);
    ctx.globalAlpha = A * Math.sin(Math.PI * u); ctx.fillStyle = tones.gold;
    ctx.beginPath(); ctx.arc(lerp(p[0], q[0], u), lerp(p[1], q[1], u), 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class WhyBigOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the stone platform one cell divides again and again into a '
    + 'shapeless heap of sixteen, all alike. Gold signals pass between them. Then the heap arranges itself '
    + 'into a neat body: an outer layer of green cells round a core of orange ones. Kabir shrugs. The '
    + 'question appears: What turns a heap of cells into a body?';
  static OPEN = opener({
    backdrop: '../../media/L03-05-04/open-bg.jpg',
    question: 'What turns a heap of cells into a body?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 453, 1.25], [6.5, 690, 458, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([CX, BY], { t0: 5.8, r: 230, tone: 'leaf' }),
      ...cast('kabir-shrug', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
