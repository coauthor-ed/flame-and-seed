// hand-tuned (P-105-08): a tall and a short pea plant, pollen between them, a row of young plants that all grow tall
/**
 * PeaGardenOpener - lesson 08-02-01 opener (motif: cross-peas). On the garden wall stand a tall pea
 * plant and a short one. Gold pollen crosses from one flower to the other. Five young plants come up
 * in a row between them, and every one grows as tall as the tall parent. The short one is nowhere.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, zip } from '../shared/OpenerKit.js';

const SY = 570, TALL = 290, SHORT = 120, KIDS = [544, 608, 672, 736, 800];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

function pea(ctx, tones, x, h, s = 1, flower = true) {   // a pea plant of height h in a clay pot (s scales the pot)
  const ph = 56 * s, pw = 78 * s;
  if (h > 4) {
    ctx.lineCap = 'round';
    for (const [col, w] of [[tones.dark, 13 * s], [tones.leaf, 8 * s]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(x, SY - ph); ctx.quadraticCurveTo(x - 10 * s, SY - ph - h * 0.5, x, SY - ph - h); ctx.stroke();
    }
    for (let k = 1; k * 46 * s < h - 10; k++) {
      const y = SY - ph - k * 46 * s, d = k % 2 ? 1 : -1;
      ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x + d * 24 * s, y, 24 * s, 12 * s, d * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (flower) { ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.arc(x, SY - ph - h - 8, 16 * s, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.stroke(); }
  }
  ctx.fillStyle = tones.warm;
  ctx.beginPath(); ctx.moveTo(x - pw / 2, SY - ph); ctx.lineTo(x + pw / 2, SY - ph); ctx.lineTo(x + pw * 0.36, SY); ctx.lineTo(x - pw * 0.36, SY); ctx.closePath(); ctx.fill();
  ctx.fillRect(x - pw / 2 - 4, SY - ph - 8, pw + 8, 12);
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * cl(t / 0.4);
  pea(ctx, tones, 420, TALL); pea(ctx, tones, 924, SHORT);
  KIDS.forEach((x, i) => {
    const b = sm(cl((t - 2.9 - i * 0.12) / 0.3)), g = sm(cl((t - 3.2 - i * 0.12) / 1.3));
    if (b <= 0) return;
    ctx.globalAlpha = A * b; pea(ctx, tones, x, TALL * 0.8 * g, 0.62, g > 0.9);
  });
  ctx.globalAlpha = A;
} };

export class PeaGardenOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the garden wall stand a tall pea plant and a short one. Gold '
    + 'pollen crosses from one flower to the other. Five young plants come up in a row between them, and '
    + 'every one of them grows tall. Kabir peers at them. The question appears: What rules decide traits '
    + 'from two parents?';
  static OPEN = opener({
    backdrop: '../../media/L08-02-01/open-bg.jpg',
    question: 'What rules decide traits from two parents?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 420, 1.2], [6.5, 672, 420, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...zip('pollen', [420, SY - 56 - TALL - 6], [924, SY - 56 - SHORT - 6], { t0: 1.4, dur: 1.0, tone: 'gold', bend: -120 }),
      ...ring([672, SY - 150], { t0: 5.8, r: 200, tone: 'leaf' }),
      ...cast('kabir-peer', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
