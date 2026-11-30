// hand-tuned (P-105-01): pencil leads, battery (owner cutout, cropped) and wires drawn here; bubbles stream twice as fast off one lead
/**
 * SplitWaterOpener - lesson 01-04-03 opener (motif: bubbles). Two pencil leads in water, and bubbles stream off both: more off one than the other.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, art, bowl, cast, pour, ring } from '../shared/OpenerKit.js';
const W = 496, A = 600, B = 744, BAT = [380, 552];

export class SplitWaterOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two sharpened pencils stand in a bowl of water, wired to a battery. '
    + 'Bubbles start to stream up from both leads, twice as many from one as from the '
    + 'other. Ajji holds one up to see. The question appears: Water is a compound. What is '
    + 'it made of?';
  static OPEN = opener({
    backdrop: '../../media/L01-04-03/open-bg.jpg',
    question: 'Water is a compound. What is it made of?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 446, 1.4], [6.4, 640, 446, 1.45], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...bowl([672, W], { w: 400, deep: 90, tone: 'water' }),
      { id: 'battery', src: art('prop-led-battery'), crop: [0.07, 0.69, 0.93, 0.94], at: BAT, anchor: [0.5, 0.5], h: 52 },
      { id: 'leads', kind: 'draw', at: [0, 0], draw(ctx, { tones }) {
        ctx.lineCap = 'round';
        ctx.lineWidth = 5;
        ctx.strokeStyle = tones.flame;
        ctx.beginPath(); ctx.moveTo(BAT[0] - 92, BAT[1] + 4); ctx.bezierCurveTo(BAT[0] - 130, 360, A, 360, A, 438); ctx.stroke();
        ctx.strokeStyle = tones.dark;
        ctx.beginPath(); ctx.moveTo(BAT[0] + 92, BAT[1] + 4); ctx.bezierCurveTo(BAT[0] + 130, 400, B, 380, B, 438); ctx.stroke();
        for (const x of [A, B]) {
          ctx.fillStyle = tones.gold; ctx.fillRect(x - 8, 438, 16, 92);
          ctx.fillStyle = tones.dark; ctx.fillRect(x - 4, 530, 8, 34);
        }
      } },
      ...pour('h2', [A, 560], [A, W + 4], { on: [[1.2, 12]], tone: 'lite', n: 16 }),
      ...pour('o2', [B, 560], [B, W + 4], { on: [[1.4, 12]], tone: 'lite', n: 8 }),
      ...ring([A, 500], { t0: 5, r: 80, tone: 'flame' }),
      ...cast('ajji-hold-up', 'right', { t: 5.4, h: 0.42 }),
    ],
  });
}
