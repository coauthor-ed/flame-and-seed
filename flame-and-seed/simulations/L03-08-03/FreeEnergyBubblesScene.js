import { FsMatch } from '../shared/FsMatch.js';
import { FREE_ENERGY_TERMS } from '../shared/Book03Deck.js';

export class FreeEnergyBubblesScene extends FsMatch {
  static BOOK = 3;
  static ARIA_LABEL = 'A matching game: free-energy words drift past; tap the meaning that matches the card at the bottom.';
  static CONFIG = { ...FREE_ENERGY_TERMS, title: 'The free-energy words', skin: 'bubbles', rounds: 9 };
}
