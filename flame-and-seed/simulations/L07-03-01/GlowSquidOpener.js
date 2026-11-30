// hand-tuned (P-105-07): the signal dots that thicken with the crowd and the glow that comes on all at once
/**
 * GlowSquidOpener - lesson 07-03-01 opener (motif: glow-grows). By moonlight a single dark cell sits on
 * the rock. It divides again and again until a row of eight fills the rock. Each cell gives off small
 * pale dots, so the dots thicken as the crowd grows. Then the whole crowd lights up at the same moment.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, cells, hz } from '../shared/OpenerKit.js';

const AT = [672, 628], R = 64, SPLITS = [1.0, 2.0, 3.0], LIT = 4.4;
const RR = R / Math.pow(Math.SQRT2, 3), SPAN = RR * 2.3;
const cl = (v) => Math.max(0, Math.min(1, v));
const count = (t) => 1 << SPLITS.filter((s) => t >= s + 1.2).length;

const film = { id: 'film', kind: 'draw', at: AT, draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, n = count(t);
  // the signal dots: three per cell, drifting round the crowd
  for (let k = 0; k < 24; k++) {
    const a = cl((n * 3 - k) * 0.8) * cl((t - 0.3) / 0.5);
    if (a <= 0.01) continue;
    const x = (hz(k, 1) - 0.5) * (120 + n * 55) + Math.sin(t * 0.9 + k) * 12;
    const y = -30 - hz(k, 2) * 130 + Math.cos(t * 0.7 + k * 1.3) * 10;
    ctx.globalAlpha = A * a * 0.75; ctx.fillStyle = tones.lite;
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  // all eight light up at once
  const on = cl((t - LIT) / 0.15);
  if (on > 0) {
    const pulse = 1 + 0.5 * Math.sin(Math.PI * cl((t - LIT) / 0.8));
    for (let c = 0; c < 8; c++) {
      const x = (c - 3.5) * SPAN;
      ctx.globalAlpha = A * on * 0.3 * pulse; ctx.fillStyle = tones.lite;
      ctx.beginPath(); ctx.arc(x, 0, RR * 2.1 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = A * on * 0.85;
      ctx.beginPath(); ctx.arc(x, 0, RR * 0.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = A;
} };

export class GlowSquidOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. By moonlight a single dark cell sits on the rock. It divides again and '
    + 'again until a row of eight fills the rock. Each cell gives off small pale dots, so the dots grow '
    + 'thicker as the crowd grows. Then the whole crowd lights up at the same moment. Kabir kneels to '
    + 'look. The question appears: How do bacteria know when there are enough?';
  static OPEN = opener({
    backdrop: '../../media/L07-03-01/open-bg.jpg',
    question: 'How do bacteria know when there are enough?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 460.8, 1.25], [6.5, 672, 460.8, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.55]],
    layers: [
      ...cells(AT, { r: R, splits: SPLITS, threads: 0, tone: 'water' }),
      film,
      ...ring([672, 600], { t0: 5.8, r: 260, tone: 'lite' }),
      ...cast('kabir-kneel-look', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
