// hand-tuned (P-105-07): the four rings of the gut, built from the middle out, and the squeeze are drawn here
/**
 * StaffGutOpener - lesson 07-05-03 opener (motif: tube-layers). On the canteen table a tube is seen cut
 * end-on. Four rings build up one outside the next: a folded green lining, a pale holding layer, a red
 * muscle ring and a ring of gold nerve dots. Then a gold bead of food sits in the middle, and the muscle
 * squeezes it along, away into the tube.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball } from '../shared/OpenerKit.js';

const SY = 600, C = [672, SY - 152];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const grow = (t, k) => sm(cl((t - 1.0 - k * 0.6) / 0.6));

function annulus(ctx, r0, r1) {
  ctx.beginPath(); ctx.arc(C[0], C[1], r1, 0, Math.PI * 2); ctx.arc(C[0], C[1], r0, 0, Math.PI * 2, true);
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  const sq = Math.sin(Math.PI * cl((t - 3.9) / 1.0)), s = 1 - 0.13 * sq;
  // a shadow on the table
  ctx.globalAlpha = A * seen * 0.22; ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(C[0], SY - 4, 140, 12, 0, 0, Math.PI * 2); ctx.fill();
  // the lumen, then the rings from the middle out
  ctx.globalAlpha = A * seen * 0.3;
  ctx.beginPath(); ctx.arc(C[0], C[1], 32 * s, 0, Math.PI * 2); ctx.fill();
  const g0 = grow(t, 0), g1 = grow(t, 1), g2 = grow(t, 2), g3 = grow(t, 3);
  if (g2 > 0) {
    ctx.globalAlpha = A; annulus(ctx, 80 * s, lerp(80, 112, g2) * s); ctx.fillStyle = tones.flame; ctx.fill();
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
    ctx.globalAlpha = A * g2 * 0.35; ctx.lineWidth = 3;
    for (let k = 0; k < 24; k++) {
      const a = k * Math.PI / 12;
      ctx.beginPath(); ctx.moveTo(C[0] + Math.cos(a) * 84 * s, C[1] + Math.sin(a) * 84 * s); ctx.lineTo(C[0] + Math.cos(a) * 108 * s, C[1] + Math.sin(a) * 108 * s); ctx.stroke();
    }
  }
  if (g1 > 0) {
    ctx.globalAlpha = A; annulus(ctx, 50 * s, lerp(50, 80, g1) * s); ctx.fillStyle = tones.lite; ctx.fill();
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.stroke();
  }
  if (g0 > 0) {
    // the lining, folded at its inner edge
    ctx.globalAlpha = A; ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(C[0], C[1], lerp(32, 50, g0) * s, 0, Math.PI * 2);
    for (let i = 16; i >= 0; i--) {
      const a = (i / 16) * Math.PI * 2, rr = (32 + 6 * Math.sin(i * Math.PI)) * s;
      if (i === 16) ctx.moveTo(C[0] + Math.cos(a) * rr, C[1] + Math.sin(a) * rr); else ctx.lineTo(C[0] + Math.cos(a) * rr, C[1] + Math.sin(a) * rr);
    }
    ctx.fill('evenodd'); ctx.stroke();
  }
  if (g3 > 0) {
    ctx.globalAlpha = A * g3 * 0.6; ctx.strokeStyle = tones.gold; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(C[0], C[1], 126 * s, 0, Math.PI * 2 * g3); ctx.stroke();
    ctx.globalAlpha = A;
    for (let k = 0; k < 16; k++) {
      if (k / 16 > g3) break;
      const a = k * Math.PI / 8;
      ball(ctx, tones, C[0] + Math.cos(a) * 126 * s, C[1] + Math.sin(a) * 126 * s, 7, 'gold', 1);
    }
  }
  // the food bead: arrives in the middle, squeezed away into the tube
  const fa = cl((t - 3.5) / 0.3), fu = sm(cl((t - 4.0) / 0.9));
  if (fa > 0 && fu < 1) ball(ctx, tones, C[0], C[1], lerp(24, 3, fu), 'gold', fa * (1 - fu));
  ctx.globalAlpha = A;
} };

export class StaffGutOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the canteen table a tube is seen cut end-on. Four rings build up one '
    + 'outside the next: a folded green lining, a pale holding layer, a red muscle ring and a ring of gold '
    + 'nerve dots. Then a gold bead of food sits in the middle, and the muscle squeezes it along, away into '
    + 'the tube. Kabir cups his hands. The question appears: What four layers make a gut?';
  static OPEN = opener({
    backdrop: '../../media/L03-09-06/open-bg.jpg',
    question: 'What four layers make a gut?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 456, 1.25], [6.5, 672, 460.8, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring(C, { t0: 5.8, r: 200, tone: 'warm' }),
      ...cast('kabir-hands-cupped', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
