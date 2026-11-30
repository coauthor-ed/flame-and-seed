/**
 * EnergyJarScene-one-bin - blk-l03-04-02-s05 (what-if). Kabir throws away the
 * grips bin, so every joule the flame delivers becomes jiggle. His ice then
 * warms straight past zero while it is still a solid, keeps going past a
 * hundred, and finally falls apart instead of melting. Nothing in that world is
 * ever cold, so a lump at 60 degrees would warm a glass of nimbu pani, not cool
 * it.
 *
 * Beats (splitSteps counts 3):
 *   0 setup - Kabir's ice, already at 20 degrees and still solid, beside a drink
 *             it would only warm. Controls hidden: the learner must predict first.
 *   1 run   - the "only one bin" dial. OFF is the real world: two bins, and the
 *             ice melts at 0 with the thermometer dead still. ON is Kabir's:
 *             one bin, and the thermometer runs away while the solid sits there.
 *   2 nails - the grips bin is real, so melting and boiling points exist.
 *
 * Canvas: the same pan, one bin missing, a cracked crystal, Kabir with a face
 * you can read. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, mix } from '../shared/StoryKit.js';
import {
  Pan, Crowd, LAY, KAB, BIN_TAGS, MASS_G, RATE_J, SUBSTANCES,
  kiloJ, drawContents, drawGlass, drawStove, drawThermometer, drawBin, drawBinValue,
  drawEnergyRun, drawTempCard, drawGauge, drawLog, drawKabir, drawGlassOfWater,
} from './EnergyJarKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const STEP_SETUP = 0;

/** The temperature at which Kabir's crystal finally gives up. */
const FALL_AT = 60;

/**
 * The glass of nimbu pani, in both worlds. It is the same glass either side of
 * the dial: the dial only decides whether there is a grips bin, so the drink
 * must not move when it is flipped. What the lump does to it is then a fact
 * about jiggle, which is temperature - heat runs from the hotter thing to the
 * cooler one, and in Kabir's world nothing is ever colder than the drink once
 * the flame has it.
 */
const DRINK_C = 13;

export class EnergyJarSceneOneBin extends StoryScene {
  static CONTINUOUS = true;   // the molecules never stop jiggling: that IS the model (jiggle is temperature)
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if with an "only one bin" dial. In the real world, with both bins, ice at zero melts while the ' +
    'thermometer stays at zero for three seconds, and the glass of nimbu pani beside it goes colder. With only ' +
    'the jiggle bin, the same flame drives the ice past zero and past a hundred while it is still a solid, until ' +
    'the crystal falls apart at 60 degrees, hot enough to warm the drink beside it rather than cool it. Nothing ' +
    'in that world is ever cold. Melting and boiling points exist only because heat can go into grips.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Only one bin: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Only one bin: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'pour', label: 'Pour heat' },
    { type: 'button', id: 'stop', label: 'Stop the flame' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._pan = new Pan('ice', { oneBin: true, breakAt: FALL_AT });
    this._crowd = new Crowd({ box: LAY.crowd, cols: 5, rows: 5, r: 11, seed: 21 });
    this._dialled = false;
    this._poured = false;
    this._log = [];
    this._result = null;
    this._hud = this._snap();
    this._hudWait = 0.5;
  }

  _snap() {
    const p = this._pan;
    return { jig: p.binJiggle, grip: p.binGrips, T: p.T, frac: p.progress };
  }
  _holdHud() { this._hudWait = 0.5; this._hud = this._snap(); }

  // -- Beats -----------------------------------------------------------------------

