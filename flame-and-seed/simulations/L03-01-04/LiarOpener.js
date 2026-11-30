// hand-tuned (P-105-03): the slips, their flips and the atom counts on them are drawn here
/**
 * LiarOpener - lesson 03-01-04 opener (motif: wrong-flip). Six slips on a bench flip over one by
 * one; each shows atoms before and after. One has lost an atom and goes red. Is it the only one?
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring } from '../shared/OpenerKit.js';

const S = 588, XS = [380, 505, 630, 755, 880, 1005], W = 104, H = 132;
// atoms before | after, as tones; f = flame, l = lite, w = water, g = leaf
const EQ = [['ffll', 'flfl'], ['ffll', 'fll'], ['wl', 'lw'], ['ffw', 'fwf'], ['llf', 'lf'], ['wwll', 'wlwl']];
const LIAR = 1, TONE = { f: 'flame', l: 'lite', w: 'water', g: 'leaf' };

const slips = { id: 'slips', kind: 'draw', at: [0, S], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  for (let i = 0; i < 6; i++) {
    const u = kv([[1.6 + i * 0.45, 0], [2.0 + i * 0.45, 1, 'linear']], t);
    const sx = Math.max(0.04, Math.abs(Math.cos(Math.PI * u))), front = u > 0.5;
    ctx.save(); ctx.translate(XS[i], 0);
    ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.25; ctx.beginPath(); ctx.ellipse(0, 0, W * 0.55, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A; ctx.scale(sx, 1);
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.fillRect(-W / 2, -H, W, H); ctx.strokeRect(-W / 2, -H, W, H);
    if (!front) {
      ctx.strokeStyle = tones.seed; ctx.globalAlpha = A * 0.5; ctx.lineWidth = 4;
      for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(k * 26 - 30, -H + 8); ctx.lineTo(k * 26 + 30, -8); ctx.stroke(); }
    } else {
      const [a, b] = EQ[i];
      for (const [row, str] of [[-H * 0.72, a], [-H * 0.28, b]]) {
        const n = str.length;
        for (let k = 0; k < n; k++) {
          ctx.fillStyle = tones[TONE[str[k]]]; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc((k - (n - 1) / 2) * 22, row, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
      ctx.strokeStyle = tones.gold; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-26, -H * 0.5); ctx.lineTo(26, -H * 0.5); ctx.stroke();
      if (i === LIAR) {
        const r = kv([[2.6, 0], [3.0, 1]], t);
        ctx.strokeStyle = tones.flame; ctx.globalAlpha = A * r; ctx.lineWidth = 8; ctx.strokeRect(-W / 2 + 4, -H + 4, W - 8, H - 8);
        ctx.setLineDash([5, 5]); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(33, -H * 0.28, 9, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    ctx.restore(); ctx.globalAlpha = A;
  }
} };

export class LiarOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Six paper slips stand on a garden bench. One by one they flip over; each '
    + 'shows a row of atoms before and a row after. On the second slip one atom is missing after, '
    + 'and its border turns red. A ring then circles the fifth slip, where the count also falls '
    + 'short. Kabir stands with hands on hips. The question appears: Which equation is lying?';
  static OPEN = opener({
    backdrop: '../../media/L03-01-04/open-bg.jpg',
    question: 'Which equation is lying?',
    duration: 10,
    camera: [[0,672,384,1],[1,700,476,1.35],[6.5,700,476,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      slips,
      ...ring([880, 520], { t0: 5.0, r: 90, tone: 'flame' }),
      ...cast('kabir-hands-hips', 'right', { t: 4.5, h: 0.42 }),
    ],
  });
}
