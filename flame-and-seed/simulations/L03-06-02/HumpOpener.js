// hand-tuned (P-105-03): a track with a dip and a hump; a lit match tips the marble over
/**
 * HumpOpener - lesson 03-06-02 opener (motif: hump). A marble rests in a dip behind a hump. Nothing
 * happens until a lit match nudges it; then it climbs the hump and runs all the way down the far
 * side, lower than it started, with a flash of light.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, prop, ring, track } from '../shared/OpenerKit.js';

const S = 660, X = 672;
const f = (x) => -(60 - 50 * (x + 330) / 660) + 30 * Math.exp(-(((x + 200) / 60) ** 2))
  - 130 * Math.exp(-(((x + 40) / 85) ** 2)) - 40 * Math.exp(-(((x - 330) / 50) ** 2));
const BX = [[0, -200], [2.0, -200], [2.25, -150], [2.9, -40], [3.8, 270], [4.3, 250], [4.8, 262]];

export class HumpOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A marble rests in a small dip behind a hump on a track. It stays put. '
    + 'A lit match touches it, and it climbs over the hump and runs all the way down the far side, '
    + 'lower than where it began, with a warm flash. Kabir points. The question appears: Why does '
    + 'petrol wait for the match?';
  static OPEN = opener({
    backdrop: '../../media/L03-06-02/open-bg.jpg',
    question: 'Why does petrol wait for the match?',
    duration: 10,
    camera: [[0,672,384,1],[1,700,484,1.35],[6.5,700,484,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...track([X, S], { f, x0: -330, x1: 330, bx: BX, r: 22, tone: 'flame', fill: 'glass' }),
      ...prop('prop-matchstick-lit', [X - 262, S - 50], { h: 110, rot: -0.5, alpha: [[1.0, 0], [1.3, 1], [2.4, 1], [2.8, 0]] }),
      { id: 'flash', kind: 'glow', front: true, at: [X + 180, S - 60], r: 260, tone: 'flame', alpha: [[3.2, 0], [3.8, 0.85], [5.2, 0.25]] },
      ...ring([X - 40, S - 190], { t0: 2.9, r: 100, tone: 'gold' }),
      ...cast('kabir-point', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
