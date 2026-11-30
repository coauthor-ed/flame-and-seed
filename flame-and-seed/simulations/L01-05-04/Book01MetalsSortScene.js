import { FsSort } from '../shared/FsSort.js';
import { BOOK01_METALS } from '../shared/Book01Deck.js';

export class Book01MetalsSortScene extends FsSort {
  static BOOK = 1;
  static ARIA_LABEL = 'Everything tested so far on the shelf: each element falls into metal, non-metal or metalloid, by what it does.';
  static CONFIG = { ...BOOK01_METALS, title: 'Left, right, staircase', skin: 'sky', rounds: 12 };
}
