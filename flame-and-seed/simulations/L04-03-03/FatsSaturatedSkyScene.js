import { FsSort } from '../shared/FsSort.js';
import { FATS_SATURATED } from '../shared/Book04Deck.js';

export class FatsSaturatedSkyScene extends FsSort {
  static BOOK = 4;
  static ARIA_LABEL = 'Saturated or unsaturated: fats fall one at a time; tap the bin each one belongs in by its kinks.';
  static CONFIG = { ...FATS_SATURATED, title: 'Kinks and packing', skin: 'sky', rounds: 8 };
}