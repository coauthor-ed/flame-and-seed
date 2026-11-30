// hand-tuned (P-105-01): cards dealt in two standing rows on the train table (unique ids per card); one place stays empty
/**
 * CardsOpener - lesson 01-05-01 opener (motif: deal-rows). Cards dealt in rows; a new row starts when the pattern repeats, and one gap is left.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, prop, ring } from '../shared/OpenerKit.js';
const card = (i, x, y, h, t0) => prop('prop-card-blank', [x, y], {
  h, alpha: [[t0 - 0.2, 0], [t0, 1]], y: [[t0 - 0.2, -40], [t0, 0]],
}).map((L) => ({ ...L, id: 'card' + i }));
const ROW1 = [470, 590, 710, 830].map((x, i) => card(i, x, 612, 70, 1 + i * 0.3));
const ROW2 = [[470, 2.6], [590, 3], [830, 3.6]].map(([x, t0], i) => card(4 + i, x, 664, 80, t0));

export class CardsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On a train at night, cards are dealt onto the fold-down table, one '
    + 'row, then a new row under it when the pattern starts again. One place is left empty. '
    + 'A ring lights on the gap. Kabir rests his chin in his hands. The question appears: '
    + 'What order makes the elements fall into families?';
  static OPEN = opener({
    backdrop: '../../media/L01-05-01/open-bg.jpg',
    question: 'What order makes the elements fall into families?',
    duration: 10,
    camera: [[0, 672, 384, 1], [0.6, 650, 473, 1.3], [6.4, 650, 484, 1.35], [8, 672, 384, 1]],
    night: [[0, 0.4]],
    layers: [
      ...ROW1.flat(),
      ...ROW2.flat(),
      ...ring([710, 624], { t0: 4.6, r: 60, tone: 'flame' }),
      ...cast('kabir-chin-in-hands', 'right', { t: 5, h: 0.4 }),
    ],
  });
}
