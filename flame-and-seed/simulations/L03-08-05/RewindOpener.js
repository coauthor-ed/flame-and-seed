// hand-tuned (P-105-03): a bouncing ball and its dust puffs, then the same film run backwards
/**
 * RewindOpener - lesson 03-08-05 opener (motif: run-backwards). A ball drops onto a table and
 * bounces lower each time, a puff of dust flying out at each bounce. Then the same film runs
 * backwards: the dust flies in, and the ball leaps higher each time back to where it started.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, ball, cast, kv, ring } from '../shared/OpenerKit.js';

const S = 670, X = 720, R = 26, TOP = 250, T0 = 0.7, E = 0.6, A0 = 1.2, B0 = 3.7, B1 = 6.2;
const FL = S - R, G = 2 * (FL - TOP) / (T0 * T0);
const HITS = [A0 + T0];
for (let k = 1; k < 4; k++) HITS.push(HITS[k - 1] + 2 * T0 * E ** k);
function y(tau) {   // the ball's height at forward-film time tau
  if (tau <= A0) return TOP;
  if (tau <= HITS[0]) return TOP + 0.5 * G * (tau - A0) ** 2;
  for (let k = 1; k < 4; k++) {
    if (tau <= HITS[k]) { const v = G * T0 * E ** k, u = tau - HITS[k - 1]; return FL - (v * u - 0.5 * G * u * u); }
  }
  return FL;
}
const tauOf = (t) => (t < B0 ? t : t < B1 ? A0 + (B1 - t) * (B0 - A0) / (B1 - B0) : A0);
const film = { id: 'film', kind: 'draw', at: [X, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, tau = tauOf(t);
  // dust puffs: they fly out after a hit (and, run backwards, fly in)
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 4; ctx.lineCap = 'round';
  HITS.forEach((h, k) => {
    const age = tau - h;
    if (age < 0 || age > 0.45) return;
    const u = age / 0.45, sz = 1 - k * 0.22;
    ctx.globalAlpha = A * (1 - u) * 0.9;
    for (const s of [-1, 1]) for (const a of [0.15, 0.55]) {
      const r0 = R * 0.6 + 60 * u * sz, r1 = r0 + 18 * sz;
      ctx.beginPath(); ctx.moveTo(s * Math.cos(a) * r0, S - Math.sin(a) * r0); ctx.lineTo(s * Math.cos(a) * r1, S - Math.sin(a) * r1); ctx.stroke();
    }
  });
  // a fading trail shows which way it is going
  for (let j = 4; j >= 1; j--) {
    const tt = t - j * 0.05;
    ball(ctx, tones, 0, y(tauOf(tt)), R * (1 - j * 0.12), 'flame', 0.12 * (5 - j));
  }
  ctx.globalAlpha = A;
  ball(ctx, tones, 0, y(tau), R, 'flame');
  // the rewind sign while it runs backwards
  const rw = kv([[B0 - 0.2, 0], [B0, 1], [B1, 1], [B1 + 0.3, 0]], t);
  if (rw > 0) {
    ctx.globalAlpha = A * rw; ctx.fillStyle = tones.gold;
    for (const dx of [0, 34]) { ctx.beginPath(); ctx.moveTo(160 + dx, 300); ctx.lineTo(196 + dx, 278); ctx.lineTo(196 + dx, 322); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = A;
  }
} };

export class RewindOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. At night a ball drops onto a low table and bounces lower each time, a '
    + 'puff of dust flying out at every bounce. Then a rewind sign shows and the same film runs '
    + 'backwards: the dust flies in, and the ball leaps higher each time, back up to where it began. '
    + 'Kabir shrugs. The question appears: Why was it easy to spot the reversed ones?';
  static OPEN = opener({
    backdrop: '../../media/L03-08-05/open-bg.jpg',
    question: 'Why was it easy to spot the reversed ones?',
    duration: 10,
    camera: [[0,672,384,1],[1,740,470,1.35],[6.5,740,470,1.35],[8,672,384,1]],
    night: [[0,0.55]],
    layers: [
      { id: 'lamp', kind: 'glow', front: true, at: [X, TOP + 60], r: 380, tone: 'warm', alpha: 0.35 },
      film,
      ...ring([X, FL - 40], { t0: 4.3, r: 110, tone: 'gold' }),
      ...cast('kabir-shrug', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
