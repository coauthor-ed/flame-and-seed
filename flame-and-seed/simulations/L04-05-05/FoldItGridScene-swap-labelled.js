/**
 * FoldItGridScene-swap-labelled - blk-l04-05-05-s04 (explain). The three
 * outcomes of a swap, one card each: a buried oily bead swapped for a charge
 * breaks the fold, a surface polar bead swapped for a different polar bead does
 * nothing, and a surface minus bead swapped for an oily one keeps the fold and
 * grows a sticky patch that finds itself in a crowd.
 *
 * Beats (splitSteps() counts 6):
 *   0 Three    - the three cards stand, one per outcome, each showing its case.
 *   1 Break    - the inside bead takes a plus: the fold comes apart, the pocket
 *                is lost, and the protein does nothing.
 *   2 Same     - the far outside bead takes another polar bead: the same fold,
 *                the surface still wet, the pocket still fits. Most swaps are this.
 *   3 Sticky   - the top outside minus bead takes an oily one: the fold holds,
 *                the patch appears, and the copies chain into one stiff rod.
 *   4 Where    - one class tried in all three places at once, so the position
 *                alone decides each verdict.
 *   5 Nails    - the three cards run again and the three verdicts stand.
 *
 * Canvas: three folds that hold, come apart and grow a patch, plus a crowd that
 * chains; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, font, drawCard, drawWall, drawShelf, mix, rr,
  ProteinFold, drawFold, drawPocket, siteById, CLS, CLS_ORDER, OUTCOMES, drawMark, drawTrough,
} from './FoldItSwapKit.js';

const S_THREE = 0, S_BREAK = 1, S_SAME = 2, S_STICKY = 3, S_WHERE = 4, S_NAILS = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_THREE, dwellMs: null }],
  [{ idx: S_BREAK, dwellMs: null }],
  [{ idx: S_SAME, dwellMs: null }],
  [{ idx: S_STICKY, dwellMs: null }],
  [{ idx: S_WHERE, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

// The three cases, in the order the slide gives them, and the beat that lights
// each one up.
const CASES = [
  { site: 'in', to: 'plus', lit: S_BREAK },
  { site: 'out-b', to: 'polar', lit: S_SAME },
  { site: 'out-a', to: 'oily', lit: S_STICKY },
];
const BOARD_ORDER = ['broken', 'same', 'sticky'];
const CARD_X = [20, 240, 460];
const CARD_W = 200;
const CARD = { y: 52, h: 250, cy: 150, scale: 0.86 };
const TROUGH = { x: 20, y: 314, w: 404, h: 178 };
const BOARD = { x: 440, y: 314, w: 220, h: 178 };
/** The one short line each paragraph ends on, in the header. */
const BEAT_CHIPS = {
  [S_BREAK]: { text: 'loses its pocket', col: 'bad' },
  [S_SAME]: { text: 'most swaps are this', col: 'labelMuted' },
  [S_STICKY]: { text: 'fails in numbers', col: 'warning' },
  [S_WHERE]: { text: 'same bead, different place', col: 'accent' },
  [S_NAILS]: { text: 'one bead, three outcomes', col: 's1' },
};

export class FoldItGridSceneSwapLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: every refold and chain is inside busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static ARIA_LABEL =
    'Three cards, one per outcome of swapping a single bead. A buried oily bead swapped for a plus: the fold comes ' +
    'apart, the pocket is lost and the protein does nothing. A surface polar bead swapped ' +
    'for a different polar bead: the same fold, the surface still wet, the pocket still fits - most swaps are like ' +
    'this. A surface minus bead swapped for an oily one: the fold holds and the pocket works, but the protein has ' +
    'grown a sticky patch, and in a trough of copies those patches find each other and the copies chain into stiff ' +
    'rods. So one bead can break the fold, do nothing, or make a working protein sticky, and what decides it is ' +
    'where in the fold that bead sits.';

  static CONTROLS = [
    {
      type: 'select', id: 'to', label: 'In the picked place, swap for a:',
      options: CLS_ORDER.map((k) => ({ value: k, label: CLS[k].label })),
    },
    { type: 'button', id: 'replay', label: 'Run all three' },
  ];

  constructor(container, config) {
    super(container, config);
    this._folds = CASES.map(() => new ProteinFold());
    this._cls = CASES.map((q) => q.to);
    this._picked = 2;
    this._chain = 0;
    this._chainBusy = false;
    this._done = false;
  }

  async setup() {
    // super.setup() enters the first beat, which sets up the cards and the
    // crowd; only the values it reads have to be in place first
    await super.setup();
    this._cls = CASES.map((q) => q.to);
    this._picked = 2;
    this._chainBusy = false;
    this._done = false;
  }

  lensRows() { return []; }

  // -- controls ---------------------------------------------------------------------------

  isControlHidden() { return this.stage === S_THREE; }
  isControlDisabled() { return this._moving(); }
  getControlValue(id) { return id === 'to' ? this._cls[this._picked] : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'to') this._pick(this._picked, String(value));
    else if (id === 'replay') this._runAll();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_THREE) return;
    const i = CARD_X.findIndex(
      (x) => p.x >= x && p.x <= x + CARD_W && p.y >= CARD.y && p.y <= CARD.y + CARD.h,
    );
    if (i >= 0) this._pick(i, this._cls[i]);
  }

  // -- beats ------------------------------------------------------------------------------

  enter(stage) {
    this._done = false;
    // The chain of copies starts empty on every beat and is grown by update(),
    // so a beat shows the same frame whether the learner arrived at it directly
    // or watched the chain form on an earlier one. The tableau beat overrides
    // this below: there the copies are meant to be standing already.
    this._chain = 0;
    this._chainBusy = false;
    if (stage === S_WHERE) {
      // one class in all three places at once: the position alone decides
      const cls = this._cls[this._picked];
      this._cls = [cls, cls, cls];
      this._picked = 1;
      this._runAll();
    } else if (stage === S_NAILS) {
      this._cls = CASES.map((q) => q.to);
      this._picked = 2;
      this._runAll();
    } else if (stage > S_THREE) {
      const i = CASES.findIndex((q) => q.lit === stage);
      this._picked = i < 0 ? 2 : i;
      this._run(this._picked);
    } else {
      // the tableau: every card shows its own case, and the crowd already stands
      // as it will stand, so nothing is "discovered" on the opening beat
      this._folds.forEach((f) => f.reset());
      this._runAll();
      this._chain = this._verdict(this._picked) === 'sticky' ? 1 : 0;
      this._chainBusy = false;
    }
    this.requestUiUpdate?.();
  }

  _pick(i, cls) {
    this._picked = i;
    this._cls[i] = cls;
    this._run(i);
  }

  _run(i) {
    this._folds[i].reset();
    this._folds[i].apply(CASES[i].site, this._cls[i]);
    this._done = false;
  }

  _runAll() {
    this._folds.forEach((f, i) => this._run(i));
  }

  _verdict(i) {
    return ProteinFold.judge(CASES[i].site, this._cls[i]);
  }

  /** Six copies of the picked case: that is what the trough is showing. */
  _fates() {
    return [0, 1, 2, 3, 4, 5].map(() => this._verdict(this._picked));
  }

  _moving() {
    return this._folds.some((f) => f.busy) || this._chainBusy;
  }

  update(d) {
    for (const f of this._folds) f.step(d);
    const target = this._verdict(this._picked) === 'sticky' ? 1 : 0;
    if (this._chain !== target) {
      this._chain = Math.max(0, Math.min(1, this._chain + (target ? d / 1.6 : -d)));
      this._chainBusy = true;
    } else if (this._chainBusy) {
      this._chainBusy = false;
      if (target === 1 && !this._done) {
        this._done = true;
        this.celebrate(TROUGH.x + TROUGH.w / 2, 403, 26);
      }
    }
  }

  busy() { return this._moving(); }

  // -- the frame -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 20, 660, 496);
    // the first frame, before the host says which beat: panels only, no chips
    const silent = this.clock <= 0;
    if (!silent) {
      pill(ctx, c, 'three places', 16, 30, { bg: c.s1, size: 14, align: 'left' });
      pill(ctx, c, `swapped for: ${CLS[this._cls[this._picked]].label}`, 664, 30,
        { bg: c.s2, size: 14, align: 'right' });
      const beat = BEAT_CHIPS[this.stage];
      if (beat) {
        const q = popAt(this.age, 0.3);
        if (q) pill(ctx, c, beat.text, 340, 30, { bg: c[beat.col], size: 14, ...q });
      }
    }
    for (let i = 0; i < 3; i++) this._drawCard(ctx, c, t, i, silent);
    this._drawTrough(ctx, c, t, silent);
    this._drawBoard(ctx, c, silent);
  }

  _drawCard(ctx, c, t, i, silent) {
    const x = CARD_X[i];
    const verdict = this._verdict(i);
    const oc = OUTCOMES[verdict];
    const lit = this.stage === S_WHERE || this.stage === S_NAILS || this._picked === i;
    drawCard(ctx, c, x, CARD.y, CARD_W, CARD.h);
    if (lit) {
      rr(ctx, x + 3, CARD.y + 3, CARD_W - 6, CARD.h - 6, 9);
      ctx.strokeStyle = c[oc.col];
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.save();
    rr(ctx, x + 8, CARD.y + 8, CARD_W - 16, 172, 8);
    ctx.clip();
    ctx.fillStyle = mix(c.bgSurface, c.water, lit ? 0.16 : 0.08);
    ctx.fillRect(x + 8, CARD.y + 8, CARD_W - 16, 172);
    drawFold(ctx, c, {
      x: x + CARD_W / 2, y: CARD.cy, scale: CARD.scale, fold: this._folds[i], t,
      sel: this._folds[i].busy ? -1 : siteById(CASES[i].site).idx,
    });
    drawPocket(ctx, c, {
      x: x + CARD_W / 2, y: CARD.cy, s: CARD.scale, t, eject: this._folds[i].eject,
      k: this._folds[i].k, fits: verdict !== 'broken',
    });
    ctx.restore();
    if (silent) return;
    pill(ctx, c, `${siteById(CASES[i].site).where} \u2192 ${CLS[this._cls[i]].label}`, x + CARD_W / 2, CARD.y + 206,
      { bg: c.s2, size: 14 });
    pill(ctx, c, oc.chip, x + CARD_W / 2, CARD.y + 230, { bg: c[oc.col], size: this.stage === S_NAILS ? 16 : 15 });
  }

  _drawTrough(ctx, c, t, silent) {
    drawTrough(ctx, c, { box: TROUGH, t, k: this._chain, fates: this._fates(), silent });
    if (silent) return;
    const verdict = this._verdict(this._picked);
    const text = verdict === 'sticky' ? 'one rod' : verdict === 'broken' ? 'no grip' : 'no rods';
    pill(ctx, c, text, TROUGH.x + TROUGH.w - 16, TROUGH.y + 22,
      { bg: verdict === 'sticky' ? c.warning : c.labelMuted, size: 14, align: 'right' });
  }

  /** How the three places answer, whatever class is in the picked one. */
  _drawBoard(ctx, c, silent) {
    drawCard(ctx, c, BOARD.x, BOARD.y, BOARD.w, BOARD.h);
    if (silent) return;
    pill(ctx, c, 'the three places', BOARD.x + 16, BOARD.y + 22, { bg: c.accent, size: 14, align: 'left' });
    const counts = { broken: 0, same: 0, sticky: 0 };
    for (let i = 0; i < 3; i++) counts[this._verdict(i)]++;
    BOARD_ORDER.forEach((id, i) => {
      const oc = OUTCOMES[id];
      const n = counts[id];
      const y = BOARD.y + 64 + i * 38;
      if (!n) {
        ctx.fillStyle = c.labelMuted;
        ctx.font = font(c, 800, 14);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${oc.short}: 0`, BOARD.x + 44, y + 1);
        return;
      }
      pill(ctx, c, `${oc.short}: ${n}`, BOARD.x + 44, y, { bg: c[oc.col], size: 14, align: 'left' });
      drawMark(ctx, c, BOARD.x + 26, y, 0.8, id === 'broken' ? 'cross' : 'tick', c[oc.col]);
    });
  }
}
