/**
 * LedgerScene (preset: book-2) - blk-l02-04-05-s03 (story). Ajji's notebook at the end of
 * Book II: every earlier line in short form, and this Book's line written
 * one column per beat (splitSteps() counts 3), with the verdict last.
 *
 * DomSimulation: a ruled page of text, via shared/LedgerKit.js (LedgerBookScene extends DomSimulation).
 */
import { LedgerBookScene } from './LedgerKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

export class LedgerSceneBook2 extends LedgerBookScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static HEIGHT = 356;
  static PORTRAIT_HEIGHT = 510;
  static LINE = 2;
  static REVEALS = [1, 2, 4];
  static SAYS = [
    'the oil: shared pairs, barely polar',
    'the live seed: pairs, hydrogen bonds, ions',
    'the boiled seed: the same census',
  ];
  static ARIA_LABEL =
    'Book II: the grips. The oil is held by shared pairs and dispersion; the live seed by shared pairs, polar bonds, hydrogen bonds and some ions; the boiled seed the same. No difference between the live seed and the boiled seed.';
}
