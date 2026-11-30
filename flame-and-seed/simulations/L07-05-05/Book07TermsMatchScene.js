import { FsMatch } from '../shared/FsMatch.js';
import { BOOK07_TERMS } from '../shared/Book07Deck.js';

export class Book07TermsMatchScene extends FsMatch {
  static BOOK = 7;
  static ARIA_LABEL = "Book VII recap: a term from the Book, or from an earlier Book, is on the card at the bottom; tap the bubble that says what it means.";
  static CONFIG = { ...BOOK07_TERMS, title: "The Book's own words", skin: 'bubbles', rounds: 12 };
}
