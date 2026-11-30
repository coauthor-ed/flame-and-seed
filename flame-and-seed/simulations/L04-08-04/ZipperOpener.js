// hand-tuned (P-105-04): the standing zip, its slider and the two arrowheads are drawn here
/**
 * ZipperOpener - lesson 04-08-04 opener (motif: unzip). A zip stands on a table. Its gold slider
 * climbs from the bottom; below it the two strands part and bend outward. Then a small arrowhead
 * runs up the left strand, and one runs down the right strand.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, kv } from '../shared/OpenerKit.js';

const S = 662, ZX = 672, TOP = S - 290, FOOT = 120, ARR = 4.2;
const SLIDE = [[1.2, S - 40], [3.8, S - 190]];
const cl = (v) => Math.max(0, Math.min(1, v));

// a point on the opened strand on side s (-1 left, 1 right) at u (0 = slider, 1 = foot)
function strand(s, sy, u) {
  const x0 = ZX + s * 8, y0 = sy, x2 = ZX + s * FOOT, y2 = S - 4, x1 = ZX + s * 14, y1 = sy + (S - sy) * 0.55;
  const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
  return [a * x0 + b * x1 + c * x2, a * y0 + b * y1 + c * y2];
}

function arrow(ctx, tones, x, y, ang) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -12); ctx.lineTo(-4, 0); ctx.lineTo(-10, 12); ctx.closePath();
  ctx.fillStyle = tones.gold; ctx.fill(); ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

const zip = { id: 'zip', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, sy = kv(SLIDE, t, S - 40);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.globalAlpha = A * 0.25; ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(ZX, S - 2, FOOT + 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
  // the opened part: two tapes bending out to their feet, teeth along their inner edge
  for (const s of [-1, 1]) {
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 16;
    ctx.beginPath();
    for (let k = 0; k <= 20; k++) { const [x, y] = strand(s, sy, k / 20); ctx[k ? 'lineTo' : 'moveTo'](x, y); }
    ctx.stroke();
    ctx.strokeStyle = s < 0 ? tones.water : tones.leaf; ctx.lineWidth = 10; ctx.stroke();
    for (let k = 1; k < 10; k++) {
      const [x, y] = strand(s, sy, k / 10);
      ctx.fillStyle = tones.lite; ctx.fillRect(x - s * 4 - 4, y - 3, 8, 6);
    }
  }
  // the closed part above the slider: two tapes side by side, teeth meshed between them
  ctx.fillStyle = tones.dark; ctx.fillRect(ZX - 20, TOP, 40, sy - TOP);
  ctx.fillStyle = tones.water; ctx.fillRect(ZX - 17, TOP + 2, 10, sy - TOP - 2);
  ctx.fillStyle = tones.leaf; ctx.fillRect(ZX + 7, TOP + 2, 10, sy - TOP - 2);
  for (let y = TOP + 6, k = 0; y < sy - 6; y += 9, k++) {
    ctx.fillStyle = tones.lite; ctx.fillRect(k % 2 ? ZX - 7 : ZX - 3, y, 10, 5);
  }
  ctx.fillStyle = tones.glass; ctx.fillRect(ZX - 22, TOP - 8, 44, 10);
  // the slider and its pull tab
  ctx.fillStyle = tones.gold; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ZX - 24, sy - 16); ctx.lineTo(ZX + 24, sy - 16); ctx.lineTo(ZX + 18, sy + 14); ctx.lineTo(ZX - 18, sy + 14); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.rect(ZX - 7, sy + 10, 14, 30); ctx.fill(); ctx.stroke();
  // the arrowheads: one climbs the left strand, one runs down the right
  const u = cl((t - ARR) / 1.4), a = cl((t - ARR) / 0.3);
  if (a > 0) {
    ctx.globalAlpha = A * a;
    const ul = 0.85 - 0.6 * u, ur = 0.2 + 0.6 * u;
    const [lx, ly] = strand(-1, sy, ul), [lx2, ly2] = strand(-1, sy, ul - 0.05);
    arrow(ctx, tones, lx - 26, ly, Math.atan2(ly2 - ly, lx2 - lx));
    const [rx, ry] = strand(1, sy, ur), [rx2, ry2] = strand(1, sy, ur + 0.05);
    arrow(ctx, tones, rx + 26, ry, Math.atan2(ry2 - ry, rx2 - rx));
  }
  ctx.globalAlpha = A;
} };

export class ZipperOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A zip stands on a table. Its gold slider climbs from the bottom, and below '
    + 'it the two strands part and bend outward. A small gold arrowhead runs up the left strand, and another '
    + 'runs down the right strand. Ajji points. The question appears: Which way does the other strand run?';
  static OPEN = opener({
    backdrop: '../../media/L04-08-04/open-bg.jpg',
    question: 'Which way does the other strand run?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 468, 1.3], [6.5, 660, 472, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      zip,
      ...ring([ZX, S - 120], { t0: 5.8, r: 170, tone: 'gold' }),
      ...cast('ajji-point-explain', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
