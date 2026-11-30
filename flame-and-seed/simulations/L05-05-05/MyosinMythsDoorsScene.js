import { FsJudge } from '../shared/FsJudge.js';
import { MYOSIN_MYTHS } from '../shared/Book05Deck.js';

export class MyosinMythsDoorsScene extends FsJudge {
  static BOOK = 5;
  static ARIA_LABEL = 'A true-or-false game: one statement about a muscle and its sugar waits at two doors; open the right door before the candle burns down.';
  static CONFIG = { ...MYOSIN_MYTHS, title: 'Rigor, myth or fact', skin: 'doors', rounds: 10 };
}
