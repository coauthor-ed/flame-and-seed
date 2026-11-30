import { FsJudge } from '../shared/FsJudge.js';
import { MOLECULE_FORCES_MYTHS } from '../shared/Book02Deck.js';

export class ForcesMythsJudgeScene extends FsJudge {
  static BOOK = 2;
  static ARIA_LABEL = 'The three pulls between molecules: judge one sentence at a time and open the TRUE or the FALSE door before the candle burns down.';
  static CONFIG = { ...MOLECULE_FORCES_MYTHS, title: 'Hydrogen, dipole, dispersion', skin: 'doors', rounds: 9 };
}
