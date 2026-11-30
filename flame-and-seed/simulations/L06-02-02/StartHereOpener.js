// hand-tuned (P-105-06): the long tape, its glowing start stretch, the clamp and the copy are drawn here
/**
 * StartHereOpener - lesson 06-02-02 opener (motif: start-sign). A long tape of letters lies along the
 * street at dusk. A gold clamp slides along it from the left; one short stretch starts to glow, and the
 * clamp stops there and grips. Then it moves on to the right, and a thin copy grows out behind it.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, tape } from '../shared/OpenerKit.js';

const SY = 640, TY = SY - 40, X0 = 336, CELL = 24;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const SEQ = 'GCAUCGUAGCUATAATCGAUGGCAUCGA';  // the glowing stretch is TAATC (boxes 12..16)
const G0 = 12, G1 = 16, gx = (i) => X0 + i * CELL + CELL / 2;
const STOP = (gx(G0) + gx(G1)) / 2;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const glow = sm(cl((t - 1.6) / 0.5));
  tape(ctx, tones, X0, TY, SEQ, { cell: CELL, h: 26, a: cl((t - 0.2) / 0.4),
    each: (i) => ({ glow: i >= G0 && i <= G1 ? glow * (0.75 + 0.25 * Math.sin(t * 4)) : 0 }) });
  // the clamp: slides in, stops on the stretch, grips (drops onto the tape), then copies to the right
  const slide = sm(cl((t - 0.6) / 2.0)), grip = sm(cl((t - 2.6) / 0.3));
  const run = sm(cl((t - 3.2) / 2.6));
  const cx = lerp(lerp(200, STOP, slide), STOP + 220, run);
  const cy = TY - 32 + 14 * grip;
  const ca = cl((t - 0.5) / 0.4);
  // the copy: a thin strip of the letters it has passed, peeling up behind the clamp
  if (run > 0) {
    const n = Math.floor((cx - STOP) / CELL + 0.001);
    const copy = SEQ.slice(G0 + 2, G0 + 2 + n).split('').map((c) => (c === 'T' ? 'U' : c)).join('');
    tape(ctx, tones, STOP - 4, TY - 60, copy, { cell: CELL, h: 16, a: ca, each: (i) => ({ dy: -i * 2, a: cl((cx - STOP - i * CELL) / CELL) }) });
  }
  ctx.globalAlpha = A * ca;
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.roundRect(cx - 62, cy - 18, 124, 36, 14); ctx.fill();
  ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.roundRect(cx - 58, cy - 15, 116, 30, 12); ctx.fill();
  ctx.fillStyle = tones.dark;
  for (const s of [-1, 1]) ctx.fillRect(cx + s * 50 - 5, cy + 12, 10, 10 + 6 * grip);
  ctx.globalAlpha = A;
} };

export class StartHereOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. At dusk a long tape of coloured letters lies along the street. A '
    + 'gold clamp slides along it from the left. One short stretch of the tape starts to glow, and the '
    + 'clamp stops right there and grips. Then it moves on to the right, and a thin copy of the letters '
    + 'peels up behind it. Kabir peers at it. The question appears: How does the copyist find where to begin?';
  static OPEN = opener({
    backdrop: '../../media/L03-03-04/open-bg.jpg',
    question: 'How does the copyist find where to begin?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 461, 1.25], [6.5, 672, 461, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.2]],
    layers: [
      film,
      ...ring([STOP + 40, TY - 20], { t0: 5.8, r: 200, tone: 'gold' }),
      ...cast('kabir-peer', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
