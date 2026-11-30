/**
 * BloodGroupScene-labelled - blk-l08-04-03-s04 (explain). The three cases side
 * by side, one panel each, the beat lighting the paragraph it is explaining.
 *
 * Beats (splitSteps() counts 4):
 *   0 Flower - the hybrid has one pigment-enzyme copy, so half the enzyme and
 *              half the pigment: pink. Cross the pinks and one red, two pink,
 *              one white come back, so neither allele hides. Incomplete
 *              dominance, and not blending.
 *   1 Blood  - one gene, three alleles. A adds one sugar, B another, O none.
 *              AB carries both and both show, fully: codominance. ABO, and a
 *              transfusion has to match.
 *   2 Height - one gene, three heights; three genes, seven; a hundred genes
 *              plus food and health, a smooth hill.
 *   3 All    - incomplete dominance, codominance, and most traits being many
 *              genes plus environment.
 *
 * Canvas: the flower opening, the cell's sugars, and three population charts
 * redrawing are the motion; the three panels are the reading order the slide
 * already uses, and the labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, font } from '../shared/StoryKit.js';
import {
  SNAP, BLOOD, Cross, TIMES, drawBench, benchCard, drawSquare, squareLayout,
  drawGamete, drawRedCell, drawDosageBar, drawSugarKey, HeightModel, drawMiniChart,
} from './BloodGroupKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_FLOWER = 0, S_BLOOD = 1, S_HEIGHT = 2, S_ALL = 3;

const COL_W = 208, COL_Y = 66, COL_H = 386;
const COL_X = [16, 240, 464];
const STRIP = { y: 470, y2: 500 };

const TINT = ['s6', 's2', 's3'];
const W_MID = 340;                       // centre of the three panels
const REVEAL_S = 1.5;                    // the replay runs this long
const SUMMARY = [
  ['incomplete dominance', 's6'],
  ['codominance', 's5'],
  ['many genes + environment', 's3'],
];
const MINIS = [
  { genes: 1, chip: '1 gene: 3 heights' },
  { genes: 3, chip: '3 genes: 7 heights' },
  { genes: 100, chip: '100 genes: a hill' },
];

/** The two claims each beat pops under the panels. */
const CLAIMS = [
  ['the hybrid is in between', 'the reds come back whole'],
  ['AB: both sugars show', 'a transfusion must match'],
  ['a hundred genes: a hill', 'childhood counts too'],
  ['incomplete dominance', 'codominance'],
];

/** The width pill() will give a chip, without drawing it: text plus its 24 px. */
function chipW(ctx, c, text, size) {
  ctx.save();
  ctx.font = font(c, 800, size);
  const w = ctx.measureText(text).width + 24;
  ctx.restore();
  return w;
}

