import { FsMatch } from '../shared/FsMatch.js';
import { SPLICING_TERMS } from '../shared/Book06Deck.js';

export class SplicingTermsBubblesScene extends FsMatch {
  static BOOK = 6;
  static ARIA_LABEL = 'Splicing terms: a word from the editor drifts past in a bubble; tap the bubble saying what it does to the copy.';
  static CONFIG = { ...SPLICING_TERMS, title: 'The splice editor', skin: 'bubbles', rounds: 9 };
}