import { FsOrder } from '../shared/FsOrder.js';
import { CARBON_CYCLE } from '../shared/Book08Deck.js';

export class CarbonCycleTrainScene extends FsOrder {
  static BOOK = 8;
  static ARIA_LABEL = 'The carbon cycle: couple the carriages of one carbon atom round the fast loop and the slow loops, first to last.';
  static CONFIG = { ...CARBON_CYCLE, title: 'One carbon atom', skin: 'train', rounds: 3 };
}
