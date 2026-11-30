// hand-tuned (P-105-04): the big note, the toffee and the small coins are drawn here
/**
 * BigNoteOpener - lesson 04-06-04 opener (motif: big-note). A huge gold note floats down onto a
 * shop counter beside a tiny toffee. It is pushed toward the toffee, then fades away: no change.
 * Five small coins drop one by one and stack beside the toffee instead.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, kv } from '../shared/OpenerKit.js';

const S = 392, NX = 500, TX = 790, CX = 846, NW = 230, NH = 120;
const cl = (v) => Math.max(0, Math.min(1, v));

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}

const shop = { id: 'shop', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.lineJoin = 'round';
  // the toffee: a small wrapped sweet with two twisted ends
  ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.3;
  ctx.beginPath(); ctx.ellipse(TX, S - 2, 26, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; ctx.fillStyle = tones.flame; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(TX + s * 12, S - 12); ctx.lineTo(TX + s * 28, S - 22); ctx.lineTo(TX + s * 28, S - 2); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(TX, S - 12, 16, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.globalAlpha = A * 0.5; ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.ellipse(TX - 5, S - 16, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
  // the big note: floats down, lands standing, is pushed toward the toffee, then fades away
  const na = t < 1.0 ? 0 : cl((t - 1.0) / 0.2) * (1 - cl((t - 3.8) / 0.6));
  if (na > 0) {
    const y = kv([[1.2, S - NH - 260], [2.0, S - NH, 'back']], t, S - NH);
    const x = kv([[2.4, NX], [3.0, NX + 60], [3.4, NX + 60], [3.8, NX + 20]], t, NX);
    const rot = t < 2.0 ? Math.sin(t * 5) * 0.12 * (1 - cl((t - 1.2) / 0.8)) : 0;
    ctx.save(); ctx.translate(x, y + NH / 2); ctx.rotate(rot);
    ctx.globalAlpha = A * na;
    rr(ctx, -NW / 2, -NH / 2, NW, NH, 12); ctx.fillStyle = tones.gold; ctx.fill();
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.stroke();
    rr(ctx, -NW / 2 + 14, -NH / 2 + 14, NW - 28, NH - 28, 8); ctx.strokeStyle = tones.warm; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = tones.warm; ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // five small coins drop one by one and stack beside the toffee
  for (let i = 0; i < 5; i++) {
    const t0 = 4.4 + i * 0.26;
    if (t < t0) continue;
    const land = S - 6 - i * 9;
    const y = kv([[t0, land - 160], [t0 + 0.22, land]], t, land);
    ctx.globalAlpha = A * cl((t - t0) / 0.08);
    ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.ellipse(CX, y + 3, 19, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.ellipse(CX, y, 19, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class BigNoteOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A huge gold note floats down onto a shop counter next to a tiny toffee. '
    + 'It is pushed toward the toffee, but the shop cannot give change, and the note fades away. Five small '
    + 'coins drop beside the toffee instead. Kabir looks glum. The question appears: Why doesn\'t the seed '
    + 'pay with sugar?';
  static OPEN = opener({
    backdrop: '../../media/L04-06-04/open-bg.jpg',
    question: 'Why doesn\'t the seed pay with sugar?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 330, 1.25], [6.5, 680, 336, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      shop,
      ...ring([CX - 20, S - 30], { t0: 5.9, r: 90, tone: 'gold' }),
      ...cast('kabir-glum', 'right', { t: 5.0, h: 0.43 }),
    ],
  });
}
