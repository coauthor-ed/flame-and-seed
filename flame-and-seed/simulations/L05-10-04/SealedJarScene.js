/**
 * SealedJarScene - blk-l05-10-04-s02 (observe). Ajji's sealed jar: a small
 * plant in soil, a garden snail, a little water and a lamp on a switch. The
 * learner runs the jar four ways and reads the air each time.
 *
 * Beats (the slide's five blocks, splitSteps() counts 5):
 *   0 Lens      - the jar is real-sized; the gases are sensor readings; a day
 *                  passes in about half a second.
 *   1 Lamp on   - ten days under a lamp that never goes off. The two bars do
 *                  not move: what the plant makes, the two of them burn.
 *   2 Lamp off  - twenty-six days in the dark, run out to the end. Oxygen falls,
 *                  carbon dioxide rises, and the snail goes first.
 *   3 Cycle     - thirty days on a twelve-hour lamp. The oxygen saw-tooths:
 *                  pause at dawn and read, then pause at dusk and read again.
 *   4 No snail  - take the snail out, run the cycle again, and read at dawn:
 *                  the oxygen is at its lowest, because plants breathe too.
 *
 * Canvas: the jar fills and empties, gas dots cross between the leaves and the
 * snail, the lamp breathes day into night, and the jar lifts off its plate
 * while the snail walks out. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawCard, mix, lighten, darken } from '../shared/StoryKit.js';
import {
  JarModel, GasFlow, JAR, jarCols, O2_MAX, SUGAR_0, O2_0,
  drawJarRoom, drawJarShadow, drawLamp, jarLight, drawPlant, drawSnail, drawJarBase,
  drawJarGlass, gasBar, sugarBar, stripChart, readingCard, chipRow, lifeChips,
} from './SealedJarKit.js';

const S_LENS = 0, S_ON = 1, S_OFF = 2, S_CYCLE = 3, S_NOSNAIL = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ON, dwellMs: null }],
  [{ idx: S_OFF, dwellMs: null }],
  [{ idx: S_CYCLE, dwellMs: null }],
  [{ idx: S_NOSNAIL, dwellMs: null }],
];

/** What each beat sets up: the lamp, who is in the jar, and how long the run is. */
const SETUP = {
  [S_LENS]: { lamp: 'on', snail: true, days: 10 },
  [S_ON]: { lamp: 'on', snail: true, days: 10 },
  // The dark run goes all the way out, at the same pace the labelled scene uses,
  // so the two slides run the same experiment and reach the same two deaths.
  [S_OFF]: { lamp: 'off', snail: true, days: 26, dayS: 0.26 },
  [S_CYCLE]: { lamp: 'cycle', snail: true, days: 30 },
  [S_NOSNAIL]: { lamp: 'cycle', snail: true, days: 30 },
};
const LAMP_SHORT = { on: 'lamp: on', off: 'lamp: off', cycle: 'lamp: 12 h' };
/** What each beat's idle hint asks for, since the beats run for different lengths. */
const RUN_HINT = { [S_ON]: 'run ten days', [S_OFF]: 'run it out', [S_CYCLE]: 'run thirty days' };

// Where the two lives stand inside the jar, and where the snail goes when lifted out.
const PLANT_AT = { x: 192, y: 360 };
const BUD = { x: 196, y: 272 };
const SNAIL_IN = { x: 126, y: 396 };
// Two arcs through the open air above the plant, so the exchange is visible.
const O2_PATH = { x0: BUD.x, y0: BUD.y, x1: SNAIL_IN.x, y1: SNAIL_IN.y - 12, bow: 92, sway: -14 };
const CO2_PATH = { x0: SNAIL_IN.x, y0: SNAIL_IN.y - 12, x1: BUD.x, y1: BUD.y, bow: 148, sway: 24 };
const SNAIL_OUT = { x: 46, y: 398 };
const LIFT_PX = 44;
const OUT_S = 1.0;             // the whole lift-out takes a second
const OUT_FREE = 0.35;         // past this the snail is clear of the jar and drawn loose
const POP_S = 0.5;             // a reading card is done popping in half a second

