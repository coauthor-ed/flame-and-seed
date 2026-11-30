// hand-tuned (P-105-06): the 8 x 8 word table and its groups lighting up are drawn here
/**
 * SpareWordsOpener - lesson 06-03-03 opener (motif: codon-table). An 8 x 8 table of sixty-four word
 * boxes on the blackboard. Groups of boxes light up, one colour per bead: first a group of six, then a
 * pair, then a single box, then all the rest quickly. Three boxes stay dark, ringed in red.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, hz } from '../shared/OpenerKit.js';

const CX = 660, CY = 290, S = 40;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
// group sizes of the real code: 3 x 6, 5 x 4, 1 x 3, 9 x 2, 2 x 1 (20 beads) and 3 stops
const SIZES = [6, 2, 1, 6, 6, 4, 4, 4, 4, 4, 3, 2, 2, 2, 2, 2, 2, 2, 2, 1];
const TONES = ['leaf', 'warm', 'water', 'gold'];
// shuffle the 64 boxes (fixed), then deal them out to the groups in order; the last 3 are stops
const ORDER = Array.from({ length: 64 }, (_, i) => i).sort((a, b) => hz(a, 5) - hz(b, 5));
const GROUP = new Array(64).fill(-1);
let k = 0;
SIZES.forEach((n, g) => { for (let j = 0; j < n; j++) GROUP[ORDER[k++]] = g; });
const LIGHT = (g) => (g === 0 ? 1.4 : g === 1 ? 2.4 : g === 2 ? 3.0 : 3.15 + (g - 3) * 0.04);

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const grid = cl((t - 0.3) / 0.5);
  for (let i = 0; i < 64; i++) {
    const r = i >> 3, c = i & 7;
    const x = CX - 4 * S + c * S + 3, y = CY - 4 * S + r * S + 3, w = S - 6;
    const g = GROUP[i];
    ctx.globalAlpha = A * grid * 0.5; ctx.fillStyle = tones.lite; ctx.fillRect(x, y, w, w);
    if (g >= 0) {
      const a = sm(cl((t - LIGHT(g)) / 0.35));
      const pulse = g < 3 ? 1 + 0.25 * Math.sin(Math.PI * cl((t - LIGHT(g)) / 0.5)) : 1;
      ctx.globalAlpha = A * a; ctx.fillStyle = tones[TONES[g % 4]];
      const ww = w * pulse;
      ctx.fillRect(x + w / 2 - ww / 2, y + w / 2 - ww / 2, ww, ww);
    } else {
      const a = sm(cl((t - 3.6) / 0.4));
      ctx.globalAlpha = A * a; ctx.fillStyle = tones.dark; ctx.fillRect(x, y, w, w);
      ctx.strokeStyle = tones.flame; ctx.lineWidth = 4; ctx.strokeRect(x - 3, y - 3, w + 6, w + 6);
    }
    ctx.globalAlpha = A * grid; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, w);
  }
  ctx.globalAlpha = A;
} };

export class SpareWordsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the blackboard is a table of sixty-four pale word boxes. Groups '
    + 'of boxes light up, one colour for each bead: first a group of six, then a pair, then one box on '
    + 'its own, then all the rest at once. Three boxes stay dark, ringed in red. Kabir counts on his '
    + 'fingers. The question appears: Why do some beads have more than one word?';
  static OPEN = opener({
    backdrop: '../../media/L04-01-04/open-bg.jpg',
    question: 'Why do some beads have more than one word?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 370, 1.15], [6.5, 672, 374, 1.15], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([CX, CY], { t0: 5.8, r: 210, tone: 'gold' }),
      ...cast('kabir-count-fingers', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
