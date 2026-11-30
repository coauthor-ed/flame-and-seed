// hand-tuned (P-105-06): the row of three-letter words, the off-by-one cut and the beads that change are drawn here
/**
 * OffByOneOpener - lesson 06-05-04 opener (motif: shifted-frame). A row of eight three-letter words
 * floats over the courtyard bench, a bead under each word. A gold cut lands one letter past a word's
 * end. Every word after the cut regroups, shifted by one letter, and every bead after it changes.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, tape } from '../shared/OpenerKit.js';

const SY = 560, TY = 400, BY = 478, CELL = 26, GAP = 8;
const SEQ = 'AUGGCUAAGCCAGAUUGCGGAAUC';           // 24 letters = 8 words
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const CUT = 2.4, SHIFT = 3.0, CUTI = 7;                   // the cut lands after letter 7 (one past the 6|7 word end)
const X0 = 672 - (24 * CELL + 7 * GAP) / 2;
const BT = ['leaf', 'water', 'gold', 'warm', 'leaf', 'flame', 'water', 'gold'];
const BT2 = ['flame', 'gold', 'leaf', 'flame', 'water'];   // the beads after the cut, once shifted
// x of letter i when words are cut at 0,3,6,... (old) or, after CUTI, at CUTI, CUTI+3, ... (new)
const xOld = (i) => X0 + i * CELL + Math.floor(i / 3) * GAP;
const xNew = (i) => (i < CUTI ? xOld(i) : X0 + i * CELL + (Math.floor((CUTI - 1) / 3) + 1 + Math.floor((i - CUTI) / 3)) * GAP);

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, a = cl((t - 0.2) / 0.4), s = sm(cl((t - SHIFT) / 0.6));
  tape(ctx, tones, 0, TY, SEQ, { cell: CELL, h: 30, a, each: (i) => ({ dx: lerp(xOld(i), xNew(i), s) - i * CELL }) });
  // the beads: one under each word; after the shift, the ones past the cut move and change
  for (let w = 0; w < 8; w++) {
    const bx = xOld(w * 3) + 1.5 * CELL;
    const late = w * 3 + 2 >= CUTI;
    const ch = late ? sm(cl((t - SHIFT - 0.3 - (w - 2) * 0.12) / 0.4)) : 0;
    ball(ctx, tones, bx, BY, 15, BT[w], a * (1 - ch));
    if (late && ch > 0) {
      const k = w - 2, nx = k >= 0 && k < 5 ? xNew(CUTI + k * 3) + 1.5 * CELL : bx;
      ball(ctx, tones, lerp(bx, nx, ch), BY, 15, BT2[Math.max(0, k) % 5], ch);
    }
  }
  // the cut: a gold blade drops between letters CUTI - 1 and CUTI
  const u = cl((t - CUT + 0.5) / 0.5), ca = cl((t - CUT + 0.6) / 0.2);
  const cx = (xOld(CUTI - 1) + CELL + xOld(CUTI)) / 2;
  ctx.globalAlpha = A * ca; ctx.fillStyle = tones.dark; ctx.fillRect(cx - 5, TY - 70 - 120 * (1 - u * u), 10, 100);
  ctx.fillStyle = tones.gold; ctx.fillRect(cx - 3, TY - 68 - 120 * (1 - u * u), 6, 96);
  ctx.globalAlpha = A;
} };

export class OffByOneOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A row of eight three-letter words floats over the courtyard bench, '
    + 'with a bead under each word. A gold cut lands one letter past the end of a word. Every word after '
    + 'the cut regroups, shifted by one letter, and every bead after it changes to a different kind. Kabir '
    + 'rests his chin in his hands. The question appears: What breaks when a cut lands one letter off?';
  static OPEN = opener({
    backdrop: '../../media/L03-05-02/open-bg.jpg',
    question: 'What breaks when a cut lands one letter off?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 420, 1.2], [6.5, 700, 424, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([800, (TY + BY) / 2], { t0: 5.8, r: 200, tone: 'flame' }),
      ...cast('kabir-chin-in-hands', 'left', { t: 4.6, h: 0.43 }),
    ],
  });
}
