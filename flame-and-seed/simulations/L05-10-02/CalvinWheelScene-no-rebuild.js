/**
 * CalvinWheelScene-no-rebuild - blk-l05-10-02-s05 (what-if). Kabir's leaf sends
 * every three-carbon piece out of the wheel instead of putting five of the six
 * back, so the pool of three acceptors runs down and the wheel stops for good.
 * Predict how many turns it makes, then turn the dial: the rebuild steps in, or
 * out.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir with the wheel and the question he is asking; every control
 *             hidden, so the learner commits before the dial appears.
 *   1 run   - the "Rebuild steps" dial and Run. OFF: three turns, both pieces
 *             leave on each, the last acceptor goes with them, the wheel is
 *             stopped, six G3P ever. ON: three turns, the rebuild, one G3P out,
 *             and it goes on.
 *   2 nails - the result stays on screen under two takeaways: a cycle is a cycle
 *             because it rebuilds its own acceptor, and most of the cycle is
 *             about going round again, not about the profit.
 *
 * Canvas: the ring turning, pieces leaving and the wheel going grey and still is
 * continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, leader } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  CalvinWheel, drawWorld, drawStrip, POCKET, BASKET, TOP, ATP_PER_TURN, NADPH_PER_TURN,
} from './CalvinWheelKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

export class CalvinWheelSceneNoRebuild extends StoryScene {
  static CONTINUOUS = false;      // every run is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s Calvin wheel with the rebuilding steps removed. Predict how many turns it makes, then turn ' +
    'the dial. With the rebuild off, every three-carbon piece is exported and no acceptor is replaced: the ' +
    'wheel makes three turns, spends its three acceptors one by one, ends with an empty pocket and a stopped ' +
    'wheel, and makes six G3P ever. With the rebuild on, three turns make one G3P and the wheel goes round ' +
    'again for as many more as you ask for. A cycle is a cycle because it rebuilds its own acceptor.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Rebuild steps: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Rebuild steps: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the wheel' },
  ];

  constructor(container, config) {
    super(container, config);
    this._wheel = new CalvinWheel({ rebuildOff: true, speed: 1.6 });
    this.mode = 'off';
    this._auto = false;
    this._doneAge = -1;
    this._dialled = false;
  }

  enter(stage) {
    // the nails beat keeps whatever the run beat left on screen
    if (stage !== S_NAILS || this._wheel.total === 0) {
      this._wheel = new CalvinWheel({ rebuildOff: this.mode === 'off', speed: 1.6 });
      if (stage === S_NAILS) this._wheel.set(3);      // what the wheel does with the rebuild out
      this._doneAge = -1;
    }
    this._auto = false;
    this.requestUiUpdate?.();
  }

  // -- controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'off' || id === 'on') return this.stage === S_SETUP;
    if (id === 'run') return this.stage === S_SETUP || this._auto || this._wheel.stopped;
    return true;
  }
  isControlDisabled(id) { return id === 'run' && this._auto; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._wheel = new CalvinWheel({ rebuildOff: id === 'off', speed: 1.6 });
      this._doneAge = -1;
    } else if (id === 'run') {
      // with the rebuild in, the wheel goes round again for another round
      if (this.mode === 'on' && this._wheel.done) this._wheel.newRound();
      this._auto = true;
      this._doneAge = -1;
    }
    this.requestUiUpdate?.();
  }

  // -- frame ------------------------------------------------------------------------

  update(d) {
    const w = this._wheel;
    w.step(d);
    if (this._auto && !w.busy) {
      if (w.canTurn) w.turn();
      else if (w.canRebuild) w.rebuild();
      else if (w.canExport) w.export();
      else this._auto = false;
    }
    if (this._auto === false && w.total > 0 && this._doneAge < 0) {
      this._doneAge = this.age;
      this.celebrate(BASKET.x, BASKET.y - 20, 28);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._wheel.busy; }

  // -- draw ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    const w = this._wheel;
    const st = this.stage;
    const stopped = w.stopped;
    drawWorld(ctx, c, t, w, {
      dim: stopped,
      mood: stopped ? 'sad' : 'ok',
      plank: st !== S_SETUP,
    });
    if (st === S_SETUP) this._setup(ctx, c, t);
    else {
      this._names(ctx, c, w);
      this._verdict(ctx, c, t, w);
    }
    if (st !== S_SETUP) this._strip(ctx, c, w);
  }

  /** Beat 0: Kabir with the wheel, and the question. No controls. */
  _setup(ctx, c, t) {
    drawKabir(ctx, c, 140, 400, 0.66, 'think', t);
    pill(ctx, c, 'export everything', 196, 300, { bg: c.s4, size: 14, align: 'left' });
    leader(ctx, 250, 300, POCKET.x + 34, POCKET.y, c.labelMuted, 0.8);
    const p = popAt(this.age, 0.4);
    if (p) pill(ctx, c, 'predict: how many turns?', W / 2, TOP, { bg: c.warning, size: 15, ...p });
    pill(ctx, c, 'nothing happens until you turn the dial', W / 2, 470, { bg: c.labelMuted, size: 14 });
  }

  _names(ctx, c, w) {
    pill(ctx, c, 'RuBisCO', 250, 106, { bg: c.s5, size: 14, align: 'right' });
    leader(ctx, 256, 106, POCKET.x - 40, POCKET.y - 4, c.labelMuted, 0.8);
    pill(ctx, c, 'ATP', 216, 150, { bg: c.s1, size: 14 });
    pill(ctx, c, 'NADPH', 464, 150, { bg: c.s4, size: 14 });
    pill(ctx, c, 'from the air', 600, 96, { bg: c.glass, size: 14, align: 'right' });
    leader(ctx, 470, 92, POCKET.x + 6, 66, c.labelMuted, 0.8);
    if (w.pieces > 0) pill(ctx, c, 'on the wheel', 340, 352, { bg: c.s3, size: 14 });
    if (this.stage !== S_NAILS) {
      pill(ctx, c, w.exported ? `G3P out: ${w.exported}` : 'G3P out: 0', BASKET.x, BASKET.y + 40, {
        bg: w.exported ? c.good : c.labelMuted, size: 14,
      });
    }
  }

  /** The one chip that says what the dial is doing, and the result of it. */
  _verdict(ctx, c, t, w) {
    const st = this.stage;
    if (st === S_NAILS) {
      const a = popAt(this.age, 0.3);
      if (a) pill(ctx, c, 'a cycle rebuilds its own acceptor', W / 2, 296, { bg: c.s5, size: 15, ...a });
      const b = popAt(this.age, 0.8);
      if (b) pill(ctx, c, 'most of the cycle is going round again', W / 2, 344, { bg: c.s3, size: 15, ...b });
      return;
    }
    if (this._auto || w.busy) {
      const name = w.ph === 'spin' ? 'the wheel turns' : w.ph === 'co2' ? '1 CO2 in'
        : w.ph === 'split' ? '6 = 3 + 3' : w.ph === 'pay' ? `${ATP_PER_TURN} ATP, ${NADPH_PER_TURN} NADPH`
          : w.ph === 'drop' ? 'every piece leaves' : w.ph === 'pick' ? 'five of six go back'
            : w.ph === 'shape' ? '15 carbons back' : w.ph === 'out' ? 'one G3P out' : 'running';
      pill(ctx, c, name, W / 2, TOP, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (w.stopped) {
      const a = popAt(this.age - this._doneAge, 0.15);
      if (a) pill(ctx, c, `${w.exported} G3P, ever`, W / 2, TOP, { bg: c.bad, size: 15, ...a });
      const b = this._doneAge >= 0 ? popAt(this.age - this._doneAge, 0.6) : null;
      if (b) pill(ctx, c, 'the wheel is stopped', W / 2, 296, { bg: c.bad, size: 15, ...b });
      return;
    }
    if (w.rebuildOff && w.exported > 0) {
      // the pool is running down, but there is still an acceptor to go round with
      const a = popAt(this.age - this._doneAge, 0.15);
      if (a) pill(ctx, c, `${w.exported} G3P so far`, W / 2, TOP, { bg: c.accent, size: 15, ...a });
      const b = this._doneAge >= 0 ? popAt(this.age - this._doneAge, 0.6) : null;
      if (b) pill(ctx, c, `${w.acceptors} acceptors still to spend`, W / 2, 296, { bg: c.warning, size: 15, ...b });
      return;
    }
    if (w.exported > 0) {
      const a = popAt(this.age - this._doneAge, 0.15);
      if (a) pill(ctx, c, `1 G3P every 3 turns`, W / 2, TOP, { bg: c.good, size: 15, ...a });
      const b = this._doneAge >= 0 ? popAt(this.age - this._doneAge, 0.6) : null;
      if (b) pill(ctx, c, 'and it goes on', W / 2, 296, { bg: c.good, size: 15, ...b });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then run', W / 2, TOP, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, 'now run the wheel', W / 2, TOP, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _strip(ctx, c, w) {
    drawStrip(ctx, c, [
      { label: 'turns made', value: w.total, col: w.stopped ? c.bad : c.label },
      { label: 'carbons in', value: w.carbonsIn(), col: c.glass },
      { label: 'on the wheel', value: w.onWheel(), col: c.label },
      { label: 'carbons out', value: w.exported * 3, col: w.exported ? c.good : c.label },
      { label: 'ATP spent', value: w.atp, col: w.atp ? c.s1 : c.label },
      { label: 'NADPH spent', value: w.nadph, col: w.nadph ? c.s4 : c.label },
    ]);
  }
}
