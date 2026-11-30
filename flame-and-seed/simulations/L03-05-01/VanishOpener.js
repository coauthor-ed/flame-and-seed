// hand-tuned (P-105-03): the sugar grains that sink through the water and fade away are drawn here
/**
 * VanishOpener - lesson 03-05-01 opener (motif: vanish). Sugar pours into a glass of water. The
 * grains sink, thin out and vanish before they reach the bottom; the water stays clear.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, hz, ring, vessel } from '../shared/OpenerKit.js';

const S = 540, X = 672, W = 180, H = 220, TOP = S - 6 - (H - 18) * 0.7, T0 = 1.5, T1 = 3.0;
// grains: each enters the water at its own time, sinks and fades over 1.3 s
const sink = { id: 'sink', kind: 'draw', front: true, at: [X, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.smoke; ctx.lineWidth = 1.5;
  for (let i = 0; i < 40; i++) {
    const born = T0 + 0.35 + (T1 - T0) * (i / 40);
    const u = (t - born) / 1.3;
    if (u < 0 || u > 1) continue;
    const x = (hz(i, 1) - 0.5) * 60 + Math.sin(u * 5 + i) * 6 * u;
    const y = TOP + 6 + u * (H * 0.45) * (0.6 + 0.6 * hz(i, 2));
    const s = 5.5 * (1 - u * 0.8);
    ctx.globalAlpha = A * (1 - u) * (1 - u);
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.785); ctx.fillRect(-s / 2, -s / 2, s, s); ctx.strokeRect(-s / 2, -s / 2, s, s); ctx.restore();
  }
  ctx.globalAlpha = A;
} };
// the falling stream above the water
const fall = { id: 'fall', kind: 'draw', at: [X, 0], draw(ctx, { t, tones }) {
  if (t < T0 || t > T1 + 0.4) return;
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.smoke; ctx.lineWidth = 1.5;
  for (let i = 0; i < 14; i++) {
    const u = ((t - T0) * 2.2 + i / 14) % 1, born = T0 + (i / 14) / 2.2;
    if (t < born || t - u / 2.2 > T1) continue;
    const y = 200 + (TOP - 200) * u * u, x = (hz(i, 4) - 0.5) * 14;
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.785); ctx.fillRect(-3, -3, 6, 6); ctx.strokeRect(-3, -3, 6, 6); ctx.restore();
  }
} };

export class VanishOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A glass of water stands on the stone rim of a village well. Sugar pours '
    + 'into it. The white grains sink, grow faint and vanish before they reach the bottom, and the '
    + 'water stays clear. Kabir slides in with a magnifying lens. The question appears: Where did '
    + 'the sugar go?';
  static OPEN = opener({
    backdrop: '../../media/L03-05-01/open-bg.jpg',
    question: 'Where did the sugar go?',
    duration: 10,
    camera: [[0,672,384,1],[1,700,420,1.5],[6.5,700,420,1.5],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      fall,
      ...vessel('glass', [X, S], { w: W, h: H, level: 0.7, tone: 'water' }),
      sink,
      ...ring([X, S - 80], { t0: 3.6, r: 110, tone: 'gold' }),
      ...cast('kabir-lens', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
