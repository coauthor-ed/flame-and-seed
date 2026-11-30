import { FsMatch } from '../shared/FsMatch.js';
import { ATP_CYCLE } from '../shared/Book04Deck.js';

export class AtpCycleBubblesScene extends FsMatch {
  static BOOK = 4;
  static ARIA_LABEL = 'The coin and its partners: ATP, ADP and what every piece of the spend and recharge cycle is for.';
  static CONFIG = { ...ATP_CYCLE, title: 'The coin and its partners', skin: 'bubbles', rounds: 9 };
}