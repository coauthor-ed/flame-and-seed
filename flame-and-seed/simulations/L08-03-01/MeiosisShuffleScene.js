/**
 * MeiosisShuffleScene - blk-l08-03-01-s03 (observe). Kabir's toy cell of two
 * homologous pairs, made into sex cells twice over: once by mitosis, once by
 * the halving dance. Count the sex cells, fertilise, count the child, and run
 * three generations - then look at which chromosomes each sex cell got.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens    - two pairs drawn large, pollen and egg drawn the same, and
 *               generations passing in seconds.
 *   1 Mitosis - make the sex cells by mitosis: each rod makes a copy, the cell
 *               pinches, both sex cells carry all four. Fertilise, and the
 *               child is given eight. Three generations: 8, 16, 32.
 *   2 Halving - the same three moves with the halving dance: the pairs line up,
 *               one of each walks to each side. The sex cells carry two, the
 *               child is back to four, and three generations hold at 4, 4, 4.
 *   3 Look    - four sex cells on a shelf, one tap each: one of every pair, or
 *               two of one and none of the other. The way select is still live,
 *               so the learner can put mitosis back and see the other answer.
 *
 * Canvas: chromosomes walking out of their pair, a cell pinching in two and a
 * child forming out of the join are all motion; the counts want to be big
 * numbers on cards, and every label is a chip.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, pill, popAt, mix, rr, drawShelf, drawCard, drawClockIcon } from '../shared/StoryKit.js';
import {
  CELL_A, N_PAIRS, MeiosisRun, drawRun, drawGamete, gameteSet, gameteOk, gameteChip,
  genN, drawField, drawBench, drawStepBadge, TIMES,
} from './MeiosisKit.js';

const S_LENS = 0, S_MITOSIS = 1, S_HALVING = 2, S_LOOK = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_MITOSIS, dwellMs: null }],
  [{ idx: S_HALVING, dwellMs: null }],
  [{ idx: S_LOOK, dwellMs: null }],
];

const FIELD_R = 150;
const CARDS = { x: 372, w: 288, aY: 40, bY: 142, cY: 244, cH: 200, rows: [316, 366, 416] };
const TRAY = { xs: [115, 265, 415, 565], y: 330, r: 60, shelf: 396, head: 118, tags: 158, rods: 198 };
const GEN_STEP = 0.38;         // s between one generation landing and the next
const GEN_HOLD = 0.8;          // s the three generations stay up before it is at rest
const TRAY_N = 4;

export class MeiosisShuffleScene extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'One plant cell drawn at a thousand times, with two homologous pairs, four chromosomes in two colours. Make '
    + 'the sex cells by mitosis and each one carries all four, so the child has eight and three generations run '
    + '8, 16, 32. Switch to the halving dance and each sex cell carries one of every pair, two chromosomes, so the '
    + 'child is back to four and three generations hold at 4, 4, 4. Finally, tap each of four sex cells to see which '
    + 'chromosomes it got: one of every pair every time.';

  static CONTROLS = [
    { type: 'select', id: 'way', label: 'Sex cells by:', options: [
      { value: 'mitosis', label: 'mitosis' },
      { value: 'halving', label: 'the halving dance' },
    ] },
    { type: 'button', id: 'make', label: 'Make sex cells' },
    { type: 'button', id: 'fert', label: 'Fertilise' },
    { type: 'button', id: 'gens', label: 'Run 3 generations' },
    { type: 'button', id: 'more', label: 'Make 4 more' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new MeiosisRun(N_PAIRS, CELL_A);
    this._mode = 'mitosis';
  }

  lensRows(c) {
    const pair = (g, x, y) => {
      rr(g, x - 11, y - 10, 6, 20, 3);
      g.fillStyle = c.s1; g.fill();
      rr(g, x + 5, y - 10, 6, 20, 3);
      g.fillStyle = c.s2; g.fill();
    };
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt),
        text: 'generations pass in seconds', sub: 'a real generation is a season' },
      { icon: pair, text: `two pairs, 1000${TIMES} life`, sub: 'a moong cell has 11 pairs, you 23' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fillStyle = c.s5; g.fill(); },
        text: 'pollen and egg look the same', sub: 'they are not' },
    ];
  }

  enter(stage) {
    this._setMode(stage === S_MITOSIS ? 'mitosis' : 'halving', true);
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_LOOK) return id !== 'way' && id !== 'more';
    if (id === 'more') return true;
    return id === 'way' && this.stage === S_MITOSIS;
  }
  isControlDisabled(id) {
    if (this._run.busy || this._genT >= 0 || this._landedAt >= 0) return true;
    // three generations need a child to count from
    return id === 'gens' && this._kid == null;
  }
  getControlValue(id) { return id === 'way' ? this._mode : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'way') this._setMode(value);
    else if (id === 'make') this._run.make();
    else if (id === 'fert') this._run.fertilise();
    else if (id === 'gens') this._runGens();
    else if (id === 'more') this._checks = new Array(TRAY_N).fill(null);
    this.requestUiUpdate?.();
  }

  /** A new world, and a clean sheet of numbers to fill in again. */
  _setMode(mode, silent = false) {
    if (mode !== 'mitosis' && mode !== 'halving') return;
    this._mode = mode;
    this._run.reset(mode);
    this._gam = null;
    this._kid = null;
    this._gen = [null, null, null];
    this._genAt = [-1, -1, -1];
    this._genT = -1;
    this._landedAt = -1;
    this._fired = false;
    this._checks = new Array(TRAY_N).fill(null);
    this._allAt = -1;
    if (!silent) this.requestUiUpdate?.();
  }

  _runGens() {
    if (this._kid == null) return;
    this._gen = [null, null, null];
    this._genAt = [-1, -1, -1];
    this._genT = 0;
    this._fired = false;
  }

  // -- the model --------------------------------------------------------------

  update(d) {
    const ended = this._run.step(d);
    if (ended === 'made') this._gam = this._run.gameteCount;
    if (ended === 'joined') this._kid = this._run.childCount;
    if (this._genT >= 0) {
      this._genT += d;
      for (let i = 0; i < 3; i++) {
        if (this._genT >= GEN_STEP * i && this._gen[i] == null) {
          this._gen[i] = genN(N_PAIRS, this._mode, i + 1);
          this._genAt[i] = 0;
        }
      }
      if (this._genT >= GEN_STEP * 2 + GEN_HOLD) {
        this._genT = -1;
        this._landedAt = 0;
        if (this._mode === 'halving' && !this._fired) {
          this._fired = true;
          this.celebrate(CELL_A.x, CELL_A.y - 60, 34);
        }
      }
    }
    for (let i = 0; i < 3; i++) if (this._genAt[i] >= 0) this._genAt[i] += d;
    if (this._landedAt >= 0) this._landedAt = Math.min(3, this._landedAt + d);
    if (this._allAt >= 0) this._allAt += d;
  }

  busy() { return this._run.busy || this._genT >= 0 || this._landedAt >= 0; }

  // -- pointer ----------------------------------------------------------------

  pointerUp(p) {
    if (this.stage !== S_LOOK) return;
    for (let i = 0; i < TRAY_N; i++) {
      if (Math.hypot(p.x - TRAY.xs[i], p.y - TRAY.y) > TRAY.r + 12) continue;
      if (this._checks[i] != null) return;
      this._checks[i] = this._trayOk(i);
      if (this._checks.every((v) => v != null) && this._allAt < 0) {
        this._allAt = 0;
        if (this._checks[0]) this.celebrate(TRAY.xs[1], TRAY.y - 80, 30);
      }
      this.requestUiUpdate?.();
      return;
    }
  }

  /** What the i-th tray cell got: a mix of the two pairs, alternating between the two kinds. */
  _traySet(i) {
    if (this._mode === 'mitosis') return i % 2 ? [1, 1, 0, 0] : [0, 0, 1, 1];
    return i % 2 ? [1, 0] : [0, 1];
  }
  _trayOk(i) { return gameteOk(this._traySet(i), N_PAIRS); }

  // -- draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_LOOK) {
      this._drawTray(ctx, c, t);
      this._drawTrayChrome(ctx, c, t);
    } else {
      this._drawCell(ctx, c, t);
      this._drawCards(ctx, c);
      this._drawVerdict(ctx, c);
    }
    if (this.stage === S_LENS) return;
  }

  _drawCell(ctx, c, t) {
    drawField(ctx, c, CELL_A.x, CELL_A.y, FIELD_R, t);
    drawBench(ctx, c, 16, 392, 348, 38);
    drawRun(ctx, c, this._run, t);
    pill(ctx, c, 'two pairs, four chromosomes', 24, 28, { bg: c.s1, size: 15, align: 'left' });
    const fresh = this._run.state === 'idle' && this._gam == null;
    if (this._run.busy) pill(ctx, c, this._run.chip, 190, 411, { bg: c.warning, size: 15 });
    else if (this._genT >= 0) pill(ctx, c, 'three generations', 190, 411, { bg: c.warning, size: 15 });
    else if (fresh) pill(ctx, c, 'make the sex cells', 190, 411,
      { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
    else pill(ctx, c, this._run.chip, 190, 411, { bg: c.s5, size: 15 });
  }

  /** The two readings and the three generations, on three cards down the right. */
  _drawCards(ctx, c) {
    drawCard(ctx, c, CARDS.x, CARDS.aY, CARDS.w, 92);
    pill(ctx, c, 'in a sex cell', CARDS.x + 16, CARDS.aY + 22, { bg: c.s5, size: 14, align: 'left' });
    this._reading(ctx, c, this._gam, CARDS.x + CARDS.w - 18, CARDS.aY + 62, 24, -1);

    drawCard(ctx, c, CARDS.x, CARDS.bY, CARDS.w, 92);
    pill(ctx, c, 'in the child', CARDS.x + 16, CARDS.bY + 22, { bg: c.s3, size: 14, align: 'left' });
    this._reading(ctx, c, this._kid, CARDS.x + CARDS.w - 18, CARDS.bY + 62, 24, -1);

    drawCard(ctx, c, CARDS.x, CARDS.cY, CARDS.w, CARDS.cH);
    pill(ctx, c, 'three generations', CARDS.x + 16, CARDS.cY + 22, { bg: c.labelMuted, size: 14, align: 'left' });
    for (let i = 0; i < 3; i++) {
      const y = CARDS.rows[i];
      pill(ctx, c, `gen ${i + 1}`, CARDS.x + 16, y, { bg: c.s7, size: 14, align: 'left' });
      this._reading(ctx, c, this._gen[i], CARDS.x + CARDS.w - 18, y, 21, this._genAt[i]);
    }
  }

  /** A number on a card, or a blank meter until the number lands. */
  _reading(ctx, c, n, x, y, size, popAtAge) {
    if (n == null) {
      rr(ctx, x - 36, y - 14, 36, 28, 8);
      ctx.fillStyle = mix(c.bgDeep, c.raised, 0.8); ctx.fill();
      rr(ctx, x - 33, y - 12, 30, 23, 7);
      ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5); ctx.fill();
      return;
    }
    const q = popAtAge >= 0 ? popAt(popAtAge, 0) : null;
    pill(ctx, c, String(n), x, y, { bg: c.good, size, align: 'right', display: true, ...(q || {}) });
  }

  _drawVerdict(ctx, c) {
    if (this._gam == null) return;
    const q = popAt(this.age, 0.5);
    if (q) {
      pill(ctx, c, gameteChip(gameteSet(N_PAIRS, this._mode), N_PAIRS), 190, 462,
        { bg: this._mode === 'halving' ? c.good : c.warning, size: 15, ...q });
    }
    if (this._landedAt < 0) return;
    const p = popAt(this._landedAt, 0);
    if (!p) return;
    const text = this._mode === 'halving' ? 'holds at four' : 'doubling every generation';
    pill(ctx, c, text, 190, 494, { bg: this._mode === 'halving' ? c.good : c.warning, size: 16, ...p });
  }

  // -- the tray of sex cells ----------------------------------------------------

  _drawTray(ctx, c, t) {
    drawShelf(ctx, c, 24, 656, TRAY.shelf);
    for (let i = 0; i < TRAY_N; i++) {
      drawGamete(ctx, c, TRAY.xs[i], TRAY.y, TRAY.r, this._traySet(i), N_PAIRS, t, {
        ph: i * 0.8,
        badge: this._checks[i] == null ? null : this._checks[i],
      });
    }
  }

  _drawTrayChrome(ctx, c, t) {
    pill(ctx, c, 'four sex cells', 340, 42, { bg: c.s1, size: 16 });
    pill(ctx, c, this._mode === 'mitosis' ? 'made by mitosis' : 'made by the halving dance', 340, 80,
      { bg: this._mode === 'mitosis' ? c.warning : c.good, size: 15 });
    // the pairs the cell it came from carried: two rods of one colour is a pair
    pill(ctx, c, 'a pair is two rods of one colour', 340, TRAY.head, { bg: c.labelMuted, size: 14 });
    for (let p = 0; p < N_PAIRS; p++) {
      const col = c[p === 0 ? 's1' : 's2'];
      const cx = 280 + p * 120;
      pill(ctx, c, `pair ${p + 1}`, cx, TRAY.tags, { bg: col, size: 14 });
      for (const dx of [-19, 19]) {
        rr(ctx, cx + dx - 7, TRAY.rods - 15, 14, 30, 7);
        ctx.fillStyle = mix(c.bgDeep, col, 0.8); ctx.fill();
        rr(ctx, cx + dx - 6, TRAY.rods - 17, 12, 28, 6);
        ctx.fillStyle = col; ctx.fill();
      }
    }
    for (let i = 0; i < TRAY_N; i++) {
      const x = 252 + i * 26;
      if (this._checks[i] != null) { drawStepBadge(ctx, c, x, 452, this._checks[i]); continue; }
      ctx.beginPath(); ctx.arc(x, 454, 9, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.45); ctx.fill();
    }
    if (this._allAt < 0) {
      pill(ctx, c, 'tap each sex cell', 500, 452, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
    } else {
      const p = popAt(this._allAt, 0);
      if (p) {
        const ok = this._checks[0];
        pill(ctx, c, ok ? 'one of each pair, every time' : 'both of every pair', 500, 452,
          { bg: ok ? c.good : c.bad, size: 16, ...p });
      }
    }
  }
}
