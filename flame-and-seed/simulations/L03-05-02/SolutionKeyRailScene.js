import { FsRoute } from '../shared/FsRoute.js';
import { SOLUTION_KEY } from '../shared/Book03Deck.js';

export class SolutionKeyRailScene extends FsRoute {
  static BOOK = 3;
  static ARIA_LABEL = 'A key-running game: each solution runs through yes/no signals that name it; steer it to saturated, molarity or by weight.';
  static CONFIG = { ...SOLUTION_KEY, title: 'Name the solution', skin: 'rail', rounds: 8 };
}
