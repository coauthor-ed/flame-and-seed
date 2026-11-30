// hand-tuned (P-105-05 part 2): two lanes, their beads and the two coin stacks are drawn here
/**
 * StopwatchOpener - lesson 05-08-03 opener (motif: fast-vs-many). Two lanes run over the bench, a
 * stopwatch standing on it. On the top lane bead after bead zips through a short run and each one
 * pays out two coins at once: the top stack climbs fast. On the bottom lane one bead crawls through
 * a long row of stations, then pays out a long stream of coins; its stack ends far higher.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, prop, ball, coin } from '../shared/OpenerKit.js';

const SY = 556, X0 = 380, X1 = 800, TY = 300, BY = 420, STX = 860, SBX = 940;
const cl = (v) => Math.max(0, Math.min(1, v));
const FAST = []; for (let k = 0; k < 9; k++) FAST.push(1.0 + k * 0.5);  // a top bead starts at each
const FRUN = 0.45;                                                      // and runs the short lane
const SLOW0 = 1.0, SLOW = 4.0, PAY = SLOW0 + SLOW, NPAY = 32;          // the bottom bead and its pay-out
const STATIONS = 8;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the lanes: a short one with two stations, a long one with eight
  for (const [y, n, tone] of [[TY, 2, 'gold'], [BY, STATIONS, 'leaf']]) {
    ctx.globalAlpha = A * 0.5; ctx.strokeStyle = tones.dark; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(X0, y); ctx.lineTo(X1, y); ctx.stroke(); ctx.globalAlpha = A;
    for (let i = 0; i < n; i++) {
      const x = X0 + 60 + i * (X1 - X0 - 120) / Math.max(1, n - 1);
      ctx.fillStyle = tones[tone]; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
    }
  }
  // top: beads zip through, two coins each fly onto the top stack
  let topN = 0;
  FAST.forEach((t0) => {
    const u = (t - t0) / FRUN;
    if (u < 0) return;
    if (u < 1) ball(ctx, tones, X0 + (X1 - X0) * u, TY - 22, 11, 'warm');
    for (let k = 0; k < 2; k++) {
      const v = cl((t - t0 - FRUN - k * 0.08) / 0.35);
      if (t < t0 + FRUN + k * 0.08) continue;
      const hy = SY - 8 - 7 * topN;
      if (v >= 1) { topN++; continue; }
      coin(ctx, tones, X1 + (STX - X1) * v, TY - 10 + (hy - TY + 10) * v * v - Math.sin(Math.PI * v) * 30, 13, 1, { flat: v });
    }
  });
  for (let k = 0; k < topN; k++) coin(ctx, tones, STX, SY - 8 - 7 * k, 13, 1, { flat: 1 });
  // bottom: one bead crawls along the long lane, stopping at each station
  const s = cl((t - SLOW0) / SLOW) * STATIONS, f = s - Math.floor(s);
  const crawl = (Math.floor(s) + Math.min(1, f * 1.6)) / STATIONS;
  if (t < PAY + 0.1) ball(ctx, tones, X0 + (X1 - X0) * crawl, BY - 22, 11, 'warm', cl((t - 0.6) / 0.4));
  // then a long stream of coins builds a tall stack (two columns)
    for (let k = 0; k < NPAY; k++) {
    const t0 = PAY + k * 0.07, v = cl((t - t0) / 0.3);
    if (t < t0) break;
    const hx = SBX, hy = SY - 8 - 7 * k;
    if (v >= 1) { coin(ctx, tones, hx, hy, 13, 1, { flat: 1 }); continue; }
    coin(ctx, tones, X1 + (hx - X1) * v, BY - 10 + (hy - BY + 10) * v * v - Math.sin(Math.PI * v) * 26, 13, 1, { flat: v });
  }
  ctx.globalAlpha = A;
} };

export class StopwatchOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A stopwatch stands on the bench under two lanes. On the top lane '
    + 'bead after bead zips through a short run, and each pays out two gold coins at once: the top '
    + 'stack climbs fast. On the bottom lane one bead crawls through a long row of stations, then '
    + 'pays out a long stream of coins, and its stack ends far taller. Ajji holds up the stopwatch. '
    + 'The question appears: Which way to make coins wins a sprint?';
  static OPEN = opener({
    backdrop: '../../media/L04-07-03/open-bg.jpg',
    question: 'Which way to make coins wins a sprint?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 400, 1.2], [6.5, 680, 404, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...prop('prop-stopwatch', [520, SY], { h: 110 }),
      film,
      ...ring([STX, SY - 50], { t0: 3.2, r: 60, tone: 'gold' }),
      ...ring([SBX, SY - 120], { t0: 6.4, r: 130, tone: 'gold' }),
      ...cast('ajji-hold-up', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
