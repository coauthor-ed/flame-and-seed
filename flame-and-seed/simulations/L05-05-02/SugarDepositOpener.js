// hand-tuned (P-105-05): the bead chain inside the lens is drawn here
/**
 * SugarDepositOpener - lesson 05-05-02 opener (motif: beads-store). Sugar pours into a bowl on the
 * kitchen counter. A lens over the bowl shows the grains linking into a chain of gold beads, and
 * the chain sprouting branches into a bushy heap.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, bowl, pour, lens, ball, rod } from '../shared/OpenerKit.js';

const SY = 450, BX = 500, BY = SY - 50, LX = 800, LY = 322, R = 116;
const cl = (v) => Math.max(0, Math.min(1, v));
// the main chain (8 beads), then branches: [from bead, dx, dy, n]
const MAIN = Array.from({ length: 8 }, (_, i) => [-105 + i * 30, 10 + Math.sin(i * 0.9) * 6]);
const BR = [[1, 18, -26, 4, 3.4], [3, 20, 26, 4, 3.7], [5, 18, -26, 4, 4.0], [6, 22, 24, 3, 4.3]];

function store(ctx, { t, tones }) {
  const pts = [];
  MAIN.forEach(([x, y], i) => pts.push([x, y, cl((t - 1.4 - i * 0.22) / 0.25), i ? i - 1 : -1]));
  for (const [from, dx, dy, n, t0] of BR) {
    let prev = from;
    for (let k = 1; k <= n; k++) {
      const [fx, fy] = MAIN[from];
      pts.push([fx + dx * k, fy + dy * k, cl((t - t0 - k * 0.15) / 0.25), prev]);
      prev = pts.length - 1;
    }
  }
  for (const [x, y, s, p] of pts) if (p >= 0 && s > 0) rod(ctx, tones, pts[p][0], pts[p][1], x, y, 5, 'lite', s);
  for (const [x, y, s] of pts) if (s > 0) ball(ctx, tones, x, y, 11 * (0.5 + 0.5 * s), 'gold', s);
  // loose grains not yet joined, drifting in from the left
  for (let i = 0; i < 6; i++) {
    const a = 1 - cl((t - 1.4 - i * 0.3) / 0.3);
    if (a > 0) ball(ctx, tones, -95 + i * 32 + Math.sin(t * 2 + i) * 10, -60 + (i % 2) * 30, 7, 'lite', a);
  }
}

export class SugarDepositOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Sugar pours into a bowl on the kitchen counter. A lens opens over the '
    + 'bowl: the loose grains link up, one by one, into a chain of gold beads. Then the chain sprouts '
    + 'short branches up and down into a bushy heap. Kabir counts on his fingers. The question '
    + 'appears: Where does extra sugar go after lunch?';
  static OPEN = opener({
    backdrop: '../../media/L02-03-01/open-bg.jpg',
    question: 'Where does extra sugar go after lunch?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 340, 1.15], [6.5, 660, 344, 1.15], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...bowl([BX, BY], { w: 260, deep: 70, tone: 'lite' }),
      ...pour('sugar', [BX, BY - 260], [BX, BY - 10], { on: [[0.5, 2.6]], tone: 'lite', n: 14 }),
      ...lens([LX, LY], { r: R, from: [BX + 40, BY - 6], t0: 1.0, tone: 'water', inner: store }),
      ...ring([LX, LY], { t0: 5.6, r: R + 25, tone: 'gold' }),
      ...cast('kabir-count-fingers', 'right', { t: 4.8, h: 0.42 }),
    ],
  });
}
