/**
 * MitosisScene-no-lineup - blk-l08-01-03-s05 (what-if). Kabir's world without
 * the line-up step: the copies are pulled apart from wherever they happen to
 * be, so a daughter can get three chromosomes and the other only the fourth.
 * Put the line-up back and the counts come out right, generation after generation.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir with his cell, the line-up not in his world, and the
 *              question the dial will answer. Controls hidden.
 *   1 run   - turn the dial. With the line-up skipped the copies nearest an end
 *             both walk to that end, one daughter gets three and the other
 *             one, and over four generations the sheet of tissue fills with
 *             cells missing chromosomes, cells carrying extras, dead ones, and
 *             a few that will not stop dividing. With it kept, every daughter
 *             is the same as its parent, generation after generation.
 *   2 nails - the line-up as a checkpoint: the cell holds the cut until every
 *             chromosome is on threads from both ends. The dial stays live.
 *
 * Canvas: the copies being walked to the wrong end, and a whole sheet of tissue
 * changing over four generations, is the content; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, leader, alpha, mix } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  CELL_S, N_CHROM, MitosisRun, CORRECT, TISSUE, Tissue, drawField, drawDance, drawDaughters,
  drawStepBadge, drawBench, fateChip,
} from './MitosisKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const FIELD_R = 140;
const COL_X = 336, COL_W = 330;
const WAIT_S = 1.7;              // s: the cell holds the cut this long
const HOLD_S = 1.1;
const WIN_S = 2.4;

export class MitosisSceneNoLineup extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One cell with four chromosomes, and a dial for the line-up step. Predict what the daughters get, then turn the ' +
    'dial. With the line-up kept, the threads walk every chromosome to the middle, the joins are cut and one copy of ' +
    'each goes to each end, so each daughter has four chromosomes, generation after generation, right across the ' +
    'sheet. ' +
    'With the line-up skipped the copies nearest an end both walk to that end: one daughter gets three chromosomes ' +
    'and the other gets one, each as a doubled pair. Over four generations the sheet of tissue ends with none of the ' +
    'sixteen cells healthy: most are dead, some are short of chromosomes, a few carry extras, and one or two divide ' +
    'without stopping. The line-up is a checkpoint: the cell waits until every chromosome is on threads from both ends ' +
    'before it cuts the joins.';

  static CONTROLS = [
    { type: 'button', id: 'on', label: 'Line-up: KEPT', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'off', label: 'Line-up: SKIPPED', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the division' },
    { type: 'button', id: 'check', label: 'Run the checkpoint' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._run = new MitosisRun(CORRECT, CELL_S);
    this._tis = new Tissue();
  }

  enter(stage) {
    this.mode = 'on';
    this._hold = 0;
    this._doneAt = -1;
    this._fired = false;
    this._chk = 0;
    this._run.reset(CORRECT, CELL_S);
    this._run.noLineup = false;
    this._tis.reset();
    this._dialled = false;
    if (stage === S_NAILS) this._restartCheck();
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;
    return id === 'check' && this.stage !== S_NAILS;
  }
  isControlDisabled() { return this._run.busy || this._tis.busy || this._hold > 0; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'on' || id === 'off') {
      this.mode = id;
      this._dialled = true;
      if (this.stage === S_NAILS) this._restartCheck(); else this._go();
    } else if (id === 'run') {
      if (this.stage === S_NAILS) this._restartCheck(); else this._go();
    } else if (id === 'check') this._restartCheck();
    this.requestUiUpdate?.();
  }

  _go() {
    this._hold = 0;
    this._doneAt = -1;
    this._fired = false;
    this._run.reset(CORRECT, CELL_S);
    this._run.noLineup = this.mode === 'off';
    this._run.start(1);
    this._tis.start(this.mode === 'on');
  }

  /**
   * The cell held on the line-up, with one chromosome not yet on threads from
   * both ends - unless the dial has taken the line-up out of the world, in
   * which case there is nothing to wait for and the cut goes at once.
   */
  _restartCheck() {
    this._hold = 0;
    this._doneAt = -1;
    this._fired = false;
    this._resumed = false;
    this._skipWait = this.mode === 'off';
    this._run.reset(CORRECT, CELL_S);
    this._run.noLineup = this._skipWait;
    this._run.applyThrough('pull');
    this._run.chroms[N_CHROM - 1].aD = this._skipWait ? 1 : 0.42;
    this._chk = this._skipWait ? WAIT_S + 0.5 : 0;
  }

  update(d) {
    if (this.stage === S_NAILS) {
      if (this._chk < WAIT_S + 0.5) {
        this._chk = Math.min(WAIT_S + 0.5, this._chk + d);
        if (!this._skipWait && this._chk >= WAIT_S && this._run.chroms[N_CHROM - 1].aD < 0.99) {
          this._run.chroms[N_CHROM - 1].aD = 1;
        }
      }
      if (this._chk >= WAIT_S + 0.35 && !this._resumed) { this._resumed = true; this._run.resume(1); }
    }
    const was = this._run.busy;
    this._run.step(d);
    this._run.advance(d * this._run.pace);
    if (this._run.sinceEnd != null) this._run.sinceEnd = Math.min(4, this._run.sinceEnd + d);
    this._tis.step(d);
    if (was && !this._run.busy && this._hold <= 0) this._landed();
    if (this._hold > 0) this._hold -= d;
    if (this._doneAt >= 0) this._doneAt = Math.min(WIN_S, this._doneAt + d);
  }

  _landed() {
    if (!this._run.result) return;
    this._hold = HOLD_S;
    this._doneAt = 0;
    if (!this._fired && this._run.result.good) {
      this._fired = true;
      this.celebrate(CELL_S.x, CELL_S.y - CELL_S.ry * 0.4, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() {
    return this._run.busy || this._tis.busy || this._hold > 0
      || (this.stage === S_NAILS && this._chk < WAIT_S + 0.45)
      || (this._doneAt >= 0 && this._doneAt < WIN_S);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, 16, 324, 296, 26);
    if (this.stage === S_RUN) this._tis.draw(ctx, c, t);
    drawField(ctx, c, CELL_S.x, CELL_S.y, FIELD_R, t);
    drawDance(ctx, c, this._run, t);
    drawDaughters(ctx, c, this._run, t);

    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else if (this.stage === S_RUN) this._drawRun(ctx, c, t);
    else this._drawNails(ctx, c, t);
  }

  // -- setup -------------------------------------------------------------------------

  _drawSetup(ctx, c, t) {
    pill(ctx, c, 'Kabir\'s cell', 40, 28, { bg: c.s1, size: 15, align: 'left' });
    drawKabir(ctx, c, 500, 322, 0.78, this.mode === 'off' ? 'oops' : 'proud', t);
    pill(ctx, c, 'he skipped the line-up', 500, 366, { bg: c.s6, size: 15 });
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'predict: what do the daughters get?', 500, 424, { bg: c.warning, size: 16, ...q });
    if (q) pill(ctx, c, 'turn the dial when it appears', 500, 470, { bg: c.labelMuted, size: 14, ...q });
  }

  // -- run ----------------------------------------------------------------------------

  _drawRun(ctx, c, t) {
    const on = this.mode === 'on';
    pill(ctx, c, on ? 'line-up: kept' : 'line-up: skipped', 40, 28,
      { bg: on ? c.good : c.bad, size: 15, align: 'left' });
    const r = this._run.result;
    if (r) {
      pill(ctx, c, `${r.a} and ${r.b}`, COL_X + COL_W, 76,
        { bg: r.good ? c.good : c.bad, size: 20, display: true, align: 'right' });
      if (r.firstWhy) pill(ctx, c, r.firstWhy, COL_X + COL_W, 116,
        { bg: c.labelMuted, size: 14, align: 'right' });
    } else if (this._run.busy) {
      pill(ctx, c, this._run.phase.chip, COL_X + COL_W, 76, { bg: c.warning, size: 16, align: 'right' });
    } else if (!this._dialled) {
      // below the sheet, not on it: the card's five rows start at y 180
      const q = popAt(this.age, 0.3);
      if (q) pill(ctx, c, 'turn the dial, then read the sheet', COL_X + COL_W / 2, 336,
        { bg: c.accent, size: 15, ...q, scale: (q.scale ?? 1) * (1 + 0.04 * Math.sin(t * 4)) });
    }
    // the sheet: what four generations of it did to the cells
    drawCard(ctx, c, COL_X, 146, COL_W, 168);
    pill(ctx, c, `the sheet: generation ${this._tis.gen} of ${TISSUE.gens}`, COL_X + 14, 146,
      { bg: c.s5, size: 14, align: 'left' });
    // all five fates, always in the same five rows, so the record never jumps
    const counts = this._tis.counts();
    ['ok', 'runaway', 'extra', 'lost', 'dead'].forEach((f, i) => {
      const y = 180 + i * 30;
      const col = { ok: c.good, lost: c.warning, dead: mix(c.waste, c.labelMuted, 0.55), extra: c.s6, runaway: c.flame }[f];
      const n = counts[f] || 0;
      pill(ctx, c, fateChip(f), COL_X + 16, y, { bg: n ? col : alpha(col, 0.3), size: 14, align: 'left' });
      pill(ctx, c, n ? String(n) : '0', COL_X + COL_W - 16, y,
        { bg: n ? col : alpha(col, 0.3), size: 15, align: 'right' });
    });
    if (this._tis.settled && this._tis.gen >= TISSUE.gens) {
      const q = this._doneAt >= 0 ? popAt(this._doneAt, 0) : null;
      if (q) {
        const dead = this._tis.counts().dead;
        pill(ctx, c, on ? 'four generations: the counts hold' : `after four generations: ${dead} of 16 dead`, 340, 500,
          { bg: on ? c.good : c.bad, size: 15, ...q });
      }
    }
  }

  // -- nails ---------------------------------------------------------------------------

  _drawNails(ctx, c, t) {
    pill(ctx, c, this._skipWait ? 'no checkpoint here' : 'the checkpoint', 40, 28,
      { bg: this._skipWait ? c.bad : c.s5, size: 15, align: 'left' });
    const waiting = !this._skipWait && this._chk < WAIT_S;
    const last = this._run.chroms[N_CHROM - 1];
    const r = this._run.result;
    drawCard(ctx, c, COL_X, 56, COL_W, 200);
    pill(ctx, c, 'the line-up is a checkpoint', COL_X + 16, 56, { bg: c.s1, size: 15, align: 'left' });
    const rows = this._skipWait
      ? [['the world has no line-up', c.bad], ['so there is nothing to wait for', c.labelMuted],
        ['the joins are cut at once', c.labelMuted]]
      : waiting
        ? [['the cut waits', c.bad], ['one not on both ends', c.labelMuted],
          ['nothing is cut yet', c.labelMuted]]
        : [['all four on both ends', c.good], ['now the joins are cut', c.labelMuted],
          ['then one copy to each end', c.labelMuted]];
    rows.forEach((row, i) => {
      const y = 104 + i * 36;
      drawStepBadge(ctx, c, COL_X + 34, y, !waiting && !this._skipWait);
      pill(ctx, c, row[0], COL_X + 60, y, { bg: row[1], size: 14, align: 'left' });
    });
    if (r) {
      const good = r.good;
      pill(ctx, c, good ? 'four each' : `${r.a} and ${r.b}`, COL_X + COL_W / 2, 226,
        { bg: good ? c.good : c.bad, size: 20, display: true });
    }
    // a marker on the chromosome that is holding the cell up
    if (waiting) {
      const x = CELL_S.x + last.rods[0].px * (CELL_S.rx / 130);
      const y = CELL_S.y + last.rods[0].py;
      drawStepBadge(ctx, c, x, y - 46, false);
      leader(ctx, x, y - 34, x, y - 18, c.warning, 0.9);
      pill(ctx, c, 'waiting', x, y - 68, { bg: c.warning, size: 14 });
    }
    pill(ctx, c, this._skipWait ? 'skip it and cells lose or gain' : 'skip it and cells lose or gain',
      COL_X + COL_W / 2, 300, { bg: c.labelMuted, size: 15 });
    void t;
  }
}
