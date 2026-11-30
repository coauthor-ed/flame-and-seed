import { FsSort } from '../shared/FsSort.js';
import { TISSUE_JOBS } from '../shared/Book07Deck.js';

export class TissueJobsSortScene extends FsSort {
  static BOOK = 7;
  static ARIA_LABEL = "Tissue jobs: the leaf's cell types ride the belt one at a time; tap the crate for the job each one does.";
  static CONFIG = { ...TISSUE_JOBS, title: 'Staff the leaf', skin: 'belt', rounds: 10 };
}
