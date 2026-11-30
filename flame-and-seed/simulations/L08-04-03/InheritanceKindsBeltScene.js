import { FsSort } from '../shared/FsSort.js';
import { INHERITANCE_KINDS } from '../shared/Book08Deck.js';

export class InheritanceKindsBeltScene extends FsSort {
  static BOOK = 8;
  static ARIA_LABEL = 'Inheritance kinds: a conveyor of hybrids, crosses and blood groups; tap the crate each one sorts into.';
  static CONFIG = { ...INHERITANCE_KINDS, title: 'How a hybrid shows', skin: 'belt', rounds: 8 };
}
