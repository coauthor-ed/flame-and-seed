// hand-tuned (P-105-03): the chalk heap, its four groups and their four moves are drawn here
/**
 * SortChalkOpener - lesson 03-01-03 opener (motif: sort-groups). Eight chalk pieces slide out of
 * a heap into four pairs, and each pair moves in its own way: join, split, push out, swap ends.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring } from '../shared/OpenerKit.js';

const S = 640, GX = [660, 775, 890, 1005];
// heap spots (relative to 672) for the 8 pieces, in group order
const HEAP = [[-30, -10, 0.5], [12, -6, -0.3], [-8, -22, 1.2], [30, -18, 0.2], [-40, -30, -0.8], [6, -36, 0.9], [-18, -4, 2.0], [26, -2, -1.4]];
// each piece: [group, tone a, tone b, then end pose x, y, rot after its move]
const P = [
  [0, 'lite', 'lite', -31, -9, 0], [0, 'lite', 'lite', 31, -9, 0],          // join into one long stick
  [1, 'gold', 'gold', -44, -9, -0.25], [1, 'gold', 'gold', 44, -9, 0.25],    // split apart
  [2, 'water', 'water', -66, -9, 0], [2, 'flame', 'flame', 0, -9, 0],        // the red one pushes the blue out
  [3, 'leaf', 'water', 0, -9, 0], [3, 'water', 'leaf', 0, -30, 0],           // two sticks swap their ends
];
// pose of each piece in its group before the move
const PRE = [[-36, -9, 0], [36, -9, 0], [-30, -9, 0], [30, -9, 0], [-30, -9, 0], [70, -9, 0], [0, -9, 0], [0, -30, 0]];

const chalk = { id: 'chalk', kind: 'draw', at: [0, S], draw(ctx, { t, tones }) {
  const sort = kv([[2.0, 0], [3.5, 1]], t);
  for (let i = 0; i < 8; i++) {
    const [g, ta, tb, ex, ey, er] = P[i];
    const mv = kv([[3.8 + g * 0.35, 0], [4.8 + g * 0.35, 1]], t);
    const [px, py, pr] = PRE[i];
    const ix = 830 + HEAP[i][0], iy = HEAP[i][1], ir = HEAP[i][2];
    const gx = GX[g] + px + (ex - px) * mv, gy = py + (ey - py) * mv, gr = pr + (er - pr) * mv;
    const x = ix + (gx - ix) * sort, y = iy + (gy - iy) * sort, r = ir + (gr - ir) * sort;
    // group 3 swaps ends: the two halves trade places along the stick
    const sw = g === 3 ? mv : 0;
    ctx.save(); ctx.translate(x, y); ctx.rotate(r);
    ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.25; ctx.fillRect(-30, 6, 60, 5); ctx.globalAlpha /= 0.25;
    ctx.fillStyle = tones[sw > 0.5 ? tb : ta]; ctx.fillRect(-30, -7, 30, 14);
    ctx.fillStyle = tones[sw > 0.5 ? ta : tb]; ctx.fillRect(0, -7, 30, 14);
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5; ctx.strokeRect(-30, -7, 60, 14);
    ctx.restore();
  }
  // a faint floor tray under each group once sorted
  const k = kv([[3.3, 0], [3.8, 0.35]], t);
  if (k > 0) {
    ctx.globalAlpha *= k; ctx.strokeStyle = tones.gold; ctx.lineWidth = 3;
    for (const gx of GX) { ctx.beginPath(); ctx.ellipse(gx, 4, 56, 12, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha /= k;
  }
} };

export class SortChalkOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Eight chalk pieces lie in a heap on a veranda floor. They slide into four '
    + 'pairs. Then each pair moves its own way: two join into one long stick, one stick breaks '
    + 'apart, a red piece pushes a blue one out, and two two-coloured sticks swap ends. Kabir '
    + 'points at them. The question appears: How many kinds of rearranging are there?';
  static OPEN = opener({
    backdrop: '../../media/L03-01-03/open-bg.jpg',
    question: 'How many kinds of rearranging are there?',
    duration: 10,
    camera: [[0,672,384,1],[1,760,500,1.45],[6.5,760,500,1.45],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      chalk,
      ...ring([832, 625], { t0: 5.2, r: 250, tone: 'gold' }),
      ...cast('kabir-point', 'left', { t: 4.8, h: 0.42 }),
    ],
  });
}
