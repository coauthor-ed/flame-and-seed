import { FsRoute } from '../shared/FsRoute.js';
import { RESPIRATION_PLACE } from '../shared/Book05Deck.js';

export class MitoRoomKeyRoadScene extends FsRoute {
  static BOOK = 5;
  static ARIA_LABEL = 'A key-running game: each step of the staircase runs through gates; steer through the door that names the room it happens in.';
  static CONFIG = { ...RESPIRATION_PLACE, title: 'Which room of the power plant', skin: 'road', rounds: 8 };
}
