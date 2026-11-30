import { FsOrder } from '../shared/FsOrder.js';
import { CELL_CYCLE } from '../shared/Book08Deck.js';

export class CellCycleOrderScene extends FsOrder {
  static BOOK = 8;
  static ARIA_LABEL = 'Cell cycle order: put the loop, the dance of mitosis, and the parts of the cycle in the right order.';
  static CONFIG = { ...CELL_CYCLE, title: 'The cell cycle, first to last', skin: 'stack', rounds: 3 };
}
