/**
 * LedgerScene (preset: first-line) - blk-l00-01-04-s05 (story). Ajji opens the
 * notebook to its first ruled page: three columns, Flame, Live seed, Boiled seed.
 * The first line goes in; lines are never erased, only crossed out later.
 *
 * Beats (three paragraphs, splitSteps() counts 3):
 *   0 Page    - the first ruled page and its three columns.
 *   1 Line    - your first line: the best rule you have; then Kabir's turn.
 *   2 Stays   - lines are not erased; they are crossed out later.
 *
 * DomSimulation: a ruled page of text, via shared/LedgerKit.js (LedgerBookScene extends DomSimulation).
 */
import { LedgerBookScene } from './LedgerKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

export class LedgerSceneFirstLine extends LedgerBookScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static HEIGHT = 272;
  static PORTRAIT_HEIGHT = 420;
  static LINE = 0;
  static REVEALS = [0, 4, 4];
  static SAYS = [
    'three columns: Flame, Live seed, Boiled seed',
    'your first line; then Kabir gets his turn',
    'lines are never erased, only crossed out later',
  ];
  static ARIA_LABEL =
    'The first ruled page of the notebook, with three columns: Flame, Live seed, Boiled seed. The first line says the ' +
    'flame eats, breathes, grows, moves and reproduces, the live seed does all of these eventually, and the boiled ' +
    'seed none. Lines stay in the notebook; later they are crossed out, never erased.';
}
