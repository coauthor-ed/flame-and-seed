/**
 * PeaGardenScene-two-trait - blk-l08-02-03-s03 (observe). Cross two double
 * hybrids, TtRr by TtRr, count what comes out of the bed, then draw the
 * sixteen-box square beside the cross and check the square against the count.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens  - the garden as before; the four kinds are one colour each; the
 *             square is drawn beside the cross; counts have real scatter.
 *   1 Cross - two parents on the right, a bed on the left. Pick ten plants or a
 *             thousand, cross them, and count the four kinds as they come up.
 *             The tally card is the record the whole lesson reads from.
 *   2 Square- the sixteen boxes arrive one at a time beside the cross, coloured
 *             by what each one shows, and the tally reads the square's counts
 *             against the ones that were counted.
 *   3 Check - the same picture with a mark on every kind: does the square's
 *             share match the share actually counted? Ten plants cannot tell
 *             you. A thousand can.
 *
 * Canvas: plants growing out of a bed, pollen drifting down, boxes arriving one
 * by one. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill } from '../shared/StoryKit.js';
import {
  KINDS, GAMETES, SQUARE, SQUARE_COUNTS, CrossRun, BoxFill, kindCol, fadeIn,
  drawGarden, drawBed, drawPeaPlant, drawPollen, drawPunnett, drawTallyCard,
} from './PeaGardenKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_CROSS = 1, S_SQUARE = 2, S_CHECK = 3;

// The garden's furniture, in design coordinates. Three columns and two rows, so
// nothing has to be measured by eye: the parents and the square share the right
// two thirds, the bed the left, and the record card runs the full width beneath.
//   y  20.. 44   the header chips
//   y  60.. 300  the parents (right), the square or the gametes (right), the bed (left)
//   y 316.. 504  the record card, four columns of 155
const BED = { x0: 20, x1: 404, soil: 300, bottom: 344 };
const PARENT = { y: 104, h: 46, xs: [478, 604] };
const RIGHT = { x: 424, w: 240 };
const SQ = { x0: RIGHT.x + 18, y0: 186, cell: 38 };   // 4x4: 4*38 + 28 head = 180 wide
const CARD = { x: 20, y: 358, w: 640, h: 146 };
/** How close two shares must be, in points of a hundred, to call them the same. */
const TOLERANCE = 2;

