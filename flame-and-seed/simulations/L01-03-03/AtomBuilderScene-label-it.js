/**
 * AtomBuilderScene-label-it - blk-l01-03-03-s05 (what-if). Swap ordinary
 * hydrogen in the water for the heavy kind, take the water apart, and see
 * which of the two gases carries it home.
 *
 * Beats (the slide's STEP sentinels):
 *   0 setup - Kabir's question: put a heavy hydrogen atom into water, can you
 *             find it again afterwards? Every control is hidden; the learner
 *             plants a guess on the two answers.
 *   1 run   - the dial. OFF is ordinary water, ON is water whose hydrogen is
 *             the heavy kind, with one of those atoms ringed so the eye can
 *             follow it. Split the water: the oxygen is the same either way,
 *             the hydrogen is twice as heavy, and the beam says so.
 *   2 nails - the tagged atom sitting in the hydrogen, and the two labels that
 *             say what an isotope is.
 *
 * Canvas: bubbles climbing out of a beaker, a beam that tips, and one atom
 * that travels. The lesson has not met the word for the machine yet, so the
 * scene does not use it: two plates stand in the water and the gas appears.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, alpha } from '../shared/StoryKit.js';
import {
  CELL, Cell, GRAMS, drawBeaker, drawPlate, drawTerminal, drawGasJar, drawBalanceRig,
  drawWeight, drawTracer, grams,
} from './AtomKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const SHELF = 470;
/** The oxygen jar stands apart on the bench: it is the one that never changes. */
const O2 = { x: 612, base: SHELF };
const ANSWERS = [
  { id: 'yes', text: 'yes, find it', x: 270 },
  { id: 'no', text: 'no, lost it', x: 470 },
];
const ANSWER_Y = 150;

