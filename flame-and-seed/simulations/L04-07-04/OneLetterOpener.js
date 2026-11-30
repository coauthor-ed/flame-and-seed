// hand-tuned (P-105-04): the paper roll, the tape and its dots are drawn here, on the table top
/**
 * OneLetterOpener - lesson 04-07-04 opener (motif: count-tape). A paper tape unrolls across a
 * table. The same gold dot appears on it again and again, twelve times. After a pause the tape
 * grows one step longer and a thirteenth, identical dot pops on.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, kv } from '../shared/OpenerKit.js';

const S = 412, RX = 300, RR = 30, TH = 30, D0 = 350, DX = 50, N = 12, MORE = 5.0;
const cl = (v) => Math.max(0, Math.min(1, v));

const tape = { id: 'tape', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const end = kv([[0.8, RX], [1.6, D0 + (N - 1) * DX + 30], [MORE - 0.2, D0 + (N - 1) * DX + 30], [MORE, D0 + N * DX + 30]], t, RX);
  ctx.lineJoin = 'round';
  // shadow of roll and tape
  ctx.globalAlpha = A * 0.25; ctx.fillStyle = tones.dark;
  ctx.fillRect(RX - RR, S - 3, end - RX + RR, 6);
  // the tape
  ctx.globalAlpha = A;
  if (end > RX) {
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.rect(RX, S - TH - 2, end - RX, TH); ctx.fill(); ctx.stroke();
  }
  // the roll it comes off: it shrinks a little as it unrolls
  const rr = RR - 6 * cl((end - RX) / 600);
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(RX, S - rr, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.glass; ctx.beginPath(); ctx.arc(RX, S - rr, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // the dots: all the same; twelve, then a thirteenth after the pause
  for (let i = 0; i <= N; i++) {
    const t0 = i < N ? 1.7 + i * 0.2 : MORE;
    const u = cl((t - t0) / 0.18);
    if (u <= 0) continue;
    const pop = 1 + 0.4 * Math.sin(u * Math.PI);
    ctx.fillStyle = tones.gold; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(D0 + i * DX, S - TH / 2 - 2, 9 * pop, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class OneLetterOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A paper tape unrolls across a table. The same gold dot appears on it again '
    + 'and again, twelve times. After a pause the tape grows one step longer and a thirteenth dot, just the '
    + 'same, pops on. Kabir counts on his fingers. The question appears: Can a tape of one letter say anything?';
  static OPEN = opener({
    backdrop: '../../media/L04-07-04/open-bg.jpg',
    question: 'Can a tape of one letter say anything?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 340, 1.15], [6.5, 640, 344, 1.15], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      tape,
      ...ring([D0 + N * DX, S - TH / 2], { t0: 5.2, r: 70, tone: 'gold' }),
      ...cast('kabir-count-fingers', 'right', { t: 5.4, h: 0.43 }),
    ],
  });
}
