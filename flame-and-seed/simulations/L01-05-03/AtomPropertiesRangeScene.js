import { FsMatch } from '../shared/FsMatch.js';
import { ATOM_PROPERTIES } from '../shared/Book01Deck.js';

export class AtomPropertiesRangeScene extends FsMatch {
  static BOOK = 1;
  static CONFIG = { ...ATOM_PROPERTIES, title: 'Size, cost, pull', skin: 'range', rounds: 10 };
  static ARIA_LABEL = 'Ionisation energy, electron affinity and electronegativity: a term pops up, tap what it measures.';
}
