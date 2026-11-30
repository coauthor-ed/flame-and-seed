// hand-tuned (P-105-04): the four things and their shared gold ring-bead are drawn here
/**
 * SameBeadOpener - lesson 04-04-03 opener (motif: bead-link). A roti, a potato, a cotton shirt and
 * a wooden plank stand in a row on the bench. Over each in turn the same gold ring-bead lights up;
 * then thin lines link the four beads.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, hz } from '../shared/OpenerKit.js';

const S = 600, XS = [280, 450, 620, 790], BY = S - 190, ON = [1.5, 2.5, 3.5, 4.5], LINK = 5.0;
const cl = (v) => Math.max(0, Math.min(1, v));
function things(ctx, tones) {
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  // roti: a flat round on its edge, leaning on a small stand
  let x = XS[0];
  ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.ellipse(x, S - 60, 58, 58, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.seed; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + (hz(i, 1) - 0.5) * 70, S - 60 + (hz(i, 2) - 0.5) * 70, 5, 0, Math.PI * 2); ctx.fill(); }
  // potato
  x = XS[1];
  ctx.fillStyle = tones.seed; ctx.beginPath(); ctx.ellipse(x, S - 36, 62, 36, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.dark; for (const [dx, dy] of [[-22, -8], [10, -16], [30, 4]]) { ctx.beginPath(); ctx.arc(x + dx, S - 36 + dy, 3.5, 0, Math.PI * 2); ctx.fill(); }
  // a folded cotton shirt
  x = XS[2];
  ctx.fillStyle = tones.water;
  ctx.beginPath(); ctx.moveTo(x - 60, S); ctx.lineTo(x - 60, S - 70); ctx.lineTo(x - 22, S - 84); ctx.lineTo(x, S - 72); ctx.lineTo(x + 22, S - 84); ctx.lineTo(x + 60, S - 70); ctx.lineTo(x + 60, S); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, S - 72); ctx.lineTo(x, S); ctx.stroke();
  // a wooden plank on its end
  x = XS[3];
  ctx.fillStyle = tones.warm; ctx.fillRect(x - 34, S - 150, 68, 150); ctx.strokeRect(x - 34, S - 150, 68, 150);
  ctx.globalAlpha *= 0.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 20 + i * 18, S - 140); ctx.quadraticCurveTo(x - 10 + i * 18, S - 75, x - 20 + i * 18, S - 10); ctx.stroke(); } ctx.globalAlpha /= 0.5;
}
function bead(ctx, tones, x, y, a) {
  ctx.globalAlpha *= a;
  ctx.fillStyle = tones.gold; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let k = 0; k < 6; k++) { const q = Math.PI / 6 + k * Math.PI / 3; const px = x + Math.cos(q) * 24, py = y + Math.sin(q) * 24; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.globalAlpha /= a;
}
const scene = { id: 'things', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  things(ctx, tones);
  // the links between the beads
  const l = cl((t - LINK) / 0.8) * (XS.length - 1);
  if (l > 0) {
    ctx.strokeStyle = tones.gold; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(XS[0], BY);
    for (let i = 1; i < XS.length; i++) { const f = cl(l - (i - 1)); if (f <= 0) break; ctx.lineTo(XS[i - 1] + (XS[i] - XS[i - 1]) * f, BY); }
    ctx.stroke(); ctx.setLineDash([]);
  }
  XS.forEach((x, i) => {
    const a = cl((t - ON[i]) / 0.3);
    if (a <= 0) return;
    // a short gold thread from the thing up to its bead
    ctx.globalAlpha = A * a * 0.6; ctx.strokeStyle = tones.gold; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, BY + 26); ctx.lineTo(x, S - (i === 3 ? 160 : 100)); ctx.stroke();
    ctx.globalAlpha = A;
    bead(ctx, tones, x, BY - 8 * (1 - a), a);
  });
  ctx.globalAlpha = A;
} };

export class SameBeadOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A roti, a potato, a folded cotton shirt and a wooden plank stand in a '
    + 'row on a bench. Over each one in turn the same small gold ring lights up. Then a dotted gold line '
    + 'links the four rings. Kabir looks through his lens. The question appears: What do a roti and a '
    + 'shirt share?';
  static OPEN = opener({
    backdrop: '../../media/L04-04-03/open-bg.jpg',
    question: 'What do a roti and a shirt share?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 620, 450, 1.2], [6.5, 620, 456, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      scene,
      ...ring([535, BY], { t0: 5.9, r: 300, tone: 'gold' }),
      ...cast('kabir-lens', 'right', { t: 5.5, h: 0.43 }),
    ],
  });
}
