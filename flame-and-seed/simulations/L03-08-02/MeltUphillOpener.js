// hand-tuned (P-105-03): ice block on a steel plate, warm air drawn in, the puddle spreading
/**
 * MeltUphillOpener - lesson 03-08-02 opener (motif: melt-spread). A block of ice sits on a steel
 * plate on a sherbet stall. Wavy lines of warm air flow into it from both sides. The block shrinks
 * and its water spreads into a wide, flat puddle.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring, sun } from '../shared/OpenerKit.js';

const S = 496, X = 600, MELT = [[1.4, 0], [5.0, 1]];
const ice = { id: 'ice', kind: 'draw', at: [X, S], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, m = kv(MELT, t);
  // the plate
  ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -8, 200, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // the puddle, spreading flat
  ctx.fillStyle = tones.water; ctx.globalAlpha = A * 0.7 * Math.min(1, m * 4);
  ctx.beginPath(); ctx.ellipse(6, -8, 40 + 150 * m, 6 + 13 * m, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
  // the block: shrinks, edges soften
  const k = Math.sqrt(Math.max(0, 1 - m));
  if (k > 0.04) {
    const w = 130 * k, h = 110 * k, d = 26 * k;
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.water; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.roundRect(-w / 2, -10 - h, w, h, 6 + 20 * m); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w / 2 + 4, -10 - h); ctx.lineTo(-w / 2 + d, -10 - h - d * 0.7); ctx.lineTo(w / 2 + d, -10 - h - d * 0.7);
    ctx.lineTo(w / 2 + d, -10 - d * 0.7); ctx.lineTo(w / 2, -10); ctx.stroke();
    ctx.fillStyle = tones.water; ctx.globalAlpha = A * 0.35; ctx.fillRect(-w / 2 + 12, -h + 4, 10, h - 30);
    ctx.globalAlpha = A;
  }
} };
const air = { id: 'air', kind: 'draw', at: [X, S - 60], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, on = kv([[1.0, 0], [1.4, 1], [4.6, 1], [5.2, 0]], t);
  if (on <= 0) return;
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), u = ((t * 0.7 + row * 0.33) % 1);
    const x0 = side * (300 - 170 * u), y0 = -50 + row * 40;
    ctx.globalAlpha = A * on * Math.sin(Math.PI * u);
    ctx.beginPath();
    for (let j = 0; j <= 12; j++) { const x = x0 + side * j * 8, y = y0 + Math.sin(j * 1.2 + t * 6) * 6; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0 - side * 2 + side * 10, y0 - 9); ctx.lineTo(x0 - side * 6, y0); ctx.lineTo(x0 - side * 2 + side * 10, y0 + 9); ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class MeltUphillOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A block of ice sits on a steel plate at a sherbet stall in the hot '
    + 'afternoon. Wavy lines of warm air flow into it from both sides. The block shrinks and its '
    + 'water spreads out into a wide, flat puddle. Kabir looks glum. The question appears: How can '
    + 'ice melt if melting is uphill?';
  static OPEN = opener({
    backdrop: '../../media/L03-08-02/open-bg.jpg',
    question: 'How can ice melt if melting is uphill?',
    duration: 10,
    camera: [[0,672,384,1],[1,660,384,1.35],[6.5,660,384,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...sun([[0, X - 40, S - 160]], { r: 260, alpha: 0.5 }),
      ice,
      air,
      ...ring([X, S - 30], { t0: 4.6, r: 150, tone: 'gold' }),
      ...cast('kabir-glum', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
