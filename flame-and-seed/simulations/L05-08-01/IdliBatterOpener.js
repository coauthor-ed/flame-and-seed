// hand-tuned (P-105-05 part 2): the covered bowl, the batter dome and the lifted plate are drawn here
/**
 * IdliBatterOpener - lesson 05-08-01 opener (motif: rising-batter). At night a steel bowl of batter
 * stands on the kitchen counter with a plate on top, shut. Small bubbles prick its surface; the
 * batter swells up over the rim and lifts the plate. Morning light comes in on a bowl of foam.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, kv } from '../shared/OpenerKit.js';

const SY = 490, BX = 640, BW = 300, BD = 120, RIM = SY - BD;
const hz = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
const rise = [[0.8, 0], [5.0, 96]];             // the dome's height over the rim
const tilt = [[2.6, 0], [5.0, -0.16]];

const film = { id: 'film', kind: 'draw', at: [BX, RIM], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, h = kv(rise, t), rw = BW / 2 - 8;
  // the bowl: a steel body under the rim
  ctx.fillStyle = tones.glass;
  ctx.beginPath(); ctx.moveTo(-BW / 2, 0); ctx.bezierCurveTo(-BW / 2 + 10, BD * 1.25, BW / 2 - 10, BD * 1.25, BW / 2, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillRect(-44, BD - 8, 88, 8);   // the foot ring on the counter
  ctx.globalAlpha = A * 0.45; ctx.strokeStyle = tones.lite; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-BW * 0.34, 22); ctx.quadraticCurveTo(-BW * 0.28, BD * 0.6, -BW * 0.14, BD * 0.74); ctx.stroke();
  // the batter: a pale dome that swells up out of the rim, with a little spill down the side
  ctx.globalAlpha = A; ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.ellipse(0, 0, rw, 18, 0, 0, Math.PI * 2); ctx.fill();
  if (h > 1) {
    ctx.beginPath(); ctx.moveTo(-rw, 0);
    ctx.bezierCurveTo(-rw - h * 0.25, -h * 0.9, rw + h * 0.25, -h * 0.9, rw, 0); ctx.fill();
    const sp = Math.max(0, h - 60) / 36;
    if (sp > 0) {
      ctx.beginPath(); ctx.ellipse(-rw - 2, 10 + 22 * sp, 10, 26 * sp, 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(rw + 4, 6 + 14 * sp, 8, 18 * sp, -0.15, 0, Math.PI * 2); ctx.fill();
    }
  }
  // bubbles pricking the surface: each grows, then pops, a pure function of t
  ctx.strokeStyle = tones.smoke; ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const per = 0.9 + hz(i, 1) * 0.8, ph = ((t - 0.8 - hz(i, 2) * per) / per);
    if (t < 1.0 || ph < 0) continue;
    const f = ph - Math.floor(ph), x = (hz(i, 3) - 0.5) * rw * 1.6, xf = x / rw;
    const y = -Math.max(0, h * 0.68 * (1 - xf * xf)) + (hz(i, 4) - 0.5) * 10;
    ctx.globalAlpha = A * (1 - f) * 0.9;
    ctx.beginPath(); ctx.arc(x, y, 2 + 6 * f, 0, Math.PI * 2); ctx.stroke();
  }
  // the plate on top, lifted by the dome and tipped a little
  ctx.globalAlpha = A;
  ctx.save(); ctx.translate(20, -h * 0.68 - 10); ctx.rotate(kv(tilt, t));
  ctx.fillStyle = tones.glass; ctx.beginPath(); ctx.ellipse(0, 0, BW / 2 + 14, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
  ctx.globalAlpha = A * 0.5; ctx.strokeStyle = tones.lite; ctx.beginPath(); ctx.ellipse(0, -2, BW / 2 - 20, 7, 0, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = A;
} };

export class IdliBatterOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. At night a steel bowl of batter stands on the kitchen counter, '
    + 'shut with a plate on top. Small bubbles prick the surface of the batter. It swells up over '
    + 'the rim and lifts the plate. Morning light comes in on a bowl of foam. Ajji leans in. The '
    + 'question appears: How did the batter rise all night without air?';
  static OPEN = opener({
    backdrop: '../../media/L04-02-01/open-bg.jpg',
    question: 'How did the batter rise all night without air?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 670, 400, 1.25], [6.5, 670, 404, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.5], [3.2, 0.5], [5.0, 0]],
    layers: [
      film,
      ...ring([BX, RIM - 60], { t0: 5.8, r: 190, tone: 'lite' }),
      ...cast('ajji-lean-in', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
