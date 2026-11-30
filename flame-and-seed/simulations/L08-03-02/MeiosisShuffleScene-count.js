/**
 * MeiosisShuffleScene-count - blk-l08-03-02-s02 (observe). Run one meiosis of
 * a three-pair cell and file the gametes it makes, then set twenty-three
 * pairs and read the count, then switch the exchange on and run again.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens  - the honesty card: hours become seconds, two shades, three pairs.
 *   1 Three - "Run meiosis with three pairs, exchange off": press the button,
 *              the pairs line up across the middle, the first division pulls
 *              the pairs apart, the second pulls the copies apart, and the
 *              four gametes land in the book on the right. Keep running: the
 *              same eight kinds come round, because one meiosis only makes two.
 *   2 Two23 - "Set twenty-three pairs. Read the count": the cell fills with a
 *              bundle, a magnifier shows one real pair, and the count 2 to the
 *              23rd stays locked until a run has been made.
 *   3 Xover - "Now switch the exchange on": the dial appears, the two members
 *              of each pair trade a stretch while they lie together, and the
 *              count stops being a number at all.
 *
 * Canvas: chromosomes copying, lining up, trading and being pulled apart to
 * two poles is the whole content of the slide, and none of it reads as a
 * still. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, alpha, darken, lighten, font, rr, drawClockIcon } from '../shared/StoryKit.js';
import {
  G, BOOK, PHASES, RUN_S, MOTHER, FATHER, TIMES, ARROW, TICK,
  MeiosisRun, GameteBook, drawGeneRod, drawRoom, drawPhaseRow,
} from './MeiosisKit.js';

const S_LENS = 0, S_THREE = 1, S_TWENTY = 2, S_XOVER = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
  [{ idx: S_TWENTY, dwellMs: null }],
  [{ idx: S_XOVER, dwellMs: null }],
];

/** With the exchange off, one meiosis gives two kinds, not four: the two copies
 *  of a chromosome are identical. Four of these runs fill all eight kinds. */
const SEED0 = 1003;
const HINT_Y = 406;
const POP_S = 0.7;                      // how long a filed slot takes to settle
const SLOT_A = BOOK.y + 388;            // the two result slots inside the book
const SLOT_B = BOOK.y + 426;

