// hand-tuned (P-105-07): the signal dots that thicken with the crowd and the slime that grows round it
/**
 * PlaqueOpener - lesson 07-03-03 opener (motif: city-grows). On the old oak table a speck of a cell
 * divides again and again into a crowded row. Each cell gives off small dots, so the dots thicken as
 * the crowd grows. Once the crowd is big, a thick pale slime grows round the whole of it.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, cells, hz } from '../shared/OpenerKit.js';

const AT = [740, 572], R = 60, SPLITS = [1.0, 2.2, 3.4], SLIME = 4.6;
const RR = R / Math.pow(Math.SQRT2, 3), SPAN = RR * 2.3;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const count = (t) => 1 << SPLITS.filter((s) => t >= s + 1.2).length;

const film = { id: 'film', kind: 'draw', at: AT, draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, n = count(t);
  for (let k = 0; k < 24; k++) {
    const a = cl((n * 3 - k) * 0.8) * cl((t - 0.3) / 0.5);
    if (a <= 0.01) continue;
    const x = (hz(k, 4) - 0.5) * (110 + n * 52) + Math.sin(t * 0.9 + k) * 10;
    const y = -36 - hz(k, 5) * 120 + Math.cos(t * 0.7 + k * 1.3) * 9;
    ctx.globalAlpha = A * a * 0.8; ctx.fillStyle = tones.leaf;
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  // the slime, thick and pale, grows round the crowd
  const g = sm(cl((t - SLIME) / 0.9));
  if (g > 0) {
    const w = (4 * SPAN + 18) * (0.8 + 0.2 * g), top = -RR - 22 * g;
    ctx.globalAlpha = A * g * 0.25; ctx.fillStyle = tones.lite;
    ctx.beginPath(); ctx.roundRect(-w, top, 2 * w, RR + 22 - top, 30); ctx.fill();
    ctx.globalAlpha = A * g * 0.7; ctx.strokeStyle = tones.lite; ctx.lineWidth = 14;
    ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class PlaqueOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the old oak table a speck of a cell divides again and again into a '
    + 'crowded row. Each cell gives off small dots, so the dots grow thicker as the crowd grows. Once the '
    + 'crowd is big, a thick pale slime grows round the whole of it. Kabir rests his chin on his hands. '
    + 'The question appears: How do mouth bacteria count each other?';
  static OPEN = opener({
    backdrop: '../../media/L07-03-03/open-bg.jpg',
    question: 'How do mouth bacteria count each other?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 720, 460.8, 1.25], [6.5, 720, 460.8, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...cells(AT, { r: R, splits: SPLITS, threads: 0, tone: 'leaf' }),
      film,
      ...ring([740, 540], { t0: 5.8, r: 260, tone: 'lite' }),
      ...cast('kabir-chin-in-hands', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
