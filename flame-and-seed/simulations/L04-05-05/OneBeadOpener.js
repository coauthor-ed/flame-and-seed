// hand-tuned (P-105-04): a coiled ball of 30 beads that slumps after one bead changes, set here
/**
 * OneBeadOpener - lesson 04-05-05 opener (motif: swap-bead). A tidy ball of thirty small blue beads,
 * coiled on one string, sits on the bench. One bead on its outside turns orange. The ball loosens
 * and slumps into a ragged lump.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, chain, morph, hz } from '../shared/OpenerKit.js';

const S = 440, CX = 672, N = 30, R = 11, SWAP = 2.6, ODD = 27;
// a coil: beads evenly spaced along a spiral, so neighbours on the string sit side by side
const TIDY = (() => {
  const P = []; let th = 0.8;
  for (let i = 0; i < N; i++) { const r = 3.9 * th; P.push([r * Math.cos(th), -78 + r * Math.sin(th)]); th += 23 / Math.max(8, r); }
  return P;
})();
const LUMP = TIDY.map(([x, y], i) => [x * 1.9 + (hz(i, 1) - 0.5) * 40, -R - Math.max(0, (60 - Math.abs(x) * 0.6)) * hz(i, 2) - (y + 78) * 0.1]);
const SHAPE = [[3.4, 0], [5.2, 1]];

export class OneBeadOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A tidy ball of thirty small blue beads, coiled on one string, sits on a '
    + 'bench. One bead on the outside of the ball turns orange. Then the whole ball loosens and slumps '
    + 'into a ragged lump on the bench. Kabir stands with his hands on his hips. The question appears: '
    + 'Can one changed bead break a whole protein?';
  static OPEN = opener({
    backdrop: '../../media/L04-05-05/open-bg.jpg',
    question: 'Can one changed bead break a whole protein?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 330, 1.45], [6.5, 672, 336, 1.45], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...chain([CX, S], { id: 'protein', r: R, w: 4, pos: (t) => morph([TIDY, LUMP], SHAPE, t),
        toneOf: (i, t) => (i === ODD && t >= SWAP ? 'flame' : 'water'), show: (i, t) => (t - 0.5 - i * 0.02) / 0.3 }),
      ...ring([CX + TIDY[ODD][0], S + TIDY[ODD][1]], { t0: SWAP, r: 40, tone: 'flame' }),
      ...ring([CX, S - 50], { t0: 6.0, r: 160, tone: 'water' }),
      ...cast('kabir-hands-hips', 'right', { t: 5.0, h: 0.43 }),
    ],
  });
}
