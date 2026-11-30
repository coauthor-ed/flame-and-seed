// hand-tuned (P-105-08): seven boxes, each inside the last; a striped tiger bead drops through all seven to the smallest
/**
 * FileItOpener - lesson 08-06-02 opener (motif: nested-drawers). On the counter a big box appears, then
 * a smaller box inside it, and another, seven in all, each a different colour. A small orange bead with
 * dark stripes drops in from above and sinks through every box, each one lighting as it passes, until
 * it rests in the smallest.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 520, CX = 690, N = 7, TONE = ['leaf', 'water', 'warm', 'gold', 'flame', 'seed', 'lite'];
const box = (k) => { const w = 380 - k * 46, h = 300 - k * 36, b = SY - 6 - k * 7; return [CX - w / 2, b - h, w, h]; };
const END = (() => { const [x, y, w, h] = box(N - 1); return [x + w / 2, y + h / 2 + 6]; })();
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, u = sm(cl((t - 3.0) / 1.5)), by = lerp(SY - 380, END[1], u), bx = lerp(CX - 140, END[0], cl(u * 1.6));
  for (let k = 0; k < N; k++) {
    const b = sm(cl((t - 0.8 - k * 0.3) / 0.3)), [x, y, w, h] = box(k);
    if (b <= 0) continue;
    const pass = t > 3.0 && by > y ? cl(1 - (by - y) / 120) : 0;
    ctx.globalAlpha = A * b * 0.16; ctx.fillStyle = tones[TONE[k]]; ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
    ctx.globalAlpha = A * b; ctx.strokeStyle = tones.dark; ctx.lineWidth = 9; ctx.stroke();
    ctx.strokeStyle = tones[TONE[k]]; ctx.lineWidth = 5; ctx.stroke();
    if (pass > 0) { ctx.globalAlpha = A * pass; ctx.strokeStyle = tones.gold; ctx.lineWidth = 8; ctx.stroke(); }
  }
  // the tiger bead
  const a = cl((t - 2.8) / 0.3);
  if (a > 0) {
    ctx.globalAlpha = A * a; ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bx, by, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(bx + dx - 2, by - 13); ctx.quadraticCurveTo(bx + dx + 3, by, bx + dx - 2, by + 13); ctx.stroke(); }
  }
  ctx.globalAlpha = A;
} };

export class FileItOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the library counter a big box appears, then a smaller box inside '
    + 'it, and another, seven boxes in all, each a different colour. A small orange bead with dark '
    + 'stripes drops in from above and sinks through every box, each one lighting up gold as it passes, '
    + 'until it rests in the smallest. Kabir is busy with his hands. The question appears: Which seven '
    + 'drawers hold a tiger?';
  static OPEN = opener({
    backdrop: '../../media/L08-06-02/open-bg.jpg',
    question: 'Which seven drawers hold a tiger?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 380, 1.2], [6.5, 680, 380, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([END[0], END[1]], { t0: 5.8, r: 120, tone: 'gold' }),
      ...cast('kabir-hands-busy', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
