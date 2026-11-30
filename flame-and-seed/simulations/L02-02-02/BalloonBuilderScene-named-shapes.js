/**
 * BalloonBuilderScene (preset: named-shapes) - blk-l02-02-02-s04 (explain).
 * Replays the three shapes one at a time and gives each its name, then collects
 * them into the table the rule lives in, and finishes on the double bond: two
 * pairs travelling together, one group.
 *
 * Beats (the slide's seven blocks, splitSteps() counts 7):
 *   0 CO2     - two groups push furthest apart by pointing opposite ways: linear.
 *   1 BF3     - three groups, a flat triangle, 120: trigonal, three corners.
 *   2 CH4     - four groups, a pyramid, about 109: tetrahedral, four faces.
 *   3 Table   - the table the rule now has.
 *   4 Filled  - the table with the three rows in it.
 *   5 Double  - a double bond is two pairs travelling together: one group.
 *   6 Rule    - count the groups: two, three, four.
 *
 * Canvas: the clouds push apart and the atoms fly out to the corners; the
 * naming card and the table are cards beside the molecule. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, pill, popAt, rr, font, alpha, mix, darken, drawCard } from '../shared/StoryKit.js';
import {
  MOL, MOL_ORDER, SHAPES, TABLE_ROWS, Builder, drawBench, drawMolecule, drawShapeLine,
  drawShapeIcon, drawPips, drawAngleMark, drawShapeTable, angleText,
} from './BalloonKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
  [{ idx: 6, dwellMs: null }],
];
const S_CO2 = 0, S_BF3 = 1, S_CH4 = 2, S_TABLE = 3, S_TABLE_FULL = 4, S_DOUBLE = 5, S_RULE = 6;

const HX = 206, HY = 240, HK = 0.95;          // the molecule on the bench
const CARD = { x: 418, y: 96, w: 248, h: 330 };
const NAME = { line: 'opposite ways', tri: 'three corners', tet: 'four faces' };
// Which molecule each beat puts on the bench. The two table beats carry the
// last one named (methane), so the row the table highlights is the row the
// learner was last looking at, and the bench reads the same whether they
// arrived at the table from beat two or mounted straight onto it.
const ROWS_FOR = { 0: 'co2', 1: 'bf3', 2: 'ch4', 3: 'ch4', 4: 'ch4' };

export class BalloonBuilderSceneNamedShapes extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() is the release
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The three shapes with their names. Carbon dioxide, two groups, settles into a straight line at 180 degrees: ' +
    'linear. Boron trifluoride, three groups, settles into a flat triangle at 120 degrees: trigonal, three corners. ' +
    'Methane, four groups, settles into a pyramid at about 109 degrees: tetrahedral, four faces. The table reads two ' +
    'groups linear 180, three trigonal 120, four tetrahedral about 109, and a double bond is one group, because its ' +
    'two pairs travel together.';

  static CONTROLS = [
    { type: 'button', id: 'next', label: 'Next molecule' },
    { type: 'button', id: 'again', label: 'Release again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._mol = 'co2';
    this._b = new Builder(MOL.co2);
    this._fired = false;        // the table is complete: confetti already spent
  }

  enter(stage) {
    if (ROWS_FOR[stage]) this._mol = ROWS_FOR[stage];
    if (stage === S_DOUBLE) this._mol = 'co2';
    this._b = new Builder(MOL[this._mol]);
    this._b.release();
    this._fired = false;
  }

  isControlHidden() { return this.stage === S_TABLE || this.stage === S_TABLE_FULL || this.stage === S_RULE; }
  isControlDisabled() { return this._b.moving; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'next') {
      const i = (MOL_ORDER.indexOf(this._mol) + 1) % MOL_ORDER.length;
      this._setMol(MOL_ORDER[i]);
    } else if (id === 'again') {
      this._b = new Builder(MOL[this._mol]);
      this._b.release();
    }
    this.requestUiUpdate?.();
  }

  _setMol(id) {
    this._mol = id;
    this._b = new Builder(MOL[id]);
    this._b.release();
  }

  pointerUp(p) {
    if (this._b.moving) return;
    if (this.stage === S_TABLE || this.stage === S_TABLE_FULL) {
      for (let i = 0; i < 3; i++) {
        const ry = CARD.y + 56 + i * 82 + 35;
        if (p.x > CARD.x && p.x < CARD.x + CARD.w && p.y > ry - 34 && p.y < ry + 34) {
          const id = ['co2', 'bf3', 'ch4'][i];
          if (id) this._setMol(id);
          return;
        }
      }
      return;
    }
    if (Math.hypot(p.x - HX, p.y - HY) < 96) {
      const i = (MOL_ORDER.indexOf(this._mol) + 1) % MOL_ORDER.length;
      this._setMol(MOL_ORDER[i]);
    }
  }

  update(d) {
    this._b.step(d);
    if (this.stage === S_TABLE_FULL && this._b.settled && !this._fired) {
      this._fired = true;
      this.celebrate(CARD.x + CARD.w / 2, CARD.y + 120, 24);
    }
  }

  busy() { return this._b.moving; }

  // -- Drawing ------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, 468);
    const b = this._b, spec = MOL[this._mol], st = this.stage;
    const shape = SHAPES[spec.shape];

    if (b.settled) drawShapeLine(ctx, c, b, HX, HY, alpha(c.labelMuted, 0.9));
    drawMolecule(ctx, c, b, HX, HY, t, { scale: HK, partners: b.settled, pairs: st === S_DOUBLE });
    if (b.settled) drawAngleMark(ctx, c, HX, HY, b, 54, angleText(b.angleNow()), c.good);

    const p = popAt(this.age, 0.3);
    pill(ctx, c, `${spec.formula}  \u00b7  ${spec.long}`, HX, 414, {
      bg: c.s4, size: 15, scale: 1 + (p ? 0 : 0.02 * Math.sin(t * 2)),
    });
    if (st < S_TABLE || st === S_DOUBLE) {
      pill(ctx, c, b.settled ? 'tap it for the next one' : 'pushing apart', HX, 448,
        { bg: b.settled ? c.labelMuted : c.accent, size: 14, alpha: b.settled ? 1 : 1 });
    }

    if (st === S_TABLE || st === S_TABLE_FULL) this._drawTable(ctx, c);
    else if (st === S_RULE) this._drawRule(ctx, c);
    else this._drawNameCard(ctx, c, shape, spec, st);
  }

  /** The name the shape gets, and the word the slide uses for it. */
  _drawNameCard(ctx, c, shape, spec, st) {
    const { x, y, w } = CARD;
    drawCard(ctx, c, x, y, w, CARD.h);
    pill(ctx, c, spec.formula, x + 18, y + 26, { bg: c.s4, size: 15, align: 'left' });
    const p = popAt(this.age, 0.5);
    drawShapeIcon(ctx, c, spec.shape, x + w / 2, y + 104, 44, c.accent, { alpha: p ? p.alpha : 1 });
    if (p) pill(ctx, c, shape.name, x + w / 2, y + 172, { bg: c.s3, size: 24, display: true, ...p });
    const q = popAt(this.age, 0.8);
    if (q) pill(ctx, c, angleText(spec.angle), x + w / 2, y + 214, { bg: c.s2, size: 18, ...q });
    if (q) pill(ctx, c, NAME[spec.shape], x + w / 2, y + 256, { bg: c.labelMuted, size: 15, ...q });
    if (st === S_DOUBLE) {
      const r = popAt(this.age, 1.1);
      if (r) pill(ctx, c, '2 pairs = 1 group', x + w / 2, y + 300, { bg: c.warning, size: 15, ...r });
    } else {
      const n = spec.groups;
      const g = drawPips(ctx, c, x + w / 2 - 34, y + 300, n, c.accent);
      if (q) pill(ctx, c, `${n} group${n === 1 ? '' : 's'}`, g.x1 + 10, y + 300, { bg: c.labelMuted, size: 15, align: 'left', ...q });
    }
  }

  /** The table the rule now has, and then the table with its rows in it. */
  _drawTable(ctx, c) {
    drawShapeTable(ctx, c, CARD.x, CARD.y, CARD.w, {
      title: this.stage === S_TABLE ? 'a table for the rule' : 'the rule',
      rows: 3,
      reveal: this.stage === S_TABLE ? null : this.age,
      hot: ['co2', 'bf3', 'ch4'].indexOf(this._mol),
    });
    if (this.stage === S_TABLE) {
      const p = popAt(this.age, 0.4);
      if (p) pill(ctx, c, 'count the groups on the central atom', HX, 448, { bg: c.accent, size: 15, ...p });
    } else {
      pill(ctx, c, 'tap a row', CARD.x + CARD.w / 2, CARD.y + 330, { bg: c.labelMuted, size: 14 });
    }
  }

  /** The closing rule: two is a line, three is a triangle, four is a pyramid. */
  _drawRule(ctx, c) {
    const { x, y, w } = CARD;
    drawCard(ctx, c, x, y, w, CARD.h);
    const p = popAt(this.age, 0.3);
    pill(ctx, c, 'count the groups', x + 18, y + 26, { bg: c.s5, size: 15, align: 'left' });
    TABLE_ROWS.forEach((r, i) => {
      const ry = y + 82 + i * 84;
      const q = popAt(this.age, 0.5 + i * 0.3);
      const key = ['line', 'tri', 'tet'][i];
      rr(ctx, x + 12, ry + 6, w - 24, 68, 10);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, x + 12, ry + 2, w - 24, 68, 10);
      ctx.fillStyle = mix(c.bgSurface, [c.s1, c.s2, c.s3][i], 0.3);
      ctx.fill();
      if (!q) return;
      drawShapeIcon(ctx, c, key, x + 46, ry + 24, 20, [c.s1, c.s2, c.s3][i], { alpha: q.alpha });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.shape, x + 78, ry + 24);
      ctx.font = font(c, 800, 14);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'right';
      ctx.fillText(r.angle, x + w - 24, ry + 52);
    });
    if (p) pill(ctx, c, 'a double bond counts as one', HX, 448, { bg: c.warning, size: 15, ...p });
  }
}
