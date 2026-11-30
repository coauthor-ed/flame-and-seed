/**
 * DamTurbineScene-challenge - the Book V mini-game: make ATP without letting
 * the protons go round the gradient instead of through the gate.
 *
 * A thin variant. The parent's dam, turbine, till and model are the game; this
 * adds the goal, the one control the teaching scene hides, and a fresh attempt.
 *
 * Why it is tie level L2: the win condition is `coins >= 20` and `holes === 0`,
 * and `coins` is accrued at `flow / IONS_PER_COIN` where `flow` is ions coming
 * back through the channel. Nothing else in the model makes ATP. So the learner
 * cannot open the till - they have to arrange for the fall's energy to pass
 * through ATP synthase rather than round it. Every wrong choice is the model's
 * own arithmetic, measured on the shipped class, not a flag:
 *
 *   full buckets, plenty of air, channel open, no hole   22 coins   <- the only win
 *   the same with one hole punched                          8
 *   the same with two holes                                 0
 *   a limited air supply                                   13
 *   a slow drip of buckets                                  7
 *   no buckets, or the oxygen cut                            0
 *   the channel shut                                        0, and the chain jams at 40 ions
 *
 * The one-way door of the Book III game has its counterpart here: a learner who
 * shuts the channel to "save the ions" gets nothing, and one who punches a hole
 * to relieve a full dam steals the very ions the coins come from. Both are the
 * lesson, not penalties.
 */
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { pill } from '../shared/StoryKit.js';
import { HEAD_Y } from './DamKit.js';
import { DamTurbineScene } from './DamTurbineScene.js';

const S_GAME = 2;   // the parent's "flow" stage: the only one where every control the game needs is live
const TARGET = 20;

/** The control the teaching scene hides. `DamKit.HOLES` is the three positions; this is the dial that reaches them. */
const HOLE_CONTROL = {
  type: 'select',
  id: 'holes',
  label: 'Holes in the wall:',
  options: [
    { value: '0', label: 'none' },
    { value: '1', label: 'one' },
    { value: '2', label: 'two' },
    { value: '3', label: 'three' },
  ],
};

export class DamTurbineSceneChallenge extends withChallenge(DamTurbineScene) {
  static CONTINUOUS = false;   // inherited behaviour, restated: every run and every ease is bounded
  static BEAT_STEP_MAP = [[{ idx: S_GAME, dwellMs: null }]];
  static LENS_STAGE = -1;      // no Lens stage: the game opens on the wall, not behind a card
  static ARIA_LABEL =
    'A game on a dam with a turbine gate in it. Carriers carry hydrogen ions up into the gap; opening the channel ' +
    'lets them fall back through the turbine and turns the till. Punch holes in the wall and the ions dribble out ' +
    'of the gap instead of through the gate. The win is twenty coins in the till with not one hole in the wall.';
  static OBJECTIVE = {
    prompt: { en: 'Bank twenty coins of ATP in the till without punching a single hole in the wall.' },
  };
  static SCORING = { maxAttempts: Infinity };   // retries are free and unpenalised, on purpose

  /**
   * The parent's five controls, with the hole control inserted before Run. The
   * teaching scene never offers it - it lives on the s05 what-if, whose variant
   * punches the holes - but a game about chemiosmosis needs the mistake to be
   * reachable, and `setHoles` is already public on the kit.
   */
  static CONTROLS = DamTurbineScene.CONTROLS.flatMap((ctl) => (ctl.id === 'run' ? [HOLE_CONTROL, ctl] : [ctl]));

  constructor(container, config) {
    super(container, config);
    this._want = null;      // the learner's settings, kept apart from a rig's exhausted state
    this._seenCoins = 0;
    this._stillT = 1;        // an untouched board counts as settled, so the scene rests before the first run
  }

  // -- a fresh attempt, every time -----------------------------------------------------

  /** The parent's own setup, then the game's opening: a clean dam, full buckets, air, no holes, channel shut. */
  enter() {
    this._want = { nadh: 'plenty', oxygen: 'plenty', holes: 0, open: false };
    super.enter(S_GAME);   // the parent builds and owns the rig
    this._build(false);
  }

