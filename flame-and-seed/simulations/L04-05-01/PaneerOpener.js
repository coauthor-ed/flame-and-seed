// hand-tuned (P-105-04): the pot and what happens on the milk's surface are drawn here
/**
 * PaneerOpener - lesson 04-05-01 opener (motif: curdle). A pot of milk heats on the hearth fire.
 * Half a nimbu appears over it and three drops fall in. White clumps gather in a clear, pale green
 * whey, then knit together into one slab.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, heat, prop, drops, hz } from '../shared/OpenerKit.js';

const S = 490, PX = 600, PB = S - 26, PH = 120, MY = PB - PH;   // pot bottom, mouth y
const cl = (v) => Math.max(0, Math.min(1, v));
const pot = { id: 'pot', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // three hearth stones the pot sits on
  ctx.fillStyle = tones.dark;
  for (const dx of [-90, 0, 90]) { ctx.beginPath(); ctx.ellipse(PX + dx, S - 12, 26, 16, 0, 0, Math.PI * 2); ctx.fill(); }
  // the body
  ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(PX - 115, MY); ctx.bezierCurveTo(PX - 140, PB - 20, PX - 90, PB, PX, PB);
  ctx.bezierCurveTo(PX + 90, PB, PX + 140, PB - 20, PX + 115, MY); ctx.closePath(); ctx.fill(); ctx.stroke();
  // the surface: milk turns to clear whey as white clumps gather, then knit into one slab
  const sep = cl((t - 3.0) / 1.5), knit = cl((t - 4.8) / 1.0);
  ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.ellipse(PX, MY, 112, 22, 0, 0, Math.PI * 2); ctx.fill();
  if (sep > 0) {
    ctx.globalAlpha = A * 0.55 * sep; ctx.fillStyle = tones.leaf;
    ctx.beginPath(); ctx.ellipse(PX, MY, 112, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A;
    for (let i = 0; i < 9; i++) {
      const bx = PX + (hz(i, 1) - 0.5) * 170, by = MY + (hz(i, 2) - 0.5) * 26;
      const x = bx + (PX - bx) * knit * 0.85, y = by + (MY - by) * knit * 0.85;
      const r = (9 + 6 * hz(i, 3)) * sep * (1 + knit * 0.4);
      ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.glass; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r * 0.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(PX, MY, 115, 23, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = A;
} };

export class PaneerOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A pot of milk heats on the hearth fire. Half a nimbu appears above it '
    + 'and three drops fall into the milk. White clumps form in a clear, pale green liquid, then drift '
    + 'together into one white slab. Ajji stirs. The question appears: What is the white stuff in milk?';
  static OPEN = opener({
    backdrop: '../../media/L02-04-02/open-bg.jpg',
    question: 'What is the white stuff in milk?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 380, 1.35], [6.5, 640, 386, 1.35], [8, 672, 384, 1]],
    night: [[0, 0.2]],
    layers: [
      ...heat([PX, S - 6], { w: 200, n: 7, h: 50, t0: 0.4, light: 180 }),
      pot,
      ...prop('prop-lemon-half', [PX + 40, MY - 110], { h: 80, alpha: [[1.4, 0], [1.8, 1], [3.8, 1], [4.2, 0]] }),
      ...drops([PX + 40, MY], { times: [2.2, 2.6, 3.0], xs: [0, -6, 6], from: 105, r: 7, tone: 'gold', stay: false }),
      ...ring([PX, MY], { t0: 5.8, r: 150, tone: 'lite' }),
      ...cast('ajji-stir', 'right', { t: 5.0, h: 0.43 }),
    ],
  });
}
