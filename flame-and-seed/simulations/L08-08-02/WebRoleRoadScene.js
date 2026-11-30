import { FsRoute } from '../shared/FsRoute.js';
import { WEB_ROLE } from '../shared/Book08Deck.js';

export class WebRoleRoadScene extends FsRoute {
  static BOOK = 8;
  static ARIA_LABEL = 'A key-running game: run each garden card through the key and steer through the doors to its role in the food web.';
  static CONFIG = { ...WEB_ROLE, title: 'Every card in the web', skin: 'road', rounds: 9 };
}
