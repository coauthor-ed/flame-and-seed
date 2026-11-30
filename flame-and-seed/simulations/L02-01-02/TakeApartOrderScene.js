import { FsOrder } from '../shared/FsOrder.js';
import { TAKE_APART } from '../shared/Book02Deck.js';

export class TakeApartOrderScene extends FsOrder {
  static BOOK = 2;
  static ARIA_LABEL = 'Salt and lattices in order: put the pieces of taking sodium chloride apart in the right order, first to last, before the fuse burns out.';
  static CONFIG = { ...TAKE_APART, title: 'Take a cube of salt apart', skin: 'stack', rounds: 3 };
}
