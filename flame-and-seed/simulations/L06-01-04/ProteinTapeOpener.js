// hand-tuned (P-105-06): the board's two rows and the frame that moves between them are drawn here
/**
 * ProteinTapeOpener - lesson 06-01-04 opener (motif: which-tape). On the wall board: a row of four
 * big letter boxes (the four letters of the tape) and above it a row of twenty beads of many kinds.
 * A gold frame sits round the four letters, then lifts and moves to the row of twenty beads.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, tape } from '../shared/OpenerKit.js';

const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const BY = 250, LY = 360;                                 // bead row, letter row (on the board)
const TONES = ['leaf', 'warm', 'water', 'flame', 'gold'];
const SIZES = [11, 14, 9, 13, 12];
const beadX = (i) => 438 + i * 24.6;
const FB = [420, BY - 26, 920, BY + 26], FL = [560, LY - 40, 784, LY + 40];

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const beads = cl((t - 0.3) / 0.6), letters = cl((t - 0.5) / 0.6);
  for (let i = 0; i < 20; i++) {
    const a = cl(beads * 20 - i * 0.6);
    const lift = sm(cl((t - 3.6 - i * 0.03) / 0.5)) * (1 - sm(cl((t - 4.4) / 0.5)));
    ball(ctx, tones, beadX(i), BY - lift * 8, SIZES[(i * 3) % 5], TONES[(i * 7 + (i >> 2)) % 5], a);
  }
  tape(ctx, tones, 560, LY, 'AUGC', { cell: 56, h: 56, a: letters });
  // the frame: on the letters, then on the beads
  const show = cl((t - 1.2) / 0.4), m = sm(cl((t - 3.0) / 0.9));
  const f = FL.map((v, k) => lerp(v, FB[k], m));
  ctx.globalAlpha = A * show; ctx.strokeStyle = tones.dark; ctx.lineWidth = 11;
  const rr = (b) => { ctx.beginPath(); ctx.roundRect(b[0], b[1], b[2] - b[0], b[3] - b[1], 14); };
  rr(f); ctx.stroke(); ctx.strokeStyle = tones.gold; ctx.lineWidth = 6; rr(f); ctx.stroke();
  ctx.globalAlpha = A;
} };

export class ProteinTapeOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the wall board are two rows: twenty beads of many kinds, and '
    + 'below them four big letter boxes in four colours. A gold frame sits round the four letters. '
    + 'Then it lifts and moves up to the row of twenty beads. Kabir folds his arms. The question '
    + 'appears: What if protein were the tape instead?';
  static OPEN = opener({
    backdrop: '../../media/L01-05-02/open-bg.jpg',
    question: 'What if protein were the tape instead?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 330, 1.2], [6.5, 672, 334, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([670, 300], { t0: 5.8, r: 230, tone: 'gold' }),
      ...cast('kabir-arms-crossed', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
