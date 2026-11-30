/**
 * DamTurbineScene (preset: sabotage-labelled) - blk-l05-07-05-s04 (explain).
 * The three sabotages run side by side, one small cell each, and one table
 * under them, so the three failures can be compared in a glance: the plugged
 * cell with its dam drained and its oxygen untouched, the leaking cell with its
 * dam empty and its heat climbing, and the jammed cell with its dam at the brim
 * and nothing made. Then the leak's real name: brown fat, a fat with the leak
 * built in on purpose, so a baby can burn sugar straight into heat.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Three   - the three failures, all running, none lit.
 *   1 Plug    - the plugged cell: electrons cannot fall, so nothing upstream
 *               runs. Cyanide.
 *   2 Holes   - the leaking cell: the fall still happens, as heat, and oxygen is
 *               used faster than ever. A baby has the same leak, on purpose.
 *   3 Jam     - the jammed cell: the dam fills and backs everything up.
 *   4 Nails   - all three lit, and the sentence they add up to.
 *
 * Canvas: three water levels, three rotors and three thermometers all moving at
 * once, and the comparison is the whole point. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, drawCard, mix, font, rr } from '../shared/StoryKit.js';
import { drawMito } from './DamParts.js';
import { SabotageRig, SAB, READOUTS, VERDICT_Y, HINT_Y, RUN_S } from './DamTurbineKit.js';

const S_THREE = 0, S_PLUG = 1, S_HOLES = 2, S_JAM = 3, S_NAILS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_THREE, dwellMs: null }],
  [{ idx: S_PLUG, dwellMs: null }],
  [{ idx: S_HOLES, dwellMs: null }],
  [{ idx: S_JAM, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** Three cells in a row, each with its own sabotage already in place. The
 *  cells are 14px shallower than they could be, which buys the table below the
 *  room its rows need, and clears the third beat's last note chip of it. */
const CELLS = [
  { kind: 'block', box: { x: 16, y: 40, w: 212, h: 192 }, col: 'bad' },
  { kind: 'holes', box: { x: 234, y: 40, w: 212, h: 192 }, col: 'flame' },
  { kind: 'jam', box: { x: 452, y: 40, w: 212, h: 192 }, col: 'warning' },
];

/** One wide table under all three: a row per sabotage, a column per read-out.
 *  A cell is its bar and its number on ONE line, the number beside the bar and
 *  not under it. Stacked, a row needs 44px of pitch for 30px of ink, three
 *  rows of that do not fit under the cells, and the compromise is the one this
 *  table used to ship: the next row's bar drew straight through this row's
 *  number. Side by side, a row is 30px tall and 40px of pitch is ample. */
const TABLE = { x: 16, y: 308, w: 648, h: 144 };
const HEAD_Y = 322;
const ROW_Y = [344, 384, 424];
const NAME_X = 34;
const NAME_FIND_X = 106;
const COL_X = [259, 347, 435, 523, 611];
/** The bar and its number together, centred on the column head. The 16px
 *  number is what sets the column: "0.00" and "brim" are the widest read-outs,
 *  and at 17px they reached the next column's bar. */
const BAR_W = 44;
const BAR_DX = -45;

/** What each beat adds, under its own cell. Labels, not sentences. */
const BEAT_NOTE = {
  [S_PLUG]: ['nothing upstream runs', 'cyanide kills this way'],
  [S_HOLES]: ['the fall becomes heat', 'oxygen used faster than ever', 'a leak, on purpose'],
  [S_JAM]: ['the dam backs up', 'nothing made'],
};

