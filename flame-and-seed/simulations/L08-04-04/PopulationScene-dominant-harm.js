/**
 * PopulationScene-dominant-harm - blk-l08-04-04-s05 (what-if). Kabir's world
 * where the sickle allele is dominant: one copy is enough to sicken, so every
 * carrier is exposed, and the allele that hides for generations in ours is gone
 * in four. The recessive run is drawn beside it as the reference the setup beat
 * gives away. Both dial positions carry malaria; only dominance moves.
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 setup - the population at 30 per cent, malaria present, and the question
 *              the slide asks first. Every control is hidden, so the prediction
 *              has to be committed before the dial appears; three canvas chips
 *              take the prediction.
 *   1 run   - the sickle allele: recessive OFF / dominant ON dial. Turning it
 *              runs ten generations in that world. The carriers go grey-eyed,
 *              and the trace falls off the bottom of the plot in four.
 *   2 nails - the result held, and the three labels that nail it.
 *
 * Canvas: children sicken and die, a trace dives or creeps. Labels are chips
 * only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawCard, pill, popAt, font, mix } from '../shared/StoryKit.js';
import {
  Population, traceTo, gensTo, childDeaths, pct, P0, drawBoard, drawMosquito, drawBigNumber, drawDeathBar, drawFreqGraph, drawMark,
} from './PopulationKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const RUN_GENS = 10;
const RUN_SECS = 3.4;
const COHORTS = 5;
const BOARD = { x: 14, y: 56, w: 300, h: 320, cols: 6, rows: 5 };
const DEATHS = { x: 24, y1: 312, y2: 344 };
const GRAPH = { x: 328, y: 56, w: 338, h: 320 };
const PLOT = { x: 366, y: 106, w: 284, h: 194 };
const BENCH = { x: 14, y: 388, w: 652, h: 118 };

/** The three predictions, as canvas chips the learner can tap on the setup beat. */
const PICKS = [
  { key: 'up', tag: 'it rises', right: false },
  { key: 'flat', tag: 'it holds', right: false },
  { key: 'down', tag: 'it falls', right: true },
];
const PICK_X = [230, 340, 450];

const NAILS = [
  { text: 'one copy: exposed', col: 's6' },
  { text: 'one copy: hidden', col: 's1' },
  { text: 'the carrier decides', col: 's5' },
];

