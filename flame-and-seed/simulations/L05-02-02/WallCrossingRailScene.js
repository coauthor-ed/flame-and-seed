import { FsRoute } from '../shared/FsRoute.js';
import { MEMBRANE_KEY } from '../shared/Book05Deck.js';

export class WallCrossingRailScene extends FsRoute {
  static BOOK = 5;
  static ARIA_LABEL = 'A key-running game: each molecule runs down the signal lines; take the track that answers the question.';
  static CONFIG = { ...MEMBRANE_KEY, title: 'How a molecule gets across', skin: 'rail', rounds: 10 };
}
