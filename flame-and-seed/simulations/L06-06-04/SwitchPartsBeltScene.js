import { FsSort } from '../shared/FsSort.js';
import { SWITCH_PARTS } from '../shared/Book06Deck.js';

export class SwitchPartsBeltScene extends FsSort {
  static BOOK = 6;
  static ARIA_LABEL = 'Switch parts on a conveyor: send each part to the crate for switching a gene off, switching it on, or deciding whether it can be switched at all.';
  static CONFIG = { ...SWITCH_PARTS, title: 'Pick the switches', skin: 'belt', rounds: 10 };
}