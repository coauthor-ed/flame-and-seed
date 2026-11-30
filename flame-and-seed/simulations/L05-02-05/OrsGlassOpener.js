// hand-tuned (P-105-05): the swirl in the glass is drawn here
/**
 * OrsGlassOpener - lesson 05-02-05 opener (motif: stir-glass). A glass of water on the kitchen
 * counter. Sugar pours in, then a pinch of salt; a slow swirl mixes both and clears to a plain
 * drink.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, pour, ring, vessel, hz } from '../shared/OpenerKit.js';

const SY = 585, GX = 700, W = 150, H = 200;
const cl = (v) => Math.max(0, Math.min(1, v));

const swirl = { id: 'swirl', kind: 'draw', at: [GX, SY - 70], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // grains settle on the floor until the swirl lifts them, then they fade into the water
  const settled = cl((t - 1.4) / 2.2), mix = cl((t - 3.6) / 0.6), gone = cl((t - 4.4) / 1.2);
  for (let i = 0; i < 26; i++) {
    const salt = i % 3 === 0, a0 = hz(i, 4) * 6.28, rr = 12 + hz(i, 5) * 48;
    const ang = a0 + (t - 3.6) * 2.6 * mix * (1 - rr / 90);
    const fx = (hz(i, 6) - 0.5) * (W - 30), fy = 58 - hz(i, 7) * 8;
    const sx = Math.cos(ang) * rr, sy = Math.sin(ang) * rr * 0.35 - 10 + hz(i, 8) * 40 - 20;
    const x = fx + (sx - fx) * mix, y = fy + (sy - fy) * mix;
    const show = (salt ? cl((t - 2.9) / 0.4) : settled * (hz(i, 9) < settled ? 1 : 0)) * (1 - gone);
    if (show <= 0) continue;
    ctx.globalAlpha = A * show; ctx.fillStyle = salt ? tones.warm : tones.lite;
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  if (mix > 0 && gone < 1) {
    ctx.globalAlpha = A * 0.5 * (1 - gone); ctx.strokeStyle = tones.lite; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) { const a = k * 0.3 + t * 2.5, r = 8 + k * 1.3; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.35); }
    ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class OrsGlassOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A glass of water stands on the kitchen counter in the evening. '
    + 'White sugar pours in and settles on the bottom, then a small pinch of salt. A slow swirl '
    + 'lifts the grains and they vanish into the water, leaving a clear drink. Ajji stirs. The '
    + 'question appears: Why does the drink need sugar and salt?';
  static OPEN = opener({
    backdrop: '../../media/L04-02-04/open-bg.jpg',
    question: 'Why does the drink need sugar and salt?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 440, 1.35], [6.5, 700, 444, 1.35], [8, 672, 384, 1]],
    night: [[0, 0.4]],
    layers: [
      ...vessel('glass', [GX, SY], { w: W, h: H, level: [[0.5, 0.6], [3.8, 0.66]], tone: 'water' }),
      swirl,
      ...pour('sugar', [GX - 20, SY - 330], [GX, SY - 110], { on: [[1.2, 2.6]], tone: 'lite', n: 14 }),
      ...pour('salt', [GX + 25, SY - 330], [GX, SY - 110], { on: [[2.8, 3.3]], tone: 'warm', n: 6 }),
      ...ring([GX, SY - 100], { t0: 5.6, r: 130, tone: 'lite' }),
      ...cast('ajji-stir', 'left', { t: 4.0, h: 0.43 }),
    ],
  });
}
