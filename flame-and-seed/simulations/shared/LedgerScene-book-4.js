/**
 * LedgerScene (preset: book-4) - blk-l04-08-06-s03 (story). Ajji's notebook at the end of
 * Book IV: every earlier line in short form, and this Book's line written
 * one column per beat (splitSteps() counts 5), with the verdict last.
 *
 * DomSimulation: a ruled page of text, via shared/LedgerKit.js (LedgerBookScene extends DomSimulation).
 */
import { LedgerBookScene } from './LedgerKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];

export class LedgerSceneBook4 extends LedgerBookScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static HEIGHT = 448;
  static PORTRAIT_HEIGHT = 630;
  static LINE = 4;
  static REVEALS = [1, 2, 3, 4, 4];
  static SAYS = [
    'the oil: fats, nothing else',
    'the live seed: every protein folded',
    'the boiled seed: the same, unfolded',
    'same molecules, a shape difference only',
    'a shape is a place on the Hill',
  ];
  static ARIA_LABEL =
    'Book IV: the molecules. The oil is fats only; the live seed has fats, sugars, folded proteins, RNA and DNA; the boiled seed the same molecules with every protein unfolded. A difference in shape only.';
}
