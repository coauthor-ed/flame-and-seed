// hand-tuned (P-105-04): the stand, the pan and the egg are drawn here; set right of the rope coil
/**
 * EggOpener - lesson 04-05-04 opener (motif: turn-white). A flame lights under a pan on a stand.
 * A clear blob of egg white with its yolk slides into the pan; it turns white from the middle
 * outwards and steam rises.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, heat, steam, kv } from '../shared/OpenerKit.js';

const S = 532, PX = 1000, PY = S - 80, DROP = 1.4;
const cl = (v) => Math.max(0, Math.min(1, v));
const pan = { id: 'pan', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the stand
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(PX - 110, S); ctx.lineTo(PX - 90, PY + 10); ctx.moveTo(PX + 110, S); ctx.lineTo(PX + 90, PY + 10); ctx.stroke();
  // the pan and its handle
  ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.moveTo(PX - 140, PY - 10); ctx.lineTo(PX - 115, PY + 14); ctx.lineTo(PX + 115, PY + 14); ctx.lineTo(PX + 140, PY - 10); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(PX + 136, PY - 8); ctx.lineTo(PX + 250, PY - 30); ctx.stroke();
  ctx.fillStyle = tones.glass; ctx.beginPath(); ctx.ellipse(PX, PY - 10, 136, 18, 0, 0, Math.PI * 2); ctx.fill();
  // the egg: a clear blob falls in, then turns white from the middle out
  if (t < DROP) { ctx.globalAlpha = A; return; }
  const land = cl((t - DROP) / 0.35), y = kv([[DROP, PY - 140], [DROP + 0.35, PY - 10]], t);
  const sp = 0.6 + 0.4 * land, rx = 80 * sp, ry = 15 * sp + (1 - land) * 14;
  ctx.globalAlpha = A * 0.45; ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.ellipse(PX - 10, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; ctx.strokeStyle = tones.lite; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(PX - 10, y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  const w = cl((t - 2.5) / 2.0);
  if (w > 0) {
    ctx.fillStyle = tones.lite;
    ctx.beginPath(); ctx.ellipse(PX - 10, y, rx * w, ry * w, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = tones.gold; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(PX + 2, y - 4, 22, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.globalAlpha = A;
} };

export class EggOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On a stone ledge a flame lights under a pan on a stand. A clear blob of '
    + 'egg white with its gold yolk slides into the pan. The clear part turns white from the middle '
    + 'outwards, and steam rises. Kabir is startled. The question appears: Why does egg white never go '
    + 'clear again?';
  static OPEN = opener({
    backdrop: '../../media/L04-05-04/open-bg.jpg',
    question: 'Why does egg white never go clear again?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 827, 420, 1.3], [6.5, 827, 426, 1.3], [8, 672, 384, 1]],
    night: [[0, 0.2]],
    layers: [
      ...heat([PX, S], { w: 150, n: 6, h: 50, t0: 0.4, light: 200 }),
      pan,
      ...steam([PX - 10, PY - 20], { t0: 3.0, t1: 10, n: 4, rise: 110, w: 140, a: 0.35 }),
      ...ring([PX - 10, PY - 10], { t0: 5.8, r: 130, tone: 'lite' }),
      ...cast('kabir-startled', 'left', { t: 4.5, h: 0.43 }),
    ],
  });
}
