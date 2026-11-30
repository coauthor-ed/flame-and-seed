/**
 * BloodGroupScene-no-environment - blk-l08-04-03-s06 (what-if). Kabir's world
 * with the environment set to zero: genes alone. The chart is the same either
 * way; what changes is whether two people carrying identical genes come out the
 * same height.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the chart panel and its axis stand empty and the two questions
 *             the slide asks sit on the canvas. Every control is hidden, so the
 *             learner commits before the hundred-gene hill is drawn at all.
 *   1 run   - the environment dial. OFF: the twins land on one centimetre.
 *             ON: they scatter over a few, and the marked band is labelled as
 *             the part of height that is not inherited.
 *   2 nails - the marked band and the dial both stay live, and the two claims
 *             the slide ends on pop in under the chart.
 *
 * Canvas: the twin dots sliding apart and the chart redrawing are the motion;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  drawBench, benchCard, HeightModel, drawHeightChart, drawTwinBand, POP,
} from './BloodGroupKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const CHART = { x: 76, y: 130, w: 470, h: 150 };
const CARD = { x: 70, y: 322, w: 482, h: 146 };
const GUESS = { a: 300, b: 500 };
const ROW = { y0: 378, y1: 416, y2: 452 };
const HEADER_Y = 30;
const RESULT_Y = 490;
const HOLD_S = 2.2;                      // the band settles, and busy, this long
const N_TWINS = 12;

export class BloodGroupSceneNoEnvironment extends StoryScene {
  static CONTINUOUS = false;             // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s no-environment world. A chart of four hundred heights with a pair of identical twins marked on it, ' +
    'both carrying exactly the same genes. Predict what the chart looks like and whether two people with the same ' +
    'genes can differ, then turn the environment dial. With the environment off, a hundred genes still give a ' +
    'smooth hill, but every one of the twelve twins carrying the same genes lands on the same centimetre. Turn the ' +
    'environment on and the hill is still a hill, the same height and the same spread, but the twelve scatter over ' +
    'a few centimetres, and that scatter is the part of height that is not inherited.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Environment: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Environment: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'twins', label: 'Mark another pair of twins' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';                    // the host lights the dial button whose id matches
    this._dialled = false;
    this._pred = { chart: null, same: null };
    this._model = new HeightModel(100, true);
    this._hold = 0;
    this._landAge = -1;
    this._celebrated = false;
  }

  /**
   * setup and run both start with the world as it is; nails does NOT reset, so
   * the dial the learner turned on the run beat is still showing its result
   * when the claims come in. Landing straight on nails is still correct: the
   * chart stands, the dial is live, and the pair re-runs on demand.
   */
  enter(stage) {
    if (stage === S_SETUP) {
      this._pred = { chart: null, same: null };
      this._dialled = false;
      this._landAge = -1;
      this._celebrated = false;
    }
    this._model.set(100, this.mode === 'on').seedTwins(N_TWINS);
    this._hold = 0;
    this.requestUiUpdate?.();
  }

  // -- Controls --------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._hold > 0; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      if (this.mode === id) return;
      this.mode = id;
      this._dialled = true;
      this._model.set(100, id === 'on').seedTwins(N_TWINS);
      this._hold = HOLD_S;
      this._landAge = 0;
    } else if (id === 'twins') {
      this._model.set(100, this.mode === 'on', (this._model.seed + 977) % 99991).seedTwins(N_TWINS);
      this._hold = HOLD_S;
      this._landAge = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer: the two predictions, on the setup beat --------------------------------

  pointerUp(p) {
    if (this.stage !== S_SETUP) return;
    const inRow = (y) => Math.abs(p.y - y) < 20;
    if (inRow(ROW.y1)) {
      if (Math.abs(p.x - GUESS.a) < 90) this._pred.chart = 'hill';
      else if (Math.abs(p.x - GUESS.b) < 90) this._pred.chart = 'spikes';
      else return;
    } else if (inRow(ROW.y2)) {
      if (Math.abs(p.x - GUESS.a) < 90) this._pred.same = 'same';
      else if (Math.abs(p.x - GUESS.b) < 90) this._pred.same = 'differ';
      else return;
    } else return;
    this.requestUiUpdate?.();
  }

  // -- Model ---------------------------------------------------------------------------

  update(d) {
    if (this._hold > 0) this._hold -= d;
    if (this._landAge >= 0 && this._landAge < HOLD_S) this._landAge += d;
    // Celebrate the finding: the twins actually came apart.
    if (this._dialled && this.mode === 'on' && this._model.twinSpread > 0.8 && !this._celebrated) {
      this._celebrated = true;
      this.celebrate(CARD.x + CARD.w / 2, 400, 30);
    }
  }

  busy() { return this._hold > 0; }

  // -- Draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t, 512);
    const m = this._model;
    const setup = this.stage === S_SETUP;
    // Setup: the panel and the fixed axis stand, the bars do not. The learner
    // is being asked what shape a hundred genes make, so the hill cannot be on
    // screen while the question is, and "201 possible heights" gives it away
    // just as plainly as the bars do.
    drawHeightChart(ctx, c, setup ? { ...m, bins: m.bins.map(() => 0), maxBin: 1 } : m, CHART, {});
    // The two left chips stay put across the beats, so only the answer moves.
    pill(ctx, c, '100 genes', CHART.x - 4, CHART.y - 18, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, `${POP} people`, CHART.x + 106, CHART.y - 18, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, setup ? 'not drawn yet' : '201 possible heights', CHART.x + CHART.w + 4, CHART.y - 18,
      { bg: setup ? c.warning : c.good, size: 15, align: 'right' });

    drawKabir(ctx, c, 40, 486, 0.46, this._dialled ? 'think' : 'proud', t);
    if (setup) this._drawSetup(ctx, c, t);
    else { this._drawTwinBand(ctx, c); this._drawNails(ctx, c, t); }
  }

  /** Setup: both questions the slide asks, tap to commit, all controls hidden. */
  _drawSetup(ctx, c, t) {
    const a = popAt(this.age, 0.3) || {};
    pill(ctx, c, 'predict first', 24, HEADER_Y, { bg: c.warning, size: 16, align: 'left', ...a });
    pill(ctx, c, 'Kabir: no food, no illness', 656, HEADER_Y, { bg: c.s5, size: 15, align: 'right', ...a });
    benchCard(ctx, c, CARD, c.warning, null);
    pill(ctx, c, `one genotype, ${N_TWINS} people`, CARD.x + 6, CARD.y + 20, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, 'where do they land?', CARD.x + CARD.w - 6, CARD.y + 20,
      { bg: c.warning, size: 15, align: 'right', scale: 1 + 0.02 * Math.sin(t * 4) });
    pill(ctx, c, 'the chart:', CARD.x + 16, ROW.y1, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, 'a smooth hill', GUESS.a, ROW.y1,
      { bg: this._pred.chart === 'hill' ? c.good : c.accent, size: 15 });
    pill(ctx, c, 'three spikes', GUESS.b, ROW.y1,
      { bg: this._pred.chart === 'spikes' ? c.good : c.accent, size: 15 });
    pill(ctx, c, 'same genes:', CARD.x + 16, ROW.y2, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, 'the same height', GUESS.a, ROW.y2, { bg: this._pred.same === 'same' ? c.good : c.accent, size: 15 });
    pill(ctx, c, 'may differ', GUESS.b, ROW.y2, { bg: this._pred.same === 'differ' ? c.good : c.accent, size: 15 });
    if (this._pred.chart && this._pred.same) {
      pill(ctx, c, 'locked', CARD.x + CARD.w - 16, ROW.y2, { bg: c.good, size: 15, align: 'right' });
    }
  }

  /** Run and nails: the twelve twins, and the band between them. */
  _drawTwinBand(ctx, c) {
    const m = this._model;
    const on = this.mode === 'on';
    pill(ctx, c, 'the environment dial', 24, HEADER_Y, { bg: on ? c.s3 : c.s5, size: 15, align: 'left' });
    pill(ctx, c, on ? 'food and illness ON' : 'genes alone', 656, HEADER_Y, { bg: c.s5, size: 15, align: 'right' });
    benchCard(ctx, c, CARD, on ? c.warning : c.good, null);
    pill(ctx, c, `one genotype, ${N_TWINS} people`, CARD.x + 6, CARD.y + 20,
      { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, on ? 'Environment: ON' : 'Environment: OFF', CARD.x + CARD.w - 6, CARD.y + 20,
      { bg: on ? c.good : c.accent, size: 15, align: 'right' });
    const q = popAt(this._landAge >= 0 ? this._landAge : this.age, 0.3) || {};
    pill(ctx, c, on ? `not inherited: ${m.twinSpread.toFixed(1)} cm` : 'not inherited: 0.0 cm',
      CARD.x + CARD.w / 2, CARD.y + 44, { bg: on ? c.warning : c.good, size: 15, ...q });
    drawTwinBand(ctx, c, m, { x: CARD.x + 10, y: CARD.y + 48, w: CARD.w - 20 },
      { pop: popAt(this._landAge >= 0 ? this._landAge : this.age, 0.15) || {}, label: 'one genotype' });
  }

  _drawNails(ctx, c, t) {
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then read the band', 360, RESULT_Y,
        { bg: c.accent, size: 16, scale: 1 + 0.03 * Math.sin(t * 4) });
      return;
    }
    // Two chips, chained by measured width so neither can run off the frame.
    const q = popAt(this.age, 0.3) || {};
    const pair = this.stage === S_NAILS
      ? [['phenotype = genotype + environment', c.good, 0.6], ['no square predicts one person', c.s5, 0.9]]
      : [[this.mode === 'on' ? 'the same chart either way' : 'one height for that genotype', c.s3, 0],
        [this.mode === 'on' ? 'the band is childhood, not genes' : 'genes alone: identical', c.labelMuted, 0]];
    let px = 24;
    for (const [text, col, at] of pair) {
      const r = pill(ctx, c, text, px, RESULT_Y, { bg: col, size: 16, align: 'left', ...(at ? popAt(this.age, at) : q) });
      px += r.w + 10;
    }
  }
}
