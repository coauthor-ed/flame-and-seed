/**
 * MitosisScene - blk-l08-01-03-s02 (observe). Kabir's toy cell with four
 * chromosomes, a bin of seven steps, and the one job of finding the order that
 * gives two daughters with four each, every single time.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens    - four chromosomes at a thousand times, coloured to tell them
 *               apart, hours passing in seconds.
 *   1 Order   - the seven steps in the bin, in the learner's order. Tap two to
 *               swap them, run the dance, and read each daughter's count off
 *               the cell.
 *   2 Wrong   - the two experiments the slide names: pull the copies apart
 *               before lining them up, then pinch the cell before pulling.
 *               Both run; both are watched to the end.
 *   3 Five    - find the order that gives two daughters with four each, every
 *               time, and run it five times running.
 *
 * Canvas: chromosomes winding, threads walking them in, a cell pinching in two
 * is all motion, and the bin of steps wants to be a real column of cards the
 * learner rearranges; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawClockIcon, pill, popAt, mix, rr } from '../shared/StoryKit.js';
import {
  CELL, LIST, N_CHROM, MitosisRun, SCRAMBLE_A, WRONG_PULL_FIRST, WRONG_PINCH_FIRST,
  drawField, drawDance, drawDaughters, drawStepList, listRowAt, drawStepBadge, drawBench,
} from './MitosisKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_ORDER = 1, S_WRONG = 2, S_FIVE = 3;

const FIELD_R = 160;
const SWAP_S = 0.42;
const HOLD_S = 1.1;            // s: the verdict stays up, and busy, this long
const WIN_S = 2.4;             // s: the confetti and the verdict pop
const FIVE = 5;

export class MitosisScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'One cell drawn at a thousand times, with four chromosomes in four colours and a bin of seven steps. The ' +
    'steps are: copy the DNA, wind them tight, the envelope goes, line up in the middle, pull to both ends, two ' +
    'envelopes, pinch in two. Put them in the order you think, run the dance, and read each daughter\'s count off ' +
    'the cell. Pull the copies apart before lining them up and the three nearest an end both walk to that end: one ' +
    'daughter gets three chromosomes, the other one, and each of those comes as a doubled pair. Pinch the cell ' +
    'before pulling and the furrow cuts all four chromosomes at the join, so each daughter is left with four ' +
    'halves and no whole chromosome. Copy, wind, open the envelope, line up, pull, rebuild, pinch, in that order, ' +
    'gives two daughters with four chromosomes each, every time, five runs running.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run the dance' },
    { type: 'button', id: 'five', label: 'Run it five times' },
    { type: 'button', id: 'shuffle', label: 'Shuffle the steps' },
    { type: 'button', id: 'pullFirst', label: 'Try: pull before lining up' },
    { type: 'button', id: 'pinchFirst', label: 'Try: pinch before pulling' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new MitosisRun(SCRAMBLE_A, CELL);
    this._order = SCRAMBLE_A.slice();
  }

  lensRows(c) {
    const rods = (col) => (g, x, y) => {
      rr(g, x - 9, y - 10, 5, 20, 2.5);
      g.fillStyle = col; g.fill();
      rr(g, x + 3, y - 10, 5, 20, 2.5);
      g.fillStyle = col; g.fill();
    };
    const times = String.fromCharCode(215);
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: 'hours pass in seconds', sub: 'a real division takes about an hour' },
      { icon: rods(c.s1), text: `four chromosomes, 1000${times} life`, sub: 'a moong cell has 22, Kabir 46' },
      { icon: rods(c.s3), text: 'coloured to tell them apart', sub: 'real chromosomes are not coloured' },
    ];
  }

  enter(stage) {
    void stage;
    this._sel = -1;
    this._swap = null;
    this._queue = 0;
    this._hold = 0;
    this._doneAt = -1;
    this._tally = [];
    this._fired = false;
    this._setOrder(SCRAMBLE_A);
  }

  // -- controls ---------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'pullFirst' || id === 'pinchFirst') return this.stage !== S_WRONG;
    if (id === 'five') return this.stage !== S_FIVE;
    return false;
  }
  isControlDisabled() { return this._run.busy || !!this._swap || this._hold > 0; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'run') this._go(1);
    else if (id === 'five') this._go(FIVE);
    else if (id === 'shuffle') this._setOrder(this._order.slice(3).concat(this._order.slice(0, 3)));
    else if (id === 'pullFirst') { this._setOrder(WRONG_PULL_FIRST); this._go(1); }
    else if (id === 'pinchFirst') { this._setOrder(WRONG_PINCH_FIRST); this._go(1); }
    this.requestUiUpdate?.();
  }

  _go(times) {
    this._queue = times - 1;
    this._tally = [];
    this._fired = false;
    this._run.sinceEnd = 9;
    // five in a row plays quicker: the Lens has already said hours pass in seconds
    this._run.start(times > 1 ? 1.8 : 1);
  }

  _setOrder(order) {
    this._order = order.slice();
    this._sel = -1;
    this._swap = null;
    this._tally = [];
    this._fired = false;
    this._doneAt = -1;
    this._run.reset(this._order, CELL);
    this.requestUiUpdate?.();
  }

  // -- the model ----------------------------------------------------------------------

  update(d) {
    if (this._swap) {
      this._swap.t += d;
      if (this._swap.t >= SWAP_S) this._swap = null;
    }
    const was = this._run.busy;
    this._run.step(d);
    this._run.advance(d * this._run.pace);
    if (this._run.sinceEnd != null) this._run.sinceEnd = Math.min(4, this._run.sinceEnd + d);
    if (was && !this._run.busy && this._hold <= 0) this._landed();
    if (this._hold > 0) {
      this._hold -= d;
      if (this._hold <= 0 && this._queue > 0) {
        this._queue--;
        this._run.sinceEnd = 9;
        this._run.start(1.8);
      }
    }
    // both counters stop at their cap, so the model really is at rest
    if (this._doneAt >= 0) this._doneAt = Math.min(WIN_S, this._doneAt + d);
  }

  /** True while a run, a swap, the verdict hold or the confetti is still going. */
  busy() {
    return this._run.busy || !!this._swap || this._hold > 0
      || (this._doneAt >= 0 && this._doneAt < WIN_S);
  }

  _landed() {
    if (!this._run.result) return;
    this._hold = HOLD_S;
    this._doneAt = 0;
    if (this.stage === S_FIVE) {
      if (!this._run.result.good) { this._tally = []; this._queue = 0; }
      else this._tally.push(true);
      if (this._tally.length >= FIVE && !this._fired) {
        this._fired = true;
        this.celebrate(CELL.x, CELL.y - CELL.ry * 0.4, 40);
      }
    }
    this.requestUiUpdate?.();
  }

  // -- pointer -------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this._run.busy || this._swap) return;
    const i = listRowAt(LIST, p);
    if (i < 0) { this._sel = -1; return; }
    if (this._sel >= 0 && this._sel !== i) {
      const a = this._sel;
      const tmp = this._order[a];
      this._order[a] = this._order[i];
      this._order[i] = tmp;
      this._swap = { a, b: i, t: 0 };
      this._setOrderKeepSwap(this._order);
    } else this._sel = i;
  }

  /** The order changed under the learner's hands: keep the swap going. */
  _setOrderKeepSwap(order) {
    this._sel = -1;
    this._tally = [];
    this._fired = false;
    this._doneAt = -1;
    this._run.reset(order, CELL);
    this.requestUiUpdate?.();
  }

  // -- draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, 16, 386, 360, 44);
    drawField(ctx, c, CELL.x, CELL.y, FIELD_R, t);
    drawDance(ctx, c, this._run, t);
    drawDaughters(ctx, c, this._run, t);
    if (this.stage === S_LENS) return;

    pill(ctx, c, `${N_CHROM} chromosomes`, 30, 28, { bg: c.s1, size: 15, align: 'left' });
    if (this._run.busy) pill(ctx, c, this._run.phase.chip, 196, 408, { bg: c.warning, size: 16 });
    else if (this._hold > 0) pill(ctx, c, 'watch the counts', 196, 408, { bg: c.s5, size: 16 });
    else pill(ctx, c, this.stage === S_FIVE ? 'find the order' : 'tap two steps to swap', 196, 408,
      { bg: c.accent, size: 16, scale: 1 + 0.03 * Math.sin(t * 4) });

    if (this.stage === S_FIVE) this._drawTally(ctx, c);
    this._drawVerdict(ctx, c);
    drawStepList(ctx, c, {
      ...LIST,
      order: this._order,
      steps: this._run.steps.length ? this._run.steps : null,
      sel: this._sel,
      cur: this._run.busy ? Math.min(this._run.i, 6) : -1,
      sc: this._swap ? this._swapSc() : null,
    });
  }

  /**
   * The two slots mid-swap dip a little, the way a picked-up card does. They do
   * NOT travel: two cards crossing on the way past each other land on top of
   * one another's text for the whole swap.
   */
  _swapSc() {
    const { a, b, t } = this._swap;
    const k = 1 - 0.18 * Math.sin(Math.PI * Math.min(1, t / SWAP_S));
    return { [a]: k, [b]: k };
  }

  _drawTally(ctx, c) {
    pill(ctx, c, 'runs', 400, 26, { bg: c.labelMuted, size: 14, align: 'left' });
    const x0 = 478;
    for (let i = 0; i < FIVE; i++) {
      const x = x0 + i * 34;
      if (i < this._tally.length) { drawStepBadge(ctx, c, x, 26, true); continue; }
      ctx.beginPath(); ctx.arc(x, 28, 12, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.6); ctx.fill();
      ctx.beginPath(); ctx.arc(x, 26, 12, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.raised, 0.7); ctx.fill();
    }
  }

  _drawVerdict(ctx, c) {
    const r = this._run.result;
    if (!r || this._run.busy) return;
    const q = this._doneAt >= 0 ? popAt(this._doneAt, 0) : null;
    if (!q) return;
    let col = c.bad, text = `${r.a} and ${r.b}: lopsided`;
    if (r.good) { col = c.good; text = 'same tape, whole, in both'; }
    else if (r.torn) { col = c.warning; text = `${r.halves.L} halves each`; }
    else if (r.slack) { col = c.warning; text = 'four each, but a step slipped'; }
    pill(ctx, c, text, CELL.x, 452, { bg: col, size: 16, ...q });
    if (r.firstWhy) pill(ctx, c, r.firstWhy, CELL.x, 490, { bg: c.labelMuted, size: 14, ...q });
    else pill(ctx, c, this.stage === S_FIVE ? 'same order, five in a row' : 'four chromosomes each',
      CELL.x, 490, { bg: c.good, size: 14, ...q });
  }
}
