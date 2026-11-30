// hand-tuned (P-105-04): the bead strand, its fold and the rungs are drawn here, on the stone bench
/**
 * HairpinOpener - lesson 04-07-03 opener (motif: hairpin). A long strand of beads lies on a stone
 * bench. Its right half lifts, swings over and folds back onto the left half, a turn at one end.
 * Short rungs then join the facing beads of the two halves, one by one.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, chain, morph } from '../shared/OpenerKit.js';

const S = 556, N = 24, R = 11, GAP = 30, X0 = 460, ROW = 56, ARM = 11;
const cl = (v) => Math.max(0, Math.min(1, v));
// the strand lying flat: 24 beads along the bench
const FLAT = Array.from({ length: N }, (_, i) => [X0 + i * GAP, S - R]);
// half lifted: the right half rises in an arch over the left
const LIFT = FLAT.map(([x, y], i) => {
  if (i <= ARM) return [x, y];
  const u = (i - ARM) / (N - 1 - ARM), a = u * Math.PI;
  const px = X0 + ARM * GAP + 14, rr = (N - 1 - ARM) * GAP / 1.2;
  return [px + Math.cos(a * 0.85) * rr * (1 - u * 0.15), y - Math.sin(a * 0.85) * rr * 0.75];
});
// the hairpin: beads 0..ARM on the bench, a turn at the right, the rest back along a row above
const PIN = FLAT.map(([x, y], i) => {
  if (i <= ARM) return [x, y];
  if (i === ARM + 1) return [X0 + ARM * GAP + 26, y - ROW / 2];
  const k = i - (ARM + 2);
  return [X0 + (ARM - k) * GAP, y - ROW];
});
const SHAPE = [[1.5, 0], [2.4, 1], [3.4, 2]];
// rung k joins bead ARM - k (bench) and bead ARM + 2 + k (top row), from the turn outward
const RUNGS = Array.from({ length: ARM + 1 }, (_, k) => [ARM - k, ARM + 2 + k]).filter(([a, b]) => a >= 0 && b < N);

const rungs = { id: 'rungs', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  if (t < 3.8) return;
  const A = ctx.globalAlpha, P = morph([FLAT, LIFT, PIN], SHAPE, t);
  ctx.lineCap = 'round';
  RUNGS.forEach(([a, b], k) => {
    const u = cl((t - 3.8 - k * 0.16) / 0.2);
    if (u <= 0) return;
    const [x0, y0] = P[a], [x1, y1] = P[b];
    const ym = y0 + (y1 - y0) * u;
    ctx.globalAlpha = A * u;
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + (x1 - x0) * u, ym); ctx.stroke();
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 4; ctx.stroke();
  });
  ctx.globalAlpha = A;
} };

const shadow = { id: 'strand-shadow', kind: 'draw', at: [0, 0], draw(ctx, { tones }) {
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * 0.25; ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(X0 + ARM * GAP / 2 + 20, S + 2, ARM * GAP / 2 + 60, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
} };

export class HairpinOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A long strand of small beads lies on a stone bench. Its right half lifts, '
    + 'swings over and folds back on itself, so the two halves lie side by side with a turn at one end. Short '
    + 'rungs join the facing beads, one by one. Kabir rests his chin in his hands. The question appears: Can a '
    + 'strand bend back and pair with itself?';
  static OPEN = opener({
    backdrop: '../../media/L04-07-03/open-bg.jpg',
    question: 'Can a strand bend back and pair with itself?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 740, 440, 1.2], [6.5, 650, 446, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      shadow,
      rungs,
      ...chain([0, 0], { id: 'strand', r: R, w: 4, pos: (t) => morph([FLAT, LIFT, PIN], SHAPE, t),
        toneOf: (i) => (i % 2 ? 'warm' : 'water'), show: (i, t) => (t - 0.4 - i * 0.02) / 0.3 }),
      ...ring([X0 + ARM * GAP / 2 + 20, S - R - ROW / 2], { t0: 5.8, r: 220, tone: 'water' }),
      ...cast('kabir-chin-in-hands', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
