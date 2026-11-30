// hand-tuned (P-105-05): levels move together; the pump runs three times
/**
 * PumpOpener - lesson 05-02-03 opener (motif: uphill-lift). Two jars on the well platform, one
 * full, one nearly empty. Water leaks from the full one into the empty one until they near level;
 * then gold sparks carry it back, jar by jar, uphill.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, pour, ring, vessel, zip } from '../shared/OpenerKit.js';

const SY = 540, LX = 470, RX = 830, H = 190;
const PUMP = [3.6, 4.2, 4.8];

export class PumpOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two glass jars stand on the well platform: the left one full, the '
    + 'right one nearly empty. Water leaks across from the full jar into the empty one, and the '
    + 'two levels come close. Then gold sparks run back over the top, one after another, and the '
    + 'water climbs back into the left jar. Kabir peers at them. The question appears: What stops '
    + 'sodium and potassium from levelling?';
  static OPEN = opener({
    backdrop: '../../media/L03-05-01/open-bg.jpg',
    question: 'What stops sodium and potassium from levelling?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 650, 400, 1.2], [6.5, 650, 404, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...vessel('left', [LX, SY], { w: 170, h: H, level: [[1.0, 0.9], [3.1, 0.6], [3.6, 0.6], [5.4, 0.88]], tone: 'water' }),
      ...vessel('right', [RX, SY], { w: 170, h: H, level: [[1.0, 0.15], [3.1, 0.45], [3.6, 0.45], [5.4, 0.17]], tone: 'water' }),
      ...pour('leak', [LX + 70, SY - H + 8], [RX - 40, SY - 60], { on: [[1.0, 3.0]], tone: 'water', liquid: true }),
      ...PUMP.flatMap((t0, i) => zip('pump' + i, [RX, SY - 70], [LX, SY - H + 30], { t0, dur: 0.55, tone: 'gold', bend: -150 })),
      ...ring([LX, SY - 120], { t0: 5.8, r: 130, tone: 'gold' }),
      ...cast('kabir-peer', 'right', { t: 4.8, h: 0.42 }),
    ],
  });
}
