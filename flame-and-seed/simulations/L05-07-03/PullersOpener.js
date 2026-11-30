// hand-tuned (P-105-05 part 2): the four shelves, the hops, the sparks and the big drop are drawn here
/**
 * PullersOpener - lesson 05-07-03 opener (motif: stairs-down). Four shelves step down the wall, each
 * lower one a deeper colour. A gold bead hops from shelf to shelf; each landing gives a small spark.
 * Then a second bead falls from the top straight to the floor: one big flash, a scorch, and nothing
 * else.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball } from '../shared/OpenerKit.js';

const SY = 520;
const cl = (v) => Math.max(0, Math.min(1, v));
const SHELF = [[380, 260], [480, 320], [580, 380], [680, 440]];    // left end x, top y; 110 wide
const SW = 130, TONES = ['lite', 'water', 'leaf', 'warm'];
const HOP0 = 1.0, PER = 0.5;
const DROP = 3.6, DX = 850, FALL = 0.45;

function spark(ctx, tones, x, y, k, big) {
  const A = ctx.globalAlpha, n = big ? 12 : 6, len = big ? 90 : 26;
  ctx.strokeStyle = tones.gold; ctx.lineCap = 'round'; ctx.lineWidth = big ? 6 : 4;
  ctx.globalAlpha = A * (1 - k);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (i + 0.5) / n, r0 = 8 + len * k * 0.5, r1 = 8 + len * (0.3 + k);
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.stroke();
  }
  ctx.globalAlpha = A;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the shelves on brackets
  SHELF.forEach(([x, y], i) => {
    ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.5;
    ctx.beginPath(); ctx.moveTo(x + 20, y + 14); ctx.lineTo(x + 20, y + 44); ctx.lineTo(x + 50, y + 14); ctx.fill();
    ctx.globalAlpha = A; ctx.fillStyle = tones[TONES[i]]; ctx.fillRect(x, y, SW, 18);
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.strokeRect(x, y, SW, 18);
  });
  // the first bead: one hop per shelf, a small spark on each landing, the last hop to the floor
  const stops = [...SHELF.map(([x, y]) => [x + SW * 0.55, y]), [SHELF[3][0] + SW + 30, SY]];
  const s = (t - HOP0) / PER;
  let bx, by;
  if (s < 0) [bx, by] = stops[0];
  else if (s >= stops.length - 1) [bx, by] = stops[stops.length - 1];
  else {
    const i = Math.floor(s), f = s - i, [x0, y0] = stops[i], [x1, y1] = stops[i + 1];
    bx = x0 + (x1 - x0) * f; by = y0 + (y1 - y0) * f * f - Math.sin(Math.PI * f) * 40;
  }
  ball(ctx, tones, bx, by - 14, 14, 'gold', cl((t - 0.5) / 0.4));
  for (let i = 1; i < stops.length; i++) {
    const k = (t - HOP0 - i * PER) / 0.45;
    if (k >= 0 && k < 1) spark(ctx, tones, stops[i][0], stops[i][1] - 6, k, false);
  }
  // the second bead: straight from the top to the floor, one big flash, a scorch
  const u = cl((t - DROP) / FALL), land = DROP + FALL;
  if (t > DROP - 0.4 && t < land) ball(ctx, tones, DX, SHELF[0][1] - 14 + (SY - SHELF[0][1]) * u * u, 14, 'gold', cl((t - DROP + 0.4) / 0.4));
  if (t >= land) {
    const k = (t - land) / 0.7;
    if (k < 1) {
      ctx.globalAlpha = A * (1 - k) * 0.7; ctx.fillStyle = tones.flame;
      ctx.beginPath(); ctx.arc(DX, SY - 10, 30 + 120 * k, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = A;
      spark(ctx, tones, DX, SY - 8, k, true);
    }
    ctx.globalAlpha = A * 0.35 * cl((t - land) / 0.4); ctx.fillStyle = tones.dark;
    ctx.beginPath(); ctx.ellipse(DX, SY - 2, 46, 8, 0, 0, Math.PI * 2); ctx.fill();
  }
  // the drop's start mark at the top shelf height
  ctx.globalAlpha = A * 0.35 * cl((t - DROP + 0.6) / 0.3) * (1 - cl((t - land - 0.8) / 0.5));
  ctx.strokeStyle = tones.dark; ctx.setLineDash([8, 10]); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(DX, SHELF[0][1]); ctx.lineTo(DX, SY - 20); ctx.stroke(); ctx.setLineDash([]);
  ctx.globalAlpha = A;
} };

export class PullersOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Four shelves step down the wall, each lower one a deeper colour. '
    + 'A gold bead hops from shelf to shelf, and each landing gives a small spark, until it reaches '
    + 'the floor. Then a second bead falls from the same height straight to the floor: one big flash, '
    + 'a scorch, and nothing else. Kabir cups his hands. The question appears: Why do electrons fall in steps, not at once?';
  static OPEN = opener({
    backdrop: '../../media/L01-02-01/open-bg.jpg',
    question: 'Why do electrons fall in steps, not at once?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 670, 380, 1.2], [6.5, 670, 384, 1.2], [8, 672, 384, 1]],
    night: [[0, 0.1]],
    layers: [
      film,
      ...ring([DX, SY - 40], { t0: 6.0, r: 90, tone: 'flame' }),
      ...cast('kabir-hands-cupped', 'right', { t: 4.8, h: 0.42 }),
    ],
  });
}
