/**
 * CountTheWaysScene-labelled - blk-l03-08-01-s04 (explain). The replay: the
 * count from three numbers of coins, the same count inside the jug, the name
 * for it, the rule, and the one thing entropy is not.
 *
 * Beats (splitSteps() counts 8):
 *   0 Four coins  - 16 ways; 1 gives four heads, 6 give two and two.
 *   1 Ten coins   - 1 way gives ten heads, 252 give five and five.
 *   2 A hundred   - 1 way gives all heads, 10^29 give fifty-fifty.
 *   3 The ink     - the same count in the jug: 1 way gathered, a number too
 *                    large to write spread. The ink is released and spreads.
 *   4 The name    - that count is called entropy; a spread jug has far more of
 *                    it than a gathered one.
 *   5 The rule    - more ways means more likely; the ink spreads. The find.
 *   6 Not a mess  - six things, 720 ways, and only one of them is the tidy
 *                    grid. Tap both rooms and the count picks the scattered.
 *   7 The rare one - the same two rooms, both marked: what looks tidy is the
 *                    rare state.
 *
 * Canvas: 1024 tiles lighting up, molecules walking a jug and a confetti burst
 * are motion over time; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, rr, mix } from '../shared/StoryKit.js';
import {
  comb, pow2, bigLabel, countLabel, multLabel, TALLY_K, TALLY_LABEL,
  STAGE, COL, BENCH_Y, JUG, drawLattice, latticeCell, latticePos, drawTrayRow, drawHeadKey,
  drawTally, drawBigNumber, drawChart, drawJug, drawWaysBars, drawProgress, drawRoom,
  InkJug, drawTick, drawCross,
} from './CountWaysKit.js';

const S_FOUR = 0, S_TEN = 1, S_HUNDRED = 2, S_INK = 3, S_NAME = 4, S_RULE = 5, S_ROOM = 6, S_TIDY = 7;
const BEAT_STEP_MAP = [
  [{ idx: S_FOUR, dwellMs: null }],
  [{ idx: S_TEN, dwellMs: null }],
  [{ idx: S_HUNDRED, dwellMs: null }],
  [{ idx: S_INK, dwellMs: null }],
  [{ idx: S_NAME, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
  [{ idx: S_ROOM, dwellMs: null }],
  [{ idx: S_TIDY, dwellMs: null }],
];

const REVEAL_S = 1.6;
const BIG_JUG = { x0: 40, y0: 92, w: 260, h: 300, r: 4, r0: 34, n: 100, run: JUG.run };
const MINI_JUG = { x0: 490, y0: 264, w: 110, h: 104, r: 2.3, r0: 24, n: 100 };
const INK = (c) => mix(c.s1, c.s5, 0.62);
const ROOMS = { x: 24, y: 220, w: 290, h: 210, gap: 16 };
const BIG_BARS = [
  { k: 0, v: 1, label: '0 heads' },
  { k: 25, v: comb(100, 25), label: '25 heads' },
  { k: 50, v: comb(100, 50), label: '50 heads' },
  { k: 100, v: 1, label: '100 heads' },
];

export class CountTheWaysSceneLabelled extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static DRAGGABLE = false;
  static CONTINUOUS = false;      // comes to rest: see busy()
  static ARIA_LABEL =
    'The count, replayed. Four coins: 16 ways, 1 of them all heads and 6 of them two and two. Ten coins: ' +
    '1024 ways, 1 all heads and 252 five and five. A hundred coins: 1 way all heads and 10 to the 29 ways ' +
    'fifty-fifty. In the jug the same count applies: 1 way has every molecule on the left, and a number too ' +
    'large to write has them spread. That count is called entropy, and more ways means more likely, so the ' +
    'ink spreads. Six things in a room have 720 ways to be arranged, and only one of the 720 is the neat ' +
    'grid: the other 719 are scattered, so the tidy room is the rare one.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Show it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._n = 4;
    this._reveal = 0;
    this._hiA = false;
    this._hiB = false;
    this._pick = -1;
    this._heads = [true, false, true, false];
    this._rooms = [false, false];
    this._foundAge = -1;
    this._found = false;
    this._a = new InkJug({ ...BIG_JUG, lean: 0, seed: 11 });
    this._b = new InkJug({ ...MINI_JUG, lean: 0, seed: 12 });
  }

  // -- Beats ------------------------------------------------------------------

  enter(stage) {
    this._pick = -1;
    this._foundAge = -1;
    this._found = false;
    // The coin fields belong to beats 0-2. Reset them on every beat, not only on
    // theirs, so a beat mounted straight from a resumed lesson cannot inherit the
    // hundred-coin reveal the learner happened to finish on their way here.
    this._n = 4;
    this._reveal = 0;
    this._hiA = false;
    this._hiB = false;
    this._heads = [true, false, true, false];
    if (stage <= S_HUNDRED) {
      this._n = stage === S_FOUR ? 4 : stage === S_TEN ? 10 : 100;
      this._reveal = 0;
      this._hiA = false;
      this._hiB = false;
      this._heads = Array.from({ length: this._n }, () => Math.random() < 0.5);
      return;
    }
    // The jug belongs to beats 3-5, but it is reset on every beat after them too,
    // so the room beats cannot inherit a half-walked molecule from the beat before.
    this._a.lean = 0;
    this._a.reset();
    this._b.reset();
    if (stage === S_ROOM) { this._rooms = [false, false]; return; }
    if (stage === S_TIDY) {
      this._rooms = [true, true];
      this._found = true;
      this._foundAge = 0;
    }
  }

  // -- Controls ---------------------------------------------------------------

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id !== 'again') return;
    this._pick = -1;
    if (this.stage <= S_HUNDRED) {
      this._reveal = 0;
      this._hiA = false;
      this._hiB = false;
    } else if (this.stage === S_ROOM) {
      this._rooms = [false, false];
      this._foundAge = -1;
      this._found = false;
    } else if (this.stage === S_TIDY) {
      this._rooms = [true, true];
      this._found = true;
      this._foundAge = 0;
    } else {
      this._a.reset();
      this._b.reset();
      this._foundAge = -1;
      this._found = false;
    }
    this.requestUiUpdate?.();
  }

  // Never disabled: the beat opens with a replay running, and a locked bar
  // would swallow the first press the learner makes after the beat lands.
  isControlDisabled() { return false; }

  // -- Frame ------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_ROOM || this.stage === S_TIDY) {
      for (let i = 0; i < 2; i++) {
        const rx = ROOMS.x + i * (ROOMS.w + ROOMS.gap);
        if (p.x >= rx && p.x <= rx + ROOMS.w && p.y >= ROOMS.y && p.y <= ROOMS.y + ROOMS.h) {
          this._rooms[i] = true;
          this._roomsFound();
          this.requestUiUpdate?.();
          return;
        }
      }
      return;
    }
    if (this.stage > S_HUNDRED) return;
    const p2 = latticePos(this._n);
    if (p2.x <= p.x && p.x <= p2.x + p2.w && p2.y <= p.y && p.y <= p2.y + p2.h) {
      const cell = latticeCell(this._n);
      const side = 1 << (this._n / 2);
      const col = Math.min(side - 1, Math.floor((p.x - p2.x) / (cell.cw + cell.gap)));
      const row = Math.min(side - 1, Math.floor((p.y - p2.y) / (cell.ch + cell.gap)));
      let i = row * side + col, k = 0;
      while (i) { k += i & 1; i >>= 1; }
      this._pick = k;
    }
  }

  _roomsFound() {
    if (this._rooms[0] && this._rooms[1] && !this._found) {
      this._found = true;
      this._foundAge = 0;
      this.celebrate(ROOMS.x + ROOMS.w + ROOMS.gap / 2, 300);
    }
  }

  update(d) {
    if (this._foundAge >= 0) this._foundAge += d;
    if (this.stage <= S_HUNDRED) {
      if (this._reveal < 1) this._reveal = Math.min(1, this._reveal + d / REVEAL_S);
      if (!this._hiA && this._reveal > 0.55) this._hiA = true;
      if (!this._hiB && this._reveal > 0.82) this._hiB = true;
      return;
    }
    if (this.stage >= S_ROOM) return;
    if (this._a.walk < this._a.run) {
      this._a.step(d);
      this._a.measure();
      if (this._a.walk >= this._a.run && this.stage === S_RULE && !this._found) {
        this._found = true;
        this._foundAge = 0;
        this.celebrate(BIG_JUG.x0 + BIG_JUG.w / 2, 200);
      }
    }
  }

  busy() {
    if (this.stage <= S_HUNDRED) return this._reveal < 1;
    if (this.stage >= S_ROOM) return false;
    return this._a.walk < this._a.run;
  }

  // -- Drawing ----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, BENCH_Y);
    const st = this.stage;
    if (st <= S_HUNDRED) this._drawCoins(ctx, c);
    else if (st === S_ROOM || st === S_TIDY) this._drawRooms(ctx, c);
    else this._drawInk(ctx, c, st);
    this._header(ctx, c, t);
  }

  _drawCoins(ctx, c) {
    const n = this._n;
    const spin = this._reveal < 0.3 ? this._reveal / 0.3 : 0;
    drawTrayRow(ctx, c, n, { heads: this._heads, spin });
    const kk = TALLY_K(n);
    const hi = [];
    if (this._hiA) hi.push(kk[0]);
    if (this._hiB) hi.push(kk[1]);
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
      drawChart(ctx, c, STAGE.x + 6, STAGE.y + 4, STAGE.w - 12, STAGE.h - 8, BIG_BARS, { hi });
      pill(ctx, c, '1 toss a second \u00b7 13.8 billion years', 340, 358, { bg: c.labelMuted, size: 14 });
    }
    const labels = TALLY_LABEL(n);
    const rows = kk.map((k, i) => ({ label: labels[i], value: bigLabel(comb(n, k)), known: true, hot: hi.includes(k) }));
    drawTally(ctx, c, COL.x, COL.y, COL.w, rows, { title: 'the count' });
    const y2 = COL.y + 24 + rows.length * 34 + 24;
    drawBigNumber(ctx, c, COL.x, y2, COL.w, STAGE.y + STAGE.h - y2,
      countLabel(pow2(n)), 'ways in all', { size: n === 100 ? 21 : 24, col: c.accent });
  }

  /** Beats 3-5: the jug, and the count it keeps. */
  _drawInk(ctx, c, st) {
    const col = INK(c);
    const walking = this._a.walk < this._a.run;
    drawJug(ctx, c, this._a, { col, squint: walking });
    if (walking) drawProgress(ctx, c, BIG_JUG.x0, 470, BIG_JUG.w, this._a.walk / this._a.run, c.accent);
    else if (st === S_NAME) pill(ctx, c, 'a spread jug: far more', BIG_JUG.x0 + BIG_JUG.w / 2, 470, { bg: c.s3, size: 15 });
    if (st === S_NAME) {
      drawJug(ctx, c, this._b, { col: mix(col, c.bgDeep, 0.2) });
      pill(ctx, c, 'one lump', MINI_JUG.x0 + MINI_JUG.w / 2, MINI_JUG.y0 + MINI_JUG.h + 40, { bg: c.labelMuted, size: 14 });
    }
    const bars = [
      { label: 'all on the left', frac: 0.03, text: '1 way', col: c.s6 },
      { label: 'spread out', short: 'spread', frac: 1, text: 'off the page', col: c.s3 },
    ];
    const h = drawWaysBars(ctx, c, COL.x, COL.y, COL.w, bars, {
      title: st === S_NAME ? 'entropy' : st === S_RULE ? 'the rule' : 'the count',
    });
    if (st === S_INK) {
      pill(ctx, c, '100 drawn \u00b7 10^24 in the jug', COL.x + COL.w / 2, COL.y + h + 30, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'each one walks alone', COL.x + COL.w / 2, COL.y + h + 66, { bg: c.accent, size: 15 });
    } else if (st === S_RULE) {
      const q = popAt(this.age, 0.2);
      if (q) pill(ctx, c, 'more ways = more likely', COL.x + COL.w / 2, COL.y + h + 30, { bg: c.good, size: 15, ...q });
      const q2 = popAt(this.age, 0.7);
      if (q2) pill(ctx, c, 'so the ink spreads', COL.x + COL.w / 2, COL.y + h + 68, { bg: c.good, size: 15, ...q2 });
      if (this._foundAge >= 0) {
        const q3 = popAt(this._foundAge, 0.1);
        if (q3) pill(ctx, c, 'counting pushed it', COL.x + COL.w / 2, COL.y + h + 106, { bg: c.warning, size: 15, ...q3 });
      }
    }
  }

  /** Beat 6: two rooms, one arrangement out of 720 each - and only one of the
   *  720 is the tidy grid, so the scattered room is the one the count makes
   *  ordinary. The marks follow the count: the tick goes to the 719. */
  _drawRooms(ctx, c) {
    for (let i = 0; i < 2; i++) {
      const rx = ROOMS.x + i * (ROOMS.w + ROOMS.gap);
      drawRoom(ctx, c, rx, ROOMS.y, ROOMS.w, ROOMS.h, i === 1);
      pill(ctx, c, i === 1 ? 'tidy' : 'messy', rx + ROOMS.w / 2, ROOMS.y - 24, {
        bg: i === 1 ? c.labelMuted : c.warning, size: 15,
      });
      if (this._rooms[i]) {
        pill(ctx, c, i === 1 ? '1 of the 720 ways' : '719 of the 720 ways', rx + ROOMS.w / 2,
          ROOMS.y + ROOMS.h - 26, { bg: c.good, size: 15 });
        if (i === 0) drawTick(ctx, c, rx + ROOMS.w - 30, ROOMS.y + 26, 14, c.good);
        else drawCross(ctx, c, rx + ROOMS.w - 30, ROOMS.y + 26, 14, c.bad);
      }
    }
    if (this._foundAge >= 0) {
      const q = popAt(this._foundAge, 0.1);
      pill(ctx, c, 'the neat one is the rare one', ROOMS.x + ROOMS.w + ROOMS.gap / 2, 108,
        { bg: c.good, size: 16, ...q });
    }
  }

  /** The top strip: what this beat is about, and what to do with it. */
  _header(ctx, c, t) {
    const st = this.stage;
    const left = st === S_FOUR ? 'four coins' : st === S_TEN ? 'ten coins' : st === S_HUNDRED ? 'a hundred coins'
      : st === S_INK ? 'the ink jug' : st === S_NAME ? 'the same count' : st === S_RULE ? 'the rule'
        : st === S_ROOM ? 'a room' : 'the rare one';
    pill(ctx, c, left, 16, 28, { bg: c.labelMuted, size: 15, align: 'left' });
    let mid = { text: 'tap a way', bg: c.accent, pulse: true };
    let right = 'more ways than you can count';
    if (st <= S_HUNDRED) {
      if (this._pick >= 0) mid = { text: `this way: ${this._pick} heads`, bg: c.s2, pulse: false };
      right = `1 in ${multLabel(pow2(this._n))}`;
    } else if (st === S_INK) {
      mid = this.busy() ? { text: 'letting it go', bg: c.labelMuted, pulse: false }
        : { text: 'one molecule at a time', bg: c.accent, pulse: false };
      right = '10^24 molecules';
    } else if (st === S_NAME) {
      mid = { text: 'gathered vs spread', bg: c.accent, pulse: false };
      right = '1 way vs 10^30';
    } else if (st === S_RULE) {
      mid = this.busy() ? { text: 'letting it go', bg: c.labelMuted, pulse: false }
        : { text: 'counting pushed it', bg: c.good, pulse: false };
      right = 'the ink spreads';
    } else {
      mid = st === S_TIDY ? { text: 'tidy is the rare one', bg: c.good, pulse: false }
        : this._rooms.some(Boolean) ? { text: 'and the other room?', bg: c.accent, pulse: true }
        : { text: 'which has more ways?', bg: c.accent, pulse: true };
      right = '6 things \u00b7 720 ways';
    }
    pill(ctx, c, mid.text, 340, 28, {
      bg: mid.bg, size: 15, scale: mid.pulse ? 1 + 0.05 * Math.sin(t * 5) : 1,
    });
    pill(ctx, c, right, 664, 28, { bg: c.s1, size: 15, align: 'right' });
  }
}
