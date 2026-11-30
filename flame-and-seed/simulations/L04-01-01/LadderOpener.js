/**
 * LadderOpener - Book IV, Carbon's Ladder. A kitchen stove: steam rises from the pot, and out of
 * it a chain of carbon atoms builds itself across the wall, one rung at a time, each carbon holding
 * a hydrogen above and below: a ladder. Ajji points at it. The last carbon glows green: the same
 * chains build living things. Config for shared/ColdOpenScene.js (format: shared/ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';

const ART = '../../media/cold-open/';
const N = 8, STEP = 62, X0 = 580, Y = 268, T0 = 2.6, DT = 0.55;
const cl = (v) => Math.max(0, Math.min(1, v));
const back = (u) => { const c = 1.70158; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };

function ladder(ctx, { t, tones }) {
  ctx.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const u = cl((t - (T0 + i * DT)) / 0.4);
    if (u <= 0) continue;
    const k = back(u), x = X0 + i * STEP;
    // the bond back to the last carbon grows first
    if (i > 0) {
      ctx.strokeStyle = tones.dark; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(x - STEP, Y); ctx.lineTo(x - STEP + STEP * Math.min(1, u * 1.6), Y); ctx.stroke();
    }
    // the rungs: a hydrogen above and below
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, Y - 40 * k); ctx.lineTo(x, Y + 40 * k); ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.fillStyle = tones.dark;
      ctx.beginPath(); ctx.arc(x, Y + s * 42 * k, 12 * k, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = tones.lite;
      ctx.beginPath(); ctx.arc(x, Y + s * 42 * k, 9 * k, 0, Math.PI * 2); ctx.fill();
    }
    const alive = i === N - 1 ? cl((t - 8.0) / 0.6) : 0;
    ctx.fillStyle = tones.dark;
    ctx.beginPath(); ctx.arc(x, Y, 21 * k, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = alive > 0 ? tones.leaf : tones.smoke;
    ctx.globalAlpha = alive > 0 ? alive : 1;
    ctx.beginPath(); ctx.arc(x, Y, 16 * k, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export class LadderOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = "Opening film for Book IV. Steam rises from a pot on a kitchen stove, and a chain "
    + 'of carbon atoms builds itself across the wall one step at a time, each carbon holding a hydrogen '
    + 'above and below, like the rungs of a ladder. Ajji points at it and the last carbon glows green. '
    + "The title appears: Book IV, Carbon's Ladder.";
  static OPEN = {
    world: [1344, 768],
    backdrop: '../../media/part-04/opener-bg.jpg',
    duration: 12,
    tail: 5,
    camera: [
      [0, 560, 384, 1.0], [2.2, 760, 300, 1.35, 'inOut'], [8.4, 800, 300, 1.3],
      [10.0, 672, 384, 1.0, 'inOut'],
    ],
    layers: [
      { id: 'steam1', kind: 'smoke', at: [430, 232], t0: 0.4, dur: 1.8, rise: 150 },
      { id: 'steam2', kind: 'smoke', at: [470, 232], t0: 1.6, dur: 1.8, rise: 140 },
      { id: 'steam3', kind: 'smoke', at: [520, 240], t0: 2.4, dur: 1.4, rise: 60 },
      { id: 'ladder', kind: 'draw', at: [0, 0], draw: ladder },
      { id: 'ajji', space: 'screen', src: ART + 'ajji-point-explain.webp', at: [0, 1], anchor: [0, 1], h: 0.55,
        x: [[4.2, -0.5], [5.0, 0, 'back']] },
      { id: 'life', kind: 'ring', at: [X0 + (N - 1) * STEP, Y], t0: 8.0, r: 90, tone: 'leaf' },
    ],
    letters: {
      at: [0.5, 0.16], size: 44, t0: 9.6, per: 0.16,
      lines: [[['Book', 'gold'], ['IV', 'gold']], [["Carbon's"], ['Ladder']]],
    },
  };
}
