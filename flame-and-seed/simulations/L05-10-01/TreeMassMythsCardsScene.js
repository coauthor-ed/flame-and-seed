import { FsJudge } from '../shared/FsJudge.js';
import { TREE_MASS_MYTHS } from '../shared/Book05Deck.js';

export class TreeMassMythsCardsScene extends FsJudge {
  static BOOK = 5;
  static ARIA_LABEL = 'A true-or-false game: one claim about a tree and its mass waits as a card; swipe or tap true or false.';
  static CONFIG = { ...TREE_MASS_MYTHS, title: "Where a tree gets its mass", skin: 'cards', rounds: 10 };
}
