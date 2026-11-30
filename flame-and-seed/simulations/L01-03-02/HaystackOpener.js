// hand-tuned (P-105-01): a haystack drawn in the field; specks fly through it, one bounces off a hidden pebble
/**
 * HaystackOpener - lesson 01-03-02 opener (motif: throw-bounce). Tiny fast things fly through the box; one in a thousand bounces straight back.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, hz, ring, zip } from '../shared/OpenerKit.js';
const S = 600, C = [672, 448];

export class HaystackOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Tiny fast specks fly from the left straight through a haystack '
    + 'in a field and out the other side, one after another. Then one hits something hidden in '
    + 'the middle and bounces straight back. Ajji points. The question appears: Almost '
    + 'everything passes through. What bounces back?';
  static OPEN = opener({
    backdrop: '../../media/L01-03-02/open-bg.jpg',
    question: 'Almost everything passes through. What bounces back?',
    duration: 10,
    camera: [[0, 672, 384, 1], [0.5, 672, 434, 1.15], [6.5, 672, 448, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      { id: 'haystack', kind: 'draw', at: [672, S], draw(ctx, { tones }) {
        ctx.fillStyle = tones.gold;
        ctx.beginPath(); ctx.ellipse(0, 0, 280, 310, 0, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = tones.seed; ctx.lineCap = 'round'; ctx.lineWidth = 4;
        for (let i = 0; i < 70; i++) {
          const a = Math.PI + hz(i, 1) * Math.PI, rr = 0.25 + 0.72 * hz(i, 2);
          const x = Math.cos(a) * 280 * rr, y = Math.sin(a) * 310 * rr;
          const d = (hz(i, 3) - 0.5) * 0.8 + a + Math.PI / 2;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(d) * 30, y + Math.sin(d) * 30); ctx.stroke();
        }
        ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.25;
        ctx.beginPath(); ctx.ellipse(0, 4, 290, 20, 0, 0, Math.PI * 2); ctx.fill();
      } },
      { id: 'pebble', kind: 'draw', front: true, at: C, alpha: [[3.55, 0], [3.7, 1]], draw(ctx, { tones }) {
        ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.ellipse(0, 0, 16, 12, 0.3, 0, Math.PI * 2); ctx.fill();
      } },
      ...zip('a', [300, 428], [1060, 408], { t0: 0.6, dur: 0.5, bend: 10, tone: 'water' }),
      ...zip('b', [300, 488], [1060, 498], { t0: 1.4, dur: 0.5, bend: -10, tone: 'water' }),
      ...zip('c', [300, 378], [1060, 348], { t0: 2.2, dur: 0.5, bend: 15, tone: 'water' }),
      ...zip('d', [300, 458], [1060, 468], { t0: 2.9, dur: 0.5, bend: 0, tone: 'water' }),
      ...zip('e', [300, C[1]], [C[0] - 20, C[1]], { t0: 3.3, dur: 0.4, bend: 0, back: true, tone: 'flame' }),
      ...ring(C, { t0: 4.4, r: 60, tone: 'flame' }),
      ...cast('ajji-point-explain', 'right', { t: 4.8, h: 0.42 }),
    ],
  });
}
