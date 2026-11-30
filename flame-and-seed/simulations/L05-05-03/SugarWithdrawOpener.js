// hand-tuned (P-105-05): the bushy heap, the chain and the beads they give up are drawn here
/**
 * SugarWithdrawOpener - lesson 05-05-03 opener (motif: many-ends). A bushy heap of gold beads and a
 * long straight chain lie on the cricket ground. Twice, every free end lets a bead fly off: the
 * heap with its six ends sends six each time, the chain only one.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, rod } from '../shared/OpenerKit.js';

const SY = 600, HX = 560, CX = 870, WAVES = [3.0, 4.2], R = 12;
const cl = (v) => Math.max(0, Math.min(1, v));
// the heap: a trunk, three limbs, each forking in two; every twig is 3 beads long
const HEAP = [];
const add = (x, y, p) => { HEAP.push([x, y, p, false]); return HEAP.length - 1; };
const root = add(0, -14, -1), mid = add(0, -40, root);
const TWIGS = [];
for (const [lx, ly] of [[-50, -50], [0, -64], [50, -50]]) {
  const limb = add(lx * 0.6, -40 + ly * 0.6, mid);
  for (const s of [-1, 1]) {
    let p = limb;
    const tw = [];
    for (let k = 1; k <= 3; k++) { p = add(lx * 0.6 + s * 24 * k + lx * 0.25 * k, -40 + ly * 0.6 - 22 * k, p); tw.push(p); }
    TWIGS.push(tw);
  }
}
const CHAIN = Array.from({ length: 8 }, (_, i) => [-105 + i * 30, -R - 2]);

function fly(ctx, tones, x, y, u) {
  if (u <= 0 || u >= 1) return;
  ball(ctx, tones, x + u * 160, y - u * 260 + u * u * 40, R, 'gold', 1 - u * u);
}

const scene = { id: 'stores', kind: 'draw', at: [0, SY], draw(ctx, { t, tones }) {
  const gone = WAVES.filter((w) => t >= w).length;
  // heap: a twig bead is gone once its wave has passed (outermost first)
  const shown = HEAP.map(() => true);
  TWIGS.forEach((tw) => { for (let k = 0; k < gone; k++) shown[tw[2 - k]] = false; });
  HEAP.forEach(([x, y, p], i) => { if (p >= 0 && shown[i]) rod(ctx, tones, HX + HEAP[p][0], HEAP[p][1], HX + x, y, 5); });
  HEAP.forEach(([x, y], i) => { if (shown[i]) ball(ctx, tones, HX + x, y, R, 'gold'); });
  // the chain: only its free end gives a bead
  const n = CHAIN.length - gone;
  for (let i = 0; i + 1 < n; i++) rod(ctx, tones, CX + CHAIN[i][0], CHAIN[i][1], CX + CHAIN[i + 1][0], CHAIN[i + 1][1], 5);
  for (let i = 0; i < n; i++) ball(ctx, tones, CX + CHAIN[i][0], CHAIN[i][1], R, 'gold');
  // the beads in flight
  WAVES.forEach((w, k) => {
    const u = cl((t - w) / 1.2);
    TWIGS.forEach((tw) => { const [x, y] = HEAP[tw[2 - k]]; fly(ctx, tones, HX + x, y, u); });
    const [x, y] = CHAIN[CHAIN.length - 1 - k];
    fly(ctx, tones, CX + x, y, u);
  });
} };

export class SugarWithdrawOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A bushy heap of gold beads and a long straight chain of gold beads '
    + 'lie on the cricket ground. Twice, every free end lets a bead fly off. The bushy heap has six '
    + 'ends and sends six beads each time; the chain has one free end and sends only one. Kabir '
    + 'watches. The question appears: How does a sprinter get sugar so fast?';
  static OPEN = opener({
    backdrop: '../../media/L03-04-04/open-bg.jpg',
    question: 'How does a sprinter get sugar so fast?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 720, 450, 1.25], [6.5, 720, 455, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      scene,
      ...ring([HX, SY - 110], { t0: 5.8, r: 140, tone: 'gold' }),
      ...cast('kabir-stand-watch', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
