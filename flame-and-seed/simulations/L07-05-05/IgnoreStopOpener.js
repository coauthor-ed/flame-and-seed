// hand-tuned (P-105-07): the cluster, the stop signal and the one red cell that keeps dividing are drawn here
/**
 * IgnoreStopOpener - lesson 07-05-05 opener (motif: ignore-stop). On the threshing ground six green cells
 * and one red cell sit together, all busy dividing. A grey stop signal arrives and a stop disc settles on
 * each green cell, which holds still. The disc slides off the red cell, and it keeps splitting into a
 * growing lump.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, zip } from '../shared/OpenerKit.js';

const SY = 600, R = 26, r = 17, CX = 672;
const GREEN = [450, 506, 562, 782, 838, 894];
const SPLITS = [1.6, 2.4, 3.2, 4.0];
const ROWS = [[-85, -51, -17, 17, 51, 85], [-68, -34, 0, 34, 68], [-51, -17, 17, 51], [0]];
const LUMP = ROWS.flatMap((xs, i) => xs.map((x) => [CX + x, SY - r - i * 29.5]))
  .sort((a, b) => Math.hypot(a[0] - CX, (a[1] - SY) * 1.4) - Math.hypot(b[0] - CX, (b[1] - SY) * 1.4));
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const born = (k) => (k === 0 ? 0 : SPLITS[Math.floor(Math.log2(k))]);
const parent = (k) => k - (1 << Math.floor(Math.log2(k)));

function where(k, t) {
  if (k === 0 || t >= born(k) + 0.5) return LUMP[k];
  const p = where(parent(k), born(k)), u = sm(cl((t - born(k)) / 0.5));
  return [lerp(p[0], LUMP[k][0], u), lerp(p[1], LUMP[k][1], u)];
}

function stopDisc(ctx, tones, x, y, a) {
  if (a <= 0.01) return;
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * a; ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.dark; ctx.fillRect(x - 7, y - 2, 14, 4);
  ctx.globalAlpha = A;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  const held = t >= 1.4;
  // the green cells: pinching as they get ready to divide, then held still by the stop
  GREEN.forEach((x, i) => {
    const w = held ? 0 : Math.sin(t * 5 + i) * 0.08;
    ctx.globalAlpha = A * seen * 0.4; ctx.fillStyle = tones.leaf;
    ctx.beginPath(); ctx.ellipse(x, SY - R, R * (1 + w), R * (1 - w), 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 4; ctx.stroke();
    const d = sm(cl((t - 1.4 - i * 0.05) / 0.3));
    stopDisc(ctx, tones, x, lerp(SY - R - 80, SY - R * 2 - 4, d), d);
  });
  // the red cell: the stop disc lands on it and slides off
  const sd = sm(cl((t - 1.4) / 0.3)), off = sm(cl((t - 1.8) / 0.5));
  stopDisc(ctx, tones, CX + off * 60, lerp(SY - 2 * r - 80, SY - 2 * r - 4, sd) + off * off * 30, sd * (1 - off));
  for (let k = 0; k < 16; k++) {
    if (t < born(k) && k > 0) continue;
    const [x, y] = where(k, t);
    ctx.globalAlpha = A * seen * 0.45; ctx.fillStyle = tones.flame;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.flame; ctx.lineWidth = 3.5; ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class IgnoreStopOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the threshing ground six green cells and one red cell sit together, '
    + 'all busy dividing. A grey stop signal arrives and a stop disc settles on each green cell, which '
    + 'holds still. The disc slides off the red cell, and it keeps splitting into a growing lump. Kabir '
    + 'folds his arms. The question appears: What happens when a cell ignores the stop signal?';
  static OPEN = opener({
    backdrop: '../../media/L01-03-02/open-bg.jpg',
    question: 'What happens when a cell ignores the stop signal?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 460.8, 1.25], [6.5, 672, 460.8, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...zip('stop', [300, 400], [CX, SY - 110], { t0: 0.8, dur: 0.6, tone: 'lite', bend: -40 }),
      ...ring([CX, SY - 50], { t0: 5.8, r: 160, tone: 'flame' }),
      ...cast('kabir-arms-crossed', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
