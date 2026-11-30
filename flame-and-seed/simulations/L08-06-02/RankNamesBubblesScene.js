import { FsMatch } from '../shared/FsMatch.js';
import { RANK_NAMES } from '../shared/Book08Deck.js';

export class RankNamesBubblesScene extends FsMatch {
  static BOOK = 8;
  static ARIA_LABEL = 'Classification ranks: the rank waits at the bottom; tap the bubble that names the drawer a tiger is filed in.';
  static CONFIG = { ...RANK_NAMES, title: 'Name the drawer', skin: 'bubbles', rounds: 8 };
}
