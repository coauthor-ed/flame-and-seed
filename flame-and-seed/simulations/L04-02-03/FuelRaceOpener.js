// hand-tuned (P-105-04): the three fuel heaps, the stands and the cups are drawn here
/**
 * FuelRaceOpener - lesson 04-02-03 opener (motif: heat-race). Three equal heaps of fuel (wood,
 * coal, wax) burn under three equal cups of water on stands. The cups start to boil one after
 * another: the race is on.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, heat, vessel, bubbles, steam } from '../shared/OpenerKit.js';

const S = 556, XS = [420, 672, 924], CUP = S - 120, BOIL = [3.0, 3.6, 4.4];
const FUEL = ['seed', 'dark', 'gold'];
const stands = { id: 'stands', kind: 'draw', at: [0, 0], draw(ctx, { tones }) {
  XS.forEach((x, k) => {
    // the heap: a low mound of three lumps, the same size each time
    for (const [dx, dy, r] of [[-26, -10, 16], [24, -10, 16], [0, -22, 17]]) {
      ctx.fillStyle = tones[FUEL[k]]; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x + dx, S + dy, r * 1.3, r * 0.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // the stand: a ring on two legs
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 70, S); ctx.lineTo(x - 58, CUP); ctx.lineTo(x + 58, CUP); ctx.lineTo(x + 70, S); ctx.stroke();
  });
} };

export class FuelRaceOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On a counter stand three equal cups of water on stands, each over an '
    + 'equal small heap of fuel: wood, coal and wax. The three fires light. The water in one cup starts '
    + 'to bubble first, then the second, then the third. Ajji holds up one finger. The question '
    + 'appears: Which fuel gives the most heat per gram?';
  static OPEN = opener({
    backdrop: '../../media/L04-02-03/open-bg.jpg',
    question: 'Which fuel gives the most heat per gram?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 430, 1.2], [6.5, 672, 436, 1.2], [8, 672, 384, 1]],
    night: [[0, 0.2]],
    layers: [
      stands,
      ...heat([XS[0], S - 30], { w: 70, n: 4, h: 55, t0: 0.8, light: 160 }),
      ...heat([XS[1], S - 30], { w: 70, n: 4, h: 55, t0: 1.0, light: 160 }),
      ...heat([XS[2], S - 30], { w: 70, n: 4, h: 55, t0: 1.2, light: 160 }),
      ...vessel('cup-1', [XS[0], CUP], { w: 110, h: 100, level: 0.75, tone: 'water' }),
      ...vessel('cup-2', [XS[1], CUP], { w: 110, h: 100, level: 0.75, tone: 'water' }),
      ...vessel('cup-3', [XS[2], CUP], { w: 110, h: 100, level: 0.75, tone: 'water' }),
      ...bubbles([XS[1], CUP - 8], { t0: BOIL[0], dur: 5, n: 14, r: 12, rise: 60, w: 70 }),
      ...bubbles([XS[0], CUP - 8], { t0: BOIL[1], dur: 5, n: 10, r: 12, rise: 60, w: 70 }),
      ...bubbles([XS[2], CUP - 8], { t0: BOIL[2], dur: 5, n: 7, r: 12, rise: 60, w: 70 }),
      ...steam([XS[1], CUP - 100], { t0: BOIL[0] + 0.6, t1: 10, n: 4, rise: 90, w: 70, a: 0.35 }),
      ...ring([XS[1], CUP - 50], { t0: 5.6, r: 120, tone: 'flame' }),
      ...cast('ajji-hold-up', 'left', { t: 5.0, h: 0.43 }),
    ],
  });
}
