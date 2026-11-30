/**
 * ChainBuilderScene-labelled - blk-l04-05-02-s03 (explain). The parts of a
 * peptide chain, one at a time: the join itself, with an O-H and an H leaving
 * as water; the chain that join leaves, with a free amine at one end and a free
 * carboxyl at the other, so it has a direction; the length a protein needs and
 * the string of letters that records its order; two chains of the same ten beads
 * in a different order; the number of sequences a chain can take; and the jobs
 * the white in milk, the cutter in saliva, muscle, hair and the eye lens all do.
 *
 * Beats (splitSteps() counts 6):
 *   0 Join   - the amine of one bead meets the carboxyl of the next: a peptide
 *              bond, a condensation, and the water that leaves.
 *   1 Ends   - a free amine at one end, a free carboxyl at the other, so the
 *              chain has a direction and is written from the amine end.
 *   2 Length - a chain long enough to fold is a protein: fifty beads to a few
 *              thousand, and its order is a string of letters.
 *   3 Two    - two chains of the same ten beads in a different order put the
 *              side chains in different places.
 *   4 Count  - peptide bond, direction, sequence, and more possible sequences
 *              than atoms in the universe.
 *   5 Jobs   - what the six named proteins do in the kitchen and in you.
 *
 * Canvas: the join plays and replays, beads slide when two are swapped, the
 * count bar grows along a log scale; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, leader, drawCard, drawWall, drawShelf, mix, darken, alpha,
  Chain, chainBead, drawChainRow, drawSeqStrip, drawCatcher,
  PEPTIDE, PEPTIDE_T, peptideState, drawPeptide, drawScale, drawJob, JOBS,
  ATOMS_LOG10, CROSS_BEADS, seqLog10, powText,
} from './ChainBuilderKit.js';

const S_JOIN = 0, S_ENDS = 1, S_LENGTH = 2, S_TWO = 3, S_COUNT = 4, S_JOBS = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_JOIN, dwellMs: null }],
  [{ idx: S_ENDS, dwellMs: null }],
  [{ idx: S_LENGTH, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_COUNT, dwellMs: null }],
  [{ idx: S_JOBS, dwellMs: null }],
];

const SHELF_Y = 452;
const FOOT_Y = 484;
/** The ten beads the slide compares, and the other order of the same ten. */
const TEN = ['V', 'S', 'K', 'D', 'A', 'G', 'N', 'T', 'C', 'E'];
const TEN_B = ['S', 'K', 'D', 'V', 'A', 'G', 'N', 'T', 'C', 'E'];
/** The six jobs slide s03 beat 5 names. */
const JOBS_SEL = ['milk', 'cutter', 'muscle', 'hair', 'eye', 'seed'];