// The three cards down the right-hand column.
const GAS_CARD = { x: 336, y: 54, w: 320, h: 186 };
const STRIP = { x: 336, y: 250, w: 320, h: 132 };
const READ = { x: 336, y: 392, w: 320, h: 112 };
const PLOT = { x: 350, y: 278, w: 292, h: 94 };

export class SealedJarScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;      // the snail can be lifted out with a finger
  static ARIA_LABEL =
    'A sealed glass jar with a small plant in soil, a garden snail and a little water, under a lamp. ' +
    'Lamp always on for ten days: oxygen stays near 21 percent and carbon dioxide near zero, and both live. ' +
    'Lamp always off, run out to the end: oxygen falls, carbon dioxide rises, the snail goes first and the ' +
    'plant follows. Lamp on a twelve-hour cycle for ' +
    'thirty days: oxygen drops at night and recovers by day. Take the snail out and run the cycle again: at ' +
    'dawn the oxygen is at its lowest, because the plant has been breathing all night.';

  static CONTROLS = [
    { type: 'select', id: 'lamp', label: 'Lamp:', options: [
      { value: 'on', label: 'always on' },
      { value: 'off', label: 'always off' },
      { value: 'cycle', label: 'on a 12-hour cycle' },
    ] },
    { type: 'button', id: 'run', label: 'Run the days' },
    { type: 'button', id: 'dawn', label: 'Read at dawn' },
    { type: 'button', id: 'dusk', label: 'Read at dusk' },
    { type: 'button', id: 'snail', label: 'Take the snail out' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new JarModel(SETUP[S_ON]);
    this._flow = new GasFlow(11);
    this._hold = {};            // live readouts, refreshed at most once a second
    this._rows = [];            // the readings the learner has paused to take
    this._outK = 0;             // 0 snail in the jar, 1 snail on the bench
    this._outTarget = 0;
    this._verdictAge = -1;
    this._foundAge = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill(); g.beginPath(); g.arc(x + 3, y - 3, 3, 0, Math.PI * 2); g.fillStyle = lighten(c.s1, 0.5); g.fill(); },
        text: 'oxygen drawn blue', sub: 'real oxygen has no colour' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill(); },
        text: 'carbon dioxide drawn red' },
      { icon: (g, x, y, t) => { g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill(); g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t * 6) * 10, y + Math.sin(t * 6) * 10); g.stroke(); },
        text: 'one day: 0.6 seconds', sub: 'the dark run goes faster' },
      { icon: (g, x, y) => { g.beginPath(); g.rect(x - 12, y - 9, 24, 18); g.fillStyle = c.s5; g.fill(); g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x - 1, y - 5); g.lineTo(x + 3, y + 1); g.lineTo(x + 8, y - 4); g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); },
        text: 'the rates are the scene\'s own', sub: 'a real snail\'s budget is set by the jar\'s size' },
    ];
  }

  // -- setup and controls ------------------------------------------------------------

  enter(stage) {
    this._m = new JarModel(SETUP[stage] ?? SETUP[S_ON]);
    this._flow.reset();
    this._hold = {};
    this._rows = [{ a: 'day 0', b: `O2 ${O2_0.toFixed(1)} %`, col: this.colors.s1, born: 0 }];
    this._outK = 0;
    this._outTarget = 0;
    this._verdictAge = -1;
    this._foundAge = -1;
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'snail') return this.stage !== S_NOSNAIL;
    if (id === 'dawn' || id === 'dusk') {
      // Gone once there is no such moment left before the run ends, so the
      // button can never be pressed with nothing for it to reach.
      return this._m.nextMark(id) == null;
    }
    if (id === 'run') return this._m.busy();   // it comes back after a reading, to carry on
    return false;
  }
  isControlDisabled(id) {
    // Seeking replaces the free run, so it stays available while the jar is running.
    if (id === 'dawn' || id === 'dusk' || id === 'run') return false;
    return this._m.busy() || this._outK !== this._outTarget;
  }
  getControlValue(id) { return id === 'lamp' ? this._m.lamp : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'lamp') {
      this._m.lamp = value;
      this._m.reset();
      this._hold = {};
    } else if (id === 'run') {
      this._m.start();
    } else if (id === 'dawn' || id === 'dusk') {
      this._m.seek(id);
    } else if (id === 'snail') {
      this._outTarget = this._outTarget > 0.5 ? 0 : 1;
    }
    this.requestUiUpdate?.();
  }

  /** A reading taken at a moment the jar was hurried to: the gas, and the hour. */
  _readNow() {
    const m = this._m;
    if (!m.paused && !m.finished) return;
    const r = m.reading();
    const ck = m.clock();
    const day = Math.min(m.days, Math.floor(m.day + 1e-6));
    const row = { a: ck ? `day ${day} ${ck}` : `day ${day}`, b: `O2 ${r.o2} %`, col: this.colors.s1, born: 0 };
    if (this._rows.some((x) => x.a === row.a)) return;   // the same moment read twice is one line
    this._rows.push(row);
    if (this._rows.length > 4) this._rows.shift();
    this._hold = {};
    const dusk = this._rows.some((x) => x.a.includes('dusk'));
    const dawn = this._rows.some((x) => x.a.includes('dawn'));
    if (ck && dusk && dawn && this._foundAge < 0 && this.stage >= S_CYCLE) {
      this._foundAge = 0;
      this.celebrate(492, 316, 22);
    }
  }

  pointerDown(p) {
    if (this.stage !== S_NOSNAIL || this._m.busy() || this._outK !== this._outTarget) return;
    const at = this._outK < 0.5 ? SNAIL_IN : SNAIL_OUT;
    const dx = p.x - at.x, dy = p.y - at.y;
    if (dx * dx + dy * dy < 36 * 36) {
      this._outTarget = this._outTarget > 0.5 ? 0 : 1;
      this.requestUiUpdate?.();
    }
  }

  // -- the frame ---------------------------------------------------------------------

  update(d) {
    // Each reading counts its own age, and stops counting once the pop is over,
    // so nothing here runs for ever with the loop parked.
    for (const r of this._rows) if (r.born < POP_S) r.born = Math.min(POP_S, r.born + d);
    // Lifting the snail out: the jar rises off its plate, the snail walks clear,
    // the jar comes down. When it lands, the day count starts again.
    if (this._outK !== this._outTarget) {
      const dir = Math.sign(this._outTarget - this._outK);
      this._outK = Math.max(0, Math.min(1, this._outK + (dir * d) / OUT_S));
      if ((dir > 0 && this._outK >= 1) || (dir < 0 && this._outK <= 0)) {
        this._outTarget = this._outK;
        this._m.snailIn = this._outK < 0.5;
        this._m.reset();
        this._flow.reset();
        this._hold = {};
        this.requestUiUpdate?.();
      }
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._foundAge >= 0) this._foundAge += d;

    const ev = this._m.step(d);
    if (ev === 'seeked') this._readNow();
    if (ev === 'done' && this._verdictAge < 0) {
      this._readNow();
      this._verdictAge = 0;
      this.celebrate(496, 448, 20);   // out of the jar: the confetti is not sealed in
    }
    // Gas dots are made only while the jar is running; once it stops, the dots
    // already on their way finish their crossing and the stream comes to rest.
    if (this._m.busy() || this._flow.count() > 0) {
      const going = this._m.busy();
      const o2r = going && this._m.lit() ? Math.min(9, this._m.making() * 4.5) : 0;
      const co2r = going ? Math.min(9, this._m.burning() * 4.5) : 0;
      this._flow.step(d, o2r > 0.2 ? o2r : 0, co2r, O2_PATH, CO2_PATH, !this._m.lit());
    }
  }

  busy() {
    return this._m.busy() || this._outK !== this._outTarget || this._flow.count() > 0;
  }

  /** A live number, redrawn at most once a second so it never reads as a flicker. */
  _holdText(key, make) {
    const h = this._hold;
    const now = this.clock;
    const cur = h[key];
    if (cur && now - cur.at < 1) return cur.text;
    const text = make();
    if (!cur || cur.text !== text) h[key] = { text, at: now };
    else cur.at = now;
    return text;
  }

  // -- drawing -----------------------------------------------------------------------

  draw(ctx, c, t) {
    const m = this._m, cols = jarCols(c);
    const lit = m.lit();
    const phase = m.hour();
    const lift = Math.sin(this._outK * Math.PI) * LIFT_PX;
    const loose = this._outK > OUT_FREE;
    const u = this._outK * this._outK * (3 - 2 * this._outK);
    const sx = SNAIL_IN.x + (SNAIL_OUT.x - SNAIL_IN.x) * u;

    drawJarRoom(ctx, c);
    ctx.save();
    ctx.translate(0, -lift);
    drawLamp(ctx, c, lit, phase);
    drawJarBase(ctx, c, cols);
    this._flow.draw(ctx, c, cols);
    drawPlant(ctx, c, cols, PLANT_AT.x, PLANT_AT.y, m.plantAlive, m.plantStrain(), t, { s: 1.15 });
    if (m.snailAlive) this._bite(ctx, c, cols);
    if (!loose) drawSnail(ctx, c, cols, sx, SNAIL_IN.y, m.snailAlive, m.strain(), t, { s: 1.2 });
    drawJarGlass(ctx, c, cols);
    ctx.restore();

    if (loose) drawSnail(ctx, c, cols, sx, SNAIL_OUT.y, m.snailAlive, m.strain(), t, { s: 1.2 });
    drawJarShadow(ctx, c, lift);    // the shadow the raised jar leaves on its plate
    if (lit) jarLight(ctx, c, 1);

    if (this.stage === S_LENS) return;   // the Lens card covers the rest

    this._drawGases(ctx, c, cols);
    this._drawStrip(ctx, c, cols);
    this._drawReadings(ctx, c);
    this._drawChips(ctx, c, t);
  }

  /** A leaf the snail has been at, so the jar shows the lesson's worry. */
  _bite(ctx, c, cols) {
    const x = 252, y = JAR.soilY - 6;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 13, 7, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = darken(cols.leaf, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y, 13, 7, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = mix(cols.leaf, c.wood, 0.25);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 2, y - 2, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = cols.soil;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 4, y + 1, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = cols.soil;
    ctx.fill();
  }

  _drawGases(ctx, c, cols) {
    const m = this._m;
    drawCard(ctx, c, GAS_CARD.x, GAS_CARD.y, GAS_CARD.w, GAS_CARD.h);
    pill(ctx, c, "the jar's air", GAS_CARD.x + 10, GAS_CARD.y + 17, { bg: c.accent, size: 14, align: 'left' });
    const gx = GAS_CARD.x + 16, gw = GAS_CARD.w - 32;
    const o2 = this._holdText('o2', () => `${m.o2.toFixed(1)} %`);
    const co2 = this._holdText('co2', () => `${m.co2 < 1 ? m.co2.toFixed(2) : m.co2.toFixed(1)} %`);
    const sg = this._holdText('sg', () => `${Math.round(m.sugar)} days`);
    const row = (y, barY, name, value, frac, col) => {
      pill(ctx, c, name, gx, y, { bg: col, size: 14, align: 'left' });
      pill(ctx, c, value, gx + gw, y, { bg: mix(c.bgSurface, col, 0.2), size: 14, align: 'right', ink: c.label });
      gasBar(ctx, c, gx, barY, gw, 18, frac, col);
    };
    row(92, 108, 'oxygen', o2, m.o2 / O2_MAX, cols.o2);
    row(146, 162, 'carbon dioxide', co2, m.co2 / O2_MAX, cols.co2);
    pill(ctx, c, 'plant sugar', gx, 200, { bg: cols.sugar, size: 14, align: 'left' });
    pill(ctx, c, sg, gx + gw, 200, { bg: mix(c.bgSurface, cols.sugar, 0.2), size: 14, align: 'right', ink: c.label });
    sugarBar(ctx, c, gx, 216, gw, 14, m.sugar / SUGAR_0, cols);
  }

  _drawStrip(ctx, c, cols) {
    const m = this._m;
    drawCard(ctx, c, STRIP.x, STRIP.y, STRIP.w, STRIP.h);
    pill(ctx, c, 'oxygen, 48 h', STRIP.x + 10, STRIP.y + 17, { bg: c.accent, size: 14, align: 'left' });
    const ck = m.clock();
    const day = Math.min(m.days, Math.floor(m.day + 1e-6));
    const label = this._holdText('when', () => (ck ? `day ${day} \u00b7 ${ck}` : `day ${day} of ${m.days}`));
    // A solid chip the way the other readouts are, so the ink is never a guess.
    pill(ctx, c, label, STRIP.x + STRIP.w - 10, STRIP.y + 17,
      { bg: ck === 'dawn' ? c.s5 : cols.o2, size: 14, align: 'right' });
    stripChart(ctx, c, m.trace, cols, { ...PLOT, litAt: (d) => m.litAt(d) });
  }

  _drawReadings(ctx, c) {
    const m = this._m;
    const rows = this._rows.map((r) => ({ a: r.a, b: r.b, col: r.col, pop: r.born }));
    readingCard(ctx, c, READ.x, READ.y, READ.w, READ.h, 'your readings', rows, { empty: 'start a run', max: 3 });
  }

  _drawChips(ctx, c, t) {
    const m = this._m;
    pill(ctx, c, 'sealed jar', 14, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, LAMP_SHORT[m.lamp], 14, 62, { bg: m.lit() ? c.warning : c.s5, size: 14, align: 'left' });
    lifeChips(ctx, c, m.plantAlive, m.snailAlive, 452, 24, !m.snailIn);
    const v = this._verdictFor(c);
    if (v.length) {
      const q = popAt(this._verdictAge, 0.1);
      if (q) chipRow(ctx, c, v.map((s) => ({ text: s.text, bg: s.bg })), 24, 490, { ...q, gap: 8 });
    }
    const hint = this._hint();
    if (hint) pill(ctx, c, hint, 14, 96, { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  /** The one thing this beat is waiting for. */
  _hint() {
    const m = this._m;
    if (this.stage === S_NOSNAIL && this._outK < 0.5 && this._outK === this._outTarget) return 'lift the snail out';
    if (!m.running) {
      if (this.stage === S_NOSNAIL) return 'run it again';
      return RUN_HINT[this.stage] ?? 'run the days';
    }
    if (m.lamp !== 'cycle') return null;
    const got = (w) => this._rows.some((r) => r.a.includes(w));
    // Only ask for a reading the learner can still take.
    for (const w of ['dawn', 'dusk']) {
      if (!got(w) && m.nextMark(w) != null) return `read at ${w}`;
    }
    return null;
  }

  _verdictFor(c) {
    const m = this._m;
    if (!m.finished) return [];
    const r = m.reading();
    if (this.stage === S_ON) return [{ text: 'gases steady: both alive', bg: c.good }];
    if (this.stage === S_OFF) {
      // Name the two deaths, which is what the slide now says happens.
      const v = [];
      if (m.died.snail >= 0) v.push({ text: `snail: day ${Math.round(m.died.snail)}`, bg: c.bad });
      if (m.died.plant >= 0) v.push({ text: `plant: day ${Math.round(m.died.plant)}`, bg: c.bad });
      return v.length ? v : [{ text: `oxygen down to ${r.o2} %`, bg: c.bad }];
    }
    if (this.stage === S_CYCLE) return [{ text: 'thirty days: both alive', bg: c.good }];
    return [{ text: 'plant breathing at dawn: oxygen lowest', bg: c.good }];
  }
}