export class BloodGroupSceneLabelled extends StoryScene {
  static CONTINUOUS = false;             // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Three cases side by side. Snapdragons: a red crossed with a white gives a pink hybrid with one copy of the ' +
    'pigment enzyme and half the colour, and crossing two pinks gives one red, two pink and one white, so neither ' +
    'allele hides. That is incomplete dominance. Blood group: one gene with three alleles, where A puts one sugar ' +
    'on the red cell surface, B another, and O none, so AA and AO read as group A, BB and BO as group B, OO as ' +
    'group O, and AB carries both sugars and shows both fully, which is codominance. Height: one gene gives three ' +
    'heights, three genes give seven, and a hundred genes plus food and health in childhood give a smooth hill.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Play it again' },
    { type: 'button', id: 'flip', label: 'Flip the box' },
    { type: 'select', id: 'genes', label: 'Height chart:', options: [
      { value: 1, label: '1 gene' }, { value: 3, label: '3 genes' }, { value: 100, label: '100 genes' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._cross = new Cross(SNAP, 'RW', 'RW');
    this._minis = MINIS.map((m) => new HeightModel(m.genes, false));
    // The dropdown has to agree with the third mini-chart, and that chart is the
    // hundred-gene one: 1 here made the control read "1 gene" over a bell.
    this.genes = 100;
    this._reveal = 0;
    this._flip = false;
    this._celebrated = false;
  }

  enter(stage) {
    this._reveal = 0;
    this._cross.set('RW', 'RW').go();
    this._flip = false;
    this.genes = 100;
    this._minis.forEach((m, i) => m.set(MINIS[i].genes, false));
    if (stage === S_ALL && !this._celebrated) {
      this._celebrated = true;
      this.celebrate(W_MID, 250, 40);
    }
    this.requestUiUpdate?.();
  }

  // -- Controls --------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'flip') return this.stage !== S_FLOWER && this.stage !== S_BLOOD;
    if (id === 'genes') return this.stage !== S_HEIGHT;
    return false;
  }

  // Nothing is disabled: the replay is short and idempotent, and greying the
  // whole bar out for 1.5 s after every beat change locks the learner out of
  // the one control the beat is asking them to press.
  getControlValue(id) { return id === 'genes' ? this.genes : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'again') { this._cross.go(); this._reveal = 0; }
    else if (id === 'flip') {
      this._flip = !this._flip;
      this._reveal = 0;
      if (this.stage === S_BLOOD && this._flip && !this._celebrated) {
        this._celebrated = true;
        this.celebrate(COL_X[1] + COL_W / 2, 190, 28);
      }
    } else if (id === 'genes') {
      this.genes = Number(value);
      this._minis[2].set(this.genes, false);
      this._reveal = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Model ------------------------------------------------------------------------

  update(d) {
    this._cross.step(d);
    this._reveal = Math.min(REVEAL_S, this._reveal + d);
  }

  busy() { return this._cross.busy || this._reveal < REVEAL_S; }

  // -- Draw -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t);
    const grow = Math.min(1, this._reveal / REVEAL_S);
    const live = this.stage === S_ALL ? 3 : this.stage;
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.globalAlpha = i === live ? 1 : 0.45;
      benchCard(ctx, c, { x: COL_X[i], y: COL_Y, w: COL_W, h: COL_H }, TINT[i], null);
      if (i === 0) this._panelFlower(ctx, c, t, grow);
      else if (i === 1) this._panelBlood(ctx, c, t, grow);
      else this._panelHeight(ctx, c, t, grow);
      ctx.restore();
    }
    // The active panel gets a bright rim, so the reading order is obvious.
    if (this.stage !== S_ALL) {
      const x0 = COL_X[live];
      rr(ctx, x0 - 3, COL_Y - 3, COL_W + 6, COL_H + 6, 12);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    this._drawClaims(ctx, c, t);
  }

  /** Column one: the hybrid, and the grandchildren that prove it. */
  _panelFlower(ctx, c, t, grow) {
    const x0 = COL_X[0];
    pill(ctx, c, 'snapdragon', x0 + COL_W / 2, COL_Y + 24, { bg: c.s6, size: 16 });
    const L = squareLayout({ x: x0 + 30, y: COL_Y + 42, w: COL_W - 60 }, 1);
    drawSquare(ctx, c, { spec: SNAP, pa: 'RW', pb: 'RW', cells: this._cross.cells, sel: 0, revealT: Math.min(1, grow * 1.6), L, t });
    // Centred on the panel, and one step down: chained from the left edge at
    // size 13 the third chip ran its fill 13 px over the card rim, and even
    // centred it left the row touching the rim, so the row is measured and
    // centred with a size that clears the card on both sides.
    const chips = [[`RR ${TIMES}1`, c.s6], [`RW ${TIMES}2`, c.s4], [`WW ${TIMES}1`, c.labelMuted]];
    const size = 12, gap = 6;
    const total = chips.reduce((s, [text]) => s + chipW(ctx, c, text, size), 0) + gap * (chips.length - 1);
    let px = x0 + (COL_W - total) / 2;
    for (const [text, col] of chips) {
      const r = pill(ctx, c, text, px, COL_Y + 252, { bg: col, size, align: 'left' });
      px += r.w + gap;
    }
    // The dosage that makes the hybrid pink.
    const bx = x0 + COL_W / 2;
    pill(ctx, c, 'the pink box', bx, COL_Y + 284, { bg: c.s4, size: 14 });
    drawDosageBar(ctx, c, bx - 52, COL_Y + 298, 104, 1, 2, c.good);
    const q = popAt(this._reveal, 0.2) || {};
    pill(ctx, c, 'half the pigment', bx, COL_Y + 334, { bg: c.s6, size: 14, ...q });
    pill(ctx, c, 'incomplete dominance', bx, COL_Y + 368, { bg: c.good, size: 15 });
  }

  /** Column two: the sugar each allele puts on the cell. */
  _panelBlood(ctx, c, t, grow) {
    const x0 = COL_X[1];
    const bx = x0 + COL_W / 2;
    pill(ctx, c, 'blood group', bx, COL_Y + 24, { bg: c.s2, size: 16 });
    drawRedCell(ctx, c, bx, COL_Y + 112, 38, ['A', 'B'], t, { ph: 0.3 });
    pill(ctx, c, 'AB', bx, COL_Y + 174, { bg: c.s5, size: 17 });
    const rows = [
      ['AA, AO', 'group A', c.s2], ['BB, BO', 'group B', c.s5],
      ['AB', 'both', c.good], ['OO', 'none', c.labelMuted],
    ];
    rows.forEach(([a, b, col], i) => {
      const y = COL_Y + 200 + i * 25;
      ctx.save();
      ctx.globalAlpha *= Math.min(1, Math.max(0, (grow - i * 0.12) * 5));
      pill(ctx, c, a, x0 + 48, y, { bg: col, size: 13 });
      pill(ctx, c, b, x0 + COL_W - 48, y, { bg: c.bgSurface, size: 13, align: 'right', ink: c.label });
      ctx.restore();
    });
    if (this._flip) {
      drawSugarKey(ctx, c, x0 + 52, COL_Y + 310, 'A');
      drawGamete(ctx, c, x0 + 78, COL_Y + 310, 'A', BLOOD, 40);
      drawSugarKey(ctx, c, x0 + 126, COL_Y + 310, 'B');
      drawGamete(ctx, c, x0 + 152, COL_Y + 310, 'B', BLOOD, 40);
    }
    pill(ctx, c, this._flip ? 'both show, fully' : 'flip the box', bx, COL_Y + 340,
      { bg: this._flip ? c.good : c.accent, size: 14 });
    pill(ctx, c, 'codominance', bx, COL_Y + 368, { bg: c.good, size: 15 });
  }

  /** Column three: the same trait at one, three and a hundred genes. */
  _panelHeight(ctx, c, t, grow) {
    void t;
    const x0 = COL_X[2];
    pill(ctx, c, 'height', x0 + COL_W / 2, COL_Y + 24, { bg: c.s3, size: 16 });
    MINIS.forEach((tab, i) => {
      const y = COL_Y + 48 + i * 90;
      const model = this._minis[i];
      const live = i === 2;
      const g = live ? Math.min(1, grow) : Math.min(1, grow * 1.4 - i * 0.2);
      drawMiniChart(ctx, c, { x: x0 + 22, y, w: COL_W - 44, h: 54 }, model, { grow: g });
      const genes = model.genes;
      pill(ctx, c, live ? `${genes} gene${genes === 1 ? '' : 's'}: ${genes * 2 + 1} heights` : tab.chip, x0 + COL_W / 2, y + 72,
        { bg: live ? c.s3 : c.bgSurface, size: 14, ink: live ? c.bgDeep : c.label });
    });
    pill(ctx, c, 'food and health too', x0 + COL_W / 2, COL_Y + 340, { bg: c.s2, size: 14 });
    pill(ctx, c, 'many genes + food', x0 + COL_W / 2, COL_Y + 368, { bg: c.good, size: 15 });
  }

  /** The claims the paragraph makes, popped in under the panels. */
  _drawClaims(ctx, c, t) {
    const stage = this.stage;
    const chips = CLAIMS[stage];
    const q = popAt(this.age, 0.3) || {};
    if (stage === S_ALL) {
      // The summary beat: the three terms, chained by measured width.
      let px = 24;
      for (const [text, key] of SUMMARY) {
        const r = pill(ctx, c, text, px, STRIP.y, { bg: c[key], size: 15, align: 'left', ...q });
        px += r.w + 10;
      }
      pill(ctx, c, 'phenotype is genotype plus environment', W_MID, STRIP.y2,
        { bg: c.labelMuted, size: 15, ...(popAt(this.age, 0.7) || {}) });
      return;
    }
    // chained by measured width, so a long claim never lands on the next one
    let px = 24;
    const r0 = pill(ctx, c, chips[0], px, STRIP.y, { bg: c.s5, size: 16, align: 'left', ...q });
    px += r0.w + 10;
    pill(ctx, c, chips[1], px, STRIP.y, { bg: c.s5, size: 16, align: 'left', ...(popAt(this.age, 0.7) || {}) });
    if (stage === S_HEIGHT) {
      if (this._reveal < REVEAL_S) {
        // The third chart already stands at a hundred genes, so the invitation
        // is to walk it back down, not to set what is already set.
        pill(ctx, c, 'the third chart is yours: set 1 or 3 genes', W_MID, STRIP.y2,
          { bg: c.accent, size: 15, scale: 1 + 0.03 * Math.sin(t * 4) });
      }
    } else {
      pill(ctx, c, stage === S_FLOWER ? 'the reds and whites come back whole' : 'a sugar the body does not have',
        W_MID, STRIP.y2, { bg: c.labelMuted, size: 15 });
    }
  }
}