  enter(stage) {
    this._pan = new Pan('ice', { oneBin: stage === S_SETUP, breakAt: FALL_AT });
    if (stage === S_SETUP) {
      // Kabir's ice: warmed to twenty degrees, and still a solid, because in his
      // world there was never a grips bin to take the heat.
      this._pan.T = 20;
      this._pan.startT = 20;
      this._pan.binJiggle = MASS_G * 2.1 * 20;
    }
    this._crowd = new Crowd({ box: LAY.crowd, cols: 5, rows: 5, r: 11, seed: 21 });
    this.mode = 'off';
    this._dialled = stage !== S_RUN;
    this._poured = false;
    this._result = null;
    this._log = [];
    this._holdHud();
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }   // the learner commits to a prediction first
  isControlDisabled(id) {
    if (id === 'stop') return !this._pan.pouring;
    if (id === 'pour') return this._pan.pouring;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._restart();
    } else if (id === 'pour') {
      this._start();
    } else if (id === 'stop') {
      this._pan.pouring = false;
    }
    this._holdHud();
    this.requestUiUpdate?.();
  }

  _restart() {
    const oneBin = this.mode === 'on';
    this._pan = new Pan('ice', { oneBin, breakAt: FALL_AT });
    this._crowd = new Crowd({ box: LAY.crowd, cols: 5, rows: 5, r: 11, seed: 21 });
    this._result = null;
    this._poured = false;
  }

  _start() {
    if (this._pan.pouring) return;
    this._pan.pouring = true;
    this._pan.startT = this._pan.T;
    this._pan.inRun = 0;
    this._poured = true;
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (p.y > 336 && p.y < 366 && p.x > 240 && p.x < 320) {
      if (this._pan.pouring) this._pan.pouring = false; else this._start();
    }
  }

  // -- Frame --------------------------------------------------------------------------

  busy() { return this._pan.pouring; }

  update(d) {
    if (this._pan.pouring) {
      const ev = this._pan.step(d, this.mode === 'on' ? 'jiggle' : 'grips');
      if (ev) this._onEvent(ev);
    }
    const p = this._pan;
    const visFrac = p.oneBin ? (p.broke ? 1 : 0) : p.progress;
    this._crowd.update(d, {
      temp: p.T, phase: p.phase, frac: visFrac, oneBin: p.oneBin, broke: p.broke,
    });
    this._hudWait -= d;
    if (this._hudWait <= 0) { this._hudWait = 0.55; this._hud = this._snap(); }
  }

  _onEvent(ev) {
    const p = this._pan;
    if (ev === 'melted') {
      this._result = 'melt';
      this._log = [{ text: 'measured: 0 \u00b0C, flat', n: kiloJ(MASS_G * 334), bin: 'grips' }];
    } else if (ev === 'fell-apart') {
      this._result = 'fell';
      this._log = [{ text: `solid at ${FALL_AT} \u00b0C`, n: kiloJ(p.inRun), bin: 'jiggle' }];
      this.celebrate(LAY.pan.x1 / 2, 250, 30);
    } else {
      this._result = 'ran';
      this._log = [{ text: `solid at ${Math.round(p.T)} \u00b0C`, n: kiloJ(p.inRun), bin: 'jiggle' }];
    }
    this._holdHud();
    this.requestUiUpdate?.();
  }

  // -- Draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    const p = this._pan;
    // The setup beat already lives in Kabir's world, so its grips bin is gone there too.
    const on = this.mode === 'on' || this.stage === S_SETUP;
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 302, LAY.bench);

    drawEnergyRun(ctx, c, {
      riser: LAY.riser, pipe: LAY.pipe, bins: LAY.bins,
      active: on ? 'jiggle' : 'grips', lit: p.pouring, panTop: LAY.pan.y0 - 8, binTop: LAY.bins.jig.y,
    });

    const subc = c.glass;
    drawContents(ctx, c, LAY.pan, { phase: p.phase, col: subc, t, ph: 3, top: this._crowd.top, broke: p.broke });
    this._crowd.draw(ctx, c, t, {
      col: subc, phase: p.phase, frac: p.oneBin ? (p.broke ? 1 : 0) : p.progress,
      oneBin: p.oneBin, broke: p.broke,
      mood: p.oneBin ? (p.broke ? 'dead' : 'strain') : (p.blocked() ? 'strain' : 'ok'),
    });
    drawGlass(ctx, c, LAY.pan);
    drawStove(ctx, c, LAY.flame.x, LAY.flame.y, t, p.pouring);
    drawThermometer(ctx, c, LAY.thermo.x, LAY.thermo.yTop, LAY.thermo.yBot, this._hud.T);

    // the same glass of nimbu pani in both worlds; only the lump's temperature changes
    drawGlassOfWater(ctx, c, KAB.glass.x, KAB.glass.y, KAB.glass.h, DRINK_C, { juice: c.s2 });
    drawKabir(ctx, c, KAB.kabir.x, KAB.kabir.y, 1.15, t, { mood: this._kabirMood() });

    drawBin(ctx, c, LAY.bins.jig, { ...BIN_TAGS.jig, col: c.s1, value: this._hud.jig, active: on, gone: false, t });
    drawBin(ctx, c, LAY.bins.grip, { ...BIN_TAGS.grip, col: c.s5, value: on ? 0 : this._hud.grip, active: !on, gone: on, t });
    drawBinValue(ctx, c, LAY.bins.jig, kiloJ(this._hud.jig), c.s1);
    if (!on) drawBinValue(ctx, c, LAY.bins.grip, kiloJ(this._hud.grip), c.s5);

    drawTempCard(ctx, c, LAY.temp, this._hud.T, { note: on ? 'jiggle only' : 'jiggle and grips' });
    drawGauge(ctx, c, LAY.gauge, {
      label: p.oneBin ? (p.broke ? 'fell apart' : 'still solid') : (p.blocked() || p.progress > 0 ? 'melting' : 'warming'),
      frac: p.oneBin ? (p.broke ? 1 : 0) : this._hud.frac,
      col: p.oneBin ? c.bad : c.s5,
    });
    if (this.stage !== S_NAILS) {
      drawLog(ctx, c, KAB.log, this._log.map((r) => ({ text: r.text, n: r.n, col: r.bin === 'grips' ? c.s5 : c.s1 })));
    }

    this._drawChips(ctx, c, t);
  }

  /**
   * What the lump beside the glass does to the drink. Only a lump colder than
   * the drink can take heat out of it, and a solid in Kabir's world has nothing
   * but its own temperature: at 20 it is already warmer than the glass, and by
   * the time the crystal falls apart it is at 60.
   */
  _drinkChip() {
    return this._pan.T > DRINK_C
      ? { text: 'drink: warmer', col: this.colors.bad }
      : { text: 'drink: cooler', col: this.colors.good };
  }

  _kabirMood() {
    const p = this._pan;
    if (this.mode !== 'on') return 'smug';
    if (p.broke) return 'cross';
    return 'worried';
  }

  _drawChips(ctx, c, t) {
    const p = this._pan;
    const on = this.mode === 'on';
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const drink = this._drinkChip();

    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: the thermometer while ice melts?', 340, LAY.strip, { bg: c.warning, size: 15 });
      pill(ctx, c, 'no grips bin', 648, 58, { bg: c.s5, size: 14, align: 'right' });
      pill(ctx, c, 'still solid at 20 \u00b0C', (LAY.pan.x0 + LAY.pan.x1) / 2, LAY.pan.y0 - 24, { bg: c.bad, size: 15 });
      pill(ctx, c, drink.text, KAB.glass.x, KAB.drink.y, { bg: drink.col, size: 14 });
      pill(ctx, c, 'Kabir\'s ice', 10, 396, { bg: c.s2, size: 14, align: 'left' });
      return;
    }

    if (on) pill(ctx, c, 'no grips bin', 340, LAY.strip, { bg: c.s5, size: 15 });

    if (this.stage === S_RUN && !this._dialled && !this._poured && !p.pouring) {
      pill(ctx, c, 'turn the dial', 648, 30, { bg: c.accent, size: 15, align: 'right', scale: pulse });
    } else if (this.stage === S_RUN && !this._poured && !p.pouring) {
      pill(ctx, c, 'then pour heat', 648, 30, { bg: c.accent, size: 15, align: 'right', scale: pulse });
    }

    if (on) {
      pill(ctx, c, drink.text, KAB.glass.x, KAB.drink.y, { bg: drink.col, size: 14 });
      if (p.T > 1) pill(ctx, c, `still solid at ${Math.round(p.T)} \u00b0C`, (LAY.pan.x0 + LAY.pan.x1) / 2, LAY.pan.y0 - 24, { bg: c.bad, size: 15 });
      if (this._result && this.stage === S_RUN) {
        pill(ctx, c, 'no melting point', KAB.results.x, KAB.results.ys[1], { bg: c.bad, size: 15 });
        pill(ctx, c, 'no boiling point', KAB.results.x, KAB.results.ys[2], { bg: c.bad, size: 15 });
      }
    } else if (this.stage === S_RUN) {
      pill(ctx, c, drink.text, KAB.glass.x, KAB.drink.y, { bg: drink.col, size: 14 });
      if (this._result === 'melt') {
        pill(ctx, c, 'melted at 0 \u00b0C', (LAY.pan.x0 + LAY.pan.x1) / 2, LAY.pan.y0 - 24, { bg: c.good, size: 15 });
        pill(ctx, c, 'measured: flat throughout', KAB.results.x, KAB.results.ys[1], { bg: c.good, size: 14 });
      }
    }

    if (this.stage === S_NAILS) {
      pill(ctx, c, 'the grips bin is real', KAB.nails.x1, KAB.nails.y1, { bg: c.good, size: 16 });
      pill(ctx, c, 'a fixed melting point', KAB.nails.a, KAB.nails.y2, { bg: c.s5, size: 15 });
      pill(ctx, c, 'a fixed boiling point', KAB.nails.b, KAB.nails.y2, { bg: c.s5, size: 15 });
    }
  }
}
