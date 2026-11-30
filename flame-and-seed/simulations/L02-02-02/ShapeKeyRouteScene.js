import { FsRoute } from '../shared/FsRoute.js';
import { SHAPE_KEY } from '../shared/Book02Deck.js';

export class ShapeKeyRouteScene extends FsRoute {
  static BOOK = 2;
  static ARIA_LABEL = 'The shape key: each molecule runs through yes-or-no signals asking how many groups of clouds are round the central atom, and the train must reach the shed for its shape.';
  static CONFIG = { ...SHAPE_KEY, title: 'Which shape is it', skin: 'rail', rounds: 5 };
}
