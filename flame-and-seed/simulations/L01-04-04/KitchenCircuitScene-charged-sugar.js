/**
 * KitchenCircuitScene-charged-sugar - blk-l01-04-04-s05 (what-if). Kabir's
 * world, where sugar breaks up in water: turn the dial and the sugar water
 * lights the LED as brightly as salt water, and a spoon of sugar in tea is no
 * longer sweet, because the whole molecule the tongue tastes as sweet has come
 * apart into charged pieces (still only C, H and O; no sodium appears).
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - sugar water, LED dark, tea still sweet. The predict question and
 *             three guess chips to tap; all controls hidden until it is locked,
 *             and no read-out on the lamp, or the guess is given away.
 *   1 run   - the dial. ON: the whole sugar blobs come apart into charged dots,
 *             the LED comes up to full, and the taste stops being sweet (confetti on
 *             the taste). A 'real sugar water: dark' cross marks the result
 *             against what was really measured.
 *   2 nails - the dial stays live, with the two takeaways: sugar stays whole,
 *             salt comes apart.
 *
 * Canvas: the blobs breaking up, the ions streaming, the tea steaming and the
 * taste reacting are continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, drawWall } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  RIG_T, Circuit, drawBench, drawBattery, drawWires, drawPencil, drawBeaker, drawLed,
  drawMeter, drawCup, drawTaste, drawDial,
} from './KitchenCircuitKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const GUESSES = [
  { v: 'dark', x: 140 },
  { v: 'faint', x: 340 },
  { v: 'bright', x: 540 },
];
const DIAL = { x: 556, y: 70, r: 28 };
const TONGUE = { x: 556, y: 262 };

export class KitchenCircuitSceneChargedSugar extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A world in which sugar breaks up in water like salt does. Before the dial is turned: sugar water is dark, ' +
    'exactly as it is in the real kitchen. Turn the dial on and the whole sugar molecules come apart into charged ' +
    'dots, the LED lights as brightly as it does for salt water, and a spoon of sugar in tea is no longer sweet, ' +
    'because the tongue tastes sugar as sweet only when the whole molecule fits it. The pieces are still carbon, ' +
    'hydrogen and oxygen; no sodium appears. Every real measurement went the other way: real sugar water never lights an LED. ' +
    'Sugar stays whole; salt comes apart.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Sugar breaks up: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Sugar breaks up: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new Circuit();
    this.mode = 'off';
    this._guess = null;
    this._dialled = false;
    this._toldAt = -1;
  }

  enter(stage) {
    this._app.setup({ solute: 'sugar', charged: stage !== S_SETUP && this.mode === 'on' });
    this._guess = null;
    this._dialled = stage === S_NAILS;
    this._toldAt = -1;
    if (stage === S_SETUP) this.mode = 'off';
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._app.charged = id === 'on';
      if (id === 'on' && this._toldAt < 0) {
        this._toldAt = this.clock;
        this.celebrate(TONGUE.x, TONGUE.y, 18);
      }
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_SETUP || this._guess) return;
    for (const g of GUESSES) {
      if (Math.abs(p.x - g.x) < 72 && Math.abs(p.y - RIG_T.rowY[0]) < 20) { this._guess = g.v; break; }
    }
    this.requestUiUpdate?.();
  }

  update(d) { this._app.advance(d); }

  busy() { return this._app.busy; }

  draw(ctx, c, t) {
    const a = this._app;
    const st = this.stage;
    const salty = this.mode === 'on';
    drawWall(ctx, c);
    drawKabir(ctx, c, 40, 404, 0.55, st === S_SETUP ? 'think' : salty ? 'proud' : 'oops', t);
    drawBench(ctx, c, RIG_T);
    drawWires(ctx, c, RIG_T, true);
    drawBattery(ctx, c, RIG_T, { on: true });
    drawBeaker(ctx, c, RIG_T, {
      on: true, lit: a.led, ions: a.ionN(), mols: a.molN(), sludge: 1,
    }, t);
    drawPencil(ctx, c, RIG_T, RIG_T.elec[0], a.led);
    drawPencil(ctx, c, RIG_T, RIG_T.elec[1], a.led);
    drawLed(ctx, c, RIG_T, a.led, t);
    drawMeter(ctx, c, RIG_T, a.led);
    drawCup(ctx, c, RIG_T, { charged: salty ? 1 : 0 }, t);
    drawTaste(ctx, c, TONGUE.x, TONGUE.y, salty, t);
    if (st !== S_SETUP) drawDial(ctx, c, DIAL.x, DIAL.y, DIAL.r, salty, t);

    pill(ctx, c, 'battery', 88, 268, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'water', RIG_T.beaker.x + RIG_T.beaker.w / 2, RIG_T.labelY, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'a spoon of sugar', 556, 438, { bg: c.labelMuted, size: 14 });
    // No read-out on the setup beat. The learner is being asked to predict what the
    // LED will do, and a live "LED: dark" chip sitting beside the three guess chips
    // gives the answer away before they have chosen.
    if (st !== S_SETUP) {
      const read = a.read();
      pill(ctx, c, `LED: ${read}`, RIG_T.led.x, RIG_T.led.legY + 58,
        { bg: read === 'dark' ? c.labelMuted : read === 'faint' ? c.warning : c.good, size: 15 });
    }
    this._drawTasteChips(ctx, c, t, salty, st);
  }

  _drawTasteChips(ctx, c, t, salty, st) {
    if (st === S_SETUP) {
      const locked = this._guess != null;
      const q = popAt(this.age, 0.3);
      if (locked) pill(ctx, c, `locked in: ${this._guess}`, 350, RIG_T.hintY, { bg: c.labelMuted, size: 15 });
      else if (q) pill(ctx, c, 'predict: does sugar water light it?', 350, RIG_T.hintY, { bg: c.warning, size: 15, ...q });
      for (const g of GUESSES) {
        const mine = this._guess === g.v;
        const box = pill(ctx, c, `LED: ${g.v}`, g.x, RIG_T.rowY[0],
          { bg: mine ? c.accent : c.labelMuted, size: 15 });
        if (mine) {
          ctx.save();
          ctx.strokeStyle = c.accent;
          ctx.lineWidth = 3;
          rr(ctx, box.x0 - 5, box.y0 - 5, box.w + 10, box.h + 10, box.h);
          ctx.stroke();
          ctx.restore();
        }
      }
      if (!locked) {
        const p = { scale: 1 + 0.05 * Math.sin(t * 5) };
        pill(ctx, c, 'tap a guess', 350, 92, { bg: c.accent, size: 14, ...p });
      }
      return;
    }
    pill(ctx, c, salty ? 'not sweet any more' : 'sweet', TONGUE.x, TONGUE.y - 62,
      { bg: salty ? c.warning : c.good, size: 16 });
    if (st === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 340, RIG_T.hintY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (salty) {
      const q = popAt(this.clock - this._toldAt, 0.1);
      if (q) pill(ctx, c, 'real sugar water: dark', 340, RIG_T.hintY, { bg: c.bad, size: 15, ...q });
    } else {
      pill(ctx, c, 'this is the real kitchen', 340, RIG_T.hintY, { bg: c.good, size: 15 });
    }
    if (st === S_NAILS) {
      const q = popAt(this.age, 0.3), q2 = popAt(this.age, 0.9);
      if (q) pill(ctx, c, 'sugar stays whole', 172, RIG_T.rowY[0] - 12, { bg: c.broth, size: 15, ...q });
      if (q2) pill(ctx, c, 'salt comes apart', 172, RIG_T.rowY[1] - 2, { bg: c.s1, size: 15, ...q2 });
    }
  }
}
