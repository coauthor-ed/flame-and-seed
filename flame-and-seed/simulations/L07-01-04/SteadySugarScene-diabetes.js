/**
 * SteadySugarScene-diabetes - blk-l07-01-04-s02 (observe) and -s03 (what-if).
 * Ajji's two sabotages of the sugar thermostat, run one at a time and then
 * together: remove the insulin cells, or leave them and make the receptors
 * deaf. Read the four things a doctor reads. Then inject insulin into each and
 * watch which line answers. Then run each for ten years.
 *
 * Beats (the observe slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens     - the day runs in 13 s; the pancreas is drawn, the body is
 *                labelled; ten years run in 11 s; the injection is a dial.
 *   1 No cells - the insulin cells are gone. Run the day: the line climbs after
 *                every meal and stays high, the kidney spills it, the body is
 *                thirsty, and insulin in the blood reads zero.
 *   2 Deaf     - reset, receptors deaf. The same line, for the same reason:
 *                but insulin in the blood reads high, the gland is shouting.
 *   3 Compare  - the two lines on one chart, and the two insulin readings side
 *                by side. Inject into each: one line falls, one does not.
 *   4 Ten years- ten years of sugar too high, either way: vessels, eyes, kidneys
 *                and nerves, all four damaged by the same route.
 *
 * BEAT_MAPS also carries the what-if slide's three STEP beats (setup / run /
 * nails), which ask the same two questions from the other side: predict the
 * insulin reading and whether an injection helps, then turn the dial.
 *
 * Canvas: a day's glucose climbing meal by meal, insulin crossing the gap to a
 * cell that either hears it or does not, and ten years of organs closing up.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawLensCard } from '../shared/StoryKit.js';
import {
  NUM, LAY, CASES, ORGANS, SHOT_HOUR, DAMAGED_AT, DayRun, TenYears, healthyDay,
  drawBoard, drawPanel, drawChartFrame, drawMealFlag, drawLine, drawHead, drawMark,
  drawPancreas, drawMessage, drawCell, drawBodyPanel, readoutRow, drawOrgan, damageBar,
  drawMeter, drawDip, drawGlass, drawVial, points, plotX, plotY,
  pill, popAt, leader, font, alpha, mix, darken, lighten, ellipse, rr, W, H,
} from './SteadySugarKit.js';

// -- the observe slide's five beats ---------------------------------------------------

// Stage 0 serves both slides' opening beat: the Lens card on the observe map,
// the predict-first setup on the what-if map. Sharing it keeps the first frame
// this scene ever draws (the engine draws one before onBeatChange) identical to
// whichever opening beat follows, which is what the legibility check compares.
const S_OPEN = 0, S_NOCELLS = 1, S_DEAF = 2, S_COMPARE = 3, S_YEARS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_OPEN, dwellMs: null }],
  [{ idx: S_NOCELLS, dwellMs: null }],
  [{ idx: S_DEAF, dwellMs: null }],
  [{ idx: S_COMPARE, dwellMs: null }],
  [{ idx: S_YEARS, dwellMs: null }],
];

// -- the what-if slide's three STEP beats ---------------------------------------------

const W_RUN = 11, W_NAILS = 12;
const WHATIF_MAP = [
  [{ idx: S_OPEN, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

const isWhatIf = (stage) => stage === S_OPEN || stage >= W_RUN;
/** Seconds the loop stays awake after a run ends, for its verdict chips. */
const VERDICT_HOLD = 1.2;
/**
 * What the what-if asks the learner to commit to before the dial, one card per
 * case: what the blood insulin reads, and whether an injection brings the line
 * down. The two cases have opposite right answers, which is the whole point.
 */
const PREDICT = [
  { id: 'a', q: 'case 1: no insulin cells', a: 'zero \u00b7 helps', b: 'high \u00b7 little', col: 's1', real: 0 },
  { id: 'b', q: 'case 2: deaf receptors', a: 'zero \u00b7 helps', b: 'high \u00b7 little', col: 's5', real: 1 },
];

/** Where the two readouts sit in the doctor card, one column per case. */
const COL = { nocells: LAY.doc.x + 128, deaf: LAY.doc.x + 262 };

