/**
 * CalvinWheelScene-labelled - blk-l05-10-01-s03 (explain). Replays the one step
 * the learner has just built, one claim at a time: the five-carbon acceptor
 * bending in the pocket, how slow RuBisCO is beside a typical enzyme, the wheel
 * that step belongs to, the step itself counted out loud, and the carbon's score
 * as it comes off the air.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 The acceptor - five carbons, a tag on each end, and the cleft closing on
 *                     it so one of its carbons is ready for a partner. Bend it
 *                     again replays it.
 *   1 How slow     - one second of work, side by side: 3 for RuBisCO, 1000 for
 *                     a typical enzyme. Oxygen in the pocket costs a clean-up.
 *                     One more second ticks both bars on.
 *   2 The wheel    - the twelve-cog ring this step is the first turn of, drawn
 *                     from the next lesson: in, out, and the acceptor rebuilt.
 *                     Turn the wheel winds it once.
 *   3 The claim    - the whole step again, with 1 CO2 in, 5 + 1 = 6 and 6 = 3 + 3
 *                     popping in as each phase lands, and what there is so much
 *                     of. Build the step again replays it.
 *   4 The score    - the same carbon: +4 in the air, +3 on the three-carbon
 *                     piece it has landed on, one electron taken in so far, and
 *                     the +1 that NADPH is holding for it.
 *
 * Canvas: the chain bending, the bars counting, the ring turning and the two
 * pieces falling are all motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, leader, ellipse, alpha, mix } from '../shared/StoryKit.js';
import { drawEnergyBars } from '../shared/HillKit.js';
import {
  FixPocket, Fit, drawPocketWorld, drawStrip, drawO2, drawBentChain, FIX, FORMS,
} from './CalvinFixKit.js';
import {
  CalvinWheel, drawWorld, POCKET, GATE_ATP, GATE_NADPH,
} from '../L05-10-02/CalvinWheelKit.js';

const S_FIT = 0, S_SLOW = 1, S_WHEEL = 2, S_CLAIM = 3, S_SCORE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_FIT, dwellMs: null }],
  [{ idx: S_SLOW, dwellMs: null }],
  [{ idx: S_WHEEL, dwellMs: null }],
  [{ idx: S_CLAIM, dwellMs: null }],
  [{ idx: S_SCORE, dwellMs: null }],
];
const TOP = 30;
const RUBSCO_PER_S = 3;
const TYPICAL_PER_S = 1000;

export class CalvinWheelSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // every move is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'What the step you just built actually is. The acceptor is a five-carbon sugar with a phosphate tag on ' +
    'each end, and the enzyme bends it so that one of its carbons is ready for a new partner. The enzyme is ' +
    'RuBisCO: it fixes about three carbon dioxide a second, where a typical enzyme does more than a thousand, ' +
    'and oxygen fits its pocket too, so leaves spend energy cleaning up. Attaching the carbon dioxide is the ' +
    'first turn of the Calvin wheel, which takes something in, lets something out, and rebuilds its own ' +
    'acceptor. RuBisCO attaches a carbon dioxide to the five-carbon sugar, which splits into two three-carbon ' +
    'pieces; it is slow and clumsy, and it is the most abundant enzyme on Earth. That carbon has come off ' +
    'the air at plus four and is on the three-carbon piece at plus three, having taken in one electron. ' +
    'NADPH takes it the rest of the way, to plus one, and that is the sugar. The piece it is on is not sugar yet.';

  static CONTROLS = [
    { type: 'button', id: 'fit', label: 'Bend it again' },
    { type: 'button', id: 'sec', label: 'One more second' },
    { type: 'button', id: 'turn', label: 'Turn the wheel' },
    { type: 'button', id: 'again', label: 'Build the step again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._fit = new Fit();
    this._fix = new FixPocket();
    this._wheel = new CalvinWheel();
    this._auto = false;
    this._secs = 1;
    this._secsFrom = 1;
    this._secsT = 1;
    this._doneAge = -1;
  }

  /** Each beat opens on the state its own paragraph talks about. */
  enter(stage) {
    this._fit = new Fit();
    this._fix = new FixPocket();
    this._wheel = new CalvinWheel();
    this._auto = false;
    this._secs = 1;
    this._secsFrom = 1;
    this._secsT = 1;
    this._doneAge = -1;
    if (stage === S_FIT) this._fit.held = true;
    if (stage === S_CLAIM) this._fix = new FixPocket().set({ six: true });
    if (stage === S_SCORE) this._fix = new FixPocket().set({ split: true });
    this.requestUiUpdate?.();
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'fit') return st !== S_FIT;
    if (id === 'sec') return st !== S_SLOW;
    // the wheel holds three acceptors, so after the third turn there is no
    // fourth: the button goes rather than sitting there doing nothing. This is
    // not canTurn, which is also false *during* a turn and would make it flicker.
    if (id === 'turn') return st !== S_WHEEL || !this._canTurnAgain();
    if (id === 'again') return st < S_CLAIM || this._auto;
    return true;
  }
  isControlDisabled() { return this.busy(); }

  /**
   * Whether the wheel could still be turned once this turn finishes. False
   * during a turn (canTurn is), so this is what the control's visibility asks:
   * three turns is the whole round, and the third spends the last acceptor.
   */
  _canTurnAgain() {
    const w = this._wheel;
    return !w.done && !w.busy && w.turns < w.maxTurns && w.acceptors > 0;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'fit') this._fit.run();
    else if (id === 'sec') { this._secsFrom = this._shownSecs(); this._secs += 1; this._secsT = 0; }
    else if (id === 'turn') this._wheel.turn();
    else if (id === 'again') { this._fix = new FixPocket(); this._auto = true; this._doneAge = -1; }
    this.requestUiUpdate?.();
  }

  /** The whole number of seconds the bars are showing, held while they count. */
  _shownSecs() { return this._secs; }

  // -- frame -------------------------------------------------------------------

  update(d) {
    this._fit.step(d);
    this._wheel.step(d);
    if (this._stage === S_CLAIM || this._stage === S_SCORE) this._fix.step(d);
    if (this._secsT < 1) this._secsT = Math.min(1, this._secsT + d / 0.7);
    if (this._auto && !this._fix.busy && !this._fix.done) {
      if (this._fix.canSplit) this._fix.splitNow();
      else if (this._fix.canAttach) this._fix.attach();
    }
    if (this._auto && this._fix.done) this._auto = false;
    if (this._fix.pieces && this._doneAge < 0) {
      this._doneAge = this.age;
      if (this._stage === S_CLAIM) this.celebrate(FIX.face.x, FIX.plank.y - 50, 28);
    }
  }

  busy() {
    return this._fix.busy || this._fit.busy || this._wheel.busy
      || this._secsT < 1 || (this._auto && !this._fix.done);
  }

  // -- draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    const st = this.stage;
    if (st === S_WHEEL) this._wheelBeat(ctx, c, t);
    else this._pocketBeat(ctx, c, t);
  }

  _pocketBeat(ctx, c, t) {
    const st = this.stage;
    const m = this._fix;
    drawPocketWorld(ctx, c, t, m, {
      bend: st === S_FIT ? this._fit.bend : 0,
      plank: st !== S_SLOW,
      faceMood: m.pieces ? 'happy' : 'ok',
      mood: st === S_SLOW ? 'strain' : (m.ph === 'bind' ? 'work' : 'ok'),
    });
    this._names(ctx, c);
    this._rail(ctx, c, t);
    if (st === S_SLOW) this._speed(ctx, c, t);
    else if (st !== S_FIT) this._strip(ctx, c);
    // the one chip on the shelf rail, which is different on every beat
    if (st === S_FIT) this._fitChips(ctx, c, t);
    else if (st === S_CLAIM) this._claimChips(ctx, c);
    else if (st === S_SCORE) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'not sugar yet', FIX.face.x, 404, { bg: c.warning, size: 15, ...p });
    }
  }

  /** Beat 3: the shelf chip counts the step out, then says how much of it there is. */
  _claimChips(ctx, c) {
    const m = this._fix;
    if (m.pieces) {
      const p = this._doneAge >= 0 ? popAt(this.age - this._doneAge, 0.2) : null;
      if (p) pill(ctx, c, 'the most abundant enzyme on Earth', FIX.face.x, 404, { bg: c.s5, size: 15, ...p });
      return;
    }
    pill(ctx, c, 'where products land', FIX.face.x, 404, { bg: c.labelMuted, size: 14 });
  }

  /** The chips that name the parts on the pocket beats. */
  _names(ctx, c) {
    const b = pill(ctx, c, 'RuBisCO', 24, 120, { bg: c.s5, size: 14, align: 'left' });
    leader(ctx, b.x1 + 6, 126, 200, 156, c.labelMuted, 0.8);
    if (this.stage === S_SLOW) {
      const g = pill(ctx, c, 'oxygen fits too', 656, 120, { bg: c.glass, size: 14, align: 'right' });
      leader(ctx, g.x0 - 6, 130, 470, 178, c.labelMuted, 0.8);
      pill(ctx, c, 'spent clearing it', 656, 246, { bg: c.bad, size: 14, align: 'right' });
    } else {
      const g = pill(ctx, c, 'from the air', 656, 120, { bg: c.labelMuted, size: 14, align: 'right' });
      leader(ctx, g.x0 - 6, 130, 618, 180, c.labelMuted, 0.8);
      if (!this._fix.pieces) {
        const a = pill(ctx, c, 'acceptor', 656, 246, { bg: c.s3, size: 14, align: 'right' });
        leader(ctx, a.x0 - 6, 244, 410, 212, c.labelMuted, 0.8);
      }
    }
  }

  /** The top rail: what the pocket is doing, and the one live control to press. */
  _rail(ctx, c, t) {
    const st = this.stage;
    const m = this._fix;
    const state = this._state(c);
    pill(ctx, c, state.text, 24, TOP, {
      bg: state.col, size: 15, align: 'left',
      ...(state.pop ? popAt(this.age, 0.3) : { scale: 1 + 0.05 * Math.sin(t * 5) }),
    });
    const hint = this._hint(c);
    if (hint) pill(ctx, c, hint.text, W / 2, TOP, { bg: hint.col, size: 15, scale: 1 + 0.05 * Math.sin(t * 5), ...(hint.pop || {}) });
  }

  _state(c) {
    const st = this.stage;
    const m = this._fix;
    if (st === S_FIT) return { text: 'five carbons', col: c.s3 };
    if (st === S_SLOW) return { text: 'very slow', col: c.s5 };
    if (m.pieces) return { text: '3 + 3', col: c.good, pop: true };
    if (m.form === FORMS.six) return { text: '5 + 1 = 6', col: c.warning, pop: true };
    if (m.ph !== 'idle') return { text: '1 CO2 in', col: c.glass };
    return { text: 'ready', col: c.accent };
  }

  _hint(c) {
    const st = this.stage;
    const m = this._fix;
    if (st === S_FIT) return this._fit.busy ? null : { text: 'bend it again', col: c.accent };
    if (st === S_SLOW) return this._secsT < 1 ? null : { text: 'one more second', col: c.accent };
    if (st === S_WHEEL) return this._wheel.busy ? null : { text: 'turn the wheel', col: c.accent };
    if (m.ph !== 'idle' || m.pieces) return null;
    if (m.form === FORMS.six) return { text: 'six, and it will not last', col: c.accent };
    return { text: 'build the step again', col: c.accent };
  }

  /** Beat 0: the two things the acceptor has, counted onto the chain. */
  _fitChips(ctx, c, t) {
    const q = popAt(this.age, 0.25);
    if (q) {
      const a = pill(ctx, c, 'a tag on each end', 24, 246, { bg: c.s3, size: 14, align: 'left', ...q });
      leader(ctx, a.x1 + 6, 246, 310, 182, c.labelMuted, 0.8 * q.alpha);
    }
    const r = popAt(this.age, 0.7);
    if (r) pill(ctx, c, 'one carbon is ready for a partner', FIX.face.x, 404, { bg: c.warning, size: 14, ...r });
  }

  /** Beat 1: one second of carbon fixing, this enzyme against a typical one. */
  _speed(ctx, c, t) {
    const k = this._secsFrom + (this._secs - this._secsFrom) * (this._secsT * this._secsT * (3 - 2 * this._secsT));
    const secs = Math.round(k * 10) / 10;
    // the oxygen that got in, sitting in the mouth and being turned away
    drawO2(ctx, c, FIX.guest.x, FIX.guest.y + 3 * Math.sin(t * 2.6), 1, { t, mood: 'strain' });
    drawEnergyBars(ctx, c, 24, 312, 632, [
      { label: 'RuBisCO', value: RUBSCO_PER_S * secs, col: c.s5, text: String(Math.round(RUBSCO_PER_S * secs)) },
      { label: 'a typical enzyme', value: TYPICAL_PER_S * secs, col: c.s1, text: String(Math.round(TYPICAL_PER_S * secs)) },
    ], TYPICAL_PER_S, { title: `carbons fixed in ${secs} second${secs === 1 ? '' : 's'}`, labelW: 200 });
  }

  _strip(ctx, c) {
    const m = this._fix;
    if (this.stage === S_SCORE) {
      // the three states kept apart: the carbon is +3 on the piece it has just
      // landed on, and the +1 belongs to the sugar NADPH goes on to make.
      drawStrip(ctx, c, [
        { label: 'the air, in CO2', value: '+4', col: c.warning },
        { label: 'the 3C piece', value: '+3', col: c.good },
        { label: 'electrons so far', value: '1', col: c.accent },
        { label: 'after NADPH', value: '+1', col: c.labelMuted },
      ]);
      return;
    }
    drawStrip(ctx, c, [
      { label: 'carbons', value: m.c, col: m.c === 6 ? c.warning : c.label },
      { label: 'pieces', value: m.pieces, col: m.pieces ? c.good : c.label },
      { label: 'forms', value: m.form, col: m.pieces ? c.good : c.label },
    ]);
  }

  // -- beat 2: the wheel this step belongs to ------------------------------------

  _wheelBeat(ctx, c, t) {
    const w = this._wheel;
    drawWorld(ctx, c, t, w, {});
    const b = pill(ctx, c, 'RuBisCO', 250, 106, { bg: c.s5, size: 14, align: 'right' });
    leader(ctx, b.x1 + 4, 106, POCKET.x - 40, POCKET.y - 4, c.labelMuted, 0.8);
    pill(ctx, c, 'ATP', 216, 150, { bg: c.s1, size: 14 });
    pill(ctx, c, 'NADPH', 464, 150, { bg: c.s4, size: 14 });
    const g = pill(ctx, c, 'from the air', 600, 96, { bg: c.labelMuted, size: 14, align: 'right' });
    leader(ctx, g.x0 - 4, 92, POCKET.x + 6, 66, c.labelMuted, 0.8);
    // both of these are what one turn does; the strip below carries the running
    // totals, so neither pill may read as a sum
    if (w.pieces > 0) pill(ctx, c, 'out: two 3C pieces a turn', 170, 356, { bg: c.s3, size: 14 });
    else pill(ctx, c, 'nothing out yet', 170, 356, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'the acceptor is rebuilt', 500, 356, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'the Calvin cycle', 340, 396, { bg: c.s5, size: 15 });
    const state = w.busy
      ? { text: w.ph === 'spin' ? 'the wheel turns' : w.ph === 'co2' ? '1 CO2 in' : 'the six comes apart', col: c.accent }
      : (w.pieces > 0 ? { text: `${w.pieces} pieces out`, col: c.good } : { text: 'turn 1 of 3', col: c.accent });
    pill(ctx, c, state.text, 24, TOP, { bg: state.col, size: 15, align: 'left', scale: w.busy ? 1 : 1 + 0.05 * Math.sin(t * 5) });
    if (!w.busy) {
      // the hint only invites another turn while the wheel can actually make one
      const more = this._canTurnAgain();
      const hint = more ? (w.pieces > 0 ? 'the same step, every turn' : 'turn the wheel') : 'that is the round';
      pill(ctx, c, hint, W / 2, TOP, { bg: more ? c.accent : c.labelMuted, size: 15, scale: more ? 1 + 0.05 * Math.sin(t * 5) : 1 });
    }
    if (w.pieces >= 2) {
      pill(ctx, c, 'a turn: 3 ATP + 2 NADPH', 340, 250, { bg: c.s1, size: 15 });
    }
    drawStrip(ctx, c, [
      { label: 'turns', value: w.total, col: c.label },
      { label: 'CO2 in', value: w.co2, col: c.glass },
      { label: '3C pieces', value: w.pieces, col: w.pieces ? c.good : c.label },
      { label: 'ATP spent', value: w.atp, col: w.atp ? c.s1 : c.label },
      { label: 'NADPH spent', value: w.nadph, col: w.nadph ? c.s4 : c.label },
    ]);
  }
}
