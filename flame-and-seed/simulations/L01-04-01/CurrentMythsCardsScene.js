import { FsJudge } from '../shared/FsJudge.js';
import { CURRENT_MYTHS } from '../shared/Book01Deck.js';

export class CurrentMythsCardsScene extends FsJudge {
  static BOOK = 1;
  static ARIA_LABEL = 'Six glasses on the bench: call each card true or false, and find the claims the LED would not support.';
  static CONFIG = { ...CURRENT_MYTHS, title: 'Six glasses', skin: 'cards', rounds: 9 };
}
