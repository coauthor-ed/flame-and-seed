/**
 * BuildABodyScene-no-nerve-net - blk-l07-05-03-s05 (what-if). Kabir lifts the
 * nerve net out of the gut wall. The muscle layers are still there and they
 * still contract, but nothing times them: the meal is pushed backward as often
 * as forward, and the sim's animal bloats and starves with a full gut.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup - the net lifted out and held beside the wall, the meal already
 *             sloshing. "does food still move?" and the controls hidden, so the
 *             learner has to commit before the dial appears.
 *   1 run   - the Nerve net OFF / ON dial. OFF: the muscle contracts at random,
 *             the food goes both ways and never gets to the end. ON: the same
 *             muscle, the same seed, the squeezes in order and the meal through.
 *   2 nails - the result stays; "muscle alone is force", "nerves make it a
 *             direction" and "a small brain of its own" pop in.
 *
 * Canvas: random contractions firing all over an untimed wall, a meal walking
 * forward and back, an animal's belly filling. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt } from '../shared/StoryKit.js';
import { alpha } from '../shared/StoryKit.js';
import {
  GutWall, MEAL_G, NUTRIENTS, colNerve,
  drawBench, drawGutWall, drawAnimal, drawReadouts, drawLog, chipRow,
} from './GutKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const STEP_SETUP = 0, STEP_RUN = 1, STEP_NAILS = 2;
/** How long confetti and the verdict chips keep the loop awake after a run. */
const TAIL_S = 1.6;