export class PeaGardenSceneTwoTrait extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Two double hybrids, TtRr by TtRr, are crossed and their children counted. Ten plants give six tall round, ' +
    'two tall wrinkled, one short round and one short wrinkled: far too few to tell the ratio. A thousand plants ' +
    'are drawn as a hundred marks, each mark standing for ten plants. They give 570, 191, 181 and 58, which is ' +
    'nine to three to three to one with real scatter. The sixteen-box square ' +
    'drawn beside the cross says nine, three, three and one, and every kind matches the count from the thousand.';

  static CONTROLS = [
    { type: 'select', id: 'n', label: 'Cross:', options: [
      { value: '10', label: 'ten plants' },
      { value: '1000', label: 'a thousand plants' },
    ] },
    { type: 'button', id: 'cross', label: 'Cross them' },
    { type: 'button', id: 'square', label: 'Fill the boxes again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new CrossRun(10);
    this._fill = new BoxFill(4);
    this._n = 10;
    this._cheered = false;
    this._verdictAt = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill(); },
        text: 'one colour per kind', sub: 'the same colour fills its box' },
      { icon: (g, x, y) => { g.fillStyle = c.s5; for (let i = 0; i < 4; i++) g.fillRect(x - 15 + (i % 2) * 9, y - 10 + ((i / 2) | 0) * 9, 7, 7); },
        text: 'the square sits beside the cross', sub: '16 boxes, as always' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y + 2, 9, 0, Math.PI * 2); g.fillStyle = c.good; g.fill();
          g.beginPath(); g.arc(x + 12, y - 6, 7, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.arc(x + 19, y + 6, 5, 0, Math.PI * 2); g.fillStyle = c.s4; g.fill(); },
        text: 'counts have real scatter', sub: 'no run ever hits 9:3:3:1 exactly' },
    ];
  }

  enter(stage) {
    if (stage === S_CROSS) {
      this._run.use(this._n);
      this._run.reset();
      this._cheered = false;
      this._verdictAt = -1;
    }
    if (stage === S_SQUARE || stage === S_CHECK) this._fill.start();
    if (stage === S_LENS) { this._run.reset(); this._fill.reset(); this._verdictAt = -1; }
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    // the square is only worth replaying once it is on screen; the cross and
    // the plant count stay live on the compare beat too, because that is where
    // a learner wants to run a thousand and watch the marks come out
    if (id === 'square') return this.stage < S_SQUARE;
    return this.stage === S_SQUARE;
  }

  isControlDisabled(id) {
    if (id === 'cross') return this._run.busy;
    if (id === 'square') return this._fill.busy;
    return false;
  }

  getControlValue(id) { return id === 'n' ? String(this._n) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'n') {
      this._n = Number(value) === 1000 ? 1000 : 10;
      this._run.use(this._n);
    } else if (id === 'cross') {
      this._run.start();
    } else if (id === 'square') {
      this._fill.start();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._run.step(d) === 'done') this.requestUiUpdate?.();
    if (this._fill.step(d) === 'done') this.requestUiUpdate?.();
    if (this.stage === S_CHECK && this._verdictAt < 0 && this._marks().every((m) => m === true)) {
      this._verdictAt = 0;
      this._cheered = true;
      this.celebrate(CARD.x + CARD.w / 2, CARD.y - 40, 30);
    } else if (this._verdictAt >= 0) {
      this._verdictAt += d;
    }
  }

  busy() { return this._run.busy || this._fill.busy; }

  /** A tick per kind: does the square's share match the share that was counted? */
  _marks() {
    if (this.stage !== S_CHECK || !this._run.finished) return [null, null, null, null];
    const n = this._run.spec.n;
    return SQUARE_COUNTS.map((sq, k) => Math.abs((this._run.counts[k] / n) * 100 - (sq / 16) * 100) <= TOLERANCE);
  }

  draw(ctx, c, t) {
    drawGarden(ctx, c, t, { ground: false });
    if (this.stage === S_LENS) {
      this._drawParents(ctx, c, t, 0.4);
      pill(ctx, c, 'the garden as before', 340, 420, { bg: c.s3, size: 16 });
      return;
    }

    this._drawParents(ctx, c, t, 1);
    if (this.stage >= S_SQUARE) this._drawSquare(ctx, c);
    else this._drawGametes(ctx, c, t);
    this._drawBedScene(ctx, c, t);

    // -- the record -------------------------------------------------------------
    const marks = this._marks();
    const started = this._run.phase !== 'idle';
    drawTallyCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, {
      title: 'your count',
      mark: true,
      run: started ? (this._run.finished ? this._run.counts : this._run.shownCounts) : null,
      square: this.stage >= S_SQUARE ? SQUARE_COUNTS : null,
      emptyNote: !started,
      pop: this._run.finished ? [0.35, 0.6, 0.85, 1.1].map((k) => (this._verdictAt >= 0 ? this._verdictAt : this.age - k)) : null,
      marks: this.stage === S_CHECK && this._run.finished ? marks : null,
      cols: 4,
      verdict: this.stage === S_CHECK && this._run.finished
        ? { text: marks.every((m) => m) ? 'the square predicts it' : `${this._run.spec.n} plants: too scattered to tell`, col: marks.every((m) => m) ? c.good : c.warning }
        : null,
      verdictAge: this._verdictAt,
    });

    // -- the header and the hint ------------------------------------------------
    pill(ctx, c, this._header(), 22, 32, { bg: this._run.busy ? c.accent : c.s3, size: 15, align: 'left' });
    pill(ctx, c, this._phase(), 658, 32, { bg: c.s5, size: 15, align: 'right' });
    if (this.stage === S_CROSS && !started) {
      pill(ctx, c, 'cross the two hybrids', (BED.x0 + BED.x1) / 2, 176,
        { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this.stage === S_CHECK && !this._run.finished) {
      // landed here without counting: the record has nothing to compare, so
      // say what would fill it and let the learner do it from the bar
      pill(ctx, c, this._run.busy ? 'counting' : 'grow a thousand to compare', (BED.x0 + BED.x1) / 2, 176,
        { bg: c.accent, size: 15, scale: this._run.busy ? 1 : 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _header() {
    if (this._run.busy) return this._run.phase === 'lead' ? 'sowing' : 'counting';
    if (this._run.finished) return `${this._run.spec.n} counted`;
    return this.stage >= S_SQUARE ? 'square drawn' : 'TtRr by TtRr';
  }

  _phase() {
    return this.stage === S_CROSS ? 'the cross' : this.stage === S_SQUARE ? 'the square' : this.stage === S_CHECK ? 'square vs count' : 'the garden';
  }

  _drawParents(ctx, c, t, k) {
    ctx.save();
    ctx.globalAlpha *= k;
    for (let i = 0; i < 2; i++) {
      drawPeaPlant(ctx, c, PARENT.xs[i], PARENT.y, PARENT.h, 0, { t, ph: i * 1.4, grow: 1 });
      pill(ctx, c, 'TtRr', PARENT.xs[i], PARENT.y + 18, { bg: kindCol(c, 0), size: 15 });
    }
    pill(ctx, c, 'by', (PARENT.xs[0] + PARENT.xs[1]) / 2, PARENT.y - 36, { bg: c.labelMuted, size: 15 });
    ctx.restore();
  }

  /**
   * Before the square is drawn: what one TtRr hands on. The four choices sit in
   * a single row, each at the same pitch, and the frequency is said once for
   * all of them rather than four times.
   */
  _drawGametes(ctx, c, t) {
    const cx = RIGHT.x + RIGHT.w / 2;
    pill(ctx, c, 'one TtRr hands on', cx, 202, { bg: c.s3, size: 15 });
    for (let i = 0; i < 4; i++) {
      const p = fadeIn(this.age, 0.3 + i * 0.14);
      pill(ctx, c, GAMETES[i], cx - 87 + i * 58, 254, { bg: c.s5, size: 20, display: true, ...(p || {}) });
    }
    pill(ctx, c, 'each a quarter', cx, 290, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'two parents, 16 boxes', cx, 330, { bg: c.s2, size: 15 });
  }

  _drawSquare(ctx, c) {
    drawPunnett(ctx, c, {
      x0: SQ.x0, y0: SQ.y0, cell: SQ.cell, cells: SQUARE, gametes: GAMETES,
      lit: (i) => this._fill.lit(i),
    });
    pill(ctx, c, '16 boxes, coloured', SQ.x0 + 90, SQ.y0 - 22, { bg: c.s5, size: 15 });
  }

  _drawBedScene(ctx, c, t) {
    drawBed(ctx, c, BED.x0, BED.x1, BED.soil, BED.bottom);
    if (this._run.phase === 'idle') { this._drawLegend(ctx, c, t); return; }
    if (this._run.busy) drawPollen(ctx, c, this._run, PARENT.xs, PARENT.y - 8, BED.soil - 4, t);
    const spec = this._run.spec;
    const kinds = this._run.kinds;
    // ten plants stand in two rows you can count; a thousand is a field, ten
    // to a mark, small enough to read as a crowd
    const dense = spec.n > 100;
    const h = dense ? 17 : 44;
    const rowGap = dense ? 27 : 58;
    const pitchX = (BED.x1 - BED.x0 - 76) / (spec.cols - 1);
    for (let j = 0; j < spec.shown; j++) {
      const g = this._run.slotGrow(j);
      if (g <= 0.01) continue;
      const col = j % spec.cols, row = (j / spec.cols) | 0;
      const px = spec.cols > 1 ? BED.x0 + 38 + col * pitchX : (BED.x0 + BED.x1) / 2;
      const py = BED.soil - row * rowGap;
      drawPeaPlant(ctx, c, px, py, h, kinds[this._run.slotIndex(j)], { t, ph: (j % 5) * 0.8, grow: g });
    }
    // A thousand cannot be drawn mark for mark, so it is drawn as a hundred
    // marks, ten plants to the mark. Say so above the bed, or the record's 570
    // reads as a count of plants that are standing on the screen.
    if (spec.n > spec.shown) {
      pill(ctx, c, `${spec.shown} marks, each stands for ${spec.sample} plants`,
        (BED.x0 + BED.x1) / 2, 140, { bg: c.s5, size: 15 });
    }
  }

  /**
   * The bed stands empty and shows one plant of each kind, until the learner
   * crosses. No name chips here: the record card beneath already carries the
   * four names, each with its own plant beside it, so the colours match up.
   */
  _drawLegend(ctx, c, t) {
    if (this.stage === S_CROSS) return;
    for (let k = 0; k < 4; k++) {
      const x = BED.x0 + 58 + k * ((BED.x1 - BED.x0 - 116) / 3);
      drawPeaPlant(ctx, c, x, BED.soil, 52, k, { t, ph: k * 1.1, grow: 1 });
    }
  }
}

