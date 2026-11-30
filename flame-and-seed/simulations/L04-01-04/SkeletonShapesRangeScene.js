import { FsMatch } from '../shared/FsMatch.js';
import { SKELETON_SHAPES } from '../shared/Book04Deck.js';

export class SkeletonShapesRangeScene extends FsMatch {
  static BOOK = 4;
  static ARIA_LABEL = 'Name the shape: a carbon skeleton and the shapes it can take, and what a skeleton drawing tells you about the hydrogens.';
  static CONFIG = { ...SKELETON_SHAPES, title: 'Name the skeleton', skin: 'range', rounds: 11 };
}