/**
 * LensInTheGlassScene-labelled - blk-l03-05-01-s03 (explain). The five drops of
 * the slide, one beat each, each a run in the cut-away that the learner can
 * play again, or in slow motion. The card on the right holds the part names
 * that beat needs; the strip along the bottom is the beat's two tags and seven
 * dots, one per paragraph of the slide.
 *
 * Beats (splitSteps counts 7):
 *   0 salt in water - the lattice comes apart ion by ion, each ion wrapped in a
 *                     shell of water, the ions still there and spread out.
 *   1 sugar in water - hydrogen bonds to the O-H spots, one molecule at a time,
 *                      each lifted off the crystal whole.
 *   2 wax in water  - no partial charges, so water holds itself together and
 *                     squeezes the wax out. It floats.
 *   3 wax in oil    - no charged sides on either, but a thirty-carbon chain is
 *                     too big to spread, so only a trace goes in.
 *   4 salt in oil   - no charged corners in oil, so the lattice sits whole.
 *   5 the words     - solute, solvent, solution, pointed at the same glass.
 *   6 like dissolves like - three glasses: water takes the charged solids, oil
 *                      takes what has no charged sides and is small, and sand
 *                      and wax are left out of both.
 *
 * Canvas: the lattice coming apart, the shells forming and the wax rising are
 * the paragraphs' own motion, so canvas. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, alpha, darken, drawWall, drawCard, leader } from '../shared/StoryKit.js';
import { Mix, planFor, glassBox, LIQUIDS, SOLIDS, stateCol, stateChip } from './LensInTheGlassKit.js';

const S_SALT = 0, S_SUGAR = 1, S_WAX_W = 2, S_WAX_O = 3, S_SALT_O = 4, S_WORDS = 5, S_RULE = 6;
const BEAT_STEP_MAP = [
  [{ idx: S_SALT, dwellMs: null }],
  [{ idx: S_SUGAR, dwellMs: null }],
  [{ idx: S_WAX_W, dwellMs: null }],
  [{ idx: S_WAX_O, dwellMs: null }],
  [{ idx: S_SALT_O, dwellMs: null }],
  [{ idx: S_WORDS, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
];

const STAGE = glassBox(20, 56, 380, 348, 84);
const CARD = { x: 412, y: 56, w: 252, h: 348 };
const STRIP = 442;
const HINT = 474;
const DOTS = 520;

/** The case each of the first five beats runs, and the tags that name its parts. */
const CASES = [
  { title: 'salt in water', solid: 'salt', liquid: 'water', tags: ['sodium ion', 'chloride ion', 'wrapped in water', 'still there, spread out'] },
  { title: 'sugar in water', solid: 'sugar', liquid: 'water', tags: ['the O-H spots', 'hydrogen bonds', 'lifted off whole'] },
  { title: 'wax in water', solid: 'wax', liquid: 'water', tags: ['no partial charges', 'water grips itself', 'squeezed out'] },
  { title: 'wax in oil', solid: 'wax', liquid: 'oil', tags: ['no charged sides', 'oil grips, weakly', 'cold wax holds tight'] },
  { title: 'salt in oil', solid: 'salt', liquid: 'oil', tags: ['no charged corners', 'nothing pulls', 'lattice holds'] },
];
/** The two tags under the stage: what this beat wants remembered. */
const NAILS = [
  ['pulled apart', 'not broken'],
  ['comes off whole', 'water grips it'],
  ['no charged sides', 'squeezed out'],
  ['no charged sides', 'hardly goes in'],
  ['no charged corners', 'lattice holds'],
  ['solute: dissolves', 'solvent: the liquid'],
  ['water: charged corners', 'oil: no charged sides'],
];
const GROUPS = [
  ['water takes', 'charges, O-H spots', 'salt, sugar'],
  ['oil takes', 'no charged sides', 'but only small ones'],
  ['left out of both', 'network, or cold crystal', 'sand, and wax'],
];
const TERMS = [
  ['solute', 'the salt, the sugar'],
  ['solvent', 'the water, the oil'],
  ['solution', 'the mixture'],
];
/** Beat 6: three glasses, and the three solids the slide sorts. */
const COLUMNS = [
  { x: 20, name: 'water', solid: 'salt', liquid: 'water' },
  { x: 148, name: 'sand', solid: 'sand', liquid: 'water' },
  { x: 276, name: 'oil', solid: 'wax', liquid: 'oil' },
];
const colBox = (i) => glassBox(COLUMNS[i].x, 108, 120, 240, 50);

