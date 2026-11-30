/**
 * WillowScene-dark - blk-l05-09-01-s06 (what-if). Kabir's dark willow: a shoot
 * shut in a glass jar on a shelf, with a lamp that is either on or off. Turn
 * the dial and the shoot either burns its own stored sugar, goes pale and thin
 * reaching for a window, and is dead inside three weeks, with the carbon dioxide
 * in the jar rising as it breathes out; or, with the lid off and the light on, it
 * takes carbon dioxide out of the open air and puts on weight.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the jar, the shoot, and the question. Every control is hidden, so
 *             the prediction is committed before the dial appears: tap a chip.
 *   1 run   - the dial, Light in the jar ON / OFF. Each world runs on its own
 *             clock and keeps its result, so the two can be set side by side.
 *   2 nails - both results stay up. The sugar store is empty and the carbon
 *             dioxide in the jar has doubled. The push is light; without it the
 *             plant is only a slow fire, burning its store down.
 *
 * Canvas: the shoot's leaves going one by one, its stem leaning for the light,
 * the carbon dioxide drifting up out of it, the oxygen drifting down into it,
 * and the lamp coming on and the lid coming off. Labels are chips and bars
 * only, and the numbers are held still between updates, so nothing on the
 * canvas changes its text inside a beat.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawSunbeam, font, alpha, darken } from '../shared/StoryKit.js';
import { drawJar, jarBox } from '../shared/LabKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  DARK_JAR, DAY_S, DARK_DAYS, LIT_GAIN_KG, LIT_CO2_G, STORE_G, CO2_PER_SUGAR,
  GasDots, drawWillow, drawPot, drawPanel, pillW, markBadge,
} from './WillowKit.js';

// -- the shelf ---------------------------------------------------------------------------
const JAR = jarBox(196, 392, 168, 204);
const JAR_AIR = { x0: JAR.x0 + 14, y0: JAR.y0 + 18, x1: JAR.x1 - 14, y1: JAR.y1 - 46 };
const POT = { x: 196, y: 376 };
const SHELF = 392;
const PRED = { x: 366, y: 84, w: 292, h: 196 };
const LOG = { x: 366, y: 292, w: 292, h: 176 };

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const WORLDS = ['dark', 'lit'];
const WORLD_NAME = { dark: 'lid shut, no light', lit: 'lid off, light on' };
const SHORT_NAME = { dark: 'no light', lit: 'light on' };
/** The two things the slide asks the learner to commit to, one row each. */
const QUESTIONS = [
  { id: 'dark', y: 136, optY: 164 },
  { id: 'lit', y: 200, optY: 228 },
];
const ASK = { dark: 'lid shut, no light', lit: 'lid off, light on' };
const OPTIONS = [
  { id: 'grows', label: 'grows' },
  { id: 'dies', label: 'dies' },
];

/** One jar, one shoot, one dial position. advance() names the phase that just ended. */
class JarModel {
  constructor(lit) {
    this.lit = !!lit;
    this.reset();
  }

  reset() {
    this.t = 0;
    this.go = false;
    this.over = false;
    this.ev = {};
    this.store = STORE_G;
    this.lean = 0;                 // 0 upright, 1 reaching for the light
    this.pale = 0;
    this.dead = false;
    this.co2 = DARK_JAR.co2G;      // grams of carbon dioxide in the jar
    this.co2Made = 0;              // grams the shoot breathed out
    this.co2Taken = 0;             // grams taken out of the open air
    this.gain = 0;                 // grams of shoot made
    this.co2Dots = new GasDots(5, 16, JAR_AIR);
    this.o2Dots = new GasDots(9, 0, JAR_AIR);
  }

  get day() { return this.t / DAY_S; }
  /** The label the log shows while the world is still running. */
  get running() { return this.lit ? `day ${Math.round(this.day)}` : `day ${Math.round(this.day)}`; }

  begin() { this.go = true; }

