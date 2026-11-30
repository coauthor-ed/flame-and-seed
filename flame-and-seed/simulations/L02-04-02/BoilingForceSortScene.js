import { FsSort } from '../shared/FsSort.js';
import { BOILING_FORCE } from '../shared/Book02Deck.js';

export class BoilingForceSortScene extends FsSort {
  static BOOK = 2;
  static ARIA_LABEL = 'Which pull decides the boiling point: each substance rides the belt, and the learner taps the crate named for the hydrogen bond, the dipole force, the dispersion force, or a grip that runs through the whole crystal.';
  static CONFIG = { ...BOILING_FORCE, title: 'Which pull holds it', skin: 'belt', rounds: 12 };
}