export class LensInTheGlassSceneLabelled extends StoryScene {
  static CONTINUOUS = false;    // comes to rest: see busy() - only the run moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The five drops of the slide, one at a time, in a cut-away glass a hundred million times life size. Salt in ' +
    'water: the lattice is pulled apart ion by ion and every ion floats off wrapped in a shell of water. Sugar in ' +
    'water: hydrogen bonds to its O-H spots lift each molecule off the crystal whole. Wax in water: nothing, it ' +
    'floats. Wax in oil: hardly anything while the oil is cold, because the wax chains hold together in their own tight crystal. Salt in oil: nothing, the ' +
    'lattice stays whole. Then the three words: the ' +
    'thing that dissolves is the solute, the liquid it goes into is the solvent, and the mixture is a solution. ' +
    'Water pulls charged things apart into their ions and carries uncharged ones off whole; oil takes only what ' +
    'has no charged sides and is made of small separate molecules.';

  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Play it again' },
    { type: 'button', id: 'slow', label: 'Slow motion', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'normal';
    this._mix = new Mix(STAGE, planFor('salt', 'water'), 5);
    this._cols = COLUMNS.map((_, i) => new Mix(colBox(i), planFor(COLUMNS[i].solid, COLUMNS[i].liquid), 5 + i));
    this._doneAge = -1;
    this._tagRects = [];
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._doneAge = -1;
    this._tagRects = [];
    // The single glass is rebuilt on every beat, including the rule beat where it
    // is not drawn: leaving the previous beat's finished mix in the scene is what
    // let a resumed mount show a dropped crystal the learner never dropped.
    const k = CASES[stage] ?? CASES[0];
    this._mix = new Mix(STAGE, planFor(k.solid, k.liquid), 5);
    if (stage === S_RULE) {
      this._cols.forEach((m) => m.drop());
      return;
    }
    this._cols.forEach((m) => m.reset());
    this._mix.drop();
  }

  // -- Controls --------------------------------------------------------------------

  getControlValue(id) { return id === 'slow' ? this.mode : undefined; }

  onControlChange(id) {
    if (id === 'replay') {
      if (this.stage === S_RULE) this._cols.forEach((m) => m.drop());
      else this._mix.drop();
      this._doneAge = -1;
    } else if (id === 'slow') {
      this.mode = this.mode === 'slow' ? 'normal' : 'slow';
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (p.x > 540 && p.y > HINT - 24 && p.y < HINT + 24) this.onControlChange('replay');
  }

  // -- Frame ------------------------------------------------------------------------

  update(d) {
    const step = this.mode === 'slow' ? d * 0.45 : d;
    // An age, not a clock stamp: the chip's pop depends on how long ago the
    // drop landed, not on when the scene was mounted.
    if (this._doneAge >= 0) this._doneAge += d;
    if (this.stage === S_RULE) {
      this._cols.forEach((m) => m.step(step));
      return;
    }
    if (this._mix.step(step)) {
      this._doneAge = 0;
      if (this.stage === S_SALT) this.celebrate(STAGE.x + STAGE.w / 2, STAGE.y + 190, 30);
      this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this.stage === S_RULE) return this._cols.some((m) => m.busy);
    return this._mix.busy;
  }

  // -- Draw -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_RULE) this._drawRule(ctx, c, t);
    else this._drawStage(ctx, c, t);
    if (this.stage === S_RULE) this._drawRuleCard(ctx, c, t);
    else if (this.stage === S_WORDS) this._drawWordChips(ctx, c, t);
    else this._drawCaseCard(ctx, c, t);
    this._drawStrip(ctx, c, t);
  }

