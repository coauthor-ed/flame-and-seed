/**
 * FirstCopierScene - blk-l08-05-06-s02 (observe). Build the smallest thing that
 * can copy itself, in a warm pool: tap nucleotides into a short strand, let
 * them pair against it and watch a partner form slowly, let the partner
 * template a copy of the original, fold a longer strand into a hairpin with a
 * pocket and time it against a flat strand, then allow copying errors and run
 * a thousand rounds of copiers to see which fold comes to dominate.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens    - the pool is a hundred million times bigger than life, the
 *               folded copier is a hypothesis, a thousand rounds pass in 9 s.
 *   1 Pair    - the learner taps loose nucleotides into a six-letter strand,
 *               then lets them pair: a partner forms, one letter every 0.55 s,
 *               each drifting in out of the water. Then the partner templates
 *               a copy, and the copy reads the same as the strand.
 *   2 Fold    - the IV.7 L03 strand folds into a hairpin with a pocket; a flat
 *               strand and the fold are then given the same six seconds and
 *               the same water, and the fold takes six nucleotides to the flat
 *               strand's one. Then the fold copies itself.
 *   3 Pop     - one founder fold, a thousand rounds, and the copies the pool
 *               made. With copying errors off nothing varies and nothing can
 *               be selected. With them on, quick comes to hold about
 *               two-thirds of the pool and wild second on a fifth.
 *
 * Canvas: the letters drifting in and docking, the strand folding, and the
 * pool re-sorting itself under the learner's hand. Every label is a chip.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawShelf, drawCard, pill, popAt, font, leader, rr, stadium,
  mix, alpha, darken, outBack,
} from '../shared/StoryKit.js';
import {
  LAY, LEN, BASE_R, PAIR_S, COPY_S, FOLD_S, TEST_S, FLAT_JOINS, FOLD_JOINS,
  ROUNDS, POP_GLYPHS, ERR_CHIP, FOUND, Copiers, drawPool, drawPoolTag, drawFold,
  drawCopier, drawShareBar, drawReadout, drawSteps, drawFoldTable, drawBase,
  freeHit, freeLetter, testXs, drawLoose, TEST_BOX, TEST_DIGITS,
  partnerOf, copyOf, foldCol, count,
} from './FirstCopierKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_PAIR = 1, S_FOLD = 2, S_POP = 3;

// -- beat 1, the pairing: three rows with the loose water between them -------------
const ROW_Y = [152, 262, 372];
const SLOT = Array.from({ length: LEN }, (_, i) => 156 + i * 44);
const ROW_LABELS = ['strand', 'partner', 'copy'];
const ROW_TAGS = [["5'", "3'"], ["3'", "5'"], ["5'", "3'"]];

// -- beat 2, the fold -----------------------------------------------------------------
const FOLD_CX = 250, FOLD_CY = 252, FOLD_K = 1.0;
const T_LABEL = 124, T_TAG = 400;
const TEST_IN = 348, TEST_NUM = 380, TEST_LINE = 258, TEST_TAG = 194;
const JOIN_FLAT = [2.2];                                   // seconds a join lands
const JOIN_FOLD = [0.35, 1.1, 1.85, 2.6, 3.35, 4.1];
const SELF_N = 3, SELF_X = [150, 250, 350], SELF_Y = 360;

// -- beat 3, the population -------------------------------------------------------------
const GRID = { x0: 62, y0: 124, dx: 44, dy: 42, cols: 9, r: 12 };
const HOLD_S = 1.2;            // a popped chip holds here, so the loop may park on it

/** Where a docked letter is now: it drifts in from the pool margin and settles. */
function dockX(i, t, dur) {
  const u = Math.max(0, Math.min(1, (t - i * dur) / dur));
  const from = i % 2 === 0 ? LAY.pool.x + 24 : LAY.pool.x + LAY.pool.w - 24;
  return from + (SLOT[i] - from) * outBack(u);
}

function joinCount(t, times) {
  let n = 0;
  for (const at of times) if (t >= at + 0.35) n++;
  return n;
}

