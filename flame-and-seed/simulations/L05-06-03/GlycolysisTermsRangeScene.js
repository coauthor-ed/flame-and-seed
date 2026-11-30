import { FsMatch } from '../shared/FsMatch.js';
import { RESPIRATION_TERMS } from '../shared/Book05Deck.js';

export class GlycolysisTermsRangeScene extends FsMatch {
  static BOOK = 5;
  static ARIA_LABEL = 'A matching game: a word from the pipeline waits at the bottom; hit the target that says what it is.';
  static CONFIG = { ...RESPIRATION_TERMS, title: 'The pipeline in words', skin: 'range', rounds: 8 };
}
