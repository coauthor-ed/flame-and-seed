import { FsOrder } from '../shared/FsOrder.js';
import { NERVE_IMPULSE } from '../shared/Book07Deck.js';

export class NerveImpulseOrderScene extends FsOrder {
  static BOOK = 7;
  static ARIA_LABEL = 'A nerve impulse in order: couple the train from the first step of the wave to the last.';
  static CONFIG = { ...NERVE_IMPULSE, title: 'The wave down the cable', skin: 'train', rounds: 3 };
}
