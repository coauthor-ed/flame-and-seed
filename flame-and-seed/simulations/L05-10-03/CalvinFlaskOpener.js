// hand-tuned (P-105-05 part 2): the lit flask, the drain line, the tubes and the paper strips are drawn here
/**
 * CalvinFlaskOpener - lesson 05-10-03 opener (motif: lollipop-flask). In a dark room a flat round
 * flask of green algae glows under a lamp. A gold drop falls into it. A sample drains into the
 * first tube along the line, then the second, the third, the fourth. Below each tube a paper strip
 * shows four spots: on the first strip only one spot is gold; on each later strip one more is.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball } from '../shared/OpenerKit.js';

const SY = 440, FX = 520, FY = SY - 150, FR = 96;
const cl = (v) => Math.max(0, Math.min(1, v));
const TUBES = [700, 780, 860, 940], SAMPLE = [2.0, 3.0, 4.0, 5.0], LINE = SY - 150, TH = 84;
const STRIP = 5.6;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the flask: a flat round body on a stand, its neck up
  ctx.fillStyle = tones.glass; ctx.fillRect(FX - 6, FY + FR, 12, SY - FY - FR); ctx.fillRect(FX - 50, SY - 8, 100, 8);
  ctx.fillStyle = tones.leaf; ctx.beginPath(); ctx.arc(FX, FY, FR - 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = tones.glass; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(FX, FY, FR, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(FX - 14, FY - FR - 60, 28, 60);
  // the gold drop falls into the neck and spreads through the green
  const d = cl((t - 1.2) / 0.5);
  if (t > 1.0 && d < 1) ball(ctx, tones, FX, FY - FR - 120 + (FR + 120) * d * d, 9, 'gold', cl((t - 1.0) / 0.2));
  const sp = cl((t - 1.7) / 1.2);
  if (sp > 0) {
    ctx.globalAlpha = A * 0.45 * sp; ctx.fillStyle = tones.gold;
    ctx.beginPath(); ctx.arc(FX, FY, (FR - 10) * sp, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = A;
  }
  // the drain line from the flask's side to above the tubes
  ctx.strokeStyle = tones.glass; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(FX + FR, LINE); ctx.lineTo(TUBES[3] + 20, LINE); ctx.stroke();
  // the tubes and their samples: one fills at each sample time
  TUBES.forEach((x, k) => {
    const f = cl((t - SAMPLE[k] - 0.2) / 0.5);
    const drip = t > SAMPLE[k] && t < SAMPLE[k] + 0.7;
    if (drip) { ctx.strokeStyle = tones.leaf; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, LINE + 4); ctx.lineTo(x, SY - 10 - 40 * f); ctx.stroke(); }
    ctx.fillStyle = tones.leaf; ctx.fillRect(x - 13, SY - 6 - 40 * f, 26, 40 * f);
    ctx.strokeStyle = tones.glass; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 16, SY - TH); ctx.lineTo(x - 16, SY - 12); ctx.quadraticCurveTo(x - 16, SY, x, SY); ctx.quadraticCurveTo(x + 16, SY, x + 16, SY - 12); ctx.lineTo(x + 16, SY - TH); ctx.stroke();
    // the paper strip over each tube: k + 1 of its four spots gold
    const s = cl((t - STRIP - k * 0.25) / 0.4);
    if (s <= 0) return;
    const sx = x, sy = SY + 112;
    ctx.globalAlpha = A * s; ctx.fillStyle = tones.lite;
    ctx.fillRect(sx - 16, sy - 96, 32, 96);
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.strokeRect(sx - 16, sy - 96, 32, 96);
    for (let j = 0; j < 4; j++) {
      const gold = j <= k, glow = gold && j === 0 ? 0.5 + 0.5 * Math.sin(t * 4) : 0;
      ctx.fillStyle = gold ? tones.gold : tones.smoke;
      ctx.beginPath(); ctx.arc(sx, sy - 14 - j * 22, 8 + glow * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = A;
  });
} };

export class CalvinFlaskOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. In a dark room a flat round flask of green algae glows under a '
    + 'lamp. A gold drop falls into it and spreads. A sample drains along a line into the first tube, '
    + 'then the second, the third and the fourth. Below each tube a paper strip shows four spots: on '
    + 'the first strip only one spot is gold, and on each later strip one more is. Ajji watches. The '
    + 'question appears: Which molecule carries the label first?';
  static OPEN = opener({
    backdrop: '../../media/L04-08-01/open-bg.jpg',
    question: 'Which molecule carries the label first?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 720, 360, 1.25], [6.5, 720, 364, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.5]],
    layers: [
      { id: 'lamp', kind: 'glow', front: true, at: [FX, FY], r: 150, tone: 'leaf', alpha: 0.35, light: 380, lightAt: 0, h: 1 },
      { id: 'strips-light', kind: 'glow', at: [820, SY + 60], r: 10, tone: 'lite', alpha: [[STRIP, 0], [STRIP + 0.6, 1]], light: 360, lightAt: 0, h: 1 },
      film,
      ...ring([TUBES[0], SY + 98], { t0: 6.6, r: 40, tone: 'gold' }),
      ...cast('ajji-stand-watch', 'left', { t: 5.0, h: 0.43 }),
    ],
  });
}