export class DamTurbineSceneSabotageLabelled extends StoryScene {
  static CONTINUOUS = false;      // the three runs are bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Three sabotaged cells side by side, with their five read-outs in a table under them. Block the last puller ' +
    'and no electron reaches oxygen: the dam drains and is never refilled, no ATP is made, no heat, and 93% of the ' +
    'oxygen is still untouched; this is how cyanide kills. Punch holes in the dam and the electrons still fall and ' +
    'oxygen is used faster than ever, but the ions leak back without passing the turbine, so ATP falls to 0.5 coins ' +
    'a second, about a tenth of the healthy take, and the whole fall leaves as heat at 2.9; brown fat, in babies ' +
    'and in hibernating animals, is built with exactly that leak on purpose. Jam the turbine and the dam fills to ' +
    'the brim, the chain cannot push against a full dam, and nothing burns and nothing is made.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run all three again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rigs = CELLS.map((cell) => {
      const rig = new SabotageRig(cell.kind);
      rig.rest();
      return rig;
    });
    this._shots = this._rigs.map((rig) => shotOf(rig));
    this._marks = [0, 0, 0];
    this._doneAt = -1;
  }

  lensRows() { return []; }

  enter(stage) {
    // Every beat of an explain slide wants the finished comparison, not a run
    // that has only just started, so the cells open settled. The button runs
    // them again.
    for (let i = 0; i < CELLS.length; i++) {
      this._rigs[i].rest();
      this._shots[i] = shotOf(this._rigs[i]);
      this._marks[i] = MARKS.length;
    }
    this._doneAt = -1;
  }

  isControlHidden() { return false; }
  isControlDisabled() { return this._rigs.some((r) => r.busy); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'run') {
      for (const rig of this._rigs) rig.reset(rig.kind);
      // The marks have to go back to the start of the run as well, or update()
      // looks for MARKS[MARKS.length + 1], finds nothing, and the table stands
      // still on the settled numbers while the three cells move above it.
      this._marks = [0, 0, 0];
      this._doneAt = -1;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    let all = true;
    for (let i = 0; i < this._rigs.length; i++) {
      const rig = this._rigs[i];
      const wasRunning = rig.busy;
      rig.step(d);
      // A cell's read-outs stand still between marks, so the three stay
      // comparable and the numbers do not twitch under the eye.
      if (wasRunning && !rig.busy) this._shots[i] = shotOf(rig);
      else if (rig.busy && rig.t >= MARKS[this._marks[i] + 1]) {
        this._marks[i]++;
        this._shots[i] = shotOf(rig);
      }
      if (rig.busy) all = false;
    }
    if (all && this._doneAt < 0) this._doneAt = this.age;
  }

  busy() { return this._rigs.some((r) => r.busy); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    const lit = st === S_NAILS ? -1 : CELLS.findIndex((cell) => litBeat(cell.kind, st));
    for (let i = 0; i < CELLS.length; i++) {
      this._cell(ctx, c, CELLS[i], this._rigs[i], t, i === lit, st);
    }
    this._table(ctx, c, st, lit);
    this._verdict(ctx, c, st);
    this._hint(ctx, c, t, st);
  }

  /** One small cell, lit or dimmed, with its own name tag. */
  _cell(ctx, c, cell, rig, t, lit, st) {
    const b = cell.box;
    const dim = st !== S_THREE && st !== S_NAILS && !lit;
    ctx.save();
    ctx.globalAlpha *= dim ? 0.45 : 1;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    drawMito(ctx, c, b, rig, { t, blocks: 2, tag: false });
    ctx.restore();
    pill(ctx, c, SAB[cell.kind].label, b.x + b.w / 2, b.y + 17, { bg: c[cell.col], size: 14 });
    // what the beat says, under this cell only
    const notes = BEAT_NOTE[st];
    if (lit && notes) {
      let y = b.y + b.h + 20;
      notes.forEach((text, i) => {
        const p = popAt(this.age, 0.25 + i * 0.25);
        if (p) pill(ctx, c, text, b.x + b.w / 2, y, { bg: i === 0 ? c[cell.col] : c.labelMuted, size: 13, ...p });
        y += 20;
      });
    }
  }

  /**
   * The comparison: a row per sabotage, a column per read-out, each a bar and
   * a number. This is where the three failures become one table you can read
   * across, which is the slide's point.
   */
  _table(ctx, c, st, lit) {
    const b = TABLE;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    SHORT.forEach((label, k) => ctx.fillText(label, COL_X[k], HEAD_Y));
    for (let i = 0; i < CELLS.length; i++) {
      const cell = CELLS[i];
      const y = ROW_Y[i];
      const s = this._shots[i];
      const on = st === S_THREE || st === S_NAILS || lit === i;
      ctx.save();
      ctx.globalAlpha *= on ? 1 : 0.45;
      // the row's tab and name
      rr(ctx, NAME_X - 4, y - 15, 5, 30, 2.5);
      ctx.fillStyle = c[cell.col];
      ctx.fill();
      // the short name and its finding on one line, so the three rows stay
      // one line tall each. The finding starts where the longest name ends
      // with air to spare, because the first column's bar is not far right.
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.fillText(SHORT_NAME[cell.kind], NAME_X + 6, y);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 13);
      ctx.fillText(FINDING_SHORT[cell.kind], NAME_FIND_X, y);
      s.readouts.forEach((r, k) => {
        const v = Math.max(0, Math.min(1, r.v));
        const bx = COL_X[k] + BAR_DX;
        rr(ctx, bx, y - 6, BAR_W, 12, 6);
        ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.35);
        ctx.fill();
        if (v > 0.01) {
          rr(ctx, bx, y - 6, Math.max(12, BAR_W * v), 12, 6);
          ctx.fillStyle = mix(c.bgSurface, v > 0.02 ? c.good : c.bad, 0.82);
          ctx.fill();
        }
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, 16, true);
        ctx.fillText(s.values[r.key], COL_X[k] + BAR_DX + BAR_W + 6, y + 1);
      });
      ctx.restore();
    }
  }

  /** The sentence the three add up to, as three chips. */
  _verdict(ctx, c, st) {
    if (st !== S_NAILS) return;
    const chain = [['food', c.s2], ['a gradient', c.s1], ['ATP', c.s5]];
    let x = 132;
    chain.forEach(([text, col], i) => {
      const p = popAt(this.age, 0.2 + i * 0.3);
      if (p) x += pill(ctx, c, text, x, VERDICT_Y, { bg: col, size: 15, align: 'left', ...p }).w + 10;
    });
    const p = popAt(this.age, 1.3);
    if (p) pill(ctx, c, 'break the use, and the fall becomes heat', W / 2, HINT_Y, { bg: c.s6, size: 16, display: true, ...p });
  }

  /** The ask, until all three have been read. */
  _hint(ctx, c, t, st) {
    if (this._rigs.some((r) => r.busy)) return;
    if (this._doneAt >= 0 && this.age - this._doneAt < 6) return;
    const text = st === S_THREE ? 'three ways to break one cell' : 'run all three again';
    pill(ctx, c, text, W / 2, HINT_Y, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
  }
}

/** Which beat lights which cell. */
function litBeat(kind, st) {
  if (st === S_PLUG) return kind === 'block';
  if (st === S_HOLES) return kind === 'holes';
  if (st === S_JAM) return kind === 'jam';
  return false;
}

/** The three findings, as two words, beside their names. */
/** Column heads, short enough to leave air between them. */
const SHORT = ['oxygen', 'electrons', 'ions', 'ATP', 'heat'];

/** The row's own name, short enough to leave room for its finding beside it. */
const SHORT_NAME = { block: 'blocked', holes: 'leaking', jam: 'jammed' };

/** The three findings beside their names, short enough to leave air before the
 *  first read-out column. The leaking cell makes a tenth of the healthy coins,
 *  so "all heat" is now what its numbers say. */
const FINDING_SHORT = {
  block: 'nothing falls',
  holes: 'all heat',
  jam: 'dam backs up',
};

/** A run reports its numbers at four fixed moments, not every frame. */
const MARKS = [0, 0.25, 0.5, 0.75, 1].map((u) => u * RUN_S);

function shotOf(rig) {
  return {
    readouts: rig.readouts(),
    values: Object.fromEntries(READOUTS.map((r) => [r.key, rig.readoutValue(r.key)])),
  };
}
