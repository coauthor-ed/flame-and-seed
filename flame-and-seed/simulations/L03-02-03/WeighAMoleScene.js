/**
 * WeighAMoleScene - blk-l03-02-03-s02 (observe). Build a molecule out of atom
 * tiles, read the sum, then weigh one mole of it on Ajji's balance and read
 * the count nobody can really make.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens    - tiles carry the real masses; the balance is real; the count is imaginary.
 *   1 Build   - two hydrogen tiles and one oxygen: 1 + 1 + 16.
 *   2 Weigh   - 18 g of water, and the count lands on one mole.
 *   3 Three   - carbon dioxide, then the seed's sugar, weighed out one mole each.
 *   4 Back    - the other way round: 9 g of water is half a mole.
 *
 * Canvas: the tiles land one at a time, the load pours onto the pan and the
 * reading climbs, so the sum and the balance are the motion. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt } from '../shared/StoryKit.js';
import {
  L, MOLS, MOL_KEYS, atomPhrase, drawBench, drawTile, drawMol, drawSlots, drawStacks, drawSumStrip, drawScale,
  drawMassCard, drawCountCard, drawLogCard, drawWallCard, tileCol, MolarRig, grams,
} from './MoleKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_BUILD = 1, S_WEIGH = 2, S_THREE = 3, S_BACK = 4;

export class WeighAMoleScene extends StoryScene {
  static CONTINUOUS = false;      // comes to rest between runs: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Build a molecule from atom tiles and read the sum, then weigh one mole of it. Water is two hydrogen tiles and ' +
    'one oxygen: 1 plus 1 plus 16, so one mole of water weighs 18 grams. Carbon dioxide is 12 plus 16 plus 16, so 44 ' +
    "grams. The seed's sugar is six carbons, twelve hydrogens and six oxygens: 72 plus 12 plus 96, so 180 grams. " +
    'Turned round, 9 grams of water is half a mole.';

  static CONTROLS = [
    { type: 'select', id: 'mol', label: 'Build:', options: MOL_KEYS.map((k) => ({ value: k, label: MOLS[k].tag })) },
    { type: 'button', id: 'weigh', label: 'Weigh out one mole' },
    { type: 'button', id: 'half', label: 'Put 9 g on instead' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new MolarRig();
    this._celebrated = false;
    this._threeStart = 0;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => drawTile(g, c, 'O', x, y, { r: 13, showMass: false }), text: 'tiles carry real masses', sub: 'H 1, C 12, O 16' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fillStyle = c.good; g.fill(); }, text: 'the balance is real', sub: 'Ajji\'s own, reading to 0.1 g' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.strokeStyle = c.warning; g.lineWidth = 3; g.stroke(); g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fillStyle = c.warning; g.fill(); }, text: 'the count is imaginary', sub: 'nothing can count a mole' },
    ];
  }

  enter(stage) {
    // Every beat owns its own card. The log is the learner's record, so a log
    // carried across beats is a record of weighings that may never have been
    // made here - and the celebration counts its own two rows either way.
    this._celebrated = false;
    this._rig.reset(stage === S_THREE ? 'co2' : 'water', false);
    this._threeStart = 0;
    if (stage === S_WEIGH || stage === S_THREE) this._rig.run(this._rig.key);
    // Beat 4 turns the sum round: it is already read, so it stays on screen.
    if (stage === S_BACK) this._rig.addends = this._rig.addendTotal;
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'mol') return this.stage >= S_BACK;
    if (id === 'half') return this.stage !== S_BACK;
    if (id === 'weigh') return this.stage === S_BACK;
    return false;
  }
  isControlDisabled(id) { return id !== 'mol' && this._rig.busy; }
  getControlValue(id) { return id === 'mol' ? this._rig.key : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'mol' && MOLS[value]) this._rig.run(value);
    else if (id === 'weigh') this._rig.run(this._rig.key);
    else if (id === 'half') this._rig.weighGrams(9);
    this.requestUiUpdate?.();
  }

  update(d) {
    this._rig.step(d);
    // The resolve: carbon dioxide AND the seed's sugar both weighed, on top of
    // the water from the previous beat.
    const need = (this._threeStart ?? 0) + 2;
    if (!this._celebrated && this.stage === S_THREE && this._rig.log.length >= need) {
      this._celebrated = true;
      this.celebrate(L.cardX + L.cardW / 2, 170, 34);
    }
  }

  busy() { return this._rig.busy; }

  // -- drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const r = this._rig;
    const pop = r.age >= 0 && r.age < 0.3 ? (0.3 - r.age) / 0.3 : 0;
    const lens = this.stage === S_LENS;
    this._drawWall(ctx, c, t, lens);
    drawScale(ctx, c, { key: r.filled > 0.02 ? r.key : null, grams: r.grams, fill: r.filled, t, pop });
    this._drawReadCards(ctx, c, t, pop);
    if (lens) return;
    this._drawSum(ctx, c, t);
    this._drawPrompt(ctx, c, t);
  }

  /**
   * The wall card: the empty slots before the Lens, the molecule after it, or
   * the element stacks when the molecule is too big to draw tile by tile.
   */
  _drawWall(ctx, c, t, lens) {
    const r = this._rig;
    drawWallCard(ctx, c, {});
    const q = popAt(this.age, 0.15);
    pill(ctx, c, MOLS[r.key].formula, L.cardX + 18, L.cardY + 4, {
      bg: c.s5, size: 15, align: 'left', ...(lens ? null : (q ?? {})),
    });
    if (lens) {
      drawSlots(ctx, c, r.key, L.molX, L.molY);
      return;
    }
    if (MOLS[r.key].small) drawMol(ctx, c, r.key, L.molX, L.molY, { t, equal: r.equal });
    else drawStacks(ctx, c, r.key, L.stackX, L.stackY, { t, pop: 1, colW: 84, rise: 0.9 });
    if (lens) return;
    const q2 = popAt(this.age, 0.6);
    pill(ctx, c, atomPhrase(r.key), L.cardX + L.cardW / 2, L.footY, {
      bg: c.labelMuted, size: 14, ...(q2 ?? {}),
    });
  }

  /** The sum strip under the wall, one addend chip at a time. */
  _drawSum(ctx, c, t) {
    const r = this._rig;
    const shown = r.addends;
    // With nothing built yet the strip is simply absent; the pulsing prompt
    // above already says what to do, and two chips saying it looked like a bug.
    if (!shown && !r.busy) return;
    drawSumStrip(ctx, c, r.key, {
      x: L.sumX, y: L.sumY, shown, equal: r.equal,
      slotPop: (i) => popAt(this.age, 0.25 + i * 0.22),
    });
  }

  _drawReadCards(ctx, c, t, pop) {
    const r = this._rig;
    drawMassCard(ctx, c, r.key, { equal: r.equal, pop });
    const counted = r.phase === 'count' || r.shown > 0;
    drawCountCard(ctx, c, {
      count: counted ? r.shown.toFixed(2) : '0.00',
      countBg: counted ? c.good : c.warning,
      sub: counted
        ? (this.stage === S_BACK ? '9 g of 18 g' : 'one mole of ' + MOLS[r.key].tag)
        : 'nothing on the pan yet',
      subBg: counted ? (this.stage === S_BACK ? c.warning : c.good) : c.labelMuted,
      pop,
    });
    drawLogCard(ctx, c, {
      title: 'your weighings',
      empty: this.stage === S_LENS ? '' : 'nothing weighed yet',
      rows: r.log.map((e) => ({
        formula: MOLS[e.key].formula,
        dot: tileCol(c, Object.keys(MOLS[e.key].atoms)[0]),
        reading: `${grams(e.grams)} -> ${e.moles.toFixed(2)} mol`.replace('->', '\u2192'),
        bg: e.equal ? c.warning : c.s1,
      })),
    });
  }

  /** The one thing to do on this beat, as a pulsing chip. */
  _drawPrompt(ctx, c, t) {
    const r = this._rig;
    let msg = null;
    if (this.stage === S_BUILD) msg = 'build water, then read the sum';
    else if (this.stage === S_WEIGH) msg = r.busy ? null : 'weigh out one mole';
    else if (this.stage === S_THREE) msg = r.busy ? null : 'build carbon dioxide, then the sugar';
    else if (this.stage === S_BACK) msg = r.busy ? null : 'put 9 g on the balance';
    if (!msg) return;
    pill(ctx, c, msg, L.cardX + L.cardW / 2, L.stateY, {
      bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5),
    });
  }
}
