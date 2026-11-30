// hand-tuned (P-105-08): the copy-error dial, a row of identical copies wiped out, a varied row where two survive
/**
 * GoldilocksOpener - lesson 08-01-05 opener (motif: dial-errors). A dial set to zero copying errors
 * prints a row of identical green copies. A hot wave sweeps over them and every one goes grey. The
 * dial turns a little: the next row comes out varied, and when the wave comes again two of them live.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 456, DIAL = [440, SY - 130], RA = SY - 205, RB = SY - 85, XS = Array.from({ length: 8 }, (_, i) => 590 + i * 64);
const VARIED = ['leaf', 'warm', 'water', 'leaf', 'gold', 'flame', 'water', 'warm'];
const LIVE = [1, 7];   // the two that survive the second wave
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function wave(ctx, tones, y, t0, t) {   // a hot band sweeping left to right
  const u = (t - t0) / 0.9;
  if (u < 0 || u > 1.2) return -1;
  const x = lerp(550, 1100, u);
  ctx.globalAlpha = 0.45 * (1 - cl((u - 0.9) / 0.3)); ctx.fillStyle = tones.flame;
  ctx.beginPath(); ctx.ellipse(x, y, 70, 56, 0, 0, Math.PI * 2); ctx.fill();
  return x;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the dial: zero errors at the far left, turned a little at 3 s
  const ang = -Math.PI * 1.1 + 0.55 * sm(cl((t - 3.0) / 0.5));
  ctx.globalAlpha = A * cl(t / 0.4);
  ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.arc(DIAL[0], DIAL[1], 64, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 6; ctx.stroke();
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let k = 0; k <= 6; k++) {
    const a = -Math.PI * 1.1 + k * Math.PI * 1.2 / 6;
    ctx.beginPath(); ctx.moveTo(DIAL[0] + Math.cos(a) * 48, DIAL[1] + Math.sin(a) * 48); ctx.lineTo(DIAL[0] + Math.cos(a) * 58, DIAL[1] + Math.sin(a) * 58); ctx.stroke();
  }
  ctx.strokeStyle = tones.gold; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(DIAL[0], DIAL[1]); ctx.lineTo(DIAL[0] + Math.cos(ang) * 50, DIAL[1] + Math.sin(ang) * 50); ctx.stroke();
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(DIAL[0], DIAL[1], 9, 0, Math.PI * 2); ctx.fill();
  // row A: identical copies, all lost to the first wave
  ctx.globalAlpha = A; wave(ctx, tones, RA, 2.0, t);
  XS.forEach((x, i) => {
    const b = sm(cl((t - 0.5 - i * 0.09) / 0.3)), hit = 2.0 + (x - 550) / 550 * 0.9, dead = cl((t - hit) / 0.4);
    if (b <= 0) return;
    ctx.globalAlpha = A * b * (1 - 0.65 * dead);
    ctx.fillStyle = dead > 0.5 ? tones.glass : tones.leaf;
    ctx.beginPath(); ctx.arc(x, RA, 26 * (1 - 0.3 * dead), 0, Math.PI * 2); ctx.fill();
  });
  // row B: varied copies after the turn; two live through the second wave
  ctx.globalAlpha = A; wave(ctx, tones, RB, 4.0, t);
  XS.forEach((x, i) => {
    const b = sm(cl((t - 3.4 - i * 0.09) / 0.3)), hit = 4.0 + (x - 550) / 550 * 0.9;
    if (b <= 0) return;
    const live = LIVE.includes(i), dead = live ? 0 : cl((t - hit) / 0.4), glow = live ? cl((t - hit) / 0.4) : 0;
    ctx.globalAlpha = A * b * (1 - 0.65 * dead);
    if (glow > 0) { ctx.strokeStyle = tones.gold; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, RB, 34, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = dead > 0.5 ? tones.glass : tones[VARIED[i]];
    ctx.beginPath(); ctx.arc(x, RB, 26 * (1 - 0.3 * dead), 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = A;
} };

export class GoldilocksOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Over the shop counter a dial is set to zero copying errors, and a row '
    + 'of eight identical green copies appears. A hot wave sweeps across and every one of them turns '
    + 'grey. The dial turns a little. The next row comes out in different colours, and when the wave '
    + 'comes again two of them stay bright. Ajji folds her arms. The question appears: Is zero copying '
    + 'errors really the best?';
  static OPEN = opener({
    backdrop: '../../media/L04-06-01/open-bg.jpg',
    question: 'Is zero copying errors really the best?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 330, 1.25], [6.5, 700, 330, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([XS[LIVE[0]] + 160, RB], { t0: 5.8, r: 230, tone: 'gold' }),
      ...cast('ajji-arms-folded', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
