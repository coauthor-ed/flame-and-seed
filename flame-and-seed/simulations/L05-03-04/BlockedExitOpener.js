// hand-tuned (P-105-05): the cell, the bar and the piling bubbles are drawn here
/**
 * BlockedExitOpener - lesson 05-03-04 opener (motif: pile-up). A cell over the bench takes in
 * bubbles at its left and sends them out at its right. A warm bar slides over the exit: bubbles
 * keep coming in, pile up inside, and the cell swells and strains.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, kv, hz } from '../shared/OpenerKit.js';

const SY = 628, CX = 620, CY = 400, BAR = 1.2, N = 16;
const cl = (v) => Math.max(0, Math.min(1, v));

const scene = { id: 'cell', kind: 'draw', at: [CX, CY], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, r = kv([[1.6, 100], [4.8, 150]], t), strain = cl((t - 3.6) / 1.2);
  ctx.globalAlpha = A * 0.22; ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(0, SY - CY - 4, r * 0.8, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * 0.3; ctx.fillStyle = tones.leaf;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 8; ctx.stroke();
  if (strain > 0) { ctx.globalAlpha = A * strain; ctx.strokeStyle = tones.flame; ctx.lineWidth = 5; ctx.stroke(); }
  // bubbles: born every 0.3 s at the left rim; before the bar they cross and leave, after it they
  // stop at a heap place inside
  for (let i = 0; i < N; i++) {
    const t0 = 0.3 + i * 0.3, age = t - t0;
    if (age < 0) continue;
    const y0 = (hz(i, 1) - 0.5) * 60;
    let x, y = y0, a = 1;
    if (t0 + 1.4 < BAR + 0.6) {          // early ones get out
      x = -r - 20 + age * 150; a = 1 - cl((age - 1.5) / 0.3);
    } else {                              // the rest pile up against the right side
      const k = i - 3, hx = r * 0.55 - (k % 4) * 30 - Math.floor(k / 4) * 15, hy = ((k >> 2) - 1.5) * 34 + (k % 2) * 12;
      const u = cl(age / 1.2);
      x = -r - 20 + (hx + r + 20) * u; y = y0 + (hy - y0) * u;
    }
    if (a <= 0) continue;
    ctx.globalAlpha = A * a * cl(age / 0.2); ctx.fillStyle = tones.water;
    ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha *= 0.6; ctx.fillStyle = tones.lite;
    ctx.beginPath(); ctx.arc(x - 4, y - 4, 4, 0, Math.PI * 2); ctx.fill();
  }
  // the bar over the exit
  const bx = kv([[BAR, 360], [BAR + 0.5, r + 14]], t);
  ctx.globalAlpha = A; ctx.fillStyle = tones.warm;
  ctx.fillRect(bx - 9, -70, 18, 140);
  ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.3; ctx.fillRect(bx + 3, -70, 6, 140);
  ctx.globalAlpha = A;
} };

export class BlockedExitOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A green cell hangs over the bench, taking in bubbles at its left '
    + 'and letting them out at its right. A warm bar slides over the right side. Bubbles keep '
    + 'coming in, pile up inside, and the cell swells until its skin glows red with strain. '
    + 'Kabir folds his arms. The question appears: Block the exit and what fails first?';
  static OPEN = opener({
    backdrop: '../../media/L04-07-01/open-bg.jpg',
    question: 'Block the exit and what fails first?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 430, 1.2], [6.5, 640, 434, 1.2], [8, 672, 384, 1]],
    night: [[0, 0.2]],
    layers: [
      scene,
      ...ring([CX, CY], { t0: 5.8, r: 180, tone: 'flame' }),
      ...cast('kabir-arms-crossed', 'right', { t: 4.6, h: 0.43 }),
    ],
  });
}
