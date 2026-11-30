// hand-tuned (P-105-06): the five-piece strip, its three edited copies and their three shapes are drawn here
/**
 * OneGeneOpener - lesson 06-05-03 opener (motif: many-from-one). A strip of five coloured pieces floats
 * over the slab. Three copies of it appear below; each copy drops a different piece and closes up.
 * Then each copy curls into its own shape: a ring, a hairpin and a spiral.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, tape } from '../shared/OpenerKit.js';

const SY = 520, X0 = 470, CELL = 18, PL = 4;              // 5 pieces x 4 boxes
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const PT = ['warm', 'leaf', 'water', 'gold', 'flame'];
const KEEP = [[0, 1, 2, 4], [0, 2, 3, 4], [0, 1, 3, 4]];
const ROWS = [300, 370, 440, 510].map((y) => y - 46);
const SHAPE_X = [520, 690, 860];
// the three shapes, as 16 points each (relative to the shape's centre)
const SHAPES = [
  (i) => [Math.cos(i / 16 * Math.PI * 2) * 42, Math.sin(i / 16 * Math.PI * 2) * 42],
  (i) => (i < 8 ? [-18, 40 - i * 11] : [18, -48 + (i - 8) * 11]),
  (i) => { const a = i * 0.62; const r = 8 + i * 2.6; return [Math.cos(a) * r, Math.sin(a) * r]; },
];

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const a = cl((t - 0.2) / 0.4);
  const top = Array.from({ length: 5 * PL }, (_, i) => Math.floor(i / PL));
  // the gene: five pieces, each box in its piece's tone
  tape(ctx, tones, X0, ROWS[0], top.map(() => '.'), { cell: CELL, h: 22, a, each: (i) => ({ tone: PT[top[i]] }) });
  KEEP.forEach((keep, r) => {
    const appear = cl((t - 1.4 - r * 0.25) / 0.4);
    const drop = sm(cl((t - 2.2 - r * 0.2) / 0.5)), close = sm(cl((t - 2.7 - r * 0.2) / 0.5));
    const curl = sm(cl((t - 3.4 - r * 0.3) / 0.9));
    const y0 = ROWS[r + 1];
    let slot = 0;
    for (let p = 0; p < 5; p++) {
      const kept = keep.includes(p);
      for (let b = 0; b < PL; b++) {
        const i = p * PL + b;
        let x = X0 + i * CELL, y = lerp(ROWS[0], y0, sm(appear)), al = appear;
        if (!kept) { y += drop * 40; al *= 1 - drop; }
        else {
          const k = slot++;
          x = lerp(x, X0 + 2 * CELL + k * CELL, close);
          const [sx, sy] = SHAPES[r](k);
          x = lerp(x, SHAPE_X[r] + sx, curl); y = lerp(y, y0 + 10 + sy * 0.9, curl);
        }
        if (al > 0.01) tape(ctx, tones, x - CELL / 2, y, '.', { cell: CELL, h: 20, a: al, each: () => ({ tone: PT[p] }) });
      }
    }
  });
} };

export class OneGeneOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A strip of five coloured pieces floats over the slab. Three copies '
    + 'of it appear below. Each copy drops a different piece and closes up the gap. Then each copy curls '
    + 'into its own shape: a ring, a hairpin and a spiral. Ajji folds her arms. The question appears: How '
    + 'can one gene make several proteins?';
  static OPEN = opener({
    backdrop: '../../media/L04-04-02/open-bg.jpg',
    question: 'How can one gene make several proteins?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 380, 1.2], [6.5, 690, 384, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([690, 400], { t0: 5.8, r: 220, tone: 'water' }),
      ...cast('ajji-arms-folded', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
