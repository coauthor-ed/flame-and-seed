import { FsOrder } from '../shared/FsOrder.js';
import { LEAF_TO_SUGAR } from '../shared/Book05Deck.js';

export class PhotonPathTrainScene extends FsOrder {
  static BOOK = 5;
  static ARIA_LABEL = 'An ordering game: tap the carriages in order to build the run from the first step to the last.';
  static CONFIG = { ...LEAF_TO_SUGAR, title: 'One photon in the leaf', skin: 'train', rounds: 3 };
}
