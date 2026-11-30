/**
 * WeighAMoleScene (preset: labelled) - blk-l03-02-03-s03 (explain). The same
 * bench, replayed one paragraph at a time: water, carbon dioxide, the seed's
 * sugar, the rule that names the number, the equation turned into a recipe in
 * grams, and the two conversions that close the lesson.
 *
 * Beats (the slide's seven paragraphs, splitSteps() counts 7):
 *   0 Water   - 1 + 1 + 16, and one mole of it weighs 18 g.
 *   1 CO2     - 12 + 16 + 16, one mole weighs 44 g.
 *   2 Sugar   - 6 x 12 + 12 x 1 + 6 x 16, one mole weighs 180 g.
 *   3 Rule    - the whole table at once, each row ending in grams per mole.
 *   4 Recipe  - 2 H2 + O2 gives 2 H2O: 4 g + 32 g makes 36 g, and 4 + 32 = 36.
 *   5 Recipe  - count the moles, multiply by the molar mass, the balance weighs it.
 *   6 Litres  - 9 g is half a mole; a litre, 1000 g, is about 55 moles.
 *
 * Canvas: the same tiles, the same balance, and on the last beats a recipe
 * strip and a jug, because those two paragraphs are about amounts of grams.
 * Labels are chips; the arithmetic is chips too, because the arithmetic is
 * what this slide is for.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, mix, rr } from '../shared/StoryKit.js';
import {
  L, MOLS, MASS, molarMass, atomPhrase, drawBench, drawMol, drawStacks, drawSumStrip,
  drawScale, drawMassCard, drawCountCard, drawWallCard, drawBenchCard, drawTile, drawArrow,
  drawPlus, drawJug, drawMark, MolarRig, grams, tileCol,
} from './MoleKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
  [{ idx: 6, dwellMs: null }],
];
const S_WATER = 0, S_CO2 = 1, S_SUGAR = 2, S_RULE = 3, S_RECIPE = 4, S_MOLES = 5, S_LITRES = 6;
const BEAT_KEY = ['water', 'co2', 'sugar', 'sugar', 'water', 'water', 'water'];

/** The lesson's own molar mass table, one row per molecule. */
// Only molecules every row of which can be checked from the masses the course
// hands over (H 1, C 12, O 16, Na 23, on the Lens card). Urea needs nitrogen at
// 14, which no lesson in the course states, so it stays in the kit for other
// lessons and off this table.
const TABLE = ['water', 'co2', 'sugar', 'salt', 'methane'];
const LITRE_MOLES = 1000 / molarMass('water');   // 55.6, which the slide rounds to "about 55"

