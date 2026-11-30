// hand-tuned (P-105-06): the long thread, its spools, the coil and the small box are drawn here
/**
 * SpoolsOpener - lesson 06-01-03 opener (motif: wind-thread). A long warm thread lies across the
 * table beside a tiny box. It winds onto six small spools, the spools gather into a tight coil, and
 * the coil drops into the box. The lid closes.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 540, X0 = 380, X1 = 960, TY = SY - 10;
const BX = 1000, BW = 92;                                 // the box
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const N = 6, SEG = (X1 - X0) / N;
const WIND = (i) => 1.0 + i * 0.3;                         // spool i starts winding
const spoolX = (i) => X0 + SEG * (i + 0.5);
// the coil: the six spools stacked in a tight zig-zag above the box
const coilPt = (i) => [720 + (i % 2) * 44 - 22, SY - 40 - i * 30];

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const gather = sm(cl((t - 2.8) / 0.8));
  const drop = sm(cl((t - 4.0) / 0.8));
  const lid = sm(cl((t - 4.9) / 0.4));
  // box (open), behind the coil
  ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.25; ctx.fillRect(BX - BW / 2 - 2, SY - 6, BW + 6, 8);
  ctx.globalAlpha = A; ctx.fillStyle = tones.glass; ctx.fillRect(BX - BW / 2, SY - BW, BW, BW);
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.strokeRect(BX - BW / 2, SY - BW, BW, BW);
  // spool positions: on the table, then the coil, then into the box
  const P = [];
  for (let i = 0; i < N; i++) {
    const c = coilPt(i);
    let x = lerp(spoolX(i), c[0], gather), y = lerp(TY - 6, c[1], gather);
    const bx = BX + ((i % 2) - 0.5) * 30, by = SY - 18 - (i >> 1) * 22;
    x = lerp(x, bx, drop); y = lerp(y, by, drop) - Math.sin(Math.PI * drop) * 80;
    P.push([x, y]);
  }
  const sc = 1 - 0.55 * drop;
  // the loose thread: each segment shrinks toward its spool as it winds
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const w = sm(cl((t - WIND(i)) / 0.9));
    const half = (SEG / 2) * (1 - w);
    if (half < 1) continue;
    ctx.beginPath();
    for (let k = -1; k <= 1; k += 0.05) {
      const x = spoolX(i) + k * half;
      ctx.lineTo(x, TY + Math.sin(x * 0.06) * 5);
    }
    ctx.stroke();
  }
  // links between spools after winding: the thread still runs from one spool to the next
  for (let i = 0; i + 1 < N; i++) {
    const a = sm(cl((t - WIND(i + 1) - 0.6) / 0.4));
    if (a <= 0) continue;
    ctx.globalAlpha = A * a; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[i + 1][0], P[i + 1][1]); ctx.stroke();
  }
  ctx.globalAlpha = A;
  // spools: a lite bead with warm turns that thicken as it winds
  for (let i = 0; i < N; i++) {
    const w = sm(cl((t - WIND(i)) / 0.9));
    const r = (12 + 12 * w) * sc;
    const [x, y] = P[i];
    ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.3; ctx.beginPath(); ctx.arc(x, y + 3, r + 3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A; ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = tones.warm; ctx.lineWidth = 3;
    for (let k = 1; k <= Math.round(3 * w); k++) { ctx.beginPath(); ctx.arc(x, y, r * (0.35 + 0.2 * k), 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  }
  // lid: swings shut over the box
  const la = -Math.PI * 0.7 * (1 - lid);
  ctx.save(); ctx.translate(BX - BW / 2, SY - BW); ctx.rotate(la);
  ctx.fillStyle = tones.glass; ctx.fillRect(0, -8, BW + 4, 10);
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.strokeRect(0, -8, BW + 4, 10);
  ctx.restore();
  ctx.globalAlpha = A;
} };

export class SpoolsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A long warm thread lies across the table beside a tiny box. The '
    + 'thread winds onto six small spools, one after another. The spools gather into a tight coil, and '
    + 'the coil drops into the tiny box. The lid closes. Kabir works with busy hands. The question '
    + 'appears: How can two metres of thread fit a speck?';
  static OPEN = opener({
    backdrop: '../../media/L04-05-03/open-bg.jpg',
    question: 'How can two metres of thread fit a speck?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 428, 1.2], [6.5, 690, 432, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([BX, SY - 40], { t0: 5.8, r: 110, tone: 'gold' }),
      ...cast('kabir-hands-busy', 'left', { t: 4.6, h: 0.43 }),
    ],
  });
}
