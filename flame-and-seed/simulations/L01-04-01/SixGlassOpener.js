// hand-tuned (P-105-01): LED and battery wired by ledCircuit; the probe ends dip into each glass in turn
/**
 * SixGlassOpener - lesson 01-04-01 opener (motif: led-test). Two wire ends dipped into glass after glass, and the LED lights only once.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ledCircuit, ring, vessel } from '../shared/OpenerKit.js';
const S = 690;
const PX = [[2.2, 0], [2.6, 140], [3.6, 140], [4, 280]];
const PY = [[0.8, -130], [1.2, 0], [2.1, 0], [2.3, -130], [2.5, -130], [2.7, 0], [3.5, 0], [3.7, -130], [3.9, -130], [4.1, 0]];

export class SixGlassOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Three glasses stand in a row on a table in candlelight. Two wire ends '
    + 'from a battery and an LED dip into the first glass: nothing. The second: nothing. '
    + 'The third: the LED glows. Kabir stands with hands on hips. The question appears: '
    + 'Water conducts, everyone says. Does it really?';
  static OPEN = opener({
    backdrop: '../../media/L01-04-01/open-bg.jpg',
    question: 'Water conducts, everyone says. Does it really?',
    duration: 10,
    camera: [[0, 700, 384, 1], [1, 700, 473, 1.3], [6.4, 700, 484, 1.35], [8, 700, 384, 1]],
    night: [[0, 0.5]],
    layers: [
      ...vessel('g1', [440, S], { w: 80, h: 120, tone: 'water', level: 0.8 }),
      ...vessel('g2', [580, S], { w: 80, h: 120, tone: 'water', level: 0.8 }),
      ...vessel('g3', [720, S], { w: 80, h: 120, tone: 'water', level: 0.8 }),
      ...ledCircuit([950, 626], [950, S - 32], { probes: [[426, 668], [454, 668]], px: PX, py: PY, lit: [[4.05, 0], [4.3, 1]] }),
      ...ring([950, 555], { t0: 4.1, r: 80, tone: 'gold' }),
      ...cast('kabir-hands-hips', 'left', { t: 4.8, h: 0.42 }),
    ],
  });
}
