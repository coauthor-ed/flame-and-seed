// hand-tuned (P-105-04): five beads that re-link into three shapes, drawn here
/**
 * IsomerOpener - lesson 04-02-02 opener (motif: rearrange). Five beads join in a straight chain on
 * the stall table; the end bead moves up to make a branch; then all five close into a ring.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, rod, morph, kv } from '../shared/OpenerKit.js';

const S = 536, R = 26, Y = -R;
const SHAPES = [
  [[-200, Y], [-100, Y], [0, Y], [100, Y], [200, Y]],                 // straight
  [[-150, Y], [-50, Y], [50, Y], [150, Y], [-50, Y - 100]],           // branched (bead 4 on bead 1)
  [[-50, -41], [-81, -136], [0, -195], [81, -136], [50, -41]],        // ring
];
const SHAPE = [[0, 0], [2.6, 0], [3.4, 1], [4.4, 1], [5.2, 2]];
// each stick: [from, to, alpha keys]
const STICKS = [
  [0, 1, [[1.0, 0], [1.3, 1]]], [1, 2, [[1.3, 0], [1.6, 1]]], [2, 3, [[1.6, 0], [1.9, 1]]],
  [3, 4, [[1.9, 0], [2.2, 1], [2.6, 1], [2.9, 0], [4.6, 0], [5.0, 1]]],
  [1, 4, [[3.0, 0], [3.4, 1], [4.4, 1], [4.7, 0]]],
  [4, 0, [[4.9, 0], [5.3, 1]]],
];
const beads = { id: 'beads', kind: 'draw', at: [672, S], draw(ctx, { t, tones }) {
  const P = morph(SHAPES, SHAPE, t);
  const show = (i) => Math.max(0, Math.min(1, (t - 0.8 - i * 0.3) / 0.25));
  for (const [a, b, k] of STICKS) {
    const al = kv(k, t) * Math.min(show(a), show(b));
    if (al > 0.01) rod(ctx, tones, P[a][0], P[a][1], P[b][0], P[b][1], 9, 'lite', al);
  }
  P.forEach(([x, y], i) => { const s = show(i); if (s > 0.01) ball(ctx, tones, x, y, R * (0.6 + 0.4 * s), 'seed', s); });
} };

export class IsomerOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On a market stall table five beads appear and join in a straight '
    + 'chain. The end bead lets go and moves up to hang from the second bead, a branch. Then all '
    + 'five close into a ring. Kabir counts on his fingers. The question appears: How many shapes '
    + 'can five carbons make?';
  static OPEN = opener({
    backdrop: '../../media/L04-02-02/open-bg.jpg',
    question: 'How many shapes can five carbons make?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 420, 1.35], [6.5, 672, 426, 1.35], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      beads,
      ...ring([672, S - 110], { t0: 6.0, r: 150, tone: 'leaf' }),
      ...cast('kabir-count-fingers', 'right', { t: 5.5, h: 0.43 }),
    ],
  });
}
