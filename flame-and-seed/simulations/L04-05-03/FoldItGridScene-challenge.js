/**
 * FoldItGridScene-challenge - the Book IV mini-game: a fold has to put the oily
 * beads where the water cannot reach them.
 *
 * The thinnest of the four variants. The parent is already a complete puzzle -
 * hinge, swing, fold both ways, undo, a live card of what the chain wants - so
 * all this adds is the goal and the one line that makes it a game rather than
 * a demonstration.
 *
 * Why it is tie level L2: the win condition is `LEVELS[0].want`, the parent's
 * own predicate, and it is a property of the folded chain rather than a label on
 * anything: `oilyOut === 0` means every oily bead has lost its contact with the
 * water, and `oilyTouch >= 2` means the oily beads are touching each other. You
 * cannot click the answer into existence - the only thing that changes those two
 * numbers is a legal ninety-degree swing of the chain, which is the sentence
 * s03 makes and the s05 what-if then takes away to show what is left when it
 * goes.
 *
 * Deliberately L2 and not L3. A move par would make it "fold it in as few moves
 * as you can", which is better, and the parent's MOVES card already frames the
 * move count as the thing to keep small. But a par is a number about how well a
 * person can play, and the only honest way to set one is to have someone play it.
 * A beam search of the kit's own model reaches a solution in ten folds, which is
 * an upper bound and not a target. So the gate is the rule; the moves are shown.
 */
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { FoldItGridScene } from './FoldItGridScene.js';

const S_GAME = 1;   // the parent's "twelve beads" stage: the chain the goal is written for

export class FoldItGridSceneChallenge extends withChallenge(FoldItGridScene) {
  static CONTINUOUS = false;   // inherited behaviour, restated: comes to rest between folds
  static BEAT_STEP_MAP = [[{ idx: S_GAME, dwellMs: null }]];
  static LENS_STAGE = -1;      // no Lens stage: the game opens on the tank, not behind a card
  static ARIA_LABEL =
    'A game on a chain of twelve beads in a tank of water. Three of the beads are oily and want to be inside the ' +
    'fold, touching each other and out of touch with the water; the rest want to stay in it. Swing the tail or the ' +
    'head ninety degrees about any hinge to fold the chain, as many times as you like, and undo as often as you ' +
    'like. The win is every oily bead buried and touching another oily bead.';
  static OBJECTIVE = {
    prompt: { en: 'Fold the chain until every oily bead is inside the fold and touching another oily bead.' },
  };
  static SCORING = { maxAttempts: Infinity };   // retries are free and unpenalised, on purpose

  /**
   * The parent's own `solved`, which is `LEVELS[0].want(stats)`. Null while the
   * chain is swinging, so a half-finished fold is never read as a result.
   */
  checkObjective() {
    const chain = this._chain;
    if (!chain || chain.moving) return null;
    const s = chain.stats;
    if (chain.solved) return { ok: true };
    if (s.oilyOut > 0) return { ok: false, hint: `${s.oilyOut} oily bead${s.oilyOut === 1 ? ' is' : 's are'} still in the water` };
    return { ok: false, hint: 'the oily beads are in, but not touching each other' };
  }
}
