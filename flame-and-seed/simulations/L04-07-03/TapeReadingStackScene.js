import { FsOrder } from '../shared/FsOrder.js';
import { TAPE_READING } from '../shared/Book04Deck.js';

export class TapeReadingStackScene extends FsOrder {
  static BOOK = 4;
  static ARIA_LABEL = 'Reading the Tape, first to last: a strand folding back on itself, the pairs that zip, and the shape they make.';
  static CONFIG = { ...TAPE_READING, title: 'Folding the tape', skin: 'stack', rounds: 4 };
}