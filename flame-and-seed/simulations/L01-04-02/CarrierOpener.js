// hand-tuned (P-105-01): LED and battery wired by ledCircuit through a glass of salt water; sparks on the wire, slow ions in the water
/**
 * CarrierOpener - lesson 01-04-02 opener (motif: carriers). The same lit LED, two kinds of travellers: one in the wire, one in the glass.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ledCircuit, ring, vessel, zip } from '../shared/OpenerKit.js';
const S = 595, G = 870;

export class CarrierOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A battery, an LED and a glass of salt water are wired in a loop on a '
    + 'sunny desk. Small quick sparks run along the wire, and bigger slow blobs drift '
    + 'through the water, some one way, some the other. The LED glows. Kabir looks through '
    + 'his lens. The question appears: What really moves in the wire and the water?';
  static OPEN = opener({
    backdrop: '../../media/L01-04-02/open-bg.jpg',
    question: 'What really moves in the wire and the water?',
    duration: 10,
    camera: [[0, 700, 384, 1], [1, 700, 461, 1.25], [2.4, 850, 523, 1.6], [4.4, 700, 461, 1.25], [8, 700, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...vessel('salt', [G, S], { w: 170, h: 150, tone: 'water', level: 0.75 }),
      ...ledCircuit([580, S - 63], [580, S - 32], { probes: [[G - 50, 565], [G + 50, 565]], lit: [[0.8, 0], [1.1, 1]] }),
      ...zip('w1', [600, 520], [G - 50, 470], { t0: 1, dur: 0.6, bend: -50, tone: 'gold' }),
      ...zip('w2', [600, 520], [G - 50, 470], { t0: 1.8, dur: 0.6, bend: -50, tone: 'gold' }),
      ...zip('ion-a', [G - 40, 545], [G + 40, 545], { t0: 2.4, dur: 1.8, bend: 0, tone: 'flame' }),
      ...zip('ion-b', [G + 40, 515], [G - 40, 515], { t0: 2.6, dur: 1.8, bend: 0, tone: 'leaf' }),
      ...ring([580, S - 63 - 71], { t0: 4.4, r: 80, tone: 'gold' }),
      ...cast('kabir-lens', 'left', { t: 5, h: 0.44 }),
    ],
  });
}
