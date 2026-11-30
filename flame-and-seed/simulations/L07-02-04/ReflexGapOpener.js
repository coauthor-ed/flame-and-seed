// hand-tuned (P-105-07): the fingertip, spinal cord, head, muscle, the two gaps and the hot spot are drawn here
/**
 * ReflexGapOpener - lesson 07-02-04 opener (motif: reflex-loop). Below the terrace parapet a fingertip
 * touches a hot spot. A blue message runs up to the spinal cord, crosses a gap and turns straight back
 * to the arm muscle, which jerks and pulls the finger away. A slow pale message keeps climbing to the
 * head, and the head flashes only after the hand has moved.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, zip, ball } from '../shared/OpenerKit.js';

const FT = [420, 640], CORD = [640, 430, 650], HEAD = [640, 220], MUS = [860, 600];
const GAP1 = [600, 600], GAP2 = [700, 600];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

function line(ctx, pts) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }

function gapGlow(ctx, tones, [x, y], t, t0) {
  const on = cl((t - t0) / 0.15) * (1 - cl((t - t0 - 0.5) / 0.4));
  ctx.fillStyle = tones.gold; ctx.globalAlpha *= 0.3 + 0.7 * on;
  ctx.beginPath(); ctx.arc(x, y, 7 + 6 * on, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha /= 0.3 + 0.7 * on;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  const pull = sm(cl((t - 2.1) / 0.35));
  // the hot spot
  ctx.globalAlpha = A * seen * 0.5; ctx.fillStyle = tones.flame;
  ctx.beginPath(); ctx.ellipse(FT[0] - 10, FT[1] + 34, 70, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * seen; ctx.fillStyle = tones.gold;
  ctx.beginPath(); ctx.ellipse(FT[0] - 10, FT[1] + 34, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
  // the nerves, broken at the two gaps
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 7; ctx.lineCap = 'round';
  line(ctx, [[FT[0], FT[1] - pull * 50], [520, 610], [GAP1[0] - 10, GAP1[1]]]);
  line(ctx, [[GAP1[0] + 10, GAP1[1]], [CORD[0] - 10, GAP1[1]]]);
  line(ctx, [[CORD[0] + 10, GAP2[1]], [GAP2[0] - 10, GAP2[1]]]);
  line(ctx, [[GAP2[0] + 10, GAP2[1]], [MUS[0] - 60, MUS[1]]]);
  ctx.lineWidth = 5; line(ctx, [[CORD[0], CORD[1]], [HEAD[0], HEAD[1] + 50]]);
  // the spinal cord
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(CORD[0] - 16, CORD[1], 32, CORD[2] - CORD[1], 14); ctx.fill(); ctx.stroke();
  gapGlow(ctx, tones, GAP1, t, 1.15); gapGlow(ctx, tones, GAP2, t, 1.75);
  // the head, which flashes only when the slow message arrives (3.8 s)
  const hf = cl((t - 3.8) / 0.2) * (1 - cl((t - 4.6) / 0.6));
  ctx.globalAlpha = A * seen; ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(HEAD[0], HEAD[1], 50, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (hf > 0.01) {
    ctx.globalAlpha = A * hf; ctx.fillStyle = tones.flame;
    ctx.beginPath(); ctx.arc(HEAD[0], HEAD[1], 50, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = tones.flame; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(HEAD[0], HEAD[1], 60 + 30 * cl((t - 3.8) / 0.6), 0, Math.PI * 2); ctx.stroke();
  }
  // the arm muscle: jerks when the turned message lands (2.1 s)
  const jerk = Math.sin(Math.PI * cl((t - 2.1) / 0.35));
  ctx.globalAlpha = A * seen; ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(MUS[0], MUS[1] - jerk * 6, 64 - jerk * 12, 32 + jerk * 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // the fingertip, pulled off the hot spot by the jerk
  ball(ctx, tones, FT[0], FT[1] - pull * 50, 20, 'warm', seen);
  ctx.globalAlpha = A;
} };

export class ReflexGapOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A fingertip touches a hot spot. A blue message runs up to the spinal '
    + 'cord, crosses a small gap and turns straight back to the arm muscle, which jerks and pulls the '
    + 'finger away. A slow pale message keeps climbing to the head. The head flashes only after the hand '
    + 'has moved. Kabir jumps back. The question appears: Why does the hand move before it hurts?';
  static OPEN = opener({
    backdrop: '../../media/L02-02-01/open-bg.jpg',
    question: 'Why does the hand move before it hurts?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 419, 1.1], [6.5, 660, 419, 1.1], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...zip('up', [FT[0], FT[1] - 4], [CORD[0], GAP1[1]], { t0: 0.6, dur: 0.6, tone: 'water', bend: -20 }),
      ...zip('turn', [CORD[0], GAP2[1]], [MUS[0] - 60, MUS[1]], { t0: 1.4, dur: 0.6, tone: 'gold', bend: 0 }),
      ...zip('pain', [CORD[0], CORD[1]], [HEAD[0], HEAD[1] + 50], { t0: 1.4, dur: 2.4, tone: 'lite', bend: 0 }),
      ...ring([640, 450], { t0: 5.8, r: 260, tone: 'gold' }),
      ...cast('kabir-startled', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