export class SteadySugarSceneDiabetes extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 5: BEAT_STEP_MAP, 3: WHATIF_MAP };
  static LENS_STAGE = -1;      // drawn by hand, so the what-if can share the opening stage
  static ARIA_LABEL =
    'Two ways to break the sugar thermostat. Remove the insulin cells and run a day: the line climbs after every '
    + 'meal and never comes back down, peaking at about 12 millimoles per litre, the kidney spills glucose into urine for fourteen hours '
    + 'of the day, the body is thirsty all day, and insulin in the blood reads zero. Instead make the muscle and fat '
    + 'receptors deaf and run the day: the line climbs in almost exactly the same way, and urine and thirst are the '
    + 'same, but insulin in the blood now reads high, because the gland is shouting and nobody hears. Inject insulin '
    + 'into the first case and the line falls to normal, which shows the receptors there were fine. Inject into the '
    + 'second and little changes: more shouting at deaf ears. Run either case for ten years of sugar too high and '
    + 'the same four things are damaged: blood vessels, eyes, kidneys and nerves.';

  static CONTROLS = [
    {
      type: 'select', id: 'sabotage', label: 'Sabotage:', options: [
        { value: 'nocells', label: 'no insulin cells' },
        { value: 'deaf', label: 'deaf receptors' },
      ],
    },
    { type: 'button', id: 'runday', label: 'Run a day' },
    { type: 'button', id: 'inject', label: 'Inject insulin' },
    { type: 'button', id: 'years', label: 'Run ten years' },
  ];

  constructor(container, config) {
    super(container, config);
    this._sabotage = 'nocells';
    this._case = 'nocells';
    this._runs = { nocells: null, deaf: null };   // the finished day for each case
    this._years = new TenYears();
    this._done = new Set();                        // phases already logged
    this._verdictAt = -1;
    this._pick = [-1, -1];
    this._dialled = false;
    this._popAge = -9;
    this.mode = 'nocells';
  }

  // -- the stage --------------------------------------------------------------------

  enter(stage) {
    this._popAge = -9;
    this._verdictAt = -1;
    if (isWhatIf(stage)) {
      this._years = new TenYears();
      if (stage === S_OPEN) {
        this._pick = [-1, -1];
        this._dialled = false;
        this._runs = { nocells: this._fresh('nocells'), deaf: this._fresh('deaf') };
        return;
      }
      this._dialled = true;
      this._runs = { nocells: this._fresh('nocells'), deaf: this._fresh('deaf') };
      if (stage === W_NAILS) this._shootAll();
      return;
    }
    this._years = new TenYears();
    this._done = new Set();
    if (stage === S_OPEN) {
      // the day is already running behind the Lens card, so the board is alive
      this._case = 'nocells';
      this._runs = { nocells: this._fresh('nocells'), deaf: null };
      return;
    }
    if (stage === S_NOCELLS) { this._case = 'nocells'; this._runs.deaf = null; this._startDay('nocells'); }
    if (stage === S_DEAF) { this._case = 'deaf'; this._runs.nocells = this._fresh('nocells', SHOT_HOUR); this._startDay('deaf'); }
    if (stage === S_COMPARE) {
      this._case = 'nocells';
      // both days before any injection: the pair the slide asks the learner to
      // compare is 0 against 96, and giving both the shot first left the no-cells
      // card reading a residual 12 while its own body panel said "zero"
      this._runs.nocells = this._fresh('nocells');
      this._runs.deaf = this._fresh('deaf');
    }
    if (stage === S_YEARS) {
      this._case = 'nocells';
      this._runs.nocells = this._fresh('nocells', SHOT_HOUR);
      this._runs.deaf = this._fresh('deaf', SHOT_HOUR);
      this._years.play(this._baseMean('nocells'));
    }
  }

  /** Begin a fresh day for one case, so the line draws itself as the beat opens. */
  _startDay(kind) {
    const r = new DayRun(kind);
    r.play();
    this._runs[kind] = r;
    this._done.delete(`read:${kind}`);
  }

  /** A day that has already run, with the injection at the given hour if asked. */
  _fresh(kind, shotHour = null) {
    const r = new DayRun(kind);
    r.play(shotHour);
    r.finish();
    return r;
  }

  _mean(run) {
    return run.trace.reduce((s, p) => s + p[1], 0) / Math.max(1, run.trace.length);
  }

  /** The mean of a day with no injection in it: what the ten years start from. */
  _baseMean(kind) {
    const key = `mean:${kind}`;
    if (this._meanCache?.key !== key) this._meanCache = { key, v: this._mean(this._fresh(kind)) };
    return this._meanCache.v;
  }

  // -- the controls -----------------------------------------------------------------

  isControlHidden(id) {
    if (isWhatIf(this.stage)) return this.stage === S_OPEN;
    if (this.stage === S_OPEN) return true;
    if (id === 'sabotage') return this.stage !== S_NOCELLS && this.stage !== S_DEAF;
    if (id === 'years') return this.stage !== S_YEARS;
    if (id === 'inject') return this.stage < S_COMPARE;
    return false;
  }

  isControlDisabled() { return this.busy(); }

  getControlValue(id) {
    if (id === 'sabotage') return this._sabotage;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sabotage' && CASES[value]) {
      this._sabotage = value;
      this._case = value;
      this._dialled = true;
      this._done = new Set();
      this._startDay(value);
    } else if (id === 'runday') {
      this._case = this._sabotage;
      this._startDay(this._case);
    } else if (id === 'inject') {
      this._shoot(this._case);
    } else if (id === 'years') {
      this._years.play(this._baseMean(this._case));
      this._done = new Set();
      this._verdictAt = -1;
    }
    this._popAge = 0;
    this.requestUiUpdate?.();
  }

  /** Give the current case its injection, and run the rest of the day again. */
  _shoot(kind) {
    const fresh = new DayRun(kind);
    fresh.play(SHOT_HOUR);
    fresh.finish();
    this._runs[kind] = fresh;
    this._case = kind;
  }

  _shootAll() {
    const keep = this._case;
    for (const k of ['nocells', 'deaf']) this._shoot(k);
    this._case = keep;
  }

  // -- the frame --------------------------------------------------------------------

  update(d) {
    this._popAge += d;
    for (const k of ['nocells', 'deaf']) {
      const r = this._runs[k];
      if (r && r.moving() && r.step(d) === 'end') this._log(k);
    }
    if (this._years.moving() && this._years.step(d) === 'end') this._verdictAt = 0;
    // the verdict holds the loop open long enough for its chips, then stops at
    // a fixed value so a parked scene and a running one hold the same model
    if (this._verdictAt >= 0) this._verdictAt = Math.min(VERDICT_HOLD, this._verdictAt + d);
  }

  /** The record a doctor writes, one line per case, as its day finishes. */
  _log(kind) {
    if (this._done.has(`read:${kind}`)) return;
    this._done.add(`read:${kind}`);
  }

  busy() {
    for (const k of ['nocells', 'deaf']) if (this._runs[k]?.moving()) return true;
    if (this._years.moving()) return true;
    return this._verdictAt >= 0 && this._verdictAt < VERDICT_HOLD;
  }

  draw(ctx, c, t) {
    drawBoard(ctx, c);
    const stage = this.stage;
    const whatIf = this.beatCount === 3;
    // the engine's very first frame, drawn before the host says which slide this
    // is: the furniture only, so it cannot collide with either opening beat
    const first = this.beatCount == null;
    this._chart(ctx, c, t);
    this._body(ctx, c, t);
    if (stage === S_YEARS) this._damage(ctx, c, t);
    if (first) return;
    this._head(ctx, c, t, whatIf);
    if (stage !== S_YEARS) this._doc(ctx, c, t);
    if (whatIf && stage === W_NAILS) this._nails(ctx, c, t);
    this._foot(ctx, c, t);
    if (stage === S_OPEN && !whatIf) drawLensCard(ctx, c, { age: this.age, t, dim: true, rows: this.lensRows(c) });
  }

  /** The strip along the top: which case, and what the board is doing. */
  _head(ctx, c, t, whatIf) {
    const two = this.stage >= S_COMPARE;
    const years = this.stage === S_YEARS;
    const left = whatIf ? 'Kabir ran both'
      : years ? 'both sabotages, ten years'
        : two ? 'both sabotages, one day' : CASES[this._case].name;
    pill(ctx, c, left, 20, LAY.head, { bg: whatIf || two ? c.s5 : c[CASES[this._case].col], size: 15, align: 'left' });
    // the predict beat is where the learner is asked what the two insulin readings
    // are, so the header must not print the answer while they are still guessing
    const whatIfText = whatIf && this.stage === S_OPEN ? '' : 'zero, and high';
    pill(ctx, c, whatIf ? (whatIfText || 'both cases, one day') : years ? 'ten years in 11 s' : 'the day, in 13 s',
      660, LAY.head, { bg: c.labelMuted, size: 14, align: 'right' });
    // the what-if's opening beat asks the learner to commit before the dial
    if (whatIf && this.stage === S_OPEN) {
      pill(ctx, c, 'predict first', 344, LAY.head, { bg: c.warning, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    void t;
  }

  // -- the chart --------------------------------------------------------------------

  _chart(ctx, c, t, o = {}) {
    const box = LAY.chart;
    drawPanel(ctx, c, box, null, { col: c.s1 });
    const years = this.stage === S_YEARS;
    const span = years ? 10 : 24;
    drawChartFrame(ctx, c, {
      span,
      axis: 'blood glucose, mmol/L',
      ticks: years ? [0, 2, 4, 6, 8, 10] : [0, 6, 12, 18, 24],
    });
    if (span === 24) {
      for (const [h, name] of [[6, 'breakfast'], [12.5, 'lunch'], [16.5, 'tea'], [19.5, 'dinner']]) {
        drawMealFlag(ctx, c, h, name, span, this._atMeal(h));
      }
    }
    // the healthy day, faint, so the sabotage has something to be a sabotage of
    if (!this._healthy) this._healthy = healthyDay();
    const two = this.stage >= S_COMPARE;
    if (this.stage !== S_YEARS) {
      drawLine(ctx, c, points(this._healthy, 24, this._upTo(this._healthy)), alpha(c.labelMuted, 0.5), { w: 2.5, dash: true });
      // on the compare beat the legend of the two lines matters more than the
      // reference, and the dashed grey line is still there under both
      if (two) {
        // same order as the doctor's two columns (no cells on the left): a
        // learner matching a curve to a column should not have to reverse it
        const w = pill(ctx, c, CASES.deaf.short, LAY.plate.x1 - 8, LAY.plate.y + 16, { bg: c.s5, size: 14, align: 'right' });
        pill(ctx, c, CASES.nocells.short, w.x0 - 8, LAY.plate.y + 16, { bg: c.s1, size: 14, align: 'right' });
      } else {
        pill(ctx, c, 'the healthy day', LAY.plate.x1 - 8, LAY.plate.y + 16, { bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right' });
      }
    }
    if (this.stage === S_YEARS) {
      // both cases climb together: same route to the same damage
      for (const [k, key] of [['nocells', 's1'], ['deaf', 's5']]) {
        drawLine(ctx, c, this._yearPts(this._baseMean(k), t, key === 's1' ? 0 : 0.35), c[key], { w: 4 });
      }
      pill(ctx, c, 'both kinds, one line', LAY.plate.x1 - 8, LAY.plate.y + 16, { bg: c.s5, size: 14, align: 'right' });
      return;
    }
    // the sabotaged day being run: one line, or both on the compare beat
    const keys = two ? ['nocells', 'deaf'] : [this._case];
    for (const k of keys) {
      const run = this._runs[k];
      if (!run) continue;
      const pts = points(run, 24, this._upTo(run));
      drawLine(ctx, c, pts, c[CASES[k].col], { w: 4 });
      if (run.trace.length > 1) {
        const last = pts[pts.length - 1];
        if (last) drawHead(ctx, c, last[0], last[1], c[CASES[k].col]);
      }
      if (two && run.injected > 0) this._shotMark(ctx, c, run);
    }
  }

  /** The injection, marked on the time axis with a chip of its own. */
  _shotMark(ctx, c, run) {
    const x = plotX(SHOT_HOUR, 24);
    ctx.save();
    ctx.strokeStyle = c.s7;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x, LAY.plot.y);
    ctx.lineTo(x, LAY.plot.y1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    pill(ctx, c, 'injection', x, LAY.plot.y + 16, { bg: c.s7, size: 14 });
    leader(ctx, x, LAY.plot.y + 30, x, LAY.plot.y + 40, alpha(c.s7, 0.8));
  }

  /** The flat healthy-shaped line the two cases share, drawn for the years axis. */
  _yearPts(mean, t, bias) {
    // the mean of the day, climbing year on year until it is well out of the band
    const top = NUM.BAND[1] + Math.max(0, mean - NUM.BAND[1]) * 1.7 + bias;
    const out = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      out.push([plotX(u * 10, 10), plotY(NUM.BAND[1] + (top - NUM.BAND[1]) * (u * (2 - u)))]);
    }
    void t;
    return out;
  }

  _atMeal(h) {
    const run = this._runs[this._case];
    return !!run && run.hour > h;
  }

  /** How much of the day has been played, so the line grows with the run. */
  _upTo(run) { return run.done ? 1 : Math.max(0.02, run.hour / 24); }

  // -- the body: the gland, the message, the cell -------------------------------------

  _body(ctx, c, t) {
    const box = LAY.body;
    const run = this._runs[this._case];
    const k = CASES[this._case];
    const gone = k.gone;
    const two = this.stage >= S_COMPARE;
    const ins = run ? run.ins : 0;
    // the panel reads the run's own number, not a fixed word: once this case
    // has been injected there really is insulin in its blood, and a hardcoded
    // "zero" beside the doctor's card's reading was two numbers for one case
    const shown = run && run.done ? run.read() : null;
    drawBodyPanel(ctx, c, box, {
      t, col: c[k.col], gone, hear: k.hear,
      making: gone ? 0 : Math.min(1, (ins || 40) / 70),
      ins: two ? 0 : ins,
      title: two ? (this.stage === S_YEARS ? 'the same fault, ten years on' : 'case 1: the injection works') : 'where it fails',
      insLabel: shown ? `insulin in blood: ${shown.insText}` : (gone ? 'insulin in blood: zero' : 'insulin in blood: high'),
      insBg: shown ? (shown.insZero ? c.bad : shown.insHigh ? c.warning : c.good) : (gone ? c.bad : c.warning),
    });
  }

  // -- the doctor card: the four readouts ----------------------------------------------

  _doc(ctx, c, t) {
    const box = LAY.doc;
    const setup = this.beatCount === 3 && this.stage === S_OPEN;
    if (setup) { drawPanel(ctx, c, box, null, { col: c.warning }); this._predict(ctx, c, t); return; }
    const two = this.stage >= S_COMPARE;
    drawPanel(ctx, c, box, "what the doctor reads", { col: c.s2 });
    if (two) this._docPair(ctx, c, t);
    else this._docOne(ctx, c, t);
  }

  _docOne(ctx, c, t) {
    const run = this._runs[this._case];
    const done = !!run?.done;
    const rd = done ? run.read() : null;
    const kind = CASES[this._case];
    const none = 'reading';
    const rows = [
      { label: 'blood glucose', icon: drawMeter, bg: rd ? (rd.high ? c.bad : c.good) : c.labelMuted, value: rd ? rd.top.toFixed(1) : none },
      { label: 'urine', icon: drawDip, bg: rd ? (rd.urine ? c.s2 : c.good) : c.labelMuted, value: rd ? (rd.urine ? 'sugar' : 'none') : none },
      { label: 'thirst', icon: drawGlass, bg: rd ? (rd.thirst ? c.warning : c.good) : c.labelMuted, value: rd ? (rd.thirst ? 'all day' : 'none') : none },
      { label: 'insulin in blood', icon: drawVial, bg: rd ? (rd.insZero ? c.bad : rd.insHigh ? c.warning : c.good) : c.labelMuted, value: rd ? rd.insText : none },
    ];
    const y0 = LAY.doc.y + 48;
    rows.forEach((r, i) => {
      const y = y0 + i * 31;
      const icon = (g, col, x, yy, s) => {
        if (r.label === 'blood glucose') drawMeter(g, col, x, yy, s, { high: rd?.high });
        else if (r.label === 'urine') drawDip(g, col, x, yy, s, { sugar: rd?.urine });
        else if (r.label === 'thirst') drawGlass(g, col, x, yy, s, { level: rd?.thirst ? 0.25 : 0.9 });
        else drawVial(g, col, x, yy, s, { level: Math.min(1, (rd?.ins ?? 0) / NUM.INS_HI) });
      };
      readoutRow(ctx, c, { x: LAY.doc.x + 18, y, w: LAY.doc.w - 36 }, { ...r, icon });
    });
    if (this.stage >= S_COMPARE) return;
    const q = popAt(this._popAge, 0.1);
    if (q) {
      const txt = !rd ? 'the day is still running'
        : rd.insZero ? 'no insulin made'
          : rd.insHigh ? 'insulin is high'
            : 'insulin in the normal range';
      pill(ctx, c, txt, LAY.doc.x + LAY.doc.w / 2, LAY.doc.y + LAY.doc.h - 14, {
        bg: !rd ? c.accent : rd.insZero ? c.bad : rd.insHigh ? c.warning : c.good, size: 15, ...q,
      });
    }
    void t; void kind;
  }

  /** Both cases, side by side: the same line, the opposite insulin. */
  _docPair(ctx, c, t) {
    const a = this._runs.nocells?.read();
    const b = this._runs.deaf?.read();
    [['nocells', COL.nocells], ['deaf', COL.deaf]].forEach(([key, x]) => {
      pill(ctx, c, CASES[key].short, x, LAY.doc.y + 46, { bg: c[CASES[key].col], size: 14 });
    });
    const rows = [
      { label: 'glucose', a: a ? a.top.toFixed(1) : '-', b: b ? b.top.toFixed(1) : '-', same: true },
      { label: 'urine', a: a ? (a.urine ? 'sugar' : 'none') : '-', b: b ? (b.urine ? 'sugar' : 'none') : '-', same: true },
      { label: 'thirst', a: a ? (a.thirst ? 'all day' : 'none') : '-', b: b ? (b.thirst ? 'all day' : 'none') : '-', same: true },
      { label: 'insulin', a: a ? a.insText : '-', b: b ? b.insText : '-', same: false },
    ];
    const y0 = LAY.doc.y + 76;
    rows.forEach((r, i) => {
      const y = y0 + i * 30;
      pill(ctx, c, r.label, LAY.doc.x + 16, y, {
        bg: mix(c.labelMuted, c.bgSurface, 0.25), size: 14, align: 'left',
      });
      const ca = r.same ? c.good : (a?.insZero ? c.bad : c.warning);
      const cb = r.same ? c.good : (b?.insHigh ? c.warning : c.bad);
      pill(ctx, c, r.a, COL.nocells + 20, y, { bg: ca, size: 15 });
      pill(ctx, c, r.b, COL.deaf + 20, y, { bg: cb, size: 15 });
    });
    void t;
  }

  // -- the ten years -----------------------------------------------------------------

  _damage(ctx, c, t) {
    const box = LAY.doc;
    drawPanel(ctx, c, box, 'ten years, either way', { col: c.bad });
    const y0 = LAY.doc.y + 44;
    const k = this._years.years / 10;
    ORGANS.forEach((o, i) => {
      const y = y0 + i * 35;
      const d = this._years.damage[o.key] * k;
      drawOrgan(ctx, c, box.x + 26, y, 14, { kind: o.key, damage: d, col: o.col });
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = font(c, 700, 14);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(o.name, box.x + 46, y);
      damageBar(ctx, c, box.x + 116, y, 108, d, { text: d > DAMAGED_AT ? 'damaged' : d > 0.2 ? 'wearing' : 'intact' });
    });
    const q = popAt(this._popAge, 0.3);
    if (q) pill(ctx, c, 'one route, four places', box.x + box.w / 2, box.y + box.h - 14, { bg: c.bad, size: 15, ...q });
    void t;
  }

  /** The instruction chips along the bottom, which is what the learner does now. */
  _foot(ctx, c, t) {
    const y = H - 18;
    const stage = this.stage;
    if (stage === S_NOCELLS || stage === S_DEAF) {
      const running = this._runs[this._case]?.moving();
      if (running) { pill(ctx, c, 'the day is running', 340, y, { bg: c.accent, size: 15 }); return; }
      if (!this._done.has(`read:${this._case}`)) {
        pill(ctx, c, 'run the day, then read the four', 340, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      pill(ctx, c, 'four readings, one day', 340, y, { bg: c.s3, size: 15 });
      return;
    }
    if (stage === S_COMPARE) {
      const a = this._runs.nocells?.injected ?? 0, b = this._runs.deaf?.injected ?? 0;
      if (!a || !b) { pill(ctx, c, 'inject insulin into each', 340, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) }); return; }
      pill(ctx, c, 'one line fell, one did not', 340, y, { bg: c.s5, size: 15 });
      return;
    }
    if (stage === W_RUN) {
      // the one what-if beat that asks for the injection had no chip at all, so
      // the learner was told to act only by the prose beside the canvas
      const done = this._dialled && !!this._runs[this._case]?.injected;
      pill(ctx, c, done ? `${CASES[this._case].short}: injected` : `inject into ${CASES[this._case].short}, then the other`,
        340, y, { bg: done ? c.s5 : c.accent, size: 15, ...(done ? {} : { scale: 1 + 0.05 * Math.sin(t * 5) }) });
      return;
    }
    if (stage === S_YEARS) {
      if (this._years.moving()) { pill(ctx, c, 'ten years passing', 340, y, { bg: c.accent, size: 15 }); return; }
      pill(ctx, c, 'sugar too high, year on year', 340, y, { bg: c.bad, size: 15 });
    }
  }

  // -- the Lens card -----------------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y, tt) => {
          g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(tt * 6) * 9, y + Math.sin(tt * 6) * 9);
          g.moveTo(x, y); g.lineTo(x + Math.cos(tt * 0.5) * 5, y + Math.sin(tt * 0.5) * 5);
          g.strokeStyle = c.bgDeep; g.lineWidth = 2.5; g.lineCap = 'round'; g.stroke();
        },
        text: 'one day runs in 13 s', sub: 'a day is 24 hours',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fillStyle = c.meat; g.fill();
          for (let i = 0; i < 3; i++) {
            g.beginPath(); g.arc(x - 4 + i * 4, y, 2.4, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          }
        },
        text: 'the pancreas is drawn', sub: 'its insulin cells are the small ones',
      },
      {
        icon: (g, x, y) => { rr(g, x - 11, y - 13, 22, 26, 5); g.fillStyle = c.s1; g.fill(); },
        text: 'body and blood are labelled', sub: 'the units are the ones a meter reads',
      },
      {
        icon: (g, x, y) => {
          g.save(); g.translate(x, y); g.rotate(-0.5);
          rr(g, -3, -13, 6, 26, 3); g.fillStyle = c.bgSurface; g.fill();
          rr(g, -3, -2, 6, 11, 2); g.fillStyle = c.s2; g.fill();
          g.restore();
        },
        text: 'ten years run in 11 s',
        sub: 'the injection is the dial you turn',
      },
    ];
  }

  // -- the what-if: the same board, asked from the other side --------------------------

  /** The what-if's forced prediction: two cards, and the dial stays hidden. */
  _predict(ctx, c, t) {
    PREDICT.forEach((p, i) => {
      const y = LAY.doc.y + 40 + i * 68;
      pill(ctx, c, p.q, LAY.doc.x + 16, y, { bg: c[p.col], size: 14, align: 'left' });
      [p.a, p.b].forEach((txt, k) => {
        const on = this._pick[i] === k;
        pill(ctx, c, txt, LAY.doc.x + 16 + k * 152, y + 30, {
          bg: on ? c.accent : mix(c.labelMuted, c.bgSurface, 0.25), size: 14, align: 'left',
        });
      });
    });
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'in each case?', LAY.doc.x + LAY.doc.w / 2, LAY.doc.y + 172, {
      bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5), ...q,
    });
  }

  /** The two takeaway chips, and the learner's picks marked. */
  _nails(ctx, c, t) {
    const a = this._runs.nocells?.read();
    const b = this._runs.deaf?.read();
    const right = PREDICT.reduce((s, p, i) => s + (this._pick[i] === p.real ? 1 : 0), 0);
    const made = PREDICT.filter((_, i) => this._pick[i] >= 0).length;
    const q = popAt(this.age, 0.2);
    if (q) {
      const chips = [['a missing message', c.s5], ['a missing receiver', c.s4], ['same sign, two diseases', c.s3]];
      ctx.font = font(c, 800, 15);
      const total = chips.reduce((w, [txt]) => w + ctx.measureText(txt).width + 24 + 10, -10);
      let px = W / 2 - total / 2;
      for (const [txt, bg] of chips) px += pill(ctx, c, txt, px, H - 18, { bg, size: 15, align: 'left', ...q }).w + 10;
    }
    pill(ctx, c, made === 0 ? 'no prediction made' : `picks: ${right} of ${made} right`, 344, LAY.head, {
      bg: made === 0 ? c.warning : right === made ? c.good : c.warning, size: 14, align: 'right',
    });
    void t; void a; void b;
  }

  // -- tapping the prediction cards ----------------------------------------------------

  pointerUp(p) {
    if (this.stage !== S_OPEN || this.beatCount !== 3) return;
    PREDICT.forEach((pred, i) => {
      const y = LAY.doc.y + 70 + i * 68;
      [0, 1].forEach((k) => {
        const bx = LAY.doc.x + 16 + k * 152;
        if (p.x >= bx && p.x <= bx + 140 && p.y >= y - 14 && p.y <= y + 14) {
          this._pick[i] = this._pick[i] === k ? -1 : k;
          this.requestUiUpdate?.();
        }
      });
    });
  }
}
