// hand-tuned (P-105-03): one ink drop on still water splits into four wandering blots
/**
 * FourCoinsOpener - lesson 03-08-01 opener (motif: no-return). A drop of ink falls onto still pond
 * water and makes one dark blot. The blot breaks into four that drift apart, each on its own way,
 * growing paler. The spot where they started stays empty; none of them comes back.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring } from '../shared/OpenerKit.js';

const S = 560, X = 660, LAND = 1.2;
const GO = [[-230, -12], [-80, 46], [120, -20], [260, 34]];
const SPREAD = [[2.0, 0], [6.5, 1]];
const pond = { id: 'pond', kind: 'draw', at: [X, S], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the drop falling, then rings on the water
  if (t < LAND) {
    const y = kv([[0.6, -300], [LAND, 0]], t);
    if (t > 0.6) { ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(0, y, 10, 0, Math.PI * 2); ctx.fill(); }
  } else {
    for (let k = 0; k < 3; k++) {
      const u = (t - LAND - k * 0.35) / 1.6;
      if (u < 0 || u > 1) continue;
      ctx.strokeStyle = tones.lite; ctx.lineWidth = 3; ctx.globalAlpha = A * (1 - u);
      ctx.beginPath(); ctx.ellipse(0, 0, 30 + 150 * u, 9 + 45 * u, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // the four blots
    const s = kv(SPREAD, t);
    GO.forEach(([gx, gy], i) => {
      const x = gx * s + Math.sin(t * 1.1 + i * 2.1) * 14 * s, y = gy * s + Math.cos(t * 0.9 + i) * 5 * s;
      const r = 16 + 30 * s;
      ctx.fillStyle = tones.dark; ctx.globalAlpha = A * (0.85 - 0.5 * s);
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = A * (0.3 - 0.2 * s);
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    });
    // where they began: an empty dashed ring
    ctx.globalAlpha = A * kv([[5.0, 0], [5.6, 0.8]], t); ctx.strokeStyle = tones.gold; ctx.lineWidth = 3; ctx.setLineDash([10, 9]);
    ctx.beginPath(); ctx.ellipse(0, 0, 40, 14, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.globalAlpha = A;
} };

export class FourCoinsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A drop of ink falls onto still pond water and makes one dark blot. The '
    + 'blot breaks into four that drift apart, each its own way, growing larger and paler. The spot '
    + 'where they began is marked with a dashed ring, and it stays empty. Kabir folds his arms. The '
    + 'question appears: Why does the ink never gather back?';
  static OPEN = opener({
    backdrop: '../../media/L03-08-01/open-bg.jpg',
    question: 'Why does the ink never gather back?',
    duration: 10,
    camera: [[0,672,384,1],[1,672,448,1.35],[6.5,672,448,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      pond,
      ...ring([X, S], { t0: 5.4, r: 90, tone: 'gold' }),
      ...cast('kabir-arms-crossed', 'right', { t: 4.5, h: 0.42 }),
    ],
  });
}