export class WeighAMoleSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // each run ends; see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The molar-mass bench, one paragraph at a time. Water: 1 plus 1 plus 16, so a mole of water weighs 18 grams. ' +
    'Carbon dioxide: 12 plus 16 plus 16, so 44 grams. The seed\'s sugar: six carbons, twelve hydrogens and six ' +
    'oxygens, 72 plus 12 plus 96, so 180 grams. That number is the molar mass, and it is always in grams per mole. ' +
    'The equation 2 H2 plus O2 gives 2 H2O is a recipe in grams: 4 grams of hydrogen with 32 grams of oxygen make ' +
    '36 grams of water. Nine grams of water is half a mole, and a litre, 1000 grams, is about 55 moles.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Add it up again' },
    { type: 'button', id: 'recipe', label: 'Weigh the recipe' },
    { type: 'slider', id: 'moles', label: 'Moles of water:', min: 0.5, max: 3, step: 0.5, value: 1, suffix: ' mol' },
    { type: 'button', id: 'half', label: 'Weigh 9 g instead' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new MolarRig();
    this._moles = 1;
    this._found = false;
  }

  enter(stage) {
    this._found = false;
    const key = BEAT_KEY[stage] ?? 'water';
    // reset(), not restage(): "your weighings" is this beat's record, so a
    // lesson resumed on a later beat must not open on rows nobody weighed here.
    this._rig.reset(key, false);
    this._moles = 1;
    if (stage <= S_RULE) this._rig.run(key);
    else if (stage === S_RECIPE) this._rig.weighGrams(36);
    else if (stage === S_MOLES) this._rig.weighGrams(18);
  }

  isControlHidden(id) {
    if (id === 'again') return this.stage > S_RULE;
    if (id === 'recipe') return this.stage !== S_RECIPE;
    if (id === 'moles') return this.stage < S_MOLES;
    if (id === 'half') return this.stage !== S_LITRES;
    return false;
  }
  isControlDisabled() { return this._rig.busy; }
  getControlValue(id) { return id === 'moles' ? this._moles : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'again') this._rig.run(BEAT_KEY[this.stage] ?? 'water');
    else if (id === 'recipe') this._rig.weighGrams(36);
    else if (id === 'moles') {
      this._moles = value;
      this._rig.weighGrams(value * molarMass('water'));
    } else if (id === 'half') this._rig.weighGrams(9);
    this.requestUiUpdate?.();
  }

  update(d) {
    this._rig.step(d);
    // The lesson's last discovery: 9 g is exactly half of one mole.
    if (!this._found && this.stage === S_LITRES && !this._rig.busy && Math.abs(this._rig.grams - 9) < 0.05) {
      this._found = true;
      this.celebrate(L.rx + L.rw / 2, 205, 34);
    }
  }

  busy() { return this._rig.busy; }

  // -- drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const r = this._rig;
    const pop = r.age >= 0 && r.age < 0.3 ? (0.3 - r.age) / 0.3 : 0;
    if (this.stage === S_RULE) this._drawTable(ctx, c, t);
    else if (this.stage >= S_RECIPE) this._drawRecipe(ctx, c, t, pop);
    else this._drawSumBeat(ctx, c, t, pop);
    drawScale(ctx, c, {
      key: r.filled > 0.02 || r.grams > 0 ? r.key : null,
      grams: r.grams, fill: r.filled, t, pop,
    });
    this._drawCards(ctx, c, t, pop);
  }

  /** Beats 0-3: the molecule, the sum, and the three reading cards. */
  _drawSumBeat(ctx, c, t, pop) {
    const r = this._rig;
    drawWallCard(ctx, c, {});
    pill(ctx, c, MOLS[r.key].formula, L.cardX + 18, L.cardY + 4, { bg: c.s5, size: 15, align: 'left' });
    if (MOLS[r.key].small) drawMol(ctx, c, r.key, L.molX, L.molY, { t });
    else drawStacks(ctx, c, r.key, L.stackX, L.stackY, { t, pop: 1, colW: 84, rise: 0.9 });
    const q = popAt(this.age, 0.7);
    pill(ctx, c, atomPhrase(r.key), L.cardX + L.cardW / 2, L.footY, { bg: c.labelMuted, size: 14, ...(q ?? {}) });
    drawSumStrip(ctx, c, r.key, {
      x: L.sumX, y: L.sumY, shown: r.addends, slotPop: (i) => popAt(this.age, 0.3 + i * 0.2),
    });
  }

  /** Beats 0-2 and 5-6: the molar mass, the count, and a log of this run. */
  _drawCards(ctx, c, t, pop) {
    const r = this._rig;
    drawMassCard(ctx, c, r.key, { pop });
    const counted = r.shown > 0 || r.phase === 'count';
    drawCountCard(ctx, c, {
      count: counted ? r.shown.toFixed(2) : '0.00',
      countBg: counted ? c.good : c.warning,
      sub: counted ? this._countSub() : 'nothing on the pan yet',
      subBg: counted ? c.good : c.labelMuted,
      pop,
      big: this.stage < S_RECIPE,
    });
    if (this.stage < S_RECIPE) this._drawAdditionCard(ctx, c);
    else this._drawRecipeCard(ctx, c, t);
  }

  /** Beats 0-2: the sum, its total, and what a mole of it weighs. */
  _drawAdditionCard(ctx, c) {
    const r = this._rig;
    drawBenchCard(ctx, c, L.rx, L.cY, L.rw, L.cH, 'the addition');
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 16);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const line = Object.entries(MOLS[r.key].atoms)
      .map(([sym, n]) => `${n} x ${MASS[sym]}`).join('  +  ');
    ctx.fillText(line, L.rx + L.rw / 2, L.cY + 46);
    pill(ctx, c, '= ' + grams(molarMass(r.key)), L.rx + L.rw / 2, L.cY + 80, { bg: c.good, size: 17, display: true });
    pill(ctx, c, this._footNote(), L.rx + L.rw / 2, L.cY + 118, { bg: c.labelMuted, size: 14 });
  }

  /** Beats 4-6: the recipe in grams, the moles you asked for, the conversions. */
  _drawRecipeCard(ctx, c, t) {
    const r = this._rig;
    const title = this.stage === S_RECIPE ? 'the recipe in grams'
      : this.stage === S_MOLES ? 'count, then multiply'
        : 'the other way round';
    drawBenchCard(ctx, c, L.rx, L.cY, L.rw, L.cH, title);
    let y = L.cY + 40;
    if (this.stage === S_RECIPE) {
      const rows = [['2 H2', '4.0 g', c.s1], ['1 O2', '32.0 g', c.s1], ['2 H2O', '36.0 g', c.good]];
      for (const [a, b, col] of rows) {
        ctx.fillStyle = c.label;
        ctx.font = font(c, 700, 15);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(a, L.rx + 20, y);
        pill(ctx, c, b, L.rx + L.rw - 18, y, { bg: col, size: 14, align: 'right' });
        y += 30;
      }
      drawMark(ctx, c, L.rx + 34, y + 2, 'tick', c.good);
      pill(ctx, c, 'the balance agrees', L.rx + L.rw / 2 + 14, y + 2, { bg: c.good, size: 15 });
    } else if (this.stage === S_MOLES) {
      const n = this._moles;
      pill(ctx, c, n.toFixed(1) + ' mol', L.rx + L.rw / 2, y + 6, { bg: c.accent, size: 17, display: true });
      pill(ctx, c, 'x 18 g per mole', L.rx + L.rw / 2, y + 42, { bg: c.labelMuted, size: 15 });
      pill(ctx, c, '= ' + grams(n * molarMass('water')), L.rx + L.rw / 2, y + 78, { bg: c.good, size: 17, display: true });
    } else {
      const rows = [
        ['9.0 g', '0.50 mol', c.good],
        ['1000.0 g', LITRE_MOLES.toFixed(1) + ' mol', c.good],
        ['1.0 g', '0.06 mol', c.labelMuted],
      ];
      for (const [a, b, col] of rows) {
        ctx.fillStyle = c.label;
        ctx.font = font(c, 700, 15);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(a, L.rx + 20, y);
        pill(ctx, c, b, L.rx + L.rw - 18, y, { bg: col, size: 14, align: 'right' });
        y += 32;
      }
    }
  }

  _countSub() {
    if (this.stage === S_LITRES) return '9 g of 18 g';
    if (this.stage === S_MOLES) return `${this._moles} mol x 18 g`;
    if (this.stage === S_RECIPE) return 'two moles of water';
    return 'one mole of ' + MOLS[this._rig.key].tag;
  }

  _footNote() {
    if (this.stage === S_WATER) return 'one mole weighs 18 g';
    if (this.stage === S_CO2) return 'one mole weighs 44 g';
    if (this.stage === S_SUGAR) return 'one mole weighs 180 g';
    if (this.stage === S_MOLES) return 'the balance can weigh it';
    if (this.stage === S_LITRES) return 'about 55 moles in a litre';
    return 'grams per mole';
  }

  /** Beats 4-6: the equation as a recipe, with the grams it weighs out. */
  _drawRecipe(ctx, c, t, pop) {
    const litres = this.stage === S_LITRES;
    drawWallCard(ctx, c, {});
    pill(ctx, c, litres ? 'a litre of water' : '2 H2  +  O2  gives  2 H2O', L.cardX + L.cardW / 2, L.cardY + 4, {
      bg: c.accent, size: 15,
    });
    if (litres) {
      const j = drawJug(ctx, c, L.cardX + 78, L.cardY + L.cardH - 22, 146);
      pill(ctx, c, '1000 g', j.x + 92, j.top + 48, { bg: c.s1, size: 15 });
      pill(ctx, c, LITRE_MOLES.toFixed(1) + ' mol', j.x + 92, j.top + 82, { bg: c.good, size: 15 });
      pill(ctx, c, '1000 / 18', j.x + 92, j.top + 116, { bg: c.labelMuted, size: 14 });
    } else {
      this._drawRecipeRow(ctx, c, t);
    }
  }

  /** The three weighed amounts, as tile groups with their grams under them. */
  _drawRecipeRow(ctx, c, t) {
    const r = this._rig;
    const items = [
      { syms: ['H', 'H'], g: 4, x: 72 },
      { syms: ['O', 'O'], g: 32, x: 175 },
      { syms: ['O', 'H', 'H'], g: 36, x: 268 },
    ];
    const bob = Math.sin(t * 1.4) * 1.2;
    items.forEach((it, i) => {
      const w = (it.syms.length - 1) * 34;
      it.syms.forEach((sym, k) => {
        drawTile(ctx, c, sym, it.x - w / 2 + k * 34, 118 + bob, { r: 15, showMass: false });
      });
      const lit = i < 2 ? r.grams >= 4 && r.grams >= 32 : r.grams >= 35.5;
      pill(ctx, c, grams(it.g), it.x, 168, { bg: lit ? c.good : c.labelMuted, size: 16, display: true });
    });
    drawPlus(ctx, c, 124, 150, c.labelMuted);
    drawArrow(ctx, c, 206, 236, 150, c.labelMuted);
    const q = popAt(this.age, 0.5);
    pill(ctx, c, '4 + 32 = 36', L.cardX + L.cardW / 2, L.footY, { bg: c.good, size: 16, ...(q ?? {}) });
  }

  /** Beat 3: the rule, with every molecule the lesson names in one table. */
  _drawTable(ctx, c, t) {
    const r = this._rig;
    drawWallCard(ctx, c, {});
    pill(ctx, c, MOLS[r.key].formula, L.cardX + 18, L.cardY + 4, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'grams per mole', L.cardX + L.cardW - 18, L.cardY + 4, { bg: c.warning, size: 14, align: 'right' });
    let y = L.cardY + 40;
    for (const k of TABLE) {
      const m = MOLS[k];
      const on = k === r.key;
      if (on) {
        rr(ctx, L.cardX + 12, y - 15, L.cardW - 24, 30, 8);
        ctx.fillStyle = mix(c.bgDeep, tileCol(c, Object.keys(m.atoms)[0]), 0.22);
        ctx.fill();
      }
      ctx.fillStyle = on ? c.label : c.labelMuted;
      ctx.font = font(c, on ? 800 : 700, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.formula, L.cardX + 24, y);
      ctx.font = font(c, 700, 14);
      ctx.fillText(m.tag, L.cardX + 100, y);
      pill(ctx, c, grams(molarMass(k)), L.cardX + L.cardW - 18, y, {
        bg: on ? c.good : c.labelMuted, size: 14, align: 'right',
      });
      y += 28;
    }
  }
}
