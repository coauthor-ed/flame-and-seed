import { FsMatch } from '../shared/FsMatch.js';
import { BOOK02_TERMS } from '../shared/Book02Deck.js';

export class Book02TermsMatchScene extends FsMatch {
  static BOOK = 2;
  static ARIA_LABEL = 'Book II term check: a term from the Book waits at the bottom and the meanings pop up as targets; hit the one that belongs to it before it drops.';
  static CONFIG = { ...BOOK02_TERMS, title: 'The Grip, term by term', skin: 'range', rounds: 12 };
}
