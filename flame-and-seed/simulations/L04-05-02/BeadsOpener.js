// hand-tuned (P-105-04): the string and its beads are drawn here
/**
 * BeadsOpener - lesson 04-05-02 opener (motif: thread-beads). A bare string lies along the shop
 * counter. Beads of many colours drop onto it one by one until it reaches across; then the same
 * string reshuffles into other orders, again and again.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, hz } from '../shared/OpenerKit.js';

const S = 412, X0 = 300, GAP = 42, N = 20, Y = S - 18, T0 = 1.0, PER = 0.22, SHUF = 5.8;
const TONES = ['flame', 'gold', 'leaf', 'water', 'warm', 'seed', 'lite', 'glass'];
const cl = (v) => Math.max(0, Math.min(1, v));
const string = { id: 'string', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X0 - 30, Y); ctx.lineTo(X0 + (N - 1) * GAP + 30, Y); ctx.stroke();
  // after the string is full: reshuffle steps (each a new order)
  const step = t < SHUF ? 0 : 1 + Math.min(5, Math.floor((t - SHUF) / 0.45));
  for (let i = 0; i < N; i++) {
    const t0 = T0 + i * PER, u = cl((t - t0) / 0.3);
    if (u <= 0) continue;
    const y = Y - 120 * (1 - u) * (1 - u);
    const k = Math.floor(hz(i, 7 + step) * TONES.length);
    ball(ctx, tones, X0 + i * GAP, y, 16, TONES[k], Math.min(1, u * 2));
  }
} };

export class BeadsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A bare string lies along a shop counter. Beads of eight colours drop '
    + 'onto it one by one until twenty beads reach across the counter. Then the colours on the string '
    + 'change order, again and again. Kabir shrugs. The question appears: How many proteins can twenty '
    + 'beads make?';
  static OPEN = opener({
    backdrop: '../../media/L04-05-02/open-bg.jpg',
    question: 'How many proteins can twenty beads make?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 384, 1.1], [6.5, 690, 390, 1.1], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      string,
      ...ring([X0 + (N - 1) * GAP / 2, Y], { t0: SHUF, r: 220, tone: 'gold' }),
      ...cast('kabir-shrug', 'left', { t: 5.0, h: 0.43 }),
    ],
  });
}
