import { FsOrder } from '../shared/FsOrder.js';
import { CALVIN_LOOP } from '../shared/Book05Deck.js';

export class CalvinLabelStackScene extends FsOrder {
  static BOOK = 5;
  static ARIA_LABEL = 'An ordering game: tap the pieces in order, from the first to the last, to build the tower before the fuse burns out.';
  static CONFIG = { ...CALVIN_LOOP, title: 'The order the label arrives', skin: 'stack', rounds: 3 };
}
