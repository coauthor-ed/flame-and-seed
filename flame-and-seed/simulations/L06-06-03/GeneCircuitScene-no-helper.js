/**
 * GeneCircuitScene-no-helper (preset: no-helper) - blk-l06-06-03-s05
 * (what-if). Kabir takes the helper out of his bacterium and runs a day on a
 * broth of both sugars, next to a cell that still has it. Same broth, same
 * clock, one switch between them.
 *
 * Beats (the slide's three STEP paragraphs, splitSteps() counts 3):
 *   0 setup - the two cells waiting, and the question: on a diet of both
 *             sugars, which one grows more? No control is live yet.
 *   1 run   - the dial takes the helper out of Kabir's cell. His gene runs on
 *             milk sugar alone, so he spends coins on cutters while he is
 *             eating glucose; the cell with the helper spends only when it
 *             must, and pulls ahead.
 *   2 nails - the day held open, with the two inputs and the one lesson.
 *
 * Canvas: two cells growing side by side on one clock, cutters piling up in
 * the one that cannot help itself, and coins draining from both, are all
 * motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard, rr, mix, alpha, font } from '../shared/StoryKit.js';
import {
  Day, LA, DOT, BAR_CELL, BAR_WASTE, COINS0, drawBacterium, drawProt, drawSugar, drawCamp, rateChip,
  caption, levelBar, drawCoin,
} from './GeneCircuitKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const COL = [
  { x: 16, w: 320, who: "Kabir's cell" },
  { x: 344, w: 320, who: 'the cell with the helper' },
];
const BOX = {
  card: { y: 66, h: 268 },
  bar: { y: 348, h: 156 },
};

export class GeneCircuitSceneNoHelper extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Two identical bacteria in the same broth of both sugars for a day. Kabir takes the helper out of his cell: that "
    + 'gene now runs on milk sugar alone, so his cell keeps making cutters while it is eating glucose, wastes 2.3 '
    + 'coins on them and grows to 27. No real cell does that: without the helper the gene is stuck at a trickle '
    + 'whatever the glucose. The cell that still has the helper makes cutters only when glucose is scarce, wastes '
    + 'less than half a coin and grows to 40. Turn the dial back and the two cells run the same day and finish '
    + 'level, because a switch that reads two signals spends only when it must.';

  static CONTROLS = [
    { type: 'button', id: 'kept', label: "Kabir's helper: IN", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'gone', label: "Kabir's helper: OUT", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the day again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._kabir = new Day({ meals: ['both'], helper: true });
    this._other = new Day({ meals: ['both'], helper: true });
    this._cutA = [];
    this._cutB = [];
    this._nextA = 3;
    this._nextB = 3;
    this._dialled = false;
    this._ran = false;
    this._found = false;   // has the winning day been celebrated yet
    this._shown = { t: -9, txt: {} };
    this.mode = 'kept';
  }

  // -- beats ---------------------------------------------------------------------

  enter(stage) {
    this._cutA = [];
    this._cutB = [];
    this._nextA = 3;
    this._nextB = 3;
    this._dialled = false;
    this._ran = false;
    this._shown = { t: -9, txt: {} };
    this.mode = stage === S_NAILS ? 'gone' : 'kept';
    this._kabir = new Day({ meals: ['both'], helper: true });
    this._other = new Day({ meals: ['both'], helper: true });
    this._ran = false;
    if (stage === S_NAILS) {
      this._dialled = true;
      this._startDay();
      this._fastForward();
    }
    this.requestUiUpdate?.();
  }

  _startDay() {
    const gone = this.mode === 'gone';
    this._kabir = new Day({ meals: ['both'], helper: !gone });
    this._other = new Day({ meals: ['both'], helper: true });
    this._kabir.run();
    this._other.run();
    this._cutA = [];
    this._cutB = [];
    this._nextA = 3;
    this._nextB = 3;
    this._ran = true;
  }

  /** On the nails beat the day is already finished: put both cells at the end. */
  _fastForward() {
    let guard = 0;
    while (this._kabir.state === 'run' && guard++ < 4000) {
      this._stepDays(1 / 30);
      this._addCutters();
    }
    this._addCutters();
  }

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;
    if (this.stage === S_NAILS) return id !== 'run';
    return false;
  }

  isControlDisabled() { return this._kabir.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'kept' || id === 'gone') {
      this.mode = id;
      this._dialled = true;
      this._startDay();
    } else if (id === 'run') {
      this._dialled = true;
      this._startDay();
    }
    this.requestUiUpdate?.();
  }

  // -- the frame ----------------------------------------------------------------

  _stepDays(d) {
    this._kabir.step(d);
    this._other.step(d);
  }

  _addCutters() {
    while (this._kabir.made >= this._nextA && this._cutA.length < 5) {
      this._cutA.push({ born: 0, work: 0 }); this._nextA += 3;
    }
    while (this._other.made >= this._nextB && this._cutB.length < 5) {
      this._cutB.push({ born: 0, work: 0 }); this._nextB += 3;
    }
  }

  update(d) {
    this._stepDays(d);
    if (this._kabir.busy) {
      this._addCutters();
      if (this._kabir.rate > 0.4) for (const k of this._cutA) k.work = 1;
      if (this._other.rate > 0.4) for (const k of this._cutB) k.work = 1;
    }
    if (this.stage !== S_SETUP && this._dialled && !this._kabir.busy && this._ran && !this._found) {
      // a latch, not a time: the scene clock has run for a different length of
      // time depending on how the learner reached this beat, and nothing here
      // needs to know when the day finished.
      this._found = true;
      this.celebrate(340, 250, 34);
    }
  }

  busy() { return this._kabir.busy; }

  lensRows() { return []; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 6, 674, 50);
    const gone = this.mode === 'gone';
    const days = [this._kabir, this._other];
    const cutters = [this._cutA, this._cutB];
    COL.forEach((col, i) => {
      const day = days[i];
      const on = i ? true : !gone;
      const cell = { x: col.x + col.w / 2, y: 210, rx: 78, ry: 68 };
      drawCard(ctx, c, col.x, BOX.card.y, col.w, BOX.card.h);
      pill(ctx, c, col.who, col.x + col.w / 2, BOX.card.y + 24, { bg: i ? c.good : c.s4, size: 15 });
      // the two proteins this cell carries, on the rim of the broth
      drawProt(ctx, c, col.x + 42, 132, 0.7, t, {
        col: c.s5, bound: 1, token: 'lac', on: false, mood: 'good',
      });
      const hx = col.x + col.w - 42;
      if (on) {
        drawProt(ctx, c, hx, 132, 0.7, t, {
          col: c.s6, bound: day.camp > 0.5 ? 1 : 0, token2: day.camp > 0.5 ? 'camp' : null,
          lit: day.camp > 0.5 ? 'second' : 'first', on: day.camp > 0.5, mood: 'good',
        });
      } else {
        // the socket the helper used to sit in, now empty
        ctx.save();
        ctx.beginPath();
        ctx.arc(hx, 126, 17, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(c.s6, 0.7);
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.restore();
      }
      // sugars in the broth, drifting in from both sides
      if (day.glu > 0) for (let k = 0; k < 2; k++) {
        const a = t * 0.4 + k * 2.2;
        drawSugar(ctx, c, col.x + 24 + Math.cos(a) * 10, 200 + Math.sin(a * 1.2) * 44, 9, 'glu', t, { alpha: 0.3 + 0.5 * Math.min(1, day.glu / 9.6) });
      }
      if (day.lac > 0) for (let k = 0; k < 2; k++) {
        const a = -t * 0.35 + k * 2.2;
        drawSugar(ctx, c, col.x + col.w - 24 + Math.cos(a) * 10, 200 + Math.sin(a * 1.2) * 44, 9, 'lac', t, { alpha: 0.3 + 0.5 * Math.min(1, day.lac / 38) });
      }
      drawBacterium(ctx, c, cell.x, 210, cell.rx, cell.ry, t, {
        grow: Math.max(0, day.cell / BAR_CELL),
        mood: day.broke ? 'bad' : day.cell >= LA.wantGrowth ? 'good' : 'flat',
        cutters: cutters[i], coins: day.coins, face: true,
      });
      // the readout card
      const B = BOX.bar;
      drawCard(ctx, c, col.x, B.y, col.w, B.h);
      const rows = [
        { label: 'growth', n: Math.round(day.cell), u: day.cell / BAR_CELL, col: c.good },
        { label: 'coins wasted', n: day.waste.toFixed(1), u: day.waste / BAR_WASTE, col: c.bad },
      ];
      rows.forEach((r, j) => {
        const y = B.y + 30 + j * 34;
        caption(ctx, c, r.label, col.x + 18, y, 14);
        ctx.save();
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, 20, true);
        ctx.fillText(String(r.n), col.x + col.w - 18, y);
        ctx.restore();
        levelBar(ctx, c, col.x + 18, y + 9, col.w - 36, 10, r.u, r.col);
      });
      // the rate of the gene itself, so neither cell is ever read as running
      // at full speed without the helper: Kabir's world is 'on', not 'full speed'
      rateChip(ctx, c, day.rate, col.x + col.w / 2, B.y + 101, { size: 14 });
      // what this cell can read
      pill(ctx, c, 'milk sugar here', col.x + 86, 306, { bg: mix(c.bgSurface, c.s5, 0.4), ink: c.label, size: 14 });
      pill(ctx, c, on ? 'two inputs' : 'one input', col.x + col.w - 86, 306, { bg: on ? c.good : c.bad, size: 14 });
      // the mark against the other cell
      const leads = day.cell > days[1 - i].cell + 1;
      const tag = leads ? 'pulls ahead' : (gone && i === 0 ? 'spends while eating' : 'level');
      const q = this._ran && !day.busy ? popAt(this.clock - (this._tagAt ?? 99), 0) : null;
      pill(ctx, c, tag, col.x + col.w / 2, B.y + B.h - 20, {
        bg: tag === 'level' ? c.labelMuted : tag === 'pulls ahead' ? c.good : c.bad, size: 15, ...(q || {}),
      });
    });
    // the question, the dial prompt and the lesson
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.3);
      pill(ctx, c, 'predict: which cell grows more?', 340, 30, { bg: c.warning, size: 15, ...(q || {}) });
      return;
    }
    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial, then watch the day', 340, 30, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this.stage === S_NAILS) {
      const q = popAt(this.age, 0.35);
      pill(ctx, c, 'two signals: spends less, grows more', 340, 30, { bg: c.good, size: 15, ...(q || {}) });
      return;
    }
    if (!this._kabir.busy) {
      const lead = this._other.cell > this._kabir.cell + 1;
      pill(ctx, c, lead ? 'the two-input cell pulls ahead' : 'both cells read two signals', 340, 30,
        { bg: lead ? c.good : c.labelMuted, size: 15 });
    }
  }
}
