// hand-tuned (P-105-08): four threads in two pairs, the pairs lining up, the cell splitting with one of each pair per side
/**
 * HalfOpener - lesson 08-03-01 opener (motif: halve-count). A cell holds four threads: two long green
 * ones and two short blue ones, a matching pair of each. The pairs line up side by side across the
 * middle. The cell splits in two, and each new cell takes one long and one short thread, then turns
 * into a gold-rimmed pollen grain.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 650, C = [672, SY - 210], R = 124;
// [tone, length, loose x, loose y, loose angle, side it goes to]
const TH = [['leaf', 92, -50, -40, 0.7, -1], ['leaf', 92, 40, 30, -0.5, 1], ['water', 52, 30, -55, 1.2, 1], ['water', 52, -40, 50, -1.0, -1]];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.5));
  const line = sm(cl((t - 2.0) / 0.9)), split = sm(cl((t - 3.4) / 1.0)), pollen = sm(cl((t - 4.4) / 0.6));
  const d = 140 * split, rr = lerp(R, 92, split);
  // the cell: one round body, then two lobes that part
  ctx.globalAlpha = A * seen;
  for (const s of split > 0.02 ? [-1, 1] : [0]) {
    ctx.beginPath(); ctx.arc(C[0] + s * d, C[1], rr, 0, Math.PI * 2);
    ctx.fillStyle = tones.leaf; ctx.globalAlpha = A * seen * 0.25; ctx.fill();
    ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 6; ctx.stroke();
    if (pollen > 0) {
      ctx.globalAlpha = A * pollen; ctx.strokeStyle = tones.gold; ctx.lineWidth = 7; ctx.setLineDash([12, 9]);
      ctx.beginPath(); ctx.arc(C[0] + s * d, C[1], rr + 9, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  // the threads: loose, then paired across the middle, then one of each pair to each side
  ctx.lineCap = 'round';
  TH.forEach(([tone, len, lx, ly, la, side], i) => {
    const pairY = i < 2 ? -32 : 32, px = side * 14;
    const x = C[0] + lerp(lerp(lx, px, line), side * d + (i < 2 ? -12 : 12), split);
    const y = C[1] + lerp(ly, pairY, line);
    const a = lerp(la, 0, line);
    ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.dark; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(x - Math.sin(a) * len / 2, y - Math.cos(a) * len / 2); ctx.lineTo(x + Math.sin(a) * len / 2, y + Math.cos(a) * len / 2); ctx.stroke();
    ctx.strokeStyle = tones[tone]; ctx.lineWidth = 12; ctx.stroke();
  });
  ctx.globalAlpha = A;
} };

export class HalfOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Over the bench a cell holds four threads: two long green ones and two '
    + 'short blue ones, a matching pair of each. The pairs line up across the middle. The cell splits in '
    + 'two, and each new cell takes one long and one short thread, then gets a gold rim like a pollen '
    + 'grain. Ajji watches. The question appears: How many must a pollen cell carry?';
  static OPEN = opener({
    backdrop: '../../media/L01-03-04/open-bg.jpg',
    question: 'How many must a pollen cell carry?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 450, 1.25], [6.5, 672, 450, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([C[0], C[1]], { t0: 5.8, r: 280, tone: 'gold' }),
      ...cast('ajji-stand-watch', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
