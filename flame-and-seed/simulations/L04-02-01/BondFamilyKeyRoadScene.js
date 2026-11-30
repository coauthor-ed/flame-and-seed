import { FsRoute } from '../shared/FsRoute.js';
import { BOND_FAMILY_KEY } from '../shared/Book04Deck.js';

export class BondFamilyKeyRoadScene extends FsRoute {
  static BOOK = 4;
  static ARIA_LABEL = 'The alkane key: run each molecule down the gates - is it carbon and hydrogen only, is every bond single, and is the chain open.';
  static CONFIG = { ...BOND_FAMILY_KEY, title: 'The alkane key', skin: 'road', rounds: 9 };
}