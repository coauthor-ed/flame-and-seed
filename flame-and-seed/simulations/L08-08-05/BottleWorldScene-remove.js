/**
 * BottleWorldScene-remove - blk-l08-08-05-s02 (observe) and blk-l08-08-05-s03
 * (what-if). The book's three removals, run twice: once in Ajji's bottle, and
 * once on a model of the whole Earth with the same readouts scaled up. The
 * third one is not a what-if: it is the measured carbon dioxide line.
 *
 * Beats (the observe slide's four paragraphs, splitSteps counts 4):
 *   0 Lens card  - the bottle as before, the Earth's air drawn on the real
 *                  record since 1800, and a century in about seven seconds.
 *   1 No crowd   - no decomposers. Run the bottle a year and the Earth a
 *                  century: the dead piles up, the soil's nitrogen falls, the
 *                  plants yellow, the Earth's forests go in decades.
 *   2 No wolf    - no top predator. The plant-eaters boom, strip the plants and
 *                  crash; the bottle swings wildly, the forest is eaten bare.
 *   3 Double CO2 - the air itself. Plants make a little more leaf, the air holds
 *                  the ground's warmth, the sea turns more acid.
 *
 * Beats (the what-if slide's three STEP blocks, splitSteps counts 3):
 *   0 setup - the three removals as questions: for each, what fails and how
 *             fast? Tapping an answer commits it; the dial stays hidden.
 *   1 run   - the dial, one button per removal, and Run. Three centuries pass
 *             in seven seconds and the answer lands on the card.
 *   2 nails - the three cards with their answers, and what carbon dioxide does
 *             besides feeding a leaf.
 *
 * Canvas: the Earth in cross-section with its forest, its wolf, its deer and
 * its sea, a carbon dioxide line climbing through the present year, and the
 * bottle beside it. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawKabir } from '../shared/CastKit.js';
import { mix, darken, font, rr, pill, popAt, drawWall, drawClockIcon } from '../shared/StoryKit.js';
import { Bottle, M } from '../L08-08-03/BottleWorldKit.js';
import {
  Earth, EM, SAB, sabOf, NOW, panelCard, drawBottlePanel, drawEarthWorld, drawRecord, chipRow,
} from './RemoveKit.js';

// -- Layout, the 680 x 520 design space --------------------------------------------

const HEAD = { x: 16, y: 12, w: 648, h: 56 };
const BOTTLE = { x: 16, y: 80, w: 310, h: 296 };
const EARTH = { x: 334, y: 80, w: 330, h: 296 };
const BOTTLE_BOX = { x: 21, y: 106, w: 300, h: 248 };
const WORLD = { x: 339, y: 106, w: 320, h: 142 };
const CHART = { x: 339, y: 256, w: 320, h: 96 };
const CHIP_Y = 362;
const BOT = { x: 16, y: 384, w: 648, h: 128 };
const CARD_W = 212;
const cardX = (i) => BOT.x + 8 + i * (CARD_W + 8);
const ROW_Y = [430, 462, 494];

// -- Beats -----------------------------------------------------------------------------

const S_LENS = 0, S_DECOMP = 1, S_PREDATOR = 2, S_CO2 = 3;
const W_SETUP = 4, W_RUN = 5, W_NAILS = 6;

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_DECOMP, dwellMs: null }],
  [{ idx: S_PREDATOR, dwellMs: null }],
  [{ idx: S_CO2, dwellMs: null }],
];
const MAP_WHATIF = [
  [{ idx: W_SETUP, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

/** Which removal each beat of the observe slide is talking about. */
const BEAT_SAB = { [S_DECOMP]: 'decomp', [S_PREDATOR]: 'predator', [S_CO2]: 'co2' };

/** The bottle under each removal, in the family's own units. */
const BOTTLE_CFG = {
  none: { decomp: 'many', snail: 8, beetle: 2 },
  decomp: { decomp: 'none', snail: 8, beetle: 2 },
  predator: { decomp: 'many', snail: 8, beetle: 0 },
  co2: { decomp: 'many', snail: 8, beetle: 2, co2: M.co2_0 * 2 },
};

const SAG = { decomp: 's5', predator: 's4', co2: 's2' };

