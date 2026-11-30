/**
 * LedgerScene (preset: book-3) - blk-l03-09-06-s03 (story). Ajji's notebook at the end of
 * Book III: every earlier line in short form, and this Book's line written
 * one column per beat (splitSteps() counts 4), with the verdict last.
 *
 * DomSimulation: a ruled page of text, via shared/LedgerKit.js (LedgerBookScene extends DomSimulation).
 */
import { LedgerBookScene } from './LedgerKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];

export class LedgerSceneBook3 extends LedgerBookScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static HEIGHT = 402;
  static PORTRAIT_HEIGHT = 606;
  static LINE = 3;
  static REVEALS = [1, 2, 3, 4];
  static SAYS = [
    'burned: CO2 and water, about 24 kJ',
    'eaten: CO2 and water, about 24 kJ',
    'same reactants, products, energy',
    'Ajji: "This is where I got stuck."',
  ];
  static ARIA_LABEL =
    'Book III: burning. The peanut burned and the peanut eaten give the same products and the same energy; the boiled seed gives nothing you can measure. The mystery is at its worst.';
}
