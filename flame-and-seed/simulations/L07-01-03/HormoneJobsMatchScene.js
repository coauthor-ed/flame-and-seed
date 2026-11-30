import { FsMatch } from '../shared/FsMatch.js';
import { HORMONE_JOBS } from '../shared/Book07Deck.js';

export class HormoneJobsMatchScene extends FsMatch {
  static BOOK = 7;
  static ARIA_LABEL = 'Hormone jobs: the messenger is named on the card at the bottom; hit the target that says what it does.';
  static CONFIG = { ...HORMONE_JOBS, title: 'What each messenger does', skin: 'range', rounds: 8 };
}
