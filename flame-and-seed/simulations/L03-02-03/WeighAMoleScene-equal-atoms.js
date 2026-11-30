/**
 * WeighAMoleScene (preset: equal-atoms) - blk-l03-02-03-s05 (what-if). Kabir's
 * world, where every atom weighs exactly 1. The dial is his rule; with it on,
 * a molar mass is just a count of atoms, a mole of water is 3 g, and the
 * methane recipe weighs a different set of grams.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup - the prediction, forced before the dial appears: does 18 g of
 *             water still hold one mole?
 *   1 run   - the dial. Real masses on one side, every atom = 1 on the other,
 *             with the whole table and the recipe beside them.
 *   2 nails - the molar mass depends on the real masses, and the answer to the
 *             prediction, marked.
 *
 * Canvas: the same tiles, the same balance, and a two-column board that
 * rewrites itself when the dial turns. Labels are chips; the verdict is a
 * tick or a cross, drawn as strokes.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font } from '../shared/StoryKit.js';
import {
  L, MOLS, MASS, molarMass, atomPhrase, methaneBurn, drawBench, drawTile,
  drawScale, drawMassCard, drawCountCard, drawWallCard, drawBenchCard, drawMark, MolarRig, grams,
} from './MoleKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const TABLE = ['water', 'co2', 'sugar', 'salt', 'methane', 'urea'];
const EQUAL_MOLES = 18 / molarMass('water', true);   // 6: the answer to the prediction

export class WeighAMoleSceneEqualAtoms extends StoryScene {
  static CONTINUOUS = false;      // the board rewrite is a run; see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's equal-atom world, where every atom weighs exactly 1. Water is then 3 grams a mole, so 18 grams of water " +
    'holds six moles, not one. The seed\'s sugar becomes 24, methane 5. The recipe for burning methane still balances - ' +
    '5 plus 4 makes 3 plus 6 - but in different grams. Molar mass depends on the real, unequal masses of the atoms. ' +
    "Counting by weighing still works in his world, because his atoms of a kind weigh the same too. What changes is the table.";

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Real atom masses: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Real atom masses: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'real', label: 'Weigh 18 g of water' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new MolarRig();
    this.mode = 'off';
    this._dialled = false;
    this._pred = null;
    this._found = false;
  }

  enter(stage) {
    const on = this.mode === 'on' && stage !== S_SETUP;
    this._rig.reset('water', on);
    if (stage === S_RUN || stage === S_NAILS) this._rig.weighGrams(18);
  }

  isControlHidden(id) {
    if (id === 'real') return this.stage === S_SETUP;
    return this.stage === S_SETUP;      // the dial is hidden until the bet is in
  }
  // The dial is a mode switch and stays live: turning it mid-weigh interrupts
  // and re-weighs. Only the "weigh 18 g" button waits for the rig to settle,
  // and disabling it while a run is in flight silently ate the first click.
  isControlDisabled(id) { return id === 'real' && this._rig.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._rig.equal = id === 'on';
      this._rig.weighGrams(18);
    } else if (id === 'real') this._rig.weighGrams(18);
    this.requestUiUpdate?.();
  }

  update(d) {
    this._rig.step(d);
    // Celebrate the discovery, not the button: the learner has turned the dial
    // and read that 18 g is six moles in Kabir's world.
    if (!this._found && this._dialled && this.mode === 'on' && !this._rig.busy) {
      this._found = true;
      this.celebrate(L.cardX + L.cardW / 2, 170, 34);
    }
  }

  busy() { return this._rig.busy; }

  // -- the forced bet -----------------------------------------------------------

  /**
   * All controls are hidden on the setup beat, so the prediction is committed
   * by tapping one of the two chips drawn on the bench.
   */
  pointerUp(p) {
    if (this.stage !== S_SETUP || this._pred) return;
    for (const o of [{ id: 'no', x: 118 }, { id: 'yes', x: 232 }]) {
      if (Math.abs(p.x - o.x) < 62 && Math.abs(p.y - 300) < 22) {
        this._pred = o.id;
        this.requestUiUpdate?.();
      }
    }
  }

  // -- drawing -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const r = this._rig;
    const on = this.mode === 'on' && this.stage !== S_SETUP;
    const pop = r.age >= 0 && r.age < 0.3 ? (0.3 - r.age) / 0.3 : 0;
    this._drawWall(ctx, c, t, on);
    drawScale(ctx, c, { key: r.filled > 0.02 ? 'water' : null, grams: r.grams, fill: r.filled, t, pop });
    if (this.stage === S_SETUP) this._drawBet(ctx, c, t);
    else this._drawBoard(ctx, c, t, on, pop);
  }

  /** The same wall card, rewritten in whichever world's masses are in force. */
  _drawWall(ctx, c, t, on) {
    drawWallCard(ctx, c, {});
    pill(ctx, c, on ? 'every atom weighs 1' : 'H2O', L.cardX + 18, L.cardY + 4, {
      bg: on ? c.warning : c.s5, size: 15, align: 'left',
    });
    // Two hydrogens and one oxygen, spread so no mass badge lands on a tile.
    const spots = [[116, 112], [116, 180], [212, 146]];
    let i = 0;
    for (const [sym, n] of Object.entries(MOLS.water.atoms)) {
      for (let k = 0; k < n; k++, i++) {
        drawTile(ctx, c, sym, spots[i][0], spots[i][1], { r: 17, mass: on ? 1 : MASS[sym] });
      }
    }
    pill(ctx, c, atomPhrase('water'), L.cardX + L.cardW / 2, L.footY, { bg: c.labelMuted, size: 14 });
  }

  /** Setup beat: the question, and the two answers, tappable. */
  _drawBet(ctx, c, t) {
    drawBenchCard(ctx, c, L.rx, L.aY, L.rw, 150, 'Kabir\'s rule');
    pill(ctx, c, 'one mole of water', L.rx + L.rw / 2, L.aY + 52, { bg: c.labelMuted, size: 16 });
    pill(ctx, c, grams(molarMass('water')), L.rx + L.rw / 2, L.aY + 84, { bg: c.s1, size: 18, display: true });
    pill(ctx, c, 'he says 3 g, because every atom is 1', L.rx + L.rw / 2, L.aY + 120, { bg: c.warning, size: 14 });
    // the forced prediction
    pill(ctx, c, 'does 18 g still hold one mole?', L.rx + L.rw / 2, 268, {
      bg: c.accent, size: 15, scale: this._pred ? 1 : 1 + 0.04 * Math.sin(t * 5),
    });
    // The answer is not printed here: the bet is a bet, and the nails beat is
    // where it is marked.
    for (const [id, x] of [['no', 118], ['yes', 232]]) {
      const picked = this._pred === id;
      pill(ctx, c, id, x, 300, {
        bg: picked ? c.accent : c.labelMuted,
        size: 17, display: true, scale: picked ? 1.12 : 1,
      });
    }
    if (this._pred) {
      const q = popAt(this.age, 0.2);
      pill(ctx, c, 'locked in', L.rx + L.rw / 2, 332, { bg: c.labelMuted, size: 13, ...(q ?? {}) });
    }
  }

  /**
   * Run beat: the whole table in both worlds. Nails beat: the same equation,
   * weighed out in his grams, with the prediction marked.
   */
  _drawBoard(ctx, c, t, on, pop) {
    const r = this._rig;
    drawMassCard(ctx, c, 'water', { equal: on, pop });
    const shown = r.shown;
    drawCountCard(ctx, c, {
      count: shown > 0 ? shown.toFixed(2) : '0.00',
      countBg: on ? c.warning : c.good,
      sub: on ? '18 g in his world' : '18 g of real water',
      subBg: on ? c.warning : c.good,
      pop,
    });
    if (this.stage === S_NAILS) this._drawNails(ctx, c, on);
    else this._drawTable(ctx, c, on);
  }

  /** The run beat: every molecule the lesson names, in both worlds. */
  _drawTable(ctx, c, on) {
    drawBenchCard(ctx, c, L.rx, L.cY, L.rw, L.cH, 'the molar mass table');
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 13);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('real', L.rx + 150, L.cY + 30);
    ctx.fillText('every atom = 1', L.rx + L.rw - 18, L.cY + 30);
    let y = L.cY + 48;
    for (const k of TABLE) {
      ctx.fillStyle = c.label;
      ctx.font = font(c, 700, 13);
      ctx.textAlign = 'left';
      ctx.fillText(MOLS[k].tag, L.rx + 20, y);
      pill(ctx, c, grams(molarMass(k)), L.rx + 150, y, { bg: c.s1, size: 13, align: 'right' });
      pill(ctx, c, molarMass(k, true) + '', L.rx + L.rw - 18, y, {
        bg: on ? c.warning : c.labelMuted, size: 13, align: 'right',
      });
      y += 19;
    }
  }

  /** The nails beat: the recipe in his grams, and the prediction marked. */
  _drawNails(ctx, c, on) {
    const burn = methaneBurn(on);
    const x = L.rx, y = L.cY, w = L.rw, h = L.cH;
    drawBenchCard(ctx, c, x, y, w, h, 'the same recipe, his grams');
    pill(ctx, c, 'CH4 + 2 O2 gives CO2 + 2 H2O', x + w / 2, y + 36, { bg: c.labelMuted, size: 14 });
    const rows = [
      ['in', `${burn.lh} g + ${burn.lo} g`, c.s1],
      ['out', `${burn.rc} g + ${burn.rw} g`, c.good],
    ];
    let yy = y + 68;
    for (const [a, b, col] of rows) {
      ctx.fillStyle = c.label;
      ctx.font = font(c, 700, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(a, x + 24, yy);
      pill(ctx, c, b, x + w - 20, yy, { bg: col, size: 14, align: 'right' });
      yy += 28;
    }
    const ok = burn.sumL === burn.sumR;
    drawMark(ctx, c, x + 34, yy + 6, ok ? 'tick' : 'cross', ok ? c.good : c.bad);
    pill(ctx, c, ok ? 'still adds up' : 'does not balance', x + w / 2 + 12, yy + 6, {
      bg: ok ? c.good : c.bad, size: 14,
    });
    if (this._pred) {
      const right = this._pred === 'no';
      drawMark(ctx, c, x + 34, yy + 40, right ? 'tick' : 'cross', right ? c.good : c.bad);
      pill(ctx, c, right ? '18 g is 6 moles here' : '18 g is not one mole here', x + w / 2 + 12, yy + 40, {
        bg: right ? c.good : c.bad, size: 14,
      });
    }
  }
}
