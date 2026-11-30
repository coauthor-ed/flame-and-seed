import { FsMatch } from '../shared/FsMatch.js';
import { DNA_PAIRS } from '../shared/Book04Deck.js';

export class DnaPairsRangeScene extends FsMatch {
  static BOOK = 4;
  static ARIA_LABEL = 'Chargaff detective: hit the target that matches the card - the shares across species, the equalities, and who pairs with whom.';
  static CONFIG = { ...DNA_PAIRS, title: 'Chargaff detective', skin: 'range', rounds: 11 };
}