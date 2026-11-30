// hand-tuned (P-105-08): a whale pushed at the fish drawer jams; at the mammal drawer it slides in and blows a spout
/**
 * WhaleFishOpener - lesson 08-06-04 opener (motif: wrong-drawer). On the rock ledge by the sea stand two
 * drawers: one marked with fish, one marked with a cow. A whale glides to the fish drawer and jams in
 * its narrow slot with a red flash. It backs out, glides on to the cow drawer, slides in, and blows a
 * spout of air.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 434, FD = 700, MD = 960, DW = 200, DH = 150, WY = SY - DH - 70;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function whale(ctx, tones, x, y, s, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a;
  ctx.fillStyle = tones.water; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(90, 0); ctx.bezierCurveTo(90, -46, -40, -50, -80, -10); ctx.lineTo(-112, -34); ctx.lineTo(-104, 0); ctx.lineTo(-112, 30); ctx.lineTo(-80, 10);
  ctx.bezierCurveTo(-40, 40, 90, 40, 90, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.6; ctx.beginPath(); ctx.ellipse(30, 18, 50, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= 0.6;
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(60, -6, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function fish(ctx, tones, x, y) {
  ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(x, y, 20, 10, 0, 0, Math.PI * 2); ctx.moveTo(x - 18, y); ctx.lineTo(x - 32, y - 10); ctx.lineTo(x - 32, y + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
}
function cow(ctx, tones, x, y) {
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const lx of [-14, -6, 8, 16]) { ctx.beginPath(); ctx.moveTo(x + lx, y); ctx.lineTo(x + lx, y + 14); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(x, y - 2, 24, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x + 28, y - 10, 9, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(x - 6, y - 4, 4, 0, Math.PI * 2); ctx.fill();
}
function drawer(ctx, tones, x, slotH, glow) {
  ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(x - DW / 2, SY - DH, DW, DH, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.roundRect(x - DW / 2 + 18, SY - DH - slotH / 2 + 2, DW - 36, slotH, 6); ctx.fill();
  if (glow > 0) { ctx.save(); ctx.globalAlpha *= glow; ctx.strokeStyle = tones.gold; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(x - DW / 2 - 6, SY - DH - 6, DW + 12, DH + 12, 14); ctx.stroke(); ctx.restore(); }
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.4));
  ctx.globalAlpha = A * seen;
  const fitIn = sm(cl((t - 3.8) / 0.6));
  drawer(ctx, tones, FD, 14, 0); fish(ctx, tones, FD - 30, SY - 60); fish(ctx, tones, FD + 40, SY - 90);
  drawer(ctx, tones, MD, 26, cl((t - 4.3) / 0.3) * (1 - cl((t - 6) / 0.6))); cow(ctx, tones, MD, SY - 75);
  ctx.globalAlpha = A;
  // the whale: glides to the fish drawer, jams (shake, red flash), backs out, glides on, slides into the cow drawer
  const go1 = sm(cl((t - 0.6) / 1.4)), back = sm(cl((t - 2.8) / 0.4)), go2 = sm(cl((t - 3.1) / 0.8));
  let x = lerp(380, FD, go1), y = lerp(WY, SY - DH - 40, go1);
  x = lerp(x, FD - 40, back); y = lerp(y, WY, back);
  x = lerp(x, MD, go2); y = lerp(y, WY + 10, go2);
  const jam = t > 2.0 && t < 2.8 ? Math.sin(t * 50) * 5 * (1 - (t - 2.0) / 0.8) : 0;
  y = lerp(y, SY - DH - 4, fitIn);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 1344, SY - DH - (fitIn > 0 ? 0 : -400)); ctx.clip();
  whale(ctx, tones, x + jam, y, lerp(0.75, 0.55, fitIn), seen);
  ctx.restore();
  const flash = cl((t - 2.0) / 0.15) * (1 - cl((t - 2.3) / 0.5));
  if (flash > 0) { ctx.globalAlpha = A * flash; ctx.strokeStyle = tones.flame; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(FD, SY - DH, 70, 0, Math.PI * 2); ctx.stroke(); }
  // the spout once it is in
  const sp = cl((t - 4.6) / 0.4) * (1 - cl((t - 6.0) / 0.8));
  if (sp > 0) {
    ctx.globalAlpha = A * sp; ctx.fillStyle = tones.lite;
    for (let k = 0; k < 6; k++) { const h = 30 + k * 14 * sp; ctx.beginPath(); ctx.arc(MD + 14 + (k % 2 ? 10 : -10) * (k / 6), SY - DH - h, 8 + k, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = A;
} };

export class WhaleFishOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the rock ledge by the sea stand two drawers: one marked with fish, '
    + 'one marked with a cow. A whale glides to the fish drawer and jams in its narrow slot with a red '
    + 'flash. It backs out, glides on to the cow drawer, slides in, and blows a spout of air. Kabir '
    + 'shrugs. The question appears: What if we file a whale with fish?';
  static OPEN = opener({
    backdrop: '../../media/L02-03-04/open-bg.jpg',
    question: 'What if we file a whale with fish?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 330, 1.2], [6.5, 700, 330, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([MD, SY - DH - 20], { t0: 5.8, r: 170, tone: 'water' }),
      ...cast('kabir-shrug', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
