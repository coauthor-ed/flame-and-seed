import { FsJudge } from '../shared/FsJudge.js';
import { LAMARCK_SELECTION } from '../shared/Book08Deck.js';

export class LamarckDoorsScene extends FsJudge {
  static BOOK = 8;
  static ARIA_LABEL = 'Myth or fact about Lamarck, use and disuse, and what natural selection really is: open the true door or the false door.';
  static CONFIG = { ...LAMARCK_SELECTION, title: 'Myths about mice and finches', skin: 'doors', rounds: 8 };
}
