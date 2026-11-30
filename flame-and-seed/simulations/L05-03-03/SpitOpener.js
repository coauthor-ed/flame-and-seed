// hand-tuned (P-105-05): the cell and its in- and out-going bubbles are drawn here
/**
 * SpitOpener - lesson 05-03-03 opener (motif: in-and-out). A round cell floats in the pool.
 * Three bubbles pinch in at its left and its skin shrinks with each; then three bubbles travel
 * across and open at its right, and the skin grows back.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, kv } from '../shared/OpenerKit.js';

const CX = 720, CY = 450, R0 = 120;
const cl = (v) => Math.max(0, Math.min(1, v));
const IN = [1.0, 1.7, 2.4], OUT = [3.6, 4.2, 4.8];

const scene = { id: 'cell', kind: 'draw', at: [CX, CY], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const nin = IN.filter((t0) => t > t0 + 0.4).length, nout = OUT.filter((t0) => t > t0 + 0.3).length;
  const r = kv([[0, R0], [1.4, R0], [2.1, R0 - 7], [2.8, R0 - 14], [3.0, R0 - 19]], t) + kv([[3.8, 0], [4.4, 6], [5.0, 13], [5.2, 19]], t);
  ctx.globalAlpha = A * 0.32; ctx.fillStyle = tones.leaf;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 8; ctx.stroke();
  ctx.fillStyle = tones.seed; ctx.globalAlpha = A * 0.7;
  ctx.beginPath(); ctx.arc(-10, 20, 26, 0, Math.PI * 2); ctx.fill();
  // bubbles: each is born in the skin, then moves; IN ones go from left rim to the middle,
  // OUT ones from the middle to the right rim, where they open
  const bub = (x, y, a, open = 0) => {
    ctx.globalAlpha = A * a; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(x, y, 17, open * 1.2, Math.PI * 2 - open * 1.2); ctx.stroke();
    ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(x, y, 6 * (1 - open * 0.5), 0, Math.PI * 2); ctx.fill();
  };
  IN.forEach((t0, i) => {
    const u = cl((t - t0) / 1.6), y = (i - 1) * 40;
    if (t < t0 - 0.4) return;
    if (t < t0) { ctx.globalAlpha = A; ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(-r - 30 + (t - t0 + 0.4) * 60, y, 6, 0, Math.PI * 2); ctx.fill(); return; }
    if (t < OUT[i]) bub(-r + 20 + u * (r - 10), y, 1);
  });
  OUT.forEach((t0, i) => {
    if (t < t0) return;
    const u = cl((t - t0) / 0.7), y = (i - 1) * 40, x = 10 + u * (r - 30);
    const open = cl((t - t0 - 0.7) / 0.4);
    if (open < 1) bub(x, y, 1, open);
    // what it carried is let out
    if (open > 0) { ctx.globalAlpha = A * (1 - cl((t - t0 - 1.6) / 0.8)); ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(r + 10 + open * 40, y, 6, 0, Math.PI * 2); ctx.fill(); }
  });
  ctx.globalAlpha = A;
} };

export class SpitOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A round green cell floats in the pool. Three bubbles pinch in at '
    + 'its left side and the cell shrinks a little with each one. Then three bubbles travel across '
    + 'and open at its right side, and the cell grows back to its size. Kabir shrugs. The question '
    + 'appears: If a cell keeps swallowing, why does it not shrink?';
  static OPEN = opener({
    backdrop: '../../media/L03-08-01/open-bg.jpg',
    question: 'If a cell keeps swallowing, why doesn\'t it shrink?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 430, 1.3], [6.5, 700, 434, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      scene,
      ...ring([CX, CY], { t0: 5.8, r: 150, tone: 'leaf' }),
      ...cast('kabir-shrug', 'left', { t: 4.6, h: 0.43 }),
    ],
  });
}
