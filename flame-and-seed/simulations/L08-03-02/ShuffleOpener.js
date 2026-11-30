// hand-tuned (P-105-08): three pairs of sticks parting, eight different cards, then a flood of dots too many to count
/**
 * ShuffleOpener - lesson 08-03-02 opener (motif: shuffle-cards). On the table stand three pairs of
 * sticks, each pair one plain stick and one striped. Each pair parts. Eight cards appear, each taking
 * one stick of every pair: no two cards alike. Then the frame floods with tiny gold dots, far too many
 * to count.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, hz } from '../shared/OpenerKit.js';

const SY = 580, TONES = ['leaf', 'warm', 'water'], PX = [560, 672, 784];
const CARDS = Array.from({ length: 8 }, (_, k) => [500 + (k % 4) * 115, SY - 330 + Math.floor(k / 4) * 120, k]);
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

function stick(ctx, tones, x, y, len, tone, striped, a = 1) {   // a stick standing on (x, y)
  ctx.globalAlpha *= a;
  ctx.lineCap = 'round'; ctx.strokeStyle = tones.dark; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - len); ctx.stroke();
  ctx.strokeStyle = tones[tone]; ctx.lineWidth = 10; ctx.stroke();
  if (striped) {
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 10; ctx.lineCap = 'butt';
    for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x, y - len * k / 4 + 4); ctx.lineTo(x, y - len * k / 4 - 4); ctx.stroke(); }
  }
  ctx.globalAlpha /= a;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.4)), part = sm(cl((t - 1.4) / 0.6));
  PX.forEach((x, k) => {
    stick(ctx, tones, x - 12 - 22 * part, SY - 4, 86, TONES[k], false, seen);
    stick(ctx, tones, x + 12 + 22 * part, SY - 4, 86, TONES[k], true, seen);
  });
  CARDS.forEach(([x, y, k], i) => {
    const b = sm(cl((t - 2.6 - i * 0.12) / 0.3));
    if (b <= 0) return;
    ctx.globalAlpha = A * b; ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x - 48, y - 46, 96, 92, 10); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = A;
    for (let j = 0; j < 3; j++) stick(ctx, tones, x - 26 + j * 26, y + 30, 58, TONES[j], (k >> (2 - j)) & 1, b);
  });
  // 23 pairs: far too many cards to draw - a flood of tiny gold dots
  const flood = cl((t - 4.0) / 1.4) * (1 - 0.5 * cl((t - 6.0) / 1.0));
  if (flood > 0) {
    ctx.fillStyle = tones.gold;
    for (let i = 0; i < 420; i++) {
      const a = cl(flood * 1.6 - hz(i, 5) * 0.6);
      if (a <= 0) continue;
      ctx.globalAlpha = A * a * 0.8;
      ctx.beginPath(); ctx.arc(380 + hz(i, 1) * 600, SY - 420 + hz(i, 2) * 300, 2.5 + 2.5 * hz(i, 3), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = A;
} };

export class ShuffleOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the table stand three pairs of sticks, green, orange and blue, '
    + 'each pair one plain stick and one striped. Each pair parts. Eight cards appear above, each taking '
    + 'one stick of every colour, and no two cards are alike. Then the space above fills with hundreds '
    + 'of tiny gold dots, far too many to count. Kabir watches. The question appears: How many gametes '
    + 'can twenty-three pairs make?';
  static OPEN = opener({
    backdrop: '../../media/L03-07-03/open-bg.jpg',
    question: 'How many gametes can twenty-three pairs make?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 410, 1.2], [6.5, 672, 410, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([672, SY - 220], { t0: 5.8, r: 260, tone: 'gold' }),
      ...cast('kabir-stand-watch', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
