/**
 * LensInTheGlassScene - blk-l03-05-01-s02 (observe). The cut-away: drop one of
 * Kabir's five solids into one of the two liquids and watch what the molecules
 * do to it. The record card on the right fills in, one cell per solid and
 * liquid, and when all ten are in, the rule the slide asks for is there to read.
 *
 * Beats (splitSteps counts 6):
 *   0 Lens   - the cut-away is 100 million times life size and slowed a trillion
 *              times; nothing in it has these colours.
 *   1 Salt   - salt dropped into water: the lattice comes apart ion by ion and
 *              each ion floats off inside a shell of water.
 *   2 Sugar  - sugar dropped into water: one molecule at a time, lifted off
 *              whole, hydrogen bonds to its O-H spots.
 *   3 Four   - the paragraph's four drops at once, four little cut-aways:
 *              wax in water, wax in oil, salt in oil, sand in water.
 *   4 Chuna  - the fifth solid, and the odd one out: a pinch of quicklime into
 *              water. Not a dissolution. Only a little of it goes in.
 *   5 Board  - the learner's turn. Tap a solid, tap a liquid, drop it. The
 *              record fills; the last four cells are chuna, sugar in oil, sand
 *              in oil, and chuna in water. All ten filled is the celebration.
 *
 * Canvas: the crowd of solvent molecules, the lattice coming apart and the
 * shells forming round each ion are all continuous motion, so canvas. Labels
 * are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, alpha, darken, lighten, drawWall, drawShelf, ellipse } from '../shared/StoryKit.js';
import {
  LAY, SOLIDS, SOLID_IDS, LIQUIDS, LIQUID_IDS, STATES, stateCol, stateChip,
  Mix, planFor, glassBox, crowdWater, oilZig, drawSolidCrate, drawLiquidJar,
  drawRecordBoard, drawLensFrame, dropIcon, cardText, O_COL, H_COL,
} from './LensInTheGlassKit.js';

const S_LENS = 0, S_SALT = 1, S_SUGAR = 2, S_MIX = 3, S_CHUNA = 4, S_BOARD = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SALT, dwellMs: null }],
  [{ idx: S_SUGAR, dwellMs: null }],
  [{ idx: S_MIX, dwellMs: null }],
  [{ idx: S_CHUNA, dwellMs: null }],
  [{ idx: S_BOARD, dwellMs: null }],
];

/** The pair each scripted beat drops, and the four the third beat runs together. */
const BEAT_PAIR = { [S_SALT]: ['salt', 'water'], [S_SUGAR]: ['sugar', 'water'], [S_CHUNA]: ['chuna', 'water'] };
const FOUR = [['wax', 'water'], ['wax', 'oil'], ['salt', 'oil'], ['sand', 'water']];
/**
 * The record card is a tally the learner reads, so a mount that arrives at beat
 * j has to show the cells the earlier beats have already filled. Each row is
 * the pair a scripted beat drops, credited to that beat; `_mark` still overwrites
 * nothing, so a cell the learner fills themselves keeps their result.
 */
const CREDITED = {
  [S_SALT]: [['salt', 'water']],
  [S_SUGAR]: [['salt', 'water'], ['sugar', 'water']],
  [S_MIX]: [['salt', 'water'], ['sugar', 'water'], ...FOUR],
  [S_CHUNA]: [['salt', 'water'], ['sugar', 'water'], ...FOUR, ['chuna', 'water']],
  [S_BOARD]: [['salt', 'water'], ['sugar', 'water'], ...FOUR, ['chuna', 'water']],
};
const fourBox = (i) => {
  const g = LAY.four;
  const x = i % 2 ? g.gx : g.x;
  const y = i > 1 ? g.gy : g.y;
  return glassBox(x + 8, y + 32, 152, 104, 22);
};

export class LensInTheGlassScene extends StoryScene {
  static CONTINUOUS = false;    // comes to rest: see busy() - only a run moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A cut-away of a glass, magnified a hundred million times. Drop one of five solids - salt, sugar, chuna, wax ' +
    'or sand - into water or into mustard oil. In water the salt comes apart ion by ion and the sugar comes off ' +
    'whole, both wrapped in water; only a little of the chuna goes in. Wax floats in water and hardly goes into ' +
    'oil at all. Sand does neither, and nothing happens to the salt or the sugar in oil. A record card fills in, ' +
    'one cell for each of the ten pairs.';

  static CONTROLS = [
    { type: 'select', id: 'solid', label: 'Solid:', options: SOLID_IDS.map((s) => ({ value: s, label: SOLIDS[s].name })) },
    { type: 'select', id: 'liquid', label: 'Liquid:', options: LIQUID_IDS.map((l) => ({ value: l, label: LIQUIDS[l].name })) },
    { type: 'button', id: 'drop', label: 'Drop it in' },
    { type: 'button', id: 'clear', label: 'Empty the glass' },
  ];

