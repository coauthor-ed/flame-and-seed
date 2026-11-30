// hand-tuned (P-105-07): two cells with locks, keys that do not fit, and the same sugar pile beside each
/**
 * TwoWaysLoseOpener - lesson 07-01-04 opener (motif: key-no-lock). Two cells stand on the tea stall
 * counter, each with three locks on top. No keys ever come to the left cell. Keys come to the right
 * cell but slide off locks that stay shut. Sugar beads fall and pile up beside both, the same pile.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball } from '../shared/OpenerKit.js';

const SY = 500, R = 86;
const CELLS = [[480, SY - R], [880, SY - R]];
const ANG = [-2.25, -Math.PI / 2, -0.89];
const PILE = [[-36, 11], [-12, 11], [12, 11], [36, 11], [-24, 31], [0, 31], [24, 31], [0, 51]];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function lock(ctx, tones, x, y, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot + Math.PI / 2);
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.fillRect(-15, -18, 30, 26); ctx.strokeRect(-15, -18, 30, 26);
  ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.arc(0, -8, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-2.5, -8, 5, 11);
  ctx.restore();
}

function key(ctx, tones, x, y, rot, a) {
  if (a <= 0.01) return;
  const A = ctx.globalAlpha;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = A * a;
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, -30, 11, 0, Math.PI * 2); ctx.moveTo(0, -19); ctx.lineTo(0, 10); ctx.stroke();
  ctx.strokeStyle = tones.gold; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, -30, 11, 0, Math.PI * 2); ctx.moveTo(0, -19); ctx.lineTo(0, 10);
  ctx.moveTo(0, 2); ctx.lineTo(8, 2); ctx.moveTo(0, 9); ctx.lineTo(6, 9); ctx.stroke();
  ctx.restore(); ctx.globalAlpha = A;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  CELLS.forEach(([cx, cy], c) => {
    ctx.globalAlpha = A * seen * 0.35; ctx.fillStyle = tones.leaf;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 6; ctx.stroke();
    ANG.forEach((g) => lock(ctx, tones, cx + Math.cos(g) * (R + 6), cy + Math.sin(g) * (R + 6), g));
    // the sugar that cannot get in: beads fall beside the cell and pile up
    PILE.forEach(([dx, dy], j) => {
      const t0 = 1.0 + j * 0.34 + c * 0.05, u = cl((t - t0) / 0.5);
      if (u <= 0) return;
      const x = cx + R + 70 + dx, y = lerp(140, SY - dy, u * u);
      ball(ctx, tones, x, y, 11, 'lite', 1);
    });
  });
  ctx.globalAlpha = A;
  // the keys: only to the right cell; they sit, wiggle, and slide off the shut locks
  const [kx, ky] = CELLS[1];
  ANG.forEach((g, i) => {
    const tx = kx + Math.cos(g) * (R + 50), ty = ky + Math.sin(g) * (R + 50);
    const arrive = sm(cl((t - 1.4 - i * 0.1) / 0.6));
    const wig = t > 2.0 && t < 2.5 ? Math.sin((t - 2.0) * 40) * 0.25 : 0;
    const off = sm(cl((t - 2.5 - i * 0.1) / 0.7));
    const x = lerp(tx + (i - 1) * 60, tx, arrive) + off * (i - 1) * 50 + off * 30;
    const y = lerp(80, ty, arrive) + off * off * (SY - ty - 10);
    key(ctx, tones, x, y, g + Math.PI / 2 + wig + off * 1.6, arrive * (1 - cl((t - 3.0 - i * 0.1) / 0.4)));
  });
} };

export class TwoWaysLoseOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two cells stand on the tea stall counter, each with three locks on '
    + 'top. No keys ever come to the left cell. Keys come to the right cell but slide off locks that '
    + 'stay shut. Sugar beads fall and pile up beside both cells, the same pile. Kabir looks glum. The '
    + 'question appears: How can one sign come from two diseases?';
  static OPEN = opener({
    backdrop: '../../media/L03-04-03/open-bg.jpg',
    question: 'How can one sign come from two diseases?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 720, 372, 1.2], [6.5, 720, 376, 1.2], [8, 672, 384, 1]],
    night: [[0, 0.2]],
    layers: [
      film,
      ...ring([720, 380], { t0: 5.8, r: 260, tone: 'flame' }),
      ...cast('kabir-glum', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
