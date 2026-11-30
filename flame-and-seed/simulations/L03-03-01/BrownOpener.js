// hand-tuned (P-105-03): the half apple that browns and the rust on the gate bars are drawn here
/**
 * BrownOpener - lesson 03-03-01 opener (motif: go-brown). A cut apple's white face browns while
 * orange rust creeps down the iron gate behind it: the same change, in fruit and in metal.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, hz, kv, ring } from '../shared/OpenerKit.js';

const S = 600, BROWN = [[1.8, 0], [4.5, 1]];
const apple = { id: 'apple', kind: 'draw', at: [720, S], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, b = kv(BROWN, t);
  ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.25; ctx.beginPath(); ctx.ellipse(0, 2, 92, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
  // half apple lying cut face up-front: red skin behind, the cut face an ellipse in front
  ctx.fillStyle = tones.flame; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -50, 86, 50, 0, Math.PI, 0); ctx.lineTo(86, -30); ctx.quadraticCurveTo(0, 6, -86, -30); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.ellipse(0, -44, 76, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // browning: spots that spread from the rim inward, then the whole face
  ctx.fillStyle = tones.seed;
  for (let i = 0; i < 14; i++) {
    const a = hz(i, 2) * Math.PI * 2, rr = 0.55 + 0.4 * hz(i, 3);
    const s = Math.max(0, Math.min(1, b * 1.8 - hz(i, 4) * 0.8));
    if (s <= 0) continue;
    ctx.globalAlpha = A * 0.85 * s;
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * 76 * rr, -44 + Math.sin(a) * 34 * rr, 10 + 22 * s, 5 + 10 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A * 0.75 * kv([[3.0, 0], [4.8, 1]], t);
  ctx.beginPath(); ctx.ellipse(0, -44, 74, 32, 0, 0, Math.PI * 2); ctx.fill();
  // the core: a faint oval line
  ctx.globalAlpha = A * 0.5; ctx.strokeStyle = tones.seed; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(0, -44, 26, 13, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = A;
} };
// rust streaks on the gate bars (world px of the bars in the backdrop)
const BARS = [966, 1006, 1056, 1100, 1136, 1180];
const rust = { id: 'rust', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, r = kv(BROWN, t);
  if (r <= 0) return;
  ctx.fillStyle = tones.flame;
  BARS.forEach((x, i) => {
    for (let k = 0; k < 3; k++) {
      const y0 = 40 + hz(i, k) * 140, len = (30 + 80 * hz(i, k + 5)) * r;
      ctx.globalAlpha = A * 0.75 * r;
      ctx.fillRect(x - 4, y0, 8, len);
    }
  });
  ctx.globalAlpha = A;
} };

export class BrownOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A cut apple lies in a sunny yard, its face bright white, with an iron gate '
    + 'behind. Brown spots spread over the cut face until it is all brown, and at the same time '
    + 'orange rust streaks creep over the gate bars. Kabir peers at both. The question appears: '
    + 'What turns a cut apple and a gate brown?';
  static OPEN = opener({
    backdrop: '../../media/L03-03-01/open-bg.jpg',
    question: 'What turns a cut apple and a gate brown?',
    duration: 10,
    camera: [[0,672,384,1],[1,780,400,1.25],[6.5,780,400,1.25],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      rust,
      apple,
      ...ring([720, 556], { t0: 4.5, r: 110, tone: 'gold' }),
      ...ring([1070, 150], { t0: 4.8, r: 130, tone: 'flame' }),
      ...cast('kabir-peer', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
