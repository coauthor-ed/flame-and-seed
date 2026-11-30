import { FsJudge } from '../shared/FsJudge.js';
import { BOOK08_MYTHS } from '../shared/Book08Deck.js';

export class Book08MythsCardsScene extends FsJudge {
  static BOOK = 8;
  static ARIA_LABEL = 'Book VIII myth set: swipe the card right if it is true, left if it is false.';
  static CONFIG = { ...BOOK08_MYTHS, title: 'The myth set, one last time', skin: 'cards', rounds: 10 };
}
