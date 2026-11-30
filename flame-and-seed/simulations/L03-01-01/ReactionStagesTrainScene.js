import { FsOrder } from '../shared/FsOrder.js';
import { REACTION_STAGES } from '../shared/Book03Deck.js';

export class ReactionStagesTrainScene extends FsOrder {
  static BOOK = 3;
  static ARIA_LABEL = 'An ordering game: tap the stages of a reaction, from the sealed bottle to the products, in the right order.';
  static CONFIG = { ...REACTION_STAGES, title: 'A reaction, first to last', skin: 'train', rounds: 5 };
}
