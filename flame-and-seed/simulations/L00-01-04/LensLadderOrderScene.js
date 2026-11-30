import { FsOrder } from '../shared/FsOrder.js';
import { LENS_LADDER } from '../shared/Book00Deck.js';

// The slide (a01) says the lantern goes out, so the kit's fuse wording is overridden here:
// CONFIG.how for the start card, and the slip title when the timer runs out.
export class LensLadderOrderScene extends FsOrder {
  static BOOK = 0;
  static ARIA_LABEL = 'Ladder order: put the rungs of the lens ladder, and the things that sit on them, in order from biggest to smallest, before the lantern goes out.';
  static CONFIG = {
    ...LENS_LADDER, title: 'Down the lens ladder', skin: 'stack', rounds: 3,
    how: 'Tap the pieces in order, from the first to the last, to build the ladder before the lantern goes out.',
  };

  slip(info) {
    return super.slip(info?.title === 'The fuse burned out!' ? { ...info, title: 'The lantern went out!' } : info);
  }
}
