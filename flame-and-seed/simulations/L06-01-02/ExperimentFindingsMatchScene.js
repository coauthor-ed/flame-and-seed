import { FsMatch } from '../shared/FsMatch.js';
import { EXPERIMENT_FINDINGS } from '../shared/Book06Deck.js';

export class ExperimentFindingsMatchScene extends FsMatch {
  static BOOK = 6;
  static ARIA_LABEL = 'Who found what: each finding is read out; hit the target naming the scientist or pair who found it.';
  static CONFIG = { ...EXPERIMENT_FINDINGS, title: 'Who found what', skin: 'range', rounds: 8 };
}