// hand-tuned (P-105-01): seed, its flame and the weight ride the pans; the seed burns to ash and its pan rises
/**
 * LedgerOpener - lesson 01-05-05 opener (motif: burn-weigh). A seed burns on the balance, and its pan rises as it goes.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, panAt, ring, weigh } from '../shared/OpenerKit.js';
const BAL = [672, 520];
const OPT = { w: 420, left: [[1.4, 3], [4.6, 0.5]], right: 3, full: 6, coins: false };
const burnt = (t) => Math.max(0, Math.min(1, (t - 1.4) / 3.2));
const ASH = panAt(BAL, OPT, -1, 4.6);

export class LedgerOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A dry moong seed sits on one pan of the balance, level with the other. '
    + 'A small flame lights under it. As the seed burns away, its pan rises and the beam '
    + 'tips. Ajji points. The question appears: Burn it, weigh it. What was it made of?';
  static OPEN = opener({
    backdrop: '../../media/part-01/opener-bg.jpg',
    question: 'Burn it, weigh it. What was it made of?',
    duration: 10,
    camera: [[0, 672, 384, 1], [0.8, 600, 418, 1.35], [6.4, 620, 418, 1.3], [8, 672, 384, 1]],
    night: [[0, 0.4]],
    layers: [
      ...weigh(BAL, OPT),
      { id: 'seed', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
        const [x, y] = panAt(BAL, OPT, -1, t), b = burnt(t);
        ctx.fillStyle = tones.smoke;
        ctx.beginPath(); ctx.ellipse(x, y - 2, 10 + 22 * b, 3 + 6 * b, 0, Math.PI, 0); ctx.fill();
        if (b < 1) {
          ctx.fillStyle = tones.seed;
          ctx.beginPath(); ctx.ellipse(x, y - 22 * (1 - b) - 2, 34 * (1 - b), 22 * (1 - b), 0, 0, Math.PI * 2); ctx.fill();
        }
        const [rx, ry] = panAt(BAL, OPT, 1, t);
        ctx.fillStyle = tones.gold;
        ctx.beginPath(); ctx.moveTo(rx - 30, ry); ctx.lineTo(rx + 30, ry); ctx.lineTo(rx + 21, ry - 50); ctx.lineTo(rx - 21, ry - 50); ctx.closePath(); ctx.fill();
        ctx.fillRect(rx - 8, ry - 66, 16, 18);
      } },
      { id: 'burn', kind: 'draw', front: true, at: [0, 0], draw(ctx, { t, tones }) {
        const k = kv([[1, 0], [1.4, 1], [4.2, 0.8], [4.7, 0]], t);
        if (k <= 0.01) return;
        const [x, y] = panAt(BAL, OPT, -1, t);
        const h = 70 * k * (1 + 0.06 * Math.sin(t * 13.1)), lean = 4 * Math.sin(t * 5.7);
        for (const [tone, s] of [['flame', 1], ['gold', 0.6]]) {
          ctx.fillStyle = tones[tone];
          ctx.beginPath(); ctx.moveTo(0 + x, y - 10);
          ctx.bezierCurveTo(x - 26 * s, y - 16, x - 18 * s, y - 10 - h * 0.6 * s, x + lean, y - 10 - h * s);
          ctx.bezierCurveTo(x + 18 * s, y - 10 - h * 0.6 * s, x + 26 * s, y - 16, x, y - 10); ctx.fill();
        }
      } },
      { id: 'burn-glow', kind: 'glow', front: true, at: [0, 0], r: 160, tone: 'warm',
        x: [[1, 462], [4.6, ASH[0]]], y: [[1, 380], [4.6, ASH[1] - 30]], alpha: [[1, 0], [1.4, 1], [4.2, 0.8], [4.7, 0]] },
      ...ring([ASH[0], ASH[1] - 10], { t0: 4.6, r: 70, tone: 'flame' }),
      ...cast('ajji-point-explain', 'right', { t: 5, h: 0.42 }),
    ],
  });
}
