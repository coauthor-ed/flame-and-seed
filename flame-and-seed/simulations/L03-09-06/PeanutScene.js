/**
 * PeanutScene - blk-l03-09-06-s02 (observe). Ajji's ledger duel, the experiment.
 * Burn a peanut on a pin under a steel cup of water; then feed the same amount
 * of peanut to Kabir and follow it through a day. Then the two sets of numbers
 * go side by side.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens card    - the flame is slowed (a minute in 7 s); the eaten one is a
 *                    cartoon with no machinery in it; the peanut is drawn big.
 *   1 The burn     - the pin, the match, the cup, the thermometer, the collector.
 *                    Nothing happens until the learner lights the peanut: then a
 *                    minute of flame plays in 7 s, the water warms 20.0 -> 25.7 C,
 *                    the collector fills, and seven rows go into the log.
 *   2 The day      - Kabir eats the second peanut, then the day runs in 10 s: the
 *                    dial sweeps, breath goes to the jar, water to the jug, and
 *                    a bar splits the same 24.0 kJ into heat and work.
 *   3 Side by side - two columns, held apart; the learner lines them up and the
 *                    six rows pair off, four of them with a tick.
 *
 * Canvas: a flame, a rising temperature, drifting gas, a sweeping dial and two
 * columns sliding together are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawShelf, pill, popAt, alpha, mix, darken, outBack, rr, ellipse, leader,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAY, BENCH_Y, BURN_ROWS, DAY_ROWS, TABLE_ROWS, SIDE_H, sideRowY,
  T_START, T_END, ENERGY_KJ, drawPeanut, drawStand, drawRows, drawSplit,
  drawLedgerColumn, BurnRig, DayRig,
} from './PeanutKit.js';

const S_LENS = 0, S_BURN = 1, S_DAY = 2, S_SIDE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BURN, dwellMs: null }],
  [{ idx: S_DAY, dwellMs: null }],
  [{ idx: S_SIDE, dwellMs: null }],
];

const REVEAL_LEAD = 0.7;        // the wait before the first row of the table
const REVEAL_STEP = 0.32;       // one row after another
const ALIGN_S = 0.8;            // the two columns sliding together
const SIDE_TAIL = 0.5;          // the wait after the last row before the verdict
const CATCHUP = 4;              // a run the learner never made plays at this rate
const SIDE_TOP = 50;            // the top of the two columns on beat 3

export class PeanutScene extends StoryScene {
  static CONTINUOUS = false;     // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Ajji\'s two peanuts. A peanut on a pin burns under a steel cup holding one kilogram of water: in seven ' +
    'seconds, a minute of flame, the thermometer goes from 20 to 26 degrees, which is what the water would ' +
    'show if every one of the peanut\'s 24.0 kilojoules reached it, and the collector fills with 1.9 grams of ' +
    'carbon dioxide and 0.8 grams of water, made from 1.7 grams of oxygen drawn from the air. The peanut is ' +
    'followed as fuel only, its fat, protein and carbohydrate, and of those just the carbon, hydrogen and ' +
    'oxygen are counted. Then Kabir eats the second peanut and the day runs in ten seconds: the same 1.9 ' +
    'grams of carbon dioxide and 0.8 grams of water leave as breath and as water, and the same 24.0 kilojoules are ' +
    'released, 5.0 of them caught as work and 19.0 as heat from the body. The two runs go side by side: the ' +
    'oxygen, the carbon dioxide, the water and the energy match, and only the split into work and heat differs.';

  static CONTROLS = [
    { type: 'button', id: 'burn', label: 'Burn the peanut' },
    { type: 'button', id: 'eat', label: 'Eat the peanut' },
    { type: 'button', id: 'day', label: 'Run the day' },
    { type: 'button', id: 'lineup', label: 'Line them up' },
  ];

  constructor(container, config) {
    super(container, config);
    this._burn = new BurnRig();
    this._day = new DayRig();
    this._rate = 1;              // CATCHUP while a skipped run is being measured
    this._verdictAge = -1;       // the burn's verdict, on its own clock
    this._dayVerdictAge = -1;
    this._tempShown = T_START;   // held readouts, refreshed about twice a second
    this._readAt = 0;
    this._kJShown = 0;
    this._hourShown = 0;
    this._align = 0;             // 0: apart, 1: lined up
    this._alignAt = -1;          // age at which lining up began
  }

  // -- The Lens card ---------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
        g.fillStyle = c.s2; g.fill();
        g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 9); g.stroke();
      }, text: 'the flame: slowed down', sub: 'a minute of it in 7 s' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y - 3, 10, 0, Math.PI * 2);
        g.fillStyle = mix(c.s4, c.warning, 0.4); g.fill();
        rr(g, x - 12, y + 8, 24, 12, 6);
        g.fillStyle = mix(c.s5, c.bgSurface, 0.35); g.fill();
      }, text: 'the eaten one is a cartoon', sub: 'no machinery shown' },
      { icon: (g, x, y) => {
        rr(g, x - 16, y - 10, 32, 20, 6);
        g.fillStyle = mix(c.bgDeep, c.water, 0.3); g.fill();
        g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x, y + 6);
        g.strokeStyle = c.water; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
      }, text: 'the peanut is drawn big', sub: 'a real one: 1 g, 24 kJ' },
    ];
  }

  // -- Beats ---------------------------------------------------------------------------

  enter(stage) {
    this._align = 0;
    this._alignAt = -1;
    if (stage === S_SIDE) {
      // A run the learner never made is measured now, so the beat still reads.
      this._rate = 1;
      if (this._burn.phase === 'idle' && this._day.phase === 'idle') {
        this._burn.start();
        this._day.start();
        this._rate = CATCHUP;
      } else if (this._burn.phase === 'idle') { this._burn.start(); this._rate = CATCHUP; }
      else if (this._day.phase === 'idle') { this._day.start(); this._rate = CATCHUP; }
    }
  }

  // -- Controls ---------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'burn') return this.stage === S_DAY;
    if (id === 'eat' || id === 'day') return this.stage !== S_DAY;
    if (id === 'lineup') return this.stage !== S_SIDE || this._align >= 1;
    return false;
  }

  isControlDisabled(id) {
    if (this._burn.busy || this._day.busy) return true;
    if (id === 'day') return this._day.phase === 'idle';
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this._rate = 1;
    if (id === 'burn') this._light();
    else if (id === 'eat') this._eat();
    else if (id === 'day') this._runDay();
    else if (id === 'lineup') this._lineUp();
    this.requestUiUpdate?.();
  }

  _light() {
    this._burn.start();
    this._verdictAge = -1;
    this._tempShown = T_START;
  }

  _eat() {
    this._day.start();
    this._dayVerdictAge = -1;
    this._kJShown = 0;
    this._hourShown = 0;
  }

  _runDay() {
    if (this._day.phase === 'bite') { this._day.phase = 'day'; this._day.t = 0; }
    this.requestUiUpdate?.();
  }

  _lineUp() {
    if (this._align >= 1) return;
    this._alignAt = this.age;
    this.requestUiUpdate?.();
  }

  // -- Pointer ---------------------------------------------------------------------------

  pointerUp(p) {
    const st = this.stage;
    if (this._burn.busy || this._day.busy) return;
    if (st === S_BURN) {
      if (this._burn.phase === 'idle' && Math.hypot(p.x - LAY.nut.x, p.y - LAY.nut.y) < 48) this._light();
      return;
    }
    if (st === S_DAY) {
      if (this._day.phase === 'idle' && Math.hypot(p.x - LAY.kabir.x, p.y - (LAY.kabir.y - 52)) < 68) this._eat();
      else if (this._day.phase === 'bite' && Math.hypot(p.x - LAY.clock.x, p.y - LAY.clock.y) < LAY.clock.r + 18) this._runDay();
      return;
    }
    if (st === S_SIDE) this._lineUp();
  }

  // -- Frame -------------------------------------------------------------------------------

  update(d) {
    const ended = this._burn.step(d * this._rate);
    if (ended === 'burn' || ended === 'out') {
      this._verdictAge = 0;
      this._tempShown = T_END;
      this.requestUiUpdate?.();
    }
    if (this._day.step(d * this._rate) === 'day') {
      this._dayVerdictAge = 0;
      this.requestUiUpdate?.();
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._dayVerdictAge >= 0) this._dayVerdictAge += d;
    if (this._alignAt >= 0 && this._align < 1) {
      this._align = Math.min(1, this._align + d / ALIGN_S);
      if (this._align >= 1) this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this._burn.busy || this._day.busy) return true;
    if (this._stage === S_SIDE && this._alignAt >= 0
      && this.age - this._alignAt < this._sideTotal()) return true;
    return false;
  }

  /** How long the whole side-by-side takes, from the tap to the verdict. */
  _sideTotal() {
    return ALIGN_S + REVEAL_LEAD + (TABLE_ROWS.length - 1) * REVEAL_STEP + SIDE_TAIL + 0.4;
  }

  // -- Draw ---------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_LENS) return;
    if (this.stage === S_SIDE) { drawShelf(ctx, c, 10, 670, BENCH_Y); this._drawSide(ctx, c, t); return; }
    drawShelf(ctx, c, 10, 670, BENCH_Y);
    if (this.stage === S_DAY) this._drawDay(ctx, c, t);
    else this._drawBurn(ctx, c, t);
    this._drawHint(ctx, c, t);
  }

  // Beat 1: the burn.

  _drawBurn(ctx, c, t) {
    const L = LAY;
    drawStand(ctx, c, L.stand);
    this._burn.draw(ctx, c, t);
    // the clamp on the cup's side, and the arm that carries it
    rr(ctx, L.stand.x + 2, 168, 30, 9, 4);
    ctx.fillStyle = c.raised;
    ctx.fill();
    rr(ctx, L.cup.x - 16, 160, 20, 34, 5);
    ctx.fillStyle = mix(c.raised, c.label, 0.4);
    ctx.fill();
    pill(ctx, c, '1.0 kg of water', L.cup.x + L.cup.w / 2, L.cup.y + L.cup.h + 18,
      { bg: c.water, size: 14 });
    this._labelCollector(ctx, c);
    pill(ctx, c, `${this._heldTemp().toFixed(1)} \u00b0C`, L.thermo.x, L.thermo.y - 24,
      { bg: c.warning, size: 15 });
    pill(ctx, c, 'the burn', 16, 30, { bg: c.flame, size: 15, align: 'left' });
    pill(ctx, c, 'a 1 g peanut, 24 kJ', 664, 30, { bg: c.labelMuted, size: 14, align: 'right' });
    this._drawBurnLog(ctx, c);
  }

  /** The two levels in the collector, each named where it is. */
  _labelCollector(ctx, c) {
    const j = LAY.jar;
    const wh = 0.14 * j.h * this._burn.h2oFrac;
    const ch = 0.6 * j.h * this._burn.co2Frac;
    const wy = wh > 2 ? j.y + j.h - 3 - Math.max(10, wh / 2) : 0;
    const cy = Math.min(j.y + j.h - 3 - wh - Math.max(14, ch / 2), wy - 36);
    if (ch > 2) {
      leader(ctx, j.x - 2, cy, 244, cy, c.s2, 0.85);
      pill(ctx, c, 'CO2', 236, cy, { bg: c.s2, size: 14, align: 'right' });
    }
    if (wh > 2) {
      leader(ctx, j.x - 2, wy, 244, wy, c.water, 0.85);
      pill(ctx, c, 'water', 236, wy, { bg: c.water, size: 14, align: 'right' });
    }
  }

  /** The thermometer, held at about two readings a second (S18.2). */
  _heldTemp() {
    const p = this._burn.phase;
    if (p === 'done' || p === 'out') return T_END;
    if (p !== 'burn') return T_START;
    if (this.clock - this._readAt < 0.5) return this._tempShown;
    this._readAt = this.clock;
    this._tempShown = this._burn.tempC;
    return this._tempShown;
  }

  _burnRows() {
    const p = this._burn.phase;
    if (p === 'done' || p === 'out') return BURN_ROWS;   // the flame's last second still reads
    if (p !== 'burn') return [];
    return [
      { label: 'the water', value: `${this._heldTemp().toFixed(1)} \u00b0C` },
      { label: 'the collector', value: this._burn.co2Frac > 0.5 ? 'nearly full' : 'filling' },
    ];
  }

  _drawBurnLog(ctx, c) {
    drawRows(ctx, c, LAY.record, 'the burn', this._burnRows(),
      { rowH: 28, titleBg: c.flame, minRows: BURN_ROWS.length, empty: 'nothing read yet' });
    // what the model counts, stated once, whether or not the run has been made
    pill(ctx, c, 'only carbon, hydrogen and oxygen tracked', 16, 464,
      { bg: c.labelMuted, size: 13, align: 'left' });
    if (this._verdictAge < 0) return;
    const p = popAt(this._verdictAge, 0.1);
    if (p) pill(ctx, c, 'burnt through: nothing left', 530, 330, { bg: c.good, size: 15, ...p });
    const q = popAt(this._verdictAge, 0.7);
    if (q) pill(ctx, c, 'in 2.7 g = out 2.7 g', 530, 376, { bg: c.accent, size: 15, ...q });
    const r = popAt(this._verdictAge, 1.3);
    if (r) pill(ctx, c, 'every bit of it heat', 530, 420, { bg: c.warning, size: 15, ...r });
    const s = popAt(this._verdictAge, 1.9);
    if (s) pill(ctx, c, 'if every kilojoule reached the water', 520, 464,
      { bg: c.labelMuted, size: 14, ...s });
  }

  // Beat 2: the day.

  _drawDay(ctx, c, t) {
    const L = LAY;
    const mood = this._day.phase === 'idle' ? 'think' : 'proud';
    drawKabir(ctx, c, L.kabir.x, L.kabir.y, L.kabir.s, mood, t);
    if (this._day.eaten < 1) {
      // the peanut waiting on the bench, then going down with him
      const e = this._day.eaten;
      const x = L.hand.x + (L.mouth.x - L.hand.x) * e;
      const y = L.hand.y + (L.mouth.y - L.hand.y) * e
        + (this._day.phase === 'idle' ? 3 * Math.sin(t * 2) : 0);
      if (this._day.phase === 'idle') {
        ellipse(ctx, L.hand.x, L.hand.y + 12, 22, 6, 0);
        ctx.fillStyle = mix(c.raised, c.label, 0.3);
        ctx.fill();
      }
      drawPeanut(ctx, c, x, y, 17 - 3 * e, { burn: 0, tilt: 0.08 });
    }
    this._day.draw(ctx, c, t);
    // the two things that leave, named over the vessel that catches them
    if (this._day.co2Frac > 0.02) {
      leader(ctx, L.jar.x + L.jar.w / 2, L.jar.y - 12, L.jar.x + L.jar.w / 2, 278, c.s2, 0.85);
      pill(ctx, c, 'breath', L.jar.x + L.jar.w / 2, 268, { bg: c.s2, size: 14 });
    }
    if (this._day.h2oFrac > 0.02) {
      leader(ctx, L.jug.x + L.jug.w / 2, L.jug.y - 8, L.jug.x + L.jug.w / 2, 336, c.water, 0.85);
      pill(ctx, c, 'water', L.jug.x + L.jug.w / 2, 326, { bg: c.water, size: 14 });
    }
    pill(ctx, c, `${this._heldHour()}:00`, L.clock.x, L.clock.y + L.clock.r + 24, { bg: c.accent, size: 15 });
    pill(ctx, c, 'a whole day in 10 s', L.clock.x, L.clock.y - L.clock.r - 26,
      { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'the eaten one', 16, 30, { bg: c.s3, size: 15, align: 'left' });
    pill(ctx, c, 'the same 1 g peanut', 664, 30, { bg: c.labelMuted, size: 14, align: 'right' });
    this._drawDayLog(ctx, c);
  }

  /** The clock reading, held in three-hour steps. One gate for the whole beat. */
  _heldHour() {
    if (this._day.phase === 'done') return 24;
    if (this._day.phase !== 'day') return this._hourShown;
    if (this.clock - this._readAt < 0.5) return this._hourShown;
    this._hourShown = Math.min(21, Math.floor((this._day.dayU * 24) / 3) * 3);
    return this._hourShown;
  }

  _dayRows() {
    if (this._day.phase === 'done') return DAY_ROWS;
    if (this._day.phase !== 'day') return [];
    return [
      { label: 'the clock', value: `${this._heldHour()}:00` },
      { label: 'energy out', value: `${this._heldKJ().toFixed(1)} kJ` },
    ];
  }

  _drawDayLog(ctx, c) {
    drawRows(ctx, c, LAY.record, 'the day', this._dayRows(),
      { rowH: 30, titleBg: c.s3, minRows: DAY_ROWS.length, empty: 'nothing read yet' });
    const bar = LAY.bar;
    // the split bar fills work from the left, so work is named on the left
    pill(ctx, c, 'work', bar.x, bar.y - 24, { bg: c.good, size: 14, align: 'left' });
    pill(ctx, c, 'heat', bar.x + bar.w, bar.y - 24, { bg: c.flame, size: 14, align: 'right' });
    pill(ctx, c, 'a fifth caught as work, in a cartoon', bar.x + bar.w / 2, 458,
      { bg: c.labelMuted, size: 13 });
    drawSplit(ctx, c, bar, this._day.workFrac);
    pill(ctx, c, `${this._heldKJ().toFixed(1)} kJ in all`, bar.x + bar.w / 2, bar.y + 56,
      { bg: c.accent, size: 15 });
    if (this._dayVerdictAge < 0) return;
    const p = popAt(this._dayVerdictAge, 0.2);
    if (p) pill(ctx, c, 'the day is over', bar.x + bar.w / 2, bar.y + 96, { bg: c.good, size: 15, ...p });
  }

  /** The energy released so far, held on the same gate as the clock. */
  _heldKJ() {
    if (this._day.phase === 'done') return ENERGY_KJ;
    if (this._day.phase !== 'day') return this._kJShown;
    if (this.clock - this._readAt < 0.5) return this._kJShown;
    this._readAt = this.clock;
    this._kJShown = this._day.energy;
    return this._kJShown;
  }

  // Beat 3: the two runs, side by side.

  _drawSide(ctx, c, t) {
    const T = LAY.table;
    const off = (1 - outBack(this._align)) * 24;
    const boxA = { x: T.ax - off, y: SIDE_TOP, w: T.aw, h: SIDE_H };
    const boxB = { x: T.bx + off, y: SIDE_TOP, w: T.aw, h: SIDE_H };
    const age = this._alignAt < 0 ? 0 : this.age - this._alignAt;
    const burnDone = this._burn.phase === 'done';
    const dayDone = this._day.phase === 'done';
    const lastAt = REVEAL_LEAD + (TABLE_ROWS.length - 1) * REVEAL_STEP;
    // the unrolled board the two columns stand on
    rr(ctx, 6, SIDE_TOP - 12, 668, SIDE_H + 24, 12);
    ctx.fillStyle = darken(c.bgSurface, 0.25);
    ctx.fill();
    rr(ctx, 6, SIDE_TOP - 16, 668, SIDE_H + 24, 12);
    ctx.fillStyle = mix(c.bgSurface, c.wood, 0.12);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    drawLedgerColumn(ctx, c, boxA, {
      title: 'burned', titleBg: c.flame, tag: '1 minute', tagBg: c.labelMuted,
      values: TABLE_ROWS.map((r) => r.a), known: burnDone, age,
      revealAt: REVEAL_LEAD, revealStep: REVEAL_STEP,
      vignette: (g, g2, v) => this._vignetteBurn(g, g2, v, t),
    });
    drawLedgerColumn(ctx, c, boxB, {
      title: 'eaten', titleBg: c.s3, tag: '1 day', tagBg: c.labelMuted,
      values: TABLE_ROWS.map((r) => r.b), known: dayDone, age,
      revealAt: REVEAL_LEAD, revealStep: REVEAL_STEP,
      vignette: (g, g2, v) => this._vignetteDay(g, g2, v, t),
    });
    // the pair marks in the gap: solid where the two runs agree
    const gapL = boxA.x + boxA.w, gapR = boxB.x;
    if (gapR - gapL > 46) {
      for (let i = 0; i < TABLE_ROWS.length; i++) {
        const p = popAt(age, REVEAL_LEAD + i * REVEAL_STEP);
        if (!p) continue;
        const ry = sideRowY(boxA, i);
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.strokeStyle = TABLE_ROWS[i].same ? c.good : c.warning;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.setLineDash(TABLE_ROWS[i].same ? [] : [5, 5]);
        ctx.beginPath();
        ctx.moveTo(gapL + 6, ry);
        ctx.lineTo(gapR - 6, ry);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (this._align < 1) {
      const pulse = 1 + 0.05 * Math.sin(t * 5);
      pill(ctx, c, 'tap to line the columns up', W / 2, 470,
        { bg: c.accent, size: 15, scale: pulse });
      return;
    }
    if (age < lastAt) {
      pill(ctx, c, 'reading down both columns', W / 2, 470, { bg: c.labelMuted, size: 15 });
      return;
    }
    const p = popAt(age, lastAt + SIDE_TAIL);
    if (p) pill(ctx, c, 'four rows the same', W / 2, 462, { bg: c.good, size: 15, ...p });
    const q = popAt(age, lastAt + SIDE_TAIL + 0.5);
    if (q) pill(ctx, c, 'only the split differs', W / 2, 500, { bg: c.warning, size: 15, ...q });
    if (burnDone && dayDone && age > lastAt + SIDE_TAIL + 0.2 && this._burst.parts.length === 0
      && this._cheered !== true) {
      this._cheered = true;
      this.celebrate(W / 2, 150, 34);
    }
  }

  /** The small burned-peanut picture at the top of the left column. */
  _vignetteBurn(ctx, c, v, t) {
    const base = v.y + v.h - 18;
    const cx = v.x + v.w / 2;
    ctx.save();
    rr(ctx, cx - 34, base - 40, 68, 40, 7);
    ctx.fillStyle = mix(c.raised, c.labelMuted, 0.18);
    ctx.fill();
    rr(ctx, cx - 28, base - 30, 56, 24, 5);
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.42);
    ctx.fill();
    rr(ctx, cx + 22, base - 60, 10, 44, 5);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.8);
    ctx.fill();
    rr(ctx, cx + 24, base - 34, 6, 22, 3);
    ctx.fillStyle = c.bad;
    ctx.fill();
    drawPeanut(ctx, c, cx - 6, base - 52, 13, { burn: 1, tilt: 0.05 });
    this._miniFlame(ctx, c, cx - 6, base - 8, t);
    ctx.restore();
  }

  /** The small Kabir picture at the top of the right column. */
  _vignetteDay(ctx, c, v, t) {
    const base = v.y + v.h - 14;
    ctx.save();
    rr(ctx, v.x + 26, base - 38, 46, 38, 7);
    ctx.fillStyle = mix(c.raised, c.labelMuted, 0.18);
    ctx.fill();
    rr(ctx, v.x + 32, base - 28, 34, 22, 5);
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.42);
    ctx.fill();
    drawKabir(ctx, c, v.x + 62, base, 0.3, this._day.phase === 'done' ? 'proud' : 'think', t);
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.5 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(v.x + 84 + u * 46, base - 48 - u * 18, 3 + 2.5 * (1 - u), 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s2, 0.55 * (1 - u));
      ctx.fill();
    }
    ctx.restore();
  }

  _miniFlame(ctx, c, x, y, t) {
    const s = 0.52 + 0.05 * Math.sin(t * 11);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.quadraticCurveTo(12, -14, 9.5, -4);
    ctx.arc(0, -4, 9.5, 0, Math.PI);
    ctx.quadraticCurveTo(-12, -14, 0, -30);
    ctx.closePath();
    ctx.fillStyle = c.flame;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.quadraticCurveTo(6, -9, 5, -3);
    ctx.arc(0, -3, 5, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.restore();
  }

  // The learner's cue, on whichever beat is waiting for them.

  _drawHint(ctx, c, t) {
    const st = this.stage;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (st === S_BURN) {
      if (this._burn.phase === 'idle') pill(ctx, c, 'tap the peanut, or press Burn', W / 2, 486, { bg: c.accent, size: 15, scale: pulse });
      else if (this._burn.busy) pill(ctx, c, 'watch the water warm', W / 2, 486, { bg: c.labelMuted, size: 15 });
    } else if (st === S_DAY) {
      if (this._day.phase === 'idle') pill(ctx, c, 'tap Kabir, or press Eat', W / 2, 486, { bg: c.accent, size: 15, scale: pulse });
      else if (this._day.phase === 'bite') pill(ctx, c, 'now run the day', W / 2, 486, { bg: c.accent, size: 15, scale: pulse });
      else if (this._day.busy) pill(ctx, c, 'watch the two collectors fill', W / 2, 486,
        { bg: c.labelMuted, size: 15 });
    }
  }
}
