/**
 * ElectronSeaScene - blk-l02-01-04-s02 (observe). A copper bar sits in a
 * circuit with a battery and an LED; a close-up beside it shows the ions in
 * the sea. Hold the LED at full brightness, then hammer the bar, then heat it,
 * and try to find a hammer setting that puts the LED out.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens     - fixed balls, a drifting blue haze, not a fluid, time slowed a
 *                 trillion times.
 *   1 Job      - keep the LED at full brightness; the two clocks start running.
 *   2 Run      - start the hammer: a row of ions slides along, the sea stays.
 *   3 Heat     - turn the heat up and watch the current fall, then turn it down.
 *   4 Find     - hammer it as hard as you like: no setting stops the current.
 *
 * Canvas: the loose electrons drift and the bar takes a dent, both continuous
 * motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, font, alpha, mix, darken, rr, leader, drawWall, drawClockIcon,
} from '../shared/StoryKit.js';
import {
  Sea, RIG, TEMPS, PUSH, HAMMER, I_ROOM, FOUND_BLOWS, resistance, current, copperCol,
  drawSea, drawBench, drawRig, drawCuBar, drawHammer, drawBurner, drawCardRows, drawBar,
} from './SeaKit.js';

const S_LENS = 0, S_JOB = 1, S_RUN = 2, S_HEAT = 3, S_FIND = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_JOB, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_HEAT, dwellMs: null }],
  [{ idx: S_FIND, dwellMs: null }],
];

const ZOOM = { x: 448, y: 136, w: 224, h: 308 };
const CARD = { x: 34, y: 344, w: 400, h: 162 };
const READ = { x: 448, y: 12, w: 224, h: 84 };
const STATE_CHIP = {
  [S_JOB]: ['keep it at full brightness', 'accent'],
  [S_RUN]: ['positive ions, shared sea', 's1'],
  [S_HEAT]: ['hot ions get in the way', 'warning'],
  [S_FIND]: ['the sea is still there', 's1'],
};

export class ElectronSeaScene extends StoryScene {
  static CONTINUOUS = true;   // the sea never stops drifting: that drift is the model
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;    // the learner taps the bar to strike it
  static ARIA_LABEL =
    'A copper bar in a circuit with a battery and an LED, and a close-up of the bar showing positive copper ' +
    'ions in a drifting sea of loose blue electrons. Starting the current lights the LED. Hammering dents the ' +
    'bar and slides a row of ions along, but the sea stays and the current barely changes. Heating the bar makes ' +
    'the ions jiggle and the current falls. No setting of the hammer stops the current.';

  static CONTROLS = [
    // A two-state switch, not a "Start the current" button: the current is on
    // from the first beat, so a button with that label would switch it off.
    { type: 'select', id: 'run', label: 'Current:', options: [
      { value: 'on', label: 'on' }, { value: 'off', label: 'off' },
    ] },
    { type: 'select', id: 'battery', label: 'Battery:', options: [
      { value: 'low', label: 'low push' }, { value: 'full', label: 'full push' },
    ] },
    { type: 'select', id: 'heat', label: 'Heat:', options: [
      { value: 'cool', label: 'cool, 25 \u00b0C' }, { value: 'warm', label: 'warm, 100 \u00b0C' },
      { value: 'hot', label: 'hot, 250 \u00b0C' },
    ] },
    { type: 'select', id: 'hammer', label: 'Hammer:', options: [
      { value: 'off', label: 'still' }, { value: 'slow', label: 'slow' }, { value: 'fast', label: 'fast' },
    ] },
    { type: 'select', id: 'readout', label: 'Readout:', options: [
      { value: 'current', label: 'current, mA' }, { value: 'resistance', label: 'resistance, x' },
      { value: 'temperature', label: 'temperature, \u00b0C' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._batt = 'full';
    this._heat = 'cool';
    this._hammer = 'off';
    this._read = 'current';
    this._run = true;
    this._dents = [];
    this._sparks = [];
    this._blows = 0;
    this._hamX = RIG.HAMMER.x;
    this._hamTo = RIG.HAMMER.x;
    this._swingT = -1;
    this._blowT = 0.4;
    this._found = -1;
    this._clk = 0;
    this._runT = 0;
    this._hold = 0;
    this._best = 0;
    this._sea = null;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.s8; g.fill(); g.strokeStyle = darken(c.s8, 0.5); g.lineWidth = 2; g.stroke(); }, text: 'ions drawn as fixed balls' },
      { icon: (g, x, y) => { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x - 14 + i * 7, y + (i % 2 ? 6 : -6), 4, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill(); } }, text: 'haze = likely places', sub: 'not a fluid' },
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'time slowed a trillion times' },
    ];
  }

  enter(stage) {
    if (stage <= S_RUN) { this._heat = 'cool'; this._hammer = 'off'; this._dents = []; this._blows = 0; }
    if (stage === S_HEAT) { this._hammer = 'off'; this._dents = []; this._blows = 0; this._heat = 'warm'; }
    if (stage === S_FIND) { this._hammer = 'off'; this._heat = 'cool'; this._dents = []; this._blows = 0; }
    this._batt = 'full';
    this._run = true;
    this._found = -1;
    this._runT = 0;
    this._hold = 0;
    this._best = 0;
    this._sparks = [];
    this._swingT = -1;
    this._blowT = 0.6;
    this._clk = 0;
    this._hamX = this._hamTo = RIG.HAMMER.x;
    this._sea = new Sea({
      cols: 4, rows: 4, sx: 42, sy: 54, seed: 5,
      box: { x0: ZOOM.x + 14, y0: ZOOM.y + 50, x1: ZOOM.x + ZOOM.w - 14, y1: ZOOM.y + ZOOM.h - 16 },
    });
    this._sync();
    // The bar re-reads getControlValue after every beat, so a select the scene
    // has just reset cannot keep showing what the learner picked last time.
    this.requestUiUpdate?.();
  }

  // -- Controls -----------------------------------------------------------------------

  isControlHidden(id) {
    // The hammer does nothing before the run beat, so it waits for it.
    if (id === 'hammer') return this.stage < S_RUN;
    return this.stage === S_LENS;
  }
  getControlValue(id) {
    if (id === 'run') return this._run ? 'on' : 'off';
    if (id === 'battery') return this._batt;
    if (id === 'heat') return this._heat;
    if (id === 'hammer') return this._hammer;
    if (id === 'readout') return this._read;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'run') this._run = value !== 'off';
    else if (id === 'battery') this._batt = value;
    else if (id === 'heat') this._heat = value;
    else if (id === 'hammer') { this._hammer = value; this._blowT = 0.2; }
    else if (id === 'readout') this._read = value;
    this._sync();
    this.requestUiUpdate?.();
  }

  // -- Model -------------------------------------------------------------------------

  get _tempC() { return TEMPS[this._heat]; }
  get _res() { return resistance(this._tempC, this._blows); }
  get _mA() { return this._run ? current(PUSH[this._batt], this._tempC, this._blows) : 0; }
  get _hot() { return (this._tempC - 25) / 225; }
  get _lit() { return Math.min(1, this._mA / I_ROOM); }

  /** One hammer blow: the swing, a dent, a slipped row of ions, a spark. */
  _strike(atX = null) {
    if (this._swingT >= 0 || this.stage < S_RUN) return;
    const x = atX ?? RIG.BAR.x + 14 + (this._blows % 7) * 26;
    this._hamTo = x;
    this._swingT = 0;
    this._hitX = x;
    this._sparks.push({ x, y: RIG.BAR.y + 2, a: 1, r: this._blows % 3 });
  }

  _blows1() {
    this._blows += 1;
    const near = this._dents.find((d) => Math.abs(d.x - this._hitX) < 12);
    if (near) near.k = Math.min(1, near.k + 0.22);
    else this._dents.push({ x: this._hitX, k: 0.34 });
    this._sea.slip(this._blows % this._sea.rows);
    this._sync();
  }

  /** Copy the live numbers into the drawn values, so the readout does not flicker. */
  _sync() {
    this._dRes = this._res;
    this._dMA = this._mA;
    this._dC = this._tempC;
  }

  update(d) {
    this._sea.advance(d);
    this._sea.push = this._run ? PUSH[this._batt] : 0;
    // The sea drifts as fast as the current runs, so a hot or dented bar drags
    // it slower by exactly the factor the readout drops by.
    this._sea.drag = 1 / this._res;
    this._sea.jig = this._hot;
    if (this._swingT >= 0) {
      const before = this._swingT;
      this._swingT += d;
      if (before < 0.12 && this._swingT >= 0.12) this._blows1();
      if (this._swingT >= 0.3) this._swingT = -1;
    }
    this._hamX += (this._hamTo - this._hamX) * Math.min(1, d * 8);
    for (const dnt of this._dents) if (dnt.k < 1) dnt.k = Math.min(1, dnt.k + d / 0.25);
    for (const s of this._sparks) s.a -= d / 0.42;
    this._sparks = this._sparks.filter((s) => s.a > 0);
    if (this._hammer !== 'off' && this._swingT < 0 && this.stage >= S_RUN) {
      this._blowT -= d;
      if (this._blowT <= 0) { this._blowT = HAMMER[this._hammer]; this._strike(); }
    }
    this._clk += d;
    if (this._clk >= 0.5) {
      this._clk = 0;
      if (this._run) {
        this._runT += 0.5;
        if (this._mA >= 19.9) { this._hold += 0.5; this._best = Math.max(this._best, this._hold); }
      }
      this._sync();
    }
    if (this._found >= 0) this._found += d;
    if (this.stage === S_FIND && this._found < 0 && this._blows >= FOUND_BLOWS && this._run) {
      this._found = 0;
      this.celebrate(RIG.LED.x, RIG.LED.y - 40, 30);
      this.requestUiUpdate?.();
    }
  }

  // -- Taps --------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage < S_RUN || this._swingT >= 0) return;
    const B = RIG.BAR;
    if (p.x > B.x - 4 && p.x < B.x + B.w + 4 && p.y > B.y - 30 && p.y < B.y + B.h + 4) {
      this._strike(Math.max(B.x + 10, Math.min(B.x + B.w - 10, p.x)));
      this._sync();
      return;
    }
    if (Math.hypot(p.x - RIG.LED.x, p.y - (RIG.LED.y - 10)) < 42) {
      this._run = !this._run;
      this._sync();
    }
  }

  // -- Drawing -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c);
    const hot = this._hot;
    drawRig(ctx, c, { push: this._run ? PUSH[this._batt] : 0, lit: this._lit, rate: this._lit, t });
    drawCuBar(ctx, c, { dents: this._dents, hot });
    drawBurner(ctx, c, RIG.BURNER.x, RIG.BURNER.y, hot > 0.02, t);
    this._drawHammer(ctx, c, t);
    this._drawSparks(ctx, c);
    this._drawStates(ctx, c, t);
    if (this.stage === S_LENS) return;
    this._drawReadout(ctx, c);
    this._drawZoom(ctx, c, t);
    drawCardRows(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, 'your record', [
      { label: 'hammer blows', text: String(this._blows) },
      { label: 'resistance', text: `${this._dRes.toFixed(2)}x`, col: this._dRes > 1.2 ? c.warning : c.label },
      { label: 'longest lit', text: `${Math.floor(this._runT)} s` },
      { label: 'at full brightness', text: `${Math.floor(this._best)} s`, col: c.good },
    ]);
    this._drawChips(ctx, c, t);
  }

  _drawHammer(ctx, c, t) {
    const sw = this._swingT < 0 ? 0 : this._swingT < 0.12 ? this._swingT / 0.12 : 1 - (this._swingT - 0.12) / 0.18;
    const u = Math.max(0, Math.min(1, sw));
    const y = RIG.HAMMER.up + (RIG.HAMMER.hit - RIG.HAMMER.up) * u;
    drawHammer(ctx, c, this._hamX, y, -0.46 * (1 - u), t);
  }

  _drawSparks(ctx, c) {
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const s of this._sparks) {
      ctx.globalAlpha = s.a;
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.42 + s.r;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + Math.cos(a) * 15 * s.a, s.y + Math.sin(a) * 15 * s.a);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawStates(ctx, c) {
    let x = 40;
    const chips = [
      [this._run ? 'current on' : 'current off', this._run ? c.good : c.bad],
      [`battery ${this._batt}`, c.labelMuted],
      [`${this._tempC} \u00b0C`, copperCol(c, this._hot)],
    ];
    for (const [label, bg] of chips) x += pill(ctx, c, label, x, 30, { bg, size: 14, align: 'left' }).w + 8;
  }

  _drawReadout(ctx, c) {
    const { x, y, w, h } = READ;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(READ_TITLES[this._read], x + 14, y + 18);
    // The instrument's own screen: an opaque plate, so the digits always read.
    rr(ctx, x + 12, y + 28, w - 24, 34, 8);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.16);
    ctx.fill();
    let num, unit, frac, ncol;
    if (this._read === 'current') {
      num = this._dMA.toFixed(1); unit = 'mA';
      frac = this._dMA / I_ROOM; ncol = this._dMA >= 19.9 ? c.good : c.warning;
    } else if (this._read === 'resistance') {
      num = this._dRes.toFixed(2); unit = 'x fresh';
      frac = (this._dRes - 1) / 1.5; ncol = this._dRes > 1.2 ? c.warning : c.label;
    } else {
      num = String(this._dC); unit = '\u00b0C';
      frac = (this._dC - 25) / 225; ncol = c.flame;
    }
    ctx.fillStyle = ncol;
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'left';
    ctx.fillText(num, x + 22, y + 45);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.fillText(unit, x + w - 22, y + 46);
    drawBar(ctx, c, x + 12, y + 70, w - 24, 12, frac, ncol);
  }

  _drawZoom(ctx, c, t) {
    rr(ctx, ZOOM.x, ZOOM.y + 5, ZOOM.w, ZOOM.h, 12);
    ctx.fillStyle = darken(mix(c.bgSurface, c.s1, 0.24), 0.5);
    ctx.fill();
    rr(ctx, ZOOM.x, ZOOM.y, ZOOM.w, ZOOM.h, 12);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.24);
    ctx.fill();
    ctx.strokeStyle = mix(c.warning, c.waste, 0.35);
    ctx.lineWidth = 3;
    ctx.stroke();
    const q = popAt(this.age, 0.15);
    const cy = ZOOM.y + 26;
    if (q) pill(ctx, c, '1 loose electron', ZOOM.x + ZOOM.w - 22, cy, { bg: c.s1, size: 14, align: 'right', ...q });
    const top = this._sea.ion[0];
    const tp = this._sea.ionPos(top);
    const pc = q ? pill(ctx, c, '+', ZOOM.x + 24, cy, { bg: c.s6, size: 14, ...q }) : { w: 32 };
    if (q) leader(ctx, ZOOM.x + 24 + pc.w / 2, cy + pc.h / 2, tp.x, tp.y - 17, c.s6, 0.85);
    drawSea(ctx, c, this._sea, t, {
      ionR: 17, elR: 5, streak: true,
      mood: this.stage === S_HEAT && this._hot > 0.5 ? 'worried' : 'calm',
    });
  }

  _drawChips(ctx, c, t) {
    const cx = ZOOM.x + ZOOM.w / 2;
    const state = STATE_CHIP[this.stage];
    if (state) {
      const q = popAt(this.age, 0.2);
      if (q) pill(ctx, c, state[0], cx, 466, { bg: c[state[1]], size: 14, ...q });
    }
    if (this._found >= 0) {
      const q = popAt(this._found, 0.25);
      if (q) pill(ctx, c, 'no hammer stops it', cx, 500, { bg: c.good, size: 15, ...q });
      return;
    }
    const hint = {
      // The job beat has nothing to press while the current is on: the hammer
      // control does not appear until the run beat, so do not point at it here.
      [S_JOB]: this._run ? null : 'start the current',
      [S_RUN]: !this._run ? 'start the current'
        : this._hammer === 'off' ? 'start the hammer' : 'tap the bar to hit it',
      [S_HEAT]: 'turn the heat up, then down',
      [S_FIND]: 'is there a setting that stops it?',
    }[this.stage];
    if (hint) pill(ctx, c, hint, 238, 80, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}

const READ_TITLES = { current: 'LED current', resistance: 'resistance', temperature: 'bar temperature' };

