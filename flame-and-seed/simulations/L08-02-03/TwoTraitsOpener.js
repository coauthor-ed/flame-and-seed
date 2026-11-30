// hand-tuned (P-105-08): the 4 x 4 cross square filling by kind, then its boxes stacking into four columns
/**
 * TwoTraitsOpener - lesson 08-02-03 opener (motif: sixteen-grid). Over the path a square of sixteen
 * boxes fills in by kind: green, then orange, then blue, then a single gold one. The boxes fly down and
 * stack into four columns on the path: a tall one, two middling ones, and one box on its own.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 660, CELL = 58, GX = 672 - 2 * CELL, GY = SY - 440;
const KIND = ['leaf', 'warm', 'water', 'gold'], WHEN = [1.4, 2.4, 3.0, 3.8], STACK = [540, 620, 700, 780];
const BOXES = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
  const R = r < 2 || c < 2, Y = r % 2 === 0 || c % 2 === 0;   // round if either gamete carries R, yellow if either carries Y
  const k = R ? (Y ? 0 : 1) : (Y ? 2 : 3);
  BOXES.push({ r, c, k, n: BOXES.filter((b) => b.k === k).length });
}
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.3) / 0.5));
  const S = 40;
  BOXES.forEach((b, i) => {
    const fill = sm(cl((t - WHEN[b.k] - b.n * 0.06) / 0.3)), fly = sm(cl((t - 4.6 - i * 0.04) / 0.7));
    const x = lerp(GX + b.c * CELL + CELL / 2, STACK[b.k], fly), y = lerp(GY + b.r * CELL + CELL / 2, SY - S / 2 - 2 - b.n * (S + 2), fly);
    const s = lerp(CELL - 6, S, fly);
    ctx.globalAlpha = A * seen;
    ctx.fillStyle = tones.lite; ctx.fillRect(x - s / 2, y - s / 2, s, s);
    if (fill > 0) { ctx.globalAlpha = A * seen * fill; ctx.fillStyle = tones[KIND[b.k]]; ctx.fillRect(x - s / 2 + 3, y - s / 2 + 3, s - 6, s - 6); }
    ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5; ctx.strokeRect(x - s / 2, y - s / 2, s, s);
  });
  ctx.globalAlpha = A;
} };

export class TwoTraitsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Over the stone path a square of sixteen boxes fills in by kind: nine '
    + 'green, then three orange, then three blue, then a single gold box. The boxes fly down and stack '
    + 'into four columns on the path: one tall, two middling, and one box on its own. Kabir counts on his '
    + 'fingers. The question appears: What numbers come from crossing two traits?';
  static OPEN = opener({
    backdrop: '../../media/L03-06-02/open-bg.jpg',
    question: 'What numbers come from crossing two traits?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 450, 1.25], [6.5, 672, 450, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([660, SY - 170], { t0: 5.8, r: 210, tone: 'gold' }),
      ...cast('kabir-count-fingers', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
