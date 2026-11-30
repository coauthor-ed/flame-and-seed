/**
 * BoilingRankScene - blk-l02-04-02-s02 (observe). Five structure cards on
 * Ajji's table, no numbers on them. Lift one card, lift a second, and they
 * swap; commit, and the ladder on the right wipes up to the real boiling
 * points with a tick or a cross on every card you placed.
 *
 * Beats (splitSteps() counts 3):
 *   0 Lens card - structures only; the values stay hidden until you commit;
 *                 diamond does not boil, it comes apart, and the sim reports
 *                 the temperature at which that happens.
 *   1 Rank     - the five cards, rank 1 at the top. Tap two to swap them, or
 *                 pick a card and a rank in the dials, then Commit.
 *   2 Ask      - the ladder is out whether you committed or not. The two chips
 *                 name the strongest and the weakest grip, and the record shows
 *                 every try, so the learner can rearrange and commit again.
 *
 * Canvas: cards ease into their slots and the reveal wipes up the ladder, both
 * covered by busy(). Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, drawWall, drawShelf, drawCard, mix } from '../shared/StoryKit.js';
import {
  SUBSTANCES, TRUE_ORDER, LAY, LAD, RankBoard, drawLadder, ladderMarks, ladderY,
} from './BoilingRankKit.js';

const S_LENS = 0, S_RANK = 1, S_ASK = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_RANK, dwellMs: null }],
  [{ idx: S_ASK, dwellMs: null }],
];

const PANEL_CX = LAY.panel.x + LAY.panel.w / 2;

export class BoilingRankScene extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Five cards on a table, each showing a structure and no numbers: methane, a small tetrahedron; water, bent and ' +
    'polar; salt, a checkerboard of ions; iron, ions in a sea of electrons; diamond, one web with no end. Rank them ' +
    'from the lowest boiling point to the highest and commit. The ladder then shows the real values: methane minus ' +
    '162 degrees, water 100, salt about 1400, iron about 2900 and diamond about 3500, with a tick or a cross on ' +
    'every card you placed, and a count of how many of the five you got right.';

  static CONTROLS = [
    { type: 'select', id: 'card', label: 'Card:', options: SUBSTANCES.map((s) => ({ value: s.id, label: s.name })) },
    { type: 'select', id: 'rank', label: 'to rank:', options: [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) })) },
    { type: 'button', id: 'commit', label: 'Commit' },
    { type: 'button', id: 'again', label: 'Rank again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._board = new RankBoard();
    this._wonAt = -99;
    this._fired = false;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 6, y, 8, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x + 7, y - 4, 6, 0, Math.PI * 2); g.fillStyle = c.glass; g.fill();
        }, text: 'structures only, no numbers' },
      { icon: (g, x, y) => { drawCard(g, c, x - 16, y - 10, 32, 20, 1); g.fillStyle = mix(c.bgSurface, c.warning, 0.3); g.fill(); },
        text: 'values hidden until you commit' },
      { icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 15, y + 9); g.lineTo(x - 2, y - 9); g.lineTo(x + 6, y + 1);
          g.lineTo(x + 15, y - 9); g.lineTo(x + 15, y + 9); g.closePath();
          g.fillStyle = c.s5; g.fill();
        }, text: 'diamond does not boil', sub: 'this is where it comes apart' },
    ];
  }

  enter() {
    this._board.reset();
    this._wonAt = -99;
    this._fired = false;
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'again') return this._board.tries.length === 0;
    return false;
  }
  isControlDisabled() { return this._board.moving; }

  getControlValue(id) { return id === 'card' ? this._board.sel ?? '' : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const b = this._board;
    if (id === 'card') b.sel = value;
    else if (id === 'rank') b.moveTo(Number(value) - 1);
    else if (id === 'commit') this._commit();
    else if (id === 'again') { b.reset(); this._wonAt = -99; this._fired = false; }
    this.requestUiUpdate?.();
  }

  _commit() {
    if (this._board.commit() === TRUE_ORDER.length) this._wonAt = this.clock;
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage < S_RANK || this._board.moving) return;
    const id = this._board.cardAt(p);
    if (!id) return;
    this._board.tap(id);
    this.requestUiUpdate?.();
  }

  update(d) {
    this._board.step(d);
    if (!this._fired && this._wonAt >= 0) { this._fired = true; this.celebrate(192, 250, 34); }
  }

  busy() { return this._board.busy(); }

  draw(ctx, c, t) {
    const b = this._board;
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, LAY.shelfY);

    // -- the header ------------------------------------------------------------
    pill(ctx, c, "Ajji's five cards", 20, LAY.headY, { bg: c.labelMuted, size: 15, align: 'left' });
    if (b.tries.length) {
      const r = b.right;
      pill(ctx, c, `${r} of ${TRUE_ORDER.length} right`, 664, LAY.headY,
        { bg: r === TRUE_ORDER.length ? c.good : c.warning, size: 17, display: true, align: 'right' });
    } else {
      pill(ctx, c, 'no try yet', 664, LAY.headY, { bg: c.labelMuted, size: 15, align: 'right' });
    }
    if (this.stage === S_RANK) {
      pill(ctx, c, '1 lowest \u2192 5 highest', 20, LAY.subY, { bg: c.labelMuted, size: 14, align: 'left' });
    } else if (this.stage === S_ASK) {
      const n = b.tries.length;
      pill(ctx, c, n ? `try ${n}: ${b.tries[n - 1].right} of ${TRUE_ORDER.length}` : 'a rank, then commit', 20, LAY.subY,
        { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, 'strongest: diamond', 400, LAY.subY, { bg: c.s5, size: 14 });
      pill(ctx, c, 'weakest: methane', 660, LAY.subY, { bg: c.s1, size: 14, align: 'right' });
    }

    // -- the five cards --------------------------------------------------------
    b.drawBoard(ctx, c, t);

    // -- the ladder ------------------------------------------------------------
    drawCard(ctx, c, LAY.panel.x, LAY.panel.y, LAY.panel.w, LAY.panel.h);
    const revealed = b.committed || this.stage === S_ASK;
    pill(ctx, c, 'boiling point, C', PANEL_CX, LAY.panel.y + 22, { bg: revealed ? c.s2 : c.labelMuted, size: 15 });
    if (revealed) {
      const all = ladderMarks(ladderY);
      const rv = b.committed ? b.reveal : 1;      // the ask beat shows it outright
      const cut = LAD.bot - (LAD.bot - LAD.top) * rv;
      drawLadder(ctx, c, {
        y0: LAD.top, y1: LAD.bot, axisX: LAD.axisX, chipX: LAD.chipX, numX: 652,
        marks: all.filter((m) => m.tick >= cut - 1),
      });
      if (rv > 0.02 && rv < 0.98) {
        rr(ctx, LAD.axisX - 16, cut - 2, 272, 4, 2);
        ctx.fillStyle = c.warning;
        ctx.fill();
      }
    } else {
      drawLadder(ctx, c, { y0: LAD.top, y1: LAD.bot, axisX: LAD.axisX, ghost: true, ghostY: 244 });
      pill(ctx, c, 'hidden until you commit', PANEL_CX, 384, { bg: c.labelMuted, size: 15 });
    }

    if (this.stage === S_LENS) return;

    // -- one chip saying what the scene wants ---------------------------------
    const hint = this.hint(c, t);
    if (hint) pill(ctx, c, hint.text, 192, LAY.hintY, { bg: hint.bg, size: 15, ...hint.pop });
  }

  hint(c, t) {
    const b = this._board;
    if (b.moving) return null;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (b.sel) return { text: 'tap another card to swap', bg: c.accent, pop: pulse };
    if (this.stage === S_ASK) return { text: 'rearrange, then commit again', bg: c.accent, pop: pulse };
    if (!b.tries.length) return { text: 'tap two cards to swap them', bg: c.accent, pop: pulse };
    if (b.won) {
      const p = popAt(this.clock - this._wonAt, 0);
      return { text: 'all five right', bg: c.good, pop: p || {} };
    }
    return { text: 'which grip is strongest?', bg: c.warning };
  }
}
