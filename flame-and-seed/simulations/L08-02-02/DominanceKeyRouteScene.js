import { FsRoute } from '../shared/FsRoute.js';
import { DOMINANCE_KEY } from '../shared/Book08Deck.js';

export class DominanceKeyRouteScene extends FsRoute {
  static BOOK = 8;
  static ARIA_LABEL = 'A key-running game: run each pea plant through the key and steer through the doors to the version of the factor it carries.';
  static CONFIG = { ...DOMINANCE_KEY, title: 'Which plant shows the trait', skin: 'rail', rounds: 8 };
}
