// hand-tuned (P-105-01): pulley, thread and two marbles drawn here; the heavy one falls, the light one rises
/**
 * PulleyOpener - lesson 01-02-02 opener (motif: lift). The heavy marble drops and pulls the light one up over the rail.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring, zip } from '../shared/OpenerKit.js';
const W = [672, 368], R = 40;
const BIG = [[1.2, 452], [3.4, 660, 'in']], SMALL = [[1.2, 674], [3.4, 466, 'in']];

export class PulleyOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two marbles hang on a thread looped over a curtain rail. The heavy one '
    + 'drops to the floor and, as it falls, the light one rises to the rail. Kabir stands '
    + 'and watches. The question appears: One marble fell, one rose. What was passed '
    + 'across?';
  static OPEN = opener({
    backdrop: '../../media/L01-02-02/open-bg.jpg',
    question: 'One marble fell, one rose. What was passed across?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 448, 1.2], [6.5, 672, 448, 1.2], [8, 672, 384, 1]],
    night: [[0, 0.15]],
    layers: [
      { id: 'pulley', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
        const yb = kv(BIG, t), ys = kv(SMALL, t);
        ctx.lineCap = 'round';
        ctx.strokeStyle = tones.dark; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(W[0], 50); ctx.lineTo(W[0], W[1]); ctx.stroke();
        // the thread: down the left, over the wheel, down the right
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(W[0] - R, yb - 30); ctx.lineTo(W[0] - R, W[1]);
        ctx.arc(W[0], W[1], R, Math.PI, 0); ctx.lineTo(W[0] + R, ys - 16); ctx.stroke();
        // the wheel turns as the thread runs over it
        ctx.save(); ctx.translate(W[0], W[1]); ctx.rotate((yb - 452) / R);
        ctx.strokeStyle = tones.glass; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(0, 0, R - 4, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-R + 6, 0); ctx.lineTo(R - 6, 0); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(W[0], W[1], 7, 0, Math.PI * 2); ctx.fill();
        // the marbles
        for (const [x, y, r, tone] of [[W[0] - R, yb, 30, 'water'], [W[0] + R, ys, 16, 'leaf']]) {
          ctx.fillStyle = tones[tone]; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.7;
          ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha /= 0.7;
        }
      } },
      ...zip('thread', [W[0] - R, W[1]], [W[0] + R, W[1]], { t0: 1.2, dur: 2.2, bend: -110, tone: 'gold' }),
      ...ring([W[0] + R, 466], { t0: 4, r: 60, tone: 'flame' }),
      ...cast('kabir-stand-watch', 'left', { t: 4.4, h: 0.44 }),
    ],
  });
}
