// hand-tuned (P-105-06): the strip with grey stretches, the scissors and the joined strip are drawn here
/**
 * SpliceEditorOpener - lesson 06-05-02 opener (motif: cut-and-join). A letter strip lies over the
 * counter: four coloured pieces with grey stretches between them. A pair of scissors snips out each
 * grey stretch in turn, and the grey bits drop away. Then the coloured pieces slide together into one
 * short strip.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, tape, rod } from '../shared/OpenerKit.js';

const SY = 551, TY = SY - 40, X0 = 404, CELL = 19;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const PARTS = ['AUGGC', '-----', 'CAUCG', '----', 'GGAUC', '------', 'UCGAA'];
const CUT = [1.6, 2.3, 3.0];                              // each grey stretch is cut out at
const JOIN = 3.8;
const START = []; let acc = 0; for (const p of PARTS) { START.push(acc); acc += p.length; }
const EXON_AT = []; let e = 0; PARTS.forEach((p, k) => { if (p[0] !== '-') { EXON_AT[k] = e; e += p.length; } });
const W = e * CELL, JX = 672 - W / 2;                     // where the joined strip sits

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const a = cl((t - 0.2) / 0.4), j = sm(cl((t - JOIN) / 0.8));
  PARTS.forEach((p, k) => {
    if (p[0] === '-') {
      const ci = (k - 1) / 2, u = cl((t - CUT[ci] - 0.25) / 0.8);
      tape(ctx, tones, X0 + START[k] * CELL, TY + u * u * 70, p, { cell: CELL, h: 24, a: a * (1 - sm(cl((u - 0.4) / 0.6))) });
    } else {
      const x = lerp(X0 + START[k] * CELL, JX + EXON_AT[k] * CELL, j);
      tape(ctx, tones, x, TY - 8 * Math.sin(Math.PI * j), p, { cell: CELL, h: 24, a });
    }
  });
  // the scissors: hop from one grey stretch to the next and snip each one's two ends
  const which = CUT.reduce((n, c) => (t > c - 0.5 ? n + 1 : n), 0) - 1;
  if (which < 0 || t > CUT[2] + 0.9) return;
  const k = which * 2 + 1, c = CUT[which];
  const sx = X0 + (START[k] + PARTS[k].length / 2) * CELL;
  const snip = Math.abs(Math.sin(Math.PI * cl((t - c + 0.2) / 0.5) * 2));
  const sa = cl((t - CUT[0] + 0.5) / 0.3) * (1 - cl((t - CUT[2] - 0.6) / 0.3));
  const by = TY - 70;
  for (const s of [-1, 1]) {
    const ang = s * (0.18 + 0.35 * snip);
    const ex = sx + Math.sin(ang) * 70, ey = by + Math.cos(ang) * 60;
    rod(ctx, tones, sx, by - 10, ex, ey, 7, 'lite', sa);
    const A = ctx.globalAlpha; ctx.globalAlpha = A * sa; ctx.strokeStyle = tones.dark; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(sx - Math.sin(ang) * 34, by - 10 - Math.cos(ang) * 28, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = A;
  }
} };

export class SpliceEditorOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A letter strip lies over the counter: four coloured pieces with grey '
    + 'stretches between them. A pair of scissors snips out each grey stretch in turn, and the grey bits '
    + 'drop away. Then the coloured pieces slide together into one short strip. Kabir shrugs. The question '
    + 'appears: Why is a gene written with junk in it?';
  static OPEN = opener({
    backdrop: '../../media/L02-02-02/open-bg.jpg',
    question: 'Why is a gene written with junk in it?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 439, 1.25], [6.5, 672, 443, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([672, TY - 10], { t0: 5.8, r: 200, tone: 'leaf' }),
      ...cast('kabir-shrug', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
