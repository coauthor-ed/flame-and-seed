/**
 * PhDilutionScene - blk-l03-07-02-s03 (observe). Ajji's beaker of the chemist's
 * hydrochloric acid at pH 1, her pen meter, and the cut-away that counts the
 * loose hydrogen ions for every 550 million water molecules. The learner
 * dilutes ten times at a time - pH 1, 2, 3 - and reads the count each time,
 * until the count reaches the single ion of pure water at pH 7. That is the
 * floor: adding more water can never take an acid past neutral, so the run
 * stops there. Then vinegar at the very same concentration goes into the
 * second beaker: a higher pH, and a cut-away many times emptier.
 *
 * Beats (splitSteps counts 3):
 *   0 Lens    - the beaker and meter are real; the cut-away counts per ten
 *               million water molecules and draws them as bright balls.
 *   1 Dilute  - chemist's acid at pH 1. Read the count, add nine beakers, read
 *               it again, until the count is the one ion of pH 7. The
 *               learner's beat, and the end of the run.
 *   2 Vinegar - vinegar at the same concentration: pH 2.8, and the two
 *               cut-aways side by side.
 *
 * Canvas: a ball field that empties a tenth at a time, a jug lifting off the
 * bench and a bottle tipping into the beaker. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, alpha, font, drawShelf, drawCard } from '../shared/StoryKit.js';
import {
  SAMPLES, countFor, timesBetween, fmtCount, fmtPh, phCol, litFor, liquidCol,
  drawBallField, drawCutawayCard, drawPhMeter, drawProbe, drawCable, drawBeaker,
  drawBottle, drawLemonSlice, drawRuler, drawRulerMark, drawRows, Pour, drawBench,
} from './PhKit.js';

const S_LENS = 0, S_DILUTE = 1, S_VINEGAR = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_DILUTE, dwellMs: null }],
  [{ idx: S_VINEGAR, dwellMs: null }],
];

// The one ruler every beat shares, straight across the top.
const RULER = { x: 30, y: 46, w: 620, h: 20 };
// Beat 1: one beaker, one meter, one jug.
const A1 = {
  meter: { x: 196, y: 112, w: 150, h: 72 },
  beaker: { x0: 40, x1: 190, y0: 268, y1: 452 },
  cap: [236, 214], tip: [120, 404],
  jug: { rest: [302, 452], air: [272, 300], s: 0.9, tx: 168 },
  panel: { x: 350, y: 100, w: 316, h: 200 },
  log: { x: 350, y: 314, w: 316, h: 192 },
};
// Beat 2: two beakers, two meters, a bottle of vinegar.
const A2 = {
  meterA: { x: 22, y: 116, w: 126, h: 66 },
  meterB: { x: 166, y: 116, w: 126, h: 66 },
  beakerA: { x0: 26, x1: 146, y0: 300, y1: 452 },
  beakerB: { x0: 168, x1: 288, y0: 300, y1: 452 },
  cap: [288, 210], tip: [280, 400],
  bottle: { rest: [312, 452], air: [200, 310], s: 0.9, tx: 240 },
  panel: { x: 350, y: 100, w: 316, h: 300 },
};
const MINI = 11;                       // the small cut-away beside each pH reading
/**
 * Adding pure water can only ever bring an acid up to pH 7, never past it:
 * it approaches 7 from below and stops there. The cut-away's own floor is the
 * same number, since one hydrogen ion per 550 million water molecules is
 * exactly what pH 7 is.
 */
const ACID_FLOOR = 7;
/** Only these start below the floor, so only these can be diluted down a step. */
const DILUTABLE = ['acid', 'nimbu', 'vinegar'];
const VINEGAR_PH = 2.8;
const VINE_LIT = litFor(VINEGAR_PH, MINI * MINI);
const BASE_DEPTH = 0.3;
const STEP_DEPTH = 0.05;
const MAX_DEPTH = 0.74;
const VINE_DEPTH = 0.56;

