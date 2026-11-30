// hand-tuned (P-105-05): the cell, its three rooms and the probe are drawn here
/**
 * RoomsOpener - lesson 05-01-03 opener (motif: probe-rooms). A big cell hangs over the lab bench
 * with three rooms inside it. A probe on a wire from a meter on the bench touches each room in
 * turn; the first two read the same, the third makes the meter jump.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, thermo, ring, kv } from '../shared/OpenerKit.js';

const SY = 525, CX = 660, CY = 300, R = 175, MX = 990;
const cl = (v) => Math.max(0, Math.min(1, v));
const ROOMS = [[-70, -40, 52, 34, 'leaf', 1.6], [60, -70, 46, 30, 'water', 3.0], [55, 65, 58, 38, 'warm', 4.4]];
const TIPX = [[1.0, 230], [1.6, -70], [2.4, -70], [3.0, 60], [3.8, 60], [4.4, 55]];
const TIPY = [[1.0, 120], [1.6, -40], [2.4, -40], [3.0, -70], [3.8, -70], [4.4, 65]];

const cell = { id: 'cell', kind: 'draw', at: [CX, CY], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, g = cl((t - 0.3) / 0.6);
  ctx.globalAlpha = A * 0.2 * g; ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(0, SY - CY - 6, R * 0.8, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * 0.3 * g; ctx.fillStyle = tones.leaf;
  ctx.beginPath(); ctx.ellipse(0, 0, R * 1.15, R, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * g; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 7; ctx.stroke();
  for (const [x, y, rx, ry, tone, t0] of ROOMS) {
    const lit = cl((t - t0) / 0.3) * (1 - 0.5 * cl((t - t0 - 1.2) / 0.6));
    ctx.globalAlpha = A * g * (0.45 + 0.4 * lit); ctx.fillStyle = tones[tone];
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * g; ctx.strokeStyle = tones[tone]; ctx.lineWidth = 5 + 4 * lit; ctx.stroke();
  }
  // the probe: a wire from the meter's top to a gold tip
  const px = kv(TIPX, t), py = kv(TIPY, t), mx = MX - CX, my = SY - 215 - CY;
  ctx.globalAlpha = A * g; ctx.strokeStyle = tones.dark; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(mx, my); ctx.bezierCurveTo(mx, my - 120, px + 120, py - 60, px + 18, py - 18); ctx.stroke();
  ctx.strokeStyle = tones.gold; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(px + 22, py - 22); ctx.lineTo(px, py); ctx.stroke();
  ctx.globalAlpha = A;
} };

export class RoomsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A big green cell hangs over the lab bench with three rooms inside '
    + 'it. A gold probe on a wire from a meter touches the first room and the second: the meter '
    + 'stays low. At the third room the meter jumps up. Ajji points. The question appears: '
    + 'What tells one room of a cell apart?';
  static OPEN = opener({
    backdrop: '../../media/L02-03-02/open-bg.jpg',
    question: 'What tells one room of a cell apart?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 720, 380, 1.15], [6.5, 720, 384, 1.15], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...thermo([MX, SY], { h: 210, level: [[1.0, 0.25], [1.8, 0.3], [3.2, 0.3], [4.4, 0.3], [4.8, 0.8]], tone: 'flame', mark: 0.3 }),
      cell,
      ...ring([CX + 55, CY + 65], { t0: 5.6, r: 90, tone: 'gold' }),
      ...cast('ajji-point-explain', 'left', { t: 4.6, h: 0.43 }),
    ],
  });
}
