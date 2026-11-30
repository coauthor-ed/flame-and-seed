// hand-tuned (P-105-06): the tape, the pen tap, the one changed letter and the one changed bead are drawn here
/**
 * TapeEditorOpener - lesson 06-04-03 opener (motif: change-one). Under the night lamp a tape of nine
 * letters floats over the desk, with a chain of three beads below it, one bead under each three-letter
 * word. A gold pen taps the fifth letter and it flips to another letter. Then the middle bead flips to
 * another kind. Nothing else changes.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, rod, tape } from '../shared/OpenerKit.js';

const SY = 559, X0 = 447, CELL = 50, TY = 330, BY = 450;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const T0 = 'GAGCUGAAA', T1 = 'GAGCAGAAA', FLIP = 2.2, BEAD = 3.0;

const film = { id: 'film', kind: 'draw', at: [0, 0], front: true, draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const f = cl((t - FLIP) / 0.4);                         // 0..1 the letter turns over
  const sq = Math.abs(Math.cos(Math.PI * f));
  const a = cl((t - 0.3) / 0.4);
  tape(ctx, tones, X0, TY, f < 0.5 ? T0 : T1, { cell: CELL, h: 54, a,
    each: (i) => (i === 4 ? { glow: sm(cl((t - FLIP) / 0.3)) * (1 - sm(cl((t - 4.5) / 0.6))), dy: 0, rot: 0, a: 1, ...(f > 0 && f < 1 ? { tone: 'lite' } : {}) } : null) });
  if (f > 0 && f < 1) {   // the turning letter: squashed across, drawn over its box
    const x = X0 + 4 * CELL + CELL / 2;
    ctx.globalAlpha = A * a; ctx.fillStyle = tones[f < 0.5 ? 'gold' : 'water'];
    ctx.fillRect(x - (CELL - 9) / 2 * sq, TY - 24, (CELL - 9) * sq, 48);
    ctx.globalAlpha = A;
  }
  // word brackets under each three letters
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 4; ctx.globalAlpha = A * a * 0.8;
  for (let w = 0; w < 3; w++) {
    const x0 = X0 + w * 3 * CELL + 6, x1 = x0 + 3 * CELL - 12;
    ctx.beginPath(); ctx.moveTo(x0, TY + 38); ctx.lineTo(x0, TY + 46); ctx.lineTo(x1, TY + 46); ctx.lineTo(x1, TY + 38); ctx.stroke();
  }
  ctx.globalAlpha = A;
  // the beads, one under each word; the middle one turns over at BEAD
  const bx = (w) => X0 + w * 3 * CELL + 1.5 * CELL;
  rod(ctx, tones, bx(0), BY, bx(1), BY, 7, 'lite', a); rod(ctx, tones, bx(1), BY, bx(2), BY, 7, 'lite', a);
  const g = cl((t - BEAD) / 0.4), s2 = Math.abs(Math.cos(Math.PI * g));
  ball(ctx, tones, bx(0), BY, 30, 'leaf', a);
  ball(ctx, tones, bx(2), BY, 30, 'water', a);
  ctx.save(); ctx.translate(bx(1), BY); ctx.scale(Math.max(0.05, s2), 1);
  ball(ctx, tones, 0, 0, 30, g < 0.5 ? 'gold' : 'flame', a);
  ctx.restore();
  // the pen: comes down to the fifth letter, taps, lifts away
  const pin = sm(cl((t - 1.4) / 0.6)), pout = sm(cl((t - 2.7) / 0.6));
  const px = X0 + 4.5 * CELL + 50 * pout, py = TY - 36 - 160 * (1 - pin) - 140 * pout + Math.sin(Math.PI * cl((t - 2.0) / 0.25)) * -10;
  const pa = cl((t - 1.3) / 0.3) * (1 - cl((t - 3.2) / 0.4));
  if (pa > 0) {
    rod(ctx, tones, px, py, px + 50, py - 110, 12, 'gold', pa);
    ctx.globalAlpha = A * pa; ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class TapeEditorOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Under the night lamp a tape of nine coloured letters floats over the '
    + 'desk. Below it hangs a chain of three beads, one under each three-letter word. A gold pen taps the '
    + 'fifth letter, and it turns over into a different letter. Then the middle bead turns over into a '
    + 'different kind of bead. Nothing else changes. Kabir points. The question appears: What does '
    + 'changing one letter do to a protein?';
  static OPEN = opener({
    backdrop: '../../media/L02-04-05/open-bg.jpg',
    question: 'What does changing one letter do to a protein?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 400, 1.2], [6.5, 700, 404, 1.2], [8, 672, 384, 1]],
    night: [[0, 0.5]],
    layers: [
      film,
      ...ring([X0 + 4.5 * CELL, (TY + BY) / 2], { t0: 5.8, r: 150, tone: 'warm' }),
      ...cast('kabir-point', 'left', { t: 4.6, h: 0.43 }),
    ],
  });
}
