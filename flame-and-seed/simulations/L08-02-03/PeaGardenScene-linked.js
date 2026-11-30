/**
 * PeaGardenScene-linked - blk-l08-02-03-s06 (what-if). Kabir's rule: a TtRr
 * hands its two factors on together, always, so it can only give TR or tr, and
 * the square is two by two instead of four by four.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the two factors roped together on one plant, and the question the
 *             learner has to answer before the dial unlocks.
 *   1 run   - the dial. Rule OFF is Mendel's garden: four gametes, sixteen
 *             boxes, nine to three to three to one, every mark a tick. Rule ON
 *             ties the factors: two gametes, four boxes, three tall round to
 *             one short wrinkled, no tall wrinkled and no short round at all,
 *             marked against Mendel's counts and wrong.
 *   2 nails - the result stays up, one chip for the rule and one for what the
 *             counts do instead. The dial stays live.
 *
 * Canvas: the rope going taut or slack, boxes arriving, plants standing in a
 * bed. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  KINDS, SQUARE, SQUARE_COUNTS, BoxFill, buildSquare, countKinds, kindCol, fadeIn,
  drawGarden, drawBed, drawPeaPlant, drawPunnett, drawTallyCard, drawRope, drawMark,
} from './PeaGardenKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/** Kabir's world: a TtRr that can only hand on TR or tr. */
const LINKED_GAMETES = ['TR', 'tr'];
const LINKED_SQUARE = buildSquare(LINKED_GAMETES);
// TR x TR, TR x tr and tr x TR are all tall round; tr x tr is the only short
// wrinkled. So 3 : 0 : 0 : 1, and only the rarest class matches Mendel.
const LINKED_COUNTS = countKinds(LINKED_SQUARE);

// Three columns above one full-width record:
//   x  20.. 300   Kabir's rule: the roped plant and the gametes it hands on
//   x 316.. 530   the square - 4x4 with his rule off, 2x2 with it on
//   x 546.. 664   Kabir himself, and the kinds the world can make
//   y 372.. 504   the record card, four columns of 156
const SQ = { x0: 316, y0: 90, cell: 46, cellSmall: 74 };
const CARD = { x: 18, y: 356, w: 646, h: 148 };
const BED = { x0: 456, x1: 664, soil: 316, bottom: 352 };
const RULE = { x: 160, y: 236 };
const KABIR = { x: 622, y: 92, s: 0.44 };

