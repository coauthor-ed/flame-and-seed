/**
 * SteamEngineScene - blk-l05-10-06-s02 (observe). Ajji's toy steam engine and
 * the cell beside it run side by side through one ledger: the same 100 units of
 * fuel in, the same four readouts, and the one difference the slide names - a
 * twentieth of the fall caught against a third, and what each catches it on.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens card  - the engine is real, the cell is the V.6-V.7 staircase and
 *                  turbine a hundred million times up; hours and weeks run fast.
 *   1 One hour   - run both; read fuel in, work out, heat out, and what the work
 *                  is spent on. The two catch bars fill and the fractions appear.
 *   2 One week   - run both; read the fuel left and the machine's condition.
 *   3 Take away  - take the engine's fuel (it stops, waiting to be filled) and
 *                  the cell's (it makes its own, from air and light, and carries
 *                  on). Refill the engine and watch it need that again.
 *
 * Canvas: two wheels turning, a boiler breathing steam, coins dropping into a
 * tray and a sunbeam making fuel are all continuous motion; labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, pill, popAt, font, mix, alpha } from '../shared/StoryKit.js';
import {
  FUEL, HOUR_S, WEEK_S, WEEK_SPEND, COUNT_HOLD, COUNT_EVERY,
  ROWS_HOUR, ROWS_WEEK, SPENT_ENGINE, SPENT_CELL,
  COND_ENGINE, COND_CELL, COND_ENGINE_OUT,
  LEFT, RIGHT, LEDGER, BAR_Y,
  Machine, drawToyEngine, drawCellMachine, drawLedgerCard, drawCatchBar, drawFuelCan,
  spotlight, fractionLabel,
} from './EngineKit.js';

const S_LENS = 0, S_HOUR = 1, S_WEEK = 2, S_TAKE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_HOUR, dwellMs: null }],
  [{ idx: S_WEEK, dwellMs: null }],
  [{ idx: S_TAKE, dwellMs: null }],
];
const BENCH = { x: 6, y: 40, w: 668, h: 252 };
const KEYS = ['hour', 'engOut', 'engFill', 'made'];

export class SteamEngineScene extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A toy steam engine and a cell, given the same hundred units of fuel, judged by one ledger. Run both for an ' +
    'hour: the engine catches 5 units as work and 95 leave as heat, the cell catches 33 and 67. The engine ' +
    'spends its work on a flywheel and a load, the cell on pumps, replacements, copies of itself and its own ' +
    'fuel. Run both for a week: the engine is worn a little and its tank is most of the way down, while the cell ' +
    'has made copies of itself, replaced most of its parts and, being green, kept its tank full from air and ' +
    'light. Take the fuel away and the engine stops dead, but the cell fills its own tank and keeps going.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run both' },
    { type: 'button', id: 'takeEng', label: "Take the engine's fuel" },
    { type: 'button', id: 'pourEng', label: 'Refill the engine' },
    { type: 'button', id: 'takeCell', label: "Take the cell's fuel" },
  ];

  constructor(container, config) {
    super(container, config);
    this._eng = new Machine('engine');
    this._cell = new Machine('cell');
    this._blank();
    this._countT = 0;
    this._bar = { engine: 0, cell: 0 };
    this._k = {};
    for (const k of KEYS) this._k[k] = -1;
    this._feedCell = false;      // the learner emptied the cell: it will make its own
    this._ranHour = false;
    this._ranWeek = false;
  }

  /** A ledger with nothing measured in it yet, except the fuel both were given. */
  _blank() {
    this._held = {
      engine: { work: null, heat: null, left: '100' },
      cell: { work: null, heat: null, left: '100' },
    };
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fillStyle = c.s8; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          for (let k = 0; k < 4; k++) {
            const a = t * 1.4 + (k * Math.PI) / 2;
            g.beginPath(); g.moveTo(x, y);
            g.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11); g.stroke();
          }
          g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2);
          g.fillStyle = c.bgDeep; g.fill();
        },
        text: 'the toy engine is real', sub: 'the cell is a hundred million up' },
      { icon: (g, x, y) => {
          g.beginPath(); g.rect(x - 16, y - 12, 32, 24, 5);
          g.fillStyle = c.bgSurface; g.fill();
          g.strokeStyle = c.accent; g.lineWidth = 2.5; g.stroke();
          g.fillStyle = c.s8; g.fillRect(x - 13, y - 8, 8, 16);
          g.fillStyle = c.s3; g.fillRect(x - 2, y - 8, 8, 16);
          g.fillStyle = c.flame; g.fillRect(x - 14, y - 2, 28, 3);
          g.fillStyle = c.warning; g.fillRect(x - 14, y + 4, 18, 3);
        },
        text: 'same four readouts for both', sub: 'plus what the work is spent on' },
      { icon: (g, x, y, t) => {
          g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, y);
          g.lineTo(x + Math.cos(t * 6) * 9, y + Math.sin(t * 6) * 9);
          g.moveTo(x, y); g.lineTo(x + Math.cos(t * 0.5) * 5, y + Math.sin(t * 0.5) * 5); g.stroke();
        },
        text: 'an hour takes 8 seconds', sub: 'a week takes 10' },
    ];
  }

  enter(stage) {
    if (stage === S_LENS) {
      this._eng.reset();
      this._cell.reset();
      this._bar = { engine: 0, cell: 0 };
      this._blank();
      this._countT = 0;
      this._feedCell = false;
      this._ranHour = false;
      this._ranWeek = false;
      for (const k of KEYS) this._k[k] = -1;
    } else if (stage === S_TAKE) {
      // The stop and the refill are both this beat's to earn. The week leaves the
      // engine low but still with fuel in the tank, so neither chip may be on
      // screen before the learner has done the thing it names: the click is what
      // arms the latch, and the pulsing hint gets its turn first.
      this._k.engOut = -1;
      this._k.engFill = -1;
    }
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_TAKE) return id === 'run';
    return id !== 'run';
  }

  isControlDisabled(id) {
    // A machine that is still turning is not touchable, and a tank with nothing
    // in it has nothing to take away. Both are greyed out rather than left live,
    // because a live button the model quietly refuses is a dead control: `out`
    // always goes with an empty tank, so the fuel test covers it.
    const turning = this._eng.busy || this._cell.busy;
    if (id === 'takeEng') return turning || this._eng.fuel < 0.5;
    if (id === 'takeCell') return turning || this._cell.fuel < 0.5;
    if (id === 'pourEng') return turning || this._eng.fuel > FUEL - 0.5;
    return turning;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'run') this._run();
    else if (id === 'takeEng') this._eng.empty();
    else if (id === 'pourEng') { if (this._eng.pour() && this.stage === S_TAKE) this._k.engFill = 0; }
    else if (id === 'takeCell') { this._feedCell = true; this._cell.empty(); }
    this.requestUiUpdate?.();
  }

  /** Beat 1 measures the split; beat 2 spends the tank. Both machines run together. */
  _run() {
    if (this._eng.busy || this._cell.busy) return;
    if (this.stage === S_WEEK) {
      // The week spends most of the engine's tank across its own ten seconds, so
      // "fuel remaining" falls in front of the learner instead of reading 0
      // before the run has started. It stops short of empty on purpose: beat 3
      // needs something left in the tank for the learner to take away. The cell
      // makes what it burns, so its own level never falls.
      this._eng.run(WEEK_S, { drain: true, spend: WEEK_SPEND });
      this._cell.run(WEEK_S, { drain: true, refill: true });
      this._ranWeek = true;
    } else {
      this._eng.run(HOUR_S);
      this._cell.run(HOUR_S);
      this._ranHour = true;
    }
    this._countT = -COUNT_HOLD;
  }

  update(d) {
    // Both clocks are presentation, not model: the pop-ins finish inside half a
    // second and the readout cadence only runs while a machine is burning, so
    // neither keeps the model "moving" once the scene has come to rest.
    for (const k of KEYS) if (this._k[k] >= 0) this._k[k] = Math.min(0.6, this._k[k] + d);
    // the readout cadence only runs while a machine is burning
    if (this._eng.busy || this._cell.busy) {
      if (this._countT < 0) this._countT = Math.min(0, this._countT + d);
      else {
        this._countT += d;
        if (this._countT >= COUNT_EVERY) { this._countT = 0; this._snap(); }
      }
    }
    this._event(this._eng.step(d));
    this._event(this._cell.step(d));
    this._bar.engine = Math.max(this._bar.engine, this._eng.in / FUEL);
    this._bar.cell = Math.max(this._bar.cell, this._cell.in / FUEL);
    if (this._eng.out && this._k.engOut < 0) this._k.engOut = 0;
    // the cell the learner emptied fills itself: air and light, once it stops
    if (this._feedCell && this._cell.out && !this._cell.busy) this._cell.selfFeed();
  }

  /** Two things are worth a beat of the learner's time, and each gets a latch. */
  _event(e) {
    if (!e) return;
    if (e === 'landed') {
      this._snap();
      if (this._ranHour && this._k.hour < 0) {
        this._k.hour = 0;
        this.celebrate(RIGHT.x + RIGHT.w / 2, 140, 24);
      }
    } else if (e === 'made') {
      this._snap();
      if (this._k.made < 0) {
        this._k.made = 0;
        this.celebrate(RIGHT.x + RIGHT.w / 2, 150, 34);
      }
    }
  }

  /**
   * The readouts move at a fixed rate, never on a frame, so two different
   * numbers can never land in the same sampled frame. Static rows never change.
   */
  _snap() {
    for (const [side, m] of [['engine', this._eng], ['cell', this._cell]]) {
      const h = this._held[side];
      h.work = m.in > 0.4 ? `${Math.round(m.work)} of 100` : null;
      h.heat = m.in > 0.4 ? `${Math.round(m.heat)} of 100` : null;
      h.left = `${Math.round(Math.max(0, m.fuel))}`;
    }
  }

  busy() { return this._eng.busy || this._cell.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._bench(ctx, c);
    drawToyEngine(ctx, c, this._eng, t, { x0: LEFT.x, y0: LEFT.y });
    drawCellMachine(ctx, c, this._cell, t, { x0: RIGHT.x, y0: RIGHT.y });
    this._names(ctx, c, t);
    if (this.stage === S_LENS) return;
    this._ledger(ctx, c, t);
    this._band(ctx, c, t);
  }

  /** The bench the two machines stand on. */
  _bench(ctx, c) {
    const b = BENCH;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y + 6, b.w, b.h, 11);
    ctx.fillStyle = darkenWood(c);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 11);
    ctx.fillStyle = mix(c.wood, c.bgSurface, 0.62);
    ctx.fill();
    ctx.fillStyle = alpha(lightenWood(c), 0.5);
    ctx.fillRect(b.x + 12, b.y + 3, b.w - 24, 3);
    // the plank seams, drawn as strokes so no chip can be paired with one
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 11);
    ctx.clip();
    ctx.strokeStyle = alpha(darkenWood(c), 0.55);
    ctx.lineWidth = 2;
    for (const y of [b.y + 62, b.y + 128, b.y + 194]) {
      ctx.beginPath();
      ctx.moveTo(b.x, y);
      ctx.bezierCurveTo(b.x + b.w * 0.3, y - 7, b.x + b.w * 0.7, y + 7, b.x + b.w, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** The name, the tank and the fraction each machine has caught so far. */
  _names(ctx, c, t) {
    for (const [side, panel, m] of [['engine', LEFT, this._eng], ['cell', RIGHT, this._cell]]) {
      const name = side === 'engine' ? 'the toy engine' : 'the cell';
      pill(ctx, c, name, panel.x + 16, panel.y + 22, { bg: side === 'engine' ? c.s8 : c.s3, size: 15, align: 'left' });
      drawFuelCan(ctx, c, panel, m.fuel, side);
    }
    if (this.stage < S_HOUR || this._k.hour < 0) return;
    for (const [side, panel] of [['engine', LEFT], ['cell', RIGHT]]) {
      const q = popAt(this._k.hour, side === 'cell' ? 0.18 : 0);
      pill(ctx, c, `${fractionLabel(side)} caught`, panel.x + panel.w / 2, panel.y + panel.h - 16,
        { bg: side === 'engine' ? c.s8 : c.s3, size: 16, ...(q || {}) });
    }
  }

  /** The ledger: the same readouts for both, one row each, then the catch bars. */
  _ledger(ctx, c, t) {
    const week = this.stage >= S_WEEK;
    const H = this._held;
    const vals = week
      ? {
        engine: [H.engine.left, this._eng.out ? COND_ENGINE_OUT : COND_ENGINE, fractionLabel('engine'), SPENT_ENGINE],
        cell: [H.cell.left, COND_CELL, fractionLabel('cell'), SPENT_CELL],
      }
      : {
        engine: ['100', H.engine.work, H.engine.heat, SPENT_ENGINE],
        cell: ['100', H.cell.work, H.cell.heat, SPENT_CELL],
      };
    const lit = {
      engine: vals.engine.map((v) => v != null),
      cell: vals.cell.map((v) => v != null),
    };
    drawLedgerCard(ctx, c, week ? ROWS_WEEK : ROWS_HOUR, vals, lit);
    // the two catch bars, clear of every row of text
    ctx.beginPath();
    ctx.moveTo(LEDGER.x + 14, BAR_Y - 12);
    ctx.lineTo(LEDGER.x + LEDGER.w - 14, BAR_Y - 12);
    ctx.strokeStyle = alpha(c.stroke, 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();
    for (const side of ['engine', 'cell']) drawCatchBar(ctx, c, side, side, this._bar[side]);
    spotlight(ctx, c, LEDGER.x, LEDGER.y, LEDGER.w, LEDGER.h, t);
  }

  /** The band under the ledger: the hint, the run's name, then the findings. */
  _band(ctx, c, t) {
    if (this.stage === S_TAKE) return this._verdict(ctx, c, t);
    if (this.stage === S_HOUR && !this._ranHour) return this._hint(ctx, c, t, 'run both for an hour');
    if (this.stage === S_WEEK && !this._ranWeek) return this._hint(ctx, c, t, 'run both for a week');
    if (this._eng.busy || this._cell.busy) {
      pill(ctx, c, this.stage === S_WEEK ? 'a week' : 'an hour', 340, 502, { bg: c.s5, size: 14 });
    }
  }

  _hint(ctx, c, t, text) {
    pill(ctx, c, text, 340, 502, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  /** Beat 3: what each machine did about its empty tank. */
  _verdict(ctx, c, t) {
    const chips = [];
    // Each chip reports one act the learner has just performed, and each is
    // latched by that act. What the week left the engine is already written in
    // the ledger, so nothing about it is announced here until the learner does
    // something that moves it.
    if (this._k.engOut >= 0 && this._eng.out) chips.push({ text: 'the engine stopped', bg: c.bad, k: this._k.engOut });
    // The refill chip is a claim about the tank, so it is gated on the tank: an
    // empty can beside it would contradict the read-out, and a latch from a
    // refill a while ago is not evidence that the tank is full now.
    else if (this._k.engFill >= 0 && !this._eng.out && this._eng.fuel > 0.5) {
      chips.push({ text: 'refilled: it needs that again', bg: c.warning, k: this._k.engFill });
    }
    if (this._k.made >= 0) chips.push({ text: 'the cell refilled itself', bg: c.good, k: this._k.made });
    // Nothing has happened on this beat yet: ask for the first move, not while a
    // wheel is still turning to a stop.
    if (!chips.length && this._k.engOut < 0 && this._k.engFill < 0 && this._k.made < 0
        && !this._eng.busy && !this._cell.busy) return this._hint(ctx, c, t, 'take a fuel away');
    let total = 0;
    ctx.font = font(c, 800, 14);
    for (const f of chips) total += ctx.measureText(f.text).width + 24;
    total += 10 * (chips.length - 1);
    let x = 340 - total / 2;
    for (const f of chips) {
      const w = ctx.measureText(f.text).width + 24;
      const q = popAt(f.k, 0);
      if (q) pill(ctx, c, f.text, x + w / 2, 502, { bg: f.bg, size: 14, ...q });
      x += w + 10;
    }
  }
}

// The bench colours, kept off the canvas so the wood reads as wood.
function darkenWood(c) { return mix(c.wood, c.bgDeep, 0.72); }
function lightenWood(c) { return mix(c.wood, c.bgSurface, 0.5); }
