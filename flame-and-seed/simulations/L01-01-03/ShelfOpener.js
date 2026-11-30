// hand-tuned (P-105-01): the jar tips in the air; the stream lands as two growing heaps
/**
 * ShelfOpener - lesson 01-01-03 opener (motif: pour-split). One jar pours out, and two different grains land in two heaps.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, pour, ring, vessel } from '../shared/OpenerKit.js';
const S = 595;
const JAR = vessel('mix', [0, 0], { w: 120, h: 160, tone: 'gold', level: [[1.2, 0.9], [4.4, 0.3]] })[0];
const heap = (x, tone, t0) => ({ id: 'heap-' + tone, kind: 'draw', at: [x, S], draw(ctx, { t, tones }) {
  const u = Math.max(0, Math.min(1, (t - t0) / 3));
  if (u <= 0) return;
  const w = 150 * Math.sqrt(u), h = 46 * u;
  ctx.fillStyle = tones[tone];
  ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.globalAlpha *= 0.35; ctx.lineWidth = 3; ctx.stroke();
} });

export class ShelfOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the kitchen table a jar of khichdi mix tips and pours. The stream '
    + 'lands as two separate heaps: yellow dal and white rice. Beside it a glass of water '
    + 'just stands there. Kabir points at it. The question appears: Which things are one '
    + 'stuff, and which are several?';
  static OPEN = opener({
    backdrop: '../../media/L01-01-03/open-bg.jpg',
    question: 'Which things are one stuff, and which are several?',
    duration: 10,
    camera: [[0, 640, 461, 1.25], [4.6, 700, 473, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      { id: 'jar', kind: 'draw', at: [470, 470], draw(ctx, p) {
        ctx.rotate(kv([[0.5, 0], [1.2, 1.1], [4.5, 1.1], [5.2, 0.2]], p.t));
        ctx.translate(0, 80);
        JAR.draw(ctx, p);
      } },
      ...pour('p-dal', [625, 430], [650, S], { on: [[1.2, 4.4]], tone: 'gold', n: 12 }),
      ...pour('p-rice', [625, 430], [790, S], { on: [[1.4, 4.4]], tone: 'lite', n: 12 }),
      heap(650, 'gold', 1.6),
      heap(790, 'lite', 1.8),
      ...vessel('water', [960, S], { w: 90, h: 130, tone: 'water', level: 0.8 }),
      ...ring([960, 530], { t0: 5, r: 95, tone: 'flame' }),
      ...cast('kabir-point', 'left', { t: 5.2, h: 0.42 }),
    ],
  });
}
