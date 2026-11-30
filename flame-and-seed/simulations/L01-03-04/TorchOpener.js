// hand-tuned (P-105-01): torch, beam and the coloured spot drawn here; red dim and soft, blue bright and sharp
/**
 * TorchOpener - lesson 01-03-04 opener (motif: colour-beams). Red, green, blue: the same torch, and blue is the one that stings.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring } from '../shared/OpenerKit.js';
const SPOT = [672, 428], TORCH = [520, 636];
// [tone, strength, edge softness, alpha keys]
const COLS = [
  ['flame', 0.35, 1.0, [[0.6, 0], [0.9, 1], [2.2, 1], [2.5, 0]]],
  ['leaf', 0.65, 0.5, [[2.2, 0], [2.5, 1], [3.8, 1], [4.1, 0]]],
  ['water', 1.0, 0.1, [[3.8, 0], [4.1, 1]]],
];
const ANG = Math.atan2(SPOT[1] - TORCH[1], SPOT[0] - TORCH[0]);

export class TorchOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. In a dark bedroom a torch throws a spot of red light on the wall, dim '
    + 'and soft. It changes to green, then to blue, bright and sharp. Kabir points at the '
    + 'blue spot. The question appears: Why is blue light stronger than red light?';
  static OPEN = opener({
    backdrop: '../../media/L01-03-04/open-bg.jpg',
    question: 'Why is blue light stronger than red light?',
    duration: 10,
    camera: [[0, 672, 384, 1], [0.6, 672, 448, 1.25], [6.5, 672, 448, 1.3], [8, 672, 384, 1]],
    night: [[0, 0.7]],
    layers: [
      { id: 'torch', kind: 'draw', at: TORCH, draw(ctx, { tones }) {
        ctx.rotate(ANG);
        ctx.fillStyle = tones.glass; ctx.fillRect(-70, -14, 100, 28);
        ctx.fillStyle = tones.dark; ctx.fillRect(28, -20, 26, 40);
        ctx.fillStyle = tones.lite; ctx.fillRect(-40, -16, 14, 6);
      } },
      { id: 'light', kind: 'draw', front: true, at: [0, 0], draw(ctx, { t, tones }) {
        const hx = TORCH[0] + Math.cos(ANG) * 54, hy = TORCH[1] + Math.sin(ANG) * 54;
        for (const [tone, k, soft, a] of COLS) {
          const v = kv(a, t);
          if (v <= 0.01) continue;
          ctx.save();
          ctx.globalAlpha *= v * k;
          ctx.fillStyle = tones[tone];
          // the beam: a thin cone from the torch head to the spot
          ctx.globalAlpha *= 0.22;
          ctx.beginPath(); ctx.moveTo(hx, hy + 14); ctx.lineTo(SPOT[0] + 70, SPOT[1]); ctx.lineTo(SPOT[0] - 70, SPOT[1]); ctx.closePath(); ctx.fill();
          ctx.globalAlpha /= 0.22;
          // the spot: soft rings fading out (red) or one sharp disc (blue)
          const n = 6;
          for (let i = n; i >= 1; i--) {
            const r = 70 * (1 + soft * 0.6 * (i - 1) / n);
            ctx.globalAlpha *= i === 1 ? 1 : 0.22;
            ctx.beginPath(); ctx.arc(SPOT[0], SPOT[1], r, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha /= i === 1 ? 1 : 0.22;
          }
          ctx.restore();
        }
      } },
      ...ring(SPOT, { t0: 4.1, r: 120, tone: 'water' }),
      ...cast('kabir-point', 'right', { t: 4.8, h: 0.42 }),
    ],
  });
}
