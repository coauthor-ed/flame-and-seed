// hand-tuned (P-105-05): a hill on the greenhouse bench; three balls on the track preset
/**
 * HillOpener - lesson 05-04-01 opener (motif: ball-hill). A seedling and a hill on the bench.
 * Two balls roll down into the valley by themselves. A gold coin drops onto a third ball and it
 * climbs the other slope, uphill, to rest on the top.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, seedling, track, zip } from '../shared/OpenerKit.js';

const SY = 612, HX = 720;
const sm = (u) => u * u * (3 - 2 * u);
const cl = (v) => Math.max(0, Math.min(1, v));
// the hill: high on the left (-230), a valley at -20, a higher top on the right (+200)
const f = (x) => {
  if (x < -20) return -25 - 165 * sm(cl((-20 - x) / 200));
  return -25 - 195 * sm(cl((x + 20) / 210));
};
const opts = { f, x0: -250, x1: 250, r: 22, tone: 'water', fill: 'leaf' };

export class HillOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A seedling in a pot and a green hill stand on the greenhouse bench. '
    + 'Two blue balls roll down into the valley by themselves. A gold coin drops onto a third ball '
    + 'in the valley, and it climbs the other slope, uphill, and rests on the top. Kabir peers at it. '
    + 'The question appears: Which reactions in a seedling run uphill?';
  static OPEN = opener({
    backdrop: '../../media/L04-08-02/open-bg.jpg',
    question: 'Which reactions in a seedling run uphill?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 650, 440, 1.2], [6.5, 650, 444, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...seedling([400, SY], { h: 190 }),
      ...track([HX, SY], { ...opts, id: 'ball-a', bx: [[1.0, -225], [2.0, -60]] }),
      ...track([HX, SY], { ...opts, id: 'ball-b', base: false, bx: [[2.0, -225], [3.0, -15]] }),
      ...track([HX, SY], { ...opts, id: 'ball-c', base: false, bx: [[3.4, 28], [4.8, 235]] }),
      ...zip('coin', [HX + 28, SY - 300], [HX + 28, SY - 80], { t0: 3.0, dur: 0.4, tone: 'gold', bend: 0 }),
      ...ring([HX + 230, SY - 250], { t0: 5.6, r: 80, tone: 'gold' }),
      ...cast('kabir-peer', 'right', { t: 4.8, h: 0.42 }),
    ],
  });
}
