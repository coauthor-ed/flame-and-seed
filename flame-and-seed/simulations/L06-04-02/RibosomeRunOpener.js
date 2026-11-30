// hand-tuned (P-105-06): the tape off the loom roll, the walking machine and its bead chain are drawn here
/**
 * RibosomeRunOpener - lesson 06-04-02 opener (motif: thread-through). A letter tape runs off the loom
 * roll across the room. Two halves of a machine close round it and step along it, three letters at a
 * time; at every step one more gold bead joins a chain that grows up out of the machine.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, rod, tape, machine } from '../shared/OpenerKit.js';

const SY = 600, TY = 470, X0 = 200, CELL = 22;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const SEQ = 'GCAUGGCUAAAGCUUCCGGAUCAGGCUUCAUAGCGAUCCAGCU';
const M0 = 520, STEP = 3 * CELL, STEPS = [1.6, 2.4, 3.2, 4.0];

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the tape: from the roll at the left, up to its run across the room
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(110, SY - 50); ctx.quadraticCurveTo(150, TY, X0, TY); ctx.stroke();
  tape(ctx, tones, X0, TY, SEQ, { cell: CELL, h: 22, a: cl((t - 0.2) / 0.4) });
  // the machine: closes at 1.0, then steps
  const n = STEPS.reduce((a, s) => a + sm(cl((t - s) / 0.3)), 0);
  const mx = M0 + n * STEP;
  const close = sm(cl((t - 0.9) / 0.5));
  // the chain: one bead per finished step, rising up and to the left of the machine top
  const k = STEPS.filter((s) => t > s + 0.3).length;
  const pts = [];
  for (let i = 0; i <= k; i++) {
    const age = i === k ? 0 : (k - i);
    pts.push([mx - 30 - age * 26, TY - 120 - age * 30 + Math.sin(age * 1.4) * 8]);
  }
  for (let i = 0; i + 1 < pts.length; i++) rod(ctx, tones, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 5, 'lite', close);
  pts.forEach(([x, y], i) => ball(ctx, tones, x, y, 13, 'gold', i === k ? close : 1));
  machine(ctx, tones, mx, TY, { s: 0.9, open: 1 - close, a: cl((t - 0.5) / 0.4) });
  ctx.globalAlpha = A;
} };

export class RibosomeRunOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A tape of coloured letters runs off the loom roll and across the '
    + 'room. Two halves of a machine close round it and step along it, three letters at a time. At every '
    + 'step one more gold bead joins a chain that grows up out of the machine. Ajji leans in. The question '
    + 'appears: How does a machine build a chain from tape?';
  static OPEN = opener({
    backdrop: '../../media/L04-04-03/open-bg.jpg',
    question: 'How does a machine build a chain from tape?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 620, 430, 1.25], [6.5, 620, 434, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([M0 + 2 * STEP, TY - 70], { t0: 5.8, r: 190, tone: 'gold' }),
      ...cast('ajji-lean-in', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
