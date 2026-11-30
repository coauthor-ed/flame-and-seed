import { FsMatch } from '../shared/FsMatch.js';
import { MEIOSIS_TERMS } from '../shared/Book08Deck.js';

export class MeiosisTermsRangeScene extends FsMatch {
  static BOOK = 8;
  static ARIA_LABEL = 'Meiosis terms: the name waits at the bottom; hit the target that says what it means.';
  static CONFIG = { ...MEIOSIS_TERMS, title: 'The shuffle, in parts', skin: 'range', rounds: 9 };
}
