// hand-tuned (P-105-07): the gland, the tube, the heart that speeds up and the liver cell are drawn here
/**
 * TraceMessageOpener - lesson 07-01-02 opener (motif: relay-chain). On the hallway stand a small gland
 * flashes. A gold drop runs along a red tube to the heart, which starts to beat faster, and on to a
 * liver cell, which lets go of a shower of sugar beads onto the stand.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, zip, ball } from '../shared/OpenerKit.js';

const SY = 507;
const G = [460, SY - 26], H = [672, SY - 60], L = [900, SY - 66];
const BEND = -120;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const SUGAR = Array.from({ length: 10 }, (_, i) => ({
  in: [L[0] - 26 + (i % 4) * 17, L[1] - 18 + Math.floor(i / 4) * 17],
  out: [1000 + (i % 5) * 19, SY - 9 - Math.floor(i / 5) * 17],
  t0: 3.1 + i * 0.09,
}));

function tube(ctx, tones, a, b) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + BEND;
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(mx, my, b[0], b[1]); ctx.stroke();
}

function heart(ctx, tones, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.35, y + s * 0.1, x - s * 0.9, y - s * 0.95, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.9, y - s * 0.95, x + s * 1.35, y + s * 0.1, x, y + s * 0.9);
  ctx.closePath();
  ctx.fillStyle = tones.flame; ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.45;
  ctx.beginPath(); ctx.ellipse(x - s * 0.45, y - s * 0.3, s * 0.18, s * 0.11, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha /= 0.45;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl(t / 0.4);
  // the red tube
  ctx.globalAlpha = A * seen * 0.75; ctx.strokeStyle = tones.flame; ctx.lineWidth = 8; ctx.lineCap = 'round';
  tube(ctx, tones, G, H); tube(ctx, tones, H, L);
  ctx.globalAlpha = A * seen;
  // the gland, and its flash at 0.6 s
  ball(ctx, tones, G[0], G[1], 24, 'gold', seen);
  const f = cl((t - 0.6) / 0.6);
  if (f > 0 && f < 1) {
    ctx.globalAlpha = A * (1 - f); ctx.strokeStyle = tones.gold; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(G[0], G[1], 26 + 50 * f, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = A;
  }
  // the heart: a calm beat, faster once the drop arrives (1.8 s)
  const ph = 2 * Math.PI * (1.1 * t + 1.5 * Math.max(0, t - 1.8));
  const beat = Math.pow(Math.max(0, Math.sin(ph)), 6) * (t > 1.8 ? 0.16 : 0.08);
  const hs = 52 * (1 + beat);
  heart(ctx, tones, H[0], SY - hs * 0.9 - 4, hs);
  // the liver cell
  ctx.fillStyle = tones.warm; ctx.globalAlpha = A * seen * 0.35;
  ctx.beginPath(); ctx.arc(L[0], L[1], 66, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.warm; ctx.lineWidth = 6; ctx.stroke();
  // its sugar beads: packed inside, then out onto the stand once the drop arrives (3.0 s)
  for (const b of SUGAR) {
    const u = sm(cl((t - b.t0) / 0.55));
    const x = lerp(b.in[0], b.out[0], u), y = lerp(b.in[1], b.out[1], u) - Math.sin(Math.PI * u) * 60;
    ball(ctx, tones, x, y, 9, 'lite', seen);
  }
  ctx.globalAlpha = A;
} };

export class TraceMessageOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the hallway stand a small gland flashes. A gold drop runs along a '
    + 'red tube to the heart, which starts to beat faster, and on to a liver cell that lets go of a '
    + 'shower of sugar beads. Kabir jumps back, startled. The question appears: Where does the '
    + 'message go after the gland?';
  static OPEN = opener({
    backdrop: '../../media/L02-04-03/open-bg.jpg',
    question: 'Where does the message go after the gland?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 420, 1.2], [6.5, 700, 424, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...zip('d1', G, H, { t0: 1.0, dur: 0.8, tone: 'gold', bend: BEND }),
      ...zip('d2', H, L, { t0: 2.2, dur: 0.8, tone: 'gold', bend: BEND }),
      ...ring([800, SY - 90], { t0: 5.8, r: 210, tone: 'gold' }),
      ...cast('kabir-startled', 'left', { t: 4.6, h: 0.43 }),
    ],
  });
}
