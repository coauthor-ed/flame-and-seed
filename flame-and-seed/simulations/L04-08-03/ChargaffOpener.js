// hand-tuned (P-105-04): coin counts step up together on both pans; the balance stands on the floor
/**
 * ChargaffOpener - lesson 04-08-03 opener (motif: stay-level). A balance stands on the library
 * floor. Coins land on both pans, two, then five, then eight on each side. Every time, the beam
 * stays level.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, weigh } from '../shared/OpenerKit.js';

const S = 520, BX = 700;
const COUNT = [[1, 0], [1.4, 2], [2.4, 2], [2.8, 5], [3.8, 5], [4.2, 8]];

export class ChargaffOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A balance stands on a library floor. Coins land on both pans: two on each '
    + 'side, then five, then eight. Every time, the beam stays level. Kabir looks through a magnifying lens. '
    + 'The question appears: What rule hides in the four letter counts?';
  static OPEN = opener({
    backdrop: '../../media/L04-08-03/open-bg.jpg',
    question: 'What rule hides in the four letter counts?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 670, 370, 1.25], [6.5, 670, 374, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...weigh([BX, S], { w: 360, left: COUNT, right: COUNT, full: 6 }),
      ...ring([BX, S - 230], { t0: 5.8, r: 200, tone: 'gold' }),
      ...cast('kabir-lens', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
