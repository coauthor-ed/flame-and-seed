/**
 * PrologueColdOpen - the first thing a learner sees: the course question, told without words
 * until the last line. A dark monsoon verandah; a match lights the diya; the flame leans in the
 * wind and stands up again, eats (oil drops, it gulps), breathes (a glass comes down, it shrinks
 * to a bead and smokes; the glass lifts, it gasps back), grows (more oil, it grows tall). Then
 * Ajji holds up one dry seed: still. A drop of water, and it sprouts. The question lands.
 *
 * All of it is config for shared/ColdOpenScene.js (format: shared/ColdOpenScene.md). World
 * units are the backdrop's pixels (1344 x 768); screen layers use fractions of the frame.
 * Art: the owner's cutouts as they are (media/cold-open/, copies of story/cast/cutouts/).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';

const ART = '../../media/cold-open/';
const WICK = [675, 377];        // where the flame stands on the brass diya
// The flame's size through the film: born, three gulps, starved under the glass, the gasp, grown.
const FLAME = [
  [3.25, 0], [3.8, 1, 'back'],
  [7.78, 1], [7.92, 1.3, 'out'], [8.3, 1.03],
  [8.78, 1.03], [8.92, 1.34, 'out'], [9.3, 1.06],
  [9.78, 1.06], [9.92, 1.38, 'out'], [10.3, 1.1],
  [11.5, 1.1], [13.2, 0.17, 'inOut'], [14.05, 0.14], [14.5, 1.5, 'out'], [15.1, 1.12],
  [15.9, 1.12], [17.6, 1.75, 'inOut'], [19.4, 1.6], [21.5, 1.32], [27.5, 1.32],
];
const HAND = ['ajji', 0.8, 0.21];   // Ajji's fingertips, as a point of her cutout

export class PrologueColdOpen extends ColdOpenScene {
  static CONTINUOUS = false;   // the film ends; ColdOpenScene.busy() covers it and the tail
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On a dark, rainy verandah a match lights a brass diya. The '
    + 'flame leans in the wind, takes in drops of oil, nearly dies under a glass and comes back, '
    + 'then grows. Ajji holds up a dry seed. A drop of water falls on it and it sprouts. The '
    + 'question appears: why is a seed alive when a flame is not?';
  static OPEN = {
    world: [1344, 768],
    backdrop: '../../media/part-00/cold-open-bg.jpg',
    duration: 27.5,
    tail: 9,
    night: [[0, 0.84], [3.3, 0.84], [4.4, 0.78], [18.5, 0.74], [24.5, 0.62], [26.5, 0.52]],
    rain: { count: 64, floor: 490, slant: [[4.8, 0.3], [5.4, -0.22, 'out'], [6.6, 0.3]] },
    camera: [
      [0, 675, 400, 1.12], [3.0, 675, 404, 1.2], [4.6, 660, 410, 1.3],
      [7.0, 640, 415, 1.5, 'inOut'], [17.6, 640, 412, 1.56],
      [19.2, 567, 395, 1.12, 'inOut'], [22.2, 560, 395, 1.16], [24.2, 548, 396, 1.24],
      [26.5, 575, 392, 1.08, 'inOut'],
    ],
    layers: [
      { id: 'bowl', src: ART + 'prop-diya.webp', crop: [0, 0.428, 1, 1], at: [675, 512], anchor: [0.5, 1], h: 136 },
      { id: 'gust', kind: 'wind', at: [675, 320], t0: 4.8, dur: 1.5, span: 820, spread: 230, n: 4 },
      { id: 'glass', kind: 'glass', at: [675, 514], w: 290, h: 300,
        y: [[10.5, -560], [11.5, 0, 'inOut'], [13.4, 0], [14.1, -560, 'in']] },
      { id: 'kabir', space: 'screen', src: ART + 'kabir-chin-in-hands.webp', at: [1, 1], anchor: [1, 1], h: 0.36,
        y: [[5.2, 0.5], [5.9, 0.03, 'back']] },   // 0.03: the cutout's own wooden strip sits below the frame
      { id: 'ajji', space: 'screen', src: ART + 'ajji-hold-up.webp', at: [0, 1], anchor: [0, 1], h: 0.62,
        x: [[18.6, -0.5], [19.5, 0, 'out']] },
      // Lights and what they light: drawn over the dark.
      { id: 'glow', kind: 'glow', front: true, on: ['flame', 0.5, 0.55], r: 330, scale: FLAME },
      { id: 'flame', front: true, src: ART + 'prop-diya.webp', crop: [0.377, 0.02, 0.658, 0.428], at: WICK,
        anchor: [0.5, 1], h: 97, flicker: 1, light: 520, lightAt: 0.5, scale: FLAME,
        skew: [[4.9, 0], [5.5, 0.6, 'out'], [6.1, -0.14], [6.5, 0.05], [6.8, 0],
          [14.3, 0], [14.6, 0.16, 'out'], [15.0, 0]] },
      { id: 'match', front: true, src: ART + 'prop-matchstick-lit.webp', at: [675, 360], anchor: [0.82, 0.18],
        h: 170, light: 250, lightAt: 0,
        x: [[1.4, -520], [3.1, -6, 'out'], [3.7, -6], [4.7, -560, 'in']],
        y: [[1.4, 240], [3.1, 8, 'out'], [3.7, 8], [4.7, 300, 'in']], alpha: [[4.55, 1], [4.75, 0]] },
      { id: 'oil', kind: 'drops', front: true, at: [675, 150], to: [0, 232], r: 9, tone: 'gold', dur: 0.5,
        times: [7.3, 8.3, 9.3, 15.6, 15.85, 16.1, 16.35, 16.6, 16.85, 17.1] },
      { id: 'smoke', kind: 'smoke', front: true, at: [675, 368], t0: 12.9, dur: 1.5, rise: 110 },
      { id: 'dry', kind: 'seed', front: true, space: 'screen', on: HAND, h: 0.07, rot: -0.35,
        scale: [[22.3, 1], [22.9, 1.5, 'out']], alpha: [[22.5, 1], [23.0, 0]] },
      { id: 'water', kind: 'drops', front: true, space: 'screen', on: HAND, y: -0.46, to: [0, 0.43],
        r: 0.016, tone: 'water', dur: 0.55, times: [21.3] },
      { id: 'sprout', front: true, space: 'screen', src: ART + 'prop-moong-sprout.webp',
        on: ['ajji', 0.85, 0.15], anchor: [0.7, 0.33], h: 0.18, rot: -0.55, reveal: { at: [0.43, 0.3], r: [[22.4, 0], [24.0, 0.75, 'out']] },
        scale: [[22.4, 0.8], [23.2, 1.12, 'out'], [23.7, 1]] },
      { id: 'alive', kind: 'ring', front: true, space: 'screen', on: HAND, t0: 23.3, r: 0.16, tone: 'leaf' },
    ],
    letters: {
      at: [0.5, 0.15], size: 46, t0: 24.9, per: 0.15,
      lines: [
        [['Why'], ['is'], ['a'], ['seed', 'leaf'], ['alive']],
        [['when'], ['a'], ['flame', 'flame'], ['is'], ['not?']],
      ],
    },
  };
}
