// hand-tuned (P-105-08): red and white poured into a pink jar, then the pink poured back: no red or white returns
/**
 * PaintOpener - lesson 08-02-04 opener (motif: blend-paint). On the art table a jar of red paint and a
 * jar of white pour into a middle jar, which turns pink. Then the pink is poured back into the two side
 * jars. Both fill pink: the red and the white never come back.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 551, W = 116, H = 140, XL = 460, XM = 672, XR = 884;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function paint(ctx, tones, kind, x, y, w, h) {   // red = flame; white = lite; pink = lite washed with flame
  ctx.fillStyle = kind === 'red' ? tones.flame : tones.lite; ctx.fillRect(x, y, w, h);
  if (kind === 'pink') { ctx.globalAlpha *= 0.42; ctx.fillStyle = tones.flame; ctx.fillRect(x, y, w, h); ctx.globalAlpha /= 0.42; }
}
function jar(ctx, tones, x, level, kind) {
  const f = cl(level);
  if (f > 0.01) paint(ctx, tones, kind, x - W / 2 + 7, SY - 7 - (H - 20) * f, W - 14, (H - 20) * f);
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 6; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - W / 2, SY - H); ctx.lineTo(x - W / 2, SY); ctx.lineTo(x + W / 2, SY); ctx.lineTo(x + W / 2, SY - H); ctx.stroke();
  ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x - W / 2 - 6, SY - H); ctx.lineTo(x + W / 2 + 6, SY - H); ctx.stroke();
}
function stream(ctx, tones, kind, a, b, t0, t1, t) {   // a falling thread from a to b while t0..t1
  if (t < t0 || t > t1 + 0.4) return;
  const head = cl((t - t0) / 0.4), tail = cl((t - t1) / 0.4);
  const pt = (u) => [lerp(a[0], b[0], u), a[1] + (b[1] - a[1]) * u * u - 60 * Math.sin(Math.PI * u) * (1 - u)];
  ctx.lineCap = 'round';
  for (const [k, w] of kind === 'pink' ? [['white', 12], ['pink', 12]] : [[kind, 12]]) {
    ctx.save();
    ctx.strokeStyle = k === 'red' ? tones.flame : tones.lite; ctx.lineWidth = w;
    if (k === 'pink') { ctx.globalAlpha *= 0.42; ctx.strokeStyle = tones.flame; }
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) { const u = lerp(tail, head, i / 20); const [x, y] = pt(u); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke(); ctx.restore();
  }
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * cl(t / 0.4);
  // levels: red and white pour into the middle (0.8 - 2.8 s), the pink goes back out (3.6 - 5.2 s)
  const out1 = sm(cl((t - 0.8) / 2.0)), out2 = sm(cl((t - 3.6) / 1.6));
  const side = 0.82 - 0.7 * out1;
  stream(ctx, tones, 'red', [XL + W / 2, SY - H - 10], [XM - 16, SY - 30], 0.8, 2.8, t);
  stream(ctx, tones, 'white', [XR - W / 2, SY - H - 10], [XM + 16, SY - 30], 0.8, 2.8, t);
  stream(ctx, tones, 'pink', [XM - W / 2, SY - H - 10], [XL + 10, SY - 30], 3.6, 5.2, t);
  stream(ctx, tones, 'pink', [XM + W / 2, SY - H - 10], [XR - 10, SY - 30], 3.6, 5.2, t);
  // side jars: their own colour sinks, then pink settles on top and the whole jar reads pink
  for (const [x, kind] of [[XL, 'red'], [XR, 'white']]) {
    jar(ctx, tones, x, side, kind);
    if (out2 > 0) jar(ctx, tones, x, side + 0.62 * out2, 'pink');
    if (out2 > 0.5) jar(ctx, tones, x, side + 0.62 * out2, 'pink');
  }
  jar(ctx, tones, XM, 1.3 * out1 * 0.72 - 1.0 * out2 * 0.72 + 0.12 * out2, 'pink');
  ctx.globalAlpha = A;
} };

export class PaintOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the art table a jar of red paint and a jar of white paint pour '
    + 'into a middle jar, which turns pink. Then the pink is poured back into the two side jars. Both '
    + 'fill up pink: the red and the white never come back. Kabir shrugs. The question appears: What '
    + 'goes wrong if traits blend like paint?';
  static OPEN = opener({
    backdrop: '../../media/L02-02-02/open-bg.jpg',
    question: 'What goes wrong if traits blend like paint?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 430, 1.2], [6.5, 672, 430, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([XM, SY - 90], { t0: 5.8, r: 260, tone: 'warm' }),
      ...cast('kabir-shrug', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
