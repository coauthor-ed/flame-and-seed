import { FsJudge } from '../shared/FsJudge.js';
import { HUMP_MYTHS } from '../shared/Book03Deck.js';

export class HumpMythsDoorsScene extends FsJudge {
  static BOOK = 3;
  static ARIA_LABEL = 'A true-or-false game about the activation-energy hump: open the true door or the false door before the candle burns down.';
  static CONFIG = { ...HUMP_MYTHS, title: 'The hump', skin: 'doors', rounds: 10 };
}
