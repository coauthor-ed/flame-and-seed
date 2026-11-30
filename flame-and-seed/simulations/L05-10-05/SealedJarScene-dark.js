/**
 * SealedJarScene (preset: dark) - blk-l05-10-05-s02 (observe) and
 * blk-l05-10-05-s03 (what-if). The three sabotages Ajji offers: the dark jar,
 * the jar with the carbon dioxide taken out, and the Earth with every green
 * cell switched off. Run one, watch the two stores empty on their own clocks,
 * and read the day each one gives out.
 *
 * Beats (the two slides split differently, so the scene carries two maps):
 *   observe (splitSteps() counts 4)
 *     0 Lens card - the two small jars as before; the Earth is a cartoon globe
 *                   with real masses on its readouts.
 *     1 Dark jar  - the lamp off. Nothing is made, the snail eats the leaves,
 *                   and the leaves go before the plant's store does.
 *     2 No CO2    - the lamp on, no carbon dioxide in the air. The leaf has
 *                   full light and nothing to attach; the air goes first.
 *     3 Earth     - every green cell off. The food is gone in the fifth year
 *                   and the oxygen readout has barely moved.
 *   what-if (splitSteps() counts 3, STEP ids setup/run/nails)
 *     0 Setup     - the three worlds and the question; every control hidden.
 *     1 Run       - the three sabotages, one press each, three verdicts.
 *     2 Nails     - the verdicts stay up; the order of failure lands.
 *
 * Canvas: the jars emptying, the lamp beam, the snail's breath and the globe
 * going grey are all motion, so this is a canvas scene. Labels are chips and
 * bars only: the numbers on a bar never change text while a run plays, so the
 * learner reads the bars and gets the exact readings in the log below them.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, font, alpha, mix, darken, drawWall, drawShelf, rr } from '../shared/StoryKit.js';
import { Air } from '../shared/LabKit.js';
import {
  WORLDS, JAR_O2_G, PLANT_STORE_G,
  EARTH_SUGAR_GT, EARTH_O2_GT, EARTH_FOOD_YEARS, EARTH_AIR_YEARS, CLOCK_JUMP,
  JarModel, EarthModel, BreathDots, drawWorld, drawEarthPanel, drawGauge, drawLogCard,
  drawYearAxis, drawYearLane, leafSink, jarBox, makeAxis, gt,
} from './SealedJarKit.js';

const S_LENS = 0, S_DARK = 1, S_NOCO2 = 2, S_EARTH = 3, S_SETUP = 4, S_RUN = 5, S_NAILS = 6;
const MAP_OBSERVE = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const MAP_WHATIF = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const IDS = ['dark', 'noc02', 'earth'];

/** Where the sealed jar stands on the bench, in the one-world beats. */
const JAR = jarBox(160, 398, 186, 222);
const JAR_AIR = { x0: JAR.x0 + 12, y0: JAR.y0 + 20, x1: JAR.x1 - 12, y1: JAR.y1 - 30 };
const GLOBE = { x: 160, y: 300, r: 84 };
const EARTH_AXIS = makeAxis(326, 644, 490);
const COL = { x: 300, w: 356 };

