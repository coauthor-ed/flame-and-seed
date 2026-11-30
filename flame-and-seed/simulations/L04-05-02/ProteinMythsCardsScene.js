import { FsJudge } from '../shared/FsJudge.js';
import { PROTEIN_MYTHS } from '../shared/Book04Deck.js';

export class ProteinMythsCardsScene extends FsJudge {
  static BOOK = 4;
  static ARIA_LABEL = 'True or false, one card at a time: peptide bonds, the direction of the chain and what the sequence actually is.';
  static CONFIG = { ...PROTEIN_MYTHS, title: 'The chain, true or false', skin: 'cards', rounds: 9 };
}