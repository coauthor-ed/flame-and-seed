/**
 * CountTheWaysScene - blk-l03-08-01-s03 (observe). Ajji puts coins on the table
 * so the learner can count the ways a thing can arrange itself, and then turns
 * the same counting on a box of four ink particles.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens card  - coins are coins; the box holds four particles so you can
 *                   count; a real jug holds more particles than there are stars.
 *   1 Four coins - toss, then all 16 ways as 16 little rows of four real coins;
 *                   ask the count card for the two numbers the slide names.
 *   2 Ten coins  - the same 1024 ways as 1024 tiles coloured by their heads, so
 *                   the picture of the spread is the histogram.
 *   3 A hundred - the sim counts for you: log bars for 0, 25, 50 and 100 heads.
 *   4 The box   - four particles and a partition down the middle; the same two
 *                   counts, asked of the box instead of the coins.
 *
 * Canvas: coins flipping, tiles popping in one at a time and particles easing
 * into place are motion over time; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, drawWall, drawShelf, rr, mix } from '../shared/StoryKit.js';
import {
  comb, pow2, bigLabel, countLabel, multLabel, COINS, TALLY_K, TALLY_LABEL, coinChip,
  STAGE, COL, BENCH_Y, drawLattice, latticeCell, latticePos, drawTrayRow,
  drawTally, drawBigNumber, drawChart, drawCarton, drawMolecule, drawCoin, drawHeadKey,
} from './CountWaysKit.js';

const S_LENS = 0, S_FOUR = 1, S_TEN = 2, S_HUNDRED = 3, S_BOX = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_FOUR, dwellMs: null }],
  [{ idx: S_TEN, dwellMs: null }],
  [{ idx: S_HUNDRED, dwellMs: null }],
  [{ idx: S_BOX, dwellMs: null }],
];

const REVEAL_S = 1.6;          // the ways appear one tile at a time
const TOSS_S = 0.55;           // a coin is mid-flip for this long
const GLIDE_S = 0.9;           // a particle eases into its place over this
const CARTON = { x: 58, y: 134, w: 300, h: 296 };   // the box stands on the bench
const DOT_R = 17;
const INK = (c) => mix(c.s1, c.s5, 0.62);
const BIG_BARS = [
  { k: 0, v: 1, label: '0 heads' },
  { k: 25, v: comb(100, 25), label: '25 heads' },
  { k: 50, v: comb(100, 50), label: '50 heads' },
  { k: 100, v: 1, label: '100 heads' },
];
/**
 * Spots inside the carton. The left half carries two columns of two - l1/l2 out
 * near the wall, l3/l4 in nearer the middle - so "all four on the left" has four
 * places to go and draws as four dots clear of the partition. The right half keeps
 * its pair, and l1/l2 with r1/r2 is the two-and-two state.
 */
const SPOT = {
  l1: [CARTON.x + 62, CARTON.y + 96], l2: [CARTON.x + 62, CARTON.y + 200],
  l3: [CARTON.x + 112, CARTON.y + 96], l4: [CARTON.x + 112, CARTON.y + 200],
  r1: [CARTON.x + 238, CARTON.y + 96], r2: [CARTON.x + 238, CARTON.y + 200],
};
/** All four on the left, and two on each side. */
const ALL_LEFT = [SPOT.l1, SPOT.l2, SPOT.l3, SPOT.l4];
const TWO_TWO = [SPOT.l1, SPOT.l2, SPOT.r1, SPOT.r2];

