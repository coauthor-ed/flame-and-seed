// hand-tuned (P-105-05 part 2): the drop, the staircase, the coins and the heat are drawn here
/**
 * StairsOpener - lesson 05-06-01 opener (motif: drop-vs-stairs). Beside a burning diya a gold ball
 * falls in one drop: a flash of heat, then nothing is left. On the right a second ball steps down a
 * staircase of six steps; a coin pops off at every step and the coins pile up at its foot.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, flame, ring, ball, coin } from '../shared/OpenerKit.js';

const SY = 556;
const cl = (v) => Math.max(0, Math.min(1, v));
const DX = 450, DROP = 2.0, FALL = 0.55;                 // the left ball: x, start, fall time
const S0 = [580, SY - 250], SW = 46, SH = 250 / 6;        // staircase top-left corner, step size
const STEP0 = 2.6, PER = 0.42;                            // the right ball: first step, time per step
const PILE = [S0[0] + 6 * SW + 56, SY];

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // left: one straight drop; it flashes, the heat rises and is gone
  const u = cl((t - DROP) / FALL), land = DROP + FALL;
  if (t >= DROP - 0.3 && t < land) ball(ctx, tones, DX, 260 + (SY - 18 - 260) * u * u, 18, 'gold', cl((t - DROP + 0.3) / 0.3));
  if (t >= land) {
    const k = t - land;
    const fl = cl(1 - k / 0.5);
    if (fl > 0) { ctx.globalAlpha = A * fl * 0.8; ctx.fillStyle = tones.flame; ctx.beginPath(); ctx.arc(DX, SY - 14, 20 + k * 90, 0, Math.PI * 2); ctx.fill(); }
    // heat shimmer: wavy lines climbing and thinning out over 2 s
    ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = tones.warm;
    for (let i = 0; i < 4; i++) {
      const v = cl((k - i * 0.15) / 2.0);
      if (v <= 0 || v >= 1) continue;
      ctx.globalAlpha = A * (1 - v) * 0.8;
      const x = DX - 45 + i * 30, y0 = SY - 30 - v * 170;
      ctx.beginPath();
      for (let j = 0; j <= 8; j++) { const y = y0 - j * 7; const xx = x + Math.sin(j * 0.9 + t * 6 + i) * 7; j ? ctx.lineTo(xx, y) : ctx.moveTo(xx, y); }
      ctx.stroke();
    }
    // a faint scorch where it landed, nothing kept
    ctx.globalAlpha = A * 0.3 * cl(k / 0.4); ctx.fillStyle = tones.dark;
    ctx.beginPath(); ctx.ellipse(DX, SY - 2, 30, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
  // right: the staircase, six warm steps down to the bench
  for (let i = 0; i < 6; i++) {
    const x = S0[0] + i * SW, y = S0[1] + i * SH;
    ctx.fillStyle = tones.warm; ctx.fillRect(x, y, SW + 1, SY - y);
    ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.35; ctx.fillRect(x, y, SW + 1, 5); ctx.globalAlpha = A;
  }
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.globalAlpha = A * 0.6;
  ctx.beginPath(); ctx.moveTo(S0[0], SY);
  for (let i = 0; i < 6; i++) { ctx.lineTo(S0[0] + i * SW, S0[1] + i * SH); ctx.lineTo(S0[0] + (i + 1) * SW, S0[1] + i * SH); }
  ctx.lineTo(S0[0] + 6 * SW, SY); ctx.stroke(); ctx.globalAlpha = A;
  // the ball steps down: it rolls to each step's edge and hops down; a coin pops off at each landing
  const s = (t - STEP0) / PER;
  let bx, by;
  if (s < 0) { bx = S0[0] + SW * 0.35; by = S0[1]; }
  else if (s >= 6) { bx = S0[0] + 6 * SW + 18; by = SY; }
  else {
    const i = Math.floor(s), f = s - i, ease = f * f * (3 - 2 * f);
    bx = S0[0] + (i + 0.35 + 0.65 * ease) * SW + (i === 5 ? 18 * ease : 0);
    const ya = S0[1] + i * SH, yb = i < 5 ? S0[1] + (i + 1) * SH : SY;
    by = ya + (yb - ya) * ease - Math.sin(Math.PI * f) * 16;
  }
  ball(ctx, tones, bx, by - 18, 18, 'gold', cl((t - 1.6) / 0.4));
  for (let i = 0; i < 6; i++) {
    const t0 = STEP0 + (i + 1) * PER;
    const v = cl((t - t0) / 0.8);
    if (t < t0) continue;
    const x0 = S0[0] + (i + 1) * SW + 10, y0 = (i < 5 ? S0[1] + (i + 1) * SH : SY) - 40;
    const hx = PILE[0] + ((i % 3) - 1) * 30, hy = PILE[1] - 7 - Math.floor(i / 3) * 10;
    const x = x0 + (hx - x0) * v, y = y0 + (hy - y0) * v - Math.sin(Math.PI * v) * 70;
    coin(ctx, tones, x, y, 15, 1, { flat: v, spin: (1 - v) * 1.5 });
  }
  ctx.globalAlpha = A;
} };

export class StairsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the left a diya burns. A gold ball falls in one straight drop '
    + 'beside it: a flash, a shimmer of heat rises, and nothing is left. On the right a second ball '
    + 'steps down a staircase of six steps. At every step a gold coin pops off, and the six coins '
    + 'pile up at the foot. Ajji watches. The question appears: Why does food give coins, not just heat?';
  static OPEN = opener({
    backdrop: '../../media/L04-02-03/open-bg.jpg',
    question: 'Why does food give coins, not just heat?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 410, 1.2], [6.5, 640, 414, 1.2], [8, 672, 384, 1]],
    night: [[0, 0.2]],
    layers: [
      ...flame([360, SY], { t0: 0.4, h: 80 }),
      film,
      ...ring([PILE[0], SY - 40], { t0: 5.8, r: 90, tone: 'gold' }),
      ...cast('ajji-stand-watch', 'right', { t: 5.0, h: 0.43 }),
    ],
  });
}
