// hand-tuned (P-105-04): the grease beads and how they break up are drawn here
/**
 * SoapOpener - lesson 04-03-04 opener (motif: lift-grease). Gold beads of grease land one by one on
 * a bowl of water and float there in big beads. A single drop of soap lands in the middle: the
 * beads break into small ones that rush out to the rim.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, bowl, drops, hz } from '../shared/OpenerKit.js';

const S = 540, BX = 672, BY = 466, LAND = [0.8, 1.3, 1.8, 2.3], XS = [-110, -40, 30, 100], SOAP = 4.0;
const cl = (v) => Math.max(0, Math.min(1, v));
const grease = { id: 'grease', kind: 'draw', at: [BX, BY], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, burst = cl((t - SOAP - 0.5) / 1.4), e = 1 - (1 - burst) * (1 - burst);
  LAND.forEach((t0, i) => {
    const age = t - t0 - 0.55;
    if (age < 0) return;
    const g = cl(age / 0.4);
    const bx = XS[i] + Math.sin(t * 0.9 + i * 2) * 6 * (1 - burst);
    const parts = burst > 0 ? 4 : 1;
    for (let k = 0; k < parts; k++) {
      const ang = (i * 1.7 + k * 1.57 + hz(i, k) * 0.8) + (burst > 0 ? t * 0.6 : 0);
      const rr = burst > 0 ? 7 : 16 * (0.7 + 0.5 * g);
      // out to the rim of the ellipse (half axes 190 x 22)
      const ox = bx + (Math.cos(ang) * 190 - bx) * e * 0.92, oy = (Math.sin(ang) * 20) * e;
      ctx.globalAlpha = A; ctx.fillStyle = tones.gold;
      ctx.beginPath(); ctx.ellipse(ox, oy, rr * 1.25, rr * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = A * 0.55; ctx.fillStyle = tones.lite;
      ctx.beginPath(); ctx.ellipse(ox - rr * 0.4, oy - rr * 0.15, rr * 0.3, rr * 0.14, 0, 0, Math.PI * 2); ctx.fill();
    }
  });
  // the soap: a pale ring that opens where its drop landed
  const s = cl((t - SOAP - 0.5) / 1.2);
  if (s > 0 && s < 1) {
    ctx.globalAlpha = A * (1 - s); ctx.strokeStyle = tones.lite; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, 180 * s, 21 * s, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class SoapOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Gold beads of grease drop one by one onto a bowl of water by the sink '
    + 'and float there as big beads. A single drop of soap lands in the middle. A pale ring spreads from '
    + 'it, and the grease beads break into small ones that rush out to the rim. Ajji holds up a finger. '
    + 'The question appears: How does soap lift grease off a plate?';
  static OPEN = opener({
    backdrop: '../../media/L04-03-04/open-bg.jpg',
    question: 'How does soap lift grease off a plate?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 430, 1.35], [6.5, 700, 436, 1.35], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...bowl([BX, BY], { w: 420, deep: 100, tone: 'water' }),
      grease,
      ...drops([BX, BY], { times: LAND, xs: XS, from: 200, r: 12, tone: 'gold', stay: false }),
      ...drops([BX, BY], { times: [SOAP], xs: [0], from: 220, r: 10, tone: 'lite', stay: false }).map((L) => ({ ...L, id: 'soap' })),
      ...ring([BX, BY - 20], { t0: 6.2, r: 150, tone: 'lite' }),
      ...cast('ajji-hold-up', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
