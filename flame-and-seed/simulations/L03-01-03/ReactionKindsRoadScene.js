import { FsRoute } from '../shared/FsRoute.js';
import { REACTION_KINDS } from '../shared/Book03Deck.js';

export class ReactionKindsRoadScene extends FsRoute {
  static BOOK = 3;
  static ARIA_LABEL = 'A key-running game: each reaction runs through yes/no gates naming its family; steer it to join, split, swap or burn.';
  static CONFIG = { ...REACTION_KINDS, title: 'Name the rearranging', skin: 'road', rounds: 8 };
}