export class CountTheWaysScene extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static CONTINUOUS = false;      // comes to rest: see busy()
  static ARIA_LABEL =
    'Every way the coins can land is listed. Four coins have 16 ways: only 1 of the 16 gives four heads, ' +
    'and 6 give two heads and two tails, so two and two is six times more likely. Ten coins have 1024 ' +
    'ways: 1 gives ten heads and 252 give five and five. A hundred coins have 1.3 times 10 to the 30 ways, ' +
    'and 10 to the 29 of them give fifty and fifty. In the box, 1 way puts all four particles on the left ' +
    'and 6 ways put two on each side.';

  static CONTROLS = [
    {
      type: 'select', id: 'coins', label: 'How many:',
      options: COINS.map((n) => ({ value: String(n), label: coinChip(n) })),
    },
    { type: 'button', id: 'list', label: 'List the ways' },
    { type: 'button', id: 'tally', label: 'Count them up' },
  ];

  constructor(container, config) {
    super(container, config);
    this._n = 4;
    this._known = [false, false];
    this._heads = [true, false, true, false];
    this._reveal = 0;
    this._tossT = -1;
    this._found = false;
    this._hit = [];
    this._box = {
      p: TWO_TWO.map(([x, y]) => ({ x, y, fx: x, fy: y, tx: x, ty: y })),
      t: GLIDE_S, dur: GLIDE_S,
    };
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => drawCoin(g, c, x, y, 14, true),
        text: 'coins are coins', sub: 'nothing added to the toss',
      },
      {
        icon: (g, x, y) => {
          for (const [dx, dy] of [[-9, -6], [7, -9], [-6, 9], [9, 6]]) {
            g.beginPath(); g.arc(x + dx, y + dy, 4.5, 0, Math.PI * 2);
            g.fillStyle = c.s5; g.fill();
          }
        },
        text: 'the box holds four', sub: 'a real jug holds 10^24',
      },
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 16; i++) {
            g.fillStyle = mix(c.s1, c.s5, (i % 4) / 3);
            g.fillRect(x - 16 + (i % 4) * 8, y - 16 + Math.floor(i / 4) * 8, 6, 6);
          }
        },
        text: 'one tile per way', sub: '1024 tiles, all counted',
      },
    ];
  }

  // -- Beats ------------------------------------------------------------------

  enter(stage) {
    this._found = false;
    if (stage === S_BOX) {
      // The box beat draws four particles, so its toss is four coins too: without
      // this it inherits whatever coin count the previous beat left behind.
      this._n = 4;
      this._reset();
      this._glideTo(TWO_TWO);
      this.requestUiUpdate?.();
      return;
    }
    this._n = stage === S_FOUR ? 4 : stage === S_TEN ? 10 : stage === S_HUNDRED ? 100 : 4;
    this._reset();
    // The beat owns the coin count, so the bar has to be re-read from the scene:
    // otherwise the "How many:" dropdown keeps whatever it was mounted with and
    // reads as a dead control.
    this.requestUiUpdate?.();
  }

  /** A fresh toss, an empty count card, and the ways about to be listed. */
  _reset() {
    this._known = [false, false];
    this._reveal = 0;
    this._tossT = 0;
    this._heads = Array.from({ length: this._n }, () => Math.random() < 0.5);
  }

  /** Ease the four box particles to the given spots over GLIDE_S. */
  _glideTo(spots) {
    this._box.p.forEach((q, i) => {
      q.fx = q.x; q.fy = q.y;
      [q.tx, q.ty] = spots[i] ?? spots[spots.length - 1];
    });
    this._box.t = 0;
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_BOX) return id === 'coins' || id === 'list';
    return false;
  }

  // Never disabled: a beat change starts a 1.6 s replay, and a bar that locks
  // during it swallows the first press the learner makes after the beat lands.
  isControlDisabled() { return false; }

  getControlValue(id) { return id === 'coins' ? String(this._n) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'coins') { this._n = Number(value); this._reset(); }
    else if (id === 'list') this._reset();
    else if (id === 'tally') {
      this._known = [true, true];
      if (this.stage === S_BOX) this._glideTo(TWO_TWO);
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    for (let i = 0; i < this._hit.length; i++) {
      const h = this._hit[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        this._known[i] = true;
        if (this.stage === S_BOX) this._glideTo(i === 0 ? ALL_LEFT : TWO_TWO);
        this.requestUiUpdate?.();
        return;
      }
    }
    if (this.stage === S_BOX) return;
    if (p.y >= BENCH_Y - 74 && p.x >= STAGE.x && p.x <= STAGE.x + STAGE.w) this._reset();
  }

  update(d) {
    if (this._tossT >= 0) {
      this._tossT += d;
      if (this._tossT > TOSS_S) this._tossT = -1;
    }
    if (this._reveal < 1) this._reveal = Math.min(1, this._reveal + d / REVEAL_S);
    if (this._box.t < this._box.dur) {
      this._box.t = Math.min(this._box.dur, this._box.t + d);
      const u = this._box.t / this._box.dur;
      const e = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
      for (const q of this._box.p) {
        q.x = q.fx + (q.tx - q.fx) * e;
        q.y = q.fy + (q.ty - q.fy) * e;
      }
    }
    // the find: the half-and-half count, the first time it is asked for
    if (!this._found && this._known[1] && this._reveal >= 0.99) {
      this._found = true;
      this.celebrate(COL.x + COL.w / 2, COL.y + 60);
    }
  }

  busy() {
    if (this.stage === S_LENS) return false;
    if (this._tossT >= 0 || this._reveal < 1) return true;
    return this._box.t < this._box.dur;
  }

  // -- Drawing ----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, BENCH_Y);
    if (this.stage === S_LENS) {
      drawTrayRow(ctx, c, 4, { heads: [true, false, false, true] });
      pill(ctx, c, 'Ajji puts out four coins', 340, 486, { bg: c.labelMuted, size: 15 });
      return;
    }
    if (this.stage === S_BOX) this._drawBoxBeat(ctx, c, t);
    else this._drawCoinBeat(ctx, c);
    this._header(ctx, c, t);
  }

  _drawCoinBeat(ctx, c) {
    const n = this._n;
    const spin = this._tossT >= 0 ? this._tossT / TOSS_S : 0;
    drawTrayRow(ctx, c, n, { heads: this._heads, spin });
    const kk = TALLY_K(n);
    const hi = kk.filter((_, i) => this._known[i]);
    if (n <= 10) {
      const { cw, ch, gap } = latticeCell(n);
      const p = latticePos(n);
      rr(ctx, p.x - 6, p.y - 2, p.w + 12, p.h + 8, 11);
      ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.7); ctx.fill();
      rr(ctx, p.x - 6, p.y - 6, p.w + 12, p.h + 12, 11);
      ctx.fillStyle = c.bgSurface; ctx.fill();
      ctx.strokeStyle = mix(c.stroke, c.bgSurface, 0.35); ctx.lineWidth = 2; ctx.stroke();
      drawLattice(ctx, c, { n, cw, ch, gap, x: p.x, y: p.y, reveal: this._reveal, hi, coins: n === 4 });
      drawHeadKey(ctx, c, n, 358);
    } else {
      drawChart(ctx, c, STAGE.x + 6, STAGE.y + 4, STAGE.w - 12, STAGE.h - 8, BIG_BARS, { hi: kk });
    }
    this._drawColumn(ctx, c, n, false);
  }

  _drawBoxBeat(ctx, c, t) {
    drawCarton(ctx, c, CARTON.x, CARTON.y, CARTON.w, CARTON.h);
    const col = INK(c);
    for (const q of this._box.p) {
      const wob = this._box.t >= this._box.dur ? Math.sin(t * 2.4 + q.x * 0.05) * 1.6 : 0;
      drawMolecule(ctx, c, q.x, q.y + wob, DOT_R, col);
    }
    this._drawColumn(ctx, c, 4, true);
  }

  /** The right column: the count card the learner asks, then the total. */
  _drawColumn(ctx, c, n, box) {
    const kk = TALLY_K(n);
    const labels = box ? ['all four left', 'two and two'] : TALLY_LABEL(n);
    const rows = kk.map((k, i) => ({
      label: labels[i], value: bigLabel(comb(n, k)), known: this._known[i], hot: this._known[i],
    }));
    this._hit = drawTally(ctx, c, COL.x, COL.y, COL.w, rows, { title: box ? 'the box' : 'your count' });
    const y2 = COL.y + 24 + rows.length * 34 + 24;
    drawBigNumber(ctx, c, COL.x, y2, COL.w, STAGE.y + STAGE.h - y2,
      countLabel(pow2(n)), box ? 'ways in the box' : 'ways in all',
      { size: n === 100 ? 21 : 24, col: n === 100 ? c.accent : c.label });
  }

  /** The top strip: what is on the table, what to do, how rare one way is. */
  _header(ctx, c, t) {
    const box = this.stage === S_BOX;
    const n = box ? 4 : this._n;
    pill(ctx, c, box ? 'the box \u00b7 four particles' : coinChip(n), 16, 28, { bg: c.labelMuted, size: 15, align: 'left' });
    const known = this._known.filter(Boolean).length;
    if (known === 2) {
      pill(ctx, c, `${multLabel(comb(n, n / 2))}\u00d7 more ways`, 340, 28, { bg: c.good, size: 15 });
    } else {
      pill(ctx, c, known === 1 ? 'and the other row?' : 'how many ways?', 340, 28, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
    pill(ctx, c, `1 in ${multLabel(pow2(n))}`, 664, 28, { bg: c.s1, size: 15, align: 'right' });
  }
}
