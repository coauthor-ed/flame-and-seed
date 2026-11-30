/**
 * RearrangeScene-copper-in-iron - blk-l03-01-03-s05 (what-if). Kabir's ladder:
 * a copper nail in iron sulphate (nothing) against an iron nail in copper
 * sulphate (pink in a minute). Turn the dial to flip the ladder of metals and
 * watch what a ladder that runs both ways would do to the first beaker.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - both beakers, the ladder already written out, and the question:
 *             does copper push iron out? Every control is hidden, because the
 *             learner has to commit to a prediction first.
 *   1 run   - the dial. OFF is the ladder as measured: the run does nothing at
 *             all and the Tug-of-War readout says why. ON turns the ladder
 *             over: copper gives its electrons up, the pale green solution
 *             turns blue and the nail greys. The real result is flagged.
 *   2 nails - back in the measured world: displacement runs one way only, and
 *             the direction is set by pull. The dial stays live.
 *
 * Canvas: the solution turning, the crust growing on the nail and the ladder
 * turning over are the three motions that carry the argument. Labels are chips
 * only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, mix, alpha } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAY, elCol, NailRun, drawBeakerCol, drawNail, drawLadder, drawTug, solIron, solCopper, solTurn,
} from './RearrangeKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const FLIP_S = 0.45;
const MORPH_S = 0.4;

export class RearrangeSceneCopperInIron extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two beakers on a bench. A copper nail in iron sulphate: nothing happens, the nail stays copper-coloured and ' +
    'the solution stays pale green. An iron nail in copper sulphate: the nail turns pink in a minute. The metals ' +
    'ladder reads magnesium, zinc, iron, copper, strongest giver of electrons at the top, with copper at +0.34 ' +
    'volts and iron at -0.44. With the dial off, the run in the first beaker does nothing at all and the Tug-of-War ' +
    'readout shows copper holding its electrons harder than iron does. With the dial on, the ladder is flipped: ' +
    'copper gives its electrons up, the pale green solution turns blue and grey iron crusts the nail - which is ' +
    'the opposite of what was measured. Displacement runs one way only, and the direction is set by pull.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Metals ladder as measured: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Metals ladder flipped: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Put the nails in' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new NailRun();
    this.mode = 'off';
    this._k = 0;               // ladder flip progress, 0 as measured
    this._kw = 0;
    this._dialled = false;
    this._seen = { off: false, on: false };
    this._ageRun = -1;         // seconds since the last run finished
    this._ageFlip = -1;        // seconds since the dial last moved
    this._ageFound = -1;       // seconds since the nails beat saw both worlds
  }

  get _flipped() { return this.mode === 'on'; }

  enter(stage) {
    if (stage === S_SETUP) {
      this.mode = 'off';
      this._k = 0;
      this._kw = 0;
      this._dialled = false;
      this._run.reset();
      this._ageRun = -1;
    }
    // The nails are the real world's evidence, so a learner who never touched
    // the dial arrives on the ladder as measured.
    if (stage === S_NAILS && this._flipped) {
      this.mode = 'off';
      this._kw = 0;
      this._run.reset();
      this._ageRun = -1;
    }
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._run.busy || this._k !== this._kw; }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      if (this.mode === id) return;
      this.mode = id;
      this._dialled = true;
      this._kw = id === 'on' ? 1 : 0;
      this._ageFlip = 0;
      this._seen[id] = true;
      this._run.reset();
      this._ageRun = -1;
    } else if (id === 'run') {
      this._run.run(this._flipped);
      this._ageRun = -1;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._k !== this._kw) {
      const step = d / FLIP_S;
      this._k = Math.abs(this._kw - this._k) <= step ? this._kw : this._k + Math.sign(this._kw - this._k) * step;
    }
    if (this._ageFlip >= 0) this._ageFlip += d;
    if (this._run.step(d) === 'done') this._ageRun = 0;
    if (this._ageRun >= 0) this._ageRun += d;
    if (this._ageFound < 0 && this.stage === S_NAILS && this._seen.off && this._seen.on) {
      this._ageFound = 0;
      this.celebrate(340, 210, 30);
    }
    if (this._ageFound >= 0) this._ageFound += d;
  }

  busy() { return this._run.busy || this._k !== this._kw; }

  // -- draw -------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, this._flipped ? "the ladder, flipped" : 'the ladder, as measured', 20, 26,
      { bg: this._flipped ? c.warning : c.good, size: 15, align: 'left' });
    drawShelf(ctx, c, 16, 664, 286);
    this._drawBeaker(ctx, c, t, 0);
    this._drawBeaker(ctx, c, t, 1);
    drawKabir(ctx, c, 630, 88, 0.36, this._flipped ? 'oops' : 'think', t);
    pill(ctx, c, 'Kabir', 630, 106, { bg: c.flame, size: 14 });
    drawLadder(ctx, c, this._k);
    drawTug(ctx, c, this._k, t);
    this._drawTop(ctx, c, t);
  }

  /** Beaker 0 is the test (copper nail, iron sulphate); beaker 1 is the given. */
  _drawBeaker(ctx, c, t, i) {
    const cx = LAY.beaker.xs[i];
    const test = i === 0;
    const run = test ? this._run : null;
    const liq = test ? solTurn(c, run.turn) : solCopper(c);
    drawBeakerCol(ctx, c, cx, LAY.beaker.y, LAY.beaker.w, LAY.beaker.h, liq, 0.62);
    if (test) {
      for (const [fx, up, f] of run.bubbles()) {
        const bx = cx - 52 + fx * 104;
        const by = LAY.beaker.y - 14 - up * 82;
        ctx.beginPath();
        ctx.arc(bx, by, 3.4 + 2.4 * Math.sin(f * 6), 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.glass, 0.85);
        ctx.fill();
      }
    }
    const nailCol = test ? elCol(c, 'Cu') : mix(c.labelMuted, c.bgSurface, 0.15);
    const coat = test ? run.coat : 1;
    drawNail(ctx, c, cx, 152, nailCol, coat, elCol(c, test ? 'Fe' : 'Cu'), t, { len: 96, lean: test ? 0.16 : -0.16 });
    const nameY = 310, colY = 336;
    pill(ctx, c, test ? 'copper nail' : 'iron nail', cx, nameY, { bg: test ? elCol(c, 'Cu') : c.labelMuted, size: 15 });
    const turned = test && this._run.turn > 0.5;
    pill(ctx, c, turned ? 'blue, iron on the nail' : test ? 'pale green' : 'blue', cx, colY,
      { bg: turned ? c.s1 : test ? c.s3 : c.s1, size: 14 });
  }

  _drawTop(ctx, c, t) {
    const y = 60;
    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'predict: does copper push iron out?', 340, y, { bg: c.warning, size: 15, ...p });
      return;
    }
    if (this.stage === S_NAILS) {
      const p = this._ageFound >= 0 ? popAt(this._ageFound, MORPH_S) : null;
      pill(ctx, c, p ? 'Mg \u00b7 Zn \u00b7 Fe \u00b7 Cu' : 'one way only: the pull decides', 340, y,
        { bg: p ? c.accent : c.good, size: 15, ...(p ?? {}) });
      return;
    }
    // The run beat.
    if (this._run.busy) {
      pill(ctx, c, this._flipped ? 'the flipped world reacts' : 'waiting...', 340, y,
        { bg: this._flipped ? c.warning : c.labelMuted, size: 15 });
      return;
    }
    if (this._run.done && this._ageRun >= 0) {
      if (this._flipped) {
        pill(ctx, c, 'the nail greys, the liquid turns blue', 340, y, { bg: c.warning, size: 15 });
        const p = popAt(this._ageRun, 0.3);
        if (p) pill(ctx, c, 'real: nothing happens', 340, 92, { bg: c.bad, size: 15, ...p });
      } else {
        pill(ctx, c, 'nothing happens', 340, y, { bg: c.good, size: 15 });
        pill(ctx, c, 'run it again', 340, 92, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then run', 340, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    pill(ctx, c, 'run the beakers', 340, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
