import { FsMatch } from '../shared/FsMatch.js';
import { ORGANELLE_JOBS } from '../shared/Book05Deck.js';

export class CellRoomsRangeScene extends FsMatch {
  static BOOK = 5;
  static ARIA_LABEL = 'A matching game: each room of the cell waits at the bottom; hit the target that names its job.';
  static CONFIG = { ...ORGANELLE_JOBS, title: 'Which room does what', skin: 'range', rounds: 8 };
}
