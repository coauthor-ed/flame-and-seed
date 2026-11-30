/**
 * LedgerScene (preset: book-7) - blk-l07-05-06-s03 (story). Ajji's notebook at the end of
 * Book VII: every earlier line in short form, and this Book's line written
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

export class LedgerSceneBook7 extends LedgerBookScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static HEIGHT = 606;
  static PORTRAIT_HEIGHT = 896;
  static LINE = 7;
  static REVEALS = [1, 2, 4];
  static SAYS = [
    'the thermostat: senses, but made nothing',
    'the pancreas cell: made its own sensors',
    'the boiled seed: no; the flame: a flicker',
  ];
  static ARIA_LABEL =
    'Book VII: sensing. The flame senses nothing; the live seed senses with receptors it made itself; the boiled seed has its receptors, unfolded.';
}
