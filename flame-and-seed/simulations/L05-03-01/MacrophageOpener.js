// hand-tuned (P-105-05): the slide and the chase inside the lens are drawn here
/**
 * MacrophageOpener - lesson 05-03-01 opener (motif: chase-swallow). A glass slide with a drop from
 * a scrape lies on the bench. A lens opens over the drop: a pale white cell crawls after a dark
 * germ, reaches out round it and swallows it.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, lens, kv } from '../shared/OpenerKit.js';

const SY = 524, SX = 420, LX = 690, LY = 300, R = 170;
const cl = (v) => Math.max(0, Math.min(1, v));

const slide = { id: 'slide', kind: 'draw', at: [SX, SY], draw(ctx, { tones }) {
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * 0.3; ctx.fillStyle = tones.dark; ctx.fillRect(-95, -4, 190, 6);
  ctx.globalAlpha = A * 0.8; ctx.fillStyle = tones.glass; ctx.fillRect(-90, -12, 180, 10);
  ctx.globalAlpha = A; ctx.fillStyle = tones.flame; ctx.beginPath(); ctx.ellipse(0, -14, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
} };

function chase(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the germ jiggles to the right and slows; the cell follows it
  const gx = kv([[1.0, 20], [3.4, 70]], t) + Math.sin(t * 7) * 4 * (1 - cl((t - 3.6) / 0.5));
  const gy = kv([[1.0, 10], [3.4, -10]], t) + Math.cos(t * 6) * 4 * (1 - cl((t - 3.6) / 0.5));
  const cx = kv([[1.0, -120], [3.4, 0], [4.4, gx]], t), cy = kv([[1.0, 30], [3.4, 0], [4.4, gy]], t);
  const reach = cl((t - 2.8) / 0.8), wrap = cl((t - 3.6) / 0.8);
  // red blood cells drifting by, for scale
  for (const [x, y] of [[-110, -95], [95, 105], [-60, 120], [120, -90]]) {
    ctx.globalAlpha = A * 0.55; ctx.fillStyle = tones.flame;
    ctx.beginPath(); ctx.ellipse(x + Math.sin(t + x) * 6, y, 22, 14, 0.3, 0, Math.PI * 2); ctx.fill();
  }
  // the white cell: a blob whose arms reach round the germ
  ctx.globalAlpha = A * 0.9; ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.glass; ctx.lineWidth = 5;
  ctx.beginPath();
  for (let k = 0; k <= 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    const toward = Math.cos(a - Math.atan2(gy - cy, gx - cx));
    const arm = Math.max(0, toward) ** 3 * (reach * 60 - wrap * 30);
    const r = 52 + 6 * Math.sin(a * 5 + t * 2) + arm;
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.globalAlpha = A; ctx.fillStyle = tones.water;
  ctx.beginPath(); ctx.ellipse(cx - 18, cy + 6, 18, 12, 0.4, 0, Math.PI * 2); ctx.fill();
  // the germ: dark, with little hairs; it shrinks once inside
  const gr = 15 * (1 - 0.4 * cl((t - 4.6) / 1.2));
  ctx.fillStyle = tones.seed; ctx.globalAlpha = A * (1 - 0.3 * wrap);
  ctx.beginPath(); ctx.ellipse(gx, gy, gr * 1.4, gr, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = tones.seed; ctx.lineWidth = 2;
  for (let k = 0; k < 8; k++) { const a = k * 0.8; ctx.beginPath(); ctx.moveTo(gx + Math.cos(a) * gr * 1.3, gy + Math.sin(a) * gr); ctx.lineTo(gx + Math.cos(a) * gr * 1.9, gy + Math.sin(a) * gr * 1.5); ctx.stroke(); }
  ctx.globalAlpha = A;
}

export class MacrophageOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A glass slide with a red drop from a scrape lies on the bench. A '
    + 'lens opens over the drop. Inside, a pale white cell crawls after a dark germ, reaches out '
    + 'round it and swallows it whole. Kabir looks glum. The question appears: What do the white '
    + 'cells do at a scrape?';
  static OPEN = opener({
    backdrop: '../../media/L03-07-05/open-bg.jpg',
    question: 'What do the white cells do at a scrape?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 384, 1.15], [6.5, 640, 388, 1.15], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      slide,
      ...lens([LX, LY], { r: R, from: [SX, SY - 16], t0: 0.8, tone: 'smoke', inner: chase }),
      ...ring([LX, LY], { t0: 6.0, r: R + 30, tone: 'flame' }),
      ...cast('kabir-glum', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
