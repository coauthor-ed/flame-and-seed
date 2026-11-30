import { FsRoute } from '../shared/FsRoute.js';
import { SIGNAL_KEY } from '../shared/Book07Deck.js';

export class SignalKeyRouteScene extends FsRoute {
  static BOOK = 7;
  static ARIA_LABEL = 'Signal channels: run each signal through yes and no gates to name the water, the ground or the air it travels in.';
  static CONFIG = { ...SIGNAL_KEY, title: 'Which channel a signal rides', skin: 'road', rounds: 6 };
}
