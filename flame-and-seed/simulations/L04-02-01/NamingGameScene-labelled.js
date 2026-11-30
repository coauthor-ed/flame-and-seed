/**
 * NamingGameScene-labelled - blk-l04-02-01-s03 (explain). What makes a molecule
 * an alkane, what the eight names are, where each fuel sits on the chain-length
 * ladder, and why a longer chain boils at a higher temperature.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Alkane   - five molecules tested against the three conditions: carbon and
 *                hydrogen only, every bond single, the carbons in a chain.
 *   1 Names    - the eight skeletons at one bond length each; the first four
 *                names are old, from five on the name counts.
 *   2 Uses     - the chain-length ladder with the marsh, the cylinder, petrol,
 *                kerosene and candle wax in their real places.
 *   3 Boil     - a beaker and a thermometer: heat it and the alkane boils at
 *                its own boiling point. Methane at -161, octane at 126.
 *   4 Rule     - the eight boiling points as a bar chart, with a temperature
 *                line the learner drags across it.
 *
 * Canvas: molecules, a thermometer and a chart the learner heats; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawShelf, pill, font, rr, leader, mix, alpha, darken, lighten, outBack, mulberry32,
} from '../shared/StoryKit.js';
import { drawThermo, arrow } from '../shared/HillKit.js';
import { drawMolAt } from '../shared/CarbonKit.js';
import {
  ALKANES, CHAIN_COUNT, formula, stateAt,
  drawChainAt, drawMiniChain, drawFuel, drawMark, drawReadout, drawTempAxis, drawBeaker,
  TESTS, TEST_CONDITIONS, testMol, DEG,
} from './ChainKit.js';
import { drawCandle } from '../L01-01-01/BurnKit.js';

const S_DEF = 0, S_NAMES = 1, S_USES = 2, S_BOIL = 3, S_RULE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_DEF, dwellMs: null }],
  [{ idx: S_NAMES, dwellMs: null }],
  [{ idx: S_USES, dwellMs: null }],
  [{ idx: S_BOIL, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
];

// The uses ladder: carbons 0..36 across x 90..666, its axis at y = 470.
const LAD = { x0: 90, per: 16, axis: 452 };
// Chip centres for the five fuel names, spaced so the longest ones clear.
const USES_X = [112, 237, 350, 449, 563];
const USES = [
  { id: 'marsh', name: 'marsh gas', lo: 1, hi: 1, where: 'a marsh, and cows', state: 'gas' },
  { id: 'cyl', name: 'the cylinder', lo: 3, hi: 4, where: 'cooking gas', state: 'gas' },
  { id: 'petrol', name: 'petrol', lo: 7, hi: 10, where: 'the pump', state: 'liquid' },
  { id: 'kero', name: 'kerosene', lo: 12, hi: 15, where: 'the lamp', state: 'liquid' },
  { id: 'wax', name: 'candle wax', lo: 20, hi: 30, where: 'a candle', state: 'solid' },
];
// The beaker and the thermometer beside it.
const BEAKER = { x: 250, y: 152, w: 170, h: 228 };
const BOIL_S = 12;
const BOIL_AXIS = { x0: 90, x1: 640, y: 430, lo: -200, hi: 300 };
// The whole range the temperature slider covers.
const TEMP_MIN = -200;
const TEMP_MAX = 300;
// The bar chart of boiling points. Its scale is the eight bars themselves,
// methane to octane: widening it to the slider would push the five upper name
// labels into one pile, so the line is marked as off the top instead.
const CHART = { x0: 108, pitch: 66, w: 54, base: 470, top: 150, lo: -161.5, hi: 125.6, waxX: 636 };
const CHART_Y = (bp) => CHART.base - ((bp - CHART.lo) / (CHART.hi - CHART.lo)) * (CHART.base - CHART.top);

const MOL_FUELS = [
  { id: 'methane', n: 1, bp: -161.5, mp: -182.5, name: 'methane' },
  { id: 'octane', n: 8, bp: 125.6, mp: -57, name: 'octane' },
  { id: 'wax', n: 25, bp: null, mp: 55, name: 'candle wax' },
];
const carbonCol = (c, n) => mix(c.waste, c.labelMuted, 0.15);

export class NamingGameSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A hydrocarbon is carbon and hydrogen only. An alkane has every bond single and its carbons in a chain: hexane ' +
    'and neopentane qualify, hexene has a double bond, cyclohexane is a ring, silane is the right shape but the wrong ' +
    'element. The first eight alkanes by carbon count are methane to octane; the first four names are old, from five ' +
    'on the name counts. Methane is a marsh gas, propane and butane fill the cylinder, petrol sits near octane, ' +
    'kerosene is twelve to fifteen carbons, candle wax twenty to thirty. Longer chains stick together more, so they ' +
    'boil higher: methane boils at minus 161 and octane at 126.';

  static CONTROLS = [
    { type: 'button', id: 'next', label: 'Another molecule' },
    { type: 'button', id: 'names-on', label: 'Names: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'names-off', label: 'Names: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'fuel', label: 'In the beaker:', options: MOL_FUELS.map((f) => ({ value: f.id, label: f.name })) },
    { type: 'slider', id: 'temp', label: 'Temperature:', min: TEMP_MIN, max: TEMP_MAX, step: 5, value: -180, suffix: ' \u00b0C' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._fuel = 'methane';
    this._temp = -180;
    // Both are "nothing chosen" until a pointer picks one. They are set here and
    // not only in enter(), so a beat mounted directly and a beat walked to are
    // in the same state - otherwise the resume probe sees undefined on one path.
    this._peek = -1;
    this._use = -1;
  }

  enter(stage) {
    this._pop = 0;
    this._allAt = -1;
    this._won = -1;
    this._useAt = -1;
    this._peekAt = -1;
    this._boilT = 0;
    if (stage === S_DEF) { this._test = 0; this._seen = new Set([0]); }
    if (stage === S_NAMES) this._peek = -1;
    if (stage === S_USES) this._use = -1;
    if (stage === S_BOIL || stage === S_RULE) {
      this._boiled = new Set();
      const rnd = mulberry32(11);
      this._mols = Array.from({ length: 8 }, (_, i) => ({
        x: BEAKER.x + 28 + (i % 4) * 38 + rnd() * 8,
        y: BEAKER.y + 116 + Math.floor(i / 4) * 54 + rnd() * 12,
        ph: rnd() * 6.3, sp: 0.6 + rnd() * 0.8, p: 0,
      }));
      this._applyTemp();
    }
  }

  isControlHidden(id) {
    if (this.stage === S_DEF) return id !== 'next';
    if (this.stage === S_NAMES) return id !== 'names-on' && id !== 'names-off';
    if (this.stage === S_USES) return true;
    if (id === 'next' || id === 'names-on' || id === 'names-off') return true;
    return false;
  }
  getControlValue(id) { return id === 'fuel' ? this._fuel : id === 'temp' ? this._temp : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'next') {
      this._test = (this._test + 1) % TESTS.length;
      this._seen.add(this._test);
      this._pop = 0;
      if (this._seen.size === TESTS.length && this._allAt < 0) { this._allAt = 0; this.celebrate(210, 250, 30); }
    } else if (id === 'names-on' || id === 'names-off') {
      this.mode = id === 'names-on' ? 'on' : 'off';
      this._peek = -1;
    } else if (id === 'fuel') {
      this._fuel = value;
      this._applyTemp();
    } else if (id === 'temp') {
      this._temp = value;
      this._applyTemp();
    }
    this.requestUiUpdate?.();
  }

  /** Recompute the phase after a temperature or fuel change. */
  _applyTemp() {
    const f = this._fuelFuel();
    const was = this._state;
    this._state = stateAt(this._temp, f.bp, f.mp);
    this._boiling = this._state === 'gas';
    if (this._boiling) {
      if (was !== 'gas') this._boilT = 0;
    } else {
      this._boilT = 0;
      for (const m of this._mols || []) m.p = 0;
    }
    if (this._boiling && !this._boiled.has(f.id)) {
      this._boiled.add(f.id);
      if (this._boiled.size >= 2 && this._won < 0) {
        this._won = 0;
        this.celebrate(this.stage === S_RULE ? 360 : BEAKER.x + BEAKER.w / 2, 300, 32);
      }
    }
  }

  _fuelFuel() { return MOL_FUELS.find((f) => f.id === this._fuel) || MOL_FUELS[0]; }

  busy() {
    return (this._pop >= 0 && this._pop < 0.4)
      || (this._allAt >= 0 && this._allAt < 2.2)
      || (this._won >= 0 && this._won < 2.2)
      || (this._useAt >= 0 && this._useAt < 1.4)
      || (this._peekAt >= 0 && this._peekAt < 1.6)
      || (this._boilT > 0 && this._boilT < BOIL_S);
  }

  update(d) {
    this._pop = Math.min(0.4, this._pop + d);
    if (this._allAt >= 0) this._allAt = Math.min(2.4, this._allAt + d);
    if (this._won >= 0) this._won = Math.min(2.4, this._won + d);
    if (this._useAt >= 0) this._useAt = Math.min(3, this._useAt + d);
    if (this._peekAt >= 0) this._peekAt = Math.min(1.6, this._peekAt + d);
    if (this._boiling && this._boilT < BOIL_S) {
      this._boilT = Math.min(BOIL_S, this._boilT + d);
      for (const m of this._mols) {
        m.p += d * 0.55 * m.sp;
        if (m.p >= 1) m.p -= 1;
      }
    }
  }

  pointerDown(p) {
    if (this.stage === S_NAMES) {
      for (let i = 0; i < CHAIN_COUNT; i++) {
        const cx = i < 4 ? 190 : 480;
        const y = 100 + (i % 4) * 104;
        if (p.y > y - 62 && p.y < y + 62 && p.x > cx - 116 && p.x < cx + 116) { this._peek = i; this._peekAt = 0; return; }
      }
      return;
    }
    if (this.stage === S_USES) {
      for (let i = 0; i < USES.length; i++) {
        const x = USES_X[i];
        if ((p.y > 86 && p.y < 136 && Math.abs(p.x - x) < 70)
          || (p.y > 360 && p.y < LAD.axis && p.x > LAD.x0 + LAD.per * USES[i].lo - 40 && p.x < LAD.x0 + LAD.per * USES[i].hi + 40)) {
          this._use = i; this._useAt = 0; return;
        }
      }
    }
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_DEF) this._drawDef(ctx, c, t);
    if (this.stage === S_NAMES) this._drawNames(ctx, c, t);
    if (this.stage === S_USES) this._drawUses(ctx, c, t);
    if (this.stage === S_BOIL) this._drawBoil(ctx, c, t);
    if (this.stage === S_RULE) this._drawRule(ctx, c, t);
  }

  // -- 0: what makes an alkane -------------------------------------------------

  _drawDef(ctx, c, t) {
    const T = TESTS[this._test];
    pill(ctx, c, 'is it an alkane?', 340, 30, { bg: c.accent, size: 18 });
    drawShelf(ctx, c, 40, 380, 384);
    drawMolAt(ctx, c, testMol(T.id), 206, 250, 1.35 * outBack(this._pop / 0.4), { t });
    pill(ctx, c, T.label, 206, 352, { bg: carbonCol(c, 6), size: 16 });
    [150, 244, 338].forEach((y, i) => {
      drawMark(ctx, c, 420, y, !!T.yes[i], 13);
      pill(ctx, c, TEST_CONDITIONS[i], 548, y, { bg: T.yes[i] ? c.good : c.bad, size: 14 });
    });
    const all = T.yes.every(Boolean);
    pill(ctx, c, all ? 'all three: an alkane' : `no: ${T.says}`, 340, 428, { bg: all ? c.good : c.warning, size: 16 });
    pill(ctx, c, `${this._seen.size} of ${TESTS.length} tried`, 340, 464, { bg: c.s2, size: 15 });
    if (this._seen.size < TESTS.length) {
      pill(ctx, c, 'turn to another molecule', 340, 502, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
    } else if (this._allAt < 2.4) {
      const q = this._allAt > 0.15 ? { scale: outBack((this._allAt - 0.15) / 0.35), alpha: Math.min(1, (this._allAt - 0.15) * 3) } : null;
      if (q) pill(ctx, c, '2 of the 5 are alkanes', 340, 502, { bg: c.good, size: 16, ...q });
    }
  }

  // -- 1: the eight names ------------------------------------------------------

  _drawNames(ctx, c, t) {
    const on = this.mode === 'on';
    pill(ctx, c, 'eight names, one family', 250, 22, { bg: c.s1, size: 15 });
    let named = 0;
    for (let i = 0; i < CHAIN_COUNT; i++) {
      const a = ALKANES[i];
      const cx = i < 4 ? 190 : 480;
      const y = 100 + (i % 4) * 104;
      drawChainAt(ctx, c, a.n, cx, y, 0.55, { t });
      const show = on || this._peek === i;
      if (show) { named++; pill(ctx, c, a.name, cx - 40, y - 42, { bg: c.s5, size: 15 }); }
      else pill(ctx, c, '?', cx - 40, y - 42, { bg: c.labelMuted, size: 15 });
      pill(ctx, c, `${a.n} C`, cx + 40, y + 42, { bg: c.s1, size: 14 });
      if (i >= 4) pill(ctx, c, String(a.n), cx - 100, y - 42, { bg: c.s2, size: 18 });
    }
    pill(ctx, c, 'the first four: old names', 190, 498, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'from five on, the name counts', 480, 498, { bg: c.s2, size: 14 });
    pill(ctx, c, on ? 'names on: tap one to hide' : `${named} / 8 named`, 650, 22,
      { bg: on ? c.good : named === 8 ? c.good : c.accent, size: 14, align: 'right' });
  }

  // -- 2: where each fuel sits -------------------------------------------------

  _drawUses(ctx, c, t) {
    pill(ctx, c, 'the shelf, by chain length', 340, 26, { bg: c.s1, size: 16 });
    for (let i = 0; i < USES.length; i++) {
      const x = USES_X[i];
      pill(ctx, c, USES[i].name, x, 108, { bg: this._use === i ? c.warning : c.s5, size: 14 });
      leader(ctx, x, 126, LAD.x0 + LAD.per * (USES[i].lo + USES[i].hi) / 2, 380, alpha(c.stroke, 0.85));
    }
    if (this._use < 0) pill(ctx, c, 'each bar is a range of carbons', 340, 330, { bg: c.labelMuted, size: 14 });
    if (this._use >= 0 && this._useAt < 3) {
      const u = USES[this._use];
      const shown = Math.min(u.hi, 9);
      pill(ctx, c, u.hi > 9 ? `C9 up to C${u.hi}` : formula(shown), 340, 180,
        { bg: carbonCol(c, shown), size: 15 });
      drawMiniChain(ctx, c, shown, 340, 252, 0.62, carbonCol(c, shown), { hideH: true });
      const q = this._useAt < 0.35 ? { scale: outBack(this._useAt / 0.35), alpha: Math.min(1, this._useAt * 3) } : null;
      pill(ctx, c, `${u.where}: ${u.state} at 25 C`, 340, 336, { bg: c.s2, size: 15, ...(q || {}) });
    } else {
      pill(ctx, c, 'tap a fuel to see its chain', 340, 252, { bg: c.accent, size: 16, scale: 1 + 0.03 * Math.sin(t * 4) });
    }
    const at = (n) => LAD.x0 + n * LAD.per;
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(70, LAD.axis);
    ctx.lineTo(654, LAD.axis);
    ctx.stroke();
    ctx.restore();
    arrow(ctx, 654, LAD.axis, 672, LAD.axis, alpha(c.stroke, 0.9), 4);
    for (const n of [0, 10, 20, 30]) {
      ctx.save();
      ctx.strokeStyle = alpha(c.stroke, 0.9);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(at(n), LAD.axis - 8);
      ctx.lineTo(at(n), LAD.axis + 8);
      ctx.stroke();
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(String(n), at(n), LAD.axis + 12);
      ctx.restore();
    }
    for (let i = 0; i < USES.length; i++) {
      const u = USES[i];
      const xa = at(u.lo), w = Math.max(16, at(u.hi) - xa);
      const col = u.state === 'gas' ? c.s1 : u.state === 'solid' ? c.s5 : c.s2;
      rr(ctx, xa, LAD.axis - 20, w, 16, 8);
      ctx.fillStyle = darken(col, 0.35);
      ctx.fill();
      rr(ctx, xa, LAD.axis - 24, w, 16, 8);
      ctx.fillStyle = col;
      ctx.fill();
      this._drawUseThing(ctx, c, u, xa + w / 2, LAD.axis - 24, t);
    }
    let lx = 196;
    for (const [label, col] of [['gas', c.s1], ['liquid', c.s2], ['solid', c.s5]]) {
      lx += pill(ctx, c, label, lx, 500, { bg: col, size: 14, align: 'left' }).w + 10;
    }
    pill(ctx, c, 'at 25 C', 120, 500, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'carbons in a chain', 600, 500, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  _drawUseThing(ctx, c, u, x, base, t) {
    if (u.id === 'marsh') {
      ctx.save();
      ctx.strokeStyle = c.mold;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x, base);
        ctx.quadraticCurveTo(x + i * 5, base - 14, x + i * 10, base - 26);
        ctx.stroke();
      }
      ctx.restore();
      pill(ctx, c, 'CH4', x, base - 58, { bg: carbonCol(c, 1), size: 13 });
      return;
    }
    if (u.id === 'cyl') { drawFuel(ctx, c, { kind: 'cylinder' }, x, base, 0.6, {}); return; }
    if (u.id === 'petrol') { drawFuel(ctx, c, { kind: 'can', col: c.s2 }, x, base, 0.6, {}); return; }
    if (u.id === 'kero') { drawFuel(ctx, c, { kind: 'tall', col: c.s8 }, x, base, 0.55, {}); return; }
    drawCandle(ctx, c, x, base, 1, 0.85, t, 0.7);
  }

  // -- 3: the beaker and the thermometer ---------------------------------------

  _drawBoil(ctx, c, t) {
    const f = this._fuelFuel();
    const state = this._state;
    drawReadout(ctx, c, 34, 54, 172, 100, String(this._temp), `${DEG}C`, { size: 32 });
    drawThermo(ctx, c, 120, 200, (this._temp - TEMP_MIN) / (TEMP_MAX - TEMP_MIN), c.warning);
    pill(ctx, c, 'in the beaker', 120, 240, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, f.name, 120, 272, { bg: c.s5, size: 15 });
    pill(ctx, c, f.bp == null ? `melts at ${f.mp} ${DEG}C` : `boils at ${f.bp} ${DEG}C`, 120, 306,
      { bg: carbonCol(c, 6), size: 14 });
    pill(ctx, c, state, 120, 342, { bg: state === 'gas' ? c.s1 : state === 'solid' ? c.s5 : c.s2, size: 18 });

    const solid = state === 'solid';
    drawBeaker(ctx, c, BEAKER, { fill: solid ? 0.52 : state === 'gas' ? 0.26 : 0.6, col: mix(c.bgDeep, c.s2, 0.5) });
    this._mols.forEach((m, i) => {
      const n = Math.min(f.n, 8);
      const p = this._boiling ? m.p : 0;
      // A solid sits packed at the bottom; a liquid swirls; a gas leaves.
      const jx = Math.sin(t * (2 + m.sp * 2) + m.ph) * (solid ? 0.6 : 2 + (this._temp + 200) / 60);
      const jy = Math.cos(t * (2.4 + m.sp) + m.ph) * (solid ? 0.6 : 2 + (this._temp + 200) / 70);
      const y = (solid ? BEAKER.y + 148 + Math.floor(i / 4) * 44 : m.y) - p * (BEAKER.h - 44) + jy;
      const a = p > 0.7 ? Math.max(0, 1 - (p - 0.7) / 0.3) : 1;
      ctx.save();
      ctx.globalAlpha *= a;
      drawMiniChain(ctx, c, n, m.x + jx, y, 0.3, lighten(c.waste, 0.25), { hideH: true, bond: alpha(c.label, 0.45) });
      ctx.restore();
    });
    pill(ctx, c, this._boiling ? 'molecules leaving as gas' : solid ? 'heat past its melting point' : 'heat it up',
      BEAKER.x + BEAKER.w / 2, BEAKER.y - 22, { bg: c.labelMuted, size: 14 });

    this._drawBoilAxis(ctx, c);
    if (this._won >= 0 && this._won < 2.4) {
      const q = this._won > 0.15 ? { scale: outBack((this._won - 0.15) / 0.35), alpha: Math.min(1, (this._won - 0.15) * 3) } : null;
      if (q) pill(ctx, c, 'longer chain, higher boiling point', 340, 26, { bg: c.good, size: 16, ...q });
    } else {
      pill(ctx, c, 'longer chain, boils higher', 340, 26, { bg: c.s1, size: 16 });
    }
  }

  /** The eight boiling points as ticks, with the current temperature marked. */
  _drawBoilAxis(ctx, c) {
    const sel = this._fuelFuel().n;
    const marks = ALKANES.map((a) => ({ v: a.bp, label: `C${a.n}`, col: a.n === sel ? c.warning : c.s1 }));
    drawTempAxis(ctx, c, BOIL_AXIS.x0, BOIL_AXIS.x1, BOIL_AXIS.y, BOIL_AXIS.lo, BOIL_AXIS.hi, marks,
      { marker: this._temp, markerCol: c.accent });
    pill(ctx, c, 'boiling point, degrees C', BOIL_AXIS.x0, BOIL_AXIS.y + 40, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'wax: boils near 400', BOIL_AXIS.x1, BOIL_AXIS.y + 40, { bg: c.s5, size: 14, align: 'right' });
  }

  // -- 4: the rule -------------------------------------------------------------

  _drawRule(ctx, c, t) {
    const claims = ['carbon and hydrogen', 'all single bonds', 'longer chain, higher boil'];
    const cols = [c.s1, c.s3, c.good];
    let x = 29;
    claims.forEach((s, i) => { x += pill(ctx, c, s, x, 30, { bg: cols[i], size: 14, align: 'left' }).w + 10; });
    const f = this._fuelFuel();
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(70, CHART.base);
    ctx.lineTo(670, CHART.base);
    ctx.stroke();
    ctx.restore();
    for (let i = 0; i < CHAIN_COUNT; i++) {
      const a = ALKANES[i];
      const cx = CHART.x0 + CHART.pitch * i;
      const top = CHART_Y(a.bp);
      const col = a.n === f.n ? c.warning : c.s1;
      rr(ctx, cx - CHART.w / 2, top + 4, CHART.w, CHART.base - top, 9);
      ctx.fillStyle = darken(col, 0.35);
      ctx.fill();
      rr(ctx, cx - CHART.w / 2, top, CHART.w, CHART.base - top, 9);
      ctx.fillStyle = col;
      ctx.fill();
      pill(ctx, c, a.name, cx, top - 20, { bg: a.n === f.n ? c.warning : c.s5, size: 14 });
      pill(ctx, c, String(a.bp), cx, CHART.base + 20, { bg: c.labelMuted, size: 14 });
    }
    // candle wax: a bar with no top, its boil is off the scale
    rr(ctx, CHART.waxX - CHART.w / 2, CHART.top, CHART.w, CHART.base - CHART.top, 9);
    ctx.fillStyle = darken(c.s5, 0.35);
    ctx.fill();
    rr(ctx, CHART.waxX - CHART.w / 2, CHART.top + 4, CHART.w, CHART.base - CHART.top, 9);
    ctx.fillStyle = c.s5;
    ctx.fill();
    pill(ctx, c, 'wax', CHART.waxX, CHART.top - 20, { bg: c.s5, size: 14 });
    // The temperature line the learner drags: it crosses a bar when that
    // alkane has reached its boiling point. Past the top of the chart it has
    // nowhere left to go, so it is pinned there and said to be so: at that
    // heat every alkane on the chart has already boiled.
    const offTop = this._temp > CHART.hi;
    const ly = CHART_Y(Math.max(CHART.lo, Math.min(CHART.hi, this._temp)));
    ctx.save();
    ctx.setLineDash([9, 7]);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(58, ly);
    ctx.lineTo(664, ly);
    ctx.stroke();
    ctx.restore();
    if (offTop) pill(ctx, c, 'past the top: all eight boiled', 340, 116, { bg: c.accent, size: 15 });
    pill(ctx, c, String(this._temp), 72, ly, { bg: c.accent, size: 15, align: 'right' });
    pill(ctx, c, 'boiling point, degrees C', 108, 74, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'wax: melts at 55, boils near 400', 664, 74, { bg: c.s5, size: 14, align: 'right' });
  }
}
