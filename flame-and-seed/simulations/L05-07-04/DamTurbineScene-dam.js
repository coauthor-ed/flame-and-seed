/**
 * DamTurbineScene-dam - blk-l05-07-04-s03-dam (explain, "why a dam"). The second
 * half of the old ten-beat s03: the same apparatus and class as
 * DamTurbineScene-labelled, started at its stage 5.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Two sides - the outer wall lights up: the chain fills one side, the
 *                 turbine drains it into the other.
 *   1 Count     - ten NADH buckets and two other carriers (12) in, about
 *                 twenty-six coins.
 *   2 Total     - the same tally with the four before: about thirty in all.
 *   3 Keep      - the two things to keep, and the fall through the gradient.
 *   4 Cascade   - shut the channel and the dam fills and jams the chain; cut the
 *                 oxygen and the chain, the dam and the turbine stop in turn.
 *
 * Only this class is exported, so the loader picks it, not the parent.
 */
import { DamTurbineSceneLabelled } from './DamTurbineScene-labelled.js';

const BEAT_STEP_MAP = [
  [{ idx: 5, dwellMs: null }],
  [{ idx: 6, dwellMs: null }],
  [{ idx: 7, dwellMs: null }],
  [{ idx: 8, dwellMs: null }],
  [{ idx: 9, dwellMs: null }],
];

export class DamTurbineSceneDam extends DamTurbineSceneLabelled {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A dam needs two sides: the outer wall is the other side, so the chain fills the gap and the turbine ' +
    'drains it into the matrix. Per glucose, ten NADH and two other carriers empty into the chain and the ' +
    'turbine makes about twenty-six coins, about thirty in all with the four made before. Shut the channel and ' +
    'the dam fills and the chain stops; cut the oxygen and the chain, the dam and the turbine stop in that order.';
}
