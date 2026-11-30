import { FsSort } from '../shared/FsSort.js';
import { ACID_BASE_NEITHER } from '../shared/Book03Deck.js';

export class AcidBaseBeltScene extends FsSort {
  static BOOK = 3;
  static ARIA_LABEL = 'A sorting game: kitchen liquids ride the belt; tap the crate each one belongs in - acid, base or neither.';
  static CONFIG = { ...ACID_BASE_NEITHER, title: 'Acid, base or neither', skin: 'belt', rounds: 9 };
}
