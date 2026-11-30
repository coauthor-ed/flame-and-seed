import { FsJudge } from '../shared/FsJudge.js';
import { COURSE_MYTHS } from '../shared/Book09Deck.js';

export class CourseMythsJudgeScene extends FsJudge {
  static BOOK = 9;
  static ARIA_LABEL = 'Twelve cards of things Kabir has said across the course. Open one door and say whether the saying on the other side is true.';
  static CONFIG = { ...COURSE_MYTHS, title: "Kabir's sayings", skin: 'doors', rounds: 10 };
}