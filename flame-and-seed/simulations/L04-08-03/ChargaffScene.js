/**
 * ChargaffScene - blk-l04-08-03-s02 (observe, detective). Chargaff's weighing:
 * one share of a species' DNA is given, the learner sets the other three on the
 * bench and presses Check, and the record fills in as each sample is weighed.
 * The last beat is the finding: tap two columns and see which pairs match.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens    - the weighing is the real method; the shares are real numbers.
 *   1 Human   - A is given at 30; the other three heaps are yours to set.
 *   2 Cow     - G is given at 21; check marks each heap and says how far off.
 *   3 Two     - yeast (A given at 31), then bacterium (C given at 25).
 *   4 Across  - all five samples on one board; tap two columns to pair them.
 *
 * Canvas: the heaps rise, the marks pop, the board builds; labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawShelf, drawCard, pill, popAt, rr, mix, alpha, darken, font,
} from '../shared/StoryKit.js';
import {
  BASES, SPECIES, SPECIES_BY_KEY, GIVEN, baseCol, drawShareColumn, drawStepper, stepperHit, staple, mark,
} from './ChargaffKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_HUMAN = 1, S_COW = 2, S_TWO = 3, S_ACROSS = 4;

/** The bench: four heaps on a shelf, with the record card beside them. */
const BENCH_X0 = 16, BENCH_X1 = 398;
const COLX = [64, 160, 256, 352];
const TOP_Y = 250, BASE_Y = 396, SHELF_Y = 400;
const CARD = { x: 414, y: 62, w: 250, h: 348 };
const ROW0 = 112, ROWH = 58;
const STEP_X = 22, STEP_Y = 340;

/** Which samples each beat hands over, in order. A beat with two runs the queue. */
const BEAT_QUEUE = { [S_HUMAN]: ['human'], [S_COW]: ['cow'], [S_TWO]: ['yeast', 'bacterium'] };
const CLOSE_ENOUGH = 2;
const NEXT_SAMPLE_S = 1.4;

