import { FsOrder } from '../shared/FsOrder.js';
import { BOND_LEDGER } from '../shared/Book03Deck.js';

export class BondLedgerStackScene extends FsOrder {
  static BOOK = 3;
  static ARIA_LABEL = 'An ordering game: tap the entries of the bond ledger in order, from paying to break bonds to the heat that comes out.';
  static CONFIG = { ...BOND_LEDGER, title: 'The bond ledger', skin: 'stack', rounds: 5 };
}
