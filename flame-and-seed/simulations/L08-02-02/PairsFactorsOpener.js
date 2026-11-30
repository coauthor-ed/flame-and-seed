// hand-tuned (P-105-08): the 2 x 2 square, its parent beads, the boxes filling, three tall plants and one short
/**
 * PairsFactorsOpener - lesson 08-02-02 opener (motif: square-grid). Over the table an empty 2 x 2
 * square. Two beads slide in along the top (green tall, orange short) and two down the side. Each box
 * takes one bead from its row and one from its column. Three boxes grow a tall plant, one a short one.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball } from '../shared/OpenerKit.js';

const SY = 620, C = [690, SY - 240], S = 136, X0 = C[0] - S, Y0 = C[1] - S;
const F = ['leaf', 'warm'];   // tall factor, short factor
const FILL = [[0, 0, 1.6], [0, 1, 2.2], [1, 0, 2.8], [1, 1, 3.4]];   // row, column, when
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.3) / 0.4));
  // the boxes, tinted once filled
  for (const [r, c, t0] of FILL) {
    const f = sm(cl((t - t0 - 0.4) / 0.3)), tall = r === 0 || c === 0;
    if (f > 0) { ctx.globalAlpha = A * 0.3 * f; ctx.fillStyle = tones[tall ? 'leaf' : 'warm']; ctx.fillRect(X0 + c * S + 4, Y0 + r * S + 4, S - 8, S - 8); }
  }
  ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.lite; ctx.lineWidth = 6;
  ctx.strokeRect(X0, Y0, 2 * S, 2 * S);
  ctx.beginPath(); ctx.moveTo(C[0], Y0); ctx.lineTo(C[0], Y0 + 2 * S); ctx.moveTo(X0, C[1]); ctx.lineTo(X0 + 2 * S, C[1]); ctx.stroke();
  ctx.globalAlpha = A;
  // parent beads: two along the top, two down the side
  for (let k = 0; k < 2; k++) {
    const u = sm(cl((t - 0.9 - k * 0.2) / 0.5));
    ball(ctx, tones, X0 + k * S + S / 2, lerp(Y0 - 160, Y0 - 34, u), 20, F[k], u);
    ball(ctx, tones, lerp(X0 - 160, X0 - 34, u), Y0 + k * S + S / 2, 20, F[k], u);
  }
  // each box takes one bead from its row and one from its column, then grows its plant
  for (const [r, c, t0] of FILL) {
    const u = sm(cl((t - t0) / 0.45)), bx = X0 + c * S + S / 2, by = Y0 + r * S + S / 2;
    if (u <= 0) continue;
    ball(ctx, tones, lerp(bx, bx - 22, u), lerp(Y0 - 34, by + 30, u), 14, F[c], 1);
    ball(ctx, tones, lerp(X0 - 34, bx + 22, u), lerp(by, by + 30, u), 14, F[r], 1);
    const g = sm(cl((t - 4.0 - (r * 2 + c) * 0.15) / 0.8)), tall = r === 0 || c === 0, h = (tall ? 84 : 30) * g;
    if (g > 0) {
      ctx.strokeStyle = tones.leaf; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx, by + 14); ctx.lineTo(bx, by + 14 - h); ctx.stroke();
      ctx.fillStyle = tones.leaf;
      ctx.beginPath(); ctx.ellipse(bx - 9, by + 14 - h, 9, 5, -0.5, 0, Math.PI * 2); ctx.ellipse(bx + 9, by + 14 - h, 9, 5, 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
} };

export class PairsFactorsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Over the table an empty square of four boxes. Two beads slide in '
    + 'along the top, one green for tall and one orange for short, and the same two down the side. Each '
    + 'box takes one bead from its row and one from its column. Three boxes grow a tall plant and one '
    + 'grows a short plant. Ajji points. The question appears: Why does the cross give three to one?';
  static OPEN = opener({
    backdrop: '../../media/L08-02-02/open-bg.jpg',
    question: 'Why does the cross give three to one?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 400, 1.3], [6.5, 672, 400, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([C[0], C[1]], { t0: 5.8, r: 200, tone: 'leaf' }),
      ...cast('ajji-point-explain', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
