// hand-tuned (P-105-08): a red and a white flower, a pink child between, then a red, two pink and a white grandchild
/**
 * PinkFlowersOpener - lesson 08-04-03 opener (motif: blend-flowers). On the garden bench a red flower
 * and a white flower. Pollen crosses between them, and a pink flower rises in the middle: neither
 * colour won. Then four small flowers come up from the pink one's seeds: one red, two pink, one white.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, zip } from '../shared/OpenerKit.js';

const SY = 615;
const KIDS = [[536, 'red'], [596, 'pink'], [748, 'pink'], [808, 'white']];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

function flower(ctx, tones, x, h, kind, g, s = 1) {   // stem of height h from the bench, five petals, gold heart
  if (g <= 0) return;
  ctx.strokeStyle = tones.leaf; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, SY - 2); ctx.lineTo(x, SY - h * g); ctx.stroke();
  ctx.fillStyle = tones.leaf; ctx.beginPath(); ctx.ellipse(x + 16 * s, SY - h * g * 0.45, 16 * s, 7 * s, -0.5, 0, Math.PI * 2); ctx.fill();
  const fy = SY - h * g, r = 22 * s * g;
  for (let k = 0; k < 5; k++) {
    const a = k * Math.PI * 2 / 5 - Math.PI / 2;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, fy + Math.sin(a) * r, r * 0.85, 0, Math.PI * 2);
    ctx.fillStyle = kind === 'red' ? tones.flame : tones.lite; ctx.fill();
    if (kind === 'pink') { ctx.globalAlpha *= 0.45; ctx.fillStyle = tones.flame; ctx.fill(); ctx.globalAlpha /= 0.45; }
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(x, fy, r * 0.5, 0, Math.PI * 2); ctx.fill();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * cl(t / 0.4);
  flower(ctx, tones, 420, 240, 'red', 1); flower(ctx, tones, 924, 240, 'white', 1);
  ctx.globalAlpha = A;
  flower(ctx, tones, 672, 220, 'pink', sm(cl((t - 2.8) / 1.0)));
  KIDS.forEach(([x, kind], i) => flower(ctx, tones, x, 100, kind, sm(cl((t - 4.2 - i * 0.2) / 0.7)), 0.7));
} };

export class PinkFlowersOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the garden bench stand a red flower and a white flower. Gold pollen '
    + 'crosses between them, and a pink flower rises in the middle: neither colour won. Then four small '
    + 'flowers come up: one red, two pink and one white. Ajji watches. The question appears: Is every '
    + 'trait one gene and one winner?';
  static OPEN = opener({
    backdrop: '../../media/L03-02-03/open-bg.jpg',
    question: 'Is every trait one gene and one winner?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 448, 1.2], [6.5, 672, 448, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...zip('pollen', [420, SY - 240], [924, SY - 240], { t0: 1.4, dur: 1.0, tone: 'gold', bend: -110 }),
      ...ring([672, SY - 150], { t0: 5.8, r: 220, tone: 'flame' }),
      ...cast('ajji-stand-watch', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