export class PhDilutionScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A beaker of the chemist\'s hydrochloric acid at pH 1 with a pen pH meter and a cut-away counting loose ' +
    'hydrogen ions for every 550 million water molecules. Every ten-fold dilution raises the pH by exactly one ' +
    'and cuts the count to a tenth: 1,000,000 at pH 1, then 100,000, 10,000, 1,000, 100, 10, and a single ion at ' +
    'pH 7, the pH of pure water. Vinegar at the very same concentration reads pH 2.8 and shows 15,849 loose ' +
    'hydrogen ions, 63 times fewer.';

  static CONTROLS = [
    { type: 'select', id: 'sample', label: 'In the beaker:', options: DILUTABLE.map((k) => ({ value: k, label: SAMPLES[k].name })) },
    { type: 'button', id: 'go', label: 'Add nine beakers' },
    { type: 'button', id: 'vine', label: 'Pour in the vinegar' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pour = new Pour();
    this._sample = 'acid';
    this._reset(1.0);
  }

  _reset(ph) {
    this._pH = ph;
    this._pH0 = ph;
    this._pH1 = ph + 1;
    this._level = BASE_DEPTH;
    this._level0 = BASE_DEPTH;
    this._level1 = BASE_DEPTH;
    this._vineDepth = 0;
    this._vineDepth0 = 0;
    this._vineDepth1 = VINE_DEPTH;
    this._vineLit = 0;
    this._steps = [];
    this._found7 = false;
    this._acts = false;
    this._swapped = false;
    this._popAt = -9;
    this._foundClock = -9;
    this._landed = true;
    this._pour.reset();
  }

  // -- The Lens ----------------------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 9, y - 10);
          g.lineTo(x + 9, y - 10);
          g.lineTo(x + 9, y + 8);
          g.lineTo(x - 9, y + 8);
          g.closePath();
          g.fillStyle = alpha(c.glass, 0.3);
          g.fill();
          g.beginPath();
          g.moveTo(x - 9, y + 2);
          g.lineTo(x + 9, y + 2);
          g.lineTo(x + 9, y + 8);
          g.lineTo(x - 9, y + 8);
          g.closePath();
          g.fillStyle = c.water;
          g.fill();
        }, text: 'the beaker and meter are real' },
      { icon: (g, x, y) => {
          g.beginPath();
          g.rect(x - 17, y - 12, 34, 24);
          g.fillStyle = mix(c.bgDeep, c.water, 0.15);
          g.fill();
          for (let i = 0; i < 12; i++) {
            g.beginPath();
            g.arc(x - 13 + (i % 4) * 9, y - 8 + Math.floor(i / 4) * 8, 2.4, 0, Math.PI * 2);
            g.fillStyle = i < 3 ? c.s2 : alpha(c.water, 0.5);
            g.fill();
          }
        }, text: 'counts per 550 million water', sub: 'one grid is the whole lot' },
      { icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 11, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
          g.beginPath();
          g.moveTo(x - 5, y); g.lineTo(x + 5, y);
          g.moveTo(x, y - 5); g.lineTo(x, y + 5);
          g.strokeStyle = c.bgDeep;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.stroke();
        }, text: 'ions drawn as bright balls', sub: 'they are far smaller than that' },
    ];
  }

  // -- Beats ------------------------------------------------------------------------------

  enter(stage) {
    // Beat 2 puts the acid back at its starting concentration, so vinegar can
    // be matched against it.
    this._reset(stage === S_VINEGAR ? 1.0 : SAMPLES[this._sample].ph);
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------------------

  /** True once the acid has been watered down to pure water: nothing left to add. */
  get _atFloor() { return this._pH >= ACID_FLOOR - 1e-9; }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'sample' || id === 'go') return this.stage !== S_DILUTE;
    if (id === 'vine') return this.stage !== S_VINEGAR;
    return false;
  }
  isControlDisabled(id) { return this._pour.busy || (id === 'go' && this.stage === S_DILUTE && this._atFloor); }
  getControlValue(id) { return id === 'sample' ? this._sample : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sample' && SAMPLES[value]) {
      this._sample = value;
      this._reset(SAMPLES[value].ph);
    } else if (id === 'go') this._dilute();
    else if (id === 'vine') this._pourIn();
    this.requestUiUpdate?.();
  }

  _dilute() {
    if (this._pour.busy || this._atFloor) return;
    this._acts = true;
    this._pH0 = this._pH;
    // water alone cannot take an acid past neutral, so the last step lands on 7
    this._pH1 = Math.min(ACID_FLOOR, this._pH + 1);
    this._level0 = this._level;
    this._level1 = Math.min(MAX_DEPTH, this._level + STEP_DEPTH);
    this._landed = false;
    this._pour.begin();
  }

  _pourIn() {
    if (this._pour.busy) return;
    this._acts = true;
    this._vineDepth0 = this._vineDepth;
    this._landed = false;
    this._pour.begin();
  }

  // -- Pointer -----------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this._pour.busy) return;
    if (this.stage === S_DILUTE) {
      const j = A1.jug.rest;
      if (p.x > j[0] - 44 && p.x < j[0] + 44 && p.y > 336 && p.y < 456) this._dilute();
    } else if (!this._swapped) {
      const b = A2.bottle.rest;
      if (p.x > b[0] - 36 && p.x < b[0] + 36 && p.y > 336 && p.y < 456) this._pourIn();
    }
  }

  // -- Frame --------------------------------------------------------------------------------

  busy() { return this._pour.busy; }

  update(d) {
    this._pour.update(d);
    if (!this._pour.busy) return;
    const f = this._pour.fill;
    if (this.stage === S_DILUTE) {
      this._level = this._level0 + (this._level1 - this._level0) * f;
      this._pH = this._pH0 + (this._pH1 - this._pH0) * f;
    } else {
      this._vineDepth = this._vineDepth0 + (this._vineDepth1 - this._vineDepth0) * f;
      this._vineLit = VINE_LIT * f;
    }
    if (f < 1 || this._landed) return;
    // the pour has landed, once and once only
    this._landed = true;
    this._popAt = this.clock;
    if (this.stage === S_DILUTE) {
      this._steps.push(this._pH1);
      if (!this._found7 && this._pH0 < ACID_FLOOR && this._pH1 >= ACID_FLOOR) {
        this._found7 = true;
        this._foundClock = this.clock;
        this.celebrate(A1.panel.x + 150, 196, 30);
      }
    } else if (!this._swapped) {
      this._swapped = true;
      this.celebrate(A2.panel.x + A2.panel.w * 0.73, 216, 30);
    }
    this.requestUiUpdate?.();
  }

  _pop() { return Math.max(0, Math.min(1, 1 - (this.clock - this._popAt) / 0.5)); }

  // -- Draw ---------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, 452, 340);
    drawRuler(ctx, c, RULER, { neutral: null, drop: true, ends: false, numbers: true });
    if (this.stage === S_DILUTE) this._drawDilute(ctx, c, t);
    else if (this.stage === S_VINEGAR) this._drawVinegar(ctx, c, t);
  }

  _drawDilute(ctx, c, t) {
    const s = SAMPLES[this._sample];
    const liq = liquidCol(c, s.col);
    const A = A1;
    const surface = drawBeaker(ctx, c, A.beaker, { depth: this._level, col: liq, t, bubbles: 5 });
    if (this._sample === 'nimbu') drawLemonSlice(ctx, c, 76, surface + 16, 15);
    const probe = drawProbe(ctx, c, A.cap[0], A.cap[1], A.tip[0], A.tip[1]);
    drawCable(ctx, c, probe.x, probe.y, A.meter.x + A.meter.w - 22, A.meter.y + A.meter.h);
    drawPhMeter(ctx, c, A.meter.x, A.meter.y, this._pH, { w: A.meter.w, h: A.meter.h, pop: this._pop() });
    // the jug is the affordance: once the acid is pure water there is nothing
    // left to add, so it leaves the bench rather than sitting there inert
    if (!this._pour.busy && !this._atFloor) drawBottle(ctx, c, A.jug.rest[0], A.jug.rest[1], 'jug', { s: A.jug.s });
    this._pour.draw(ctx, c, {
      kind: 'jug', s: A.jug.s, rest: A.jug.rest, air: A.jug.air, tx: A.jug.tx, surfY: surface, t,
    });

    drawRulerMark(ctx, c, RULER, this._pH, { text: `pH ${fmtPh(this._pH)}`, up: true, col: phCol(c, this._pH) });
    pill(ctx, c, s.name, 115, 244, { bg: liq, size: 15 });

    drawCutawayCard(ctx, c, A.panel, this._pH, { title: 'the cut-away', cols: 20, col: c.s2, size: 24, pop: this._pop() });
    drawRows(ctx, c, A.log, 'your readings', this._logRows(c), { rh: 18 });

    if (this._pour.busy) pill(ctx, c, 'ten times', 270, 496, { bg: c.accent, size: 15 });
    else if (this._atFloor) pill(ctx, c, 'no acid left', 250, 496, { bg: c.good, size: 15 });
    else if (!this._acts) pill(ctx, c, 'add nine beakers', 250, 496, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    if (this._found7 && this.clock - this._foundClock < 4.5) {
      const q = popAt(this.clock - this._foundClock, 0);
      if (q) pill(ctx, c, 'one left', 300, 214, { bg: c.good, size: 15, ...q });
    }
  }

  _logRows(c) {
    const rows = [{ l: `pH ${fmtPh(this._pH0)}`, r: fmtCount(countFor(this._pH0)), col: phCol(c, this._pH0) }];
    for (const v of this._steps.slice(-7)) rows.push({ l: `pH ${fmtPh(v)}`, r: fmtCount(countFor(v)), col: phCol(c, v) });
    if (!this._steps.length) rows.push({ l: `pH ${fmtPh(Math.min(ACID_FLOOR, this._pH + 1))}`, r: 'count ?', col: c.labelMuted });
    return rows;
  }

  _drawVinegar(ctx, c, t) {
    const A = A2;
    const acid = SAMPLES.acid;
    const vin = SAMPLES.vinegar;
    drawBeaker(ctx, c, A.beakerA, { depth: BASE_DEPTH, col: liquidCol(c, acid.col), t, bubbles: 4 });
    const surfaceB = drawBeaker(ctx, c, A.beakerB, {
      depth: this._vineDepth, col: liquidCol(c, vin.col), t, bubbles: this._vineDepth > 0.05 ? 4 : 0,
    });
    const probe = drawProbe(ctx, c, A.cap[0], A.cap[1], A.tip[0], A.tip[1]);
    drawCable(ctx, c, probe.x, probe.y, A.meterB.x + A.meterB.w - 20, A.meterB.y + A.meterB.h);
    drawPhMeter(ctx, c, A.meterA.x, A.meterA.y, 1.0, { w: A.meterA.w, h: A.meterA.h, text: fmtPh(1.0) });
    drawPhMeter(ctx, c, A.meterB.x, A.meterB.y, 0, {
      w: A.meterB.w, h: A.meterB.h, pop: this._pop(), text: this._swapped ? fmtPh(VINEGAR_PH) : '--',
    });
    if (!this._pour.busy && !this._swapped) drawBottle(ctx, c, A.bottle.rest[0], A.bottle.rest[1], 'vinegar', { s: A.bottle.s });
    this._pour.draw(ctx, c, {
      kind: 'vinegar', s: A.bottle.s, rest: A.bottle.rest, air: A.bottle.air,
      tx: A.bottle.tx, surfY: surfaceB, t, col: liquidCol(c, vin.col),
    });

    drawRulerMark(ctx, c, RULER, 1.0, { text: acid.short, up: true, col: c.s5 });
    if (this._swapped) drawRulerMark(ctx, c, RULER, VINEGAR_PH, { text: vin.short, up: true, col: c.s2 });
    pill(ctx, c, acid.name, 86, 480, { bg: c.s5, size: 15 });
    pill(ctx, c, vin.name, 228, 480, { bg: this._swapped ? c.s2 : c.labelMuted, size: 15 });
    this._drawCompare(ctx, c, t);

    if (!this._pour.busy && !this._swapped) {
      pill(ctx, c, 'pour the vinegar', 510, 430, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** The two cut-aways, side by side: the acid's full grid against vinegar's. */
  _drawCompare(ctx, c, t) {
    const p = A2.panel;
    drawCard(ctx, c, p.x, p.y, p.w, p.h);
    pill(ctx, c, 'compare the counts', p.x + 16, p.y + 18, { bg: c.s5, size: 14, align: 'left' });
    const acid = SAMPLES.acid;
    const vin = SAMPLES.vinegar;
    const cols = [
      { s: acid, cx: p.x + p.w * 0.27, ph: 1.0, lit: litFor(1.0, MINI * MINI), done: true },
      { s: vin, cx: p.x + p.w * 0.73, ph: VINEGAR_PH, lit: Math.round(this._vineLit), done: this._swapped },
    ];
    for (const col of cols) {
      pill(ctx, c, col.s.name, col.cx, 148, { bg: col.done ? c[col.s.col] : c.labelMuted, size: 14 });
      if (col.done) {
        drawBallField(ctx, c, { x: col.cx - 44, y: 172, w: 88, h: 88 }, col.lit, { cols: MINI, col: c.s2 });
      } else {
        ctx.save();
        ctx.strokeStyle = alpha(c.labelMuted, 0.8);
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(col.cx - 44, 172, 88, 88);
        ctx.restore();
        pill(ctx, c, '?', col.cx, 216, { bg: c.labelMuted, size: 15 });
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = col.done ? c.label : c.labelMuted;
      ctx.font = font(c, 800, 22, true);
      ctx.fillText(col.done ? `pH ${fmtPh(col.ph)}` : 'pH ?', col.cx, 288);
      ctx.font = font(c, 800, 16);
      ctx.fillStyle = col.done ? c.s2 : c.labelMuted;
      ctx.fillText(col.done ? fmtCount(countFor(col.ph)) : 'count ?', col.cx, 318);
    }
    ctx.beginPath();
    ctx.moveTo(p.x + 20, 340);
    ctx.lineTo(p.x + p.w - 20, 340);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    if (this._swapped) {
      const q = popAt(this.clock - this._popAt, 0);
      pill(ctx, c, `${Math.round(timesBetween(1.0, VINEGAR_PH))}\u00d7 fewer`, p.x + p.w / 2, 372,
        { bg: c.good, size: 15, ...(q ?? {}) });
    } else {
      pill(ctx, c, 'same amount poured', p.x + p.w / 2, 372, { bg: c.labelMuted, size: 14 });
    }
  }
}