export class FirstCopierScene extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A warm pool of nucleotides, drawn a hundred million times too big. You tap loose nucleotides into a ' +
    'six-letter RNA strand, then let them pair against it: a partner forms one letter at a time, and the ' +
    'partner then templates a copy that reads the same as the strand you built. A longer strand folds into ' +
    'a hairpin with a pocket; given the same six seconds and the same water, the fold takes six nucleotides ' +
    'to the flat strand\'s one, and it copies itself. A population of copiers runs a thousand rounds: with ' +
    'copying errors off nothing varies and there is nothing to select, and with errors on the quick, ' +
    'accurate fold comes to hold about two-thirds of the pool, with the fastest but sloppiest fold second.';

  static CONTROLS = [
    { type: 'button', id: 'pair', label: 'Let them pair' },
    { type: 'button', id: 'copy', label: 'Let the partner copy' },
    { type: 'button', id: 'clear', label: 'Empty the strand' },
    { type: 'button', id: 'fold', label: 'Fold the strand' },
    { type: 'button', id: 'test', label: 'Time it against a flat strand' },
    { type: 'button', id: 'self', label: 'Let it copy itself' },
    { type: 'button', id: 'errOff', label: 'Copying errors: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'errOn', label: 'Copying errors: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run 1000 rounds' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pop = new Copiers();
    this._strand = [];
    this._used = new Set();
    this._lastTap = -99;
    this._run = null;
    this._pairT = 0;
    this._copyT = 0;
    this._made = 0;
    this._copied = 0;
    this._verdict = -1;
    this._foldStep = 0;
    this._testDone = -1;
    this._foldT = 0;
    this._selfs = 0;
    this._selfAt = [];
    this._testT = 0;
    this._selfVerdict = -1;
    this._popWin = -1;
    this._peek = null;
    this._shownRound = -1;
    this.mode = 'errOff';
  }

  // -- The Lens -----------------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
          rr(g, x - 17, x === 0 ? y - 8 : y - 11, 34, 22, 7);
          g.fillStyle = mix(c.bgSurface, c.stroke, 0.34); g.fill();
          rr(g, x - 13, y - 8, 26, 15, 4);
          g.fillStyle = mix(c.bgSurface, c.water, 0.4); g.fill();
        },
        text: 'the pool: 100 million\u00d7 bigger', sub: 'a real nucleotide is about 1 nm' },
      { icon: (g, x, y, t) => drawCopier(g, c, x, y, c.s2, { r: 12, t, face: 'happy' }),
        text: 'the folded copier is a guess', sub: 'nobody has made a full one' },
      { icon: (g, x, y, t) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = c.s2; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y); g.lineTo(x + Math.cos(t * 6) * 10, y + Math.sin(t * 6) * 10);
          g.moveTo(x, y); g.lineTo(x + Math.cos(t * 0.5) * 6, y + Math.sin(t * 0.5) * 6);
          g.stroke();
        },
        text: '1,000 rounds in 9 s', sub: 'generations pass in seconds' },
    ];
  }

  // -- Beats ---------------------------------------------------------------------------

  enter(stage) {
    this._verdict = -1;
    this._selfVerdict = -1;
    this._popWin = -1;
    this._peek = null;
    this._shownRound = -1;
    if (stage === S_PAIR) {
      this._strand = [];
      this._used = new Set();
      this._run = null;
      this._pairT = 0;
      this._copyT = 0;
      this._made = 0;
      this._copied = 0;
      this._lastTap = -99;
    } else if (stage === S_FOLD) {
      this._foldStep = 0;
      this._foldT = 0;
      this._selfs = 0;
      this._selfAt = [];
      this._testT = 0;
      this._testDone = -1;
    } else if (stage === S_POP) {
      this._pop.reset();
      this._pop.errors = this.mode === 'errOn';
    }
  }

  // -- Controls ------------------------------------------------------------------------

  isControlHidden(id) {
    const s = this.stage;
    const f = this._foldStep;
    if (id === 'pair') return !(s === S_PAIR && this._strand.length >= LEN && !this._run);
    if (id === 'copy') return !(s === S_PAIR && this._made >= LEN && this._run !== 'copy');
    if (id === 'clear') return !(s === S_PAIR && (this._strand.length || this._made));
    if (id === 'fold') return !(s === S_FOLD && f === 0);
    if (id === 'test') return !(s === S_FOLD && f === 2);
    if (id === 'self') return !(s === S_FOLD && f === 4);
    if (id === 'errOff' || id === 'errOn' || id === 'run') return s !== S_POP;
    return true;
  }

  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'pair') { this._run = 'pair'; this._pairT = 0; }
    else if (id === 'copy') { this._run = 'copy'; this._copyT = 0; }
    else if (id === 'clear') {
      this._strand = []; this._used = new Set(); this._run = null;
      this._pairT = 0; this._copyT = 0;
      this._made = 0; this._copied = 0; this._verdict = -1; this._lastTap = -99;
    } else if (id === 'fold') { this._foldStep = 1; this._foldT = 0; }
    else if (id === 'test') { this._foldStep = 3; this._foldT = 0; this._testT = 0; this._testDone = -1; }
    else if (id === 'self') { this._foldStep = 5; this._foldT = 0; this._selfs = 0; this._selfAt = []; this._selfVerdict = -1; }
    else if (id === 'errOff' || id === 'errOn') {
      this.mode = id;
      this._pop.reset();
      this._pop.errors = id === 'errOn';
      this._popWin = -1;
    } else if (id === 'run') this._pop.start();
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'errOff' || id === 'errOn') return this.mode;
    return undefined;
  }

  // -- Pointer: the learner taps loose nucleotides, the fold, and a copier -------------

  pointerUp(p) {
    if (this.stage === S_PAIR && this._strand.length < LEN) {
      const i = freeHit(p);
      if (i < 0 || this._used.has(i)) return;
      this._used.add(i);
      this._strand.push(freeLetter(i));
      this._lastTap = this.clock;
      this.requestUiUpdate?.();
      return;
    }
    if (this.stage === S_FOLD && this._foldStep === 0) { this.onControlChange('fold'); return; }
    if (this.stage === S_POP) {
      const hit = this._glyphHit(p);
      if (hit) { this._peek = hit; this.requestUiUpdate?.(); }
    }
  }

  _glyphHit(p) {
    for (let j = 0; j < POP_GLYPHS; j++) {
      const gx = GRID.x0 + (j % GRID.cols) * GRID.dx;
      const gy = GRID.y0 + Math.floor(j / GRID.cols) * GRID.dy;
      if (Math.hypot(p.x - gx, p.y - gy) <= GRID.r + 6) return this._pop.slots[j];
    }
    return null;
  }

  // -- The frame -----------------------------------------------------------------------

  update(d) {
    if (this.stage === S_PAIR && this._run) {
      if (this._run === 'pair') this._pairT += d; else this._copyT += d;
      const dur = this._run === 'pair' ? PAIR_S : COPY_S;
      const clock = this._run === 'pair' ? this._pairT : this._copyT;
      const n = Math.min(LEN, Math.floor(clock / dur) + 1);
      if (this._run === 'pair') this._made = n; else this._copied = n;
      if (n >= LEN) {
        this._run = null;
        if (this._copied >= LEN && this._verdict < 0) { this._verdict = 0; this.celebrate(246, 300, 18); }
        this.requestUiUpdate?.();
      }
    }
    if (this.stage === S_FOLD) {
      if (this._foldStep === 1 || this._foldStep === 3 || this._foldStep === 5) this._foldT += d;
      if (this._foldStep === 1 && this._foldT >= FOLD_S) { this._foldStep = 2; this.requestUiUpdate?.(); }
      else if (this._foldStep === 3) {
        this._testT += d;
        if (this._testT >= TEST_S) { this._foldStep = 4; this._testDone = 0; this.requestUiUpdate?.(); }
      } else if (this._foldStep === 5) {
        for (let i = 0; i < SELF_N; i++) {
          if (this._selfAt[i] === undefined && this._foldT >= 0.8 + i * 0.6) this._selfAt[i] = 0;
          if (this._selfAt[i] !== undefined) this._selfAt[i] += d;
        }
        if (this._selfAt.length === SELF_N && this._selfAt.every((v) => v !== undefined && v > 0.45)) {
          this._selfs = SELF_N;
          this._foldStep = 6;
          this._selfVerdict = 0;
          this.celebrate(250, 300, 20);
        }
      }
    }
    if (this.stage === S_POP) {
      const was = this._pop.round;
      this._pop.step(d);
      const lead = this._pop.leader();
      if (this._pop.round !== was && this._pop.errors && this._popWin < 0
        && lead.id !== FOUND && lead.share > 0.5) {
        this._popWin = 0;
        this.celebrate(246, 250, 26);
      }
    }
    // the verdict chips pop in and then hold, so the loop can park on them
    for (const k of ['_verdict', '_testDone', '_selfVerdict', '_popWin']) {
      if (this[k] >= 0) this[k] = Math.min(HOLD_S, this[k] + d);
    }
  }

  busy() {
    if (this.stage === S_PAIR) return !!this._run;
    if (this.stage === S_FOLD) return this._foldStep === 1 || this._foldStep === 3 || this._foldStep === 5;
    if (this.stage === S_POP) return this._pop.running;
    return false;
  }

  // -- The picture ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, W - 8, LAY.benchY);
    drawPool(ctx, c, t);
    drawPoolTag(ctx, c);
    if (this.stage === S_LENS) return;              // the Lens card covers the rest
    if (this.stage === S_PAIR) this._drawPair(ctx, c, t);
    else if (this.stage === S_FOLD) this._drawFold(ctx, c, t);
    else this._drawPop(ctx, c, t);
  }

  // -- beat 1 -----------------------------------------------------------------------------

  _drawPair(ctx, c, t) {
    const seq = this._strand.join('');
    drawLoose(ctx, c, t, this._used);
    if (seq.length) {
      this._dotted(ctx, c, ROW_Y[0], ROW_Y[1], this._made, 0.7);
      this._dotted(ctx, c, ROW_Y[1], ROW_Y[2], this._copied, 0.45);
      // the spines first, so the letters sit on them and not under them
      this._backbone(ctx, c, SLOT, ROW_Y[2], this._copied);
      this._backbone(ctx, c, SLOT, ROW_Y[1], this._made);
      this._backbone(ctx, c, SLOT, ROW_Y[0], seq.length);
      const partner = partnerOf(seq).split('');
      for (let i = 0; i < this._made; i++) {
        const u = Math.max(0, Math.min(1, (this._pairT - i * PAIR_S) / PAIR_S));
        drawBase(ctx, c, partner[i], dockX(i, this._pairT, PAIR_S), ROW_Y[1] + (1 - outBack(u)) * 12, BASE_R);
      }
      const copy = copyOf(seq).split('');
      for (let i = 0; i < this._copied; i++) {
        const u = Math.max(0, Math.min(1, (this._copyT - i * COPY_S) / COPY_S));
        drawBase(ctx, c, copy[i], dockX(i, this._copyT, COPY_S), ROW_Y[2] + (1 - outBack(u)) * 12, BASE_R);
      }
      if (this._copied > 0 && this._run) {
        ctx.beginPath();
        ctx.arc(SLOT[this._copied - 1], ROW_Y[2], BASE_R + 8 + 2 * Math.sin(t * 6), 0, Math.PI * 2);
        ctx.strokeStyle = c.good; ctx.lineWidth = 3; ctx.stroke();
      }
      for (let i = 0; i < seq.length; i++) {
        const s = i === seq.length - 1
          ? 0.7 + 0.3 * outBack(Math.max(0, Math.min(1, (this.clock - this._lastTap) / 0.3)))
          : 1;
        drawBase(ctx, c, seq[i], SLOT[i], ROW_Y[0], BASE_R * s);
      }
    }
    // the row names and the two ends, as diagram marks rather than chips, so
    // nothing sits on top of a letter
    const shown = [seq.length > 0, this._made > 0, this._copied > 0];
    ctx.textBaseline = 'middle';
    for (let r = 0; r < 3; r++) {
      if (!shown[r]) continue;
      const q = popAt(this.age, 0.1 + r * 0.2);
      if (!q) continue;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      ctx.textAlign = 'left';
      ctx.font = font(c, 800, 15);
      ctx.fillStyle = c.label;
      ctx.fillText(ROW_LABELS[r], 36, ROW_Y[r]);
      ctx.textAlign = 'center';
      ctx.fillStyle = c.s5;
      ctx.fillText(ROW_TAGS[r][0], 126, ROW_Y[r]);
      ctx.fillText(ROW_TAGS[r][1], 424, ROW_Y[r]);
      ctx.restore();
    }
    this._pairHint(ctx, c, t, seq.length);
    drawReadout(ctx, c, {
      copies: this._copied >= LEN ? 2 : this._made >= LEN ? 1 : 0,
      variation: 'one fold',
      winner: 'not yet',
    });
    drawSteps(ctx, c, 'the job', [
      { text: 'build a strand', done: seq.length >= LEN, now: seq.length < LEN },
      { text: 'let them pair', done: this._made >= LEN, now: seq.length >= LEN && this._made < LEN },
      { text: 'let it copy', done: this._copied >= LEN, now: this._made >= LEN && this._copied < LEN },
    ]);
  }

  _pairHint(ctx, c, t, built) {
    if (built < LEN) {
      pill(ctx, c, 'tap a nucleotide in the water', 246, 112, {
        bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5),
      });
      return;
    }
    if (this._made < LEN) {
      pill(ctx, c, 'nucleotides pairing', 246, 112, { bg: c.warning, size: 15 });
      return;
    }
    if (this._copied < LEN) {
      pill(ctx, c, 'the partner copies', 246, 112, { bg: c.warning, size: 15 });
      return;
    }
    const q = this._verdict >= 0 ? popAt(this._verdict, 0.1) : null;
    if (q) pill(ctx, c, 'the copy reads the same', 246, 112, { bg: c.good, size: 17, ...q });
  }

  /** The dotted hydrogen bonds between two rows, under the tiles. */
  _dotted(ctx, c, yTop, yBot, n, a) {
    if (!n) return;
    ctx.save();
    ctx.setLineDash([3, 5]);
    ctx.strokeStyle = alpha(c.glass, a);
    ctx.lineWidth = 3;
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.moveTo(SLOT[i], yTop);
      ctx.lineTo(SLOT[i], yBot);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** The sugar-phosphate spine, as two filled stadiums: a cushion and the rope. */
  _backbone(ctx, c, xs, y, n) {
    if (n < 1) return;
    const x0 = xs[0];
    const x1 = Math.max(x0, xs[Math.max(0, Math.min(n - 1, xs.length - 1))]);
    const spine = mix(c.raised, c.labelMuted, 0.45);
    stadium(ctx, x0 - 3, y - 8, x1 - x0 + 6, 16);
    ctx.fillStyle = darken(spine, 0.45);
    ctx.fill();
    stadium(ctx, x0, y - 4, x1 - x0, 8);
    ctx.fillStyle = spine;
    ctx.fill();
  }

  // -- beat 2 -----------------------------------------------------------------------------

  _drawFold(ctx, c, t) {
    const step = this._foldStep;
    const q0 = popAt(this.age, 0.05);
    if (q0 && step < 3) pill(ctx, c, 'the long strand', 246, T_LABEL, { bg: c.s5, size: 15, ...q0 });

    if (step <= 2) {
      const u = step === 0 ? 0 : step === 1 ? Math.min(1, this._foldT / FOLD_S) : 1;
      const pocket = drawFold(ctx, c, t, {
        cx: FOLD_CX, cy: FOLD_CY, phi: (Math.PI / 2) * (1 - outBack(u)), k: FOLD_K, pocket: step >= 1,
      });
      if (pocket) {
        const q = popAt(this.age, 0.2);
        if (q) {
          leader(ctx, c, pocket.x - pocket.r, pocket.y, 196, 318, c.warning);
          pill(ctx, c, 'a pocket', 172, 332, { bg: c.warning, size: 15, ...q });
        }
      }
      if (step === 0) {
        pill(ctx, c, 'tap the strand to fold it', 246, 388, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
      }
    }
    if (step >= 3 && step < 5) this._drawTest(ctx, c, t);
    if (step >= 5) this._drawSelf(ctx, c, t);

    drawReadout(ctx, c, {
      copies: this._selfs,
      variation: 'one fold',
      winner: 'not yet',
    });
    drawSteps(ctx, c, 'the job', [
      { text: 'fold it', done: step >= 2, now: step < 2 },
      { text: 'time it', done: step >= 4, now: step >= 2 && step < 4 },
      { text: 'copy itself', done: this._selfVerdict >= 0, now: step >= 4 && this._selfVerdict < 0 },
    ]);
  }

  _drawTest(ctx, c, t) {
    const done = this._testT >= TEST_S;
    pill(ctx, c, `same water, same ${TEST_S} s`, 246, TEST_TAG, { bg: c.labelMuted, size: 14 });
    for (const box of TEST_BOX) {
      drawCard(ctx, c, box.x, 210, box.w, 190);
      const xs = testXs(box);
      if (box.id === 'flat') {
        this._backbone(ctx, c, xs, TEST_LINE, TEST_DIGITS);
        for (const x of xs) {
          rr(ctx, x - 5, TEST_LINE - 24, 10, 12, 4);
          ctx.fillStyle = c.s5;
          ctx.fill();
        }
      } else {
        drawFold(ctx, c, t, { cx: box.x + box.w / 2, cy: 268, phi: 0, k: 0.5, plain: true, pocket: true });
      }
      pill(ctx, c, box.label, box.x + 44, TEST_NUM, { bg: box.id === 'fold' ? c.good : c.labelMuted, size: 15 });
      pill(ctx, c, 'joined', box.x + box.w / 2, 316, { bg: c.labelMuted, size: 14 });
      const times = box.id === 'flat' ? JOIN_FLAT : JOIN_FOLD;
      const got = joinCount(this._testT, times);
      for (let i = 0; i < got; i++) {
        const u = Math.max(0, Math.min(1, (this._testT - times[i]) / 0.35));
        const x = box.x + box.w / 2 + (i - (got - 1) / 2) * 24;
        drawBase(ctx, c, box.id === 'flat' ? 'AUGCG'[(i + 1) % 5] : 'AUCGA'[(i + 2) % 5], x, TEST_IN - (1 - outBack(u)) * 30, 11);
      }
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 30, true);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(got), box.x + box.w - 22, TEST_NUM);
    }
    if (done && this._testDone >= 0) {
      const q = popAt(this._testDone, 0.05);
      if (q) pill(ctx, c, `${FOLD_JOINS}\u00d7 faster`, 246, 156, { bg: c.good, size: 18, ...q });
    }
  }

  _drawSelf(ctx, c, t) {
    // the test's result stays on the bench, so the fold gets the whole pool
    pill(ctx, c, `flat ${FLAT_JOINS}, folded ${FOLD_JOINS} in ${TEST_S} s`, 246, T_LABEL,
      { bg: c.labelMuted, size: 15 });
    drawFold(ctx, c, t, { cx: 250, cy: 240, phi: 0, k: 0.85, pocket: true });
    for (let i = 0; i < SELF_N; i++) {
      const at = this._selfAt[i];
      if (at === undefined) continue;
      const q = outBack(Math.max(0, Math.min(1, at / 0.4)));
      if (q < 0.98) {
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = alpha(c.accent, 0.85 * (1 - q));
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(250, 282);
        ctx.lineTo(SELF_X[i], SELF_Y - 30);
        ctx.stroke();
        ctx.restore();
      }
      drawCopier(ctx, c, SELF_X[i], SELF_Y, c.s3, { r: 24 * q, face: 'happy', t });
    }
    if (this._selfVerdict >= 0) {
      const q = popAt(this._selfVerdict, 0.1);
      if (q) pill(ctx, c, 'it copies itself', 246, 428, { bg: c.good, size: 17, ...q });
    }
  }

  // -- beat 3 -----------------------------------------------------------------------------

  _drawPop(ctx, c, t) {
    const pop = this._pop;
    const lead = pop.leader();
    for (let j = 0; j < POP_GLYPHS; j++) {
      const id = pop.slots[j];
      const x = GRID.x0 + (j % GRID.cols) * GRID.dx;
      const y = GRID.y0 + Math.floor(j / GRID.cols) * GRID.dy + 2.5 * Math.sin(t * 1.4 + j);
      drawCopier(ctx, c, x, y, foldCol(c, id), {
        r: GRID.r, face: id === lead.id && lead.share > 0.2 ? 'happy' : 'flat', t,
      });
    }
    if (pop.round !== this._shownRound) this._shownRound = Math.floor(pop.round / 25) * 25;
    pill(ctx, c, `round ${count(Math.min(ROUNDS, this._shownRound))} of ${count(ROUNDS)}`, 246, 104,
      { bg: c.labelMuted, size: 15 });
    drawShareBar(ctx, c, pop.sh, { leader: lead.i });
    this._popVerdict(ctx, c, t, lead);
    drawReadout(ctx, c, {
      copies: pop.round ? count(pop.copies) : '0',
      variation: pop.errors ? `${pop.variation()} folds` : 'one fold',
      winner: pop.round > 40 ? lead.id : 'not yet',
    });
    drawFoldTable(ctx, c, pop.sh, this._peek ?? lead.id);
    pill(ctx, c, ERR_CHIP, 246, 450, { bg: pop.errors ? c.good : c.warning, size: 14 });
  }

  _popVerdict(ctx, c, t, lead) {
    if (this._popWin < 0) {
      if (!this._pop.errors) {
        pill(ctx, c, 'no variation, nothing to select', 246, 380, { bg: c.warning, size: 15, scale: 1 + 0.03 * Math.sin(t * 4) });
      } else if (this._pop.round === 0) {
        pill(ctx, c, 'run the thousand rounds', 246, 380, { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
      } else {
        pill(ctx, c, 'watch which fold grows', 246, 380, { bg: c.accent, size: 15 });
      }
      return;
    }
    if (this._pop.round < ROUNDS) {
      pill(ctx, c, `${lead.id}: now the commonest`, 246, 380, { bg: c.good, size: 16 });
      return;
    }
    const q = popAt(this._popWin, 0.2);
    if (q) pill(ctx, c, `${lead.id}: ${Math.round(lead.share * 100)}% of the pool`, 246, 380, { bg: c.good, size: 16, ...q });
  }
}

