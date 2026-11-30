import { FsRoute } from '../shared/FsRoute.js';
import { ATOM_PARTS } from '../shared/Book01Deck.js';

export class AtomPartsKeyScene extends FsRoute {
  static BOOK = 1;
  static ARIA_LABEL = 'Inside the atom: a particle runs a key of two gates, in the nucleus or outside it, then charged or not.';
  static CONFIG = { ...ATOM_PARTS, title: 'Inside the atom', skin: 'road', rounds: 10 };
}