  advance(d) {
    if (!this.go || this.over) return null;
    this.t += d;
    const u = Math.min(1, this.day / DARK_DAYS);
    let ev = null;
    if (this.lit) {
      this.gain = LIT_GAIN_KG * 1000 * u;
      this.co2Taken = LIT_CO2_G * u;
      if (u > 0.2 && !this.ev.green) { this.ev.green = true; ev = 'green'; }
    } else {
      // no light: the shoot burns its own store and breathes the carbon dioxide out
      this.co2Made = DARK_JAR.co2G * u;
      this.co2 = DARK_JAR.co2G + this.co2Made;
      // the store is burnt, not handed over: 180 g of sugar gives 264 g of CO2,
      // so the sugar spent is the gas made divided by that. At the last day the
      // store is empty and the carbon dioxide in the jar has exactly doubled.
      this.store = Math.max(0, STORE_G - this.co2Made / CO2_PER_SUGAR);
      this.pale = Math.min(1, u * 1.15);
      this.lean = Math.max(0, (u - 0.12) / 0.6);
      if (u > 0.18 && !this.ev.pale) { this.ev.pale = true; ev = 'pale'; }
      if (u > 0.5 && !this.ev.leaves) { this.ev.leaves = true; ev = 'leaves'; }
    }
    if (u >= 1 && !this.ev.end) {
      this.ev.end = true;
      this.over = true;
      this.dead = !this.lit;
      ev = 'end';
    }
    return ev;
  }

  /**
   * The two gases, each held at an exact count taken off the run, so neither
   * can pile up. The dark jar's carbon dioxide DOUBLES, which is the point.
   */
  get co2Want() {
    return Math.max(0, Math.round(this.lit
      ? 16 * (1 - this.co2Taken / LIT_CO2_G)
      : 16 * (1 + this.co2Made / DARK_JAR.co2G)));
  }

  get o2Want() { return Math.round(14 * (this.lit ? this.co2Taken / LIT_CO2_G : 0)); }

  gas(d, t, sink) {
    const top = JAR.y0 - 26;
    for (const [field, want, o] of [
      [this.co2Dots, this.co2Want, this.lit
        ? { sink, killY: top }
        : { fence: JAR_AIR, lift: 6, killY: top }],
      [this.o2Dots, this.o2Want, { fence: JAR_AIR, lift: 24, killY: top }],
    ]) {
      while (field.dots.length > want) field.dots.pop();
      if (!this.go || this.over) continue;
      let seed = 0;
      while (field.dots.length < want) field.add(sink.x, sink.y + 4 + (seed % 5) * 3, seed++);
      field.step(d, t, o);
    }
  }
}

