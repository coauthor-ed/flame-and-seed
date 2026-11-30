import { FsOrder } from '../shared/FsOrder.js';
import { CENTRAL_DOGMA } from '../shared/Book06Deck.js';

export class CentralDogmaTrainScene extends FsOrder {
  static BOOK = 6;
  static ARIA_LABEL = 'The message in order: couple up the carriages of the copyist at work, the master book and its copies, and the chain from recipe to protein.';
  static CONFIG = { ...CENTRAL_DOGMA, title: 'From the master book', skin: 'train', rounds: 3 };
}