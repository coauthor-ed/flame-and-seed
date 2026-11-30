// hand-tuned (P-105-03): the dozen grains and the growing heap that buries them are drawn here
/**
 * HeapOpener - lesson 03-02-02 opener (motif: huge-heap). Twelve rice grains in a row, then a pour
 * that never stops: the heap grows until it fills the floor. A chemist's dozen is that big.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, hz, kv, pour, ring } from '../shared/OpenerKit.js';

const S = 560, X = 672;
const heap = { id: 'heap', kind: 'draw', at: [X, S], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the dozen: twelve grains in a neat row, shown first
  const dz = kv([[0.3, 0], [0.6, 1]], t);
  for (let i = 0; i < 12; i++) {
    ctx.globalAlpha = A * dz * kv([[0.5 + i * 0.06, 0], [0.6 + i * 0.06, 1]], t);
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.smoke; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse((i - 5.5) * 24, -6, 9, 4.5, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = A;
  // the heap: grows from 1.2 s; width and height keep rising to the end of the pour
  const g = kv([[1.2, 0], [2.4, 0.25, 'in'], [4.6, 1, 'linear']], t);
  if (g <= 0) return;
  const w = 40 + 560 * g, h = 8 + 210 * g;
  ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.25;
  ctx.beginPath(); ctx.ellipse(0, 4, w / 2 + 16, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.smoke; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-w / 2, 0);
  ctx.bezierCurveTo(-w * 0.25, -h * 0.35, -w * 0.12, -h, 0, -h);
  ctx.bezierCurveTo(w * 0.12, -h, w * 0.25, -h * 0.35, w / 2, 0);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // grain texture: little strokes inside the mound
  ctx.strokeStyle = tones.smoke; ctx.lineWidth = 2; ctx.globalAlpha = A * 0.55;
  const n = Math.floor(10 + 90 * g);
  for (let i = 0; i < n; i++) {
    const u = hz(i, 7) * 2 - 1, v = hz(i, 8);
    const x = u * w * 0.42, top = h * (1 - Math.abs(u) ** 1.6), y = -v * top * 0.9;
    const a = hz(i, 9) * 3;
    ctx.beginPath(); ctx.moveTo(x - 4 * Math.cos(a), y - 2 * Math.sin(a)); ctx.lineTo(x + 4 * Math.cos(a), y + 2 * Math.sin(a)); ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class HeapOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Twelve rice grains lie in a neat row on a store-room floor between sacks. '
    + 'Then rice pours down from above and does not stop. A heap grows over the twelve, wider '
    + 'and taller, until it fills the floor. Kabir slides in, startled. The question appears: How '
    + "big must a chemist's dozen be?";
  static OPEN = opener({
    backdrop: '../../media/L03-02-02/open-bg.jpg',
    question: "How big must a chemist's dozen be?",
    duration: 10,
    camera: [[0,672,384,1],[1,672,470,1.5],[2.6,672,450,1.3],[6.5,672,420,1.12],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...pour('rice', [672, 120], [672, 540], { on: [[1.0, 4.6]], tone: 'lite', n: 22 }),
      heap,
      ...ring([672, 450], { t0: 4.6, r: 200, tone: 'gold' }),
      ...cast('kabir-startled', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
