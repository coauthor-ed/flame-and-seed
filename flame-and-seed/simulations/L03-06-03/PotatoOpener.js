// hand-tuned (P-105-03): the potato piece on its thread, two glasses, foam from the kit
/**
 * PotatoOpener - lesson 03-06-03 opener (motif: foam-up). A glass of peroxide sits calm. A small
 * potato piece drops in and the glass foams over. The same piece is lifted out on its thread,
 * whole, and dropped into a fresh glass, which foams over too.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, bubbles, cast, foam, kv, ring, vessel } from '../shared/OpenerKit.js';

const S = 520, A = 620, B = 880, W = 130, H = 190;
const PX = [[0, A], [4.6, A], [5.2, B]];
const PY = [[0, S - 330], [1.3, S - 330], [1.75, S - 26, 'in'], [4.0, S - 26], [4.6, S - 290], [5.2, S - 290], [5.65, S - 26, 'in']];
const potato = { id: 'potato', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const x = kv(PX, t), y = kv(PY, t), a = ctx.globalAlpha;
  // the thread it hangs from
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.globalAlpha = a * 0.7;
  ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x, 0); ctx.stroke();
  ctx.globalAlpha = a;
  ctx.fillStyle = tones.gold; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 20, y - 12); ctx.quadraticCurveTo(x - 4, y - 22, x + 20, y - 12);
  ctx.quadraticCurveTo(x + 26, y + 4, x + 14, y + 14); ctx.quadraticCurveTo(x - 6, y + 20, x - 20, y + 10);
  ctx.quadraticCurveTo(x - 28, y, x - 20, y - 12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.seed;
  for (const [dx, dy] of [[-8, -4], [7, 3], [-2, 9]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.5, 0, Math.PI * 2); ctx.fill(); }
} };

export class PotatoOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A glass of peroxide sits calm on a tiled ledge. A small piece of potato '
    + 'on a thread drops in, and the glass foams up and over its rim. The same piece is lifted out, '
    + 'still whole, and lowered into a fresh glass, which foams over too. Ajji holds it up. The '
    + 'question appears: Why is the potato not used up?';
  static OPEN = opener({
    backdrop: '../../media/L03-06-03/open-bg.jpg',
    question: 'Why is the potato not used up?',
    duration: 10,
    camera: [[0,672,384,1],[1,760,408,1.35],[6.5,760,408,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...vessel('glass-a', [A, S], { w: W, h: H, level: 0.6, tone: 'water' }),
      ...vessel('glass-b', [B, S], { w: W, h: H, level: 0.6, tone: 'water' }),
      ...bubbles([A, S - 14], { t0: 1.8, dur: 6, n: 26, w: W - 40, rise: 100 }),
      ...bubbles([B, S - 14], { t0: 5.7, dur: 4, n: 22, w: W - 40, rise: 100 }),
      potato,
      ...foam([A, S - H + 4], { t0: 1.85, grow: 1.3, w: W - 6, up: 80, spill: 120 }),
      ...foam([B, S - H + 4], { t0: 5.75, grow: 1.2, w: W - 6, up: 80, spill: 120 }),
      ...ring([B, S - 290], { t0: 4.7, r: 70, tone: 'warm' }),
      ...cast('ajji-hold-up', 'left', { t: 4.5, h: 0.44 }),
    ],
  });
}
