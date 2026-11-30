import { FsOrder } from '../shared/FsOrder.js';
import { BOOK06_ORDER } from '../shared/Book06Deck.js';

export class Book06OrderStackScene extends FsOrder {
  static BOOK = 6;
  static ARIA_LABEL = 'This book in order: put each run back in order, first to last, from the copyist at the master book to the marbles on the Hill.';
  static CONFIG = { ...BOOK06_ORDER, title: 'The whole Book, in order', skin: 'stack', rounds: 7 };
}