export class MeiosisShuffleSceneCount extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Meiosis of a three-pair cell, with the chromosomes drawn in two shades, one from each parent. Every chromosome is ' +
    'first copied, then each pair lines up across the middle of the cell and one member goes to each side at random. The ' +
    'first division pulls the pairs apart, the second pulls the copies apart, and four gametes come out, each with one ' +
    'chromosome of every pair. With the exchange off the two copies of a chromosome are identical, so one meiosis makes ' +
    'only two kinds, and over many meioses a three-pair cell makes all eight. With twenty-three pairs the same line-up ' +
    'alone gives 8,388,608 kinds from one person. Switching the exchange on makes a pair trade a stretch between two of ' +
    'its four copies, at one matching point on each, leaving the other two copies whole; all four gametes can then differ, ' +
    'and the kinds are no longer counted at all.';

  static CONTROLS = [
    { type: 'select', id: 'pairs', label: 'Pairs:', options: [
      { value: '3', label: '3 pairs' }, { value: '23', label: '23 pairs' },
    ] },
    { type: 'button', id: 'run', label: 'Run meiosis' },
    { type: 'button', id: 'xoff', label: 'Crossing over: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'xon', label: 'Crossing over: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'fresh', label: 'New jar' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new MeiosisRun();
    this._book = new GameteBook();
    this._pairs = 3;
    this._exchange = false;
    this._runs = 0;
    this._new = 0;               // kinds the last run added
    this._foundAll = false;
    this.mode = 'xoff';
    this._dialled = false;
    this._filedAt = false;        // has a run been filed yet
    this._fileAge = POP_S;       // seconds since it was filed, for the pop-in
  }

  // -- beats -------------------------------------------------------------------------
  enter(stage) {
    this._run.build({ pairs: 3, exchange: false }, SEED0);
    this._runs = 0;
    this._book.reset(3, false);
    this._new = 0;
    this._foundAll = false;
    this._fileAge = POP_S;
    this._filedAt = false;
    if (stage === S_TWENTY) {
      this._pairs = 23;
      this._run.build({ pairs: 23, exchange: false }, SEED0);
      this._book.reset(23, false);
    } else if (stage === S_XOVER) {
      this._pairs = 23;
      this._exchange = false;
      this.mode = 'xoff';
      this._dialled = false;
      this._run.build({ pairs: 23, exchange: false }, SEED0);
      this._book.reset(23, false);
    }
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: `hours become ${RUN_S.toFixed(0)} seconds` },
      { icon: (g, x, y) => {
        drawGeneRod(g, c, x - 9, y, 26, 7, ['m']);
        drawGeneRod(g, c, x + 9, y, 26, 7, ['f']);
      }, text: 'two shades: one parent each' },
      { icon: (g, x, y) => {
        for (let i = -1; i <= 1; i++) {
          drawGeneRod(g, c, x + i * 11, y, 22, 5, [i < 0 ? 'm' : 'f']);
        }
      }, text: 'three pairs, not twenty-three' },
      { icon: (g, x, y) => {
        rr(g, x - 13, y - 9, 26, 18, 5);
        g.fillStyle = mix(c.bgSurface, c.warning, 0.2);
        g.fill();
        g.fillStyle = c.warning;
        g.font = font(c, 800, 15);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(fmtShort(8388608), x, y + 1);
      }, text: 'every count is worked out' },
    ];
  }

  // -- controls ----------------------------------------------------------------------
  isControlHidden(id) {
    if (id === 'pairs' || id === 'run' || id === 'fresh') return this.stage === S_LENS;
    if (id === 'xoff' || id === 'xon') return this.stage !== S_XOVER;
    return false;
  }

  isControlDisabled() { return this._run.busy; }

  getControlValue(id) { return id === 'pairs' ? String(this._pairs) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'pairs') {
      this._pairs = value === '23' ? 23 : 3;
      this._restart();
    } else if (id === 'run') {
      this._runs++;
      this._new = 0;
      this._filedAt = false;
        this._fileAge = POP_S;
      this._run.start(SEED0 + this._runs - 1);
    } else if (id === 'xoff' || id === 'xon') {
      this._exchange = id === 'xon';
      this._dialled = true;
      this.mode = id;
      this._restart();
    } else if (id === 'fresh') {
      this._runs = 0;
      this._restart();
    }
    this.requestUiUpdate?.();
  }

  _restart() {
    this._run.build({ pairs: this._pairs, exchange: this._exchange }, SEED0 + this._runs);
    this._book.reset(this._pairs, this._exchange);
    this._new = 0;
    this._foundAll = false;
    this._filedAt = false;
    this._fileAge = POP_S;
  }

  // -- the run ------------------------------------------------------------------------
  update(d) {
    const ended = this._run.step(d);
    if (ended === 'done') this._file();
    // the clock that times the pop-ins only runs while there is something to pop
    if (this._run.busy || this._fileAge < POP_S) {
      this._fileAge += d;
      this._book.step(d);
    }
  }

  _file() {
    this._new = this._book.file(this._run.gametes());
    this._fileAge = 0;
    this._filedAt = true;
    if (this._book.complete && !this._foundAll) {
      this._foundAll = true;
      this.celebrate(BOOK.x + BOOK.w / 2, BOOK.y + 300);
    } else if (this._pairs >= 7 && !this._book.revealed) {
      this.celebrate(BOOK.x + BOOK.w / 2, BOOK.y + 220);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._run.busy; }

  // -- drawing -------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawRoom(ctx, c, { t });
    this._run.draw(ctx, c, t);
    this._book.draw(ctx, c, t, {});
    // the two shades, named once
    let lx = 206 - 78;
    lx += pill(ctx, c, 'mother', lx, 56, { bg: c[MOTHER], size: 14, align: 'left' }).w + 8;
    pill(ctx, c, 'father', lx, 56, { bg: c[FATHER], size: 14, align: 'left' });
    // what the cell is set to
    let x = 16;
    x += pill(ctx, c, `${this._pairs} pairs`, x, 26, { bg: c.labelMuted, size: 14, align: 'left' }).w + 8;
    x += pill(ctx, c, this._exchange ? 'exchange on' : 'exchange off', x, 26, {
      bg: this._exchange ? c.warning : c.labelMuted, size: 14, align: 'left',
    }).w + 8;
    pill(ctx, c, `${this._runs} run${this._runs === 1 ? '' : 's'}`, x, 26, { bg: c.labelMuted, size: 14, align: 'left' });
    drawPhaseRow(ctx, c, this._run.reached(), { t, y0: 440, showSwap: this._exchange });
    this._drawHint(ctx, c, t);
    this._drawResult(ctx, c);
    if (this.stage === S_LENS) return;
  }

  _drawHint(ctx, c, t) {
    if (this.stage === S_LENS || this._run.busy) return;
    let text = null;
    if (this.stage === S_XOVER && !this._dialled) text = 'switch the exchange on';
    else if (this._runs === 0) text = this._pairs >= 7 ? 'run to read the count' : 'run meiosis';
    else text = 'run again';
    pill(ctx, c, text, G.cx, HINT_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _drawResult(ctx, c) {
    if (!this._filedAt) return;
    const p = popAt(this._fileAge, 0.05);
    if (!p) return;
    if (this._pairs >= 7) {
      // with the exchange off the two copies of a chromosome are identical, so
      // one meiosis gives two kinds; with it on only two of the four copies
      // trade, so all four gametes can differ
      const kinds = new Set((this._book.lastRun || []).map((g) => MeiosisRun.key(g))).size;
      pill(ctx, c, `4 gametes, ${kinds || 2} kinds`, BOOK.x + BOOK.w / 2, SLOT_A, { bg: c.labelMuted, size: 14, ...p });
      pill(ctx, c, this._exchange ? 'only two of the four trade' : `${this._new} new kind${this._new === 1 ? '' : 's'}`,
        BOOK.x + BOOK.w / 2, SLOT_B, { bg: this._exchange ? c.warning : c.good, size: 15, ...p });
    } else {
      pill(ctx, c, `${this._new} new kind${this._new === 1 ? '' : 's'}`, BOOK.x + BOOK.w / 2, SLOT_A, { bg: c.good, size: 15, ...p });
      if (this._foundAll) {
        pill(ctx, c, `all ${Math.pow(2, this._pairs)} found`, BOOK.x + BOOK.w / 2, SLOT_B, { bg: c.accent, size: 15, ...p });
      }
    }
  }
}

/** 8,388,608 shortened for a Lens row the card can hold. */
function fmtShort(n) { return n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : String(n); }
