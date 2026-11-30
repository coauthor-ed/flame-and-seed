// hand-tuned (P-105-04): the bead string's three shapes (falling, loose, folded) are set here
/**
 * FoldOpener - lesson 04-05-03 opener (motif: curl-up). A tall glass of water on the table. A loose
 * string of beads drops in and hangs there, then slowly curls and folds until it is one compact
 * shape.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, vessel, chain, morph, hz } from '../shared/OpenerKit.js';

const S = 540, GX = 672, N = 12;
const TONES = ['leaf', 'lite', 'gold', 'flame', 'leaf', 'warm', 'lite', 'gold', 'leaf', 'flame', 'seed', 'gold'];
const FALL = Array.from({ length: N }, (_, i) => [0, -560 + i * 22]);
const LOOSE = Array.from({ length: N }, (_, i) => [Math.sin(i * 0.9) * 24, -226 + i * 17]);
const FOLD = Array.from({ length: N }, (_, i) => {
  const row = Math.floor(i / 4), c = i % 4, col = row % 2 ? 3 - c : c;
  return [-42 + col * 28 + (hz(i, 1) - 0.5) * 8, -150 + row * 28 + (hz(i, 2) - 0.5) * 8];
});
const SHAPE = [[1.0, 0], [2.0, 1], [2.6, 1], [5.0, 2]];

export class FoldOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A tall glass of water stands on a table. A loose string of twelve '
    + 'coloured beads drops into the water and hangs there in a wavy line. Slowly it curls and folds '
    + 'until it is one small compact shape. Ajji holds up a finger. The question appears: How does a '
    + 'loose chain fold into one shape?';
  static OPEN = opener({
    backdrop: '../../media/L04-05-03/open-bg.jpg',
    question: 'How does a loose chain fold into one shape?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 400, 1.4], [6.5, 672, 406, 1.4], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...vessel('glass', [GX, S], { w: 200, h: 260, level: 0.85, tone: 'water' }).map((L) => ({ ...L, alpha: 0.85 })),
      ...chain([GX, S], { id: 'protein', r: 11, w: 5, pos: (t) => morph([FALL, LOOSE, FOLD], SHAPE, t),
        toneOf: (i) => TONES[i], show: (i, t) => (t - 0.8) / 0.3 }),
      ...ring([GX, S - 120], { t0: 6.0, r: 140, tone: 'leaf' }),
      ...cast('ajji-hold-up', 'right', { t: 5.0, h: 0.43 }),
    ],
  });
}
