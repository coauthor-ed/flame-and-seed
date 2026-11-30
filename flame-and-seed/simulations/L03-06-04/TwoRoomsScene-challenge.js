/**
 * TwoRoomsScene-challenge - the Book III mini-game: a reversible reaction has to
 * reach a balance and keep running.
 *
 * A thin variant, not a new game engine. It reuses the parent scene's board, its
 * crowd, its model and its drawing, and only adds the goal: `withChallenge`
 * supplies the objective chrome, the verdict and the XP, and `checkObjective()`
 * is the whole of the game logic.
 *
 * Why it is tie level L2: the win condition IS the lesson's sentence. The
 * twenty settle on `PEOPLE * rl / (lr + rl)` - the split comes from the door, not
 * from where the twenty started - so only `wideR` (lr 3, rl 1) settles at 5 and
 * 15. `even` gives 10 and 10, `narrowR` gives 15 and 5, and `oneWay` empties the
 * left room. The second half of the goal is the part that makes it equilibrium
 * rather than a finish line: at 5 and 15 the counts stand still while crossings
 * keep going both ways, and a one-way door can never do that because
 * `crossRL` stays at 0 - there is no reverse reaction. Every wrong choice is the
 * model's own arithmetic, not a flag.
 *
 * The parent is a five-beat scene and a `mini-game@1` block mounts once with no
 * beats, so the whole family of `this.stage === S_LENS` branches would pin the
 * game to stage 0 with no controls and the Lens card painted over it forever.
 * `BEAT_STEP_MAP` here is one entry aimed at the board stage, which `setup()`
 * enters on its own, so those branches all take the play path.
 */
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { pill } from '../shared/StoryKit.js';
import { STRIP } from './TwoRoomsKit.js';
import { TwoRoomsScene } from './TwoRoomsScene.js';

const S_GAME = 4;   // the parent's "equal both ways" stage: both dropdowns live, nothing is pre-settled

export class TwoRoomsSceneChallenge extends withChallenge(TwoRoomsScene) {
  static CONTINUOUS = false;   // inherited behaviour, restated: a run, then a watch, then still
  static BEAT_STEP_MAP = [[{ idx: S_GAME, dwellMs: null }]];
  static LENS_STAGE = -1;      // no Lens stage here: the game opens straight on the board
  static ARIA_LABEL =
    'A game with twenty people in two rooms and a door between them. Set the door and run the room. The twenty settle on ' +
    'a split the door decides: equal both ways settles at ten and ten, wide to the right at five and fifteen, narrow to ' +
    'the right at fifteen and five, and a one-way door empties the left room for good. The win is five and fifteen with ' +
    'people still crossing both ways, which a one-way door can never reach.';
  static OBJECTIVE = {
    prompt: { en: 'Settle the twenty at five on the left and fifteen on the right, with people still crossing both ways.' },
  };
  static SCORING = { maxAttempts: Infinity };   // retries are free and unpenalised, on purpose

  /** The parent offers three doors; this game needs the one that cannot balance. */
  static CONTROLS = TwoRoomsScene.CONTROLS.map((ctl) => (ctl.id === 'door'
    ? { ...ctl, options: [...ctl.options, { value: 'oneWay', label: 'one way only' }] }
    : ctl));

  /** The one chip that changes per beat, replaced: the parent's text is written for the even door. */
  _beatChip(ctx, c, t, r) {
    const pulse = { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) };
    const split = r.nL === 5 && r.nR === 15;
    const trading = r.crossLR > 0 && r.crossRL > 0;
    if (r.watchLeft > 0) { pill(ctx, c, 'watching: the counts hold', 340, STRIP.chip, { bg: c.accent, size: 15 }); return; }
    if (split && trading) { pill(ctx, c, '5 and 15, and still trading', 340, STRIP.chip, { bg: c.good, size: 15 }); return; }
    if (split) { pill(ctx, c, '5 and 15, but nothing is coming back', 340, STRIP.chip, pulse); return; }
    if (trading) { pill(ctx, c, `${r.nL} and ${r.nR}: not there yet`, 340, STRIP.chip, pulse); return; }
    pill(ctx, c, 'set the door, then run the room', 340, STRIP.chip, pulse);
  }

  /**
   * The whole of the game. `{ ok: true }` only at 5 and 15 with crossings both
   * ways; null while a run or a watch is still going, so the engine never reads
   * the counts mid-flight.
   */
  checkObjective() {
    const r = this._rooms;
    if (!r || r.running || r.watchLeft > 0) return null;
    const split = r.nL === 5 && r.nR === 15;
    const trading = r.crossLR > 0 && r.crossRL > 0;
    if (split && trading) return { ok: true };
    if (!split) return { ok: false, hint: 'the counts are not five and fifteen' };
    return { ok: false, hint: 'nothing is crossing back the other way' };
  }
}
