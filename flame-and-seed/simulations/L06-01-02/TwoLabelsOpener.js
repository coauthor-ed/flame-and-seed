// hand-tuned (P-105-06): the virus, its landing, the thread that slips in and the empty coat are drawn here
/**
 * TwoLabelsOpener - lesson 06-01-02 opener (motif: two-labels). A round germ rests on the lab bench.
 * A small virus (a six-sided coat on legs, a warm thread curled in its head) drops onto it. The thread
 * runs down the tail and curls up inside the germ; the coat stays outside, empty and pale.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, cells, ring } from '../shared/OpenerKit.js';

const SY = 590, GX = 860, GY = SY - 92, GR = 90;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const AN = -2.0;                                         // where on the germ it lands
const DX = Math.cos(AN), DY = Math.sin(AN);
const PX = GX + GR * DX, PY = GY + GR * DY;              // the landing point on the skin
const LAND = 1.8, INJ = 2.6, INJD = 0.9;

function hex(ctx, x, y, r) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; ctx[k ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a)); }
  ctx.closePath();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const fall = 1 - sm(cl((t - 0.3) / (LAND - 0.3)));
  const ox = -40 * fall, oy = -300 * fall;                // the virus drifts down to the skin
  const tail = 44, hr = 28;
  const fx = PX + ox, fy = PY + oy;                       // foot point
  const hx = fx + DX * (tail + hr), hy = fy + DY * (tail + hr);
  const inj = sm(cl((t - INJ) / INJD));
  const empty = sm(cl((t - INJ - 0.4) / 1.0));
  const show = cl((t - 0.2) / 0.4);
  ctx.globalAlpha = A * show;
  // legs
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const nx = -DY * s, ny = DX * s;
    ctx.beginPath(); ctx.moveTo(fx + DX * 8, fy + DY * 8);
    ctx.lineTo(fx + nx * 22 + DX * 2, fy + ny * 22 + DY * 2); ctx.lineTo(fx + nx * 26 - DX * 6, fy + ny * 26 - DY * 6); ctx.stroke();
  }
  // tail
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(fx + DX * 6, fy + DY * 6); ctx.lineTo(hx - DX * hr * 0.8, hy - DY * hr * 0.8); ctx.stroke();
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 6; ctx.stroke();
  // head: the coat
  hex(ctx, hx, hy, hr);
  ctx.fillStyle = tones.lite; ctx.globalAlpha = A * show * (1 - 0.45 * empty); ctx.fill();
  ctx.globalAlpha = A * show; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.stroke();
  // the thread in the head, unwinding
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 5;
  const left = 1 - inj;
  if (left > 0.02) {
    ctx.beginPath();
    for (let i = 0; i <= 30 * left; i++) { const a = i * 0.55, r = 4 + i * 0.6; ctx.lineTo(hx + r * Math.cos(a), hy + r * Math.sin(a)); }
    ctx.stroke();
  }
  // the thread running down the tail
  if (inj > 0 && inj < 1) {
    const u = inj;
    ctx.beginPath(); ctx.moveTo(hx - DX * hr * 0.6 * (1 - u), hy - DY * hr * 0.6 * (1 - u)); ctx.lineTo(fx - DX * 4, fy - DY * 4); ctx.stroke();
  }
  // the thread inside the germ, curling in
  if (inj > 0) {
    ctx.beginPath(); ctx.moveTo(PX, PY);
    const n = Math.floor(40 * inj);
    for (let i = 0; i <= n; i++) {
      const k = i / 40;
      const bx = PX + (GX - PX) * Math.min(1, k * 1.6), by = PY + (GY - PY) * Math.min(1, k * 1.6);
      const w = Math.sin(i * 0.9) * 14 * Math.min(1, k * 3);
      ctx.lineTo(bx - DY * w + Math.sin(k * 7) * 18 * k, by + DX * w + Math.cos(k * 6) * 14 * k);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class TwoLabelsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A round germ rests on the lab bench. A small virus with a six-sided '
    + 'coat and a warm thread curled in its head drops onto it. The thread runs down into the germ and '
    + 'curls up inside it. The coat stays outside on the skin, empty and pale. Ajji holds up a finger. '
    + 'The question appears: Which goes inside, the coat or the DNA?';
  static OPEN = opener({
    backdrop: '../../media/L06-01-02/open-bg.jpg',
    question: 'Which goes inside, the coat or the DNA?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 800, 440, 1.3], [6.5, 800, 444, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...cells([GX, GY], { r: GR, splits: [], threads: 0, tone: 'leaf' }),
      film,
      ...ring([PX - 30, PY - 50], { t0: 5.8, r: 130, tone: 'gold' }),
      ...cast('ajji-hold-up', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
