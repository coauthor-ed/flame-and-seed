// hand-tuned (P-105-04): the three parts and their snap are drawn here, on the table top
/**
 * NucleotideOpener - lesson 04-06-02 opener (motif: snap-three). A five-sided ring slides in
 * from the left, a round bead from the right, and a flat double ring drops from above. All three
 * snap together into one short piece: bead - ring - double ring.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, kv } from '../shared/OpenerKit.js';

const S = 516, Y = S - 44, SNAP = 4.4;
const cl = (v) => Math.max(0, Math.min(1, v));
// resting places before and after the snap (x of each part's centre)
const PX = [[1.2, 240], [2.0, 560, 'back'], [SNAP, 560], [SNAP + 0.3, 600]];       // round bead (phosphate), from the left
const SX = [[0, 1160], [2.2, 1160], [3.0, 700, 'back'], [SNAP, 700], [SNAP + 0.3, 676]];  // sugar ring, from the right
const BY = [[3.2, -60], [3.8, Y, 'back']];                                           // base double ring, from above
const BX = [[SNAP, 850], [SNAP + 0.3, 792]];

function poly(ctx, x, y, r, n, rot) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + (i * 2 * Math.PI) / n;
    ctx[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a));
  }
  ctx.closePath();
}
function shade(ctx, tones, fill) {
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke();
}

const parts = { id: 'parts', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const px = kv(PX, t, 240), sx = kv(SX, t, 1160), bx = kv(BX, t, 850), by = kv(BY, t, -60);
  const shown = (t0) => cl((t - t0 + 0.2) / 0.3);
  // the bonds, once snapped
  const b = cl((t - SNAP - 0.15) / 0.3);
  if (b > 0) {
    ctx.globalAlpha = A * b; ctx.lineCap = 'round';
    for (const [x0, x1] of [[px + 28, sx - 40], [sx + 40, bx - 46]]) {
      ctx.strokeStyle = tones.dark; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(x0, Y); ctx.lineTo(x1, Y); ctx.stroke();
      ctx.strokeStyle = tones.lite; ctx.lineWidth = 7; ctx.stroke();
    }
    ctx.globalAlpha = A;
  }
  // shadows on the table
  ctx.fillStyle = tones.dark;
  for (const [x, w, t0] of [[px, 30, 1.2], [sx, 42, 2.2], [bx, 70, 3.2]]) {
    ctx.globalAlpha = A * 0.25 * shown(t0) * (x === bx ? cl((by + 60) / (Y + 60)) : 1);
    ctx.beginPath(); ctx.ellipse(x, S - 4, w, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  // the round bead
  if (shown(1.2) > 0) {
    ctx.globalAlpha = A * shown(1.2);
    ctx.beginPath(); ctx.arc(px, Y, 28, 0, Math.PI * 2); shade(ctx, tones, tones.flame);
  }
  // the five-sided ring
  if (shown(2.2) > 0) {
    ctx.globalAlpha = A * shown(2.2);
    poly(ctx, sx, Y, 40, 5, -Math.PI / 2); shade(ctx, tones, tones.warm);
    poly(ctx, sx, Y + 2, 18, 5, -Math.PI / 2); shade(ctx, tones, tones.lite);
  }
  // the flat double ring: a six-sided ring with a five-sided one joined to its right edge
  if (t >= 3.2) {
    ctx.globalAlpha = A;
    poly(ctx, bx - 14, by, 34, 6, 0); shade(ctx, tones, tones.leaf);
    poly(ctx, bx + 44, by, 27, 5, Math.PI); shade(ctx, tones, tones.leaf);
  }
  // a flash at the snap
  const f = cl(1 - Math.abs(t - SNAP - 0.3) / 0.25);
  if (f > 0) {
    ctx.globalAlpha = A * f; ctx.fillStyle = tones.gold;
    for (const x of [px + 28 + (sx - 40 - px - 28) / 2, sx + 40 + (bx - 86 - sx) / 2]) {
      ctx.beginPath(); ctx.arc(x, Y, 12, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = A;
} };

export class NucleotideOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Three different parts slide in from three sides: a round bead, a '
    + 'five-sided ring and a flat double ring. They snap together into one short piece. Ajji points. '
    + 'The question appears: Which three parts build one tape letter?';
  static OPEN = opener({
    backdrop: '../../media/L04-06-02/open-bg.jpg',
    question: 'Which three parts build one tape letter?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 410, 1.3], [6.5, 690, 416, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      parts,
      ...ring([700, Y], { t0: 4.9, r: 200, tone: 'leaf' }),
      ...cast('ajji-point-explain', 'right', { t: 5.2, h: 0.43 }),
    ],
  });
}
