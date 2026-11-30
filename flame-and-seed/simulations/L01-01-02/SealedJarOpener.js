// hand-tuned (P-105-01): jar and weight ride the pans; the flame inside the sealed jar dies
/**
 * SealedJarOpener - lesson 01-01-02 opener (motif: sealed-burn). A bit of tin burns inside a sealed jar on the balance, and the balance does not move.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, flame, ring, vessel, weigh, panAt } from '../shared/OpenerKit.js';

const BAL = [672, 520];
const OPT = { w: 420, left: 0, right: 0, full: 6, coins: false };
const LP = panAt(BAL, OPT, -1, 0), RP = panAt(BAL, OPT, 1, 0);
const fl = flame(LP, { t0: 1, h: 64, light: 220 });
fl[1].alpha = [[1, 0], [1.5, 1], [3, 1], [4.6, 0]];
fl[2].scale = [[1, 0], [1.45, 1, 'back'], [3, 1], [4.6, 0]];

export class SealedJarOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A glass jar sits sealed on one pan of the balance under the lamp, '
    + 'a brass weight on the other. Inside the jar a small flame burns, shrinks and dies, and '
    + 'the balance never moves. Ajji waits with her arms folded. The question appears: Does '
    + 'burning give something off, or take something in?';
  static OPEN = opener({
    backdrop: '../../media/part-01/opener-bg.jpg',
    question: 'Does burning give something off, or take something in?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 380, 1.35], [6.5, 640, 380, 1.4], [8, 672, 384, 1]],
    night: [[0, 0.4]],
    layers: [
      ...weigh(BAL, OPT),
      ...fl,
      ...vessel('jar', LP, { w: 110, h: 120, tone: 'lite', level: 0 }),
      { id: 'lid', kind: 'draw', at: LP, draw(ctx, { tones }) {
        ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.22; ctx.fillRect(-52, -120, 104, 118);
        ctx.globalAlpha /= 0.22;
        ctx.fillStyle = tones.gold; ctx.fillRect(-64, -134, 128, 16);
      } },
      { id: 'weight', kind: 'draw', at: RP, draw(ctx, { tones }) {
        ctx.fillStyle = tones.gold;
        ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.lineTo(24, -58); ctx.lineTo(-24, -58); ctx.closePath(); ctx.fill();
        ctx.fillRect(-9, -76, 18, 20);
        ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.3; ctx.fillRect(-34, -10, 68, 10);
      } },
      ...ring([672, 290], { t0: 5, r: 120, tone: 'gold' }),
      ...cast('ajji-arms-folded', 'right', { t: 5.4, h: 0.42 }),
    ],
  });
}
