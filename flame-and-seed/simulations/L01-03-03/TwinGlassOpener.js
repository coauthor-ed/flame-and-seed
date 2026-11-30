// hand-tuned (P-105-01): the two glasses land on the pans and ride them as the beam tips
/**
 * TwinGlassOpener - lesson 01-03-03 opener (motif: weigh-twins). Two glasses of water that look the same, and the balance tips.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, panAt, ring, vessel, weigh } from '../shared/OpenerKit.js';
const BAL = [672, 520];
const OPT = { w: 440, left: [[1.2, 0], [1.4, 10]], right: [[2.2, 0], [2.4, 10], [3.4, 11]], full: 6, coins: false };
const GLASS = vessel('g', [0, 0], { w: 80, h: 110, tone: 'water', level: 0.8 })[0];
const glass = (side, t0) => ({ id: 'glass' + side, kind: 'draw', at: [0, 0], draw(ctx, p) {
  if (p.t < t0 - 0.45) return;
  const [x, y] = panAt(BAL, OPT, side, p.t);
  ctx.globalAlpha *= Math.min(1, (p.t - t0 + 0.45) / 0.2);
  ctx.translate(x, y + kv([[t0 - 0.45, -160], [t0, 0, 'in']], p.t));
  GLASS.draw(ctx, p);
} });
const RING = panAt(BAL, OPT, 1, 4.4);

export class TwinGlassOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two glasses of water that look exactly alike go on the two pans of a '
    + 'balance. The beam tips, just a little, toward one of them. Kabir peers at it. The '
    + 'question appears: Same water, same recipe. Why is one heavier?';
  static OPEN = opener({
    backdrop: '../../media/part-01/opener-bg.jpg',
    question: 'Same water, same recipe. Why is one heavier?',
    duration: 10,
    camera: [[0, 672, 384, 1], [2.4, 672, 428, 1.3], [6.4, 760, 428, 1.35], [8, 672, 384, 1]],
    night: [[0, 0.35]],
    layers: [
      ...weigh(BAL, OPT),
      glass(-1, 1.2),
      glass(1, 2.2),
      ...ring([RING[0], RING[1] - 55], { t0: 4.4, r: 90, tone: 'flame' }),
      ...cast('kabir-peer', 'left', { t: 4.8, h: 0.44 }),
    ],
  });
}
