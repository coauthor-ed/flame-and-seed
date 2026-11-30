import { FsSort } from '../shared/FsSort.js';
import { AEROBIC_ANAEROBIC } from '../shared/Book05Deck.js';

export class TwoPipelinesBeltScene extends FsSort {
  static BOOK = 5;
  static ARIA_LABEL = 'A sorting game: things from a run or a cell ride a conveyor belt; tap the crate for the way the coins were made.';
  static CONFIG = { ...AEROBIC_ANAEROBIC, title: 'Thirty coins or two', skin: 'belt', rounds: 12 };
}
