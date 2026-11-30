// hand-tuned (P-105-04): the ladder, its two-piece rungs and the bulge are drawn here, on the floor
/**
 * RungsOpener - lesson 04-08-05 opener (motif: rungs). A ladder stands on the floor. Every rung is
 * one long piece and one short piece end to end, so the rails stay straight. Then the two middle
 * rungs become two long pieces each, and the rails bulge outward around them.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const S = 650, LX = 570, RX = 794, GAP = RX - LX, N = 8, DY = 30, Y0 = S - 32, SWAP = 3.5;
const LONG = 134;
const BULGE = [0, 3, 10, 22, 22, 10, 3, 0];
const cl = (v) => Math.max(0, Math.min(1, v));
const back = (u) => { const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };

function bar(ctx, tones, x0, x1, y, tone, a) {
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * a;
  ctx.fillStyle = tones.dark; ctx.fillRect(x0, y - 8, x1 - x0, 16);
  ctx.fillStyle = tones[tone]; ctx.fillRect(x0 + 2, y - 5, x1 - x0 - 4, 10);
  ctx.globalAlpha = A;
}

const ladder = { id: 'ladder', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const sw = t < SWAP ? 0 : back(cl((t - SWAP) / 1.5));
  const b = BULGE.map((v) => v * sw);
  const ys = Array.from({ length: N }, (_, k) => Y0 - k * DY);
  const grow = (k) => cl((t - 0.4 - k * 0.12) / 0.3);
  ctx.globalAlpha = A * 0.25; ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse((LX + RX) / 2, S - 2, GAP / 2 + 40, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
  // rungs: long + short, the long piece on alternate sides; the middle two turn long + long
  for (let k = 0; k < N; k++) {
    const g = grow(k);
    if (g <= 0) continue;
    const l = LX - b[k], r = RX + b[k], y = ys[k];
    const mid = k === 3 || k === 4;
    const longLeft = k % 2 === 0;
    if (mid && sw > 0) {
      const c = (l + r) / 2;
      bar(ctx, tones, l, c, y, 'leaf', g);
      bar(ctx, tones, c, r, y, 'leaf', g);
    } else if (longLeft) {
      bar(ctx, tones, l, l + LONG, y, 'leaf', g); bar(ctx, tones, l + LONG, r, y, 'warm', g);
    } else {
      bar(ctx, tones, l, r - LONG, y, 'warm', g); bar(ctx, tones, r - LONG, r, y, 'leaf', g);
    }
  }
  // the rails, through the rung ends, standing on the floor
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const pts = [[s < 0 ? LX : RX, S - 2], ...ys.map((y, k) => [s < 0 ? LX - b[k] : RX + b[k], y]), [s < 0 ? LX : RX, Y0 - N * DY + 6]];
    for (const [w, c] of [[16, tones.dark], [10, tones.glass]]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
      pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
      ctx.stroke();
    }
  }
  ctx.globalAlpha = A;
} };

export class RungsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A ladder stands on the floor. Every rung is one long green piece and one '
    + 'short orange piece end to end, and the rails stay straight. Then the two middle rungs become two long '
    + 'pieces each, and the rails bulge outward around them. Kabir points. The question appears: Why is the '
    + 'helix the same width everywhere?';
  static OPEN = opener({
    backdrop: '../../media/L04-08-05/open-bg.jpg',
    question: 'Why is the helix the same width everywhere?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 468, 1.3], [6.5, 690, 472, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ladder,
      ...ring([(LX + RX) / 2, Y0 - 3.5 * DY], { t0: 5.4, r: 160, tone: 'flame' }),
      ...cast('kabir-point', 'left', { t: 5.0, h: 0.43 }),
    ],
  });
}
