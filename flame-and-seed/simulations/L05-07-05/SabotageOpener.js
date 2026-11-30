// hand-tuned (P-105-05 part 2): the rail, the beads, the lamp and the spanner are drawn here
/**
 * SabotageOpener - lesson 05-07-05 opener (motif: spanner). At night beads run along a rail on the
 * bench into a lamp, and the lamp glows. A spanner drops across the rail near its end: the beads
 * stop and pile up behind it, and the lamp fades to a dim glow.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, kv } from '../shared/OpenerKit.js';

const SY = 410, RY = SY - 40, X0 = 380, X1 = 900, LX = 960, LY = SY - 150;
const cl = (v) => Math.max(0, Math.min(1, v));
const DROP = 3.4, SPX = 860, SPEED = 260, EVERY = 0.32, N = 26;
const lampA = [[0.5, 0], [1.4, 1], [DROP + 0.4, 1], [DROP + 2.2, 0.22]];

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the rail on two small posts, running up to the lamp's post
  ctx.fillStyle = tones.glass; ctx.fillRect(X0 + 20, RY, 8, SY - RY); ctx.fillRect(X1 - 30, RY, 8, SY - RY);
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(X0, RY); ctx.lineTo(LX - 20, RY); ctx.stroke();
  ctx.fillStyle = tones.glass; ctx.fillRect(LX - 6, LY + 24, 12, SY - LY - 24);
  ctx.beginPath(); ctx.ellipse(LX, SY - 4, 40, 8, 0, 0, Math.PI * 2); ctx.fill();
  // the lamp: bright, then dim
  const la = kv(lampA, t);
  ctx.fillStyle = tones.smoke; ctx.beginPath(); ctx.arc(LX, LY, 28, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * la; ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(LX, LY, 28, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(LX, LY, 28, 0, Math.PI * 2); ctx.stroke();
  // the beads: each sets off at its time and runs to the lamp, unless the spanner is down
  let queued = 0;
  for (let i = 0; i < N; i++) {
    const t0 = 0.6 + i * EVERY;
    if (t < t0) break;
    let x = X0 + (t - t0) * SPEED;
    const tAtSp = t0 + (SPX - 20 - X0) / SPEED;
    if (tAtSp >= DROP && x > SPX - 20 - queued * 22) { x = SPX - 20 - queued * 22; queued++; }
    if (x >= LX - 30) continue;                // gone into the lamp
    ball(ctx, tones, x, RY - 12, 10, 'gold', cl((t - t0) / 0.2));
  }
  // the spanner drops across the rail
  const u = cl((t - DROP) / 0.35), sy = RY - 300 * (1 - u * u);
  if (t > DROP - 0.4) {
    ctx.save(); ctx.translate(SPX, sy - 10); ctx.rotate(-0.25 + 0.25 * u);
    ctx.globalAlpha = A * cl((t - DROP + 0.4) / 0.3);
    ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-10, -80, 20, 120, 10) : ctx.rect(-10, -80, 20, 120); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -86, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = tones.dark; ctx.fillRect(-7, -112, 14, 26);
    ctx.restore();
  }
  ctx.globalAlpha = A;
} };

export class SabotageOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. At night, gold beads run along a rail on the bench into a round '
    + 'lamp, and the lamp glows bright. A spanner drops across the rail near its end. The beads stop '
    + 'and pile up behind it, and the lamp fades to a dim glow. Kabir stands with hands on hips. The '
    + 'question appears: What fails first when you break the powerhouse?';
  static OPEN = opener({
    backdrop: '../../media/L04-06-03/open-bg.jpg',
    question: 'What fails first when you break the powerhouse?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 330, 1.2], [6.5, 690, 330, 1.2], [8, 672, 384, 1]],
    night: [[0, 0.45]],
    layers: [
      film,
      { id: 'lamp-light', kind: 'glow', front: true, at: [LX, LY], r: 110, tone: 'gold', alpha: lampA, light: 340, lightAt: 0, h: 1 },
      ...ring([SPX, RY - 40], { t0: 5.8, r: 120, tone: 'flame' }),
      ...cast('kabir-hands-hips', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
