// hand-tuned (P-105-04): the fizzing glass, its tip and the faint gas stream are drawn here
/**
 * SnuffOpener - lesson 04-02-04 opener (motif: snuff). A diya burns in a dark room. Beside it a
 * glass fizzes. The glass is carried over and tipped, though nothing seems to pour; a faint
 * stream sinks onto the flame, and the flame goes out.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, flame, bubbles, kv, hz } from '../shared/OpenerKit.js';

const S = 585, FX = 600, W = 100, H = 140, OUT = 4.1;
const gx = (t) => kv([[2.4, 900], [3.0, 740]], t);
const tip = (t) => kv([[2.9, 0], [3.4, -0.85], [4.6, -0.85], [5.1, 0]], t);
const gy = (t) => S - kv([[2.4, 0], [2.9, 70], [4.6, 70], [5.1, 0]], t);
const glass = { id: 'glass', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const x = gx(t), y = gy(t), a = tip(t);
  // the gas: faint grains sinking from the rim to the flame while the glass is tipped
  const mx = x + Math.cos(a) * (-W / 2) - Math.sin(a) * (-H), my = y + Math.sin(a) * (-W / 2) + Math.cos(a) * (-H);
  const on = Math.min(1, Math.max(0, (t - 3.2) / 0.3)) * Math.min(1, Math.max(0, (4.8 - t) / 0.3));
  if (on > 0) {
    const A = ctx.globalAlpha;
    ctx.fillStyle = tones.lite;
    for (let i = 0; i < 16; i++) {
      const u = ((t - 3.2) * 0.9 + i / 16) % 1;
      const px = mx + (FX - mx) * u + Math.sin(u * 7 + i) * 10, py = my + (S - 70 - my) * u * u + (hz(i, 4) - 0.5) * 16;
      ctx.globalAlpha = A * on * 0.4 * Math.sin(Math.PI * u);
      ctx.beginPath(); ctx.arc(px, py, 7 + 6 * u, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = A;
  }
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = tones.water; ctx.globalAlpha *= 0.55; ctx.fillRect(-W / 2 + 6, -48, W - 12, 42); ctx.globalAlpha /= 0.55;
  ctx.strokeStyle = tones.glass; ctx.lineWidth = 6; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-W / 2, -H); ctx.lineTo(-W / 2, 0); ctx.lineTo(W / 2, 0); ctx.lineTo(W / 2, -H); ctx.stroke();
  ctx.restore();
} };

export class SnuffOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. In a dark room a diya burns on a table. Beside it a glass fizzes with '
    + 'bubbles. The glass is lifted over the flame and tipped. Nothing seems to pour, but a faint stream '
    + 'sinks onto the flame, and the flame goes out in a wisp of smoke. Kabir cups his hands. The '
    + 'question appears: Why does carbon dioxide put out a flame?';
  static OPEN = opener({
    backdrop: '../../media/L04-02-04/open-bg.jpg',
    question: 'Why does carbon dioxide put out a flame?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 730, 470, 1.3], [6.5, 730, 476, 1.3], [8, 672, 384, 1]],
    night: [[0, 0.45]],
    layers: [
      ...flame([FX, S], { t0: 0.5, h: 100, out: OUT }),
      ...bubbles([900, S - 8], { t0: 0.9, dur: 1.4, n: 10, rise: 40, w: 70 }),
      glass,
      ...ring([FX, S - 60], { t0: 5.2, r: 110, tone: 'water' }),
      ...cast('kabir-hands-cupped', 'left', { t: 4.5, h: 0.43 }),
    ],
  });
}
