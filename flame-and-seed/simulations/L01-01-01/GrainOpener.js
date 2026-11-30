/**
 * GrainOpener - Book I, The Grain of Things. Night kitchen: the lamp comes on over Ajji's balance.
 * A match lights a tuft of steel wool on the pan; it burns and smokes; a glass comes down and
 * seals it. The flame dies, the smoke settles back as gold grains onto the wool, and the pan
 * rings: nothing that burned has gone anywhere. Config for shared/ColdOpenScene.js
 * (format: shared/ColdOpenScene.md); world units are the backdrop's pixels (1344 x 768).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';

const ART = '../../media/cold-open/';
const PAN = [672, 478];   // top of the balance's pan
const hz = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

// The steel wool: a loose tangle of loops that goes dark as it burns.
function wool(ctx, { t, tones }) {
  const burnt = cl((t - 4.0) / 3.5);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const x = (hz(i, 1) - 0.5) * 70, y = -8 - hz(i, 2) * 18;
    ctx.strokeStyle = burnt > 0.5 ? tones.dark : tones.smoke;
    ctx.beginPath();
    ctx.ellipse(x, y, 10 + 8 * hz(i, 3), 5 + 4 * hz(i, 4), hz(i, 5) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  // embers crawl through it while it burns
  const ember = cl((t - 3.4) / 0.4) * (1 - cl((t - 7.6) / 0.8));
  if (ember > 0) {
    ctx.fillStyle = tones.flame;
    for (let i = 0; i < 9; i++) {
      const a = ember * (0.5 + 0.5 * Math.sin(t * 9 + i * 2.1));
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc((hz(i, 6) - 0.5) * 60, -6 - hz(i, 7) * 18, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// The smoke inside the glass settles back down as grains of gold, onto the wool.
function grains(ctx, { t, tones }) {
  if (t < 7.4) return;
  ctx.fillStyle = tones.gold;
  for (let i = 0; i < 16; i++) {
    const t0 = 7.4 + hz(i, 1) * 1.6;
    const u = sm(cl((t - t0) / 1.6));
    if (t < t0) continue;
    const x0 = (hz(i, 2) - 0.5) * 130, y0 = -60 - hz(i, 3) * 80;
    const x1 = (hz(i, 4) - 0.5) * 64, y1 = -8 - hz(i, 5) * 16;
    const x = x0 + (x1 - x0) * u + Math.sin(t * 2 + i) * 10 * (1 - u);
    const y = y0 + (y1 - y0) * u;
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export class GrainOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film for Book I. At night a lamp comes on over a kitchen balance. A match '
    + 'lights a tuft of steel wool on the pan and it burns and smokes. A glass comes down over it. The '
    + 'flame dies and the smoke settles back onto the wool as grains of gold. The title appears: Book I, '
    + 'The Grain of Things.';
  static OPEN = {
    world: [1344, 768],
    backdrop: '../../media/part-01/opener-bg.jpg',
    duration: 13,
    tail: 5,
    night: [[0, 0.72], [1.0, 0.72], [1.7, 0.3, 'out'], [13, 0.3]],
    camera: [
      [0, 672, 400, 1.0], [2.0, 672, 440, 1.25], [4.2, 672, 440, 1.7, 'inOut'],
      [10.4, 672, 430, 1.6], [12.0, 672, 400, 1.05, 'inOut'],
    ],
    layers: [
      { id: 'wool', kind: 'draw', at: PAN, draw: wool },
      { id: 'smoke1', kind: 'smoke', at: [672, 450], t0: 4.0, dur: 1.6, rise: 130 },
      { id: 'smoke2', kind: 'smoke', at: [660, 452], t0: 4.9, dur: 1.6, rise: 140 },
      { id: 'smoke3', kind: 'smoke', at: [684, 452], t0: 6.4, dur: 1.4, rise: 110 },
      { id: 'glass', kind: 'glass', at: [672, 490], w: 210, h: 170,
        y: [[5.4, -620], [6.5, 0, 'inOut']] },
      { id: 'kabir', space: 'screen', src: ART + 'kabir-peer.webp', at: [1, 1], anchor: [1, 1], h: 0.42,
        x: [[6.6, 0.5], [7.4, 0, 'back']] },
      { id: 'lamp', kind: 'glow', front: true, at: [672, 272], r: 300, tone: 'warm', light: 640, lightAt: 0,
        alpha: [[1.0, 0], [1.5, 1, 'out']] },
      { id: 'flame', front: true, src: ART + 'prop-diya.webp', crop: [0.377, 0.02, 0.658, 0.428], at: [672, 468],
        anchor: [0.5, 1], h: 74, flicker: 1, light: 300, lightAt: 0.5,
        scale: [[3.1, 0], [3.6, 1, 'back'], [6.6, 1.05], [8.0, 0.15, 'inOut'], [8.5, 0]] },
      { id: 'match', front: true, src: ART + 'prop-matchstick-lit.webp', at: [672, 450], anchor: [0.82, 0.18],
        h: 150, light: 220, lightAt: 0,
        x: [[1.7, -520], [2.9, -6, 'out'], [3.4, -6], [4.3, -560, 'in']],
        y: [[1.7, 240], [2.9, 8, 'out'], [3.4, 8], [4.3, 300, 'in']], alpha: [[4.1, 1], [4.3, 0]] },
      { id: 'grains', kind: 'draw', front: true, at: PAN, draw: grains },
      { id: 'kept', kind: 'ring', front: true, at: PAN, t0: 9.6, r: 150, tone: 'gold' },
    ],
    letters: {
      at: [0.5, 0.16], size: 44, t0: 10.3, per: 0.16,
      lines: [[['Book', 'gold'], ['I', 'gold']], [['The'], ['Grain'], ['of'], ['Things']]],
    },
  };
}
