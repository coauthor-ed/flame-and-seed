/**
 * MessageBudgetScene - blk-l06-02-03-s02 (observe). Run a cell on a message
 * budget: set how fast each of three genes is copied, run the clock, and watch
 * the copies pile up and fade while the protein bars follow the demand.
 *
 * Beats (the slide's paragraphs, splitSteps() counts 5):
 *   0 Lens    - three genes, one floor, copies fade in about an hour, demand
 *               runs on a clock.
 *   1 Settle  - set all three copying rates to medium and run: the copies reach
 *               a level and the protein bars settle.
 *   2 Jump    - the demand for B jumps: raise B's rate and time how long B
 *               takes to rise.
 *   3 Cut     - the demand for A drops to nothing: cut A's rate to off, then
 *               watch A's copies go and A's protein stay.
 *   4 Day     - keep all three near target through twelve hours of changing
 *               demand, with the least waste.
 *
 * Canvas: copies streaming out of the nucleus and paling in their trays, bars
 * filling, a playhead crossing the demand clock. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, H, rr, mix, darken, lighten, pill, popAt, font, drawWall, drawClockIcon, leader } from '../shared/StoryKit.js';
import {
  Cell, SCHEDULES, COLX, CW, LAY, RATE_OPTIONS, RATE_VALUE, RATES, ON_TARGET, P_MAX,
  GENES, geneCol, heldFor, copyistAt, hitRateRow,
  drawCellBand, drawFloor, drawNucleus, drawCopyist, drawPuffs, drawColumn, drawDemandStrip,
  drawTile, tileRects, drawPadlock,
} from './MessageBudgetKit.js';

const S_LENS = 0, S_SETTLE = 1, S_JUMP = 2, S_CUT = 3, S_DAY = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SETTLE, dwellMs: null }],
  [{ idx: S_JUMP, dwellMs: null }],
  [{ idx: S_CUT, dwellMs: null }],
  [{ idx: S_DAY, dwellMs: null }],
];

const BEAT_KEY = [null, 'settle', 'jumpB', 'cutA', 'day'];
const START = {
  settle: ['off', 'off', 'off'],
  jumpB: ['medium', 'medium', 'medium'],
  cutA: ['medium', 'medium', 'medium'],
  day: ['medium', 'medium', 'medium'],
};
const HINT = {
  [S_SETTLE]: 'set all three to medium, then run',
  [S_JUMP]: 'B is wanted now: raise B, then run',
  [S_CUT]: 'nobody wants A: cut A to off, then run',
  [S_DAY]: 'set the rates, then run the day',
};
const PHASE = {
  [S_SETTLE]: 'copies appear, copies fade',
  [S_JUMP]: 'watch B rise',
  [S_CUT]: "watch A's copies go",
  [S_DAY]: 'the day runs',
};

export class MessageBudgetScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() is the run
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A cell with three genes and one workshop floor. A copyist makes strips of message that fade after about ' +
    'an hour, and the floor reads them into protein. Set how fast each gene is copied, run the clock, and watch ' +
    'the copies reach a level and the protein bar settle on the demand. Raise one rate and its bar rises in about ' +
    'an hour; cut one rate and its copies are gone in about an hour and its protein follows. Over a day of changing ' +
    'demand, matching each rate to the demand keeps all three bars near target and wastes least protein.';

  static CONTROLS = [
    { type: 'select', id: 'rateA', label: 'Gene A:', options: RATE_OPTIONS },
    { type: 'select', id: 'rateB', label: 'Gene B:', options: RATE_OPTIONS },
    { type: 'select', id: 'rateC', label: 'Gene C:', options: RATE_OPTIONS },
    { type: 'button', id: 'run', label: 'Run the cell' },
    { type: 'button', id: 'skip', label: 'Skip to next demand' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = null;
    this._log = '';
    this._verdict = null;
    this._verdictAge = -1;
    this._ran = false;
    this._phase = '';
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        for (let i = 0; i < 3; i++) {
          rr(g, x - 16 + i * 11, y - 3 + (i % 2) * 3, 9, 5, 2.5);
          g.fillStyle = [c.s1, c.s2, c.s3][i];
          g.fill();
        }
      }, text: 'three genes, one workshop floor' },
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'a copy fades in about an hour', sub: 'no copy is hunted down and killed' },
      { icon: (g, x, y) => {
        rr(g, x - 17, y - 8, 34, 16, 8);
        g.fillStyle = mix(c.bgSurface, c.s1, 0.2);
        g.fill();
        rr(g, x - 14, y - 5, 17, 10, 5);
        g.fillStyle = c.s1;
        g.fill();
      }, text: 'protein shown as a bar', sub: 'bar height is the level, not a molecule' },
      { icon: (g, x, y, t) => {
        g.beginPath();
        g.arc(x, y, 13, 0, Math.PI * 2);
        g.fillStyle = c.warning;
        g.fill();
        g.strokeStyle = c.bgDeep;
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x - 6, y);
        g.lineTo(x - 1, y);
        g.moveTo(x - 1, y);
        g.lineTo(x + 1, y - 4);
        g.moveTo(x + 1, y - 4);
        g.lineTo(x + 3, y - 4);
        g.stroke();
      }, text: 'demand runs on a clock', sub: 'in life: food, light, signals' },
    ];
  }

  enter(stage) {
    const key = BEAT_KEY[stage] || 'settle';
    this._m = new Cell(SCHEDULES[key], { rates: START[key], seed: 7 });
    this._m.reset(SCHEDULES[key], START[key]);
    this._log = '';
    this._verdict = null;
    this._verdictAge = -1;
    this._ran = false;
    this._nudged = false;
    this._phase = PHASE[stage] || '';
    heldFor(this).reset();
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled(id) {
    const m = this._m;
    if (!m) return true;
    if (id === 'run') return m.running;
    if (id === 'skip') return !(m.running && m.stepIdx < m.sched.steps.length);
    return false;
  }
  getControlValue(id) {
    if (!this._m) return undefined;
    if (id === 'rateA') return this._m.rates[0];
    if (id === 'rateB') return this._m.rates[1];
    if (id === 'rateC') return this._m.rates[2];
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const m = this._m;
    if (id === 'run') {
      // beat 3 is about watching copies fade: A has to start with some to lose
      this._nudged = this.stage === S_CUT && m.rates[0] === 'off';
      if (this._nudged) m.setRate(0, 'medium');
      m.run();
      this._ran = true;
      this._log = '';
      this._verdict = null;
      this._verdictAge = -1;
    } else if (id === 'skip') {
      m.skipToNextStep();
    } else if (id === 'rateA') m.setRate(0, value);
    else if (id === 'rateB') m.setRate(1, value);
    else if (id === 'rateC') m.setRate(2, value);
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    const i = hitRateRow(p);
    if (i < 0 || !this._m) return;
    this._m.cycleRate(i);
    this.requestUiUpdate?.();
  }

  update(d) {
    const m = this._m;
    if (!m) return;
    if (this._verdictAge >= 0) this._verdictAge += d;
    const ev = m.step(d);
    if (!ev) return;
    if (ev.includes('end')) this._finish();
  }

  /** The resolve moment: read the run off the model and say what it showed. */
  _finish() {
    const m = this._m;
    const g = m.genes;
    const pct = Math.round(m.onTargetPct() * 100);
    let fact = '';
    let verdict = 'some bars fell behind';
    let good = false;
    if (this.stage === S_SETTLE) {
      fact = `${m.alive(0)}, ${m.alive(1)}, ${m.alive(2)} copies alive`;
      const off = [0, 1, 2].filter((i) => Math.abs(g[i].P - g[i].target) > ON_TARGET);
      if (off.length === 0) { verdict = 'all three on target'; good = true; }
      else verdict = `${off.length} bar${off.length === 1 ? '' : 's'} fell behind`;
    } else if (this.stage === S_JUMP) {
      const s = g[1].settle;
      fact = m.rates[1] === 'high' ? 'B: high' : `B: ${m.rates[1]}`;
      if (s >= 0) { verdict = `B up in ${s.toFixed(1)} h`; good = true; }
      else verdict = 'B never caught up';
    } else if (this.stage === S_CUT) {
      const gone = m.alive(0) === 0;
      fact = `A protein: ${Math.round(g[0].P)} left`;
      if (gone) {
        const at = g[0].lastGone < 0 ? m.h : g[0].lastGone;
        verdict = `A: 0 copies at ${at.toFixed(1)} h`;
        good = true;
      } else verdict = 'A kept being copied';
    } else {
      const w = Math.round(m.wasteTotal());
      fact = `waste ${w} units`;
      if (pct >= 45) {
        verdict = w > 260 ? `on target ${pct}%, waste high` : `on target ${pct}%`;
        good = w <= 260;
      } else verdict = 'a bar fell behind';
    }
    this._log = fact;
    this._verdict = { text: verdict, good };
    this._verdictAge = 0;
    if (good) this.celebrate(W / 2, LAY.bar.y + 10, 26);
  }

  busy() { return !!(this._m && this._m.running); }

  draw(ctx, c, t) {
    const m = this._m;
    if (!m) return;
    const held = heldFor(this);
    drawWall(ctx, c);
    drawCellBand(ctx, c);
    drawFloor(ctx, c);
    drawNucleus(ctx, c, t);
    const cp = copyistAt(m);
    const on = cp.i >= 0;
    drawCopyist(ctx, c, cp.x, LAY.railY - 3, on ? geneCol(c, cp.i) : c.labelMuted, t, on);
    drawPuffs(ctx, c, m, t);
    pill(ctx, c, 'one workshop floor', 656, 30, { bg: c.labelMuted, size: 14, align: 'right' });
    pill(ctx, c, 'the master never leaves', 24, 30, { bg: c.s5, size: 14, align: 'left' });
    for (let i = 0; i < 3; i++) drawColumn(ctx, c, i, m, held);
    drawDemandStrip(ctx, c, m, held);
    this._drawTiles(ctx, c, m, held);
    this._drawFoot(ctx, c, t);
    if (this.stage === S_LENS) return;
  }

  _drawTiles(ctx, c, m, held) {
    const R = tileRects();
    const pct = Math.round(m.onTargetPct() * 100);
    drawTile(ctx, c, R[0].x, R[0].y, R[0].w, R[0].h, 'hour',
      held.get('hour', () => m.h.toFixed(1)), c.s7);
    drawTile(ctx, c, R[1].x, R[1].y, R[1].w, R[1].h, 'on target',
      held.get('pct', () => `${pct}%`), pct >= 75 ? c.good : pct >= 45 ? c.warning : c.bad);
    drawTile(ctx, c, R[2].x, R[2].y, R[2].w, R[2].h, 'waste',
      held.get('waste', () => `${Math.round(m.wasteTotal())}`), c.waste);
  }

  _drawFoot(ctx, c, t) {
    const m = this._m;
    if (this._verdict) {
      if (this._log) pill(ctx, c, this._log, 24, LAY.footY, { bg: c.raised, ink: c.label, size: 14, align: 'left' });
      const q = popAt(this._verdictAge, 0.15);
      if (q) pill(ctx, c, this._verdict.text, 656, LAY.footY, { bg: this._verdict.good ? c.good : c.warning, size: 15, align: 'right', ...q });
      return;
    }
    if (m.running) {
      pill(ctx, c, this._nudged ? 'A put on medium: it needs copies to lose' : (this._phase || 'running'),
        24, LAY.footY, { bg: c.accent, size: 14, align: 'left' });
      pill(ctx, c, 'turn the rates while it runs', 656, LAY.footY, { bg: c.raised, ink: c.label, size: 14, align: 'right' });
      return;
    }
    if (this._ran) {
      pill(ctx, c, 'run it again', 656, LAY.footY, { bg: c.raised, ink: c.label, size: 14, align: 'right' });
      pill(ctx, c, HINT[this.stage] || 'run the cell', 24, LAY.footY, { bg: c.accent, size: 14, align: 'left' });
      return;
    }
    pill(ctx, c, HINT[this.stage] || 'run the cell', W / 2, LAY.footY,
      { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
