// hand-tuned (P-105-01): sugar heap grows in the glass; LED and battery wired by ledCircuit, never lit
/**
 * SugarOpener - lesson 01-04-04 opener (motif: pour-nothing). Spoon after spoon of sugar goes in, and the LED stays dark.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ledCircuit, pour, ring, vessel } from '../shared/OpenerKit.js';
const S = 560, G = 600;

export class SugarOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Sugar pours into a glass of water, again and again, until it piles up '
    + 'at the bottom. The wires are in it. The LED beside it never flickers. Kabir slumps, '
    + 'glum. The question appears: Why does sugar water never light the LED?';
  static OPEN = opener({
    backdrop: '../../media/L01-04-04/open-bg.jpg',
    question: 'Why does sugar water never light the LED?',
    duration: 10,
    camera: [[0, 700, 468, 1.3], [5, 740, 468, 1.35], [8, 700, 384, 1]],
    night: [[0, 0.15]],
    layers: [
      ...vessel('glass', [G, S], { w: 130, h: 170, tone: 'water', level: [[0.4, 0.6], [1, 0.6], [5, 0.72]] }),
      { id: 'sludge', kind: 'draw', at: [G, S - 6], draw(ctx, { t, tones }) {
        const u = kv([[1.4, 0], [5.4, 1]], t);
        if (u <= 0.01) return;
        ctx.fillStyle = tones.lite;
        ctx.beginPath(); ctx.ellipse(0, 0, 56, 34 * u, 0, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = tones.dark; ctx.globalAlpha *= 0.3; ctx.lineWidth = 2; ctx.stroke();
      } },
      ...pour('sugar', [G, 250], [G, 460], { on: [[1, 1.8], [2.6, 3.4], [4.2, 5]], tone: 'lite' }),
      ...ledCircuit([880, S - 63], [880, S - 32], { probes: [[G - 30, 535], [G + 30, 535]], lit: 0 }),
      ...ring([880, S - 63 - 71], { t0: 5.2, r: 85, tone: 'water' }),
      ...cast('kabir-glum', 'left', { t: 5.4, h: 0.42 }),
    ],
  });
}
