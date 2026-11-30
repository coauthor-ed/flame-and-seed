/**
 * StaircaseScene - blk-l05-06-01-s03 (observe). One glucose burned inside a
 * cell, with the number of steps set by the learner: run it, read the ATP, the
 * heat and the cell's temperature, then find the smallest number of steps that
 * keeps the cell cool - and the number past which more steps stop helping.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens card  - the Hill from III.8, ninety coins' worth of drop, a box with
 *                  a thermometer, wheels standing in for the enzymes, equal steps.
 *   1 One step   - the cell set to one step; the three readouts; run it.
 *   2 Every step - five settings to run; the record on the right fills in.
 *   3 Find it    - find the smallest setting that stays cool, and the ceiling.
 *
 * Canvas: the drop walks down the staircase, wheel by wheel, while the water
 * heats and the enzymes unfold; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawShelf, popAt, pill, leader, font,
  COOK_AT, CEILING, SETTINGS, caught, heatOf, cooks,
  cellLayout, drawCellBox, drawCellThermo, drawCellHeat, drawEnzyme,
  drawStairEnds, drawStaircase, drawReadout, drawRecord, spotlight,
  READOUT, RECORD, Drop,
} from './StaircaseKit.js';

const S_LENS = 0, S_ONE = 1, S_ALL = 2, S_FIND = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ONE, dwellMs: null }],
  [{ idx: S_ALL, dwellMs: null }],
  [{ idx: S_FIND, dwellMs: null }],
];
const BOX = { x: 24, y: 62, w: 372, h: 340 };
const STEP_OPTIONS = SETTINGS.map((n) => ({ value: n, label: n === 1 ? '1 step' : `${n} steps` }));

export class StaircaseScene extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'One glucose burned inside a cell, with the number of steps set by the learner. Every step has one wheel and one ' +
    'wheel lifts one coin, so one step recharges one ATP and drops the other eighty-nine coins as heat: the cell hits ' +
    '69 degrees and every enzyme unfolds. Two steps still cook, at 63 degrees. Five steps give five ATP and stay at 53, ' +
    'ten steps give ten ATP and stay at 45, and thirty steps catch thirty ATP with the other sixty coins still going ' +
    'to heat, holding 39. Past thirty steps nothing more is gained: forty-five steps catch the same thirty.';

  static CONTROLS = [
    { type: 'select', id: 'steps', label: 'Steps:', options: STEP_OPTIONS },
    { type: 'button', id: 'run', label: 'Run one glucose' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lay = cellLayout(BOX);
    this._n = 1;
    this._log = {};
    this._drop = new Drop(1);
    this._cool = false;
    this._ceil = false;
    this._resT = -1;      // seconds since the last run landed; -1 when none has
    this._foundT = -1;    // seconds since the first finding popped in; -1 until then
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, y);
          g.lineTo(x + Math.cos(t * 6) * 10, y + Math.sin(t * 6) * 10);
          g.moveTo(x, y); g.lineTo(x + Math.cos(t * 0.5) * 6, y + Math.sin(t * 0.5) * 6); g.stroke();
        },
        text: 'one glucose in about 7 seconds', sub: 'really: a minute of a cell\'s work' },
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath();
          for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); }
          g.stroke();
        },
        text: 'the wheels are only wheels', sub: 'the enzymes come in the next lessons' },
      { icon: (g, x, y) => {
          for (let k = 0; k < 3; k++) { g.fillStyle = k % 2 ? c.s3 : c.raised; g.fillRect(x - 16 + k * 11, y - 10 + k * 6, 11, 6); }
        },
        text: 'the steps are drawn equal', sub: 'real steps are not equal' },
    ];
  }

  enter(stage) {
    if (stage === S_LENS || stage === S_ONE) this._n = 1;
    this._drop = new Drop(this._n);
    this._resT = -1;
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._drop.busy; }
  getControlValue(id) { return id === 'steps' ? this._n : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'steps') { this._n = value; this._drop = new Drop(value); this._resT = -1; }
    else if (id === 'run') { this._drop.run(); this._resT = -1; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._drop.busy) return;
    if (p.x >= BOX.x && p.x <= BOX.x + BOX.w && p.y >= BOX.y && p.y <= BOX.y + BOX.h) {
      this._drop.run();
      this._resT = -1;
    }
  }

  update(d) {
    if (this._resT >= 0) this._resT = Math.min(1.2, this._resT + d);
    if (this._foundT >= 0) this._foundT = Math.min(1.2, this._foundT + d);
    this._drop.drawSteps(this._n);
    if (this._drop.step(d, this._lay.stair) === 'done') this._land();
  }

  /** The run has landed: write the record, latch the readouts, look for the findings. */
  _land() {
    const n = this._n;
    this._log[n] = { atp: caught(n), heat: heatOf(n), temp: Math.round(this._drop.peak) };
    this._resT = 0;
    // the ceiling is found by crossing it, not by stopping on it
    if (n > CEILING) this._ceil = true;
    if (!this._cool && (this._log[1] || this._log[2]) && this._log[5]) {
      this._cool = true;
      this._foundT = 0;
      this.celebrate(BOX.x + BOX.w / 2, 170, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._drop.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 406);
    const L = this._lay;
    const d = this._drop;
    const temp = d.shown;
    const cooked = d.phase === 'done' && d.peak >= COOK_AT;

    drawCellBox(ctx, c, BOX);
    drawCellHeat(ctx, c, BOX, Math.max(0, (temp - 46) / 30), t);
    drawCellThermo(ctx, c, L.thermoX, L.stair.y0 - 6, L.stair.y1 + 6, temp);
    drawStaircase(ctx, c, L.stair, {
      n: d.n, show: d.geomN, u: d.u, live: d.phase === 'run', spin: d.spin,
      caught: d.caught, pops: d.pops, heats: d.heats,
    });
    drawStairEnds(ctx, c, L.stair, { t });
    pill(ctx, c, 'glucose', L.stair.x0 + 48, L.topY, { bg: c.broth, size: 15, align: 'left' });
    leader(ctx, L.stair.x0 + 60, L.topY + 14, L.stair.x0 + 20, L.stair.y0 - 34, c.broth, 0.8);
    for (let i = 0; i < 3; i++) drawEnzyme(ctx, c, BOX.x + 58 + i * 62, L.enzY, 13, cooked ? 1 : 0, t, i);
    pill(ctx, c, cooked ? 'enzymes unfolded' : 'enzymes folded', BOX.x + 156, BOX.y + BOX.h - 18,
      { bg: cooked ? c.bad : c.s5, size: 14 });
    pill(ctx, c, 'CO2 + water', 322, L.enzY, { bg: c.water, size: 14 });

    const landed = d.phase === 'done';
    drawReadout(ctx, c, {
      atp: landed ? caught(this._n) : null,
      heat: landed ? heatOf(this._n) : null,
      temp: landed ? Math.round(d.peak) : null,
      tempShown: temp,
    });
    drawRecord(ctx, c, this._log, { highlight: this.stage >= S_ALL ? this._n : 0 });

    if (this.stage === S_ONE) spotlight(ctx, c, READOUT.x, READOUT.y, READOUT.w, READOUT.h, t);
    if (this.stage === S_ALL) spotlight(ctx, c, RECORD.x, RECORD.y, RECORD.w, RECORD.h, t);
    if (this.stage === S_FIND) spotlight(ctx, c, BOX.x, BOX.y, BOX.w, BOX.h, t);
    if (this.stage === S_LENS) return;
    this._band(ctx, c, t);
  }

  /** The band under the bench: what just happened, then what is still to find. */
  _band(ctx, c, t) {
    if (this._resT >= 0) {
      const hot = cooks(this._n);
      const q = popAt(this._resT, 0);
      if (q) pill(ctx, c, hot ? 'the cell cooks' : 'the cell holds', 340, 434,
        { bg: hot ? c.bad : c.good, size: 16, ...q });
    } else if (this.stage === S_ONE) {
      pill(ctx, c, 'tap the cell, or run', 340, 434, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      const txt = !this._log[1] && !this._log[2] ? 'run one step first' : !this._log[5] ? 'now try five' : 'then thirty';
      pill(ctx, c, txt, 340, 434, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this._foundT < 0) return;
    const found = [];
    if (this._cool) found.push({ text: 'no longer cooks from 5 steps', bg: c.good });
    if (this._ceil) found.push({ text: 'ceiling: 30 steps', bg: c.warning });
    ctx.font = font(c, 800, 15);
    let total = 0;
    for (const f of found) total += ctx.measureText(f.text).width + 24;
    total += 8 * (found.length - 1);
    let x = 340 - total / 2;
    found.forEach((f, i) => {
      const w = ctx.measureText(f.text).width + 24;
      const q = popAt(this._foundT, i * 0.12);
      if (q) pill(ctx, c, f.text, x + w / 2, 476, { bg: f.bg, size: 15, ...q });
      x += w + 8;
    });
  }
}
