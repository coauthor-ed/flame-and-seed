/**
 * WordCounterScene - blk-l06-03-01-s02 (observe). The live counting bench:
 * pick a word length, list every word of that length out of the four letters,
 * then hand the words to the twenty beads and read how many are left over.
 *
 * Beats (the slide's five blocks, splitSteps() counts 5):
 *   0 Lens   - the message is a strip of A, U, G, C; the beads are the twenty
 *              from IV.5; this is arithmetic, not molecules.
 *   1 Length 1 - four words. List them, count them, try to name twenty beads.
 *   2 Length 2 - sixteen words, all the pairs. Count, then assign.
 *   3 Length 3 - sixty-four words. Assign twenty, read the words left over.
 *   4 Length 4 - two hundred and fifty-six words. Count only.
 *
 * Canvas: words pour into the tray, page by page, and the words fly onto the
 * beads one at a time, so both runs are motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, rr, alpha } from '../shared/StoryKit.js';
import {
  LETTERS, BEAD_N, TILE_W, TILE_H, TILE_DX, TILE_DY, TRAY_COLS, TRAY_SLOTS, MSG,
  drawLetter, drawWord, drawSlot, drawBead, drawTag,
  drawStrip, drawReadout, drawProgress, WordRun,
} from './WordCounterKit.js';

const S_LENS = 0, S_LEN1 = 1, S_LEN2 = 2, S_LEN3 = 3, S_LEN4 = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_LEN1, dwellMs: null }],
  [{ idx: S_LEN2, dwellMs: null }],
  [{ idx: S_LEN3, dwellMs: null }],
  [{ idx: S_LEN4, dwellMs: null }],
];
/** Each beat is one word length, so the picture always matches its paragraph. */
const BEAT_LEN = [1, 1, 2, 3, 4];

const HEAD = { x0: 150, pitch: 42, y: 30, h: 28 };
const CARD_L = { x: 20, y: 96, w: 384, h: 356 };
const CARD_R = { x: 416, y: 96, w: 248, h: 356 };
const GRID = { x: 26, y: 150 };
const BEADS = { x0: 432, y0: 140, dx: 58, dy: 62, r: 12, tagW: 44, tagH: 20 };
const READ = { y: 450, w: 110, h: 58, xs: [20, 140, 260] };
const CHIP_X = 520;

