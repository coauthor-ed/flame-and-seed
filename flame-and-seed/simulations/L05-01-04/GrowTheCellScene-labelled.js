/**
 * GrowTheCellScene-labelled - blk-l05-01-04-s03 (explain). One beat per
 * paragraph: the skin lets the food in, doubling the radius quadruples the skin
 * and octuples the inside, the middle goes dark past a tenth of a millimetre,
 * and there are two escapes - flatten it, fold it, or stay small and be many.
 * Each beat lights the numbers its own paragraph names, draws the comparison
 * that paragraph is making as a row of small cells under the bench, and names
 * the claim as chips. The learner can change the shape and re-run the burn on
 * any beat, so the key moment is always live and not a slideshow.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 In     - the skin lets supply in; the whole inside needs feeding. The
 *               two quantities, named.
 *   1 Double - r 1, 2, 10 side by side: skin x4, inside x8, the walk x100.
 *   2 Starve - 0.1 mm still feeds its middle; 0.2 mm does not, though there is
 *               plenty outside.
 *   3 Escape - flatten, fold (the mitochondrion's own trick), or stay small
 *               and be many. The shape dial is live from here.
 *   4 Nail   - the bold sentence, as five short labels over a working cell.
 *
 * Canvas: the burn front and the walking supply are the motion; every label is
 * a chip, and the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawCard, drawFlame, rr, mix, pill, popAt, font } from '../shared/StoryKit.js';
import {
  Cell, R_MAX, R_STAR, R_REAL, SHAPES, areaOf, volume, half, centreSupply,
  shapeOptions, fmtR, fmtPct, fmtMult, fmtArea, fmtVol, num,
  drawBench, drawField, drawMiniCell, drawMiniCluster, drawMito,
} from './GrowCellKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_IN = 0, S_DOUBLE = 1, S_STARVE = 2, S_ESCAPE = 3, S_NAIL = 4;

/** The radius each beat lands on, so a direct mount still reads true. */
const BEAT_R = { 0: R_REAL, 1: R_REAL, 2: 200, 3: R_STAR, 4: R_STAR };

/** The 0.2 mm the starving beat compares R_STAR against: twice it. */
const R_TWICE = 2 * R_STAR;

/** How much inside there is per bit of skin, the ratio the slide keeps using. */
const insidePerSkin = (r) => (3 * volume(r)) / areaOf('ball', r);

const CELL = { x: 176, y: 158, maxFoot: 98, gain: 1.45, fieldR: 116 };
const FIELD = { x: 176, y: 158, r: 116 };
const CLAIM = { x: 366, y: 44, w: 300, h: 214 };
const NUMS = { x: 366, y: 270, w: 300, h: 146 };
const SHELF = 424;
const CAP = 300;               // y of the strip's caption row
const STRIP = 352;             // y of the comparison row's cells
const UNDER = 402;             // y of the row's own tags
const POOL = 0.8;

