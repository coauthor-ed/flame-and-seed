// hand-tuned (P-105-05): the growing cell and its food dots are drawn here
/**
 * MangoCellOpener - lesson 05-01-05 opener (motif: too-big). A small cell sits on the stone slab
 * beside a mango, with food dots coming in through its skin and reaching its middle. The cell
 * swells to mango size; the dots still travel the same short way in, so the middle goes grey.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, prop, ring, kv, hz } from '../shared/OpenerKit.js';

const SY = 600, CX = 620, N = 14, REACH = 70;
const RK = [[1.5, 62], [4.2, 175]];
const cl = (v) => Math.max(0, Math.min(1, v));

const cell = { id: 'cell', kind: 'draw', at: [CX, SY], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, r = kv(RK, t), cy = -r * 0.92;
  ctx.globalAlpha = A * 0.25; ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(0, -3, r * 0.9, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * 0.32; ctx.fillStyle = tones.leaf;
  ctx.beginPath(); ctx.ellipse(0, cy, r, r * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  // the starved middle: grey wherever the dots cannot reach
  const grey = cl((r - REACH - 20) / 50) * cl((t - 3.0) / 0.8);
  if (grey > 0) {
    ctx.globalAlpha = A * 0.75 * grey; ctx.fillStyle = tones.smoke;
    ctx.beginPath(); ctx.ellipse(0, cy, r - REACH, (r - REACH) * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(0, cy, r, r * 0.92, 0, 0, Math.PI * 2); ctx.stroke();
  // food dots: each comes in through the skin and travels REACH px, then is used up
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + hz(i, 1) * 0.3, u = ((t * 0.55 + hz(i, 2)) % 1);
    const d = Math.max(0, r + 30 - u * (REACH + 40));
    const x = Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.92;
    ctx.globalAlpha = A * cl(t - 0.4) * (1 - cl((u - 0.75) / 0.25)); ctx.fillStyle = tones.gold;
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class MangoCellOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A small green cell sits on a stone slab beside a mango. Gold food '
    + 'dots come in through its skin and reach its middle. The cell swells until it is as big as '
    + 'the mango. The dots still go only a short way in, and the middle of the cell turns grey. '
    + 'Kabir stands with hands on hips. The question appears: What breaks when a cell grows mango-big?';
  static OPEN = opener({
    backdrop: '../../media/L05-01-05/open-bg.jpg',
    question: 'What breaks when a cell grows mango-big?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 430, 1.25], [6.5, 700, 434, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...prop('prop-mango', [930, SY + 4], { h: 190 }),
      cell,
      ...ring([CX, SY - 160], { t0: 5.6, r: 120, tone: 'flame' }),
      ...cast('kabir-hands-hips', 'left', { t: 4.6, h: 0.43 }),
    ],
  });
}
