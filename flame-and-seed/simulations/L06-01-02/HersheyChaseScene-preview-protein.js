/**
 * HersheyChaseScene-preview-protein - blk-l06-01-02-s05 (what-if). The
 * protein-tape world, previewed: a virus whose protein coat carries the
 * instructions and whose DNA is only packing. The slide opens on Kabir wanting
 * to run that world, so the setup beat IS that world: the card reads "the tape
 * is the coat" and the dial is locked on ON, and the learner has to say where
 * the sulphur glow would end up there before anything moves. Then the dial
 * comes free and the same two-label run happens with the parts swapped - the
 * coat is the tape, so the coat goes in, and the glow lands in the pellet
 * instead of the liquid. OFF is the real world, where it goes back to the
 * liquid. The sim refuses to go any further: the tape needs its own words, and
 * the whole rerun waits for the end of the module.
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 setup - Kabir at the bench, the locked dial on the protein-tape world,
 *              and the question: where would the sulphur glow end up? Three
 *              chips to commit with, and no controls at all.
 *   1 run   - the dial, live. ON is the protein-tape world and the glow is in
 *              the pellet; OFF is the real world and the glow is in the liquid.
 *              Turning it runs the whole infect-blend-spin sequence.
 *   2 nails - the result stays, the dial is still live, and two chips say what
 *              the swap means. Then the holding chip.
 *
 * Canvas: the tape going down the tail, the coats coming off and the pellet
 * dropping are the motion; every label is a chip, the why is in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawCard, font } from '../shared/StoryKit.js';
import { drawBench } from '../L05-01-04/GrowCellKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Chase, S_LAB, drawRun, drawPips, drawDial, labelCol, mark,
} from './HersheyKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/** What the learner can say the sulphur glow would do in that world. */
const PICKS = [
  { key: 'liquid', text: 'in the liquid' },
  { key: 'pellet', text: 'in the pellet' },
  { key: 'both', text: 'in both' },
];

const STAGE = { x: 18, y: 78, w: 330, h: 300 };
const DIAL = { x: 588, y: 168, r: 48 };
const CARD = { x: 500, y: 262, w: 168, h: 112 };
const SHELF = 452;
const ASK_Y = 402;
const PICK_Y = 436;
const ROW_CX = 340;                    // the middle of the canvas, where the row hangs
const PICK_SIZE = 15;                  // the chip font size pill() lays out
const POOL = 0.8;

