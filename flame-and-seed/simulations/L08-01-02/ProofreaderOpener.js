// hand-tuned (P-105-08): the template strip, the copy growing under it, two wrong boxes plucked out by gold tongs
/**
 * ProofreaderOpener - lesson 08-01-02 opener (motif: check-twice). Over the proofing table a strip of
 * letter boxes is copied below it, box by box, each new box pairing with the one above. A wrong box
 * slips in and sits crooked; gold tongs lift it out and the right box drops in. It happens again.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, tape, LETTER } from '../shared/OpenerKit.js';

const SY = 548, N = 10, CELL = 54, X0 = 640 - N * CELL / 2, TY = SY - 200, CY = SY - 104;
const TOP = 'ATGCCGATTA', PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' };
const COPY = TOP.split('').map((c) => PAIR[c]);
const WRONG = { 3: ['A', 2.4], 7: ['G', 3.6] };   // box index: [the wrong letter, when the tongs come]
const born = (i) => 1.0 + i * 0.28;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

function box(i, t) {   // where box i of the copy is: alpha, lift, tilt, wrong or right
  const b = born(i), drop = sm(cl((t - b) / 0.25)), w = WRONG[i];
  if (t < b) return { a: 0 };
  if (!w) return { a: drop, dy: -(1 - drop) * 30 };
  if (t < w[1] + 0.85) {
    const out = sm(cl((t - w[1] - 0.35) / 0.5));
    return { a: drop * (1 - cl((t - w[1] - 0.7) / 0.15)), tone: LETTER[w[0]], dy: 8 - (1 - drop) * 30 - out * 150, dx: out * 70, rot: 0.25, wrong: 1 };
  }
  const d2 = sm(cl((t - w[1] - 0.9) / 0.3));
  return { a: d2, dy: -(1 - d2) * 40, glow: cl(1 - (t - w[1] - 1.3) / 0.8) };
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.5));
  // rungs: each copied box joins the box above it (a wrong one does not reach)
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const o = box(i, t);
    if (!o.a) continue;
    const x = X0 + i * CELL + CELL / 2;
    ctx.globalAlpha = A * o.a * 0.7;
    ctx.beginPath(); ctx.moveTo(x, TY + 30); ctx.lineTo(x, o.wrong ? TY + 48 : CY - 30); ctx.stroke();
  }
  ctx.globalAlpha = A;
  tape(ctx, tones, X0, TY, TOP, { cell: CELL, h: 58, a: seen });
  tape(ctx, tones, X0, CY, COPY, { cell: CELL, h: 58, each: (i) => box(i, t) });
  // the copier: a clear clamp riding the growing end
  const k = Math.min(N - 1, Math.max(0, (t - 1.0) / 0.28)), on = cl((t - 0.8) / 0.3) * (1 - cl((t - 4.2) / 0.5));
  if (on > 0) {
    const x = X0 + k * CELL + CELL / 2;
    ctx.globalAlpha = A * on * 0.3; ctx.fillStyle = tones.glass;
    ctx.beginPath(); ctx.roundRect(x - 38, TY - 48, 76, CY - TY + 96, 24); ctx.fill();
    ctx.globalAlpha = A * on; ctx.strokeStyle = tones.glass; ctx.lineWidth = 5; ctx.stroke();
  }
  // the gold tongs: down to the crooked box, grip, lift it away
  for (const [i, w] of Object.entries(WRONG)) {
    const u = t - w[1];
    if (u < -0.3 || u > 1.1) continue;
    const come = sm(cl((u + 0.3) / 0.6)), out = sm(cl((u - 0.35) / 0.5)), shut = cl((u - 0.25) / 0.15);
    const x = X0 + Number(i) * CELL + CELL / 2 + out * 70, y = CY + 8 - out * 150 - (1 - come) * 120;
    ctx.globalAlpha = A * cl((u + 0.3) / 0.2) * (1 - cl((u - 0.9) / 0.2));
    ctx.strokeStyle = tones.gold; ctx.lineWidth = 7;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x + 80, y - 120); ctx.lineTo(x + s * (26 - 8 * shut), y - 6); ctx.stroke();
    }
  }
  ctx.globalAlpha = A;
} };

export class ProofreaderOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Over the proofing table a strip of coloured letter boxes is copied '
    + 'below it, box by box, each new box joined to the one above. A wrong box slips in and sits crooked. '
    + 'Gold tongs lift it out and the right box drops in. It happens again further along. Ajji holds up a '
    + 'finger. The question appears: How does the copier catch its own mistakes?';
  static OPEN = opener({
    backdrop: '../../media/L08-01-02/open-bg.jpg',
    question: 'How does the copier catch its own mistakes?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 400, 1.25], [6.5, 672, 400, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([672, SY - 170], { t0: 5.8, r: 240, tone: 'gold' }),
      ...cast('ajji-hold-up', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
