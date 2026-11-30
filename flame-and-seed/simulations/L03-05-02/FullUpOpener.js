// hand-tuned (P-105-03): the spoon, grains that vanish, then grains that pile up are drawn here
/**
 * FullUpOpener - lesson 03-05-02 opener (motif: pile-up). Spoon after spoon of sugar goes into a
 * glass of water. The first spoonfuls vanish; the later ones sink and stay, a pile on the bottom.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, hz, kv, ring, vessel } from '../shared/OpenerKit.js';

const S = 560, X = 672, W = 190, H = 230, TOP = S - 6 - (H - 18) * 0.7;
const SPOONS = [1.3, 1.9, 2.5, 3.1, 3.7];       // each spoonful tips at this time
const FULL = 2.4;                                  // grains entering after this stay
const sugar = { id: 'sugar', kind: 'draw', front: true, at: [X, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.smoke; ctx.lineWidth = 1.5;
  const grain = (x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.rotate(0.785); ctx.fillRect(-s / 2, -s / 2, s, s); ctx.strokeRect(-s / 2, -s / 2, s, s); ctx.restore(); };
  SPOONS.forEach((ts, k) => {
    for (let i = 0; i < 12; i++) {
      const enter = ts + 0.25 + i * 0.02, u = (t - enter) / 1.2;
      const x = (hz(i + k * 12, 1) - 0.5) * 70;
      if (t > ts && t < enter) grain(x * 0.3, TOP - 40 + (t - ts) * 160, 6);   // falling from the spoon
      if (u < 0) continue;
      const stays = enter > FULL;
      if (!stays && u > 1) continue;
      const uu = Math.min(1, u), y = TOP + 6 + uu * (S - 14 - TOP - 6) * (stays ? 1 : 0.5 + 0.3 * hz(i, 2));
      ctx.globalAlpha = A * (stays ? 1 : (1 - uu) * (1 - uu));
      grain(x, stays && u >= 1 ? S - 12 - hz(i + k * 12, 3) * 6 * (k - 1) : y, 6);
      ctx.globalAlpha = A;
    }
  });
  // the pile on the bottom grows from the grains that stay
  const p = kv([[FULL + 1.0, 0], [SPOONS[4] + 1.6, 1]], t);
  if (p > 0) {
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.smoke; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-W / 2 + 10, S - 8); ctx.quadraticCurveTo(0, S - 8 - 46 * p, W / 2 - 10, S - 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
} };
// the spoon: dips over the rim and tips for each spoonful
const spoon = { id: 'spoon', kind: 'draw', front: true, at: [X + 20, TOP - 60], draw(ctx, { t, tones }) {
  let tip = 0;
  for (const ts of SPOONS) tip = Math.max(tip, kv([[ts - 0.2, 0], [ts, 1], [ts + 0.35, 1], [ts + 0.5, 0]], t));
  const show = kv([[1.0, 0], [1.2, 1], [4.3, 1], [4.6, 0]], t);
  if (show <= 0) return;
  ctx.globalAlpha *= show; ctx.rotate(-0.15 - 0.9 * tip);
  ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(-26, 0, 26, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 7; ctx.strokeStyle = tones.glass; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(130, -14); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.ellipse(-26, -4, 18, 7 * (1 - tip), 0, 0, Math.PI * 2); ctx.fill();
} };

export class FullUpOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A glass of water stands on a wooden bench in a garden. A spoon tips sugar '
    + 'in, again and again. The first spoonfuls sink and vanish. Later ones sink and stay, and a '
    + 'white pile grows on the bottom of the glass. Ajji stirs. The question appears: Why does '
    + 'the sugar finally stop going in?';
  static OPEN = opener({
    backdrop: '../../media/L03-05-02/open-bg.jpg',
    question: 'Why does the sugar finally stop going in?',
    duration: 10,
    camera: [[0,672,384,1],[1,700,420,1.5],[6.5,700,420,1.5],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...vessel('glass', [X, S], { w: W, h: H, level: 0.7, tone: 'water' }),
      sugar,
      spoon,
      ...ring([X, S - 30], { t0: 4.6, r: 110, tone: 'gold' }),
      ...cast('ajji-stir', 'left', { t: 4.5, h: 0.44 }),
    ],
  });
}