export class PopulationSceneDominantHarm extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A population at 30 per cent sickle allele with malaria present, and a dial that makes the allele dominant. ' +
    'Predict whether its frequency rises, holds or falls, then turn the dial. Recessive: after ten generations it ' +
    'has only slipped from 30 to 15 per cent, and it would take about 1 100 generations, with no malaria, to reach ' +
    '0.1 per cent; with malaria it holds near 12 per cent instead. ' +
    'Dominant: every carrier is ill, and the allele is gone in four generations, with malaria present or not. ' +
    'The two runs are drawn side by side, and your prediction is marked against the result.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Sickle allele: recessive', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Sickle allele: dominant', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._pick = null;
    this._dialled = false;
    this._doneAt = -1;
    this._judgedAt = -1;
    this._pop = new Population({
      region: 'malaria', dominant: false, p: P0, n: BOARD.cols * BOARD.rows,
      gens: RUN_GENS, secs: RUN_SECS, cohorts: COHORTS, seed: 11,
    });
  }

  // -- World -------------------------------------------------------------------------

  _reset() {
    this._pop.reset({
      region: 'malaria', dominant: this.mode === 'on', p: P0,
      n: BOARD.cols * BOARD.rows, gens: RUN_GENS, secs: RUN_SECS, cohorts: COHORTS, seed: 11,
    });
  }

  /** Ten generations in this world, played out at once so a beat reached
   *  directly still shows the result instead of an empty board. */
  _settled() {
    this._reset();
    this._pop.run();
    let guard = 0;
    while (this._pop.busy && guard++ < 4000) this._pop.step(0.05);
    this._dialled = true;
  }

  enter(stage) {
    this._doneAt = -1;
    this._judgedAt = -1;
    if (stage === S_NAILS) this._settled();
    else this._reset();
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._pop.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._doneAt = -1;
      this._judgedAt = -1;
      this._reset();
      this._dialled = true;
      this._pop.run();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_SETUP || this._pick) return;
    if (p.y < BENCH.y + 46 || p.y > BENCH.y + 82) return;
    for (let i = 0; i < PICKS.length; i++) {
      if (Math.abs(p.x - PICK_X[i]) < 52) {
        this._pick = PICKS[i].key;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Frame -------------------------------------------------------------------------

  update(d) {
    if (this._doneAt > 0 && this._doneAt < 1.8) this._doneAt += d;
    if (this._judgedAt > 0 && this._judgedAt < 2) this._judgedAt += d;
    const ended = this._pop.step(d);
    if (ended === 'done') {
      this._doneAt = 0.0001;
      this.celebrate(GRAPH.x + GRAPH.w / 2, PLOT.y + PLOT.h * 0.45, 24);
      this.requestUiUpdate?.();
    }
    if (this._pick && this._judgedAt < 0 && this._doneAt > 0.7) {
      this._judgedAt = 0.0001;
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._pop.busy; }

  // -- Draw --------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const dominant = this.mode === 'on';
    pill(ctx, c, '30 per cent sickle allele', 16, 28, { bg: c.s1, size: 14, align: 'left' });
    pill(ctx, c, dominant ? 'one copy is the disease' : 'two copies are the disease', W - 16, 28, {
      bg: dominant ? c.s6 : c.s1, size: 14, align: 'right',
    });
    this._drawBoard(ctx, c, t);
    this._drawGraph(ctx, c, t, dominant);
    this._drawBench(ctx, c, t, dominant);
  }

  _drawBoard(ctx, c, t) {
    drawCard(ctx, c, BOARD.x, BOARD.y, BOARD.w, BOARD.h);
    pill(ctx, c, 'this generation', BOARD.x + 16, BOARD.y + 22, { bg: c.s2, size: 15, align: 'left' });
    const gen = this._pop.busy
      ? `gen ${Math.min(RUN_GENS, Math.ceil(this._pop.gensF))} / ${RUN_GENS}`
      : this._pop.ran ? `${RUN_GENS} done` : 'not started';
    pill(ctx, c, gen, BOARD.x + BOARD.w - 16, BOARD.y + 22, { bg: c.labelMuted, size: 14, align: 'right' });
    drawBoard(ctx, c, BOARD.x + 16, BOARD.y + 36, BOARD.w - 32, 180, {
      cols: BOARD.cols, rows: BOARD.rows, cohort: this._pop.cohort, u: this._pop.cohortU, t,
    });
    const d = childDeaths(this._pop.p, 'malaria', this.mode === 'on');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText('child deaths per 1000', DEATHS.x, BOARD.y + 238);
    drawDeathBar(ctx, c, DEATHS.x, DEATHS.y1, 108, 14, d.malaria, 900, c.s6, 'malaria');
    drawDeathBar(ctx, c, DEATHS.x, DEATHS.y2, 108, 14, d.sickle, 900, c.s4, 'sickle');
    drawMosquito(ctx, c, GRAPH.x + 176 + Math.sin(t * 0.9) * 5, GRAPH.y + 24, 1, t, { alpha: 0.95 });
  }

  _drawGraph(ctx, c, t, dominant) {
    drawCard(ctx, c, GRAPH.x, GRAPH.y, GRAPH.w, GRAPH.h);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText('allele frequency', GRAPH.x + 16, GRAPH.y + 22);
    const rec = traceTo(P0, 'malaria', false, RUN_GENS);
    const series = [{ pts: rec, col: c.s1, ghost: true }];
    if (this._dialled || this._pop.ran) {
      series.push({ pts: this._pop.trace, col: dominant ? c.s6 : c.s5, now: this._pop.gensF });
    }
    drawBigNumber(ctx, c, GRAPH.x + GRAPH.w - 16, GRAPH.y + 22, pct(this._pop.p, 1), {
      bg: dominant ? c.s6 : c.accent, px: 24,
    });
    drawFreqGraph(ctx, c, { ...PLOT, xMax: RUN_GENS, yMax: 0.32, series, mark: null });
    ctx.textAlign = 'left';
    ctx.fillText('generations', PLOT.x, PLOT.y + PLOT.h + 24);
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then read it', PLOT.x + PLOT.w / 2, PLOT.y + PLOT.h - 34, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }

  _drawBench(ctx, c, t, dominant) {
    drawCard(ctx, c, BENCH.x, BENCH.y, BENCH.w, BENCH.h);
    if (this.stage === S_SETUP) return this._drawSetup(ctx, c, t);
    if (this.stage === S_NAILS) return this._drawNails(ctx, c, t, dominant);
    // the run beat: what the run showed, and what the prediction was worth
    const end = this._pop.trace[this._pop.trace.length - 1];
    // with malaria the recessive never falls far: it settles near 12 per cent,
    // so the generation count only means anything in the made-dominant world
    const gone = dominant ? gensTo(P0, 'malaria', true, 0.001) : 0;
    const q = this._doneAt > 0 ? popAt(this._doneAt, 0) : null;
    const rows = !this._dialled
      ? [['starts at 30 per cent', 's1', 16], ['malaria is present', 's5', 14]]
      : dominant
        ? [[`gone in ${gone} generations`, 's6', 16], ['the same with no malaria', 'labelMuted', 14]]
        : [[`recessive: still ${pct(end, 0)}`, 's1', 16], ['it settles near 12 per cent', 'labelMuted', 14]];
    let x = BENCH.x + 20;
    for (const [tag, col, size] of rows) {
      x += pill(ctx, c, tag, x, BENCH.y + 28, {
        bg: c[col], size, align: 'left', ...(q || {}),
      }).w + 10;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.fillText(dominant ? 'no carriers left to hide in' : 'it rides inside the carriers', BENCH.x + 20, BENCH.y + 78);
    if (this._pick) {
      const right = PICKS.find((p) => p.key === this._pick).right;
      const my = BENCH.x + BENCH.w - 20;
      ctx.textAlign = 'right';
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 15);
      ctx.fillText(`your pick: ${PICKS.find((p) => p.key === this._pick).tag}`, my - 26, BENCH.y + 78);
      drawMark(ctx, c, my - 9, BENCH.y + 78, 13, right, right ? c.good : c.bad);
    }
  }

  _drawSetup(ctx, c, t) {
    const q = popAt(this.age, 0.3);
    if (q) {
      pill(ctx, c, 'predict: rise, hold or fall?', BENCH.x + BENCH.w / 2, BENCH.y + 28, {
        bg: this._pick ? c.labelMuted : c.warning, size: 16,
        ...q, scale: this._pick ? 1 : 1 + 0.05 * Math.sin(t * 5),
      });
    }
    PICKS.forEach((pk, i) => {
      const on = this._pick === pk.key;
      const pq = on ? popAt(this.age, 0) : null;
      pill(ctx, c, pk.tag, PICK_X[i], BENCH.y + 76, on
        ? { bg: c.accent, size: 17, ...(pq || {}) }
        : { bg: mix(c.bgSurface, c.label, 0.18), ink: c.label, size: 17 });
    });
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.fillText('with no malaria it lasts eleven hundred', BENCH.x + BENCH.w / 2, BENCH.y + 100);
  }

  _drawNails(ctx, c, t, dominant) {
    let x = BENCH.x + 20;
    NAILS.forEach((n, i) => {
      const q = popAt(this.age, 0.2 + i * 0.35);
      if (!q) return;
      x += pill(ctx, c, n.text, x, BENCH.y + 30, { bg: c[n.col], size: 16, align: 'left', ...q }).w + 12;
    });
    const gone = gensTo(P0, 'malaria', true, 0.001);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.fillText(dominant
      ? `one copy exposed: ${gone} generations to 0.1 per cent`
      : 'one copy hidden: with malaria it holds near 12 per cent',
    BENCH.x + 20, BENCH.y + 80);
  }
}
