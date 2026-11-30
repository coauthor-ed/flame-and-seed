import { FsMatch } from '../shared/FsMatch.js';
import { THIEVES_GIVERS } from '../shared/Book03Deck.js';

export class ThievesGiversRangeScene extends FsMatch {
  static BOOK = 3;
  static ARIA_LABEL = 'A matching game: hit the target that matches each card - what the thief takes and what the giver gives.';
  static CONFIG = { ...THIEVES_GIVERS, title: 'Thief or giver', skin: 'range', rounds: 9 };
}
