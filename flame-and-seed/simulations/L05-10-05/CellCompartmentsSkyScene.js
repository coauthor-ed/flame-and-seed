import { FsSort } from '../shared/FsSort.js';
import { BOOK05_COMPARTMENTS } from '../shared/Book05Deck.js';

export class CellCompartmentsSkyScene extends FsSort {
  static BOOK = 5;
  static ARIA_LABEL = 'A sorting game: jobs and reactions fall one at a time; tap the room each one happens in.';
  static CONFIG = { ...BOOK05_COMPARTMENTS, title: 'The rooms of Book V', skin: 'sky', rounds: 12 };
}
