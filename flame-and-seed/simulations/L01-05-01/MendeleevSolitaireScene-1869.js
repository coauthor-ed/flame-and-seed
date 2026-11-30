/**
 * MendeleevSolitaireScene-1869 - blk-l01-05-01-s03 (explain). Laid out by mass
 * with a new row every time the pattern repeats, the cards form the periodic
 * table: each column a family, each row a period. Then the brave part: the gap
 * below aluminium, what Mendeleev wrote in it, and the card that turned up
 * there six years later.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Table    - the 26 cards build themselves into eight columns by mass.
 *   1 Repeats  - a wave runs down a column and along a row: a column is a
 *                group, a row is a period. Repeat the pattern to run it again.
 *   2 Gap      - below aluminium a dashed hole, and Mendeleev's prediction:
 *                eka-aluminium, about 68, a soft metal that melts easily.
 *   3 Found    - six years later, 1875, Lecoq de Boisbaudran: gallium, mass
 *                70, so soft it melts in your hand. Predicted 68, found 70.
 *   4 Nails    - the repeats are real enough to predict the ones never seen.
 *
 * The Gap control swaps the story to eka-silicon and germanium (predicted 72,
 * found 72.6 in 1886), so the key moment can be watched twice.
 *
 * Canvas: the build, the repeating wave and the card dropping into its hole are
 * continuous motion across eight columns of drawn cards; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, rr } from '../shared/StoryKit.js';
import { FAMS, CARD, TABLE, Board, drawElCard, drawSlots, gapById } from './MendeleevKit.js';

const S_TABLE = 0, S_REPEAT = 1, S_GAP = 2, S_FOUND = 3, S_NAILS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_TABLE, dwellMs: null }],
  [{ idx: S_REPEAT, dwellMs: null }],
  [{ idx: S_GAP, dwellMs: null }],
  [{ idx: S_FOUND, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const WAVE_S = 2.6;
/** The wave runs down the first column, then along the third row. */
const WAVE_COL = ['Li', 'Na', 'K', 'Rb'];
const WAVE_ROW = ['Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Cu'];

