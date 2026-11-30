/**
 * LedgerScene (preset: book-1) - blk-l01-05-05-s03 (story). Ajji's notebook at the end of
 * Book I: every earlier line in short form, and this Book's line written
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

export class LedgerSceneBook1 extends LedgerBookScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static HEIGHT = 290;
  static PORTRAIT_HEIGHT = 370;
  static LINE = 1;
  static REVEALS = [1, 2, 4];
  static SAYS = [
    'gases and ash: almost the same',
    'the live seed: C, H, O, N, P, S and metals',
    'live and boiled: the same list',
  ];
  static ARIA_LABEL =
    'Book I: the elements. The flame has carbon, hydrogen and oxygen; the live seed and the boiled seed report the same list of elements. No difference between the live seed and the boiled seed.';
}
