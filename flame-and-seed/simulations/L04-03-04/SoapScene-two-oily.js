/**
 * SoapScene-two-oily - blk-l04-03-04-s03 (what-if). Kabir's greasy plate on the
 * counter and a jug of water. The learner first has to say whether any of his
 * three soaps will clean it, then turns the dial: the wash always runs the same
 * way, and only the soap in the water changes.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the greasy plate, Kabir holding it up, and the question. Every
 *              control is hidden, so the prediction has to be made first.
 *   1 run   - the dial. Two oily ends: the molecules are squeezed out of the
 *              water, float as a scum, join the grease and make it bigger.
 *              Two watery ends: they dissolve in the water and never touch the
 *              grease. Real soap: the tails burrow in and the water carries the
 *              drop off the plate. A running card records all three.
 *   2 nails - one end in the oil, one end in the water, and the water can carry
 *              the oil. The dial stays live.
 *
 * Canvas: the jug tips, the stream falls, the film sweeps the plate and the
 * grease slides off it. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, font } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  SOAPS, SOAP_ORDER, PlateRig, drawCounter, drawBottle, drawPanel, tick, cross,
} from './SoapKit.js';

const STEP_SETUP = 0, STEP_RUN = 1, STEP_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: STEP_SETUP, dwellMs: null }],
  [{ idx: STEP_RUN, dwellMs: null }],
  [{ idx: STEP_NAILS, dwellMs: null }],
];

const PLATE = { x: 330, y: 336, rx: 188, ry: 54 };
const CARD = { x: 344, y: 34, w: 320, h: 178 };
const BOTTLE_X = 586;
const GOOD = { clean: 1, greasier: -1, greasy: -1 };
const BIG = {
  clean: 'the grease is lifted off',
  greasier: 'the grease is bigger',
  greasy: 'the plate is as greasy as it was',
};
const WHAT = {
  clean: 'lifted off',
  greasier: 'grease grew',
  greasy: 'as greasy',
};

export class SoapSceneTwoOily extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy() - one wash
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A greasy plate on the counter and a jug of water. Turn the dial to choose which soap Kabir made, and the ' +
    'water washes the plate. With two oily ends, the soap is squeezed out of the water, floats as a scum on top, ' +
    'joins the grease and leaves it bigger. With two watery ends the soap dissolves in the water and never touches ' +
    'the grease, which is still there afterwards. Only real soap, with one charged end and one oily end, lifts the ' +
    'grease off the plate and carries it away with the water.';

  static CONTROLS = [
    { type: 'button', id: 'oily', label: "Kabir's soap: two oily ends", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'watery', label: "Kabir's soap: two watery ends", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'real', label: 'The real soap: one each', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run the wash again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._wash = new PlateRig(PLATE, {});
    this._tried = { real: null, oily: null, watery: null };
    this._doneAge = -1;
    this._cheered = false;
    this.mode = 'oily';
  }

  enter(stage) {
    this._wash.reset();
    this._wash.kind = stage === STEP_NAILS ? 'real' : 'oily';
    this.mode = this._wash.kind;
    this._tried = { real: null, oily: null, watery: null };
    this._doneAge = -1;
    this._cheered = false;
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------

  isControlHidden(id) { return this.stage === STEP_SETUP; }

  isControlDisabled() { return this._wash.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') this._wash.run();
    else {
      this.mode = id;
      this._wash.setSoap(id);
      this._wash.run();
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------------

  update(d) {
    this._wash.step(d);
    if (this._wash.result && this._tried[this.mode]?.word !== WHAT[this._wash.result]) {
      this._tried[this.mode] = { word: WHAT[this._wash.result], good: GOOD[this._wash.result] > 0 };
      this._doneAge = 0;
      this.requestUiUpdate?.();
    }
    if (this._doneAge >= 0) this._doneAge += d;
    if (!this._cheered && this._doneAge > 0.7 && SOAP_ORDER.every((k) => this._tried[k])) {
      this._cheered = true;
      this.celebrate(PLATE.x, PLATE.y - 70, 30);
    }
  }

  busy() { return this._wash.busy; }

  // -- Draw ------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawCounter(ctx, c);
    const setup = this.stage === STEP_SETUP;
    drawKabir(ctx, c, 74, 396, 0.92, setup ? 'think' : this.mode === 'real' ? 'proud' : 'oops', t);
    this._wash.draw(ctx, c, t);
    drawBottle(ctx, c, BOTTLE_X, 392, 0.9, { face: true, mood: this.mode === 'real' ? 'happy' : 'worry' });
    pill(ctx, c, setup ? 'which one cleans?' : SOAPS[this.mode].note, BOTTLE_X, 314, { bg: c.accent, size: 14 });

    this._card(ctx, c, t);
    if (setup) this._setupChips(ctx, c, t);
    else {
      pill(ctx, c, `soap: ${SOAPS[this.mode].label}`, 16, 30, { bg: c.accent, size: 15, align: 'left' });
      this._verdict(ctx, c, t);
    }
    if (this.stage === STEP_NAILS) this._nails(ctx, c, t);
  }

  /** The running record: one row per soap, filled in as the learner tries it. */
  _card(ctx, c, t) {
    drawPanel(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, 'three soaps, one plate', CARD.x + 14, CARD.y + 24, { bg: c.labelMuted, size: 14, align: 'left' });
    for (let i = 0; i < SOAP_ORDER.length; i++) {
      const k = SOAP_ORDER[i];
      const y = CARD.y + 74 + i * 40;
      const on = this.mode === k;
      ctx.fillStyle = on ? c.label : c.labelMuted;
      ctx.font = font(c, on ? 800 : 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(SOAPS[k].label, CARD.x + 16, y);
      const got = this._tried[k];
      if (!got) {
        pill(ctx, c, 'not tried', CARD.x + CARD.w - 14, y, { bg: c.labelMuted, size: 14, align: 'right' });
        continue;
      }
      const p = pill(ctx, c, got.word, CARD.x + CARD.w - 16, y, {
        bg: got.good ? c.good : c.bad, size: 14, align: 'right',
      });
      (got.good ? tick : cross)(ctx, p.x0 - 15, y, 7, got.good ? c.good : c.bad);
    }
  }

  _setupChips(ctx, c, t) {
    const q = popAt(this.age, 0.3);
    if (q) pill(ctx, c, 'predict first', 190, 50, { bg: c.accent, size: 15, ...q });
    const q2 = popAt(this.age, 0.7);
    if (q2) pill(ctx, c, 'does it clean the grease?', 190, 88, { bg: c.warning, size: 17, ...q2 });
    const q3 = popAt(this.age, 1.2);
    if (q3) pill(ctx, c, 'three soaps, one greasy plate', 190, 126, { bg: c.labelMuted, size: 15, ...q3 });
    void t;
  }

  _verdict(ctx, c, t) {
    const res = this._wash.result;
    if (this._doneAge >= 0 && res) {
      const good = GOOD[res] > 0;
      const p = pill(ctx, c, BIG[res], PLATE.x, 432, {
        bg: good ? c.good : c.bad, size: 16, ...(popAt(this._doneAge, 0.05) || {}),
      });
      (good ? tick : cross)(ctx, p.x0 - 16, 432, 8, good ? c.good : c.bad);
      if (this._cheered) {
        const q = popAt(this._doneAge, 0.7);
        if (q) pill(ctx, c, 'only this one lifts grease', PLATE.x, 466, { bg: c.good, size: 15, ...q });
      }
    } else if (!this._wash.busy && !res) {
      pill(ctx, c, 'turn the dial to wash', PLATE.x, 432, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }

  _nails(ctx, c, t) {
    const a = this.age;
    const q = popAt(a, 0.3);
    if (q) pill(ctx, c, 'one end in the oil, one in the water', 330, 466, { bg: c.accent, size: 16, ...q });
    const q2 = popAt(a, 0.9);
    if (q2) pill(ctx, c, 'then the water can carry the oil', 330, 498, { bg: c.good, size: 16, ...q2 });
    const q3 = popAt(a, 1.5);
    if (q3) pill(ctx, c, 'cleaning needs both loves', 168, 76, { bg: c.good, size: 17, ...q3 });
    void t;
  }
}
