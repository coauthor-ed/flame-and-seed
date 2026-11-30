import { FsOrder } from '../shared/FsOrder.js';
import { SUGAR_BUILD } from '../shared/Book04Deck.js';

export class SugarBuildStackScene extends FsOrder {
  static BOOK = 4;
  static ARIA_LABEL = 'The sugar join, first to last: how two hydroxyls meet, lose a water and leave the rings joined by one oxygen.';
  static CONFIG = { ...SUGAR_BUILD, title: 'The sugar join', skin: 'stack', rounds: 3 };
}