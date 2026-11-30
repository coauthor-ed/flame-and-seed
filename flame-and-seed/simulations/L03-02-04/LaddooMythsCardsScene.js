import { FsJudge } from '../shared/FsJudge.js';
import { LADDOO_MYTHS } from '../shared/Book03Deck.js';

export class LaddooMythsCardsScene extends FsJudge {
  static BOOK = 3;
  static ARIA_LABEL = 'A true-or-false game about the limiting reagent: call each kitchen statement true or false; a wrong call shows the evidence.';
  static CONFIG = { ...LADDOO_MYTHS, title: 'What runs out first', skin: 'cards', rounds: 10 };
}
