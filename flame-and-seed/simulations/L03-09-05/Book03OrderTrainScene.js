import { FsOrder } from '../shared/FsOrder.js';
import { BOOK03_ORDER } from '../shared/Book03Deck.js';

export class Book03OrderTrainScene extends FsOrder {
  static BOOK = 3;
  static ARIA_LABEL = 'An ordering game: couple the carriages of Book III, from the Hill and the Crowd to the bond ledger and the short circuit.';
  static CONFIG = { ...BOOK03_ORDER, title: 'Book III, in order', skin: 'train', rounds: 6 };
}
