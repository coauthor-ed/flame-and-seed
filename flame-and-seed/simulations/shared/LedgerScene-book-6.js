/**
 * LedgerScene (preset: book-6) - blk-l06-06-06-s03 (story). Ajji's notebook at the end of
 * Book VI: every earlier line in short form, and this Book's line written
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

export class LedgerSceneBook6 extends LedgerBookScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static HEIGHT = 560;
  static PORTRAIT_HEIGHT = 832;
  static LINE = 6;
  static REVEALS = [1, 2, 3, 4];
  static SAYS = [
    'the cookbook: carries, but cannot read',
    'the live seed: reads, builds, copies',
    'the boiled seed: the same tape, unread',
    'the flame: carries none',
  ];
  static ARIA_LABEL =
    'Book VI: the tape. The flame has no tape; the live seed reads its tape with machines made from it; the boiled seed has the same tape, unread.';
}
