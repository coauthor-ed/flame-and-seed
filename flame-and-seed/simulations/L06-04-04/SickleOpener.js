// hand-tuned (P-105-06): the glass vessel, the drifting red cells and the rods that jam are drawn here
/**
 * SickleOpener - lesson 06-04-04 opener (motif: round-to-rod). A glass vessel lies on the clinic table,
 * wide on the left and narrow on the right. Round red cells drift along it and squeeze through the
 * narrow part. Then the last three stretch into curved rods and jam at the narrow mouth; the cells
 * behind them stop.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 530, VY = SY - 52, X0 = 360, XN = 760, X1 = 1000;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const half = (x) => (x < XN - 60 ? 40 : x > XN + 20 ? 22 : 40 - 18 * sm((x - XN + 60) / 80));
const N = 7, SICK = 3.0, JAM = XN - 6;

function vessel(ctx, tones, A) {
  const top = [], bot = [];
  for (let x = X0; x <= X1; x += 10) { top.push([x, VY - half(x)]); bot.push([x, VY + half(x)]); }
  ctx.globalAlpha = A * 0.35; ctx.fillStyle = tones.glass;
  ctx.beginPath(); top.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); bot.reverse().forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill();
  bot.reverse();
  ctx.globalAlpha = A; ctx.strokeStyle = tones.dark; ctx.lineWidth = 5;
  for (const L of [top, bot]) { ctx.beginPath(); L.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); ctx.stroke(); }
  ctx.globalAlpha = A * 0.3; ctx.fillStyle = tones.dark; ctx.fillRect(X0, SY - 8, X1 - X0, 6);
  ctx.globalAlpha = A;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  vessel(ctx, tones, A * cl((t - 0.2) / 0.4));
  for (let i = 0; i < N; i++) {
    const sick = i >= N - 3;
    // position: all drift right at the same pace; the sick ones stop at the narrow mouth, the ones behind queue
    let x = X0 + 60 + t * 120 - i * 74;
    if (sick) {
      const k = i - (N - 3);
      x = Math.min(x, JAM - k * 46);
    }
    const s = sick ? sm(cl((t - SICK - (i - N + 3) * 0.15) / 0.7)) : 0;
    const r = 24;
    const squeeze = Math.min(1, (half(x) - 6) / r);
    const a = cl((t - 0.3 - i * 0.05) / 0.4) * (1 - cl((x - X1 + 30) / 30));
    if (a <= 0 || x < X0 + 10) continue;
    ctx.save(); ctx.translate(x, VY); ctx.globalAlpha = A * a;
    if (s < 0.02) {
      ctx.scale(1 / Math.max(0.6, squeeze), Math.max(0.6, squeeze));
      ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(0, 0, r + 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = tones.flame; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = A * a * 0.45; ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2); ctx.fill();
    } else {
      // the cell bends into a crescent rod
      ctx.rotate(0.9 + (i % 2) * 0.5);
      const R = r * (1 + 1.4 * s), th = r * (1 - 0.55 * s), sw = Math.PI * (1 - 0.35 * s);
      ctx.strokeStyle = tones.dark; ctx.lineWidth = th * 2 + 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, R * 0.6, R, -Math.PI / 2 - sw / 2, -Math.PI / 2 + sw / 2); ctx.stroke();
      ctx.strokeStyle = tones.flame; ctx.lineWidth = th * 2; ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = A;
} };

export class SickleOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A glass vessel lies on the clinic table, wide on the left and narrow '
    + 'on the right. Round red blood cells drift along it and squeeze through the narrow part. Then the '
    + 'last three stretch into stiff curved rods and jam at the narrow mouth. Ajji looks on. The question '
    + 'appears: How can one letter bend a red blood cell?';
  static OPEN = opener({
    backdrop: '../../media/L06-04-04/open-bg.jpg',
    question: 'How can one letter bend a red blood cell?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 420, 1.25], [6.5, 680, 424, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([JAM - 40, VY], { t0: 5.8, r: 130, tone: 'flame' }),
      ...cast('ajji-stand-watch', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
