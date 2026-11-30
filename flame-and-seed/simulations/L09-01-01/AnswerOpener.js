/**
 * AnswerOpener - Epilogue, The Answer. A bright morning after the rains. The diya on the ledge has
 * been out for weeks: one last thread of smoke, then nothing. Up in the pots the plants have gone to
 * seed; a seed falls to the ledge, and it sprouts. Kabir holds a sprout of his own: he can answer
 * the question now. Config for shared/ColdOpenScene.js (format: shared/ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';

const ART = '../../media/cold-open/';
const SPOT = [770, 530];   // where the seed lands on the ledge

export class AnswerOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film for the Epilogue. On a bright morning after the rains, the clay diya '
    + 'on the ledge gives one last thread of smoke and stays out. In the pots the plants have gone to '
    + 'seed. A seed falls onto the ledge and sprouts. Kabir holds up a sprout of his own. The title '
    + 'appears: Epilogue, The Answer.';
  static OPEN = {
    world: [1344, 768],
    backdrop: '../../media/part-09/opener-bg.jpg',
    duration: 12,
    tail: 5,
    camera: [
      [0, 300, 480, 1.7], [2.6, 290, 480, 1.65], [4.4, 900, 330, 1.35, 'inOut'],
      [8.6, 920, 420, 1.45], [10.2, 672, 384, 1.0, 'inOut'],
    ],
    layers: [
      { id: 'wisp', kind: 'smoke', at: [256, 500], t0: 0.5, dur: 2.2, rise: 120 },
      { id: 'fall', kind: 'drops', at: [884, 170], to: [SPOT[0] - 884, SPOT[1] - 170], r: 9, tone: 'seed',
        dur: 0.9, times: [5.2] },
      { id: 'sprout', src: ART + 'prop-moong-sprout.webp', at: SPOT, anchor: [0.5, 0.75], h: 110, rot: -0.5,
        reveal: { at: [0.43, 0.3], r: [[6.2, 0], [7.8, 0.75, 'out']] },
        scale: [[6.2, 0.8], [7.0, 1.15, 'out'], [7.5, 1]] },
      { id: 'alive', kind: 'ring', at: SPOT, t0: 7.0, r: 110, tone: 'leaf' },
      { id: 'kabir', space: 'screen', src: ART + 'kabir-hands-cupped-sprout.webp', at: [1, 1], anchor: [1, 1],
        h: 0.5, x: [[8.0, 0.5], [8.8, 0, 'back']] },
    ],
    letters: {
      at: [0.5, 0.16], size: 44, t0: 9.8, per: 0.16,
      lines: [[['Epilogue', 'gold']], [['The'], ['Answer', 'leaf']]],
    },
  };
}
