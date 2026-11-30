import { FsJudge } from '../shared/FsJudge.js';
import { CODE_MYTHS } from '../shared/Book06Deck.js';

export class CodeMythsDoorScene extends FsJudge {
  static BOOK = 6;
  static ARIA_LABEL = 'True or false: one claim about the code and the sickle-cell letter at a time; open the true door or the false door.';
  static CONFIG = { ...CODE_MYTHS, title: 'Code or mix-up', skin: 'doors', rounds: 9 };
}