export class PeaGardenSceneLinked extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir says a TtRr hands its two factors on together, so it can only give TR or tr. Ask first what ratio two ' +
    'such plants would give. With his rule off the square is four by four: TR, Tr, tR and tr in sixteen boxes, nine ' +
    'to three to three to one. With his rule on the square is two by two: TR by TR, TR by tr and tr by TR are all ' +
    'tall round, and tr by tr is short wrinkled. That is three tall round to one short wrinkled, with no tall ' +
    'wrinkled and no short round at all, which does not match what Mendel counted.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's rule: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's rule: ON", inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._fill = new BoxFill(4);
    this._cheered = false;
    this._verdictAt = -1;
  }

  enter(stage) {
    this._fill.start();
    if (stage === S_SETUP) { this._dialled = false; this._cheered = false; this._verdictAt = -1; }
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._fill.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._fill.start();
      this._verdictAt = -1;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._fill.step(d) === 'done') {
      this.requestUiUpdate?.();
      if (this.stage === S_RUN && this.mode === 'on' && !this._cheered) {
        this._cheered = true;
        this._verdictAt = 0;
        this.celebrate(SQ.x0 + 106, SQ.y0 + 106, 26);
      }
    }
    if (this._verdictAt >= 0) this._verdictAt += d;
  }

  busy() { return this._fill.busy; }

  draw(ctx, c, t) {
    drawGarden(ctx, c, t, { ground: false });
    const on = this.mode === 'on';
    const gametes = on ? LINKED_GAMETES : ['TR', 'Tr', 'tR', 'tr'];
    const cells = on ? LINKED_SQUARE : SQUARE;
    const world = on ? LINKED_COUNTS : SQUARE_COUNTS;

    this._drawRule(ctx, c, t, on, gametes);
    this._drawSquare(ctx, c, cells, gametes, on);
    this._drawBed(ctx, c, t, on);

    // -- the record, marked against Mendel's counts ----------------------------
    const judged = this.stage >= S_RUN && this._fill.lit(cells.length - 1) >= 1;
    drawTallyCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, {
      title: on ? "Kabir's counts" : "Mendel's counts",
      run: judged ? world : null,
      square: judged ? SQUARE_COUNTS : null,
      marks: judged ? world.map((v, k) => v === SQUARE_COUNTS[k]) : null,
      footLine: judged ? (on ? 'wrong: not 9:3:3:1' : 'right: 9:3:3:1') : null,
      footLineAge: judged ? this._verdictAt : null,
      footLineCol: on ? c.bad : c.good,
      foot: this.stage === S_NAILS ? (on ? 'no tall wrinkled, no short round' : 'four gametes, sixteen boxes') : null,
      footCol: on ? c.warning : c.s5,
    });

    this._drawBeatChips(ctx, c, t, on);
  }

  /** Kabir's plant, the rope on it, and the gametes it can hand on. */
  _drawRule(ctx, c, t, on, gametes) {
    const x = RULE.x;
    pill(ctx, c, "one TtRr", x, 78, { bg: c.s3, size: 15 });
    if (on) {
      pill(ctx, c, 'T and R tied together', x, 106, { bg: c.warning, size: 15 });
      drawRope(ctx, c, x - 52, 128, x + 52, 128, { sag: 8 });
    } else {
      pill(ctx, c, 'T and R travel apart', x, 114, { bg: c.good, size: 15 });
    }
    drawPeaPlant(ctx, c, x, RULE.y, 76, 0, { t, ph: 0.5, grow: 1 });
    pill(ctx, c, 'TtRr', x, RULE.y + 18, { bg: kindCol(c, 0), size: 15 });
    pill(ctx, c, 'hands on', x, 276, { bg: c.labelMuted, size: 14 });
    // the gametes in one row, whatever their number, on the same pitch
    const pitch = gametes.length > 2 ? 46 : 62;
    const x0 = x - ((gametes.length - 1) * pitch) / 2;
    for (let i = 0; i < gametes.length; i++) {
      const p = fadeIn(this._fill.lit(i), 0);
      pill(ctx, c, gametes[i], x0 + i * pitch, 312, { bg: c.s5, size: 18, display: true, ...(p || {}) });
    }
    pill(ctx, c, gametes.length > 2 ? 'four, every quarter' : 'only two, ever', x, 344,
      { bg: c.labelMuted, size: 14 });
  }

  _drawSquare(ctx, c, cells, gametes, on) {
    // His world has four boxes where Mendel's has sixteen, so the 2x2 grows to
    // fill the same footprint: the learner sees the same square, thinned out.
    const x0 = on ? SQ.x0 + 5 : SQ.x0;
    const y0 = on ? SQ.y0 + 8 : SQ.y0;
    drawPunnett(ctx, c, {
      x0, y0, cell: on ? SQ.cellSmall : SQ.cell, cells, gametes, lit: (i) => this._fill.lit(i),
    });
    const p = on && this._verdictAt >= 0 ? fadeIn(this._verdictAt, 0.25) : null;
    pill(ctx, c, on ? '4 boxes, not 16' : '16 boxes', SQ.x0 + 107, SQ.y0 - 22,
      { bg: on ? c.warning : c.s5, size: 15, ...(p || {}) });
  }

  /**
   * The bed: the four kinds, in a row, on every beat. With his rule on, the two
   * his rule can never make stay in the bed but greyed and crossed, so the gap
   * is shown rather than described.
   */
  _drawBed(ctx, c, t, on) {
    const pitch = (BED.x1 - BED.x0 - 40) / 4;
    drawBed(ctx, c, BED.x0, BED.x1, BED.soil, BED.bottom);
    for (let k = 0; k < 4; k++) {
      const miss = on && (k === 1 || k === 2);
      const x = BED.x0 + 20 + pitch * (k + 0.5);
      const g = popAt(this._fill.lit(k), 0);
      ctx.save();
      if (miss) ctx.globalAlpha *= 0.26;
      drawPeaPlant(ctx, c, x, BED.soil, 32, k, { t, ph: k * 1.1, grow: g ? g.scale : 0 });
      ctx.restore();
      if (miss) drawMark(ctx, c, x + 15, BED.soil - 26, false, 8);
    }
    if (!on) pill(ctx, c, 'all four kinds', (BED.x0 + BED.x1) / 2, BED.soil - 52, { bg: c.s3, size: 14 });
  }

  _drawBeatChips(ctx, c, t, on) {
    const x = SQ.x0 + 107;
    // The chips ride the empty band under the header, not the square's own
    // column: at the soil line they lay the bed bar and the first plant flat.
    const y = 36;
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, on ? (this.stage === S_NAILS ? 'oops' : 'proud') : 'think', t);
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: what ratio now?', x, y, { bg: c.warning, size: 16 });
      return;
    }
    if (this.stage === S_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', x, y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      pill(ctx, c, on ? 'two gametes, not four' : 'four gametes, every quarter', x, y,
        { bg: on ? c.warning : c.good, size: 15 });
      return;
    }
    const chips = on
      ? [['same chromosome: bent', c.warning], ['different chromosomes: 9:3:3:1', c.good]]
      : [['each pair sorts on its own', c.good], ['why? coming up', c.s5]];
    // Two chips, one row: a second row here would land on the square's own
    // "16 boxes" chip, and these are too wide to stack in the gap beside the bed.
    const ws = chips.map((ch) => this._chipW(ctx, c, ch[0], 15) + 14);
    let left = 342 - (ws[0] + ws[1]) / 2;
    for (let i = 0; i < chips.length; i++) {
      const p = fadeIn(this.age, 0.3 + i * 0.4);
      // pill() centres on the x it is given, so walk the row by its left edges
      if (p) pill(ctx, c, chips[i][0], left + ws[i] / 2, y, { bg: chips[i][1], size: 15, ...p });
      left += ws[i];
    }
  }

  /** The width pill() will give a chip of this text at this size. */
  _chipW(ctx, c, text, size) {
    ctx.save();
    ctx.font = font(c, 800, size);
    const w = ctx.measureText(text).width + 24;
    ctx.restore();
    return w;
  }
}
