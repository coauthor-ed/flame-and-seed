// hand-tuned (P-105-05): the root-tip boxes inside the lens are drawn here
/**
 * LensRootOpener - lesson 05-01-02 opener (motif: lens-zoom). A moong sprout lies on the desk. A
 * round lens opens over its root tip: the tip is made of little boxes in brick rows. The boxes in
 * the bottom row (near the tip) split in two, one after another.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, prop, lens, ring } from '../shared/OpenerKit.js';

const SY = 595, TIP = [350, SY - 8], LX = 700, LY = 370, R = 150;
const cl = (v) => Math.max(0, Math.min(1, v));
const SPLIT = 4.2;

function boxes(ctx, { t, tones }) {
  const A = ctx.globalAlpha, W = 62, H = 44;
  for (let row = -3; row <= 3; row++) {
    const off = (row & 1) ? W / 2 : 0;
    for (let col = -4; col <= 4; col++) {
      const x = col * W + off - W / 2, y = row * H - H / 2;
      const order = col + 4, s = row === 2 ? cl((t - SPLIT - order * 0.12) / 0.5) : 0;
      ctx.globalAlpha = A * 0.32; ctx.fillStyle = tones.leaf;
      ctx.fillRect(x + 3, y + 3, W - 6, H - 6);
      ctx.globalAlpha = A; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 4;
      ctx.strokeRect(x + 3, y + 3, W - 6, H - 6);
      // a small dark nucleus per box, two after the split
      ctx.fillStyle = tones.seed;
      if (s <= 0) { ctx.beginPath(); ctx.arc(x + W / 2, y + H / 2, 7, 0, Math.PI * 2); ctx.fill(); continue; }
      for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(x + W / 2 + k * 14 * s, y + H / 2, 6, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = tones.gold; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x + W / 2, y + H / 2 - (H / 2 - 4) * s); ctx.lineTo(x + W / 2, y + H / 2 + (H / 2 - 4) * s); ctx.stroke();
    }
  }
  ctx.globalAlpha = A;
}

export class LensRootOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A moong sprout lies on the desk, its white root curling down. '
    + 'A round lens opens over the tip of the root. Inside, the tip is made of little boxes '
    + 'in brick rows, each with a dark dot. The boxes of one row split in two, one after '
    + 'another. Kabir slides in with his lens. The question appears: What is a root tip made of?';
  static OPEN = opener({
    backdrop: '../../media/L01-04-02/open-bg.jpg',
    question: 'What is a root tip made of?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1.4, 640, 420, 1.2], [6.5, 640, 424, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...prop('prop-moong-sprout', [450, SY + 2], { h: 230 }),
      ...lens([LX, LY], { r: R, from: TIP, t0: 1.6, inner: boxes }),
      ...ring([LX, LY], { t0: 6.0, r: R + 30, tone: 'gold' }),
      ...cast('kabir-lens', 'right', { t: 4.8, h: 0.44 }),
    ],
  });
}
