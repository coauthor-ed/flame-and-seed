/**
 * DaniellCellScene-no-bridge - blk-l03-09-03-s06 (what-if). Kabir's bridgeless
 * cell: the paper strip is out from the start, so the liquid in each beaker is
 * stranded. The learner predicts whether the lamp lights at all, then turns the
 * dial between the bridgeless world and the real one, where the strip goes back
 * and the cell runs for hours.
 *
 * Beats (splitSteps() counts 3, STEP ids setup / run / nails):
 *   0 Setup  - the cell with the bridge out and the lamp dark. Controls hidden.
 *              The learner taps a prediction chip: does the lamp light at all?
 *   1 Run    - the salt-bridge dial. OUT: a flicker for a fraction of a second,
 *              then nothing; the left beaker goes slightly positive, the right
 *              slightly negative, and the charge stops. IN: the strip goes back
 *              and the cell runs. The prediction is marked against the run.
 *   2 Nails  - the loop: electrons one way in the wire, ions the other way in
 *              the liquid. The dial stays live.
 *
 * Canvas: the flicker, the drifting ions and the electrons in the wire are all
 * continuous motion, so canvas. Chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall } from '../shared/StoryKit.js';
import { arrow } from '../shared/HillKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Cell, LAY, BRIDGELESS_C, RUN, drawCell, drawCellCard, cellRows, drawMark, fmtC,
} from './DaniellCellKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const PICK_Y = { yes: 424, no: 496 };     // the two prediction chips, on the bench front
const PICK_MARK = { yes: 292, no: 312 };
const PICK_X = 203;

export class DaniellCellSceneNoBridge extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy() - only the runs move
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A Daniell cell with the salt bridge taken out. The two beakers are cut away, and the ions in each are ' +
    'stranded on their own side. Before anything runs, choose whether the lamp will light at all. Turn the dial ' +
    'and the bridgeless cell flickers for a fraction of a second and dies: a tiny charge separates, the left ' +
    'beaker goes slightly positive, the right slightly negative, and no more charge moves. Put the bridge back ' +
    'and the cell runs and the lamp stays lit. A circuit is a loop: electrons go one way in the wire, ions the ' +
    'other way in the liquid, and a living wall does the same job with channels.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Salt bridge: OUT', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Salt bridge: IN', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the cell' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new Cell();
    this._ph = 0;
    this.mode = 'off';
    this._dialled = false;
    this._pick = null;
    this._pickAge = -1;
    this._verdictAge = -1;
    this._bOut = 1;
    this._ran = null;         // 'out' | 'in' once a run has finished
    this._cheered = false;
  }

  // -- Beats ---------------------------------------------------------------------------

  enter(stage) {
    this._cell.reset();
    this._ph = 0;
    this._verdictAge = -1;
    this._pickAge = -1;
    this._cheered = false;
    if (stage === S_SETUP) {
      // Kabir's world: the strip is already out and the cell is already dead.
      this.mode = 'off';
      this._dialled = false;
      this._pick = null;
      this._ran = null;
      this._cell.bridge = false;
      this._cell.sep = 1;
      this._cell.brQ = BRIDGELESS_C;
      this._cell.glow = 0;
      this._cell.flash = 0;
      this._cell.hold();
      this._bOut = 1;
    } else if (stage === S_RUN) {
      this.mode = 'off';
      this._dialled = false;
      this._ran = null;
      this._cell.bridge = false;
      this._cell.sep = 1;
      this._cell.brQ = BRIDGELESS_C;
      this._cell.glow = 0;
      this._cell.flash = 0;
      this._cell.hold();
      this._bOut = 1;
    } else {
      this.mode = 'on';
      this._cell.putBridge();
      this._bOut = 0;
    }
  }

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled(id) {
    return id === 'run' && (this._cell.running || this._cell.settling);
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._ran = null;
      this._verdictAge = -1;
      this._runWorld();
    } else if (id === 'run') {
      if (!this._dialled) return;      // the learner turns the dial first
      this._runWorld();
    }
    this.requestUiUpdate?.();
  }

  _runWorld() {
    this._ran = null;
    if (this.mode === 'on') {
      this._cell.putBridge();
      this._bOut = 0;
      this._cell.run(RUN.minute.cellS, RUN.minute.play);
      this._ran = 'in';
    } else {
      this._cell.bridge = false;
      this._cell.sep = 0;
      this._cell.brQ = 0;
      this._cell.flash = 1;
      this._cell.glow = 1;
      this._bOut = 1;
      this._ran = 'out';
    }
    this._verdictAge = 0;
  }

  // -- Pointer: the prediction chips ----------------------------------------------------

  pointerUp(p) {
    if (this.stage !== S_SETUP || this._pick) return;
    for (const id of ['yes', 'no']) {
      const w = 200;                       // generous: the chip is a tap target, not a hair
      if (Math.abs(p.x - PICK_X) < w / 2 && Math.abs(p.y - PICK_Y[id]) < 18) {
        this._pick = id;
        this._pickAge = 0;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Model ----------------------------------------------------------------------------

  busy() {
    if (this._cell.running || this._cell.settling) return true;
    if (Math.abs(this._bOut - (this._cell.bridge ? 0 : 1)) > 0.002) return true;
    if (this._pickAge >= 0 && this._pickAge < 1.4) return true;
    if (this._verdictAge >= 0 && this._verdictAge < 1.6) return true;
    return false;
  }

  update(d) {
    const cell = this._cell;
    if (cell.running) this._ph += d;
    cell.step(d);
    if (this._ran && !cell.running && !cell.settling && this._verdictAge >= 0 && this._verdictAge < 1.6) {
      this._verdictAge = 1.6;
    }
    const bt = cell.bridge ? 0 : 1;
    if (Math.abs(this._bOut - bt) > 0.002) {
      this._bOut += Math.sign(bt - this._bOut) * Math.min(Math.abs(bt - this._bOut), d / 0.5);
    }
    if (this._pickAge >= 0) this._pickAge += d;
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this.stage === S_NAILS && !this._cheered) {
      this._cheered = true;
      this.celebrate(LAY.col.x + LAY.col.w / 2, 300, 24);
    }
  }

  // -- Draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawCell(ctx, c, {
      cell: this._cell, t, ph: this._ph, out: this._bOut,
      labels: this.stage !== S_SETUP,
    });
    pill(ctx, c, this.stage === S_NAILS ? 'a circuit is a loop' : 'no salt bridge', 20, 28,
      { bg: c.labelMuted, size: 14, align: 'left' });
    if (this.stage === S_SETUP) this._setup(ctx, c, t);
    else if (this.stage === S_RUN) this._run(ctx, c, t);
    else this._nails(ctx, c, t);
  }

  _card(ctx, c, title) {
    const col = LAY.col;
    return drawCellCard(ctx, c, col.x, LAY.cardY, col.w, cellRows(this._cell, c), { title });
  }

  // Setup: Kabir's world, and the prediction the learner has to commit to.
  _setup(ctx, c, t) {
    this._card(ctx, c, 'the cell');
    drawKabir(ctx, c, 600, 396, 0.6, 'think', t);
    pill(ctx, c, 'Kabir', 600, 320, { bg: c.s4, size: 14 });
    pill(ctx, c, 'must be a loop', 600, 262, { bg: c.labelMuted, size: 15 });
    const p = popAt(this.age, 0.3);
    if (p) pill(ctx, c, 'predict: does it light at all?', 530, 214,
      { bg: c.warning, size: 14, ...p });
    for (const id of ['yes', 'no']) {
      const on = this._pick === id;
      pill(ctx, c, id === 'yes' ? 'yes, it lights' : 'no, it stays dark', PICK_X, PICK_Y[id], {
        bg: on ? (id === 'yes' ? c.s3 : c.warning) : c.labelMuted, size: 15,
        scale: this._pick ? 1 : 1 + 0.04 * Math.sin(t * 5),
      });
      if (on) drawMark(ctx, c, PICK_MARK[id], PICK_Y[id], true);
    }
  }

  // Run: the dial, then the run, then the mark on the prediction.
  _run(ctx, c, t) {
    const cell = this._cell;
    this._card(ctx, c, 'the cell');
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 530, 300, { bg: c.accent, size: 15, ...pulse });
      pill(ctx, c, 'bridge out now', 530, 340, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (!this._ran) {
      pill(ctx, c, this.mode === 'on' ? 'bridge in: run it again' : 'bridge out: run it again', 530, 300,
        { bg: c.accent, size: 15, ...pulse });
      return;
    }
    if (this._ran === 'in') {
      const p = popAt(this._verdictAge, 0.1);
      if (p) pill(ctx, c, 'the lamp stays lit', 530, 300, { bg: c.good, size: 15, ...p });
      pill(ctx, c, `${fmtC(cell.charge)} and still going`, 530, 340, { bg: c.s1, size: 15 });
      this._mark(ctx, c, 250);
    } else {
      const p = popAt(this._verdictAge, 0.1);
      if (p) pill(ctx, c, 'a flicker, then dark', 530, 300, { bg: c.bad, size: 15, ...p });
      pill(ctx, c, 'a fraction of a second', 530, 340, { bg: c.labelMuted, size: 15 });
      pill(ctx, c, 'a tiny charge, then none', 530, 378, { bg: c.warning, size: 14 });
      this._mark(ctx, c, 250);
    }
  }

  /**
   * The learner's prediction, marked against the world they were asked about. The
   * setup beat is the bridgeless cell, so "no, it stays dark" is the right answer
   * there, and it stays right when the dial is turned: dialling the bridge back
   * does not make a correct prediction wrong.
   */
  _mark(ctx, c, y) {
    if (!this._pick) return;
    const ok = this._pick === 'no';
    pill(ctx, c, `you said: ${this._pick === 'yes' ? 'it lights' : 'it stays dark'}`,
      LAY.col.x + LAY.col.w / 2, y, { bg: c.labelMuted, size: 14 });
    drawMark(ctx, c, LAY.col.x + LAY.col.w - 16, y, ok);
  }

  // Nails: the loop.
  _nails(ctx, c, t) {
    this._card(ctx, c, 'the cell');
    // One arrow each way: electrons up the wire, ions back across the bridge.
    arrow(ctx, 56, 208, 56, 146, c.s1, 4);
    arrow(ctx, 240, 290, 168, 290, c.s2, 4);
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    pill(ctx, c, 'electrons: one way, in the wire', 530, 300, { bg: c.s1, size: 15 });
    pill(ctx, c, 'ions: the other way', 530, 340, { bg: c.s2, size: 15 });
    pill(ctx, c, 'a wall does it with channels', 530, 380, { bg: c.water, size: 15 });
    if (!this._dialled) pill(ctx, c, 'the dial is still yours', 530, 462, { bg: c.accent, size: 14, ...pulse });
  }
}