export class HersheyChaseScenePreviewProtein extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A preview of the protein-tape world. The dial starts locked on that world, and stays locked until the learner ' +
    'says where the sulphur glow would end up in it: in the liquid, in the pellet, or in both. With the protein ' +
    'is the tape, the coat is what goes in and the DNA is left outside, so after blending and spinning the glow ' +
    'is in the pellet. Turned off, the real world, the tape is the DNA: the coat stays on the cell, blending knocks ' +
    'the coats into the liquid, and after spinning the glow is in the liquid with only a little in the pellet. The ' +
    'sim holds the rest of the preview, because the tape needs its own words first.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Protein is the tape: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Protein is the tape: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._app = new Chase();
    this._pick = null;
    this._pickedAt = 0;
    this._pickBoxes = null;             // the chip boxes as last drawn
    this._dialled = false;
    this._pop = -1;
    this._seen = false;
  }

  enter(stage) {
    // The slide asks for the prediction in the protein-tape world, so the setup
    // beat has to be that world: the card and the drawing both say the coat is
    // the tape, and the locked dial is the one that says it. The prediction the
    // learner committed to there stays with them, and the run beat opens on the
    // same world, so the dial is only ever turned by the learner.
    this._app.reset({ label: S_LAB, world: 'protein', phase: 'grown' });
    this.mode = 'on';
    this._dialled = false;
    this._pop = -1;
    this._seen = false;
    if (stage === S_NAILS) {
      // The nails beat opens on the protein-tape world's result, already run.
      this._app.reset({ label: S_LAB, world: 'protein', phase: 'idle', result: 'pellet' });
      this._dialled = true;
      this._pop = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled() { return this._app.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id !== 'off' && id !== 'on') return;
    this.mode = id;
    this._dialled = true;
    const world = id === 'on' ? 'protein' : 'real';
    this._app.reset({ label: S_LAB, world, phase: 'grown' });
    this._app.run();
    this._pop = -1;
    this._seen = false;
    this.requestUiUpdate?.();
  }

  /** On the setup beat a tap on one of the three chips commits the prediction. */
  pointerUp(p) {
    if (this.stage === S_SETUP) {
      const hit = this._pickAt(p);
      if (hit) { this._pick = hit; this._pickedAt = this.clock; this.requestUiUpdate?.(); }
      return;
    }
    if (p.x < STAGE.x + STAGE.w && p.y < SHELF - 8 && !this._app.busy && this._app.phase !== 'run') {
      this.onControlChange(this.mode);
    }
  }

  /**
   * The prediction chips, laid out as one centred row. This is the only place
   * their boxes are worked out, and it measures each label the way pill() does,
   * so what is hit-tested is exactly what is drawn.
   */
  _pickLayout(ctx, c) {
    const gap = 12;
    const widths = PICKS.map((pick) => {
      ctx.save();
      ctx.font = font(c, 800, PICK_SIZE);
      const w = ctx.measureText(pick.text).width + 24;
      ctx.restore();
      return w;
    });
    const total = widths.reduce((a, w) => a + w + gap, -gap);
    let x = ROW_CX - total / 2;
    return PICKS.map((pick, i) => {
      const box = { key: pick.key, x0: x, x1: x + widths[i] };
      x += widths[i] + gap;
      return box;
    });
  }

  _pickAt(p) {
    if (p.y < PICK_Y - 20 || p.y > PICK_Y + 20) return null;
    const boxes = this._pickBoxes || this._pickLayout(this._ctx, this.colors);
    for (const b of boxes) {
      if (p.x >= b.x0 - 6 && p.x <= b.x1 + 6) return b.key;
    }
    return null;
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._pop >= 0 && this._pop < POOL) this._pop = Math.min(POOL, this._pop + d);
    const ended = this._app.step(d);
    if (ended === 'read') {
      this._pop = 0;
      this.requestUiUpdate?.();
    }
    // The one celebratory moment: the dial turned to the protein-tape world,
    // and the learner had already said the glow would end up in the pellet.
    if (!this._seen && this._app.result && this._pick && this._pick === this._app.result) {
      this._seen = true;
      this._pop = 0;
      this.celebrate(STAGE.x + STAGE.w / 2, 190, 32);
    }
  }

  busy() { return this._app.busy || (this._pop >= 0 && this._pop < POOL); }

  // -- Draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t, SHELF, null, { sprout: 30, book: 0 });
    if (this.stage === S_SETUP) this._setup(ctx, c, t);
    else this._result(ctx, c, t);
    this._worldCard(ctx, c);
    this._ask(ctx, c, t);
  }

  /** The setup beat: the batch, the question, and a dial that will not turn. */
  _setup(ctx, c, t) {
    drawRun(ctx, c, t, this._app, STAGE);
    drawPips(ctx, c, 100, 330, 10, { cols: 5, hot: 2, col: labelCol(c, S_LAB) });
    drawPips(ctx, c, 236, 330, 4, { cols: 2, hot: 0, col: labelCol(c, S_LAB) });
    pill(ctx, c, 'sulphur marks the coat only', STAGE.x + STAGE.w / 2, 370, { bg: c.s2, size: 14 });
    pill(ctx, c, 'radioactive S', STAGE.x + 6, 100, { bg: c.s2, size: 15, align: 'left' });
    pill(ctx, c, 'not run yet', STAGE.x + STAGE.w - 6, 100, { bg: c.labelMuted, size: 15, align: 'right' });
    drawDial(ctx, c, DIAL.x, DIAL.y, DIAL.r, 1, { locked: true });
    pill(ctx, c, 'the dial is locked', DIAL.x, DIAL.y + DIAL.r + 22, { bg: c.labelMuted, size: 14 });
    drawKabir(ctx, c, 640, 450, 0.46, this._mood(t), t);
  }

  /** The run and nails beats: the tube, the result, and the two world chips. */
  _result(ctx, c, t) {
    const a = this._app;
    drawRun(ctx, c, t, a, STAGE);
    const word = { infect: 'infecting', blend: 'blending', spin: 'spinning', read: 'reading' }[a.subName];
    pill(ctx, c, 'radioactive S', STAGE.x + 6, 100, { bg: c.s2, size: 15, align: 'left' });
    pill(ctx, c, a.phase === 'run' ? word : 'read', STAGE.x + STAGE.w - 6, 100,
      { bg: c.labelMuted, size: 15, align: 'right' });
    if (a.result) {
      const p = popAt(this._pop >= 0 ? this._pop : this.age, 0);
      pill(ctx, c, `the glow is in the ${a.result}`, STAGE.x + STAGE.w / 2, 344, { bg: c.good, size: 15, ...(p || {}) });
    }
    drawDial(ctx, c, DIAL.x, DIAL.y, DIAL.r, this.mode === 'on' ? 1 : 0, { markAt: 1 });
    drawKabir(ctx, c, 640, 450, 0.46, this._mood(t), t);
  }

  /** Which half of the virus is the tape in the world the dial is in. */
  _worldCard(ctx, c) {
    const b = CARD;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    const on = this.mode === 'on';
    pill(ctx, c, 'the tape is', b.x + b.w / 2, b.y + 24, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, on ? 'the coat' : 'the core', b.x + b.w / 2, b.y + 56, { bg: on ? c.meat : c.water, size: 15 });
    pill(ctx, c, on ? 'protein' : 'DNA', b.x + b.w / 2, b.y + 86, { bg: on ? c.warning : c.good, size: 14 });
  }

  /** The question, the prediction chips, and what to do next. */
  _ask(ctx, c, t) {
    if (this.stage === S_SETUP) {
      pill(ctx, c, this._pick ? 'locked in: where would the glow go?' : 'predict: where would the sulphur glow go?',
        340, ASK_Y, { bg: this._pick ? c.good : c.warning, size: 15, scale: this._pick ? 1 : 1 + 0.04 * Math.sin(t * 5) });
      this._pickRow(ctx, c, t, false);
      return;
    }
    const p = popAt(this._pop >= 0 ? this._pop : this.age, 0);
    if (this.stage === S_NAILS) {
      pill(ctx, c, 'the tape was the coat', 340, 372, { bg: c.warning, size: 15, ...(p || {}) });
      pill(ctx, c, 'held for two lessons', 340, ASK_Y, { bg: c.labelMuted, size: 15 });
    } else if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 340, ASK_Y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    this._pickRow(ctx, c, t, this._seen || this.stage === S_NAILS);
  }

  /** The learner's own prediction, with a tick or a cross once the run is read. */
  _pickRow(ctx, c, t, marked) {
    const boxes = this._pickLayout(ctx, c);
    this._pickBoxes = boxes;
    boxes.forEach((box, i) => {
      const pick = PICKS[i];
      const mine = this._pick === pick.key;
      const q = mine ? popAt(this.clock - this._pickedAt, 0) : null;
      pill(ctx, c, pick.text, box.x0, PICK_Y, {
        bg: mine ? c.accent : c.labelMuted, size: PICK_SIZE, align: 'left', ...(q || {}),
      });
      if (mine && marked) mark(ctx, c, box.x1 - 12, PICK_Y, this._app.result === pick.key, 10);
    });
  }

  _mood(t) {
    if (this._app.busy) return 'proud';
    if (this._pick && this._app.result && this._pick === this._app.result) return 'proud';
    if (this._app.result) return 'oops';
    return 'think';
  }
}
