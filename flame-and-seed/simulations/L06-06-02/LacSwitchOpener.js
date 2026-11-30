// hand-tuned (P-105-06): the gene strip, the blocking bar, the milk-sugar drop and the cutters are drawn here
/**
 * LacSwitchOpener - lesson 06-06-02 opener (motif: switch-on). A letter strip lies on the dairy table
 * with a green gene in its middle and a grey bar standing across the strip just before it. A white
 * drop of milk sugar falls onto the bar; the bar tips over and slides away. Then gold cutter beads come
 * out of the gene one by one and drift up.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, tape } from '../shared/OpenerKit.js';

const SY = 372, TY = SY - 18, X0 = 380, CELL = 20;
const SEQ = 'CGAUAAGGCAUGGCUAAGCUUGCAUCA';
const G0 = 9, G1 = 20;                                     // the gene boxes
const BARX = X0 + 7.5 * CELL;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const OUT = [3.0, 3.5, 4.0, 4.5, 5.0];

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, a = cl((t - 0.2) / 0.4);
  const on = sm(cl((t - 2.7) / 0.4));
  tape(ctx, tones, X0, TY, SEQ, { cell: CELL, h: 20, a, each: (i) => (i >= G0 && i <= G1 ? { glow: 0.35 + 0.65 * on } : null) });
  // the bar: stands across the strip; tips over to the right and slides off at 2.4
  const tip = sm(cl((t - 2.3) / 0.5)), off = sm(cl((t - 2.7) / 0.8));
  const ba = a * (1 - off);
  ctx.save(); ctx.translate(BARX + off * 140, TY + 12); ctx.rotate(tip * Math.PI / 2);
  ctx.globalAlpha = A * ba; ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.roundRect(-14, -96, 28, 96, 8); ctx.fill();
  ctx.fillStyle = tones.glass; ctx.beginPath(); ctx.roundRect(-10, -92, 20, 88, 6); ctx.fill();
  ctx.restore(); ctx.globalAlpha = A;
  // the milk-sugar drop
  const u = cl((t - 1.6) / 0.6);
  if (t > 1.3 && t < 2.5) ball(ctx, tones, BARX, TY - 230 * (1 - u * u) - 98, 11, 'lite', cl((t - 1.3) / 0.3) * (1 - cl((t - 2.3) / 0.2)));
  // the cutters: gold beads that leave the gene and drift upward
  OUT.forEach((s, k) => {
    const v = cl((t - s) / 2.2);
    if (v <= 0) return;
    const gx = X0 + (G0 + 1 + k * 2.2) * CELL;
    const x = gx + Math.sin(v * 5 + k) * 18, y = TY - 20 - v * 180;
    ball(ctx, tones, x, y, 11, 'gold', cl(v / 0.1));
  });
} };

export class LacSwitchOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A letter strip lies on the dairy table with a gene in its middle and '
    + 'a grey bar standing across the strip just before it. A white drop of milk sugar falls onto the bar. '
    + 'The bar tips over and slides away, and the gene starts to glow. Gold cutter beads come out of the '
    + 'gene one by one and drift up. Kabir watches. The question appears: How can a gene switch on only '
    + 'when needed?';
  static OPEN = opener({
    backdrop: '../../media/L04-03-02/open-bg.jpg',
    question: 'How can a gene switch on only when needed?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 307, 1.25], [6.5, 660, 311, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([X0 + 14 * CELL, TY - 70], { t0: 5.8, r: 160, tone: 'gold' }),
      ...cast('kabir-stand-watch', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