export class AtomBuilderSceneLabelIt extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Heavy hydrogen, a hydrogen atom with one neutron instead of none, put into water. The dial swaps ordinary water ' +
    'for heavy water. Taking the water apart makes hydrogen and oxygen either way, and the oxygen weighs 16.0 grams in ' +
    'both cases. The hydrogen is the one that changes: 2.0 grams from ordinary water, 4.0 grams from heavy water, which ' +
    'is twice as heavy against the same 2.0 gram standard weight on the balance. The tagged heavy atom rides out with ' +
    'the hydrogen and is nowhere in the oxygen, so it can be found again on the balance without changing the story.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Heavy hydrogen: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Heavy hydrogen: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'split', label: 'Split the water' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new Cell();
    this.mode = 'off';
    this._guess = null;
    this._dialled = false;
    this._weighPop = -1;    // -1 not yet weighed, else seconds since the weighing landed
    this._foundAt = -1;     // whether the tagged atom has reached the hydrogen
  }

  enter(stage) {
    // The takeaway beat concludes from the weighing, so it has to arrive with
    // the weighing still on the balance. Keep the finished split, and start one
    // if the learner reached the conclusion without pressing the button.
    if (stage === S_NAILS) {
      if (!this._cell.made && !this._cell.busy) this._cell.run(this.mode === 'on');
      return;
    }
    this._cell.reset(this.mode === 'on');
    this._weighPop = -1;
    this._foundAt = -1;
    if (stage === S_SETUP) this._guess = null;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id === 'split' && this._cell.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      // On the takeaway beat a dial turn re-weighs instead of clearing: the
      // learner is being asked to read the balance, not to empty it.
      if (this.stage === S_NAILS) this._cell.run(id === 'on');
      else this._cell.reset(id === 'on');
      this._weighPop = -1;
      this._foundAt = -1;
    } else {
      this._cell.run(this.mode === 'on');
      this._weighPop = -1;
      this._foundAt = -1;
    }
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (this.stage !== S_SETUP) return;
    const hit = ANSWERS.find((a) => Math.abs(p.x - a.x) < 86 && Math.abs(p.y - ANSWER_Y) < 22);
    if (!hit) return;
    this._guess = hit.id;
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._cell.step(d) === 'done') this._weighPop = 0;
    if (this._weighPop >= 0) this._weighPop = Math.min(1, this._weighPop + d);
    if (this._foundAt < 0 && this._cell.arrived) {
      this._foundAt = 1;
      this.celebrate(334, 320, 30);
    }
  }

  busy() { return this._cell.busy; }

  draw(ctx, c, t) {
    const cell = this._cell;
    const heavy = this.mode === 'on';
    drawWall(ctx, c);
    drawShelf(ctx, c, 16, 664, SHELF);
    drawBeaker(ctx, c, { full: cell.made });
    drawPlate(ctx, c, CELL.plateL, { bend: 14, to: 102 });
    drawPlate(ctx, c, CELL.plateR, { bend: -14, to: 122 });
    drawTerminal(ctx, c, 112, 150);
    this._drawBubbles(ctx, c);
    // The hydrogen is the sample; it outweighs the standard only when the
    // water's hydrogen was the heavy kind, so that is the only thing the tip says.
    const pans = drawBalanceRig(ctx, c, cell.tip * (heavy ? -1 : 0));
    drawWeight(ctx, c, pans.r[0], pans.r[1]);
    this._drawJars(ctx, c, pans, heavy);
    this._drawTracer(ctx, c, t, pans, heavy);
    this._drawReadings(ctx, c, heavy);
    if (this.stage === S_SETUP) this._drawGuess(ctx, c, t);
    else this._drawLine(ctx, c, t);
  }

  _drawBubbles(ctx, c) {
    for (const b of this._cell.bubbles) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.glass, 0.8);
      ctx.fill();
    }
  }

  _drawJars(ctx, c, pans, heavy) {
    const g = this._cell;
    drawGasJar(ctx, c, pans.l[0], pans.l[1], g.levelH, heavy ? c.warning : c.glass);
    drawGasJar(ctx, c, O2.x, O2.base, g.levelO, c.s7);
    pill(ctx, c, 'hydrogen', pans.l[0], 240, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'oxygen', O2.x, 348, { bg: c.labelMuted, size: 14 });
    drawWeightLabel(ctx, c, pans.r[0], heavy);
    if (this._weighPop < 0) return;
    const q = popAt(this._weighPop, 0);
    if (q) {
      pill(ctx, c, grams(heavy ? GRAMS.heavy : GRAMS.light), pans.l[0], pans.l[1] - 68,
        { bg: heavy ? c.warning : c.labelMuted, size: 18, display: true, ...q });
    }
    const q2 = popAt(this._weighPop, 0.3);
    if (q2) pill(ctx, c, grams(GRAMS.oxygen), O2.x, 424, { bg: c.labelMuted, size: 18, display: true, ...q2 });
  }

  /** The tagged atom's trip: up out of the water and into the hydrogen jar. */
  _drawTracer(ctx, c, t, pans, heavy) {
    if (!heavy) return;
    const k = this._cell.path;
    const x = k < 0.5 ? 196 + (pans.l[0] - 196) * (k / 0.5) : pans.l[0];
    const y = 410 - (410 - (pans.l[1] - 36)) * k;
    drawTracer(ctx, c, x, y, 11, { t, alpha: this._foundAt < 0 ? 0.4 + 0.6 * Math.min(1, k * 3) : 1 });
  }

  _drawReadings(ctx, c, heavy) {
    pill(ctx, c, heavy ? `heavy water: ${grams(GRAMS.heavyWater)}` : `water: ${grams(GRAMS.water)}`,
      CELL.beaker.x, 404, { bg: heavy ? c.warning : c.water, size: 15 });
    if (this._cell.made) {
      const chip = heavy ? 'heavier: +2.0 g' : 'balanced';
      pill(ctx, c, chip, CELL.beaker.x, 372, { bg: heavy ? c.good : c.labelMuted, size: 14 });
    }
    if (this._cell.made) pill(ctx, c, 'unchanged', O2.x, 262, { bg: c.labelMuted, size: 14 });
  }

  _drawGuess(ctx, c, t) {
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    pill(ctx, c, 'a heavy atom changes nothing', 340, 44, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'predict: find the heavy one?', 340, 90, { bg: c.warning, size: 15 });
    for (const a of ANSWERS) {
      const on = this._guess === a.id;
      pill(ctx, c, a.text, a.x, ANSWER_Y, {
        bg: on ? (a.id === 'yes' ? c.good : c.warning) : c.accent,
        size: 15, scale: on ? 1.08 : 1, ...(on ? {} : pulse),
      });
    }
  }

  _drawLine(ctx, c, t) {
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (this._cell.busy) {
      pill(ctx, c, 'taking it apart', 340, 500, { bg: c.accent, size: 15 });
      return;
    }
    if (this.stage === S_NAILS) {
      const q = popAt(this.age, 0.3), q2 = popAt(this.age, 0.9);
      if (q) pill(ctx, c, 'a label, not a change', 240, 500, { bg: c.good, size: 15, ...q });
      if (q2) pill(ctx, c, this.mode === 'on' ? 'found in the hydrogen' : 'turn the dial on', 480, 500,
        { bg: this.mode === 'on' ? c.warning : c.accent, size: 15, ...q2 });
      return;
    }
    if (!this._dialled) pill(ctx, c, 'turn the dial', 340, 500, { bg: c.accent, size: 15, ...pulse });
    else if (!this._cell.made) pill(ctx, c, 'split the water', 340, 500, { bg: c.accent, size: 15, ...pulse });
    else pill(ctx, c, this.mode === 'on' ? 'one atom, one place' : 'same water either way', 340, 500,
      { bg: this.mode === 'on' ? c.warning : c.labelMuted, size: 15 });
  }
}

/** The standard the hydrogen is weighed against, named once and left alone. */
function drawWeightLabel(ctx, c, x) {
  pill(ctx, c, `standard ${grams(GRAMS.standard)}`, x, 300, { bg: c.labelMuted, size: 14 });
}
