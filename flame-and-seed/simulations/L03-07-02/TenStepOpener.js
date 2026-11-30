// hand-tuned (P-105-03): one block, a rod of ten, a square of a hundred, built cube by cube
/**
 * TenStepOpener - lesson 03-07-02 opener (motif: bars-ten). On a fair table one small cube appears.
 * Next to it ten cubes stack into a rod, and next to that ten rods line up into a square of a
 * hundred. Each step is ten times the last.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring } from '../shared/OpenerKit.js';

const S = 490, C = 28, UX = 470, RX = 560, FX = 680;
function cube(ctx, tones, x, y, a, tone) {
  if (a <= 0) return;
  const A = ctx.globalAlpha; ctx.globalAlpha = A * a;
  ctx.fillStyle = tones[tone]; ctx.fillRect(x, y - C, C, C);
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5; ctx.strokeRect(x, y - C, C, C);
  ctx.globalAlpha = A;
}
const arrow = (ctx, tones, x0, x1, y, a) => {
  if (a <= 0) return;
  const A = ctx.globalAlpha; ctx.globalAlpha = A * a; ctx.strokeStyle = tones.gold; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y - 50, x1, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1 - 14, y - 12); ctx.lineTo(x1, y); ctx.lineTo(x1 - 16, y + 6); ctx.stroke();
  ctx.globalAlpha = A;
};
const blocks = { id: 'blocks', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const sh = (t0) => Math.max(0, Math.min(1, (t - t0) / 0.12));
  cube(ctx, tones, UX - C / 2, S, sh(1.2), 'gold');
  for (let i = 0; i < 10; i++) cube(ctx, tones, RX, S - i * C, sh(2.4 + i * 0.1), 'warm');
  for (let r = 0; r < 10; r++) for (let i = 0; i < 10; i++) cube(ctx, tones, FX + r * C, S - i * C, sh(4.0 + r * 0.15 + i * 0.012), 'flame');
  arrow(ctx, tones, UX + 4, RX + 6, S - 60, kv([[2.2, 0], [2.4, 1]], t));
  arrow(ctx, tones, RX + C, FX + 8, S - C * 10 - 24, kv([[3.8, 0], [4.0, 1]], t));
} };

export class TenStepOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On a fair table one small cube appears. Beside it ten cubes stack up '
    + 'into a rod. Beside that ten rods line up into a square of a hundred cubes. Each step is ten '
    + 'times the one before. Kabir counts on his fingers. The question appears: Why is each pH step '
    + 'ten times?';
  static OPEN = opener({
    backdrop: '../../media/L03-07-02/open-bg.jpg',
    question: 'Why is each pH step ten times?',
    duration: 10,
    camera: [[0,672,384,1],[1,700,378,1.35],[6.5,700,378,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      blocks,
      ...ring([FX + C * 5, S - C * 5], { t0: 5.7, r: 190, tone: 'gold' }),
      ...cast('kabir-count-fingers', 'right', { t: 4.5, h: 0.42 }),
    ],
  });
}
