import { FsMatch } from '../shared/FsMatch.js';
import { ENZYME_SUBSTRATE } from '../shared/Book05Deck.js';

export class EnzymeSubstrateBubblesScene extends FsMatch {
  static BOOK = 5;
  static ARIA_LABEL = 'A matching game: an enzyme or a piece of evidence waits at the bottom; tap the bubble that matches it.';
  static CONFIG = { ...ENZYME_SUBSTRATE, title: 'Three enzymes, three jobs', skin: 'bubbles', rounds: 8 };
}
