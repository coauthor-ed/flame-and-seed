import { FsSort } from '../shared/FsSort.js';
import { BOOK04_FAMILIES } from '../shared/Book04Deck.js';

export class Book04FamiliesBeltScene extends FsSort {
  static BOOK = 4;
  static ARIA_LABEL = 'Which family: carbohydrate, fat, protein or nucleic acid - tap the crate each thing from these lessons belongs in before the belt drops it.';
  static CONFIG = { ...BOOK04_FAMILIES, title: 'Which family is it', skin: 'belt', rounds: 12 };
}