  /** The cut-away, with the case's name and its result in the empty space. */
  _drawStage(ctx, c, t) {
    const m = this._mix;
    m.draw(ctx, c, t);
    if (this.stage >= S_WORDS) return;
    const k = CASES[this.stage];
    pill(ctx, c, `${SOLIDS[k.solid].name} \u00b7 ${LIQUIDS[k.liquid].name}`, STAGE.x + 14, STAGE.y + 20, {
      bg: c.labelMuted, size: 14, align: 'left',
    });
    pill(ctx, c, '100 million\u00d7', STAGE.x + STAGE.w - 14, STAGE.y + 20, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  /** The card on the right: the beat's part names, and what came of it. */
  _drawCaseCard(ctx, c, t) {
    const k = CASES[this.stage];
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, k.title, CARD.x + 12, CARD.y + 22, { bg: c.accent, size: 14, align: 'left' });
    this._tagRects = [];
    k.tags.forEach((text, i) => {
      const r = popAt(this.age, 0.25 + i * 0.22);
      if (!r) return;
      const box = pill(ctx, c, text, CARD.x + 12, CARD.y + 68 + i * 44, { bg: c.labelMuted, size: 14, align: 'left', ...r });
      this._tagRects.push({ x0: box.x0 + box.w, y: CARD.y + 68 + i * 44, text });
    });
    if (this._doneAge < 0) {
      pill(ctx, c, 'watch the cut-away', CARD.x + CARD.w / 2, CARD.y + CARD.h - 76, {
        bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    } else {
      const r = popAt(this._doneAge, 0.15);
      if (r) pill(ctx, c, stateChip(this._mix.res), CARD.x + CARD.w / 2, CARD.y + CARD.h - 40, { bg: stateCol(c, this._mix.res), size: 16, ...r });
    }
    this._leaders(ctx, c);
  }

  /** A dashed line from the tag that names a particle to the particle itself. */
  _leaders(ctx, c) {
    if (this._doneAge < 0 || this._tagRects.length < 2) return;
    const st = this.stage;
    if (st !== S_SALT && st !== S_SUGAR) return;
    const p0 = this._mix.unitPos(0);
    if (st === S_SALT) {
      const p1 = this._mix.unitPos(1);
      leader(ctx, this._tagRects[0].x0 + 4, this._tagRects[0].y, p0.x + 10, p0.y, c.s5, 0.9);
      leader(ctx, this._tagRects[1].x0 + 4, this._tagRects[1].y, p1.x - 10, p1.y, c.s3, 0.9);
    } else {
      leader(ctx, this._tagRects[0].x0 + 4, this._tagRects[0].y, p0.x, p0.y, c.s2, 0.9);
    }
  }

  /** Beat 5: the three words on the card, each one pointed at the glass. */
  _drawWordChips(ctx, c, t) {
    pill(ctx, c, 'salt in water', STAGE.x + 14, STAGE.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this._doneAge < 0) {
      pill(ctx, c, 'watch the cut-away', STAGE.x + STAGE.w / 2, STAGE.y + 62, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, 'the words', CARD.x + 12, CARD.y + 22, { bg: c.accent, size: 14, align: 'left' });
    const col = [c.accent, c.good, c.s2];
    TERMS.forEach((g, i) => {
      const y = CARD.y + 54 + i * 86;
      drawCard(ctx, c, CARD.x + 12, y, CARD.w - 24, 76);
      const r = popAt(this.age, 0.2 + i * 0.25);
      if (!r) return;
      pill(ctx, c, g[0], CARD.x + 22, y + 22, { bg: col[i], size: 15, align: 'left', ...r });
      pill(ctx, c, g[1], CARD.x + 22, y + 50, { bg: c.labelMuted, size: 14, align: 'left', ...r });
      if (this._doneAge < 0) return;
      const lb = this.liquidBox();
      const target = i === 0 ? this._mix.unitPos(0)
        : i === 1 ? this._mix.crowdAt(3)
          : { x: lb.x + lb.w * 0.62, y: lb.y + lb.h * 0.34 };
      leader(ctx, CARD.x - 4, y + 22, target.x, target.y, col[i], 0.85);
    });
    if (this._doneAge >= 0) {
      const r = popAt(this._doneAge, 0.15);
      if (r) pill(ctx, c, stateChip(this._mix.res), CARD.x + CARD.w / 2, CARD.y + CARD.h - 26, { bg: stateCol(c, this._mix.res), size: 16, ...r });
    }
  }

  liquidBox() { return { x: STAGE.x + 7, y: STAGE.y + STAGE.air, w: STAGE.w - 14, h: STAGE.h - STAGE.air - 8 }; }

  /** Beat 6: three glasses side by side, and what each one takes. */
  _drawRule(ctx, c, t) {
    this._cols.forEach((m, i) => {
      const col = COLUMNS[i];
      m.draw(ctx, c, t);
      pill(ctx, c, col.name, col.x + 60, STAGE.y + 26, { bg: i === 0 ? c.accent : i === 1 ? c.labelMuted : c.s8, size: 15 });
      if (m.done) {
        const q = popAt(m.t - m.runS, 0);
        pill(ctx, c, stateChip(m.res), col.x + 60, 372, { bg: stateCol(c, m.res), size: 14, ...(q || {}) });
      }
    });
  }

  _drawRuleCard(ctx, c, t) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, 'like dissolves like', CARD.x + 12, CARD.y + 22, { bg: c.accent, size: 14, align: 'left' });
    GROUPS.forEach((g, i) => {
      const y = CARD.y + 56 + i * 88;
      drawCard(ctx, c, CARD.x + 12, y, CARD.w - 24, 78);
      const r = popAt(this.age, 0.2 + i * 0.25);
      if (!r) return;
      pill(ctx, c, g[0], CARD.x + 22, y + 22, {
        bg: i === 0 ? c.accent : i === 1 ? c.s8 : c.labelMuted, size: 14, align: 'left', ...r,
      });
      pill(ctx, c, g[1], CARD.x + 22, y + 50, { bg: c.labelMuted, size: 14, align: 'left', ...r });
    });
    void t;
  }

  /** The bottom strip: the beat's two tags, seven dots, and the replay ask. */
  _drawStrip(ctx, c, t) {
    const st = this.stage;
    let x = 20;
    NAILS[st].forEach((text, i) => {
      const r = popAt(this.age, 0.5 + i * 0.25);
      if (!r) return;
      x += pill(ctx, c, text, x, STRIP, { bg: i ? c.labelMuted : c.good, size: 15, align: 'left', ...r }).w + 10;
    });
    for (let i = 0; i < 7; i++) {
      const x0 = DOTS + i * 22;
      const on = i <= st;
      ctx.beginPath();
      ctx.arc(x0, STRIP + (on ? 2.5 : 0), 7, 0, Math.PI * 2);
      ctx.fillStyle = on ? darken(c.accent, 0.3) : alpha(c.stroke, 0.6);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x0, STRIP, 7, 0, Math.PI * 2);
      ctx.fillStyle = on ? c.accent : alpha(c.labelMuted, 0.35);
      ctx.fill();
    }
    if (!this.busy()) {
      pill(ctx, c, 'play it again', 664, HINT, { bg: c.accent, size: 14, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