export class WillowSceneDark extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One willow shoot in a glass jar on a shelf, with a lamp that is on or off. With the lid shut and no light the ' +
    'shoot burns its own stored sugar, goes pale and thin, reaches for the light and is dead on day 18. The 2.7 ' +
    'milligrams of sugar in its store run out over those eighteen days, and the carbon dioxide in the jar doubles as ' +
    'it does, from 4.0 milligrams to 8.0, because the shoot is breathing out and not in. With the lid off and the ' +
    'light on, the same shoot takes 18.3 grams of carbon dioxide out of the open air, puts on 20 grams and thrives. ' +
    'The push is light: without it a plant is only a slow fire, burning its store down.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Light in the jar: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Light in the jar: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._jar = { dark: new JarModel(false), lit: new JarModel(true) };
    this._ran = { dark: false, lit: false };
    this._pred = { dark: null, lit: null };
    this._dialled = false;
    this._litAmt = 0;             // 0..1, the lamp and the lid
    this._doneAt = -1;
  }

  // -- beats -------------------------------------------------------------------------------
  enter(stage) {
    if (stage === S_SETUP) {
      this._jar.dark.reset();
      this._jar.lit.reset();
      this._ran = { dark: false, lit: false };
      this._pred = { dark: null, lit: null };
      this._dialled = false;
      this._doneAt = -1;
    }
    // the nails beat keeps whatever the learner ran, and shows the thriving one
    if (stage === S_NAILS) this.mode = 'on';
    this._litAmt = stage === S_SETUP ? 0 : (this.mode === 'on' ? 1 : 0);
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._launch(id === 'on' ? 'lit' : 'dark');
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    // a tap on the jar runs whichever world the dial is on, for phones
    if (p.x > JAR.x0 - 14 && p.x < JAR.x1 + 14 && p.y > JAR.y0 - 44 && p.y < JAR.y1 + 6) {
      this._dialled = true;
      this._launch(this.mode === 'on' ? 'lit' : 'dark');
      this.requestUiUpdate?.();
      return;
    }
    if (p.x < PRED.x || p.x > PRED.x + PRED.w) return;
    for (const q of QUESTIONS) {
      if (p.y < q.optY - 16 || p.y > q.optY + 16) continue;
      const [w0, w1] = this._optW ?? [62, 55];
      const x0 = PRED.x + 14;
      if (p.x >= x0 && p.x <= x0 + w0) this._set(q.id, OPTIONS[0].id);
      else if (p.x >= x0 + w0 + 12 && p.x <= x0 + w0 + 12 + w1) this._set(q.id, OPTIONS[1].id);
    }
  }

  _set(id, value) {
    this._pred[id] = value;
    this.requestUiUpdate?.();
  }

  _launch(id) {
    this._jar[id].reset();
    this._jar[id].begin();
    this._ran[id] = true;
  }

  // -- running -----------------------------------------------------------------------------
  _moving() { return WORLDS.some((id) => this._ran[id] && !this._jar[id].over); }

  busy() {
    if (this._moving()) return true;
    return this._doneAt >= 0 && this.age - this._doneAt < 1.6;
  }

  update(d) {
    for (const id of WORLDS) {
      const m = this._jar[id];
      if (!this._ran[id] || m.over) continue;
      const ev = m.advance(d);
      if (ev === 'end' && this._ran.dark && this._ran.lit && this._doneAt < 0) {
        this._doneAt = this.age;
        this.celebrate(POT.x, JAR.y0 + 70, 24);
      }
    }
    const want = this.mode === 'on' ? 1 : 0;
    this._litAmt += (want - this._litAmt) * Math.min(1, d * 2.4);
    const sink = { x: POT.x, y: JAR.y0 + 82, r: 20, reach: 190, pull: 240 };
    for (const id of WORLDS) this._jar[id].gas(d, this.clock, sink);
  }

  // -- draw --------------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._shelfScene(ctx, c, t);
    this._predict(ctx, c, t);
    this._runs(ctx, c, t);
    this._footer(ctx, c, t);
  }

  _shelfScene(ctx, c, t) {
    drawShelf(ctx, c, 20, 336, SHELF);
    if (this.stage === S_SETUP) drawKabir(ctx, c, 56, SHELF + 2, 0.46, 'think', t);
    // the lamp, and the beam it throws down through the open lid
    if (this._litAmt > 0.02) {
      ctx.save();
      ctx.globalAlpha *= this._litAmt;
      drawSunbeam(ctx, c, 152, 240, 116, 276, JAR.y0 - 104, JAR.y1, 2.8);
      ctx.beginPath();
      ctx.arc(196, JAR.y0 - 108, 17, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s2, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(196, JAR.y0 - 112, 17, 0, Math.PI * 2);
      ctx.fillStyle = c.s2;
      ctx.fill();
      ctx.restore();
    }
    const id = this.mode === 'on' ? 'lit' : 'dark';
    const m = this._jar[id];
    m.co2Dots.draw(ctx, alpha(c.warning, 0.75), 2.5);
    if (m.lit) m.o2Dots.draw(ctx, alpha(c.s1, 0.8), 2.5);
    drawWillow(ctx, c, POT.x, POT.y - 30, m.lit ? 0.62 + 0.08 * Math.min(1, m.gain / 20) : 0.62, {
      g: 1, t, bare: m.dead ? 1 : Math.max(0, m.lean - 0.4) * 1.5, pale: m.pale, dead: m.dead,
      lean: m.lean * 7, wind: m.lit ? 0.7 : 0.22, face: true,
    });
    drawPot(ctx, c, POT.x, POT.y, 0.78);
    drawJar(ctx, c, JAR, this._litAmt * 0.25, { neck: true, open: this._litAmt });
    const q = popAt(this.age, 0.3);
    pill(ctx, c, WORLD_NAME[id], 178, 420, { bg: m.lit ? c.good : c.bad, size: 15, ...(q || {}) });
  }

  _predict(ctx, c, t) {
    drawPanel(ctx, c, PRED.x, PRED.y, PRED.w, PRED.h, 'predict first');
    const w = OPTIONS.map((o) => pillW(ctx, c, o.label, 14));
    this._optW = w;
    for (const q of QUESTIONS) {
      pill(ctx, c, ASK[q.id], PRED.x + 14, q.y, { bg: c.labelMuted, size: 14, align: 'left' });
      let x = PRED.x + 14;
      OPTIONS.forEach((o, i) => {
        const chosen = this._pred[q.id] === o.id;
        pill(ctx, c, o.label, x + w[i] / 2, q.optY, { bg: chosen ? c.accent : c.labelMuted, size: 14 });
        x += w[i] + 12;
        if (this._ran[q.id]) {
          const right = (o.id === 'grows') === (q.id === 'lit');
          markBadge(ctx, c, x + 15, q.optY, 11, right, right ? c.good : c.bad);
          x += 40;
        } else x += 6;
      });
    }
    if (this.stage === S_SETUP) {
      const done = this._pred.dark && this._pred.lit;
      const pulse = { scale: 1 + 0.04 * Math.sin(t * 4) };
      pill(ctx, c, done ? 'now turn the dial' : 'does the tree grow?', PRED.x + PRED.w / 2, 262, {
        bg: done ? c.good : c.accent, size: 15, ...pulse,
      });
    }
  }

  _runs(ctx, c) {
    drawPanel(ctx, c, LOG.x, LOG.y, LOG.w, LOG.h, 'your runs');
    let y = LOG.y + 40;
    for (const id of WORLDS) {
      const m = this._jar[id];
      const col = id === 'lit' ? c.good : c.bad;
      pill(ctx, c, SHORT_NAME[id], LOG.x + 14, y, { bg: col, size: 14, align: 'left' });
      if (!this._ran[id]) {
        pill(ctx, c, 'not run yet', LOG.x + LOG.w - 14, y, { bg: c.labelMuted, size: 14, align: 'right' });
        y += 30;
        continue;
      }
      const res = id === 'lit'
        ? (m.over ? `grew: +${m.gain.toFixed(0)} g` : `growing, day ${Math.round(m.day)}`)
        : (m.over ? `dead on day ${DARK_DAYS}` : `paling, day ${Math.round(m.day)}`);
      pill(ctx, c, res, LOG.x + LOG.w - 14, y, { bg: m.over ? col : c.labelMuted, size: 14, align: 'right' });
      y += 28;
      for (const [label, value] of this._subRows(id, m)) {
        pill(ctx, c, label, LOG.x + 24, y, { bg: c.labelMuted, size: 14, align: 'left' });
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, 14);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(value, LOG.x + LOG.w - 16, y);
        y += 28;
      }
      y += 4;
    }
    if (this._doneAt >= 0) {
      // on the title row, not below the log: the dark world now carries two lines
      const q = popAt(this.age - this._doneAt, 0);
      pill(ctx, c, 'the jar doubled', LOG.x + LOG.w - 14, LOG.y + 20, { bg: c.warning, size: 14, align: 'right', ...q });
    }
  }

  /**
   * What each world reports. The dark world gets the cause as well as the
   * effect: the carbon dioxide in the jar rises exactly as the sugar store runs
   * out, and the two reach the end of the eighteen days together.
   */
  _subRows(id, m) {
    if (id === 'lit') {
      return [['CO2 from the open air', m.over ? `${m.co2Taken.toFixed(1)} g` : '--']];
    }
    return [
      ['CO2 in the jar', m.over
        ? `${(DARK_JAR.co2G * 1000).toFixed(1)} \u2192 ${(m.co2 * 1000).toFixed(1)} mg`
        : '--'],
      ['sugar store left', m.store > 0 ? `${(m.store * 1000).toFixed(1)} mg` : 'none left'],
    ];
  }

  _footer(ctx, c, t) {
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'tap a chip, then the dial', 178, 460, { bg: c.accent, size: 15, ...pulse });
      return;
    }
    if (this.stage === S_RUN) {
      if (!this._dialled) pill(ctx, c, 'turn the dial, then run', 178, 460, { bg: c.accent, size: 15, ...pulse });
      else if (!this._ran.dark) pill(ctx, c, 'now run the other one', 178, 460, { bg: c.accent, size: 15, ...pulse });
      return;
    }
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'the push: light', 178, 452, { bg: c.accent, size: 15, ...q });
    const q2 = popAt(this.age, 1.2);
    if (q2) pill(ctx, c, 'no light: a slow fire', 178, 488, { bg: c.warning, size: 15, ...q2 });
  }
}
