// hand-tuned (P-105-07): the mark on the jar and the lamp that switches on at once are drawn here
/**
 * ThresholdOpener - lesson 07-03-02 opener (motif: fill-and-flip). On the round study table gold drops
 * fall one by one into a tall jar and the level creeps up. Beside it a lamp stays dark. The moment the
 * level crosses a mark on the jar, the lamp flicks fully on, all at once.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, vessel, pour, kv } from '../shared/OpenerKit.js';

const SY = 618, JX = 560, JW = 130, JH = 200, MARK = 0.6, LX = 840;
const LV = [[0.5, 0.05], [4.0, 0.9]];
const cl = (v) => Math.max(0, Math.min(1, v));

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  const on = cl((kv(LV, t) - MARK) / 0.01);
  // the mark
  const my = SY - 6 - (JH - 18) * MARK;
  ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.lite; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(JX - JW / 2 - 24, my); ctx.lineTo(JX + JW / 2 + 24, my); ctx.stroke();
  // the lamp: a stand and a bulb, dark until the level crosses the mark
  ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(LX, SY - 6, 46, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillRect(LX - 5, SY - 120, 10, 114);
  if (on > 0) {
    for (const [r, a] of [[150, 0.12], [100, 0.2], [62, 0.35]]) {
      ctx.globalAlpha = A * on * a; ctx.fillStyle = tones.gold;
      ctx.beginPath(); ctx.arc(LX, SY - 150, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = A * seen; ctx.fillStyle = on > 0.5 ? tones.gold : tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(LX, SY - 150, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.globalAlpha = A;
} };

export class ThresholdOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the round study table gold drops fall one by one into a tall jar, '
    + 'and the level creeps up. Beside it a lamp stays dark. The moment the level crosses a mark on the '
    + 'jar, the lamp flicks fully on, all at once. Ajji holds up a finger. The question appears: What '
    + 'number makes the glow suddenly switch on?';
  static OPEN = opener({
    backdrop: '../../media/L04-08-06/open-bg.jpg',
    question: 'What number makes the glow suddenly switch on?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 460.8, 1.25], [6.5, 690, 460.8, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.4]],
    layers: [
      ...vessel('tube', [JX, SY], { w: JW, h: JH, level: LV, tone: 'water' }),
      ...pour('sig', [JX, 300], [JX, 430], { on: [[0.6, 4.0]], tone: 'gold', n: 16 }),
      film,
      ...ring([700, SY - 130], { t0: 5.8, r: 220, tone: 'gold' }),
      ...cast('ajji-hold-up', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