export class WordCounterScene extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Counting bench for the genetic code. The message is a strip of the four letters A, U, G and C, and the protein ' +
    'has twenty kinds of bead. Choose a word length and list the words: one letter gives four words and sixteen beads ' +
    'with no name, two letters give sixteen words and four beads with no name, three letters give sixty-four words, ' +
    'which name all twenty beads with forty-four words left over, and four letters give two hundred and fifty-six ' +
    'words, far more than the twenty beads need.';

  static CONTROLS = [
    { type: 'select', id: 'len', label: 'Word length:', options: [
      { value: '1', label: '1 letter' },
      { value: '2', label: '2 letters' },
      { value: '3', label: '3 letters' },
      { value: '4', label: '4 letters' },
    ] },
    { type: 'button', id: 'list', label: 'List the words' },
    { type: 'button', id: 'give', label: 'Give words to beads' },
    { type: 'button', id: 'clear', label: 'Clear the tray' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new WordRun();
    this._found = false;
    this._verdictAt = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        [0, 1, 2].forEach((i) => drawLetter(g, c, x - 25 + i * 17, y - 10, 14, 20, LETTERS[i], { size: 14, gloss: false }));
      }, text: 'letters: A, U, G, C', sub: 'the real message has four letters' },
      { icon: (g, x, y) => { drawBead(g, c, x, y, 10, { face: false }); }, text: 'beads: the twenty from IV.5', sub: 'one kind of bead, drawn big' },
      { icon: (g, x, y) => {
        for (let i = 0; i < 4; i++) {
          rr(g, x - 15 + i * 8, y - 8, 6, 16, 2);
          g.fillStyle = i < 3 ? c.s1 : alpha(c.s1, 0.35);
          g.fill();
        }
      }, text: 'counting, not molecules', sub: 'nobody drew a protein here' },
    ];
  }

  enter(stage) {
    this._run.reset(BEAT_LEN[stage] ?? 1);
    this._verdictAt = -1;
  }

  getControlValue(id) { return id === 'len' ? String(this._run.n) : undefined; }
  isControlDisabled(id) {
    if (this.stage === S_LENS) return true;
    if (this._run.busy()) return true;
    return id === 'give' && this._run.phase !== 'listed';
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'len') {
      this._run.reset(Number(value) || 1);
      this._verdictAt = -1;
    } else if (id === 'list') this._run.startList();
    else if (id === 'give') this._run.startGive();
    else if (id === 'clear') { this._run.reset(this._run.n); this._verdictAt = -1; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._run.busy()) return;
    if (p.x >= GRID.x - 6 && p.x <= GRID.x + TRAY_COLS * TILE_DX - 6
        && p.y >= GRID.y - 6 && p.y <= GRID.y + 8 * TILE_DY) {
      this._run.turnPage(1);
      this.requestUiUpdate?.();
      return;
    }
    if (p.x >= CARD_R.x && p.x <= CARD_R.x + CARD_R.w && p.y >= BEADS.y0 - 16 && p.y <= CARD_R.y + CARD_R.h) {
      this._run.startGive();
      this.requestUiUpdate?.();
    }
  }

  update(d) {
    const ended = this._run.step(d);
    if (ended === 'gave') {
      this._verdictAt = this.age;
      if (this._run.n === 3 && !this._found) {
        this._found = true;
        this.celebrate(CARD_R.x + CARD_R.w / 2, BEADS.y0 + 120, 30);
      }
    }
  }

  busy() { return this._run.busy(); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_LENS) return;          // the Lens card covers the bench

    this._drawHead(ctx, c, t);
    this._drawTray(ctx, c, t);
    this._drawBeads(ctx, c, t);
    this._drawReadouts(ctx, c);
    this._drawChips(ctx, c, t);
  }

  _drawHead(ctx, c, t) {
    pill(ctx, c, 'the message', 78, 46, { bg: c.labelMuted, size: 15 });
    drawStrip(ctx, c, HEAD.x0, HEAD.y, HEAD.pitch, MSG.split(''), { n: this._run.n, h: HEAD.h, size: 15 });
  }

  _drawTray(ctx, c, t) {
    const r = this._run;
    drawCard(ctx, c, CARD_L.x, CARD_L.y, CARD_L.w, CARD_L.h);
    pill(ctx, c, 'words', CARD_L.x + 20, CARD_L.y + 22, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, `${r.n} letter${r.n === 1 ? '' : 's'} at a time`, CARD_L.x + CARD_L.w - 18, CARD_L.y + 22,
      { bg: c.s1, size: 15, align: 'right' });

    const base = r.page * TRAY_SLOTS;
    for (let i = 0; i < TRAY_SLOTS; i++) {
      const x = GRID.x + (i % TRAY_COLS) * TILE_DX;
      const y = GRID.y + Math.floor(i / TRAY_COLS) * TILE_DY;
      const k = base + i;
      if (k < r.listed) {
        drawWord(ctx, c, x, y, TILE_W, TILE_H, r.list[k], { pop: r.tilePopFor(k) });
      } else {
        drawSlot(ctx, c, x, y, TILE_W, TILE_H, { a: 0.35 });
      }
    }
    drawProgress(ctx, c, GRID.x, GRID.y + 8 * TILE_DY + 10, TRAY_COLS * TILE_DX - 4, 9,
      r.listed / Math.max(1, r.total), r.listed >= r.total ? c.good : c.s1);
    if (r.pages > 1) {
      pill(ctx, c, `tray ${r.page + 1} of ${r.pages}`, CARD_L.x + CARD_L.w / 2, CARD_L.y + CARD_L.h - 24,
        { bg: r.page === r.pages - 1 ? c.labelMuted : c.accent, size: 15 });
    }
  }

  _drawBeads(ctx, c, t) {
    const r = this._run;
    drawCard(ctx, c, CARD_R.x, CARD_R.y, CARD_R.w, CARD_R.h);
    pill(ctx, c, 'the twenty beads', CARD_R.x + CARD_R.w / 2, CARD_R.y + 22, { bg: c.labelMuted, size: 15 });
    for (let i = 0; i < BEAD_N; i++) {
      const x = BEADS.x0 + (i % 4) * BEADS.dx;
      const y = BEADS.y0 + Math.floor(i / 4) * BEADS.dy;
      const word = r.wordFor(i);
      drawBead(ctx, c, x, y, BEADS.r, { ghost: !word });
      drawTag(ctx, c, x - BEADS.tagW / 2, y + 28, BEADS.tagW, BEADS.tagH, word, { pop: r.popFor(i) });
    }
  }

  _drawReadouts(ctx, c) {
    const r = this._run;
    drawReadout(ctx, c, READ.xs[0], READ.y, READ.w, READ.h, 'words', r.total);
    // this count is the word length's capacity, not what has been handed out
    // yet, so it says so: "no name" would read as a live tally
    drawReadout(ctx, c, READ.xs[1], READ.y, READ.w, READ.h, 'cannot be named', BEAD_N - r.want,
      { tone: BEAD_N - r.want > 0 ? c.bad : c.good });
    drawReadout(ctx, c, READ.xs[2], READ.y, READ.w, READ.h, 'left over', r.spares,
      { tone: r.spares > 0 ? c.good : undefined });
  }

  _drawChips(ctx, c, t) {
    const r = this._run;
    const listed = r.listed >= r.total;
    if (!listed) {
      const pulse = r.phase === 'idle' ? 1 + 0.05 * Math.sin(t * 5) : 1;
      pill(ctx, c, 'list the words', CHIP_X, 464, { bg: c.accent, size: 15, scale: pulse });
    }
    if (listed && r.named < r.want) {
      const pulse = r.phase === 'listed' ? 1 + 0.05 * Math.sin(t * 5) : 1;
      pill(ctx, c, 'give them to the beads', CHIP_X, 502, { bg: c.accent, size: 15, scale: pulse });
    }
    if (r.named >= r.want) {
      const q = this._verdictAt >= 0 ? popAt(this.age, this._verdictAt + 0.12) : null;
      const unnamed = BEAD_N - r.want;
      const text = unnamed > 0
        ? `${unnamed} bead${unnamed === 1 ? '' : 's'} with no name`
        : `20 named \u00b7 ${r.spares} left over`;
      if (q) pill(ctx, c, text, CHIP_X, 483, { bg: unnamed > 0 ? c.bad : c.good, size: 15, ...q });
    }
  }
}