  constructor(container, config) {
    super(container, config);
    this._solid = 'salt';
    this._liquid = 'water';
    this._mix = new Mix(LAY.glass, planFor('salt', 'water'), 5);
    this._four = [];
    this._record = {};     // survives a beat change: the board is the spine
    this._doneAge = -1;    // seconds since this beat's drop landed; -1 until it does
    this._allAge = -1;
    this._fired = {};
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.save();
          g.translate(x, y);
          g.scale(0.62, 0.62);
          crowdWater(g, c, 0, 0, 104, 0.9, { t: 0, ph: 0.2, ang: -0.3 });
          g.restore();
        },
        text: 'cut-away: 100 million\u00d7 bigger',
        sub: 'time slowed a trillion\u00d7',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 8, y, 9, 0, Math.PI * 2); g.fillStyle = c.s5; g.fill();
          g.beginPath(); g.arc(x + 9, y - 2, 10, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x - 4, y); g.stroke();
          g.beginPath(); g.moveTo(x + 9, y + 2); g.lineTo(x + 9, y - 6); g.stroke();
        },
        text: 'ions are balls, charges marked',
        sub: 'partial charges cannot be seen',
      },
      {
        icon: (g, x, y) => oilZig(g, c, x, y, 0.8, 0.2, { t: 0, ph: 0 }),
        text: 'oil drawn as zigzags',
        sub: 'nothing here has these colours',
      },
    ];
  }

  // -- Beats -------------------------------------------------------------------------

  enter(stage) {
    this._doneAge = -1;
    this._fired = {};
    // Every beat names the pair it is on, so a mount straight onto beat j looks
    // the same as one that walked there.
    const pair = BEAT_PAIR[stage] ?? (stage === S_MIX ? FOUR[0] : stage === S_LENS ? ['salt', 'water'] : ['salt', 'water']);
    this._solid = pair[0];
    this._liquid = pair[1];
    this._mix = new Mix(LAY.glass, planFor(this._solid, this._liquid), 5);
    for (const [s, l] of CREDITED[stage] ?? []) {
      const key = `${s}|${l}`;
      if (!this._record[key]) this._record[key] = planFor(s, l).res;
    }
    if (stage === S_MIX) {
      this._four = FOUR.map(([s, l], i) => new Mix(fourBox(i), planFor(s, l), 5 + i));
      this._four.forEach((m) => m.drop());
    } else {
      this._four = [];
      if (BEAT_PAIR[stage]) this._mix.drop();
    }
  }

  // -- Controls ---------------------------------------------------------------------

  isControlHidden() { return this.stage === S_LENS || this.stage === S_MIX; }
  isControlDisabled(id) { return id === 'clear' ? false : this._mix.busy; }
  getControlValue(id) {
    if (id === 'solid') return this._solid;
    if (id === 'liquid') return this._liquid;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'solid') this._pick(value, this._liquid);
    else if (id === 'liquid') this._pick(this._solid, value);
    else if (id === 'drop') this._drop();
    else if (id === 'clear') this._mix.reset();
    this.requestUiUpdate?.();
  }

  _pick(solid, liquid) {
    if (this._mix.busy || !SOLIDS[solid] || !LIQUIDS[liquid]) return;
    this._solid = solid;
    this._liquid = liquid;
    this._mix = new Mix(LAY.glass, planFor(solid, liquid), 5);
    this._doneAge = -1;
  }

  _drop() {
    if (this._mix.busy) return;
    this._doneAge = -1;
    this._mix.drop();
  }

  // -- Pointer: the shelf, the jars, and the glass itself ----------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this.stage === S_MIX) return;
    const sy = LAY.shelf;
    SOLID_IDS.forEach((id, i) => {
      const x = LAY.crate.xs[i];
      if (Math.abs(p.x - x) < LAY.crate.w / 2 + 6 && p.y > sy - LAY.crate.h - 18 && p.y < sy + 12) {
        this._pick(id, this._liquid);
      }
    });
    LIQUID_IDS.forEach((id, i) => {
      const x = LAY.jar.xs[i];
      if (Math.abs(p.x - x) < LAY.jar.w / 2 + 6 && p.y > sy - LAY.jar.h - 18 && p.y < sy + 12) {
        this._pick(this._solid, id);
      }
    });
    const g = LAY.glass;
    if (p.x > g.x && p.x < g.x + g.w && p.y > g.y && p.y < g.y + g.h) this._drop();
  }

  // -- Frame ------------------------------------------------------------------------

  _fillCount() { return Object.keys(this._record).length; }

  update(d) {
    // _doneAge / _allAge are ages, not clock stamps, so the pop a learner sees
    // depends on how long ago the drop landed, not on when the scene opened.
    if (this._doneAge >= 0) this._doneAge += d;
    if (this._allAge >= 0) this._allAge += d;
    if (this._four.length) {
      let moved = false;
      this._four.forEach((m, i) => {
        if (m.step(d)) { this._mark(m.plan.id, m.plan.liquid, m.res, i); moved = true; }
      });
      if (moved) this._checkBoard();
      return;
    }
    if (this._mix.step(d)) this._mark(this._mix.plan.id, this._mix.plan.liquid, this._mix.res, -1);
  }

  _mark(solid, liquid, res, i) {
    const key = `${solid}|${liquid}`;
    if (!this._record[key]) this._record[key] = res;
    if (i >= 0) this._fired[`f${i}`] = true;
    else this._doneAge = 0;
    this._checkBoard();
    this.requestUiUpdate?.();
  }

  _checkBoard() {
    if (this._allAge < 0 && this._fillCount() >= 10) {
      this._allAge = 0;
      this.celebrate(LAY.board.x + LAY.board.w / 2, LAY.board.y + 300, 34);
    }
  }

  busy() {
    if (this._four.length) return this._four.some((m) => m.busy);
    return this._mix.busy;
  }

  // -- Draw --------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    if (st === S_MIX) this._drawFour(ctx, c, t);
    else this._drawGlass(ctx, c, t);
    drawRecordBoard(ctx, c, { record: this._record, rule: this._rule(), pops: this._rulePops() });
    this._drawShelf(ctx, c, t);
    if (st === S_LENS) return;
    this._drawAsk(ctx, c, t);
  }

  _rule() {
    if (this._allAge < 0) return null;
    return ['water: charges and O-H', 'oil: no charged sides', 'sand, cold wax: held tight'];
  }

  _rulePops() {
    if (this._allAge < 0) return {};
    const a = this._allAge;
    return { 0: popAt(a, 0.2) || { alpha: 0 }, 1: popAt(a, 0.45) || { alpha: 0 }, 2: popAt(a, 0.7) || { alpha: 0 } };
  }

  /** The big cut-away, with the state chips inside its empty space. */
  _drawGlass(ctx, c, t) {
    const g = LAY.glass;
    drawLensFrame(ctx, c, g);
    this._mix.draw(ctx, c, t);
    const pair = `${LIQUIDS[this._liquid].name} \u00b7 ${SOLIDS[this._solid].name}`;
    pill(ctx, c, pair, g.x + 14, g.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, '100 million\u00d7', g.x + g.w - 14, g.y + 20, { bg: c.labelMuted, size: 14, align: 'right' });
    if (this._doneAge >= 0 && !this._mix.busy) {
      const q = popAt(this._doneAge, 0.1);
      const res = this._mix.res;
      if (q) pill(ctx, c, stateChip(res), g.x + g.w / 2, g.y + g.h - 26, { bg: stateCol(c, res), size: 16, ...q });
    }
  }

  /** Beat 3: the four drops of the paragraph, side by side. */
  _drawFour(ctx, c, t) {
    const g = LAY.four;
    this._four.forEach((m, i) => {
      const x = i % 2 ? g.gx : g.x;
      const y = i > 1 ? g.gy : g.y;
      const pair = `${SOLIDS[m.plan.id].name} \u00b7 ${LIQUIDS[m.plan.liquid].name}`;
      pill(ctx, c, pair, x + g.w / 2, y + 14, { bg: c.labelMuted, size: 14 });
      m.draw(ctx, c, t);
      if (m.done) {
        pill(ctx, c, stateChip(m.res), x + g.w / 2, y + 152, { bg: stateCol(c, m.res), size: 15 });
      }
    });
  }

  /** The shelf: five solids, two liquids, both tappable. */
  _drawShelf(ctx, c, t) {
    const sy = LAY.shelf;
    drawShelf(ctx, c, 10, 670, sy);
    const live = this.stage !== S_LENS && this.stage !== S_MIX;
    SOLID_IDS.forEach((id, i) => {
      const x = LAY.crate.xs[i];
      const q = this.stage === S_LENS ? { alpha: 1 } : popAt(this.age, 0.05 + i * 0.05) || { alpha: 1 };
      ctx.save();
      ctx.globalAlpha *= q.alpha ?? 1;
      drawSolidCrate(ctx, c, id, x, sy, { on: live && this._solid === id });
      ctx.restore();
      pill(ctx, c, SOLIDS[id].name, x, sy + 26, {
        bg: live && this._solid === id ? c.accent : c.labelMuted, size: 14, alpha: q.alpha ?? 1,
      });
    });
    LIQUID_IDS.forEach((id, i) => {
      const x = LAY.jar.xs[i];
      const q = this.stage === S_LENS ? { alpha: 1 } : popAt(this.age, 0.3 + i * 0.06) || { alpha: 1 };
      ctx.save();
      ctx.globalAlpha *= q.alpha ?? 1;
      drawLiquidJar(ctx, c, id, x, sy, { on: live && this._liquid === id });
      ctx.restore();
      pill(ctx, c, LIQUIDS[id].name, x, sy + 26, {
        bg: live && this._liquid === id ? c.accent : c.labelMuted, size: 14, alpha: q.alpha ?? 1,
      });
    });
  }

  /** The one chip in the empty space above the liquid: what to do next. */
  _drawAsk(ctx, c, t) {
    const g = LAY.glass;
    const x = g.x + g.w / 2;
    if (this.stage === S_MIX || this._mix.busy) return;
    if (this._fillCount() >= 10) {
      const q = popAt(this._allAge, 1.0);
      if (q) pill(ctx, c, 'like dissolves like', x, g.y + 62, { bg: c.good, size: 16, ...q });
      return;
    }
    pill(ctx, c, 'drop it in', x, g.y + 62, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
