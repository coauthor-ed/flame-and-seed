// hand-tuned (P-105-06): the two signs, their wires and the lamp are drawn here
/**
 * TwoInputsOpener - lesson 06-06-03 opener (motif: two-signs). Two round signs on posts stand on the
 * slab, a warm one (glucose) and a white one (lactose), each wired to one lamp above. Both signs come
 * on, and the lamp stays dark. The warm sign goes out; then the lamp lights.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 532, S1 = 540, S2 = 840, SR = 32, PH = 150, LX = 680, LY = 240;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

function sign(ctx, tones, A, x, tone, on, a) {
  const y = SY - PH;
  ctx.globalAlpha = A * a; ctx.fillStyle = tones.dark; ctx.fillRect(x - 5, y, 10, PH); ctx.fillRect(x - 26, SY - 8, 52, 8);
  if (on > 0) { ctx.globalAlpha = A * a * on * 0.35; ctx.fillStyle = tones[tone]; ctx.beginPath(); ctx.arc(x, y, SR + 22, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = A * a; ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(x, y, SR + 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.smoke; ctx.beginPath(); ctx.arc(x, y, SR, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * a * on; ctx.fillStyle = tones[tone]; ctx.beginPath(); ctx.arc(x, y, SR, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, a = cl((t - 0.2) / 0.4);
  const on1 = sm(cl((t - 0.8) / 0.3)) * (1 - sm(cl((t - 2.6) / 0.4)));
  const on2 = sm(cl((t - 1.0) / 0.3));
  const lit = sm(cl((t - 3.2) / 0.5));
  // wires from each sign to the lamp
  ctx.globalAlpha = A * a; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  for (const [x, on] of [[S1, on1], [S2, on2]]) {
    ctx.beginPath(); ctx.moveTo(x, SY - PH - SR); ctx.quadraticCurveTo(x, LY + 20, LX + (x < LX ? -20 : 20), LY + 30); ctx.stroke();
    // a spark that runs up the wire while the sign is on
    if (on > 0.5) {
      const u = ((t * 0.8) % 1), px = x + (LX - x) * u * u, py = SY - PH - SR + (LY + 30 - SY + PH + SR) * u;
      ctx.globalAlpha = A * a * on; ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = A * a;
    }
  }
  sign(ctx, tones, A, S1, 'warm', on1, a);
  sign(ctx, tones, A, S2, 'lite', on2, a);
  // the lamp
  ctx.globalAlpha = A * a; ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(LX, LY, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.smoke; ctx.beginPath(); ctx.arc(LX, LY, 34, 0, Math.PI * 2); ctx.fill();
  if (lit > 0) {
    ctx.globalAlpha = A * lit * 0.3; ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(LX, LY, 90, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * lit; ctx.beginPath(); ctx.arc(LX, LY, 34, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * lit * 0.7; ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.arc(LX - 10, LY - 10, 10, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class TwoInputsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two round signs on posts stand on the slab, a warm one for glucose and '
    + 'a white one for lactose, each wired to one lamp above. Both signs come on, and the lamp stays dark. '
    + 'Then the warm glucose sign goes out, and the lamp lights. Ajji holds up a finger. The question '
    + 'appears: What decides whether the lactose gene turns on?';
  static OPEN = opener({
    backdrop: '../../media/L04-05-04/open-bg.jpg',
    question: 'What decides whether the lactose gene turns on?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 400, 1.25], [6.5, 690, 404, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.2]],
    layers: [
      film,
      ...ring([LX, LY], { t0: 5.8, r: 130, tone: 'gold' }),
      ...cast('ajji-hold-up', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
