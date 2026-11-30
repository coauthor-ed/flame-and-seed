import { FsOrder } from '../shared/FsOrder.js';
import { HILL_RUN } from '../shared/Book01Deck.js';

export class HillRunOrderScene extends FsOrder {
  static BOOK = 1;
  static ARIA_LABEL = 'The Hill: couple each run of the marble back into order, first to last, before the thread runs out.';
  static CONFIG = { ...HILL_RUN, title: 'The marble run', skin: 'train', rounds: 4 };
}
