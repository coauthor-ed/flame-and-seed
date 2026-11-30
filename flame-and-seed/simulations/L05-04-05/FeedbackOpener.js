// hand-tuned (P-105-05): the five stations, the bead flow and the pile are drawn here
/**
 * FeedbackOpener - lesson 05-04-05 opener (motif: loop-back). Five round stations stand in a row on
 * the bench. Beads pass along them, changing at each, and pile up at the end. A warm signal runs
 * back from the pile to the first station; it dims, and no more beads set off.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, zip, ball } from '../shared/OpenerKit.js';

const SY = 440, X0 = 470, DX = 120, POST = 70, Y = SY - POST - 36, SHUT = 4.6;
const TONES = ['lite', 'water', 'leaf', 'warm', 'gold'];
const cl = (v) => Math.max(0, Math.min(1, v));
const STARTS = [0.8, 1.3, 1.8, 2.3, 2.8, 3.3, 3.8, 4.3];   // a bead leaves the first station at each

const line = { id: 'line', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.globalAlpha = A * 0.5;
  ctx.beginPath(); ctx.moveTo(X0, Y); ctx.lineTo(X0 + 4 * DX, Y); ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const x = X0 + i * DX, dim = i === 0 ? cl((t - SHUT) / 0.4) : 0;
    ctx.globalAlpha = A; ctx.fillStyle = tones.glass; ctx.fillRect(x - 5, Y + 30, 10, POST);
    ctx.fillRect(x - 30, SY - 8, 60, 8);
    ctx.globalAlpha = A * (1 - 0.55 * dim); ctx.fillStyle = tones.leaf;
    ctx.beginPath(); ctx.arc(x, Y, 36, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.stroke();
  }
  // beads: each takes 2 s to run the row, changing tone at each station, then joins the pile
  let piled = 0;
  for (const s of STARTS) {
    const u = (t - s) / 2.0;
    if (u < 0) continue;
    if (u >= 1) { piled++; continue; }
    const x = X0 + u * 4 * DX, k = Math.min(4, Math.floor(u * 4 + 0.5));
    ball(ctx, tones, x, Y - 46, 11, TONES[k]);
  }
  // the pile at the end of the row, on the bench
  for (let i = 0; i < piled; i++) {
    const row = i < 4 ? 0 : i < 7 ? 1 : 2, k = i < 4 ? i : i < 7 ? i - 4 : 0;
    ball(ctx, tones, X0 + 4 * DX + 70 + (k - (row ? 1 : 1.5)) * 22, SY - 12 - row * 19, 11, 'gold');
  }
  ctx.globalAlpha = A;
} };

export class FeedbackOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Five round green stations stand in a row on the bench. Beads pass '
    + 'along them, changing colour at each, and pile up as gold beads at the end. A warm signal '
    + 'runs back from the pile to the first station. The first station dims, and no more beads set '
    + 'off. Kabir points. The question appears: Who tells the first enzyme to slow down?';
  static OPEN = opener({
    backdrop: '../../media/L04-05-05/open-bg.jpg',
    question: 'Who tells the first enzyme to slow down?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 340, 1.2], [6.5, 700, 344, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      line,
      ...zip('back', [X0 + 4 * DX + 70, SY - 40], [X0, Y - 40], { t0: 4.0, dur: 0.6, tone: 'warm', bend: -110 }),
      ...ring([X0, Y], { t0: 5.6, r: 70, tone: 'warm' }),
      ...cast('kabir-point', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
