import { FsMatch } from '../shared/FsMatch.js';
import { COURSE_TERMS } from '../shared/Book09Deck.js';

export class CourseModelsMatchScene extends FsMatch {
  static BOOK = 9;
  static ARIA_LABEL = 'The six pictures on the notebook wall: the Hill, the Tug-of-War, the Crowd, Lock and Shape, the Tape and the Ledger. Tap what each one is for.';
  static CONFIG = { ...COURSE_TERMS, title: 'The wall of pictures', skin: 'range', rounds: 6 };
}