/**
 * GeneCircuitScene-stuck-labelled - blk-l06-06-05-s04 (explain). The slide in
 * three pictures, one per paragraph: the tape is far larger than the part of it
 * a cell uses, and copying all of it costs the whole till; a switch that cannot
 * feel its signal is stuck shut while the gene itself stays intact; and the
 * bold line, in three short chips over both pictures at once.
 *
 * Beats (the slide's three paragraphs, splitSteps() counts 3):
 *   0 Size   - the genome map with six of its seven groups wound tight and the
 *              till with 36 of its 42 coins left. Tap a group to open it: the
 *              till falls by 6 a group, and the seventh empties it to nothing.
 *              That is the paragraph: most genes are off, and copying all of
 *              them is not affordable.
 *   1 Flip   - the same second pocket from the earlier lessons, whole and then
 *              without a keyhole. Each beat opens on the bath already played
 *              out, so the dial is free the moment the learner arrives. Whole:
 *              a lactose fits, the fold bends, the gene switches on and three
 *              cutters are made. Without: lactose bumps into the plate, the
 *              gene stays shut in a full bath, and no cutter is made. The mark
 *              on the gene does not move either way.
 *   2 Line   - the bold line in three chips that land one after another, over
 *              the map with one cell type on, the stuck switch, and the till
 *              with 30 of its 42 coins still in it. "Replay both" sets the
 *              whole beat off again.
 *
 * Canvas: the groups unwind under the tap, the coins leave the till, and the
 * fold bends or does not. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  REG_N, N_TYPED, GENES_PER, GENE_N, COINS0, CELL_COST, LA, REAL_GENES,
  drawPlantCell, wrongLumps, makeMotes, driftMotes, drawLacMotes, drawMiniSwitch,
  drawWall, pill, popAt, drawCard, rr, mix, mark, font, drawCoin, DOT,
  drawRegion, drawRail, drawTapeLabels, drawCopyist,
  drawTape, drawMessage, drawWriteLink, drawRepressor, drawRoadblock, drawBath, driftDots,
  LacRun, LACY, REP, SITE_X, PROMOTER_X, HOUR_X,
} from './SabotageKit.js';

const S_SIZE = 0, S_FLIP = 1, S_LINE = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SIZE, dwellMs: null }],
  [{ idx: S_FLIP, dwellMs: null }],
  [{ idx: S_LINE, dwellMs: null }],
];

/** The map on its rail, the same furniture yesterday's lesson used. */
const MAP = { copyY: 92, tape: { x: 28, y: 118, w: 624, h: 80 }, rail: 206, labels: 232 };
/** The rest of the size beat: the cell, the tape it uses, and the till. */
const CELL = { x: 100, y: 356, r: 48 };
const USE_CARD = { x: 188, y: 296, w: 220, h: 132 };
const TILL_CARD = { x: 420, y: 296, w: 244, h: 180 };
/** The bold line's own beat: a small switch and a small cell above three chips. */
const LINE_SW = { x: 24, y: 262, w: 300, h: 92 };
const LINE_CELL = { x: 520, y: 310, r: 44 };
/** The milk sugar drifting along the top of LacKit's bath. */
const MOTE_BOX = { x: LACY.lane.x0, y: LACY.lane.y0, w: LACY.lane.x1 - LACY.lane.x0, h: LACY.lane.y1 - LACY.lane.y0 };
const UNWIND_S = 0.55;
/**
 * What the cell is, in the slide's own words. Six cell types, and housekeeping
 * is the seventh region but not a cell type: it is loose and has its own factor
 * in every cell, so it never counts towards which cell this one is.
 */
const TYPED_LABEL = [
  'no cell type yet', 'one cell type', 'two cell types', 'three cell types',
  'four cell types', 'five cell types', 'six cell types',
];

export class GeneCircuitSceneStuckLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;          // the stub gives no Lens card
  static ARIA_LABEL =
    'The genome map with seven groups of genes, six of them wound tight, and a till of 42 coins. Tap a group to open '
    + 'it: the till falls by 6 a group, so housekeeping and one group cost 12 and leave 30, and opening all seven '
    + 'empties it. Most genes are off, and copying the whole tape is not affordable. Then the second pocket on the '
    + 'repressor: whole, a lactose fits it, the fold bends and the gene switches on and cutters are made; without a '
    + 'keyhole, the lactose bumps off and the gene stays shut in a bath full of milk sugar, although the gene itself is '
    + 'unchanged. All genes on is bankruptcy, a switch that cannot flip is a recipe the cell can never open, and a '
    + 'genome is recipes and switches.';

  static CONTROLS = [
    { type: 'button', id: 'whole', label: 'Second pocket: whole', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'gone', label: 'Second pocket: no keyhole', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Replay both' },
  ];

  constructor(container, config) {
    super(container, config);
    this._on = [0, 0, 0, 0, 0, 0, 1];   // housekeeping, and whatever the learner opens
    this._vis = this._on.slice();        // the chromatin, easing toward _on
    this._lac = new LacRun();
    this.dots = { bath: makeMotes(8, MOTE_BOX, 61) };
    this._t = 0;
    this._cheered = false;
    this.mode = 'whole';
  }

  get _broken() { return this.mode === 'gone'; }
  get _onCount() { return this._on.reduce((a, v) => a + v, 0); }
  /** The six cell-type regions, in the map's order, each on or off. */
  get _typed() { return this._on.slice(0, N_TYPED); }
  /** How many cell types are on, which is not how many groups are. */
  get _typedOn() { return this._typed.filter(Boolean).length; }

  // -- beats ----------------------------------------------------------------------

  enter(stage) {
    this._cheered = false;
    this._t = 0;
    // the drifting milk sugar is decoration and holds no count, so a beat may
    // start it from the same place every time. Left to drift across beats, a
    // learner who sat on an earlier beat would arrive here with it spread
    // differently from one who opened straight onto it.
    this.dots = { bath: makeMotes(8, MOTE_BOX, 61) };
    if (stage === S_SIZE) {
      this._on = [0, 0, 0, 0, 0, 0, 1];
      this._vis = this._on.slice();
      this.mode = 'whole';
      this._lac.reset({ placed: true, lactose: true, broken: false, span: 5 });
      return;
    }
    this._on = stage === S_LINE ? [1, 0, 0, 0, 0, 0, 1] : [0, 0, 0, 0, 0, 0, 1];
    this._vis = this._on.slice();
    this.mode = stage === S_LINE ? 'gone' : 'whole';
    this._settle();
    this.requestUiUpdate?.();
  }

  /**
   * Play one whole bath out at once and leave the result on the glass. Both of
   * these beats open on the switch having answered, so the control bar is free
   * the moment the learner arrives: a dial that is greyed out for five seconds
   * with no reason on screen is worse than a result they can read at once.
   */
  _settle() {
    this._lac.reset({ placed: true, lactose: true, broken: this._broken, span: 5 });
    this._lac.run();
    let guard = 0;
    while (this._lac.running && guard++ < 600) this._lac.step(1 / 60);
    this._lac.step(0);
    this._t = 5;
  }

  // -- controls ---------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SIZE; }
  isControlDisabled(id) { return id !== 'again' && this._lac.busy; }
  getControlValue() { return this.mode; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    // the host grants its own 8 s on a control change; this one keeps the run
    // alive when the scene is driven directly (a preview harness, a test)
    this.animateFor();
    if (id === 'whole' || id === 'gone') {
      this.mode = id;
      this._lac.reset({ placed: true, lactose: true, broken: this._broken, span: 5 });
      this._lac.run();
      this._t = 0;
      this._cheered = false;
    } else if (id === 'again') {
      this._on = [1, 0, 0, 0, 0, 0, 1];
      this._vis = this._on.slice();
      this.mode = 'gone';
      this._lac.reset({ placed: true, lactose: true, broken: true, span: 5 });
      this._lac.run();
      this._t = 0;
      this._cheered = false;
    }
    this.requestUiUpdate?.();
  }

  // -- taps: a group on the tape, or the repressor itself --------------------------------

  pointerUp(p) {
    if (this.stage === S_FLIP) {
      // a tap on the repressor is a tap on its second pocket
      if (Math.hypot(p.x - SITE_X, p.y - REP.y) < 54) {
        this.onControlChange(this._broken ? 'whole' : 'gone');
      }
      return;
    }
    if (this.stage !== S_SIZE) return;
    const T = MAP.tape;
    if (p.y < T.y - 10 || p.y > T.y + T.h + 10) return;
    const k = Math.floor(((p.x - T.x) / T.w) * REG_N);
    if (k < 0 || k >= REG_N) return;
    this._on[k] = this._on[k] ? 0 : 1;
    this.requestUiUpdate?.();
  }

  // -- the clock -------------------------------------------------------------------------

  update(d) {
    for (let k = 0; k < REG_N; k++) {
      const diff = this._on[k] - this._vis[k];
      if (Math.abs(diff) > 0.002) this._vis[k] += Math.sign(diff) * Math.min(d / UNWIND_S, Math.abs(diff));
      else this._vis[k] = this._on[k];
    }
    driftMotes(this.dots.bath, d, this.clock, MOTE_BOX);
    this._lac.step(d);
    driftDots(this._lac, d, this.clock);
    if (this._lac.busy) this._t += d;
    if (!this._cheered && this._t > 2.4 && this.stage === S_LINE) {
      this._cheered = true;
      this.celebrate(SITE_X, 190, 24);
    }
  }

  busy() {
    if (this._lac.busy) return true;
    for (let k = 0; k < REG_N; k++) if (Math.abs(this._on[k] - this._vis[k]) > 0.002) return true;
    return false;
  }

  // -- the frame -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_FLIP) this._flipBeat(ctx, c, t);
    else if (this.stage === S_LINE) { this._map(ctx, c, t); this._lineBeat(ctx, c, t); }
    else this._sizeBeat(ctx, c, t);
    this._chips(ctx, c, t);
  }

  /** The map on its rail, with the copyist riding whichever group is open. */
  _map(ctx, c, t) {
    const T = MAP.tape;
    drawRail(ctx, c, MAP.rail);
    pill(ctx, c, 'one tape, one cell', 20, 56, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, `${GENE_N} genes ${DOT} ${REG_N} groups`, 660, 56, { bg: c.s8, size: 14, align: 'right' });
    const factors = this._on.map((v) => (v ? 1 : 0));
    for (let k = 0; k < REG_N; k++) {
      drawRegion(ctx, c, k, { loose: this._vis, factors, t, tape: T });
    }
    let last = -1;
    for (let k = 0; k < REG_N; k++) if (this._vis[k] > 0.5) last = k;
    if (last >= 0) {
      drawCopyist(ctx, c, T.x + (last + 0.5) * (T.w / REG_N), MAP.copyY, 19, t, {
        col: c.s8, working: this._onCount > 0 ? 1 : 0, grip: 0.9, spin: t * 7, mood: 'happy',
      });
    }
    drawTapeLabels(ctx, c, { loose: this._vis }, MAP.labels, t);
  }

  /** Beat 0: the map, the cell, the part of the tape it uses, and the till. */
  _sizeBeat(ctx, c, t) {
    const on = this._onCount;
    const typed = this._typedOn;
    const coins = Math.max(0, COINS0 - CELL_COST * on);
    this._map(ctx, c, t);

    // the cell, and which of the six types it is. The nucleus lights the cell
    // types the learner actually opened: a cell type is the set that is on, so
    // counting them from the top of the list would show a different cell from
    // the map directly above it.
    drawPlantCell(ctx, c, CELL.x, CELL.y, CELL.r, t, {
      col: c.s3, chew: 0, cuts: 0, mood: typed > 1 ? 'strain' : 'ok',
      patches: this._typed.map((v) => !!v),
      lumps: wrongLumps({ regionsOn: typed }),
    });
    pill(ctx, c, TYPED_LABEL[typed],
      CELL.x, CELL.y + CELL.r + 24, { bg: typed === 1 ? c.good : c.warning, size: 15 });
    if (this.stage === S_SIZE) {
      const q = popAt(this.age, 0.3);
      if (q) {
        // centred on the canvas, not on the cell: the chip carries a whole
        // sentence's worth of digits and would hang off the left edge there
        pill(ctx, c, `a real cell: ${REAL_GENES}`, 340, CELL.y + CELL.r + 100, {
          bg: c.bgSurface, ink: c.labelMuted, size: 14, ...q,
        });
      }
    }

    // how much of the tape this cell is using
    const U = USE_CARD;
    const used = on * GENES_PER;
    drawCard(ctx, c, U.x, U.y, U.w, U.h);
    pill(ctx, c, 'the tape', U.x + 14, U.y + 20, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, `${GENE_N} genes`, U.x + U.w - 14, U.y + 20, { bg: c.s8, size: 14, align: 'right' });
    rr(ctx, U.x + 16, U.y + 46, U.w - 32, 20, 10);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4); ctx.fill();
    if (used > 0) {
      const w = Math.max(22, (U.w - 32) * (used / GENE_N));
      rr(ctx, U.x + 16, U.y + 46, w, 20, 10);
      ctx.fillStyle = on <= 2 ? c.good : c.warning; ctx.fill();
    }
    pill(ctx, c, `in use: ${used} of ${GENE_N}`, U.x + U.w / 2, U.y + 84, {
      bg: c.bgSurface, ink: c.labelMuted, size: 14,
    });
    pill(ctx, c, on <= 2 ? 'most of it off' : 'copying it all', U.x + U.w / 2, U.y + 112, {
      bg: on <= 2 ? c.good : c.warning, size: 15,
    });

    // the till, and whether all of this is affordable
    const B = TILL_CARD;
    drawCard(ctx, c, B.x, B.y, B.w, B.h);
    pill(ctx, c, 'the till', B.x + 14, B.y + 20, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, `${CELL_COST} a group`, B.x + B.w - 14, B.y + 20, {
      bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right',
    });
    ctx.save();
    ctx.font = font(c, 800, 30, true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = coins > 0 ? c.label : c.bad;
    ctx.fillText(String(coins), B.x + B.w / 2, B.y + 52);
    ctx.restore();
    pill(ctx, c, 'coins left', B.x + B.w / 2, B.y + 80, { bg: c.bgSurface, ink: c.labelMuted, size: 14 });
    for (let i = 0; i < 8; i++) {
      const col = i % 4, row = Math.floor(i / 4);
      drawCoin(ctx, c, B.x + 52 + col * 40, B.y + 110 + row * 26, 11, i * CELL_COST >= coins);
    }
    pill(ctx, c, coins > 0 ? 'affordable' : 'nothing left', B.x + B.w / 2, B.y + B.h - 20, {
      bg: coins > 0 ? c.good : c.bad, size: 15,
    });

  }

  /**
   * The bold line's own beat: the map at the top, the stuck switch and the
   * one-cell-type cell in the middle, and the slide's own line landing as three
   * chips along the bottom.
   */
  _lineBeat(ctx, c, t) {
    const lac = this._lac;
    const sw = LINE_SW;
    ctx.save();
    rr(ctx, sw.x - 6, sw.y - 4, sw.w + 12, sw.h + 8, 9);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.1);
    ctx.fill();
    ctx.clip();
    drawMiniSwitch(ctx, c, sw, {
      broken: this._broken, lactose: true, grip: lac.grip, docked: lac.docked,
      dots: this.dots.bath, t, r: 17, mood: this._broken ? 'x' : lac.open ? 'happy' : 'strain',
    });
    ctx.restore();
    pill(ctx, c, this._broken ? 'the switch is stuck' : 'the switch answers', sw.x + sw.w / 2, sw.y + sw.h + 24, {
      bg: this._broken ? c.bad : c.good, size: 15,
    });
    drawPlantCell(ctx, c, LINE_CELL.x, LINE_CELL.y, LINE_CELL.r, t, {
      col: c.s3, chew: 0, cuts: 0, mood: 'ok',
      patches: this._typed.map((v) => !!v), lumps: wrongLumps({ regionsOn: this._typedOn }),
    });
    pill(ctx, c, TYPED_LABEL[this._typedOn], LINE_CELL.x, LINE_CELL.y + LINE_CELL.r + 22, {
      bg: c.good, size: 15,
    });
    pill(ctx, c, `${COINS0 - CELL_COST * this._onCount} of ${COINS0} coins left`, LINE_CELL.x, LINE_CELL.y + LINE_CELL.r + 52, {
      bg: c.bgSurface, ink: c.labelMuted, size: 14,
    });

    const line = [
      { text: 'all genes on: bankruptcy', col: c.bad, at: 0.15 },
      { text: 'a switch that cannot flip', col: c.warning, at: 0.95 },
      { text: 'a genome is recipes and switches', col: c.accent, at: 1.75 },
    ];
    let px = 16, row = 0;
    for (const it of line) {
      const q = popAt(this.age, it.at);
      if (!q) continue;
      const p = pill(ctx, c, it.text, px, row === 0 ? 440 : 488, { bg: it.col, size: 15, align: 'left', ...q });
      px += p.w + 12;
      if (px > 430) { px = 16; row = 1; }
    }
  }

  /** Beat 1: the second pocket, whole and without a keyhole, in LacKit's own bath. */
  _flipBeat(ctx, c, t) {
    const lac = this._lac;
    const broken = this._broken;
    drawBath(ctx, c);
    drawTape(ctx, c, { tags: true, marked: true });
    drawLacMotes(ctx, c, lac);
    if (lac.t > 0 || lac.n > 0) drawMessage(ctx, c, lac.n);
    else pill(ctx, c, 'one message', (PROMOTER_X + 480) / 2, LACY.msgY, {
      bg: c.bgSurface, ink: c.labelMuted, size: 15,
    });
    // the lactose that will not fit is drawn off the scene clock, so it is
    // decoration: it freezes with everything else when the bath comes to rest
    const hit = broken && lac.lactose ? 0.5 + 0.5 * Math.sin(t * 2.4) : 0;
    drawRepressor(ctx, c, SITE_X, REP.y, REP.r, t, {
      grip: lac.grip, bend: lac.fill, docked: lac.docked, broken, hit,
      mood: broken ? 'x' : lac.grip > 0.5 ? 'hold' : 'happy', col: c.s5,
    });
    if (!broken && lac.placed && !lac.open) drawRoadblock(ctx, c);
    drawCopyist(ctx, c, lac.cx, LACY.copyY, LACY.copyR, t, {
      working: lac.phase === 'write' ? 1 : 0, grip: lac.open ? 0.15 : 1,
      mood: !lac.open && lac.running ? 'sad' : null,
    });
    if (lac.phase === 'write') drawWriteLink(ctx, c, lac.cx, Math.min(11, Math.floor(lac.n)));
    if (broken && lac.lactose) {
      mark(ctx, c, SITE_X - REP.r * 0.6 - 34 * hit, REP.y - REP.r * 0.64 - 26 * hit, false, 9);
    }
    this._geneCard(ctx, c);
    this._pockets(ctx, c);
  }

  /** The gene's own card: what it is doing, what it made, and that it never moved. */
  _geneCard(ctx, c) {
    const B = LACY.cardA;
    drawCard(ctx, c, B.x, B.y, B.w, B.h);
    pill(ctx, c, 'the gene', B.x + 14, B.y + 20, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, this._lac.open ? 'on' : 'off', B.x + B.w - 14, B.y + 20, {
      bg: this._lac.open ? c.good : c.bad, size: 15, align: 'right',
    });
    pill(ctx, c, 'enzyme made', B.x + 14, B.y + 56, { bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, `${this._lac.cutters} cutters`, B.x + B.w - 14, B.y + 56, {
      bg: this._lac.cutters > 0 ? c.good : c.bad, size: 15, align: 'right',
    });
    mark(ctx, c, B.x + 24, B.y + 92, true, 11);
    pill(ctx, c, 'the gene is intact', B.x + 46, B.y + 92, { bg: c.good, size: 15, align: 'left' });
  }

  /** The protein card: the two pockets, and what each one is holding. */
  _pockets(ctx, c) {
    const B = LACY.cardB;
    const broken = this._broken;
    drawCard(ctx, c, B.x, B.y, B.w, B.h);
    pill(ctx, c, 'the repressor', B.x + 14, B.y + 20, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, broken ? 'no keyhole' : 'in place', B.x + B.w - 14, B.y + 20, {
      bg: broken ? c.bad : c.good, size: 14, align: 'right',
    });
    const rows = [
      { y: B.y + 52, text: 'DNA pocket', on: this._lac.grip > 0.5, col: c.s5, broken: false },
      { y: B.y + 86, text: 'lactose pocket', on: this._lac.fill > 0.5, col: c.s6, broken },
    ];
    for (const r of rows) {
      const bx = pill(ctx, c, r.text, B.x + 14, r.y, {
        bg: r.on ? r.col : c.bgSurface, ink: r.on ? c.bgDeep : c.labelMuted, size: 15, align: 'left',
      });
      if (r.broken) pill(ctx, c, 'plated over', bx.x0 + bx.w + 10, r.y, { bg: c.bad, size: 14, align: 'left' });
    }
    pill(ctx, c, broken ? 'cannot feel lactose' : 'can feel lactose', B.x + B.w / 2, B.y + 112, {
      bg: broken ? c.bad : c.good, size: 15,
    });
  }

  // -- the chip row ---------------------------------------------------------------------

  _chips(ctx, c, t) {
    const at = LA.chipY;
    const left = this._left(c);
    const lp = pill(ctx, c, left.text, 16, at, { bg: left.col, size: 15, align: 'left' });
    const call = this._callout(c);
    pill(ctx, c, call.text, 16 + lp.w + 14, at, {
      bg: call.col, ink: call.col === c.bgSurface ? c.label : c.bgDeep, size: 15, align: 'left',
      scale: call.pulse ? 1 + 0.05 * Math.sin(t * 5) : 1,
    });
    this._right(ctx, c, t);
  }

  _left(c) {
    if (this.stage === S_FLIP) {
      return this._broken
        ? { text: 'pocket: no keyhole', col: c.bad }
        : { text: 'pocket: whole', col: c.good };
    }
    const on = this._onCount;
    return { text: `${on} of ${REG_N} groups on`, col: on <= 2 ? c.good : c.warning };
  }

  _right(ctx, c, t) {
    if (this.stage === S_FLIP) {
      pill(ctx, c, this._lac.open ? 'gene on' : 'gene off', 664, LA.chipY, {
        bg: this._lac.open ? c.good : c.bad, size: 15, align: 'right',
      });
      return;
    }
    if (this.stage === S_LINE) {
      pill(ctx, c, 'and it must answer', 664, LA.chipY, { bg: c.good, size: 15, align: 'right' });
      return;
    }
    pill(ctx, c, 'tap a group to open it', 664, LA.chipY, {
      bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5),
    });
  }

  _callout(c) {
    if (this.stage === S_FLIP) {
      if (this._lac.busy) {
        return this._broken
          ? { text: 'lactose bumps the plate', col: c.s6, pulse: false }
          : { text: 'a lactose fits the pocket', col: c.s6, pulse: false };
      }
      return this._broken
        ? { text: 'stuck shut in a full bath', col: c.bad, pulse: false }
        : { text: 'the switch answers', col: c.good, pulse: false };
    }
    if (this.stage === S_LINE) return { text: `one hour: ${HOUR_X}x fast`, col: c.s5, pulse: false };
    const on = this._onCount;
    if (on <= 1) return { text: 'housekeeping alone', col: c.warning, pulse: true };
    // two groups is one cell type only while housekeeping is one of them, so
    // the callout counts cell types and leaves the coin count alone
    if (on === 2) return { text: `${TYPED_LABEL[this._typedOn]}, 12 coins`, col: c.good, pulse: true };
    if (on < REG_N) return { text: 'the till is going down', col: c.warning, pulse: true };
    return { text: 'all seven: nothing left', col: c.bad, pulse: false };
  }
}
