// hand-tuned (P-105-03): the diya burns out (kit smoke); a marble settles in a valley track
/**
 * DiyaValleyOpener - lesson 03-08-03 opener (motif: roll-to-floor). A lit diya burns on a temple
 * ledge at dusk until its flame dies and its smoke drifts away. Beside it a marble let go from the
 * rim of a curved valley rocks to and fro, lower each time, and comes to rest at the bottom.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, flame, ring, track } from '../shared/OpenerKit.js';

const S = 430, DX = 560, VX = 900;
const f = (x) => -12 - 92 * (x / 140) ** 2;
const BX = [[0, -128], [3.6, -128], [4.25, 96], [4.85, -62], [5.4, 36], [5.9, -16], [6.3, 6], [6.6, 0]];

export class DiyaValleyOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A lit diya burns on a temple ledge at dusk until its flame dies and its '
    + 'smoke drifts away. Beside it a marble is let go from the rim of a curved valley. It rocks to '
    + 'and fro, lower each time, and comes to rest at the bottom. Ajji watches. The question appears: '
    + 'Why does a burnt diya never come back?';
  static OPEN = opener({
    backdrop: '../../media/L03-08-03/open-bg.jpg',
    question: 'Why does a burnt diya never come back?',
    duration: 10,
    camera: [[0,672,384,1],[1,730,318,1.35],[6.5,730,318,1.35],[8,672,384,1]],
    night: [[0,0.2]],
    layers: [
      ...flame([DX, S], { t0: 0.4, h: 100, out: 3.3 }),
      ...track([VX, S], { f, x0: -150, x1: 150, bx: BX, r: 20, tone: 'gold', fill: 'glass' }),
      ...ring([VX, S - 40], { t0: 6.4, r: 90, tone: 'gold' }),
      ...cast('ajji-stand-watch', 'left', { t: 4.5, h: 0.44 }),
    ],
  });
}
