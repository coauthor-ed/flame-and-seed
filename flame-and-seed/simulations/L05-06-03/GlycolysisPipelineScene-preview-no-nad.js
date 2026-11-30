/**
 * GlycolysisPipelineScene-preview-no-nad - blk-l05-06-03-s05 (what-if). Kabir
 * wants to empty the buckets now, before the run needs them. The dial sets the
 * NAD+ to zero; the run gets as far as the step that fills a bucket and waits
 * there. What happens after that is tomorrow's lesson, so the scene stops there
 * and says so.
 *
 * Beats (three STEP ids, splitSteps() counts 3):
 *   0 setup  - Kabir at the bucket rack, and the question "which step stops?".
 *              Every control is hidden until the learner has made a prediction,
 *              so the dial cannot be turned blind.
 *   1 run    - the dial: NAD+ set to zero ON or OFF, and Run it. With the
 *              buckets gone the run reaches the wheel that fills one and waits.
 *   2 nails  - the jam stays on screen; two takeaway chips pop: tomorrow, and the
 *              batter on the counter.
 *
 * Canvas: the pipeline, the buckets carried off the rack, and the piece that
 * waits at a wheel. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, leader } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Pipeline, STEPS, ROOM, TILL_REST, RAIL_Y, POCKET_D, wheelX,
  drawRoom, drawTrack, drawSugar, drawPiece, drawBowl, drawTill, drawRack,
  drawReading, drawPanel, popScale, tagK, wheelStates, wheelSpin,
} from './GlycolysisKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const TILL = { x: 16, y: 316, w: 180, h: 84 };
const RACK = { x: 208, y: 316, w: 196, h: 84 };
const TALLY = { x: 416, y: 316, w: 248, h: 196 };
const GUESSES = [1, 3, 6, 10];
const guessX = (i) => 88 + i * 168;

export class GlycolysisPipelineScenePreviewNoNad extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if in which the NAD+ buckets can be set to zero before the run. On the setup beat the learner first ' +
    'picks which of the ten steps they think will stop, and the dial stays hidden until they have. With the ' +
    'buckets taken away a glucose is still tagged at the first two steps and still splits in two, and then the ' +
    'two three-carbon pieces wait at the wheel that fills a bucket, because there is no empty bucket left to fill. ' +
    'What happens next is held back for tomorrow, and the last beat says so beside a bowl of idli batter.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'NAD+ set to zero: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'NAD+ set to zero: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run it' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._pick = null;
    this._dialled = false;
    this._jamAge = -1;
    this._pipe = new Pipeline();
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    this._pick = null;
    this._dialled = stage !== S_SETUP;
    this._jamAge = -1;
    this.mode = stage === S_SETUP ? 'on' : 'on';
    this._load();
    // the run beat waits for the learner: the dial and Run it stay live. The nails
    // beat opens on the jam, so that one plays itself.
    if (stage === S_NAILS) this._pipe.go();
    this.requestUiUpdate?.();
  }

  /** The buckets are gone on the ON side of the dial, and present on the OFF side. */
  _load() {
    this._pipe.reset({ supply: 1, till: TILL_REST, rackGone: this.mode === 'on' });
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;
    if (id === 'run') return this.stage !== S_RUN;
    return false;
  }
  isControlDisabled() { return this._pipe.busy; }
  getControlValue(id) { return id === 'on' || id === 'off' ? this.mode : undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._load();
      this._pipe.go();
    } else if (id === 'run') {
      this._load();
      this._pipe.go();
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer: the prediction has to be made before the dial appears -------------

  pointerUp(p) {
    if (this.stage !== S_SETUP || this._pick || p.y < 430 || p.y > 486) return;
    for (let i = 0; i < GUESSES.length; i++) {
      if (Math.abs(p.x - guessX(i)) < 62) { this._pick = GUESSES[i]; this.requestUiUpdate?.(); return; }
    }
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    if (this._jamAge >= 0) this._jamAge += d;
    const was = this._pipe.phase;
    this._pipe.step(d);
    if (was !== 'jam' && this._pipe.phase === 'jam') {
      this._jamAge = 0;
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._pipe.busy; }

  // -- Draw -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawRoom(ctx, c, ROOM, { t });
    pill(ctx, c, 'cytosol: the open water', ROOM.x + 18, 78, { bg: c.s1, size: 14, align: 'left' });
    this._track(ctx, c, t);
    drawShelf(ctx, c, 12, 668, 308);
    if (this.stage === S_SETUP) this._setup(ctx, c, t);
    else this._cabinet(ctx, c, t);
  }

  _track(ctx, c, t) {
    const k = this._pipe;
    const jam = k.phase === 'jam';
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'the buckets are still here', 400, 78, { bg: c.s1, size: 15 });
      drawTrack(ctx, c, { states: wheelStates(k), spin: wheelSpin(k, t) });
      drawSugar(ctx, c, wheelX(0) + POCKET_D, RAIL_Y, 15, { tags: 0, pop: [1, 1] });
      return;
    }
    const n = k.phase === 'idle' ? 1 : k.live;
    const say = jam ? 'it waits here' : k.phase === 'done' ? 'all ten steps done'
      : `step ${n} of 10 \u00b7 ${STEPS[n - 1]}`;
    pill(ctx, c, say, 400, 78, {
      bg: jam ? c.bad : c.accent, size: 15,
      ...(jam ? popScale(this._jamAge < 0 ? 0 : this._jamAge) ?? {} : {}),
    });
    drawTrack(ctx, c, { states: wheelStates(k), spin: wheelSpin(k, t) });
    const u = k.phase === 'run' ? k.u : 1;
    const x = wheelX(n - 1) + POCKET_D - (1 - u) * 34;
    const pop = k.mol.split ? [1, tagK(k.t, k.at.fill)] : [tagK(k.t, k.at.spend0), tagK(k.t, k.at.spend1)];
    if (k.mol.split) {
      drawPiece(ctx, c, x, RAIL_Y - 17, 12, { col: c.s1, tags: k.mol.tags, pop, up: k.mol.done });
      drawPiece(ctx, c, x, RAIL_Y + 17, 12, { col: c.s4, tags: k.mol.tags, pop, up: k.mol.done });
    } else {
      drawSugar(ctx, c, x, RAIL_Y, 15, { tags: k.mol.tags ?? 0, pop });
    }
    if (jam) leader(ctx, 380, 94, x + 8, RAIL_Y - 26, c.bad, 0.8);
  }

  // Setup: Kabir with the buckets, and a prediction to make first.
  _setup(ctx, c, t) {
    drawPanel(ctx, c, { x: 16, y: 198, w: 380, h: 110 }, "Kabir's plan", c.s5);
    drawKabir(ctx, c, 86, 306, 0.4, 'proud', t);
    pill(ctx, c, 'empty the buckets', 250, 228, { bg: c.s5, size: 15 });
    pill(ctx, c, 'now, before the run', 250, 258, { bg: c.labelMuted, size: 14 });
    drawBowl(ctx, c, 580, 232, 1, t);
    pill(ctx, c, 'the kitchen', 580, 272, { bg: c.mold, size: 14 });
    drawTill(ctx, c, TILL, { count: TILL_REST, shown: TILL_REST, t });
    drawRack(ctx, c, RACK, { empty: 4, full: 0, shown: 0, t, gone: false });
    pill(ctx, c, this._pick ? `your answer: step ${this._pick}` : 'predict: which step stops?', 340, 424,
      { bg: this._pick ? c.good : c.warning, size: 15, scale: this._pick ? 1 : 1 + 0.05 * Math.sin(t * 5) });
    GUESSES.forEach((n, i) => {
      pill(ctx, c, `step ${n}`, guessX(i), 464, { bg: this._pick === n ? c.good : c.labelMuted, size: 15 });
    });
    pill(ctx, c, this._pick ? 'now turn the dial' : 'pick a step to unlock the dial', 340, 498,
      { bg: this._pick ? c.accent : c.labelMuted, size: 14 });
  }

  // Run and nails: the till, the rack, and the tally of what happened.
  _cabinet(ctx, c, t) {
    const k = this._pipe;
    const gone = this.mode === 'on';
    drawTill(ctx, c, TILL, { count: k.till, shown: k.shown.till, t, spendAt: k.at.spend1 });
    drawRack(ctx, c, RACK, {
      empty: k.empty, full: k.full, shown: k.shown.full, t, fillAt: k.at.fill, gone,
    });
    drawPanel(ctx, c, TALLY, gone ? 'buckets gone' : 'buckets in place', gone ? c.bad : c.good);
    const rows = [
      ['coins spent', k.shown.spent, c.warning],
      ['coins earned', k.shown.earned, c.good],
      ['pyruvate out', k.shown.pyr, c.s4],
    ];
    rows.forEach(([label, v, col], i) => {
      const y = TALLY.y + 52 + i * 30;
      pill(ctx, c, label, TALLY.x + 14, y, { bg: c.s5, size: 14, align: 'left' });
      pill(ctx, c, String(v), TALLY.x + TALLY.w - 14, y, { bg: v ? col : c.labelMuted, size: 15, align: 'right' });
    });
    const held = k.phase === 'jam' || this.stage === S_NAILS;
    drawReading(ctx, c, TALLY.x + 16, TALLY.y + 148, TALLY.w - 32, 38,
      held ? 'held for tomorrow' : k.phase === 'done' ? 'it ran through' : k.busy ? 'running' : 'not yet',
      held ? c.warning : k.phase === 'done' ? c.good : c.accent, { size: 20 });
    this._foot(ctx, c, t);
  }

  _foot(ctx, c, t) {
    const k = this._pipe;
    if (this.stage === S_NAILS) {
      drawBowl(ctx, c, 74, 456, 0.9, t);
      pill(ctx, c, 'tomorrow', 206, 426, { bg: c.warning, size: 15, ...(popScale(this._jamAge < 0 ? 0 : this._jamAge) ?? {}) });
      pill(ctx, c, 'the batter on the counter', 258, 468,
        { bg: c.mold, size: 15, ...(popScale(this._jamAge < 0 ? 0 : this._jamAge, 0.6) ?? {}) });
      return;
    }
    if (k.busy) { pill(ctx, c, 'running', 210, 498, { bg: c.accent, size: 15 }); return; }
    if (k.phase === 'jam') {
      pill(ctx, c, 'held for tomorrow', 210, 498, { bg: c.warning, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (k.phase === 'done') {
      pill(ctx, c, 'real cells: the buckets are there', 210, 498, { bg: c.good, size: 15 });
      return;
    }
    pill(ctx, c, this._dialled ? 'run it again' : 'turn the dial, then run', 210, 498,
      { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
