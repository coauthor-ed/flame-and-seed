// hand-tuned (P-105-01): two charges and the band between them drawn here; pulled apart, let go, snap
/**
 * SnapOpener - lesson 01-02-04 opener (motif: snap-back). Two charges pulled apart snap back together like a rubber band.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring } from '../shared/OpenerKit.js';
const Y = 540, R = 30;
const D = [[1, 30], [3.4, 260], [3.8, 260], [4, 30, 'in']];

export class SnapOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two glowing balls, one plus and one minus in colour, sit together over '
    + 'the table. They are pulled apart slowly, as if on a stretched band, and then let go. '
    + 'They snap back together with a flash. Kabir counts on his fingers. The question '
    + 'appears: Pull two charges apart. Where is the energy kept?';
  static OPEN = opener({
    backdrop: '../../media/L01-02-04/open-bg.jpg',
    question: 'Pull two charges apart. Where is the energy kept?',
    duration: 10,
    camera: [[0, 672, 384, 1], [0.8, 672, 438, 1.25], [3.6, 672, 419, 1.1], [4.1, 672, 448, 1.4], [8, 672, 384, 1]],
    night: [[0, 0.45]],
    layers: [
      { id: 'charges', kind: 'draw', front: true, at: [672, Y], draw(ctx, { t, tones }) {
        const d = kv(D, t);
        if (d > R + 4) {
          const thin = Math.max(2, 16 * R / d);
          const hum = t > 3.4 && t < 3.85 ? Math.sin(t * 60) * 5 : 0;
          ctx.strokeStyle = tones.gold; ctx.lineCap = 'round'; ctx.lineWidth = thin; ctx.globalAlpha *= 0.75;
          ctx.beginPath(); ctx.moveTo(-d, 0); ctx.quadraticCurveTo(0, hum * 2, d, 0); ctx.stroke();
          ctx.globalAlpha /= 0.75;
        }
        for (const [x, tone] of [[-d, 'warm'], [d, 'water']]) {
          ctx.fillStyle = tones[tone]; ctx.beginPath(); ctx.arc(x, 0, R, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.6;
          ctx.beginPath(); ctx.arc(x - 10, -10, 8, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha /= 0.6;
        }
      } },
      ...ring([672, Y], { t0: 4, r: 130, tone: 'gold' }),
      ...cast('kabir-count-fingers', 'left', { t: 4.6, h: 0.42 }),
    ],
  });
}