export class MendeleevSolitaireScene1869 extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The element cards laid out by mass form the periodic table: eight columns, one family each, and rows called ' +
    'periods where the pattern repeats. A wave runs down one column and along one row, which is what periodic means. ' +
    'Below aluminium, where no element had been found, Mendeleev left a hole and wrote down what had to be there: ' +
    'eka-aluminium, mass about sixty-eight, a soft metal that melts easily. Six years later, in 1875, a French ' +
    'chemist found gallium: mass seventy, a metal so soft it melts in your hand. Predicted sixty-eight, found seventy.';

  static CONTROLS = [
    { type: 'button', id: 'wave', label: 'Repeat the pattern' },
    { type: 'select', id: 'gap', label: 'Gap:', options: [
      { value: 'al', label: 'below aluminium' },
      { value: 'si', label: 'below silicon' },
    ] },
    { type: 'button', id: 'find', label: 'Watch it turn up' },
  ];

  constructor(container, config) {
    super(container, config);
    this._board = new Board();
    this._gapId = 'al';
    this._found = false;
    this._foundAt = -1;
    this._waveOn = false;
    this._waveT = 0;
    this._cheered = false;
  }

  get _gap() { return gapById(this._gapId); }

  enter(stage) {
    this._found = stage >= S_FOUND;
    this._foundAt = this._found ? 0 : -1;
    this._waveOn = stage === S_REPEAT;
    this._waveT = 0;
    this._board.clearLights();
    if (stage === S_TABLE) {
      this._board.stack();
      this._board.send('table', 0.035);
    } else this._board.place('table');
    this._board.hotColumn(stage === S_GAP || stage === S_FOUND ? this._gap.col : -1);
  }

  isControlHidden(id) {
    if (id === 'wave') return this.stage !== S_REPEAT;
    if (id === 'find') return this.stage !== S_GAP || this._found;
    if (id === 'gap') return this.stage < S_GAP;
    return true;
  }

  isControlDisabled(id) { return id === 'find' && this._board.moving; }

  getControlValue(id) { return id === 'gap' ? this._gapId : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'wave') this._waveOn = true, this._waveT = 0;
    else if (id === 'gap') {
      this._gapId = value === 'si' ? 'si' : 'al';
      this._found = false;
      this._foundAt = -1;
      if (this.stage === S_FOUND || this.stage === S_NAILS) { this._found = true; this._foundAt = 0; }
      this._board.hotColumn(this._gap.col);
    } else if (id === 'find') this._find();
    this.requestUiUpdate?.();
  }

  _find() {
    if (this._found) return;
    this._found = true;
    this._foundAt = this.age;
    const g = this._gap;
    this.celebrate(TABLE.x0 + g.col * TABLE.dx + 34, TABLE.y0 + g.row * TABLE.dy + 20, 28);
    this.requestUiUpdate?.();
  }

  update(d) {
    this._board.step(d);
    if (this.stage === S_REPEAT && this._waveOn) {
      this._waveT = Math.min(WAVE_S, this._waveT + d);
      this._light(this._waveT - d, this._waveT);
      if (this._waveT >= WAVE_S) this._waveOn = false;
    }
    if ((this.stage === S_FOUND || this.stage === S_NAILS) && this._found && !this._cheered) {
      this._cheered = true;
      this.celebrate(TABLE.x0 + this._gap.col * TABLE.dx + 34, TABLE.y0 + this._gap.row * TABLE.dy + 20, 30);
    }
  }

  /** The wave leaves a lit trail: every card it has passed so far stays lit. */
  _light(before, now) {
    const at = (t) => {
      if (t < WAVE_S / 2) return Math.floor((t / (WAVE_S / 2)) * WAVE_COL.length);
      return WAVE_COL.length + Math.floor(((t - WAVE_S / 2) / (WAVE_S / 2)) * WAVE_ROW.length);
    };
    const upTo = at(now);
    WAVE_COL.forEach((sym, i) => this._board.light(sym, i < upTo ? 1 : i === upTo ? 2 : 0));
    WAVE_ROW.forEach((sym, i) => {
      const n = upTo - WAVE_COL.length;
      this._board.light(sym, i < n ? 1 : i === n ? 2 : 0);
    });
  }

  busy() { return this._board.moving || this._waveOn; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const holes = this.stage >= S_GAP;
    drawSlots(ctx, c, { gaps: holes, t, skipCol: this._gap.col, skipRow: this._gap.row });
    this._board.draw(ctx, c, t);
    if (holes) this._drawHole(ctx, c, t);
    if (this.stage === S_REPEAT) this._drawBrackets(ctx, c, t);
    this._drawTitle(ctx, c, t);
    this._drawPanel(ctx, c, t);
  }

  _drawTitle(ctx, c, t) {
    const text = ['laid out by mass', 'the pattern repeats', 'he left a gap', 'the hole filled', 'what this nails'][this.stage];
    const bg = [c.s2, c.s1, c.warning, c.good, c.accent][this.stage];
    const q = popAt(this.age, 0.2);
    pill(ctx, c, text, 24, 30, { bg, size: 15, align: 'left', ...(q ?? {}) });
    if (this.stage === S_FOUND) {
      pill(ctx, c, this._gap.word, 656, 30, { bg: c.s3, size: 14, align: 'right' });
    }
  }

  /** The chosen hole, and the card that filled it once it is found. */
  _drawHole(ctx, c, t) {
    const g = this._gap;
    const x = TABLE.x0 + g.col * TABLE.dx, y = TABLE.y0 + g.row * TABLE.dy;
    if (this._found) {
      drawElCard(ctx, c, { sym: g.sym, mass: g.mass, key: FAMS[g.col].key }, x, y, { hot: true, mark: 'right' });
      return;
    }
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    rr(ctx, x, y, CARD.w, CARD.h, 9);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, '?', x + CARD.w / 2, y + CARD.h / 2, { bg: c.warning, size: 22, scale: 1 + 0.05 * Math.sin(t * 4) });
  }

  /** Beat 1: the column is a group, the row is a period. */
  _drawBrackets(ctx, c, t) {
    const gx = TABLE.x0, gy = TABLE.y0 - 6;
    const colW = TABLE.dx + CARD.w - 4;
    const rowY = TABLE.y0 + 2 * TABLE.dy;
    const rowH = TABLE.dy + CARD.h - 4;
    ctx.save();
    ctx.strokeStyle = c.s1;
    ctx.lineWidth = 3;
    rr(ctx, gx - 6, gy, colW, TABLE.rows * TABLE.dy + CARD.h - 8, 11);
    ctx.stroke();
    ctx.strokeStyle = c.s2;
    rr(ctx, gx - 6, rowY, TABLE.cols * TABLE.dx + CARD.w - TABLE.dx, rowH, 11);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'group', gx - 6 + colW / 2, gy - 16, { bg: c.s1, size: 14 });
    pill(ctx, c, 'period', gx - 6 + (TABLE.cols * TABLE.dx + CARD.w - TABLE.dx) / 2, rowY + rowH + 20, { bg: c.s2, size: 14 });
  }

  /** The band under the table: one thing per beat, as chips. */
  _drawPanel(ctx, c, t) {
    const g = this._gap;
    const y0 = 424, y1 = 480;
    if (this.stage === S_TABLE) {
      pill(ctx, c, 'one long line, lightest first', 200, y0, { bg: c.s2, size: 15 });
      pill(ctx, c, 'a new row where the pattern repeats', 400, y1, { bg: c.accent, size: 15 });
      return;
    }
    if (this.stage === S_REPEAT) {
      pill(ctx, c, 'periodic = repeating at intervals', 340, y0, { bg: c.s1, size: 16 });
      pill(ctx, c, 'look-alikes sit in a column', 340, y1, { bg: c.labelMuted, size: 15 });
      return;
    }
    if (this.stage === S_GAP) {
      pill(ctx, c, g.name, 150, y0, { bg: c.accent, size: 16 });
      pill(ctx, c, `predicted about ${g.pred}`, 150, y1, { bg: c.warning, size: 18 });
      pill(ctx, c, g.word, 460, y1, { bg: c.s3, size: 15 });
      if (!this._found) pill(ctx, c, 'watch it turn up', 340, 502, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const q = popAt(this._foundAt >= 0 ? this.age - this._foundAt : 9, 0.15);
    if (!q) return;
    if (this.stage === S_FOUND) {
      pill(ctx, c, `${g.when}, ${g.year}`, 180, y0, { bg: c.accent, size: 15, ...q });
      pill(ctx, c, g.who, 500, y0, { bg: c.s5, size: 15, ...q });
      pill(ctx, c, `predicted ${g.pred} \u00b7 found ${g.mass}`, 340, y1, { bg: c.good, size: 16, ...q });
      return;
    }
    pill(ctx, c, 'the repeats are real', 200, y0, { bg: c.good, size: 16, ...q });
    pill(ctx, c, 'so the missing ones can be predicted', 380, y1, { bg: c.accent, size: 15, ...q });
  }
}