export class BottleWorldSceneRemove extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 4: BEAT_STEP_MAP, 3: MAP_WHATIF };
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Ajji\'s bottle beside a model of the whole Earth, and three removals run on both. Take the decomposers out: ' +
    'the dead piles up, the soil\'s usable nitrogen falls from 260 to zero, the plants yellow in the second ' +
    'month of the bottle, and on the Earth model the soil is spent by 1845 and the forest is half down by ' +
    '1870. Take the top predator out: the plant-eaters multiply nearly sevenfold in twenty-five years, leave ' +
    'a third of the forest after fifty years, and then crash. Double the carbon dioxide: the leaves make eight ' +
    'per cent more and stop there, while the air holds the ground\'s warmth and the sea falls from ' +
    'pH 8.20 to 8.11. The Earth\'s carbon dioxide line is the measured one, 283 parts per million in ' +
    '1800 and 425 in 2025, and it keeps rising.';

  static CONTROLS = [
    { type: 'button', id: 'decomp', label: 'Remove: decomposers', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'predator', label: 'Remove: top predator', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'co2', label: 'Remove: double the CO2', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run it' },
    { type: 'button', id: 'all', label: 'Run all three' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'decomp';
    this._picks = { decomp: null, predator: null, co2: null };
    this._results = { decomp: null, predator: null, co2: null };
    this._log = [];
    this._queue = [];
    this._dialled = false;
    this._sabKey = 'none';
    this._doneAge = -1;
    this._readT = 0;
    this._nowAge = -1;            // the confetti, at the present year
    this._bottle = new Bottle(11);
    this._earth = new Earth();
    this._quiet();
  }

  /** A still world at the start of the record, with both models reset. */
  _quiet() {
    this._bottle = new Bottle(11);
    this._bottle.configure(BOTTLE_CFG.none);
    this._bottle.reset();
    this._earth = new Earth();
    this._earth.configure({ sab: 'none' });
    this._earth.reset();
    this._shown = this._snapshot();
  }

  /** The removal this frame is about. */
  _sab() {
    if (this.stage >= W_SETUP) return this.mode;
    return BEAT_SAB[this.stage] ?? 'none';
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._doneAge = -1;
    this._readT = 0;
    this._queue = [];
    this._nowAge = -1;
    if (stage === S_LENS) {
      this._log = [];
      this._picks = { decomp: null, predator: null, co2: null };
      this._results = { decomp: null, predator: null, co2: null };
      this._dialled = false;
      this._quiet();
      return;
    }
    if (stage === S_DECOMP || stage === S_PREDATOR || stage === S_CO2) {
      // a fresh removal for this paragraph, the log from the last one still here
      this._prep(BEAT_SAB[stage]);
      return;
    }
    // the what-if
    this.mode = 'decomp';
    this._dialled = false;
    this._quiet();
    // a lesson resumed on the last beat has no runs behind it, so the three
    // models are settled at once and the answers are there to read
    if (stage === W_NAILS) {
      for (const s of SAB) if (!this._results[s.key]) this._results[s.key] = this._settle(s.key, false);
      this._settle('co2', true);            // the world stays on the measured line
      this.mode = 'co2';
      this._dialled = true;
    }
  }

  /** Both models set up for a removal, neither running yet. */
  _prep(key) {
    this._sabKey = key;
    this._bottle = new Bottle(11);
    this._bottle.configure(BOTTLE_CFG[key]);
    this._bottle.reset();
    this._earth = new Earth();
    this._earth.configure({ sab: key });
    this._earth.reset();
    this._shown = this._snapshot();
  }

  /** Run a removal to its end without animating it, and hand back the verdict. */
  _settle(key, keep) {
    this._prep(key);
    this._bottle.start();
    this._earth.start();
    this._bottle.advance(M.days);
    this._earth.advance(this._earth.span);
    const out = { key, earth: this._earth.verdict(), bottle: this._bottleVerdict() };
    this._log = this._log.filter((r) => r.key !== key).concat([out]);
    this._shown = this._snapshot();
    if (!keep) this._prep(this._sab());
    return out.earth;
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage < W_SETUP) return id !== 'run';       // the observe slide names its own removal
    if (this.stage === W_SETUP) return true;              // the prediction is committed first
    return id === 'all' && this._queue.length > 0;
  }

  isControlDisabled() { return this._bottle.running || this._earth.running; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'decomp' || id === 'predator' || id === 'co2') {
      this.mode = id;
      this._dialled = true;
      this._queue = [];
      this._start(id);
    } else if (id === 'run') {
      this._start(this._sab());
    } else if (id === 'all') {
      this._results = { decomp: null, predator: null, co2: null };
      this._queue = ['decomp', 'predator', 'co2'];
      this._start(this._queue.shift());
    }
    this.requestUiUpdate?.();
  }

  /** A tap: on the setup beat it commits a prediction, otherwise it runs. */
  pointerUp(p) {
    if (this.stage === W_SETUP) {
      const i = Math.floor((p.x - BOT.x - 8) / (CARD_W + 8));
      if (i < 0 || i > 2) return;
      const s = SAB[i];
      const k = ROW_Y.findIndex((y) => Math.abs(p.y - y) < 16);
      if (k < 0) return;
      this._picks[s.key] = s.picks[k];
      this.requestUiUpdate?.();
      return;
    }
    if (this.stage === S_LENS) return;
    if (this._bottle.running || this._earth.running) return;
    const near = (b) => p.x >= b.x - 6 && p.x <= b.x + b.w + 6 && p.y >= b.y - 6 && p.y <= b.y + b.h + 6;
    if (!near(BOTTLE) && !near(EARTH)) return;
    this._start(this._sab());
  }

  // -- The run -------------------------------------------------------------------

  _start(key) {
    this._prep(key);
    this._bottle.start();
    this._earth.start();
  }

  update(d) {
    if (this._doneAge >= 0) this._doneAge += d;
    if (this._nowAge >= 0) this._nowAge += d;
    const b = this._bottle, e = this._earth;
    if (!b.running && !e.running) {
      if (this._queue.length) this._start(this._queue.shift());
      return;
    }
    b.advance((d * M.days) / EM.RUN_S);
    e.advance((d * e.span) / EM.RUN_S);
    // the present year, on the measured line: the one thing here is not a what-if
    if (this._nowAge < 0 && e.year >= NOW && this._sabKey === 'co2') this._nowMark();
    this._readT += d;
    if (this._readT >= 0.8) { this._readT = 0; this._shown = this._snapshot(); }
    if (!b.running && !e.running) this._land();
  }

  busy() {
    return this._bottle.running || this._earth.running || this._queue.length > 0
      || (this._doneAge >= 0 && this._doneAge < 2.2) || (this._nowAge >= 0 && this._nowAge < 1.4);
  }

  _nowMark() {
    this._nowAge = 0;
    this.celebrate(EARTH.x + EARTH.w * 0.34, WORLD.y + 60, 30);
  }

  /** The run lands: the numbers are held, the log gains a row, the cards fill. */
  _land() {
    this._shown = this._snapshot();
    const key = this._sabKey;
    const row = { key, bottle: this._bottleVerdict(), earth: this._earth.verdict() };
    this._log = this._log.filter((r) => r.key !== key).concat([row]);
    this._results[key] = row.earth;
    this._doneAge = 0;
    if (key === 'co2' && this._nowAge < 0) this._nowMark();
    if (this.stage >= W_SETUP && this._queue.length === 0
      && this._results.decomp && this._results.predator && this._results.co2) {
      this.celebrate(EARTH.x + EARTH.w / 2, 200, 34);
    }
    this.requestUiUpdate?.();
  }

  _bottleVerdict() {
    const b = this._bottle;
    const v = b.verdict();
    return {
      day: Math.floor(b.day), yellow: b.yellowDay, dead: b.dead, co2: Math.round(b.co2),
      alive: v.alive, n: v.n, plant: Math.round(b.plant),
    };
  }

  /**
   * What a removal's answer reads. The two removals carry a year, because the
   * soil and the forest go in the real experiments the slide names. The carbon
   * dioxide one crosses a threshold this model set for itself, so it carries
   * the level it crossed and not a year the world has not agreed on.
   */
  _answer(key, v) {
    if (!v.failPart) return `forests ${Math.round(v.forest)}%`;
    if (key === 'co2') return `${v.failPart}, past pH ${(EM.PH0 - EM.PH_FAIL).toFixed(2)}`;
    return `${v.failPart}, ${v.failYear}`;
  }

  /** The strings the chips show, refreshed about once a second and at the end. */
  _snapshot() {
    const b = this._bottle, e = this._earth;
    return {
      b: {
        day: String(Math.floor(b.day)),
        dead: `${b.dead.toFixed(1)} g`,
        plant: `${Math.round(b.plant)}%`,
        co2: `${Math.round(b.co2)} ppm`,
        n: String(Math.round(b.nFree)),
      },
      e: {
        year: String(Math.round(e.year)),
        forest: `${Math.round(e.forest)}%`,
        deer: `${e.deer.toFixed(1)}x`,
        co2: `${Math.round(e.co2)} ppm`,
        temp: `+${e.temp.toFixed(1)} C`,
        ph: `pH ${e.ph.toFixed(2)}`,
        litter: e.litter.toFixed(1),
      },
    };
  }

  // -- The Lens card --------------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 12, y + 10);
          g.lineTo(x - 12, y - 4);
          g.arc(x, y - 4, 12, Math.PI, 0);
          g.lineTo(x + 12, y + 10);
          g.closePath();
          g.fillStyle = c.glass;
          g.fill();
          rr(g, x - 8, y + 1, 16, 9, 3);
          g.fillStyle = c.wood;
          g.fill();
        },
        text: 'the bottle, as before', sub: 'the same readouts, scaled up',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 12, y + 8);
          g.lineTo(x - 3, y + 2);
          g.lineTo(x + 5, y - 3);
          g.lineTo(x + 12, y - 10);
          g.strokeStyle = c.s1;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.stroke();
          g.beginPath();
          g.arc(x + 12, y - 10, 3, 0, Math.PI * 2);
          g.fillStyle = c.warning;
          g.fill();
        },
        text: 'the CO2 line is the real one', sub: 'ice cores and Mauna Loa, 1800 on',
      },
      {
        icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt),
        text: 'years pass in seconds', sub: 'a century in about seven seconds',
      },
    ];
  }

  // -- Draw ----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_LENS) {
      // behind the Lens card: the two worlds, and nothing else
      this._drawBottle(ctx, c, t);
      this._drawEarth(ctx, c, t);
      return;
    }
    this._drawHead(ctx, c, t);
    this._drawBottle(ctx, c, t);
    this._drawEarth(ctx, c, t);
    if (this.stage >= W_SETUP) this._drawCards(ctx, c, t);
    else this._drawLog(ctx, c, t);
  }

  /** A chip laid out left to right from x; returns the x just past it. */
  _chip(ctx, c, x, y, text, bg, o = {}) {
    const p = pill(ctx, c, text, x, y, { bg, size: o.size ?? 14, align: 'left', ...o });
    return p.x0 + p.w + (o.gap ?? 10);
  }

  _drawHead(ctx, c, t) {
    panelCard(ctx, c, HEAD, null);
    if (this.stage === W_SETUP) {
      const p1 = pill(ctx, c, 'predict first', HEAD.x + 20, HEAD.y + 19, { bg: c.accent, size: 15, align: 'left' });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('for each: what fails, and how fast?', p1.x0 + p1.w + 14, HEAD.y + 20);
      const n = Object.values(this._picks).filter(Boolean).length;
      let x = HEAD.x + 20;
      x = this._chip(ctx, c, x, HEAD.y + 42, 'this one is measured', c.s1);
      x = this._chip(ctx, c, x, HEAD.y + 42, 'you are inside it', c.warning);
      this._chip(ctx, c, x, HEAD.y + 42, n < 3 ? `${n} of 3 answered` : 'all three answered',
        n < 3 ? c.warning : c.good);
      drawKabir(ctx, c, 600, 64, 0.32, 'proud', t);
      return;
    }
    const e = this._earth, b = this._bottle;
    const key = this._sab();
    const s = sabOf(key);
    const running = b.running || e.running;
    let x = HEAD.x + 20;
    x = this._chip(ctx, c, x, HEAD.y + 19, s ? s.short : 'the world as it is',
      c[SAG[key]] ?? c.labelMuted, { size: 15 });
    drawClockIcon(ctx, c, x + 8, HEAD.y + 19, t);
    x = this._chip(ctx, c, x + 20, HEAD.y + 19, `day ${this._shown.b.day}`, running ? c.accent : c.labelMuted);
    drawClockIcon(ctx, c, x + 8, HEAD.y + 19, t);
    x = this._chip(ctx, c, x + 20, HEAD.y + 19, `year ${this._shown.e.year}`, running ? c.accent : c.labelMuted);
    // what to do next
    let msg = 'tap the world to run';
    let bg = c.accent;
    if (this._doneAge >= 0) { msg = 'run it again'; bg = c.good; }
    if (this.stage >= W_SETUP && !this._dialled) { msg = 'turn the dial'; bg = c.accent; }
    const pop = running || this._doneAge >= 0 ? 1 : 1 + 0.05 * Math.sin(t * 5);
    pill(ctx, c, running ? 'running' : msg, HEAD.x + HEAD.w - 20, HEAD.y + 19,
      { bg, size: 15, align: 'right', scale: pop });
    // the second line
    x = HEAD.x + 20;
    if (this.stage === W_NAILS) {
      const p = popAt(this.age, 0.3);
      if (p) {
        x = this._chip(ctx, c, x, HEAD.y + 42, 'every part, top and bottom', c.good, p);
        this._chip(ctx, c, x, HEAD.y + 42, 'food, blanket, acid', c.warning, p);
      }
      return;
    }
    if (this.stage >= W_SETUP) {
      this._chip(ctx, c, x, HEAD.y + 42, 'the Earth model, 1800 to 2100', c.labelMuted);
      return;
    }
    x = this._chip(ctx, c, x, HEAD.y + 42, 'the bottle: one year', c.labelMuted);
    x = this._chip(ctx, c, x, HEAD.y + 42, e.span <= 100 ? 'the Earth: a century' : 'the Earth: three centuries', c.labelMuted);
    if (this.stage === S_CO2) this._chip(ctx, c, x, HEAD.y + 42, 'the real line', c.s1);
  }

  _drawBottle(ctx, c, t) {
    panelCard(ctx, c, BOTTLE, 'the bottle', { hot: this._bottle.running });
    const low = this._bottle.nFree < M.n0 * 0.3;
    drawBottlePanel(ctx, c, BOTTLE_BOX, this._bottle, t, {
      title: `usable N ${this._shown.b.n} mg/kg`, titleBg: low ? c.bad : c.labelMuted,
    });
    const sb = this._shown.b;
    const dying = this._bottle.vigor < 55;
    chipRow(ctx, c, BOTTLE.x + BOTTLE.w / 2, CHIP_Y, [
      { text: `dead ${sb.dead}`, bg: c.s5 },
      { text: `plants ${sb.plant}`, bg: dying ? c.warning : c.s3 },
      { text: `CO2 ${sb.co2}`, bg: c.s1 },
    ]);
  }

  _drawEarth(ctx, c, t) {
    panelCard(ctx, c, EARTH, 'the Earth model', { hot: this._earth.running });
    drawEarthWorld(ctx, c, WORLD, this._earth, t);
    const se = this._shown.e;
    pill(ctx, c, se.temp, EARTH.x + EARTH.w - 10, WORLD.y + 16, { bg: c.warning, size: 14, align: 'right' });
    pill(ctx, c, se.ph, EARTH.x + EARTH.w - 10, WORLD.y + 132, { bg: c.s7, size: 14, align: 'right' });
    pill(ctx, c, `N ${this._earth.soilN} mg/kg`, WORLD.x + 58, WORLD.y + 132,
      { bg: this._earth.soilN < EM.N0 * 0.3 ? c.bad : c.labelMuted, size: 14 });
    drawRecord(ctx, c, CHART, this._earth, t);
    const boom = this._earth.deer > 3;
    chipRow(ctx, c, EARTH.x + EARTH.w / 2, CHIP_Y, [
      { text: `forest ${se.forest}`, bg: this._earth.forest < 50 ? c.warning : c.s3 },
      { text: `eaters ${se.deer}`, bg: boom ? c.warning : c.s4 },
      { text: `CO2 ${se.co2}`, bg: c.s1 },
    ]);
  }

  /** The observe slide's running record: one row per removal that has been run. */
  _drawLog(ctx, c, t) {
    panelCard(ctx, c, BOT, null);
    pill(ctx, c, 'your runs', BOT.x + 20, BOT.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    SAB.forEach((s, i) => {
      const y = ROW_Y[i];
      const row = this._log.find((r) => r.key === s.key);
      this._mark(ctx, c, BOT.x + 26, y, row ? 'tick' : 'none');
      const x = this._chip(ctx, c, BOT.x + 42, y, s.short, c.labelMuted, { size: 15 });
      if (!row) return;
      const bv = row.bottle, ev = row.earth;
      const x2 = this._chip(ctx, c, x, y, bv.yellow >= 0 ? `yellow, day ${bv.yellow}` : 'never yellow',
        bv.yellow >= 0 ? c.warning : c.good);
      const txt = this._answer(row.key, ev);
      this._chip(ctx, c, x2, y, txt, ev.failPart ? c.s6 : c.s3);
    });
    if (!this._log.length && !this._bottle.running && !this._earth.running) {
      const p = 1 + 0.05 * Math.sin(t * 5);
      pill(ctx, c, 'tap the world to run this removal', BOT.x + BOT.w - 20, BOT.y + 20,
        { bg: c.accent, size: 15, align: 'right', scale: p });
    }
  }

  /** The what-if's three cards: a prediction, then the answer. */
  _drawCards(ctx, c) {
    const shown = this.stage !== W_SETUP;
    SAB.forEach((s, i) => {
      const x = cardX(i);
      const done = this._results[s.key];
      panelCard(ctx, c, { x, y: BOT.y, w: CARD_W, h: BOT.h }, null, {
        hot: this._sab() === s.key && this._earth.running,
      });
      pill(ctx, c, s.short, x + CARD_W / 2, BOT.y + 20, {
        bg: this._sab() === s.key ? c.accent : c.labelMuted, size: 15,
      });
      ROW_Y.forEach((y, k) => {
        const opt = s.picks[k];
        const mine = this._picks[s.key] === opt;
        if (!shown) {
          ctx.beginPath();
          ctx.arc(x + 22, y, 7, 0, Math.PI * 2);
          ctx.fillStyle = mine ? c.accent : mix(c.bgSurface, c.stroke, 0.5);
          ctx.fill();
          pill(ctx, c, opt, x + 112, y, {
            bg: mine ? c.accent : mix(c.bgSurface, c.stroke, 0.18),
            ink: mine ? c.bgDeep : c.label, size: 14,
          });
          return;
        }
        // the answer only once this removal has actually been run
        const right = !!done && opt === s.answer;
        pill(ctx, c, right ? this._answer(s.key, done) : opt, x + 112, y, {
          bg: right ? c.good : mine ? c.bad : mix(c.bgSurface, c.stroke, 0.3),
          ink: right || mine ? c.bgDeep : c.label, size: 14,
        });
        this._mark(ctx, c, x + 22, y, right ? 'tick' : mine ? 'cross' : 'none');
      });
    });
  }

  /** A tick, a cross, or an empty ring, beside a row of a card. */
  _mark(ctx, c, x, y, kind) {
    if (kind === 'none') {
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.7);
      ctx.lineWidth = 2;
      ctx.stroke();
      return;
    }
    const col = kind === 'tick' ? c.good : c.bad;
    ctx.beginPath();
    ctx.arc(x, y + 1.5, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    if (kind === 'tick') {
      ctx.moveTo(x - 4, y);
      ctx.lineTo(x - 1, y + 3.4);
      ctx.lineTo(x + 4.4, y - 3.4);
    } else {
      ctx.moveTo(x - 3.4, y - 3.4);
      ctx.lineTo(x + 3.4, y + 3.4);
      ctx.moveTo(x + 3.4, y - 3.4);
      ctx.lineTo(x - 3.4, y + 3.4);
    }
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}
