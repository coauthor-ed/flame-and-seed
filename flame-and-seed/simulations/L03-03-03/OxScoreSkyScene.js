import { FsSort } from '../shared/FsSort.js';
import { OX_SCORE } from '../shared/Book03Deck.js';

export class OxScoreSkyScene extends FsSort {
  static BOOK = 3;
  static ARIA_LABEL = 'A sorting game: atoms fall with their oxidation-number scores; tap the bin each one belongs in - oxidised, reduced or neither.';
  static CONFIG = { ...OX_SCORE, title: 'The Tug-of-War scoreboard', skin: 'sky', rounds: 9 };
}
