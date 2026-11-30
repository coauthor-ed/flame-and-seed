import { FsJudge } from '../shared/FsJudge.js';
import { BACTERIA_MYTHS } from '../shared/Book07Deck.js';

export class BacteriaMythsJudgeScene extends FsJudge {
  static BOOK = 7;
  static ARIA_LABEL = 'True or false about a colony of bacteria: judge one claim at a time; a wrong call shows the evidence.';
  static CONFIG = { ...BACTERIA_MYTHS, title: "Bacterial census", skin: 'cards', rounds: 8 };
}
