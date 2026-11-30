import { FsSort } from '../shared/FsSort.js';
import { VESICLE_TRIPS } from '../shared/Book05Deck.js';

export class VesicleTripsSkyScene extends FsSort {
  static BOOK = 5;
  static ARIA_LABEL = 'A sorting game: a vesicle of cargo falls; tap the bin telling whether it is going in, out, or to the acid bag.';
  static CONFIG = { ...VESICLE_TRIPS, title: 'In, out, or to the acid bag', skin: 'sky', rounds: 12 };
}
