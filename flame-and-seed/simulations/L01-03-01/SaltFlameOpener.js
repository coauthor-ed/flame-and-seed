// hand-tuned (P-105-01): each pinch tints the flame (a tinted flame shape + glow; lilac = water over flame)
/**
 * SaltFlameOpener - lesson 01-03-01 opener (motif: flame-colour). Each pinch of white powder turns the flame a different colour.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, drops, flame, kv } from '../shared/OpenerKit.js';
const F = [672, 655];
// [tone, alpha keys]: yellow, then lilac (water laid over flame), then brick red
const TINTS = [
  ['gold', [[1.9, 0], [2.1, 1], [2.9, 1], [3.3, 0]]],
  ['flame', [[3.5, 0], [3.7, 0.6], [4.5, 0.6], [4.9, 0]]],
  ['water', [[3.5, 0], [3.7, 0.75], [4.5, 0.75], [4.9, 0]]],
  ['flame', [[5.1, 0], [5.3, 1], [6.6, 1], [7.2, 0]]],
];
const tint = ([tone, a], i) => ({ id: 'tint' + i, kind: 'draw', front: true, at: [F[0], F[1] - 66], draw(ctx, { t, tones }) {
  const k = kv(a, t);
  if (k <= 0.01) return;
  const s = 1.15 + 0.05 * Math.sin(t * 13.1), lean = 4 * Math.sin(t * 5.7);
  ctx.globalAlpha *= 0.7 * k; ctx.fillStyle = tones[tone];
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-34, -8, -26, -70 * s, lean, -112 * s);
  ctx.bezierCurveTo(26, -70 * s, 34, -8, 0, 0); ctx.fill();
} });
const glow = ([tone, a], i) => ({ id: 'tglow' + i, kind: 'glow', front: true, at: [F[0], F[1] - 110], r: 230, tone, alpha: a });

export class SaltFlameOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A small flame burns on the kitchen counter. A pinch of white powder '
    + 'falls into it and the flame flares yellow. A second pinch, and it flares lilac; a '
    + 'third, brick red. Kabir watches. The question appears: How can a flame tell white '
    + 'powders apart?';
  static OPEN = opener({
    backdrop: '../../media/L01-03-01/open-bg.jpg',
    question: 'How can a flame tell white powders apart?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 512, 1.5], [5.4, 672, 520, 1.55], [8, 672, 384, 1]],
    night: [[0, 0.55]],
    layers: [
      ...flame(F, { t0: 0.4, h: 120, light: 340 }),
      ...TINTS.map(glow),
      ...TINTS.map(tint),
      ...drops([672, 575], { times: [1.4, 3, 4.6], xs: [0, -6, 6], from: 200, r: 8, tone: 'lite', stay: false }),
      ...cast('kabir-stand-watch', 'left', { t: 5.6, h: 0.44 }),
    ],
  });
}