export class BuildABodySceneNoNerveNet extends StoryScene {
  static CONTINUOUS = false;        // every run is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The gut wall with its nerve net lifted out. Turn the dial: with the net off, the two muscle layers still ' +
    'contract but at random with no timing, so the meal is pushed backward as often as forward, sits in loops and ' +
    'nothing reaches the end; the sim\'s animal bloats and starves with a full gut. With the net on, the same ' +
    'muscle fires its squeezes in order and the meal goes straight through. Muscle alone is force; nerves make ' +
    'it a direction, and the gut\'s own nerve net is a small brain of its own.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Nerve net: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Nerve net: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the meal' },
  ];

  constructor(container, config) {
    super(container, config);
    this._wall = this._setupBeat0();
    this._log = [];
    this._dialled = false;
    this._doneAt = -1;
    this._fedAt = -1;
    this.mode = 'on';
  }

  lensRows(c) { return []; }

  // -- setup ---------------------------------------------------------------------

  enter(stage) {
    this._log = [];
    this._doneAt = -1;
    this._fedAt = -1;
    if (stage === S_SETUP) {
      this._wall = this._setupBeat0();
      this._log = ['nerve net lifted out'];
    } else {
      this._dialled = true;
      // The nails beat keeps whatever was last run beside the takeaway chips.
      // Reached directly, it plays that run out without animating it, so the
      // beat is never an empty stage.
      if (stage === S_NAILS && this._wall.t >= 0) this._finish();
      else this._build();
    }
    this.requestUiUpdate?.();
  }

  /** Play the current run out without animating it, and log the result. */
  _finish() {
    const w = this._wall;
    w.run();
    for (let i = 0; i < 600 && !w.done; i++) w.step(1 / 60);
    this._doneAt = 0;
    this._log = [`meal in, nerve net ${this.mode === 'on' ? 'in' : 'out'}`,
      `reached the end: ${w.timed ? 'yes' : 'no'}`, `nutrients out: ${w.crossed} of ${NUTRIENTS}`];
    if (w.timed) this._fedAt = 0;
  }

  /** The wall the setup beat shows: muscle in, nerve net out. */
  _setupBeat0() {
    const w = new GutWall();
    for (const k of ['lining', 'connective', 'muscle']) w.place(k);
    return w;
  }

  /** A wall with the net in it, or out of it, and the run at the ready. */
  _build() {
    this._wall = new GutWall();
    for (const k of ['lining', 'connective', 'muscle']) this._wall.place(k);
    if (this.mode === 'on') this._wall.place('nerve');
    this._doneAt = -1;
    this._fedAt = -1;
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) { return this.stage === STEP_SETUP; }
  isControlDisabled() { return this._wall.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._build();
      this._log = [id === 'on' ? 'nerve net back in' : 'nerve net out'];
    } else if (id === 'run') {
      this._wall.run();
      this._log = ['meal in, nerve net ' + (this.mode === 'on' ? 'in' : 'out')];
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === STEP_SETUP) {
      // a tap on the lifted net puts it back, which is what Kabir does
      if (p.x > 500 && p.x < 664 && p.y > 96 && p.y < 190) {
        this.mode = 'on';
        this._dialled = true;
        this._build();
        this._log = ['nerve net back in'];
        this.requestUiUpdate?.();
      }
      return;
    }
    if (!this._wall.busy && p.y > 60 && p.y < 360) {
      this.onControlChange('run');
    }
  }

  // -- frame --------------------------------------------------------------------

  update(d) {
    if (this._doneAt >= 0) this._doneAt = Math.min(TAIL_S, this._doneAt + d);
    if (this._fedAt >= 0) this._fedAt = Math.min(TAIL_S, this._fedAt + d);
    if (!this._wall.busy) return;
    if (this._wall.step(d) !== 'done') return;
    const w = this._wall;
    this._doneAt = 0;
    this._log.push(`reached the end: ${w.timed ? 'yes' : 'no'}`);
    this._log.push(`nutrients out: ${w.crossed} of ${NUTRIENTS}`);
    if (w.timed) {
      this._fedAt = 0;
      this.celebrate(248, 250);
    }
    this.requestUiUpdate?.();
  }

  busy() {
    if (this._fedAt >= 0) return this._fedAt < TAIL_S;
    if (this._doneAt >= 0) return this._doneAt < TAIL_S;
    return this._wall.busy;
  }

  // -- draw ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const setup = this.stage === STEP_SETUP;
    const off = this.mode === 'off';
    drawGutWall(ctx, c, this._wall, { t, dim: off ? 'nerve' : null, pulses: off });
    if (setup) this._drawNetInHand(ctx, c, t);
    this._drawHeader(ctx, c, t, setup, off);
    drawReadouts(ctx, c, this._wall);
    drawLog(ctx, c, this._log, 'nothing yet', 104);
    drawAnimal(ctx, c, 36, 348, 150, 132, {
      t, mood: this._fedAt >= 0 ? 'happy' : off ? 'sad' : 'ok',
      bloat: off ? 0.5 + 0.4 * clamp(this._wall.bolus, 0, 1) : 0.2,
    });
    if (setup) this._drawPredict(ctx, c, t);
    else this._drawResult(ctx, c, t, off);
  }

  _drawHeader(ctx, c, t, setup, off) {
    pill(ctx, c, setup ? 'Kabir\'s world' : off ? 'no nerve net' : 'nerve net in', 16, 30,
      { bg: off ? c.warning : c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, `${MEAL_G} g meal`, 664, 30, { bg: c.labelMuted, size: 14, align: 'right' });
    if (!setup) {
      pill(ctx, c, off ? 'OFF' : 'ON', 664, 66, { bg: off ? c.bad : c.good, size: 15, align: 'right' });
    }
  }

  /** The net, held out of the wall beside Kabir's animal, with its own tag. */
  _drawNetInHand(ctx, c, t) {
    const x = 300, y = 382;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.16 + 0.05 * Math.sin(t * 1.4));
    ctx.translate(-x, -y);
    drawNervePiece(ctx, c, x - 58, y - 28, 116, 56);
    ctx.restore();
    pill(ctx, c, 'nerve net', x, y + 54, { bg: colNerve(c), size: 15 });
  }

  _drawPredict(ctx, c, t) {
    const q = popAt(this.age, 0.5);
    if (q) pill(ctx, c, 'does food still move?', 300, 470, { bg: c.warning, size: 16, ...q });
  }

  _drawResult(ctx, c, t, off) {
    if (this._wall.busy) {
      pill(ctx, c, off ? 'no timing at all' : 'the squeezes are in order', 300, 400, { bg: c.accent, size: 15 });
      return;
    }
    if (!this._wall.done) {
      const txt = this._dialled ? 'run the meal' : 'turn the dial, then run';
      pill(ctx, c, txt, 300, 400, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    // Two chained rows under the wall: what the run showed, then the nails.
    const age = off ? this._doneAt : this._fedAt;
    const shown = off
      ? [['as often backward', c.bad, 0.2], ['bloated, full gut', c.warning, 0.7]]
      : [['the meal went through', c.good, 0.2]];
    const nails = off
      ? [['muscle alone is force', c.accent, 1.2], ['nerves: a direction', c.accent, 1.6]]
      : [['a small brain of its own', c.accent, 0.8], ['digestion runs itself', c.accent, 1.2]];
    chipRow(ctx, c, shown.map(([text, bg, at]) => ({ text, bg, pop: popAt(age, at) ?? {} })), 196, 440, { size: 15, gap: 8 });
    if (this.stage === STEP_NAILS) {
      chipRow(ctx, c, nails.map(([text, bg, at]) => ({ text, bg, pop: popAt(age, at) ?? {} })), 196, 474, { size: 15, gap: 8 });
    }
  }
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** The nerve net as a held object: a strip of the same net the wall draws. */
function drawNervePiece(ctx, c, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = c.bgSurface;
  ctx.strokeStyle = colNerve(c);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = alpha(colNerve(c), 0.7);
  ctx.lineWidth = 2;
  const n = 4;
  for (let i = 0; i < n; i++) {
    const px = x + 16 + ((w - 32) * i) / (n - 1);
    ctx.beginPath();
    ctx.moveTo(px, y + 6);
    ctx.lineTo(px + (i % 2 ? 6 : -6), y + h - 6);
    ctx.stroke();
  }
  ctx.restore();
  const body = [];
  for (let i = 0; i < n; i++) body.push(x + 16 + ((w - 32) * i) / (n - 1));
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.arc(body[i], y + h / 2, 5, 0, Math.PI * 2);
    ctx.fillStyle = colNerve(c);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(body[i] - 1.5, y + h / 2 - 1.5, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.label, 0.8);
    ctx.fill();
  }
}