export class GrowTheCellSceneLabelled extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A cell fed through its skin and burning through its whole inside. Doubling the radius multiplies the surface ' +
    'area by four and the volume by eight, so there is twice as much inside for each bit of skin, and the walk from ' +
    'skin to centre takes four times as long; at ten times the radius there is a tenth of the skin per bit of ' +
    'inside and the walk takes a hundred times as long. Below a radius of a tenth of a millimetre diffusion keeps ' +
    'up; above it the middle starves although there is plenty outside. Three ways out: a flat disc of the same ' +
    'volume holds 49 percent of the outside supply at its middle and a folded cell 75 percent, because the longest ' +
    'walk inside falls from 100 micrometres to 33 and then to 20; or stay small and be many, which comes later.';

  static CONTROLS = [
    { type: 'select', id: 'shape', label: 'Shape:', options: shapeOptions() },
    { type: 'slider', id: 'r', label: 'Radius', min: 1, max: R_MAX, step: 1, value: R_REAL, suffix: ' µm' },
    { type: 'button', id: 'again', label: 'Run the burn again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new Cell();
    this._pop = -1;
  }

  enter(stage) {
    const r = BEAT_R[stage] ?? R_REAL;
    this._cell = new Cell();
    this._cell.r = r;
    this._cell.runT = -1;
    if (stage === S_ESCAPE || stage === S_NAIL) {
      this._cell.shape = stage === S_NAIL ? 'folded' : 'disc';
      this._cell.flat = 1;
      this._cell.wantFlat = 1;
      this._cell.fold = stage === S_NAIL ? 1 : 0;
      this._cell.wantFold = stage === S_NAIL ? 1 : 0;
    }
    this._pop = -1;
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) { return id === 'shape' && this.stage < S_ESCAPE; }

  isControlDisabled(id) {
    const f = this._cell.front;
    return id === 'again' && f >= 0 && f < 1;
  }

  getControlValue(id) {
    if (id === 'r') return this._cell.r;
    if (id === 'shape') return this._cell.shape;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'r') this._cell.setR(Number(value));
    else if (id === 'shape') this._cell.setShape(value);
    else if (id === 'again') this._cell.startRun();
    this.requestUiUpdate?.();
  }

  // -- Frame ------------------------------------------------------------------

  update(d) {
    if (this._pop >= 0 && this._pop < POOL) this._pop = Math.min(POOL, this._pop + d);
    this._cell.step(d);
    if (this.stage === S_NAIL && this._pop < 0) { this._pop = 0; this.celebrate(CELL.x, CELL.y, 34); }
  }

  busy() { return this._cell.busy || (this._pop >= 0 && this._pop < POOL); }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t, SHELF, FIELD, { sprout: 0, book: 0 });
    this._cell.draw(ctx, c, t, CELL);
    this._states(ctx, c);
    this._strip(ctx, c, t);
    this._claims(ctx, c);
    this._numbers(ctx, c);
    this._take(ctx, c, t);
  }

  _states(ctx, c) {
    const k = this._cell, fed = k.fed();
    pill(ctx, c, `r = ${fmtR(k.r)}`, 16, 30, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, fed ? 'the middle: fed' : 'the middle: starving', 170, 30,
      { bg: fed ? c.good : c.bad, size: 14, align: 'left' });
    const f = k.front;
    pill(ctx, c, f < 0 ? 'supply stored' : f < 1 ? 'burning' : 'supply spent', 664, 30,
      { bg: f >= 0 && f < 1 ? c.warning : c.labelMuted, size: 14, align: 'right' });
  }

  /** The comparison the paragraph is making, as a row of small cells. */
  _strip(ctx, c, t) {
    const s = this.stage;
    if (s === S_IN) {
      pill(ctx, c, 'what the skin has to do', 176, CAP, { bg: c.labelMuted, size: 14 });
      drawMiniCell(ctx, c, 176, STRIP, 30, { centre: 1, dots: 10 });
      drawFlame(ctx, c, 176, STRIP, 0.7, t);
      pill(ctx, c, 'the skin', 112, UNDER, { bg: c.s1, size: 14 });
      pill(ctx, c, 'the inside burns', 254, UNDER, { bg: c.warning, size: 14 });
      return;
    }
    if (s === S_DOUBLE) {
      pill(ctx, c, 'the walk, at radius 1, 2, 10', 176, CAP, { bg: c.labelMuted, size: 14 });
      for (const [x, R, r] of [[82, 15, 1], [168, 21, 2], [264, 30, 10]]) {
        drawMiniCell(ctx, c, x, STRIP, R, { centre: centreSupply('ball', r), dots: 6 });
        pill(ctx, c, `walk x${num(r * r, 0)}`, x, UNDER, { bg: c.s1, size: 14 });
      }
      return;
    }
    if (s === S_STARVE) {
      pill(ctx, c, 'a radius of 0.1 mm, and one twice it', 176, CAP, { bg: c.labelMuted, size: 14 });
      for (const [x, r, tag] of [[120, R_STAR, 'fed'], [252, 200, 'dark']]) {
        drawMiniCell(ctx, c, x, STRIP, 27, { centre: centreSupply('ball', r), dots: 8 });
        pill(ctx, c, `${r === R_STAR ? '0.1' : '0.2'} mm`, x, UNDER - 22, { bg: c.labelMuted, size: 14 });
        pill(ctx, c, tag, x, UNDER, { bg: tag === 'fed' ? c.good : c.bad, size: 14 });
      }
      return;
    }
    if (s === S_ESCAPE) {
      pill(ctx, c, 'same volume, three other shapes', 176, CAP, { bg: c.labelMuted, size: 14 });
      drawMiniCell(ctx, c, 62, STRIP, 22, { wide: 3.2, centre: centreSupply('disc', R_STAR), dots: 5 });
      drawMiniCell(ctx, c, 144, STRIP, 24, { wide: 2.1, ridges: 3, centre: centreSupply('folded', R_STAR), dots: 5 });
      drawMito(ctx, c, 224, STRIP, 1.1, t);
      drawMiniCluster(ctx, c, 302, STRIP, 30);
      for (const [x, txt, bg] of [[62, 'flatten', c.s5], [144, 'fold', c.s4], [224, 'mito', c.s4], [302, 'many', c.s7]]) {
        pill(ctx, c, txt, x, UNDER, { bg, size: 14 });
      }
      return;
    }
    const k = this._cell;
    pill(ctx, c, `the middle: ${fmtPct(k.centre())}`, 176, CAP, { bg: c.good, size: 15 });
    drawMiniCell(ctx, c, 120, STRIP, 24, { wide: 3.2, centre: centreSupply('disc', R_STAR), dots: 6 });
    drawMiniCell(ctx, c, 232, STRIP, 24, { wide: 2.1, ridges: 3, centre: centreSupply('folded', R_STAR), dots: 6 });
    pill(ctx, c, 'flattened', 120, UNDER, { bg: c.s5, size: 14 });
    pill(ctx, c, 'folded', 232, UNDER, { bg: c.s4, size: 14 });
  }

  /** The paragraph's own claim, as short labels. */
  _claims(ctx, c) {
    const b = CLAIM;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    const title = ['what goes in, and what is needed', 'double the radius', 'where it stops working',
      'two ways out, and a third', 'the rule'][this.stage];
    pill(ctx, c, title, b.x + 12, b.y + 22, { bg: c.accent, size: 14, align: 'left' });
    this._claimRows(c).forEach(([txt, bg], i) => {
      const y = b.y + 60 + i * 33;
      const p = popAt(this._pop >= 0 ? this._pop : this.age, 0.1 + i * 0.18);
      pill(ctx, c, txt, b.x + b.w / 2, y, { bg, size: 15, ...(p || {}) });
    });
  }

  _claimRows(c) {
    switch (this.stage) {
      case S_IN: return [
        ['in through the skin', c.s1],
        ['how much can come in', c.labelMuted],
        ['needed: the whole inside', c.warning],
        ['so the skin decides', c.s5],
      ];
      case S_DOUBLE: return [
        ['skin goes up four times', c.s1],
        ['inside goes up eight', c.warning],
        ['twice the inside per skin', c.s5],
        ['the walk takes a hundred times', c.s7],
      ];
      case S_STARVE: return [
        ['starves at the middle', c.bad],
        ['plenty outside, still dark', c.warning],
        ['under 0.1 mm: keeps up', c.good],
        ['over 0.1 mm: it cannot', c.bad],
      ];
      case S_ESCAPE: return [
        ['escape 1: flatten it', c.s5],
        ['escape 2: fold the skin', c.s4],
        ['the mito folds do this', c.labelMuted],
        ['or stay small, be many', c.s7],
      ];
      default: return [
        ['fed through its surface', c.s1],
        ['burns through its volume', c.warning],
        ['surface: square of size', c.labelMuted],
        ['volume: cube of size', c.labelMuted],
        ['so a big cell starves', c.bad],
      ];
    }
  }

  /** Four rows of this beat's own numbers, label left and value right. */
  _numbers(ctx, c) {
    const b = NUMS, k = this._cell;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, 'the numbers', b.x + 12, b.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
    const area = areaOf(k.shape, k.r), vol = volume(k.r);
    const rows = this.stage === S_IN
      ? [['skin', fmtArea(area)], ['inside', fmtVol(vol)], ['the walk', fmtR(half(k.shape, k.r))], ['the middle', fmtPct(k.centre())]]
      : this.stage === S_DOUBLE
        ? [['at radius 2: skin', 'x4'], ['at radius 2: inside', 'x8'], ['at radius 10: skin', 'x100'],
          ['at radius 10: the walk', 'x100']]
        : this.stage === S_STARVE
          ? [['at 0.1 mm: the middle', fmtPct(centreSupply('ball', R_STAR))],
            ['at 0.2 mm: the middle', fmtPct(centreSupply('ball', R_TWICE))],
            ['inside per skin, vs 0.1 mm', fmtMult(insidePerSkin(R_TWICE) / insidePerSkin(R_STAR))],
            ['the walk', `${fmtR(half(k.shape, k.r))}, x${num(half(k.shape, k.r) / half(k.shape, 1), 0)}`]]
          : [['the longest walk', fmtR(half(k.shape, k.r))], ['inside per skin', fmtMult((3 * vol) / area)],
            ['the middle', fmtPct(k.centre())], ['skin', `${fmtMult(area / (4 * Math.PI * k.r * k.r))} of the sphere`]];
    rows.forEach(([lab, val], i) => {
      const y = b.y + 52 + i * 26;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(lab, b.x + 14, y);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 17);
      ctx.textAlign = 'right';
      ctx.fillText(val, b.x + b.w - 14, y);
    });
  }

  /** Two or three takeaway chips along the front of the bench. */
  _take(ctx, c, t) {
    const rows = this.stage === S_NAIL
      ? [['a cell is fed through its surface', c.s1], ['and burns through its volume', c.warning]]
      : this.stage === S_ESCAPE
        ? [['try the shape dial, then re-run', c.accent]]
        : this.stage === S_STARVE
          ? [['a tenth of a millimetre is the line', c.bad]]
          : [['re-run the burn to see it', c.accent]];
    if (this.stage === S_ESCAPE || this.stage === S_NAIL) {
      rows.push([SHAPES[this._cell.shape].label, c.s5]);
    }
    let x = 20, y = 468;
    for (const [txt, bg] of rows) {
      const w = 24 + txt.length * 15 * 0.55;
      if (x + w > 664) { x = 20; y = 500; }
      const p = popAt(this._pop >= 0 ? this._pop : this.age, 0.2);
      x += pill(ctx, c, txt, x, y, { bg, size: 15, align: 'left', ...(p || {}) }).w + 12;
    }
  }
}
