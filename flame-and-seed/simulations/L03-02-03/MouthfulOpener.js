// hand-tuned (P-105-03): the glass stands on the scale; the scale's display bar is drawn here
/**
 * MouthfulOpener - lesson 03-02-03 opener (motif: pour-to-weigh). Water pours into a glass on a
 * kitchen scale; the display fills to a gold mark and the pour stops there: one mole of water.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, pour, prop, ring, vessel } from '../shared/OpenerKit.js';

const S = 615, X = 800, LEVEL = [[1.2, 0.02], [4.0, 0.75]];
// the display window of prop-kitchen-balance at h 150 standing on [X, S]
const display = { id: 'display', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const x0 = 742, x1 = 801, y0 = 538, y1 = 553;
  const f = Math.min(1, kv(LEVEL, t, 0) / 0.75);
  ctx.fillStyle = tones.leaf; ctx.fillRect(x0, y0, (x1 - x0) * f * 0.8, y1 - y0);
  const mark = x0 + (x1 - x0) * 0.8;
  ctx.strokeStyle = tones.gold; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(mark, y0 - 4); ctx.lineTo(mark, y1 + 4); ctx.stroke();
  const hit = kv([[3.9, 0], [4.1, 1], [4.6, 0.35]], t);
  if (hit > 0) { ctx.globalAlpha *= hit; ctx.strokeStyle = tones.gold; ctx.lineWidth = 3; ctx.strokeRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8); }
} };

export class MouthfulOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. An empty glass stands on a kitchen scale on a stone ledge. Water pours in. '
    + 'The bar on the scale display grows with it, and when it reaches a gold mark the pour stops, '
    + 'the glass a quarter full. Ajji holds it up. The question appears: How did Ajji know it was '
    + 'exactly one mole?';
  static OPEN = opener({
    backdrop: '../../media/L03-02-03/open-bg.jpg',
    question: 'How did Ajji know it was exactly one mole?',
    duration: 10,
    camera: [[0,672,384,1],[1,760,484,1.35],[6.5,760,484,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...prop('prop-kitchen-balance', [X, S], { h: 150 }),
      display,
      ...vessel('glass', [X, 503], { w: 104, h: 140, level: [[1.2, 0.02], [4.0, 0.3]], tone: 'water' }),
      ...pour('water', [X, 250], [X, 470], { on: [[1.2, 4.0]], tone: 'water', liquid: true }),
      ...ring([X, 545], { t0: 4.1, r: 90, tone: 'gold' }),
      ...cast('ajji-hold-up', 'left', { t: 4.5, h: 0.44 }),
    ],
  });
}
