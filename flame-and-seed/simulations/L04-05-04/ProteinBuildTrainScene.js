import { FsOrder } from '../shared/FsOrder.js';
import { PROTEIN_BUILD } from '../shared/Book04Deck.js';

export class ProteinBuildTrainScene extends FsOrder {
  static BOOK = 4;
  static ARIA_LABEL = 'One bead to a working protein, first to last: the peptide bond, the fold, the unfolding and the shape that does the job.';
  static CONFIG = { ...PROTEIN_BUILD, title: 'Bead to working protein', skin: 'train', rounds: 4 };
}