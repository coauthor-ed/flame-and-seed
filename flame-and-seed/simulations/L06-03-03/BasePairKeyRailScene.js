import { FsRoute } from '../shared/FsRoute.js';
import { BASE_PAIR_KEY } from '../shared/Book06Deck.js';

export class BasePairKeyRailScene extends FsRoute {
  static BOOK = 6;
  static ARIA_LABEL = 'A key run: each base is sent down the track, DNA strand or RNA strand first, then to the base that faces it.';
  static CONFIG = { ...BASE_PAIR_KEY, title: 'Pair the base', skin: 'rail', rounds: 8 };
}