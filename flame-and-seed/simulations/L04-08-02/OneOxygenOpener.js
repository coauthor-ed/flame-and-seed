// hand-tuned (P-105-04): the dry seed is drawn here; the seedling is the kit preset, both on the table
/**
 * OneOxygenOpener - lesson 04-08-02 opener (motif: wilt-wait). A green seedling in a pot and a dry
 * seed stand side by side on a table. In a few seconds the seedling wilts. The dry seed waits
 * beside it and does not change at all.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, seedling } from '../shared/OpenerKit.js';

const S = 612, DX = 500, PX = 740;

const seed = { id: 'seed', kind: 'draw', at: [0, 0], draw(ctx, { tones }) {
  const A = ctx.globalAlpha, y = S - 22;
  ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.3;
  ctx.beginPath(); ctx.ellipse(DX, S - 2, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; ctx.fillStyle = tones.seed; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(DX, y, 35, 22, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.arc(DX - 18, y - 4, 4, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * 0.45; ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.ellipse(DX + 10, y - 10, 11, 5, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
} };

export class OneOxygenOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A green seedling in a pot and a dry seed stand side by side on a table. '
    + 'In a few seconds the seedling wilts. The dry seed waits beside it and does not change at all. Ajji '
    + 'holds something up. The question appears: Why does one tape last longer than the other?';
  static OPEN = opener({
    backdrop: '../../media/L04-08-02/open-bg.jpg',
    question: 'Why does one tape last longer than the other?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 630, 466, 1.3], [6.5, 630, 470, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      seed,
      ...seedling([PX, S], { h: 200, droop: [[1.6, 0], [4.2, 1]] }),
      ...ring([DX, S - 30], { t0: 5.4, r: 90, tone: 'warm' }),
      ...cast('ajji-hold-up', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
