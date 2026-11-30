/**
 * LongGameOpener - Book VIII, The Long Game. A rainy lane seen from the verandah. One seed lies on
 * the floor; it makes two copies of itself, each of those makes two, and so on: 1, 2, 4, 8 seeds
 * in a family tree across the floor. Ajji, who has seen many generations, watches.
 * Config for shared/ColdOpenScene.js (format: shared/ColdOpenScene.md); world 1344 x 768.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';

const ART = '../../media/cold-open/';
const ROOT = [700, 616], ROW = 40, T0 = 2.4, GEN = 1.6;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
// generation g has 2^g seeds, spread wider each row
const pos = (g, i) => {
  const n = 2 ** g, span = [0, 150, 300, 520][g];
  return [ROOT[0] + (n === 1 ? 0 : -span / 2 + (span * i) / (n - 1)), ROOT[1] + g * ROW];
};

function seed(ctx, x, y, k, tones) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.3); ctx.scale(1.35 * k, 1.35 * k);
  ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.seed;
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.ellipse(-8, 0, 1.5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function family(ctx, { t, tones }) {
  for (let g = 0; g < 4; g++) {
    const tg = T0 + g * GEN;
    for (let i = 0; i < 2 ** g; i++) {
      const [x, y] = pos(g, i);
      const [px, py] = g ? pos(g - 1, Math.floor(i / 2)) : [x, y - 60];
      const u = sm(cl((t - tg) / 0.7));
      if (u <= 0) continue;
      if (g) {
        ctx.strokeStyle = tones.lite; ctx.globalAlpha = 0.6; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (x - px) * u, py + (y - py) * u); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      seed(ctx, px + (x - px) * u, py + (y - py) * u, g ? 0.6 + 0.4 * u : u, tones);
    }
  }
}

export class LongGameOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film for Book VIII. Rain falls on a lane seen from a verandah. One seed on '
    + 'the floor makes two copies of itself, each of those makes two, then two again: one, two, four, '
    + 'eight seeds in a family tree. Ajji watches. The title appears: Book VIII, The Long Game.';
  static OPEN = {
    world: [1344, 768],
    backdrop: '../../media/part-08/opener-bg.jpg',
    duration: 12,
    tail: 5,
    night: [[0, 0.22], [12, 0.22]],
    rain: { count: 50, floor: 590, slant: 0.18 },
    camera: [
      [0, 672, 384, 1.0], [2.0, 700, 560, 1.5, 'inOut'], [8.4, 700, 600, 1.4],
      [10.0, 672, 400, 1.0, 'inOut'],
    ],
    layers: [
      { id: 'ajji', space: 'screen', src: ART + 'ajji-arms-folded.webp', at: [1, 1], anchor: [1, 1], h: 0.62,
        x: [[1.0, 0.4], [1.8, 0, 'out']] },
      { id: 'family', kind: 'draw', front: true, at: [0, 0], draw: family },
      { id: 'first', kind: 'ring', front: true, at: ROOT, t0: T0 + 0.4, r: 60, tone: 'leaf' },
      { id: 'many', kind: 'ring', front: true, at: [ROOT[0], ROOT[1] + 3 * ROW], t0: T0 + 3 * GEN + 0.5, r: 300, tone: 'leaf' },
    ],
    letters: {
      at: [0.5, 0.16], size: 44, t0: 9.6, per: 0.16,
      lines: [[['Book', 'gold'], ['VIII', 'gold']], [['The'], ['Long'], ['Game']]],
    },
  };
}
