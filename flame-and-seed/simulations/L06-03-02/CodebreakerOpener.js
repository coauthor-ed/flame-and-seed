// hand-tuned (P-105-06): the test tube, the all-U strip going in and the one-bead chain coming out are drawn here
/**
 * CodebreakerOpener - lesson 06-03-02 opener (motif: one-letter-chain). A test tube stands in a rack
 * under the desk lamp. A strip of eight boxes, all the same letter, slides into it box by box. Then
 * a chain of beads, all of one kind, grows up out of the tube.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, tape, chain } from '../shared/OpenerKit.js';

const SY = 516, TX = 672, TW = 70, TH = 190, TOP = SY - TH;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const IN0 = 1.0, PER = 0.22;                              // box i enters at IN0 + i * PER

const tube = { id: 'tube', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const x0 = TX - TW / 2;
  // liquid
  ctx.save(); ctx.beginPath(); ctx.roundRect(x0, TOP, TW, TH - 20, [0, 0, TW / 2, TW / 2]); ctx.clip();
  ctx.globalAlpha = A * 0.55; ctx.fillStyle = tones.leaf; ctx.fillRect(x0, TOP + TH * 0.45, TW, TH);
  ctx.restore();
  ctx.globalAlpha = A; ctx.strokeStyle = tones.dark; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(x0, TOP, TW, TH - 20, [0, 0, TW / 2, TW / 2]); ctx.stroke();
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 3; ctx.globalAlpha = A * 0.6;
  ctx.beginPath(); ctx.moveTo(x0 + 12, TOP + 16); ctx.lineTo(x0 + 12, TOP + TH - 60); ctx.stroke();
  // rack
  ctx.globalAlpha = A; ctx.fillStyle = tones.seed; ctx.fillRect(TX - 80, SY - 60, 160, 14); ctx.fillRect(TX - 74, SY - 60, 12, 60); ctx.fillRect(TX + 62, SY - 60, 12, 60);
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.strokeRect(TX - 80, SY - 60, 160, 14);
} };

const strip = { id: 'strip', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  // each box slides along a curve from the left down into the tube mouth, then is gone
  for (let i = 0; i < 8; i++) {
    const s = IN0 + i * PER;
    const u = cl((t - 0.4 - s + 0.6) / 1.2);
    const x = TX - 400 + 400 * sm(u) - i * 30 * (1 - sm(u)), y = TOP - 70 + 80 * sm(cl((u - 0.75) / 0.25)) - 30 * Math.sin(Math.PI * u);
    const a = cl((t - 0.3) / 0.4) * (1 - cl((u - 0.9) / 0.1));
    tape(ctx, tones, x - 13, y, 'U', { cell: 26, h: 28, a });
  }
} };

const out = chain([0, 0], { id: 'out', r: 17, tone: 'warm', front: false,
  pos: (t) => Array.from({ length: 6 }, (_, i) => {
    const u = cl((t - 3.0 - i * 0.35) / 0.5);
    const tx = TX + 70 + i * 34, ty = TOP - 40 - i * 26 + Math.sin(i * 1.3 + t * 1.2) * 5;
    return [TX + (tx - TX) * sm(u), TOP + 10 + (ty - TOP - 10) * sm(u)];
  }),
  show: (i, t) => cl((t - 3.0 - i * 0.35) / 0.3) });

export class CodebreakerOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Under the desk lamp a test tube stands in a rack. A strip of eight '
    + 'boxes, every one the same letter, slides into the tube one box at a time. Then a chain of six '
    + 'beads, all of one kind, grows up out of the tube. Ajji points at it. The question appears: What '
    + 'chain does a message of only U make?';
  static OPEN = opener({
    backdrop: '../../media/L06-03-02/open-bg.jpg',
    question: 'What chain does a message of only U make?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 360, 1.25], [6.5, 690, 364, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.2]],
    layers: [
      tube,
      strip,
      ...out,
      ...ring([TX + 140, TOP - 90], { t0: 5.8, r: 140, tone: 'gold' }),
      ...cast('ajji-point-explain', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
