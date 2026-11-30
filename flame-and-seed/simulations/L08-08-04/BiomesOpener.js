// hand-tuned (P-105-08): twelve months of rain bars and a tree; the bars shrink month by month and the tree turns into a cactus
/**
 * BiomesOpener - lesson 08-08-04 opener (motif: rain-bars). On the open ground a chart rises: twelve
 * blue bars of rain, one for each month, and a red line for warmth. A broad leafy tree grows beside it.
 * Then the bars shrink, month by month, to stubs, and the tree thins and turns into a cactus.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 630, BX = 470, BW = 26, STEP = 34, TX = 960;
const WET = [60, 80, 120, 170, 220, 260, 250, 230, 190, 140, 90, 70], DRY = [8, 6, 10, 14, 18, 12, 10, 8, 14, 10, 6, 6];
const TEMP = [0.55, 0.6, 0.68, 0.75, 0.8, 0.78, 0.74, 0.72, 0.7, 0.66, 0.6, 0.56];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.3) / 0.4));
  // axis
  ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.dark; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(BX - 14, SY - 300); ctx.lineTo(BX - 14, SY - 4); ctx.lineTo(BX + 12 * STEP + 4, SY - 4); ctx.stroke();
  // bars: rise to WET, then shrink to DRY left to right
  WET.forEach((w, i) => {
    const up = sm(cl((t - 0.6 - i * 0.06) / 0.5)), dry = sm(cl((t - 3.0 - i * 0.12) / 0.5));
    const h = lerp(0, lerp(w, DRY[i], dry), up);
    if (h < 1) return;
    ctx.globalAlpha = A; ctx.fillStyle = tones.water; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.rect(BX + i * STEP, SY - 6 - h, BW, h); ctx.fill(); ctx.stroke();
  });
  // warmth line, rises a little as the place dries
  const ln = sm(cl((t - 1.4) / 0.8)), hot = sm(cl((t - 3.0) / 1.6));
  if (ln > 0) {
    ctx.globalAlpha = A; ctx.strokeStyle = tones.flame; ctx.lineWidth = 6; ctx.lineJoin = 'round';
    ctx.beginPath();
    const n = Math.max(1, Math.round(ln * 11));
    for (let i = 0; i <= n; i++) { const y = SY - 6 - 290 * lerp(TEMP[i], Math.min(0.95, TEMP[i] + 0.15), hot); const x = BX + i * STEP + BW / 2; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke();
  }
  // tree to cactus
  const grow = sm(cl((t - 1.0) / 0.8)), turn = sm(cl((t - 3.4) / 1.2));
  ctx.globalAlpha = A * grow;
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 22; ctx.lineCap = 'round';
  ctx.globalAlpha = A * grow * (1 - turn);
  ctx.beginPath(); ctx.moveTo(TX, SY); ctx.lineTo(TX, SY - 150); ctx.stroke();
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 15; ctx.stroke();
  ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  for (const [dx, dy, r] of [[-60, -170, 56], [60, -170, 56], [0, -230, 70]]) { ctx.beginPath(); ctx.arc(TX + dx, SY + dy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.globalAlpha = A * grow * turn;
  const cac = (x0, y0, x1, y1, w) => { ctx.strokeStyle = tones.dark; ctx.lineWidth = w + 6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.strokeStyle = tones.leaf; ctx.lineWidth = w; ctx.stroke(); };
  cac(TX, SY - 4, TX, SY - 200, 44);
  cac(TX - 22, SY - 90, TX - 70, SY - 90, 24); cac(TX - 70, SY - 90, TX - 70, SY - 150, 24);
  cac(TX + 22, SY - 120, TX + 64, SY - 120, 24); cac(TX + 64, SY - 120, TX + 64, SY - 170, 24);
  ctx.globalAlpha = A;
} };

export class BiomesOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the open ground a chart rises: twelve blue bars of rain, one for '
    + 'each month, and a red line for warmth. A broad leafy tree grows beside it. Then the rain bars '
    + 'shrink, month by month, to stubs, the warmth line lifts, and the tree thins and turns into a '
    + 'cactus. Ajji points. The question appears: Can you name the place from its rain?';
  static OPEN = opener({
    backdrop: '../../media/L08-08-04/open-bg.jpg',
    question: 'Can you name the place from its rain?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 448, 1.2], [6.5, 700, 448, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([700, SY - 150], { t0: 6.0, r: 320, tone: 'water' }),
      ...cast('ajji-point-explain', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