export class ChainBuilderSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'An amino acid joins another when the amine of one meets the carboxyl of the next. One O-H from the carboxyl ' +
    'and one H from the amine leave as water, and the carbon and nitrogen are joined directly: that link is a ' +
    'peptide bond, a condensation, the same move as the ester and the sugar link, and that is the name for the ' +
    'join as written on paper: in a cell the same bond is made by a different road, with a carrier leaving ' +
    'instead of a water, which Book V shows. The chain that builds up has a ' +
    'free amine at one end and a free carboxyl at the other, so it has a direction, and chemists write it from ' +
    'the amine end. A chain long enough to fold into a working shape is a protein, most between fifty and a few ' +
    'thousand beads, and its order along the chain is its sequence, written as a string of letters. Two chains of ' +
    'the same ten beads in a different order are two different peptides, because the side chains sit in different ' +
    'places. Peptide bond, direction, sequence: there are more possible sequences than atoms in the universe. The ' +
    'white in milk is a protein, and so are the cutter in your saliva, the stuff of muscle, of hair, and the lens ' +
    'in your eye.';

  static CONTROLS = [
    { type: 'button', id: 'join', label: 'Join them' },
    { type: 'button', id: 'turn', label: 'Turn it end for end' },
    { type: 'slider', id: 'len', label: 'Beads:', min: 4, max: 200, step: 1, value: 12, suffix: '' },
    { type: 'button', id: 'swap', label: 'Swap two beads' },
    { type: 'slider', id: 'count', label: 'Beads:', min: 4, max: 200, step: 1, value: 10, suffix: '' },
    { type: 'select', id: 'which', label: 'Protein:', options: [
      { value: 'milk', label: 'milk' }, { value: 'cutter', label: 'cutter' },
      { value: 'muscle', label: 'muscle' }, { value: 'hair', label: 'hair' },
      { value: 'eye', label: 'eye lens' }, { value: 'seed', label: 'the seed' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._chain = new Chain();
    this._two = new Chain();
    this._joinT = -1;          // the atom-level join, -1 until it is run
    this._len = 12;
    this._count = 10;
    this._which = 'milk';
    this._swapped = false;
    this._swapAt = -1;
    this._crossAt = -1;
  }

  async setup() {
    await super.setup();
    this._chain.reset(['V', 'S', 'K', 'D', 'A', 'G', 'N', 'T', 'C', 'E']);
    this._two.reset(TEN_B);
    this._len = 12;
    this._count = 10;
    this._which = 'milk';
    this._joinT = -1;
    this._swapped = false;
    this._swapAt = -1;
    this._crossAt = -1;
  }

  enter(stage) {
    this._chain.flipped = false;
    // Every beat that draws a chain lays it out for itself with goal() and
    // snap(). The beats that do not (Length, Count, Jobs) let go of the layout
    // here, so a lesson resumed on one of them carries no bead positions out of
    // the beat before.
    this._chain.release();
    this._two.release();
    if (stage === S_JOIN) this._joinT = -1;
    if (stage === S_LENGTH) this._len = 12;
    if (stage === S_COUNT) { this._count = 10; this._crossAt = -1; }
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    const want = { join: S_JOIN, turn: S_ENDS, len: S_LENGTH, swap: S_TWO, count: S_COUNT, which: S_JOBS }[id];
    return want !== this.stage;
  }

  isControlDisabled() { return this._busyT(); }

  getControlValue(id) {
    if (id === 'len' || id === 'count') return id === 'len' ? this._len : this._count;
    if (id === 'which') return this._which;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'join') this._joinT = 0;
    else if (id === 'turn') { this._chain.flip(); this._turnAt = 0; }
    else if (id === 'len') this._len = Math.max(4, Math.min(200, Math.round(Number(value))));
    else if (id === 'count') this._count = Math.max(4, Math.min(200, Math.round(Number(value))));
    else if (id === 'swap') this._swap();
    else if (id === 'which') this._which = String(value);
    this.requestUiUpdate?.();
  }

  _swap() {
    const n = this._two.n;
    if (n < 2 || this._swapAt >= 0) return;
    const i = n - 1, j = n - 2;
    const xi = this._two.pos[i].x, xj = this._two.pos[j].x;
    const tmp = this._two.codes[i];
    this._two.codes[i] = this._two.codes[j];
    this._two.codes[j] = tmp;
    // the two beads start on each other's spot, so they slide across and the
    // side chains land somewhere else - which is the whole of the next lesson
    this._two.pos[i].x = xj;
    this._two.pos[j].x = xi;
    this._swapped = !this._swapped;
    this._swapAt = 0;
  }

  /** The atom-level join is a 2.2 s script; it is the only long run here. */
  _busyT() {
    return this._joinT >= 0 && this._joinT < PEPTIDE_T;
  }

  // -- pointer ------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_JOIN) { this._joinT = 0; this.requestUiUpdate?.(); return; }
    if (this.stage === S_ENDS) { this._chain.flip(); this._turnAt = 0; this.requestUiUpdate?.(); return; }
    if (this.stage === S_TWO) { this._swap(); this.requestUiUpdate?.(); return; }
  }

  // -- model --------------------------------------------------------------------

  update(d) {
    this._chain.step(d);
    this._two.step(d);
    if (this._joinT >= 0 && this._joinT < PEPTIDE_T) this._joinT = Math.min(PEPTIDE_T, this._joinT + d);
    if (this._swapAt >= 0) this._swapAt = Math.min(0.6, this._swapAt + d);
    if (this._turnAt >= 0) this._turnAt = Math.min(0.5, this._turnAt + d);
    if (this.stage === S_COUNT && this._crossAt < 0 && seqLog10(this._count) >= ATOMS_LOG10) {
      this._crossAt = 0;
      this.celebrate(W / 2, 250, 40);
    }
    if (this._crossAt >= 0) this._crossAt = Math.min(2.4, this._crossAt + d);
  }

  busy() {
    return this._busyT() || (this._swapAt >= 0 && this._swapAt < 0.6) || (this._crossAt >= 0 && this._crossAt < 2.4);
  }

  // -- paint --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, SHELF_Y);
    if (this.stage === S_JOIN) this._drawJoin(ctx, c, t);
    else if (this.stage === S_ENDS) this._drawEnds(ctx, c, t);
    else if (this.stage === S_LENGTH) this._drawLength(ctx, c, t);
    else if (this.stage === S_TWO) this._drawTwo(ctx, c, t);
    else if (this.stage === S_COUNT) this._drawCount(ctx, c, t);
    else this._drawJobs(ctx, c, t);
  }

  _foot(ctx, c, t, text, bg = c.accent) {
    pill(ctx, c, text, W / 2, FOOT_Y, { bg, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
  }

  // -- beat 0: the join, atom level ---------------------------------------------

  _drawJoin(ctx, c, t) {
    const st = peptideState(this._joinT < 0 ? 0 : this._joinT);
    const P = PEPTIDE;
    pill(ctx, c, 'the amine meets the carboxyl', W / 2, 34, { bg: c.accent, size: 15 });
    drawPeptide(ctx, c, st, { t });
    drawCatcher(ctx, c, P.dish.x, P.dish.y + 12, st.waterGone ? 1 : 0, t, false);
    if (!st.linked) {
      pill(ctx, c, 'carboxyl', P.c.x, 264, { bg: c.warning, size: 15 });
      leader(ctx, P.c.x, 250, P.c.x, P.c.y + P.c.r + 2, c.warning, 0.85);
      pill(ctx, c, 'amine', P.n.x, 264, { bg: c.s7, size: 15 });
      leader(ctx, P.n.x, 250, P.n.x, P.n.y + P.n.r + 2, c.s7, 0.85);
      pill(ctx, c, 'an O-H and an H leave', W / 2, 116, {
        bg: c.warning, size: 15, scale: 1 + 0.04 * Math.sin(t * 4),
      });
      pill(ctx, c, 'the water lands here', P.dish.x, P.dish.y + 74, { bg: c.raised, size: 14, ink: c.labelMuted });
      this._foot(ctx, c, t, 'press Join them');
      return;
    }
    const p = popAt(this._joinT, JOIN_POP);
    if (p) {
      pill(ctx, c, 'C - N peptide bond', W / 2, 116, { bg: c.accent, size: 15, ...p });
      leader(ctx, W / 2, 130, P.link.x, P.link.y - 18, c.accent, 0.85);
    }
    pill(ctx, c, 'water', P.dish.x, P.dish.y + 74, { bg: c.water, size: 15 });
    const q = popAt(this._joinT, 0.9);
    if (q) {
      pill(ctx, c, 'a condensation', 130, 404, { bg: c.good, size: 15, ...q });
      pill(ctx, c, 'the same move', 300, 404, { bg: c.labelMuted, size: 15, ...q });
      pill(ctx, c, 'on a new rung', 466, 404, { bg: c.labelMuted, size: 15, ...q });
    }
    this._foot(ctx, c, t, 'Join them again');
  }

  // -- beat 1: the ends, and the direction --------------------------------------

  _drawEnds(ctx, c, t) {
    pill(ctx, c, 'a chain with two different ends', W / 2, 34, { bg: c.accent, size: 15 });
    const lay = { cx: W / 2, y: 158, pitch: 44, flipped: this._chain.flipped };
    this._chain.goal(lay);
    this._chain.snap();
    drawChainRow(ctx, c, this._chain, lay, { r: 20, side: 13, t, charge: true, ends: true, tEnd: 1 });
    // the direction, drawn as an arrow whose head points to the amine end
    const half = (this._chain.n - 1) * lay.pitch / 2;
    const amine = lay.cx + (this._chain.flipped ? half : -half);
    const carb = 2 * lay.cx - amine;
    const y = 268;
    const sgn = this._chain.flipped ? 1 : -1;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(amine, y);
    ctx.lineTo(carb, y);
    ctx.lineWidth = 3;
    ctx.strokeStyle = c.warning;
    ctx.stroke();
    for (const [ex, d] of [[amine, -sgn], [carb, sgn]]) {
      ctx.beginPath();
      ctx.moveTo(ex + d * 16, y - 7);
      ctx.lineTo(ex, y);
      ctx.lineTo(ex + d * 16, y + 7);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
    pill(ctx, c, 'it has a direction', W / 2, y + 28, { bg: c.warning, size: 15 });
    // the string, written the way a chemist writes it: from the amine end
    drawCard(ctx, c, 20, 330, 452, 74);
    pill(ctx, c, 'the string chemists write', 36, 354, { bg: c.accent, size: 15, align: 'left' });
    drawSeqStrip(ctx, c, this._chain.fromAmine(), 40, 386, 42, { r: 11, ghost: 10 });
    pill(ctx, c, 'N first, then C', 534, 386, { bg: c.good, size: 15 });
    this._foot(ctx, c, t, this._chain.flipped ? 'the same chain, read the other way' : 'turn it end for end');
  }

  // -- beat 2: how long, and the string -----------------------------------------

  _drawLength(ctx, c, t) {
    const n = this._len;
    pill(ctx, c, 'long enough to fold: that is a protein', W / 2, 34, { bg: c.accent, size: 15 });
    const codes = longCodes(n);
    drawLongChain(ctx, c, codes, 96, 150, 44, 12, 19);
    // the ruler
    const x0 = 96, x1 = 620, top = 3.5;
    const at = (v) => x0 + (x1 - x0) * (Math.log10(Math.max(1, v)) / top);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, 214);
    ctx.lineTo(x1, 214);
    ctx.lineWidth = 3;
    ctx.strokeStyle = darken(c.stroke, 0.1);
    ctx.stroke();
    // the protein band, 50 beads to a few thousand
    ctx.beginPath();
    ctx.moveTo(at(50), 196);
    ctx.lineTo(at(3000), 196);
    ctx.lineTo(at(3000), 206);
    ctx.lineTo(at(50), 206);
    ctx.closePath();
    ctx.fillStyle = mix(c.bgSurface, c.good, 0.55);
    ctx.fill();
    for (const v of [1, 10, 100, 1000]) {
      ctx.beginPath();
      ctx.moveTo(at(v), 208);
      ctx.lineTo(at(v), 220);
      ctx.lineWidth = 2;
      ctx.strokeStyle = alpha(c.stroke, 0.95);
      ctx.stroke();
    }
    // the pointer at the chain's length
    const px = at(n);
    ctx.beginPath();
    ctx.moveTo(px, 198);
    ctx.lineTo(px, 226);
    ctx.lineWidth = 4;
    ctx.strokeStyle = n >= 50 ? c.good : c.warning;
    ctx.stroke();
    ctx.restore();
    for (const v of [1, 10, 100, 1000]) pill(ctx, c, String(v), at(v), 238, { bg: c.raised, size: 14, ink: c.labelMuted });
    pill(ctx, c, 'beads', x1, 238, { bg: c.raised, size: 14, ink: c.labelMuted });
    pill(ctx, c, '50 to a few thousand', at(400), 182, { bg: c.good, size: 14 });
    // Fifty is where most proteins sit, not a wall: plenty of folded domains are
    // shorter, so the band below the line is called "shorter than most", never
    // "too short to fold".
    pill(ctx, c, n >= 50 ? `${n} beads: a protein` : `${n} beads: shorter than most proteins`, W / 2, 78, {
      bg: n >= 50 ? c.good : c.warning, size: 15,
    });
    // the string, one letter per bead
    drawCard(ctx, c, 20, 300, 640, 88);
    pill(ctx, c, 'its sequence, one letter per bead', 36, 324, { bg: c.accent, size: 15, align: 'left' });
    // only the letters the bench can print, then ghosts: the rest of the chain is
    // the "and n more" chip's job, and drawing all n letters would run the strip
    // clean off the card and the canvas once the dial passes about eighteen
    drawSeqStrip(ctx, c, codes.slice(0, SHOWN), 40, 360, 34, { r: 12, ghost: SHOWN });
    pill(ctx, c, n > SHOWN ? `and ${n - SHOWN} more` : 'the whole chain', 660, 360, {
      bg: c.raised, size: 14, align: 'right', ink: c.label,
    });
    this._foot(ctx, c, t, 'move the Beads dial');
  }

  // -- beat 3: the same ten beads, another order --------------------------------

  _drawTwo(ctx, c, t) {
    pill(ctx, c, 'the same ten beads, a different order', W / 2, 34, { bg: c.accent, size: 15 });
    const layA = { cx: 396, y: 122, pitch: 42, flipped: false };
    const layB = { cx: 396, y: 214, pitch: 42, flipped: false };
    this._chain.goal(layA);
    this._two.goal(layB);
    this._chain.snap();
    this._two.snap();
    drawChainRow(ctx, c, this._chain, layA, { r: 14, side: 10, t });
    drawChainRow(ctx, c, this._two, layB, { r: 14, side: 10, t });
    pill(ctx, c, 'chain 1', 192, layA.y, { bg: c.accent, size: 15, align: 'right' });
    pill(ctx, c, 'chain 2', 192, layB.y, { bg: c.good, size: 15, align: 'right' });
    const rows = [{ y: 262, label: 'chain 1', codes: this._chain.fromAmine(), bg: c.accent },
      { y: 320, label: 'chain 2', codes: this._two.fromAmine(), bg: c.good }];
    for (const r of rows) {
      drawCard(ctx, c, 20, r.y, 452, 54);
      pill(ctx, c, r.label, 36, r.y + 16, { bg: r.bg, size: 14, align: 'left' });
      drawSeqStrip(ctx, c, r.codes, 40, r.y + 38, 42, { r: 10, ghost: 10 });
    }
    // the two things that make them different chains
    const p = popAt(Math.max(0, this._swapAt), 0);
    let px = 40;
    for (const [txt, bg] of [
      ['same ten beads', c.labelMuted],
      ['the side chains sit elsewhere', c.good],
      ['so it folds another way', c.good],
    ]) {
      const r = pill(ctx, c, txt, px, 402, { bg, size: 14, align: 'left', ...(p || {}) });
      px += r.w + 8;
    }
    pill(ctx, c, 'two different peptides', W / 2, 432, {
      bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4),
    });
  }

  // -- beat 4: the count --------------------------------------------------------

  _drawCount(ctx, c, t) {
    pill(ctx, c, 'peptide bond \u00b7 a direction \u00b7 sequence', W / 2, 34, { bg: c.accent, size: 15 });
    const n = this._count;
    const lg = seqLog10(n);
    const over = lg >= ATOMS_LOG10;
    const y = 320;
    drawScale(ctx, c, { x0: 80, x1: 620, y, logNow: lg, marker: ATOMS_LOG10, hot: over });
    // 20 kinds and n beads, order counted: 20 to the n-th. The exponent is the
    // bead count, not log10 of it, which is what the scale bar above is drawing.
    pill(ctx, c, `${n} beads: ${powText(20, n)} chains`, W / 2, 250, {
      bg: over ? c.good : c.accent, size: 15,
    });
    if (over) {
      const p = popAt(Math.max(0, this._crossAt), 0);
      pill(ctx, c, 'more chains than atoms in the universe', W / 2, 414, { bg: c.good, size: 15, ...(p || {}) });
    } else {
      pill(ctx, c, `${CROSS_BEADS} beads is where it passes them`, W / 2, 414, { bg: c.warning, size: 15 });
      this._foot(ctx, c, t, 'move the Beads dial past 62');
    }
  }

  // -- beat 5: the jobs ---------------------------------------------------------

  _drawJobs(ctx, c, t) {
    pill(ctx, c, 'a protein is a chain that does a job', W / 2, 34, { bg: c.accent, size: 15 });
    const w = 192, h = 156, gx = 32, gy = 12;
    JOBS_SEL.forEach((id, i) => {
      const x = 20 + (i % 3) * (w + gx);
      const y = 74 + Math.floor(i / 3) * (h + gy);
      const k = Math.min(1, Math.max(0, (this.age - 0.12 * i) / 0.4));
      if (k <= 0) return;
      ctx.save();
      ctx.globalAlpha *= outBackLocal(k);
      drawJob(ctx, c, id, x, y, w, h, { hot: id === this._which, t });
      ctx.restore();
    });
    pill(ctx, c, JOBS.find((j) => j.id === this._which).label, W / 2, 424, { bg: c.s5, size: 15 });
    this._foot(ctx, c, t, 'pick one from the Protein list');
  }
}

