// hand-tuned (P-105-04): the four units, their clicks and the water drops are drawn here
/**
 * SpineOpener - lesson 04-07-01 opener (motif: snap-row). Four small units (a five-sided ring
 * with a round bead and a coloured letter block on top) slide in one by one from the right and
 * click into a row on the ledge. At each click a drop of water falls out of the join.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, kv } from '../shared/OpenerKit.js';

const S = 628, Y = S - 34, X0 = 540, DX = 105, N = 4;
const LETTER = ['water', 'leaf', 'gold', 'water'];
const T = (i) => 1.0 + i;          // unit i starts to slide in
const CLICK = (i) => T(i) + 0.7;   // and clicks into place
const cl = (v) => Math.max(0, Math.min(1, v));

function pent(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    ctx[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a));
  }
  ctx.closePath();
}

const row = { id: 'row', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const xs = [];
  for (let i = 0; i < N; i++) xs.push(kv([[T(i), 1260], [CLICK(i), X0 + i * DX, 'back']], t, 1260));
  // the joins: bead of unit i-1 to the ring of unit i, from its click
  for (let i = 1; i < N; i++) {
    const a = cl((t - CLICK(i)) / 0.15);
    if (a <= 0) continue;
    ctx.globalAlpha = A * a;
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(xs[i - 1] + 46, Y + 6); ctx.lineTo(xs[i] - 26, Y + 6); ctx.stroke();
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 7; ctx.stroke();
  }
  ctx.globalAlpha = A;
  for (let i = 0; i < N; i++) {
    if (t < T(i)) continue;
    const x = xs[i];
    // shadow, the letter block on its stem, the ring, the bead
    ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.25;
    ctx.beginPath(); ctx.ellipse(x + 14, S - 3, 52, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A;
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, Y - 26); ctx.lineTo(x, Y - 50); ctx.stroke();
    ctx.fillStyle = tones[LETTER[i]]; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.rect(x - 18, Y - 82, 36, 34); ctx.fill(); ctx.stroke();
    pent(ctx, x, Y, 30); ctx.fillStyle = tones.warm; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 46, Y + 6, 16, 0, Math.PI * 2); ctx.fillStyle = tones.flame; ctx.fill(); ctx.stroke();
  }
  // a drop of water squeezed out of each join as it clicks; it falls to the ledge and is gone
  for (let i = 1; i < N; i++) {
    const u = (t - CLICK(i)) / 0.8;
    if (u < 0 || u > 1) continue;
    const x = (xs[i - 1] + 46 + xs[i] - 26) / 2, y = Y - 4 + u * u * 34;
    ctx.globalAlpha = A * (1 - cl((u - 0.7) / 0.3));
    ctx.fillStyle = tones.water; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.quadraticCurveTo(x + 9, y - 2, x, y + 4);
    ctx.quadraticCurveTo(x - 9, y - 2, x, y - 14); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class SpineOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Four small pieces, each a five-sided ring with a round bead and a coloured '
    + 'block on top, slide in one by one and click into a long row on a ledge. A drop of water falls out '
    + 'at each click. Ajji watches. The question appears: How do the letters join into one long tape?';
  static OPEN = opener({
    backdrop: '../../media/L04-07-01/open-bg.jpg',
    question: 'How do the letters join into one long tape?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 720, 454, 1.25], [6.5, 720, 460, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.2]],
    layers: [
      row,
      ...ring([X0 + 1.5 * DX + 20, Y - 20], { t0: 5.6, r: 210, tone: 'leaf' }),
      ...cast('ajji-stand-watch', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
