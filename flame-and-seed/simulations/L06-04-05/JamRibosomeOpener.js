// hand-tuned (P-105-06): the machine on its tape, its chain and the three ways it breaks are drawn here
/**
 * JamRibosomeOpener - lesson 06-04-05 opener (motif: wrong-bead). A machine runs along a letter tape
 * over the pharmacy counter, adding gold beads to its chain. A wrong red bead joins. Then a letter
 * drops out of the tape, and the beads made after it come out grey. Then a small spanner drops into
 * the machine and it stops dead.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, rod, tape, machine } from '../shared/OpenerKit.js';

const SY = 525, TY = 400, MX = 640, CELL = 22;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const SEQ = 'AUGGCUUCAGGAUCCGAAGCUUGGAUCAAGGCUCCGAUAAGCUUGCAGGCU';
const STOP = 4.0, JOIN = [1.0, 1.6, 2.2, 2.6, 3.4, 3.8];
const TONE = ['gold', 'gold', 'gold', 'flame', 'smoke', 'smoke'];
const DROP_AT = 3.0;                                      // a letter falls out of the tape

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the tape slides left under the machine until the spanner stops it
  const run = Math.min(t, STOP) - 0.6;
  const off = -Math.max(0, run) * 60;
  const gone = 24;                                       // the box that drops out
  const a = cl((t - 0.2) / 0.4);
  tape(ctx, tones, 300 + off, TY, SEQ, { cell: CELL, h: 22, a, each: (i) => {
    if (i < gone) return null;
    const u = cl((t - DROP_AT) / 0.7);
    if (i === gone) return { dy: u * u * (SY - TY - 12), rot: u * 0.9, a: 1 };
    return { dx: -CELL * sm(cl((t - DROP_AT - 0.5) / 0.4)) };
  } });
  // the chain: up and to the left from the machine top
  const n = JOIN.filter((j) => t > j).length;
  const pts = [];
  for (let i = 0; i < n; i++) { const age = n - 1 - i; pts.push([MX - 40 - age * 30, TY - 110 - age * 22 + Math.sin(age * 1.3) * 8]); }
  for (let i = 0; i + 1 < pts.length; i++) rod(ctx, tones, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 5, 'lite');
  pts.forEach(([x, y], i) => ball(ctx, tones, x, y, 13, TONE[i], cl((t - JOIN[i]) / 0.25)));
  // the machine, jiggling while it works, still once the spanner lands
  const work = t < STOP ? Math.sin(t * 14) * 2 : 0;
  machine(ctx, tones, MX, TY + work, { s: 0.85, a });
  // the spanner
  const sp = cl((t - 3.6) / 0.4), sa = cl((t - 3.5) / 0.2);
  if (sa > 0) {
    const sx = MX + 20, sy = TY - 260 + 190 * sp * sp;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(0.6 + (1 - sp) * 1.5);
    rod(ctx, tones, 0, -40, 0, 40, 12, 'glass', sa);
    ctx.globalAlpha = A * sa; ctx.strokeStyle = tones.dark; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.arc(0, -52, 16, 0.6, Math.PI * 2 - 2.2); ctx.stroke();
    ctx.strokeStyle = tones.glass; ctx.lineWidth = 9; ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = A;
} };

export class JamRibosomeOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Over the pharmacy counter a machine runs along a letter tape, adding '
    + 'gold beads to a chain. A wrong red bead joins. Then one letter drops out of the tape, and the beads '
    + 'made after it come out grey. Then a small spanner drops into the machine and it stops dead. Kabir '
    + 'stands with his hands on his hips. The question appears: What breaks a ribosome, and what only some?';
  static OPEN = opener({
    backdrop: '../../media/L04-03-01/open-bg.jpg',
    question: 'What breaks a ribosome, and what only some?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 380, 1.2], [6.5, 640, 384, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([MX - 40, TY - 100], { t0: 5.8, r: 180, tone: 'flame' }),
      ...cast('kabir-hands-hips', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
