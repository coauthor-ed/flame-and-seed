// hand-tuned (P-105-05 part 2): the ten stations, the bead and the coins are drawn here
/**
 * PipelineOpener - lesson 05-06-03 opener (motif: ten-stations). Ten small stations stand in a row
 * on the bench. A big gold bead rolls along them. Two coins waiting above the early stations drop in
 * and are spent; further on, four new coins pop out and pile up. At the end the bead leaves as two
 * smaller beads. No air, no flame: only the row.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, coin } from '../shared/OpenerKit.js';

const SY = 516;
const cl = (v) => Math.max(0, Math.min(1, v));
const X0 = 400, DX = 54, N = 10, POST = 46, Y = SY - POST - 22;
const RUN0 = 1.0, RUN = 3.4;                       // the bead runs the row from RUN0 for RUN s
const at = (i) => RUN0 + RUN * i / (N - 1);         // the bead reaches station i
const SPEND = [0, 2], EARN = [[6, 0], [6, 1], [9, 0], [9, 1]];
const PILE = X0 + (N - 1) * DX + 80;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the row: a rail and ten stations on posts
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.globalAlpha = A * 0.45;
  ctx.beginPath(); ctx.moveTo(X0 - 60, Y); ctx.lineTo(X0 + (N - 1) * DX + 40, Y); ctx.stroke();
  for (let i = 0; i < N; i++) {
    const x = X0 + i * DX, hit = Math.exp(-Math.pow((t - at(i)) / 0.18, 2));
    ctx.globalAlpha = A; ctx.fillStyle = tones.glass;
    ctx.fillRect(x - 4, Y + 18, 8, POST); ctx.fillRect(x - 20, SY - 6, 40, 6);
    ctx.fillStyle = tones.leaf; ctx.beginPath(); ctx.arc(x, Y, 22 + 5 * hit, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
  }
  // the bead: one big gold bead, then two smaller warm ones leaving the end
  const u = cl((t - RUN0) / RUN), endT = RUN0 + RUN;
  if (t < endT + 0.1) ball(ctx, tones, X0 - 50 + (N - 1 + 50 / DX) * DX * u, Y - 40, 18, 'gold', cl((t - 0.5) / 0.4));
  else {
    const v = cl((t - endT) / 1.0);
    for (const s of [-1, 1]) ball(ctx, tones, X0 + (N - 1) * DX + 20 + 70 * v, Y - 40 + s * (8 + 30 * v), 12, 'warm');
  }
  // two coins wait above the early stations and drop in as the bead arrives: spent
  SPEND.forEach((i) => {
    const x = X0 + i * DX, d = cl((t - at(i) + 0.15) / 0.3);
    const a = cl((t - 0.4) / 0.4) * (1 - cl((t - at(i) - 0.15) / 0.2));
    coin(ctx, tones, x, Y - 110 + 85 * d * d, 14, a);
  });
  // four coins pop out of the later stations and pile up beyond the row: earned
  EARN.forEach(([i, k], j) => {
    const t0 = at(i) + k * 0.2;
    if (t < t0) return;
    const v = cl((t - t0) / 0.9);
    const x0 = X0 + i * DX, y0 = Y - 24;
    const hx = PILE + ((j % 2) - 0.5) * 32, hy = SY - 7 - Math.floor(j / 2) * 10;
    coin(ctx, tones, x0 + (hx - x0) * v, y0 + (hy - y0) * v - Math.sin(Math.PI * v) * 120, 14, 1, { flat: v, spin: (1 - v) * 2 });
  });
  ctx.globalAlpha = A;
} };

export class PipelineOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Ten small green stations stand in a row on the bench. A big gold '
    + 'bead rolls along them. Two gold coins waiting over the early stations drop in and are spent. '
    + 'Further along, four new coins pop out and pile up past the end. The bead leaves the last '
    + 'station as two smaller beads. Ajji leans in. The question appears: How is glucose split without any oxygen?';
  static OPEN = opener({
    backdrop: '../../media/L04-06-02/open-bg.jpg',
    question: 'How is glucose split without any oxygen?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 400, 1.2], [6.5, 680, 404, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([PILE, SY - 20], { t0: 5.8, r: 80, tone: 'gold' }),
      ...cast('ajji-lean-in', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