export class SealedJarSceneDark extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  // tools/beat-check reads this one statically, so it stays a literal.
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }],
    [{ idx: 1, dwellMs: null }],
    [{ idx: 2, dwellMs: null }],
    [{ idx: 3, dwellMs: null }],
  ];
  /** The two slides split differently, so each gets its own map and stage ids. */
  static BEAT_MAPS = { 4: MAP_OBSERVE, 3: MAP_WHATIF };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Three sabotages of one living world. In the dark jar the lamp is off: the plant burns its store, the snail eats ' +
    'the leaves, and the leaves are the first thing to go, on the eleventh day, while the oxygen in the half ' +
    'litre of air lasts nine more days and the plant still holds half its sugar. In the no carbon dioxide jar the ' +
    'lamp is on but the leaf has nothing for RuBisCO to attach, so nothing is built and the snail runs out of air ' +
    'first, on the eighth day, with the oxygen in the jar gone by the eleventh. On the Earth, with every green cell ' +
    'switched off, the carbon in living things is gone in the fifth year, while the oxygen in the air is good for ' +
    'four thousand three hundred years.';

  static CONTROLS = [
    { type: 'button', id: 'dark', label: 'The dark jar', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'noc02', label: 'The no CO2 jar', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'earth', label: 'The Earth', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'dark';
    this._world = 'dark';
    this._jars = { dark: new JarModel('dark'), noc02: new JarModel('noc02') };
    this._earth = new EarthModel();
    this._air = new Air(11, 30, JAR_AIR);
    this._dots = new BreathDots(23, 12);
    this._rows = [];            // the run on screen: log rows only ever appear
    this._head = [];            // the rows that are there before any run
    this._firstAt = { dark: -1, noc02: -1, earth: -1 };  // when each gave out
    this._go = { dark: false, noc02: false, earth: false };  // started, by the learner
    this._lastFirst = -1;       // the age of the most recent first failure
    this._ran = { dark: false, noc02: false, earth: false };
  }

  // -- Lens card --------------------------------------------------------------------
  lensRows(c) {
    return [
      {
        icon: (g, x, y, t) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t * 6) * 10, y + Math.sin(t * 6) * 10);
          g.moveTo(x, y); g.lineTo(x + Math.cos(t * 0.5) * 6, y + Math.sin(t * 0.5) * 6); g.stroke();
        },
        text: 'a jar day passes in half a second',
        sub: 'both jars run the same clock',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fillStyle = c.water; g.fill();
          g.beginPath(); g.arc(x - 4, y - 3, 6, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill();
          g.beginPath(); g.arc(x + 6, y + 4, 5, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill();
        },
        text: 'the Earth is a cartoon globe',
        sub: 'its masses are the real ones',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 19, y - 6, 16, 13, 4); g.fillStyle = c.s1; g.fill();
          rr(g, x - 1, y - 11, 20, 22, 5); g.fillStyle = c.s2; g.fill();
        },
        text: 'two stores, two sizes',
        sub: '0.13 g of oxygen against 0.20 g of sugar',
      },
    ];
  }

  // -- beats ------------------------------------------------------------------------
  enter(stage) {
    if (stage === S_DARK) this._reset('dark');
    else if (stage === S_NOCO2) this._reset('noc02');
    else if (stage === S_EARTH) this._reset('earth');
    // The gas in the jar is decoration - thirty molecules drifting - but it
    // drifts from wherever the last beat left it, so a fresh Air on every beat
    // is what makes a learner who walked here see the same jar as one who
    // opened here. Seeded, so it is the same jar either way.
    this._air = new Air(11, 30, JAR_AIR);
    this._dots = new BreathDots(23, 12);
    this.requestUiUpdate?.();
  }

  isControlHidden() {
    return this.stage === S_LENS || this.stage === S_SETUP;
  }
  isControlDisabled() {
    return this._oneWorld() && this._go[this._world] && !this._settled();
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'earth') this._start('earth');
    else if (id === 'dark' || id === 'noc02') this._start(id);
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this._oneWorld()) {
      // a tap on the jar or the globe runs it too, for phones
      const box = this._world === 'earth'
        ? { x0: GLOBE.x - GLOBE.r, x1: GLOBE.x + GLOBE.r, y0: GLOBE.y - GLOBE.r, y1: GLOBE.y + GLOBE.r }
        : { x0: JAR.x0 - 26, x1: JAR.x1 + 26, y0: JAR.y0 - 30, y1: JAR.y1 + 8 };
      if (p.x > box.x0 && p.x < box.x1 && p.y > box.y0 && p.y < box.y1) {
        this._start(this._world);
      }
      return;
    }
    if (this.stage !== S_RUN && this.stage !== S_NAILS) return;
    const i = Math.floor((p.x - 20) / 220);
    if (i < 0 || i > 2 || p.y < 84 || p.y > 420) return;
    this._start(IDS[i]);
    this.requestUiUpdate?.();
  }

  _oneWorld() { return this.stage === S_DARK || this.stage === S_NOCO2 || this.stage === S_EARTH; }
  _modelOf(id) { return id === 'earth' ? this._earth : this._jars[id]; }
  _jar() { return this._jars[this._world] ?? this._jars.dark; }
  _model() { return this._modelOf(this._world); }
  _settled() { return this._model().over; }

  // -- running ----------------------------------------------------------------------
  /** Put a world on the bench, wound to the start. Nothing moves until it is run. */
  _reset(id) {
    this._world = id;
    this.mode = id;
    this._go[id] = false;
    this._firstAt[id] = -1;
    if (id === 'earth') {
      this._earth.reset();
      this._head = [{ text: 'sugar in living things', n: gt(EARTH_SUGAR_GT), col: this.colors?.s3 }];
      this._rows = this._head;
      return;
    }
    this._jars[id].reset(id);
    this._air = new Air(11, 30, JAR_AIR);
    this._dots = new BreathDots(23, 12);
    this._head = [
      { text: 'oxygen at the start', n: '21%', col: this.colors?.s1 },
      { text: 'plant store at the start', n: '0.20 g', col: this.colors?.s3 },
    ];
    this._rows = this._head;
  }

  /** The dial: reset that world and let it run. */
  _start(id) {
    this._reset(id);
    this._go[id] = true;
    this._ran[id] = true;
  }

  update(d) {
    // every world the learner has started keeps running, so the three panels of
    // the what-if each carry on to their own result
    for (const id of IDS) {
      if (!this._go[id] || this._modelOf(id).over) continue;
      if (id === 'earth') this._earthStep(d, id);
      else this._jarStep(d, id);
    }
    // the breath keeps drifting after a run, so a finished beat is not a dead one
    const m = this._jars.noc02;
    const sink = this._world === 'noc02' && this._go.noc02 && m.lightOn && !m.over ? leafSink(JAR) : null;
    // this.age, not this.clock: the gas drift is decoration, and phase-locking it
    // to the scene clock would make the molecules sit somewhere different
    // depending on how many beats the learner walked through to get here.
    this._dots.update(d, this.age, JAR_AIR, sink);
    this._air.update(d, this.age, JAR_AIR, null);
  }

  _jarStep(d, id) {
    const m = this._jars[id];
    const ev = m.step(d);
    if (ev == null) return;
    const rows = [...this._head, ...m.logRows(this.colors)];
    if (ev === 'snail' && this._firstAt[id] < 0) {
      this._firstAt[id] = this.age;
      this._lastFirst = this.age;
      this.celebrate(JAR.x0 + 92, JAR.y0 + 46, 22);
    }
    // the log on screen belongs to the world in front of the learner
    if (id === this._world) this._rows = rows;
  }

  _earthStep(d, id) {
    const ev = this._earth.step(d);
    if (ev == null) return;
    const rows = [...this._head];
    if (ev === 'leaves') rows.push({ text: 'the leaves go', n: 'year 1', col: this.colors.warning });
    if (ev === 'food') {
      rows.push({ text: 'living sugar left', n: '0 Gt', col: this.colors.bad });
      // the clock note is a log row too, so it can only ever appear
      rows.push({ text: 'the clock speeds up', n: `\u00d7${CLOCK_JUMP}`, col: this.colors.warning });
      if (this._firstAt.earth < 0) {
        this._firstAt.earth = this.age;
        this._lastFirst = this.age;
        this.celebrate(GLOBE.x, GLOBE.y - 40, 26);
      }
    }
    if (ev === 'end') rows.push({ text: 'oxygen left in the air', n: '0 Gt', col: this.colors.bad });
    if (id === this._world) this._rows = rows;
  }

  busy() {
    for (const id of IDS) if (this._go[id] && !this._modelOf(id).over) return true;
    return this._lastFirst >= 0 && this.age - this._lastFirst < 1.7;
  }

  // -- draw -------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_LENS || this.stage === S_SETUP) { this._drawThree(ctx, c, t, 'idle'); return; }
    if (this.stage === S_RUN || this.stage === S_NAILS) { this._drawThree(ctx, c, t, 'whatif'); return; }
    drawShelf(ctx, c, 26, 294, 402);
    this._drawWorld(ctx, c, t);
    this._drawName(ctx, c, t);
    this._drawReadouts(ctx, c, t);
  }

  _drawName(ctx, c, t) {
    const w = WORLDS[this._world];
    const q = popAt(this.age, 0.3);
    if (q) pill(ctx, c, w.name, 160, 446, { bg: c.s3, size: 15, ...q });
    const q2 = popAt(this.age, 0.6);
    if (q2) pill(ctx, c, w.chip, 160, 482, { bg: c.warning, size: 14, ...q2 });
  }

  _drawWorld(ctx, c, t) {
    if (this._world === 'earth') {
      drawEarthPanel(ctx, c, t, {
        ...GLOBE, green: this._earth.green, dead: this._earth.dead, sun: -1, plinth: true,
      });
      return;
    }
    const m = this._jar();
    drawWorld(ctx, c, t, { model: m, box: JAR, air: this._air, dots: this._dots, lamp: m.light });
    // the one thing that is missing, named where it is missing
    if (this._go[this._world] && !m.over) {
      const leaf = leafSink(JAR);
      if (m.light) {
        leader(ctx, 160, 232, leaf.x + 6, leaf.y - 12, alpha(c.warning, 0.9));
        pill(ctx, c, 'nothing to attach', 160, 214, { bg: c.warning, size: 14 });
      } else {
        leader(ctx, 176, 232, 205, 152, alpha(c.warning, 0.9));
        pill(ctx, c, 'no light', 160, 214, { bg: c.warning, size: 14 });
      }
    }
  }

  /** The bars, the two stores, the verdict and the log, in the right-hand column. */
  _drawReadouts(ctx, c, t) {
    const earth = this._world === 'earth';
    const m = this._model();
    const cardH = earth ? 160 : 250;
    rr(ctx, COL.x, 92, COL.w, cardH, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, COL.x, 88, COL.w, cardH, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(earth ? 'in the living world' : 'in the jar', COL.x + 12, 110);

    const gx = COL.x + 12, gw = COL.w - 24;
    if (earth) {
      drawGauge(ctx, c, gx, 152, gw, {
        label: 'sugar', k: m.sugarPct / 100, col: c.s3, start: gt(EARTH_SUGAR_GT), end: '0',
      });
      drawGauge(ctx, c, gx, 204, gw, {
        label: 'oxygen', k: m.o2Pct / 100, col: c.s1, start: gt(EARTH_O2_GT), end: '0',
      });
      this._drawVerdict(ctx, c, t, 266);
      drawLogCard(ctx, c, COL.x, 288, COL.w, 'your numbers', this._rows);
      drawYearLane(ctx, c, 444, EARTH_FOOD_YEARS, m.year, c.s3, 'food', EARTH_AXIS);
      drawYearLane(ctx, c, 466, EARTH_AIR_YEARS, m.year, c.s1, 'air', EARTH_AXIS);
      drawYearAxis(ctx, c, m.year, { ax: EARTH_AXIS, cursorCol: c.accent });
      return;
    }
    drawGauge(ctx, c, gx, 152, gw, {
      label: 'oxygen', k: m.o2pct / 21, col: c.s1, start: '21%', end: '0',
    });
    drawGauge(ctx, c, gx, 204, gw, {
      label: 'plant food', k: m.storePct / 100, col: c.s3, start: '0.20 g', end: '0',
    });
    // the two stores, measured against each other: the jar's oxygen is the small one
    ctx.beginPath();
    ctx.moveTo(gx, 244);
    ctx.lineTo(gx + gw, 244);
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('the two stores', gx, 266);
    // the mass printed here is the jar's oxygen, not its 0.60 g of air
    this._storeRow(ctx, c, gx, gw, 296, 'oxygen', JAR_O2_G, c.s1, '0.126 g');
    this._storeRow(ctx, c, gx, gw, 326, 'sugar', PLANT_STORE_G, c.s3, '0.20 g');
    this._drawVerdict(ctx, c, t, 372);
    drawLogCard(ctx, c, COL.x, 392, COL.w, 'your numbers', this._rows);
  }

  /** One store, drawn to the same scale as the other one. */
  _storeRow(ctx, c, x, w, y, label, grams, col, text) {
    pill(ctx, c, label, x, y, { bg: col, size: 14, align: 'left' });
    const barX = x + 104, barW = w - 104;
    rr(ctx, barX, y - 9, barW - 62, 18, 9);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.35);
    ctx.fill();
    const fw = Math.max(12, (barW - 62) * (grams / PLANT_STORE_G));
    rr(ctx, barX, y - 9, fw, 18, 9);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w, y);
  }

  _drawVerdict(ctx, c, t, y) {
    if (!this._oneWorld()) return;
    if (!this._go[this._world]) {
      pill(ctx, c, this._world === 'earth' ? 'run the Earth' : 'run the jar', COL.x + COL.w / 2, y, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
      return;
    }
    if (this._firstAt[this._world] < 0) {
      pill(ctx, c, 'running', COL.x + COL.w / 2, y, { bg: c.s1, size: 14 });
      return;
    }
    const p = popAt(this.age - this._firstAt[this._world], 0);
    if (!p) return;
    if (this._world === 'earth') {
      pill(ctx, c, `first: the food \u00b7 year ${EARTH_FOOD_YEARS}`, COL.x + COL.w / 2, y, {
        bg: c.warning, size: 15, ...p,
      });
      return;
    }
    const starved = this._jar().ev.snail?.cause === 'starved';
    pill(ctx, c, `first: ${starved ? 'the leaves' : 'the air'} \u00b7 day ${Math.round(this._jar().ev.snail.day)}`,
      COL.x + COL.w / 2, y, { bg: starved ? c.warning : c.bad, size: 15, ...p });
  }

  // -- the three worlds, side by side (Lens, setup, run, nails) -----------------------
  _drawThree(ctx, c, t, mode) {
    const whatif = mode === 'whatif';
    for (let i = 0; i < 3; i++) {
      const id = IDS[i];
      const x = 20 + i * 220, w = 200, y = 84, h = 332;
      rr(ctx, x, y + 4, w, h, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, x, y, w, h, 11);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      const q = popAt(this.age, 0.15 + i * 0.12);
      pill(ctx, c, WORLDS[id].name, x + w / 2, y + 22, { bg: c.s3, size: 15, ...(q ?? {}) });
      if (id === 'earth') {
        drawEarthPanel(ctx, c, t, {
          x: x + w / 2, y: 214, r: 58, green: this._earth.green, dead: this._earth.dead, plinth: true,
        });
        drawGauge(ctx, c, x + 12, y + 268, w - 24, {
          label: 'sugar', k: this._earth.sugarPct / 100, col: c.s3,
        });
      } else {
        const m = this._jars[id];
        drawWorld(ctx, c, t, {
          model: m, box: jarBox(x + w / 2, 318, 118, 128), lamp: m.light, s: 0.55,
        });
        drawGauge(ctx, c, x + 12, y + 268, w - 24, {
          label: 'oxygen', k: m.o2pct / 21, col: c.s1,
        });
      }
      const res = this._panelResult(id);
      if (res) pill(ctx, c, res.text, x + w / 2, y + h - 20, { bg: res.bg, size: 14 });
      else if (whatif) pill(ctx, c, 'not run yet', x + w / 2, y + h - 20, { bg: c.labelMuted, size: 14 });
    }
    this._drawThreeFooter(ctx, c, t, mode);
  }

  _panelResult(id) {
    if (id === 'earth') {
      if (!this._earth.ev.food) return null;
      return { text: `food first \u00b7 year ${EARTH_FOOD_YEARS}`, bg: this.colors.warning };
    }
    const m = this._jars[id];
    if (!m.ev.snail) return null;
    const starved = m.ev.snail.cause === 'starved';
    return {
      text: `${starved ? 'leaves' : 'air'} first \u00b7 day ${Math.round(m.ev.snail.day)}`,
      bg: starved ? this.colors.warning : this.colors.bad,
    };
  }

  _drawThreeFooter(ctx, c, t, mode) {
    if (mode === 'idle') {
      if (this.stage === S_SETUP) {
        // the what-if's own footer sits well below the Lens card's chip, so the
        // frame the Lens beat left behind cannot collide with this beat
        pill(ctx, c, 'in each jar, what runs out first?', 340, 452, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
        pill(ctx, c, 'food or oxygen', 340, 490, { bg: c.accent, size: 15 });
      } else {
        pill(ctx, c, 'three sabotages', 340, 58, { bg: c.s3, size: 15 });
      }
      return;
    }
    const ranAll = this._ran.dark && this._ran.noc02 && this._ran.earth;
    if (this.stage === S_RUN && !ranAll) {
      pill(ctx, c, 'turn the dial: run all three', 340, 452, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const p = popAt(this.age, 0.2);
    if (p) pill(ctx, c, 'the order of failure', 340, 452, { bg: c.accent, size: 15, ...p });
    const q = popAt(this.age, 0.6);
    // one store per world, and the two jars do not give out on the same one
    if (q) pill(ctx, c, 'dark: leaves \u00b7 no CO2: air \u00b7 Earth: food', 340, 490, { bg: c.warning, size: 15, ...q });
  }
}