const JOIN_POP = 0.35;
/** How many letters of the sequence the bench can actually print. */
const SHOWN = 12;

/** The first n beads of a repeating pattern, so any length has real beads in it. */
function longCodes(n) {
  const pat = TEN.concat(['F', 'W', 'H', 'R', 'Q', 'N', 'P', 'I', 'Y', 'L']);
  const out = [];
  for (let i = 0; i < n; i++) out.push(pat[i % pat.length]);
  return out;
}

/** Up to `shown` real beads, then a coil standing for the rest of the chain. */
function drawLongChain(ctx, c, codes, x, y, pitch, shown, r) {
  const n = Math.min(codes.length, shown);
  for (let i = 0; i < n; i++) {
    chainBead(ctx, c, codes[i], x + i * pitch, y, r, { charge: 0 });
  }
  if (codes.length <= shown) return;
  const x0 = x + (n - 1) * pitch + r + 10;
  const x1 = Math.min(648, x0 + 60 + (codes.length - shown) * 3.2);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let px = x0; px <= x1; px += 6) {
    const py = y + Math.sin((px - x0) / 9) * 12;
    if (px === x0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = c.stroke;
  ctx.stroke();
  ctx.restore();
}

function outBackLocal(t) {
  const u = Math.max(0, Math.min(1, t));
  const s = 1.70158, xv = u - 1;
  return 1 + (s + 1) * xv * xv * xv + s * xv * xv;
}
