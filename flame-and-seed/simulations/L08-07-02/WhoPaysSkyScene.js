import { FsSort } from '../shared/FsSort.js';
import { WHO_PAYS } from '../shared/Book08Deck.js';

export class WhoPaysSkyScene extends FsSort {
  static BOOK = 8;
  static ARIA_LABEL = 'Who pays: partnerships fall one at a time; tap the bin for who gains and who pays.';
  static CONFIG = { ...WHO_PAYS, title: 'Who pays?', skin: 'sky', rounds: 10 };
}
