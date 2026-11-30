/**
 * LedgerScene (preset: book-5) - blk-l05-10-06-s03 (story). Ajji's notebook at the end of
 * Book V: every earlier line in short form, and this Book's line written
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

export class LedgerSceneBook5 extends LedgerBookScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static HEIGHT = 514;
  static PORTRAIT_HEIGHT = 772;
  static LINE = 5;
  static REVEALS = [1, 2, 3, 4];
  static SAYS = [
    'the engine: a twentieth caught as work',
    'the cell: a third caught, spent on itself',
    'a week later: the cell has copied itself',
    'Ajji: the next Book is a tape',
  ];
  static ARIA_LABEL =
    'Book V: energy. The flame is one drop, all heat; the live seed catches about a third in thirty steps and spends it on staying different; the boiled seed catches nothing.';
}