  /**
   * `DamRig.run()` only sets `running`; it does not clear the till, the water or
   * the supplies, so a second attempt would inherit the last run's coins and win
   * for free. `reset()` is the rig's own constructor path and empties it. The rig
   * is reset in place rather than replaced: reassigning the parent's `_rig` here
   * would be a subclass writing over a base-class field.
   */
  _build(run) {
    const w = this._want;
    const r = this._rig;
    r.reset();
    r.setNadh(w.nadh);
    r.setOxygen(w.oxygen);
    r.setOpen(w.open);
    r.setHoles(w.holes);
    this._seenCoins = r.coins;
    this._stillT = 1;
    if (run) r.run();
    this.requestUiUpdate?.();
  }

  /**
   * The supplies and the holes are choices made before a run, so changing one
   * starts a clean board. Open and Close are not: the lesson's own move is to
   * fill the dam and then open the channel on the same run, so those two apply
   * live and leave the till alone.
   */
  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const w = this._want;
    if (id === 'open' || id === 'close') {
      w.open = id === 'open';
      this._rig.setOpen(w.open);
      this.requestUiUpdate?.();
      return;
    }
    if (id === 'nadh') w.nadh = value;
    else if (id === 'oxygen') w.oxygen = value;
    else if (id === 'holes') w.holes = Number(value) | 0;
    else if (id !== 'run') return;
    this._build(id === 'run');
  }

  /**
   * The parent hides anything that is not one of its own five controls, so a new
   * control is invisible until it is named here. Everything else is the parent's.
   */
  isControlHidden(id) {
    if (id === 'holes') return false;
    return super.isControlHidden(id);
  }

  /** Read the learner's settings, not the rig's: an empty rig still means full buckets were chosen. */
  getControlValue(id) {
    if (id === 'nadh') return this._want?.nadh;
    if (id === 'oxygen') return this._want?.oxygen;
    if (id === 'holes') return String(this._want?.holes ?? 0);
    return undefined;
  }

  // -- reading the till -----------------------------------------------------------------

  update(d) {
    super.update(d);
    const coins = this._rig ? this._rig.coins : 0;
    if (coins !== this._seenCoins) { this._seenCoins = coins; this._stillT = 0; }
    else this._stillT += d;
  }

  /**
   * The till has stood still for a second of run time, so the result is final.
   * Neither `rig.running` nor `rig.busy` can answer this: `step()` never clears
   * `running`, and `busy` is briefly false between carriers, well before the
   * first coin. The chain keeps pumping for seconds after the last carrier, and
   * the till keeps filling after the Run button reads finished, so judging on
   * the first quiet frame reads a good run short.
   */
  _tillStill() { return this._stillT >= 1; }

  /** Stay awake until the till settles, then come to rest. Without this the scene would park mid-run. */
  busy() { return super.busy() || !this._tillStill(); }

  checkObjective() {
    const r = this._rig;
    if (!r || !this._tillStill()) return null;
    if (r.holes > 0) return { ok: false, hint: `${r.holes} hole${r.holes === 1 ? '' : 's'} in the wall` };
    if (r.coins >= TARGET) return { ok: true };
    return { ok: false, hint: `the till: ${r.coins}` };
  }

  /** The parent's header, replaced: this game is about the till and the holes, and both need saying. */
  _header(ctx, c, t) {
    const r = this._rig;
    if (r.holes > 0) {
      pill(ctx, c, `${r.holes} hole${r.holes === 1 ? '' : 's'} in the wall`, 340, HEAD_Y, { bg: c.bad, size: 15 });
      return;
    }
    if (!r.open) pill(ctx, c, 'open the channel', 340, HEAD_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    else if (r.busy || r.running) pill(ctx, c, 'ions flow back', 340, HEAD_Y, { bg: c.s1, size: 15 });
    else if (r.coins >= TARGET) pill(ctx, c, `the till is full: ${r.coins}`, 340, HEAD_Y, { bg: c.good, size: 15 });
    else pill(ctx, c, 'run the chain', 340, HEAD_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    pill(ctx, c, `till ${r.coins} of ${TARGET}`, 640, HEAD_Y, { bg: c.accent, size: 15, align: 'right' });
  }
}

