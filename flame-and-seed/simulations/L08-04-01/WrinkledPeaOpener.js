// hand-tuned (P-105-08): a round and a wrinkled pea, a look inside each, and the gene strip under each with a junk stretch
/**
 * WrinkledPeaOpener - lesson 08-04-01 opener (motif: flip-square). On the counter a round pea and a
 * wrinkled pea. A look inside: the round pea is packed with long branching chains of gold beads; the
 * wrinkled one holds only loose beads. Under each, its gene as a strip of letters: the wrinkled pea's
 * strip has a grey junk stretch stuck in the middle.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, lens, ball, rod, tape } from '../shared/OpenerKit.js';

const SY = 620, RX = 540, WX = 820, PY = SY - 46, LY = SY - 300;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const BRANCH = [[-70, 40], [-40, 10], [-10, -20], [20, -45], [50, -70], [-40, -50], [-60, -80], [10, 30], [40, 50], [70, 70], [20, 0], [60, -10]];
const PARENT = [-1, 0, 1, 2, 3, 2, 5, 1, 7, 8, 1, 10];
const LOOSE = [[-60, 30], [-10, -50], [40, 20], [70, -40], [-50, -40], [10, 60], [0, 0]];

function pea(ctx, tones, x, y, wrinkled) {
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const a = i / 60 * Math.PI * 2, r = 46 + (wrinkled ? 5 * Math.sin(a * 7) + 3 * Math.sin(a * 3) : 0);
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.95;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.fillStyle = tones.leaf; ctx.fill(); ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.5;
  ctx.beginPath(); ctx.ellipse(x - 16, y - 18, 12, 7, -0.6, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= 0.5;
}

const peas = { id: 'peas', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * cl(t / 0.4); pea(ctx, tones, RX, PY, false); pea(ctx, tones, WX, PY, true);
  ctx.globalAlpha = A;
  const g = sm(cl((t - 3.4) / 0.6));
  tape(ctx, tones, RX - 8 * 13, SY - 150, 'ATGCCAGT', { cell: 26, h: 30, a: g });
  tape(ctx, tones, WX - 11 * 13, SY - 150, 'ATGC---CAGT', { cell: 26, h: 30, a: g, each: (i) => (i >= 4 && i <= 6 ? { glow: cl((t - 4.2) / 0.4) } : null) });
} };

export class WrinkledPeaOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the counter sit a round pea and a wrinkled pea. A round window '
    + 'opens over each to look inside: the round pea is packed with long branching chains of gold beads; '
    + 'the wrinkled pea holds only loose gold beads. Under each pea a strip of letters appears, its gene: '
    + 'the wrinkled pea\'s strip has a grey junk stretch stuck in the middle, ringed in gold. Kabir holds '
    + 'out his cupped hands. The question appears: What is the gene behind a wrinkled pea?';
  static OPEN = opener({
    backdrop: '../../media/L08-04-01/open-bg.jpg',
    question: 'What is the gene behind a wrinkled pea?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 430, 1.25], [6.5, 680, 430, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      peas,
      ...lens([RX, LY], { id: 'lens-round', r: 110, from: [RX, PY - 30], t0: 1.6, inner(ctx, { t, tones }) {
        const g = cl((t - 2.0) / 1.0);
        BRANCH.forEach(([x, y], i) => { const p = PARENT[i]; if (p >= 0 && i / BRANCH.length < g) rod(ctx, tones, BRANCH[p][0], BRANCH[p][1], x, y, 5, 'lite'); });
        BRANCH.forEach(([x, y], i) => { if (i / BRANCH.length < g) ball(ctx, tones, x, y, 11, 'gold'); });
      } }),
      ...lens([WX, LY], { id: 'lens-wrinkled', r: 110, from: [WX, PY - 30], t0: 1.9, inner(ctx, { t, tones }) {
        LOOSE.forEach(([x, y], i) => ball(ctx, tones, x + Math.sin(t * 2 + i) * 4, y + Math.cos(t * 1.7 + i) * 4, 11, 'gold', cl((t - 2.3 - i * 0.1) / 0.3)));
      } }),
      ...ring([WX, SY - 150], { t0: 5.8, r: 170, tone: 'gold' }),
      ...cast('kabir-hands-cupped', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
