// hand-tuned (P-105-05): the tank, the bead wall and its gate are drawn here
/**
 * GateBuildOpener - lesson 05-02-02 opener (motif: gate-builds). A glass tank stands on the ghat
 * steps with a wall of beads across its middle. A gap opens in the wall and green beads line it
 * into a narrow tube. A big warm dot is stopped at the mouth; a small dot slips through.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, kv } from '../shared/OpenerKit.js';

const SY = 600, X0 = 430, X1 = 970, TOP = 270, WY = 440, GX = 700;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

const tank = { id: 'tank', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * 0.25; ctx.fillStyle = tones.dark; ctx.fillRect(X0 - 10, SY - 8, X1 - X0 + 20, 10);
  ctx.globalAlpha = A * 0.35; ctx.fillStyle = tones.water; ctx.fillRect(X0, TOP + 30, X1 - X0, SY - TOP - 30);
  // the wall: beads in two rows; a gap opens at GX and green beads line it
  const open = sm(cl((t - 1.6) / 0.9)), gap = 46 * open;
  for (const dy of [-13, 13]) {
    for (let x = X0 + 18; x < X1 - 10; x += 30) {
      const d = x - GX, push = Math.abs(d) < 120 ? Math.sign(d || 1) * gap * (1 - Math.abs(d) / 120) : 0;
      if (Math.abs(d) < 16 && open > 0.3) continue;
      ball(ctx, tones, x + push, WY + dy, 13, 'lite');
    }
  }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const a = cl((t - 2.0 - k * 0.15) / 0.4);
    if (a > 0) ball(ctx, tones, GX + s * 30, WY - 24 + k * 24, 14, 'leaf', a);
  }
  // the dots: a big warm one stops at the mouth, a small one goes through
  const by = kv([[2.8, TOP + 50], [3.6, WY - 62], [3.8, WY - 54], [4.0, WY - 60]], t);
  if (t > 2.6) ball(ctx, tones, GX + 4, by, 24, 'warm', cl((t - 2.6) / 0.3));
  const sy = kv([[3.6, TOP + 50], [4.4, WY - 30], [5.0, WY + 30], [5.6, SY - 60]], t);
  const sx = kv([[3.6, GX + 90], [4.4, GX + 40], [5.0, GX], [5.6, GX - 10]], t);
  if (t > 3.4) ball(ctx, tones, sx, sy, 10, 'water', cl((t - 3.4) / 0.3));
  // the glass
  ctx.globalAlpha = A; ctx.strokeStyle = tones.glass; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(X0, TOP); ctx.lineTo(X0, SY); ctx.lineTo(X1, SY); ctx.lineTo(X1, TOP); ctx.stroke();
  ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(X0 - 8, TOP); ctx.lineTo(X1 + 8, TOP); ctx.stroke();
  ctx.globalAlpha = A;
} };

export class GateBuildOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A glass tank of water stands on the ghat steps, with a wall of '
    + 'pale beads across its middle. A gap opens in the wall and green beads line it into a narrow '
    + 'tube. A big warm dot sinks to the tube and is stopped at its mouth. A small blue dot slips '
    + 'through to the bottom. Kabir rests his chin in his hands. The question appears: How do you '
    + 'build a hole that chooses?';
  static OPEN = opener({
    backdrop: '../../media/L05-02-02/open-bg.jpg',
    question: 'How do you build a hole that chooses?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 430, 1.25], [6.5, 700, 434, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      tank,
      ...ring([GX, WY], { t0: 5.8, r: 110, tone: 'leaf' }),
      ...cast('kabir-chin-in-hands', 'left', { t: 4.6, h: 0.43 }),
    ],
  });
}