export class ChargaffScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Chargaff broke DNA from five samples into its four nucleotides and weighed them. Human DNA is given as 30 percent ' +
    'adenine; the learner sets the other three shares and checks them, and a wrong heap says how far off it is. Across ' +
    'human, cow, yeast, bacterium and a virus the adenine share always equals the thymine share and guanine always ' +
    'equals cytosine, while the split between the two pairs changes from sample to sample.';

  static CONTROLS = [
    { type: 'select', id: 'species', label: 'Sample:', options: SPECIES.map((s) => ({ value: s.key, label: s.tag })) },
    { type: 'button', id: 'check', label: 'Check my guess' },
    { type: 'button', id: 'all', label: 'Reveal all' },
  ];

  constructor(container, config) {
    super(container, config);
    this._sp = 'human';
    this._qi = 0;
    this._all = false;
    this._stripBox = [];
    this._sel = [];
    this._found = [];
    this._checks = {};
    this._done = {};
    this._reset('human');
    this._intro = 0;
  }

  // -- Model ---------------------------------------------------------------------------------

  _reset(k) {
    const g = GIVEN[k];
    this._guess = { A: 25, T: 25, G: 25, C: 25 };
    this._guess[g] = SPECIES_BY_KEY[k].v[g];
    this._marks = { A: null, T: null, G: null, C: null };
    this._hints = { A: '', T: '', G: '', C: '' };
    this._shown = { A: 0, T: 0, G: 0, C: 0 };
    this._checks[k] = 0;
    this._done[k] = false;
    this._doneAt = -9;
    this._say = '';
    this._sayAt = -9;
    this._intro = 0;
  }

  _known(b) {
    return b === GIVEN[this._sp] || this._all || !!this._done[this._sp];
  }

  _target(b) { return this._known(b) ? SPECIES_BY_KEY[this._sp].v[b] : this._guess[b]; }

  _setSpecies(k, quiet) {
    if (!SPECIES_BY_KEY[k]) return;
    this._sp = k;
    this._reset(k);
    if (!quiet) this.requestUiUpdate?.();
  }

  /** Yeast finished: hand over the bacterium on the same beat. */
  _advance() {
    if (this.stage !== S_TWO) return;
    const queue = BEAT_QUEUE[S_TWO];
    if (this._sp !== queue[this._qi]) return;
    if (!this._done[queue[this._qi]] || this.clock - this._doneAt < NEXT_SAMPLE_S) return;
    if (this._qi + 1 >= queue.length) return;
    this._qi += 1;
    this._enterStage(this._stage);
  }

  // -- Beats and controls ---------------------------------------------------------------------

  enter(stage) {
    if (stage !== S_TWO) this._qi = 0;
    if (stage === S_LENS) { this._all = false; this._setSpecies('human', true); return; }
    if (stage === S_ACROSS) {
      this._all = true;
      // The board beat shows every sample at once: start it from the first one
      // with an empty record, so mounting straight onto it and walking to it
      // leave the same model.
      this._checks = {};
      this._done = {};
      this._sp = 'human';
      this._reset('human');
      this._sel = [];
      this._found = [];
      this._say = '';
      this._sayAt = -9;
      this._intro = 1;
      return;
    }
    const queue = BEAT_QUEUE[stage] || ['human'];
    if (this._qi >= queue.length) this._qi = 0;
    // The record belongs to this beat's queue. Samples weighed on an earlier
    // beat are not part of this one's card.
    for (const k of [...Object.keys(this._checks), ...Object.keys(this._done)]) {
      if (!queue.includes(k)) { delete this._checks[k]; delete this._done[k]; }
    }
    this._setSpecies(queue[this._qi], true);
  }

  isControlHidden(id) {
    if (this.stage === S_LENS || this.stage === S_ACROSS) return true;
    return id === 'all' && this._all;
  }

  isControlDisabled(id) {
    if (this.stage === S_ACROSS) return true;
    if (id === 'check') return this._done[this._sp] || this._all;
    return false;
  }

  getControlValue(id) { return id === 'species' ? this._sp : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'species') {
      const q = BEAT_QUEUE[this.stage] || [];
      this._qi = Math.max(0, q.indexOf(value));
      this._setSpecies(value);
    } else if (id === 'check') this._check();
    else if (id === 'all') {
      this._all = true;
      this._say = 'every heap, weighed';
      this._sayAt = this.clock;
    }
    this.requestUiUpdate?.();
  }

  /** Mark every guess right or wrong, and say how far off the wrong heaps are. */
  _check() {
    const v = SPECIES_BY_KEY[this._sp].v;
    const g = GIVEN[this._sp];
    this._checks[this._sp] = (this._checks[this._sp] || 0) + 1;
    let right = 0;
    for (const b of BASES) {
      if (b === g) { this._marks[b] = null; this._hints[b] = ''; continue; }
      const d = this._guess[b] - v[b];
      if (d === 0) {
        this._marks[b] = true; this._hints[b] = ''; right++;
      } else {
        this._marks[b] = false;
        this._hints[b] = Math.abs(d) <= CLOSE_ENOUGH ? `${Math.abs(d)} off`
          : d > 0 ? `${d} high` : `${-d} low`;
      }
    }
    this._say = right === 3 ? 'all three right' : right ? `${right} of 3 right` : 'none of 3 right';
    this._sayAt = this.clock;
    if (right === 3 && !this._done[this._sp]) {
      this._done[this._sp] = true;
      this._doneAt = this.clock;
      this.celebrate(BENCH_X1 / 2 + BENCH_X0 / 2, 300, 22);
    }
  }

  _bump(b, dir) {
    this._guess[b] = Math.max(0, Math.min(50, this._guess[b] + dir));
    this._marks[b] = null;
    this._hints[b] = '';
  }

  // -- Pointer -------------------------------------------------------------------------------

  pointerDown(p) {
    if (this.stage === S_ACROSS) { this._tapBoard(p); return; }
    if (this.stage === S_LENS || this._done[this._sp] || this._all) return;
    for (const b of this._stripBox) {
      if (p.y > 20 && p.y < 58 && p.x >= b.x0 && p.x <= b.x1) { this._setSpecies(b.key); return; }
    }
    for (let i = 0; i < BASES.length; i++) {
      const b = BASES[i];
      if (this._known(b)) continue;
      const h = stepperHit(p, COLX[i] + STEP_X, STEP_Y);
      if (h) { this._bump(b, h === 1 ? 1 : -1); return; }
    }
  }

  /** The board: tap a column, then a second, to try the two as a pair. */
  _tapBoard(p) {
    if (p.y < 88 || p.y > 138) return;
    const i = Math.floor((p.x - 205) / 110);
    if (i < 0 || i > 3) return;
    const b = BASES[i];
    this._sayAt = -9;
    if (this._sel.length !== 1 || this._sel[0] === b) { this._sel = [b]; this._say = ''; return; }
    const [x, y] = [this._sel[0], b];
    this._sel = [];
    const ok = (x === 'A' && y === 'T') || (x === 'T' && y === 'A') || (x === 'G' && y === 'C') || (x === 'C' && y === 'G');
    this._sayAt = this.clock;
    if (!ok) { this._say = 'not a pair'; return; }
    const n = SPECIES.filter((s) => s.v[x] === s.v[y]).length;
    this._say = `equal in all ${n}`;
    const key = [x, y].sort().join('');
    if (!this._found.includes(key)) this._found.push(key);
    if (this._found.length === 2) this.celebrate(W / 2, 250, 30);
  }

  // -- Frame ---------------------------------------------------------------------------------

  update(d) {
    this._intro = Math.min(1, this._intro + d / 0.9);
    for (const b of BASES) {
      const tgt = this._target(b) * this._intro;
      this._shown[b] += (tgt - this._shown[b]) * Math.min(1, d * 9);
    }
    this._advance();
  }

  busy() {
    if (this._intro < 1) return true;
    if (this.stage === S_TWO && this._sp === 'yeast' && this._done.yeast
      && this.clock - this._doneAt < NEXT_SAMPLE_S) return true;
    for (const b of BASES) if (Math.abs(this._target(b) - this._shown[b]) > 0.4) return true;
    return false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 18, y - 6, 36, 18, 5);
          g.fillStyle = darken(mix(c.bgSurface, c.s2, 0.6), 0.3); g.fill();
          rr(g, x - 18, y - 12, 36, 18, 5);
          g.fillStyle = mix(c.bgSurface, c.s2, 0.6); g.fill();
        },
        text: 'the real method: broken up, then weighed',
        sub: 'four kinds of nucleotide, four heaps',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgSurface, c.accent, 0.4); g.fill();
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12, y - 7); g.lineTo(x + 4, y + 9); g.closePath();
          g.fillStyle = c.accent; g.fill();
        },
        text: 'human, cow and yeast are real',
        sub: 'the bacterium is drawn at an even split',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.moveTo(x - 16, y + 8); g.lineTo(x + 16, y + 8);
          g.moveTo(x, y + 8); g.lineTo(x, y - 6);
          g.strokeStyle = c.labelMuted; g.lineWidth = 3; g.stroke();
          rr(g, x - 13, y - 14, 26, 8, 3); g.fillStyle = c.s3; g.fill();
          rr(g, x - 13, y - 3, 26, 8, 3); g.fillStyle = c.s1; g.fill();
        },
        text: 'the scale is a modern one',
        sub: 'Chargaff weighed; we count percent',
      },
    ];
  }

  // -- Draw ----------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_ACROSS) { this._drawBoard(ctx, c, t); return; }
    this._drawStrip(ctx, c, t);
    this._drawTitle(ctx, c, t);
    this._drawBench(ctx, c, t);
    this._drawRecord(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  _drawStrip(ctx, c, t) {
    let x = 20;
    this._stripBox = [];
    for (const s of SPECIES) {
      const on = s.key === this._sp;
      const done = this._done[s.key] || this._all;
      const r = pill(ctx, c, s.tag, x, 38, {
        bg: done ? mix(c.bgSurface, c.good, 0.4) : on ? c.accent : c.labelMuted,
        size: 15,
        align: 'left',
        ...(on ? { scale: 1 + 0.03 * Math.sin(t * 4) } : {}),
      });
      if (done) mark(ctx, c, r.x0 + r.w + 12, 38, true, 8);
      this._stripBox.push({ x0: r.x0 - 4, x1: r.x0 + r.w + (done ? 24 : 0), key: s.key });
      x += r.w + (done ? 28 : 8);
    }
    pill(ctx, c, 'four heaps per sample', 660, 38, { bg: c.s5, size: 14, align: 'right' });
  }

  _drawTitle(ctx, c, t) {
    const sp = SPECIES_BY_KEY[this._sp];
    const g = GIVEN[this._sp];
    drawCard(ctx, c, BENCH_X0, 62, BENCH_X1 - BENCH_X0, 96);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 28, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${sp.name} DNA`, 32, 112);
    const q = popAt(this.age, 0.15);
    pill(ctx, c, `${g} is given: ${sp.v[g]}%`, 382, 112, { bg: baseCol(c, g), size: 15, align: 'right', ...(q || { scale: 0.8 }) });
  }

  _drawBench(ctx, c, t) {
    drawShelf(ctx, c, BENCH_X0, BENCH_X1, SHELF_Y);
    for (let i = 0; i < BASES.length; i++) {
      const b = BASES[i];
      const cx = COLX[i];
      const known = this._known(b);
      const given = b === GIVEN[this._sp] && !this._all;
      const pop = popAt(this.age, 0.2 + i * 0.1);
      drawShareColumn(ctx, c, b, cx, BASE_Y, TOP_Y, {
        pct: this._shown[b],
        value: this._target(b),
        solid: known,
        given,
        givenPop: given ? pop : null,
      });
      if (this._marks[b] != null) {
        const k = Math.max(0, Math.min(1, (this.clock - this._sayAt) / 0.3));
        if (k > 0) {
          ctx.save();
          ctx.globalAlpha *= k;
          mark(ctx, c, cx + 34, 224, this._marks[b], 9 * (0.7 + 0.3 * k));
          ctx.restore();
        }
      }
      if (this._hints[b]) {
        const hp = popAt(this.clock - this._sayAt, 0);
        pill(ctx, c, this._hints[b], cx, 196, { bg: c.warning, size: 14, ...(hp || {}) });
      }
      pill(ctx, c, b, cx, 432, { bg: baseCol(c, b), size: 15 });
      if (!known) drawStepper(ctx, c, cx + STEP_X, STEP_Y);
    }
  }

  _drawRecord(ctx, c, t) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, "Ajji's record", CARD.x + CARD.w / 2, CARD.y + 22, { bg: c.s5, size: 15 });
    for (let i = 0; i < SPECIES.length; i++) {
      const s = SPECIES[i];
      const y = ROW0 + i * ROWH;
      const on = s.key === this._sp;
      const done = this._done[s.key];
      const g = GIVEN[s.key];
      rr(ctx, CARD.x + 8, y, CARD.w - 16, 52, 9);
      ctx.fillStyle = on ? mix(c.bgSurface, c.accent, 0.22)
        : done ? mix(c.bgSurface, c.good, 0.16) : mix(c.bgSurface, c.bgDeep, 0.3);
      ctx.fill();
      const nr = pill(ctx, c, s.tag, CARD.x + 18, y + 16, {
        bg: done ? mix(c.bgSurface, c.good, 0.4) : on ? c.accent : c.labelMuted, size: 14, align: 'left',
      });
      if (done) mark(ctx, c, nr.x0 + nr.w + 12, y + 16, true, 8);
      let x = CARD.x + 18;
      for (const b of BASES) {
        const show = b === g || done || this._all;
        x += pill(ctx, c, show ? `${b} ${s.v[b]}` : `${b} ?`, x, y + 40, {
          bg: show ? baseCol(c, b) : c.labelMuted,
          size: 14,
          align: 'left',
        }).w + 4;
      }
    }
  }

  _drawFoot(ctx, c, t) {
    const sum = BASES.reduce((n, b) => n + this._target(b), 0);
    let x = 20;
    x += pill(ctx, c, `total: ${sum}`, x, 486, {
      bg: sum === 100 ? c.good : c.labelMuted, size: 15, align: 'left',
    }).w + 8;
    pill(ctx, c, `checks: ${this._checks[this._sp] || 0}`, x, 486, { bg: c.labelMuted, size: 15, align: 'left' });
    if (this._say) {
      const q = popAt(this.clock - this._sayAt, 0);
      pill(ctx, c, this._say, 660, 486, {
        bg: this._say === 'all three right' ? c.good : c.warning, size: 15, align: 'right', ...(q || {}),
      });
    } else {
      pill(ctx, c, this._done[this._sp] ? 'weigh another sample' : 'set the heaps, then check', 660, 486, {
        bg: c.accent, size: 15, align: 'right', scale: 1 + 0.04 * Math.sin(t * 5),
      });
    }
  }

  // -- Beat 4: the board across all five samples ------------------------------------------------

  _drawBoard(ctx, c, t) {
    pill(ctx, c, 'across all five samples', 20, 30, { bg: c.s5, size: 15, align: 'left' });
    const colX = [260, 370, 480, 590];
    const sel = this._sel;
    for (const [a, b] of [['A', 'T'], ['G', 'C']]) {
      const i = BASES.indexOf(a), j = BASES.indexOf(b);
      const ok = sel.length === 2 && sel.includes(a) && sel.includes(b);
      const found = this._found.includes([a, b].sort().join(''));
      staple(ctx, c, colX[i], colX[j], 78, 14, ok || found ? c.good : alpha(c.stroke, 0.9));
      if (ok) {
        const q = popAt(this.clock - this._sayAt, 0);
        pill(ctx, c, `${a} = ${b}`, (colX[i] + colX[j]) / 2, 44, { bg: c.good, size: 15, ...(q || { scale: 0.7 }) });
      }
    }
    for (let i = 0; i < BASES.length; i++) {
      const b = BASES[i];
      const q = popAt(this.age, 0.15 + i * 0.08);
      rr(ctx, colX[i] - 48, 90, 96, 44, 9);
      ctx.fillStyle = sel.includes(b) ? mix(c.bgSurface, c.accent, 0.3) : mix(c.bgSurface, c.bgDeep, 0.3);
      ctx.fill();
      pill(ctx, c, b, colX[i], 112, { bg: baseCol(c, b), size: 17, ...(q || { scale: 0.7 }) });
    }
    pill(ctx, c, 'the split moves', 20, 112, { bg: c.s2, size: 14, align: 'left' });
    for (let r = 0; r < SPECIES.length; r++) {
      const s = SPECIES[r];
      const y = 168 + r * 52;
      const q = popAt(this.age, 0.5 + r * 0.1);
      pill(ctx, c, s.tag, 20, y, { bg: c.labelMuted, size: 15, align: 'left', ...(q || { scale: 0.8 }) });
      for (let i = 0; i < BASES.length; i++) {
        const b = BASES[i];
        const cx = colX[i];
        rr(ctx, cx - 44, y - 20, 88, 40, 8);
        ctx.fillStyle = mix(c.bgSurface, baseCol(c, b), 0.18);
        ctx.fill();
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, 20, true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(s.v[b]), cx, y + 1);
      }
    }
    if (!this._say) {
      pill(ctx, c, 'tap two columns: are they a pair?', 340, 452, { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
    } else {
      const q = popAt(this.clock - this._sayAt, 0);
      const good = this._say.startsWith('equal');
      pill(ctx, c, this._say, 340, 452, { bg: good ? c.good : c.bad, size: 16, ...(q || { scale: 0.7 }) });
    }
    if (this._found.length === 2) {
      const q = popAt(this.clock - this._sayAt, 0.4);
      pill(ctx, c, 'every double strand: A = T, G = C', 340, 490, { bg: c.good, size: 16, ...(q || { scale: 0.7 }) });
    }
  }
}
