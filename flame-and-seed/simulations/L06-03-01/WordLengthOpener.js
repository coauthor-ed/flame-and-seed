// hand-tuned (P-105-06): the letter tiles, the pair grid, the triple block and the bead rack are drawn here
/**
 * WordLengthOpener - lesson 06-03-01 opener (motif: pairs-and-triples). Four letter tiles stand on the
 * counter beside a rack of twenty beads. The letters pair up into a grid of sixteen two-letter words;
 * sixteen beads light up and four stay dark. Then the grid becomes a block of sixty-four three-letter
 * words, and every bead lights.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, tape } from '../shared/OpenerKit.js';

const SY = 536;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const L4 = 'AUGC';
const GX = 600, GY = 300;                                 // word grid centre
const RX = 860, RY = 330;                                 // bead rack (4 x 5) centre
const TONES = ['leaf', 'warm', 'water', 'flame', 'gold'];

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the four letters on the counter
  tape(ctx, tones, GX - 88, SY - 26, L4, { cell: 44, h: 44, a: cl((t - 0.3) / 0.4) });
  const pairs = sm(cl((t - 1.2) / 0.8)) * (1 - sm(cl((t - 3.2) / 0.4)));
  const trip = sm(cl((t - 3.4) / 0.8));
  // 16 pairs: 4 x 4
  for (let i = 0; i < 16; i++) {
    const a = cl(pairs * 16 - i * 0.7);
    if (a <= 0) continue;
    const r = i >> 2, c = i & 3;
    tape(ctx, tones, GX - 130 + c * 66, GY - 75 + r * 50, L4[r] + L4[c], { cell: 22, h: 22, a });
  }
  // 64 triples: 8 x 8 small blocks of three
  for (let i = 0; i < 64; i++) {
    const a = cl(trip * 64 / 6 - i * 0.16);
    if (a <= 0) continue;
    const r = i >> 3, c = i & 7;
    tape(ctx, tones, GX - 150 + c * 38, GY - 105 + r * 26, L4[r & 3] + L4[c & 3] + L4[(r >> 2) + 2 * (c >> 2)], { cell: 11, h: 18, a });
  }
  // the bead rack: 16 light with the pairs, all 20 with the triples
  for (let i = 0; i < 20; i++) {
    const r = Math.floor(i / 4), c = i % 4;
    const x = RX - 60 + c * 40, y = RY - 80 + r * 40;
    const lit = i < 16 ? cl((t - 1.6 - i * 0.05) / 0.3) : cl((t - 4.0 - (i - 16) * 0.12) / 0.3);
    ball(ctx, tones, x, y, 13, 'smoke', cl((t - 0.4) / 0.4) * (1 - lit));
    ball(ctx, tones, x, y, 13, TONES[(i * 3) % 5], lit);
    if (i >= 16 && t > 2.0 && t < 4.4) {
      ctx.globalAlpha = A * cl((t - 2.0) / 0.3) * (1 - cl((t - 4.0) / 0.4)); ctx.strokeStyle = tones.flame; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = A;
    }
  }
  ctx.globalAlpha = A;
} };

export class WordLengthOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Four letter tiles stand on the counter beside a rack of twenty grey '
    + 'beads. The letters pair up into a grid of sixteen two-letter words, and sixteen beads light up; '
    + 'four stay grey, ringed in red. Then the grid becomes a block of sixty-four three-letter words, and '
    + 'the last four beads light too. Kabir counts on his fingers. The question appears: How many letters '
    + 'make a word for a bead?';
  static OPEN = opener({
    backdrop: '../../media/L04-02-02/open-bg.jpg',
    question: 'How many letters make a word for a bead?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 720, 400, 1.2], [6.5, 720, 404, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([RX, RY], { t0: 5.8, r: 150, tone: 'gold' }),
      ...cast('kabir-count-fingers', 'left', { t: 4.6, h: 0.43 }),
    ],
  });
}
