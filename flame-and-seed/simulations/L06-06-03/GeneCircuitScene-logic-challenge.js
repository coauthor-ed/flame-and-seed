/**
 * GeneCircuitScene-logic-challenge - the Book VI mini-game: a regulation that
 * only runs when it is needed.
 *
 * A thin variant. The parent's four-plate bench, the broth panel, the cell bar,
 * the waste bar and the `Day` model are the game; this adds the goal and closes
 * one hole in it.
 *
 * Why it is tie level L2: waste is only counted in the window where the gene is
 * running and glucose is still in the broth, so the learner cannot pick a safe
 * plan off a list - the plan has to make the messenger come up and then stop it
 * again, and the numbers only move when the plates do. Fifteen of the 256
 * four-plate plans pass, measured on the shipped model.
 *
 * **The one hole this closes.** The parent's own two numbers - `cell >= 36` and
 * `waste <= 0.4` - are won by the degenerate plan `glucose glucose glucose
 * glucose`: 38.35 growth and zero waste, because a day that never carries milk
 * sugar never switches the gene on and so never wastes a coin. That wins the
 * arithmetic while teaching the opposite of the lesson, which is that the gene is
 * a lactose gene and regulation that never fires is not good regulation. So the
 * game adds one condition the lesson actually states: at least one plate has to
 * carry milk sugar, so the gene has to be used. It costs exactly one of the
 * sixteen passing plans - the degenerate one - and leaves fifteen, including the
 * mirror case `lac lac lac lac`.
 *
 * Deliberately no coins-left target, though the model has one and it would make
 * the game L3. Measured, the plan that finishes with the most coins is the
 * all-glucose plan that never runs the gene, so a coin target would reward doing
 * nothing at all. The best honest L3 target is "finish with coins left over
 * *and* used the gene", and that is the operator's call, not mine.
 */
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { LA } from './GeneCircuitKit.js';
import { GeneCircuitSceneLogic } from './GeneCircuitScene-logic.js';

const S_GAME = 3;   // the parent's "meals" stage: the four plates and the Run button

export class GeneCircuitSceneLogicChallenge extends withChallenge(GeneCircuitSceneLogic) {
  static CONTINUOUS = false;   // inherited behaviour, restated: a day runs, then comes to rest
  static BEAT_STEP_MAP = [[{ idx: S_GAME, dwellMs: null }]];
  static LENS_STAGE = -1;      // no Lens stage: the game opens on the bench, not behind a card
  static ARIA_LABEL =
    'A game on four plates of food over one day. Tap a plate to cycle it between both sugars, glucose, milk sugar and '
    + 'nothing, then run the day. The cell grows while there is food, and the gene runs only when there is milk sugar '
    + 'and no glucose, so a day that puts both sugars on a plate makes cutters with nothing to cut and wastes them. '
    + 'The win is a cell past 36, less than half a coin wasted, and at least one plate carrying milk sugar.';
  static OBJECTIVE = {
    prompt: { en: 'Plan the four plates: grow the cell past 36, waste less than half a coin, and give it at least one plate of milk sugar so the gene gets used.' },
  };
  static SCORING = { maxAttempts: Infinity };   // retries are free and unpenalised, on purpose

  /** Did any plate carry milk sugar, so the gene was switched on at some hour? */
  _usesGene() {
    return (this._plan || []).some((k) => k === 'lac' || k === 'both');
  }

  /**
   * The parent's own end-of-day verdict, kept in step with the game's: a plan
   * that never carries milk sugar has not used the gene whatever its growth, and
   * the two verdicts must not disagree in front of the learner.
   */
  _setVerdict(ok, text) {
    if (ok && !this._usesGene()) { super._setVerdict(false, 'no plate carried milk sugar'); return; }
    super._setVerdict(ok, text);
  }

  /**
   * The parent's two numbers, plus the gene having been used. Null while the day
   * is still running and before the first run, so the engine never reads growth
   * at hour zero.
   */
  checkObjective() {
    const day = this._day;
    if (!day || day.busy || !this._ran) return null;
    const used = this._usesGene();
    const grew = day.cell >= LA.wantGrowth;
    const clean = day.waste <= LA.wantWaste;
    if (used && grew && clean) return { ok: true };
    if (!used) return { ok: false, hint: 'no plate carried milk sugar' };
    if (!clean) return { ok: false, hint: `${day.waste.toFixed(1)} coins wasted` };
    return { ok: false, hint: `the cell reached ${Math.round(day.cell)}` };
  }
}
