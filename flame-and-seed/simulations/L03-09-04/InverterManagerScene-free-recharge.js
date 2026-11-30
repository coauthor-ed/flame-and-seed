/**
 * InverterManagerScene-free-recharge - blk-l03-09-04-s05 (what-if). Kabir
 * wires the inverter's output back into its own input: the house runs from the
 * battery, and the same current is supposed to put it back.
 *
 * With the dial OFF the real rule applies and the loop is a slow leak - the
 * level falls a little every round and the marble sinks. With the dial ON
 * recharging is free, the level never moves, the marble climbs higher than it
 * fell, and the sim flags it as energy from nowhere.
 *
 * Beats (splitSteps counts 3):
 *   0 setup  - the loop is wired and the house is lit. Nothing moves; a chip
 *              asks the learner to predict, and every control is hidden until
 *              they have committed.
 *   1 run    - the dial and the run button. Sixteen rounds, each one the house
 *              drawing three hours of power and the loop putting back what it
 *              can. The flag pops when the level refuses to fall.
 *   2 nails  - the result stays on screen, the dial stays live, and the two
 *              short takeaways pop in.
 *
 * Canvas: electrons going round the loop, a level that will not fall and a
 * marble that will not come down are all motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, alpha } from '../shared/StoryKit.js';
import { drawMarble } from '../shared/HillKit.js';
import {
  LAY, CELL_WH, ROUND_TRIP, DISCHARGE_EFF, whStr,
  drawInverter, drawHouse, drawStairs, StairMarble, drawRecord, drawWire, Electrons,
} from './InverterKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** One round is an evening: the house runs three hours on the battery. */
const ROUNDS = 16;
const ROUND_S = 0.85;
const HOUSE_WH = 210;              // 70 W for three hours
const CELL_LOSS = HOUSE_WH / DISCHARGE_EFF;    // 233 Wh out of the cell
const PER_ROUND = (CELL_LOSS * (1 - ROUND_TRIP)) / CELL_WH;   // 3.7% of the cell
const STEPS = 8;
const START_U = 1 / STEPS;
const PATH = [
  { x: 268, y: 206 }, { x: 302, y: 206 }, { x: 302, y: 80 },
  { x: 562, y: 80 }, { x: 562, y: 92 },
];
const RAIL_X = { x: 300, x1: 650, yTop: 300, yBot: 462 };
const RECORD = { x: 20, y: 268, w: 250 };

export class InverterManagerSceneFreeRecharge extends StoryScene {
  static CONTINUOUS = false;             // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir has wired the inverter output back into its own input, so the house runs on the battery and the same ' +
    'current is meant to recharge it. With the dial off, each round the battery keeps only about four fifths of ' +
    'what the house drew, so the level creeps down and the marble slides toward the bottom step. With the dial on, ' +
    'recharging costs nothing: the level never moves, the marble climbs a step every round until it is higher ' +
    'than it started, and the scene flags it as energy from nowhere.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Recharge costs what it gives: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Recharge costs what it gives: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the loop' },
  ];

  constructor(container, config) {
    super(container, config);
    this._elec = new Electrons(10, 9);
    this._marble = new StairMarble(STEPS);
    this._free = false;
    this._on = false;
    this._rounds = 0;
    this._rt = 0;
    this._level = 1;
    this._drawn = 0;
    this._gave = 0;
    this._putBack = 0;
    this._flag = -1;
    this._ageNails = -1;
    this._t = 0;
    this._shownAt = 0.9;
    this._shown = { lv: 100, drawn: 0, gave: 0, put: 0, rounds: 0 };
    this._marble.u = START_U;
    this._marble.restU = START_U;
    this._won = false;
    this.mode = 'off';
  }

  enter(stage) {
    this._reset();
    // The nails beat keeps the result on screen, so the loop runs itself.
    if (stage === S_NAILS) { this._on = true; this._ageNails = 0; }
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id === 'run' && this._on; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._free = id === 'on';
      this._reset();
    } else if (id === 'run') {
      this._reset();
      this._on = true;
      this.requestUiUpdate?.();
    }
    this.requestUiUpdate?.();
  }

  _reset() {
    this._on = false;
    this._rounds = 0;
    this._rt = 0;
    this._level = 1;
    this._drawn = 0;
    this._gave = 0;
    this._putBack = 0;
    this._flag = -1;
    this._won = false;
    this._marble.reset();
    this._marble.u = START_U;
    this._marble.restU = START_U;
    this._shown = { lv: 100, drawn: 0, gave: 0, put: 0, rounds: 0 };
    this._t = 0;
    this._shownAt = 0.9;
  }

  update(d) {
    this._t += d;
    if (this._ageNails >= 0) this._ageNails = Math.min(9, this._ageNails + d);
    if (this._flag >= 0) this._flag = Math.min(9, this._flag + d);
    if (this._on) {
      const back = this._free ? 1 : ROUND_TRIP;
      this._drawn += (HOUSE_WH * d) / ROUND_S;
      // The row the loop is judged on: what left the cell, against what came
      // back into it. The house's own figure sits on the other side of the
      // discharge loss, so house and loop are not the two ends of one ratio.
      this._gave += (CELL_LOSS * d) / ROUND_S;
      this._putBack += (CELL_LOSS * back * d) / ROUND_S;
      // Only the real world leaks. With the dial on, the level cannot move at all -
      // which is the whole point of the what-if.
      this._level = this._free ? 1 : Math.max(0, 1 - PER_ROUND * (this._rounds + this._rt / ROUND_S));
      this._elec.step(d, 0.44);
      this._rt += d;
      if (this._rt >= ROUND_S) {
        this._rt -= ROUND_S;
        this._rounds += 1;
        if (this._free) this._marble.jumpUp();
        else {
          this._marble.u = Math.max(0.02, START_U - Math.floor(this._rounds / 3) / STEPS);
          this._marble.restU = this._marble.u;
        }
        if (this._free && this._rounds >= 2 && this._flag < 0) {
          this._flag = 0;
          if (!this._won) {
            this._won = true;
            this.celebrate(RAIL_X.x + 180, 360, 30);
          }
          this.requestUiUpdate?.();
        }
        if (this._rounds >= ROUNDS) { this._on = false; this.requestUiUpdate?.(); }
      }
    }
    if (this._t < this._shownAt) return;
    this._shownAt = this._t + 0.9;
    this._shown.lv = Math.round(this._level * 100);
    this._shown.drawn = Math.round(this._drawn);
    this._shown.gave = Math.round(this._gave);
    this._shown.put = Math.round(this._putBack);
    this._shown.rounds = this._rounds;
    if (!this._on) this._shownAt = Infinity;
  }

  busy() { return this._on; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 668, 254);
    const s = this._shown;
    const free = this._free;
    // The top band: what one round is, and what the dial is set to.
    drawCard(ctx, c, LAY.strip.x, LAY.strip.y, LAY.strip.w, LAY.strip.h);
    pill(ctx, c, 'one round: 3 h of house, then recharge', LAY.strip.x + 12, LAY.strip.y + LAY.strip.h / 2,
      { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, free ? 'recharging is free' : 'recharging costs a fifth', LAY.strip.x + LAY.strip.w - 12, LAY.strip.y + LAY.strip.h / 2,
      { bg: free ? c.accent : c.warning, size: 14, align: 'right' });
    // The circuit.
    drawWire(ctx, c, PATH, { col: free ? c.accent : c.warning });
    if (this.stage !== S_SETUP) this._elec.draw(ctx, c, PATH, { col: free ? c.accent : c.warning, r: 4.5 });
    drawInverter(ctx, c, LAY.inverter, {
      level: s.lv / 100, pct: s.lv, volts: 10.8 + 1.9 * (s.lv / 100), working: true, spin: t * 6, t,
    });
    drawHouse(ctx, c, LAY.house, { lit: s.lv > 4, t });
    pill(ctx, c, 'the output goes to the input', 386, 196, { bg: free ? c.accent : c.warning, size: 15 });
    pill(ctx, c, 'the marble: one step a round', 474, 278, { bg: c.s5, size: 15 });
    // The stairs and the marble, with the height it started at.
    const yAt = drawStairs(ctx, c, RAIL_X.x, RAIL_X.x1, RAIL_X.yTop, RAIL_X.yBot, STEPS);
    ctx.save();
    ctx.strokeStyle = alpha(c.label, 0.45);
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(RAIL_X.x + 2, yAt(RAIL_X.x + 2) - 16);
    ctx.lineTo(RAIL_X.x1 - 2, yAt(RAIL_X.x + 2) - 16);
    ctx.stroke();
    ctx.restore();
    const m = this._marble;
    const mx = RAIL_X.x + m.u * (RAIL_X.x1 - RAIL_X.x);
    if (m.u > 0.015) drawMarble(ctx, c, mx, yAt(mx) - 16, 16, c.s2, { face: true, spin: m.spin, shadowY: yAt(mx) + 3 });
    pill(ctx, c, 'where it started', RAIL_X.x + 2, RAIL_X.yBot + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    // The record.
    drawRecord(ctx, c, RECORD.x, RECORD.y, RECORD.w, 'the loop, round by round', [
      ['rounds', `${s.rounds} of ${ROUNDS}`, null],
      ['the house drew', whStr(s.drawn), null],
      ['the cell gave up', whStr(s.gave), null],
      ['the loop put back', whStr(s.put), free ? 'warn' : 'good'],
      ['the level', `${s.lv}%`, s.lv < 60 ? 'bad' : null],
    ], this._verdict(), { rowH: 18 });
    // The claims, down the left under the record.
    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.35);
      pill(ctx, c, 'predict: what then?', 145, 452, { bg: c.accent, size: 15, ...(p || {}) });
      pill(ctx, c, 'turn the dial first', 145, 482, { bg: c.labelMuted, size: 14 });
    } else if (this._flag >= 0 && free) {
      pill(ctx, c, 'the level never drops', 145, 452, { bg: c.warning, size: 15, ...popAt(this._flag, 0) });
      pill(ctx, c, 'higher than it fell', 145, 482, { bg: c.bad, size: 15, ...popAt(this._flag, 0.3) });
    } else if (this.stage === S_NAILS) {
      const q = this._ageNails >= 0 ? popAt(this._ageNails, 0) : null;
      if (q) {
        pill(ctx, c, 'every fall costs more', 145, 452, { bg: c.accent, size: 15, ...q });
        pill(ctx, c, '5 in, 4 out, always', 145, 482, { bg: c.s2, size: 15, ...popAt(this._ageNails, 0.3) });
      }
    } else if (!this._on && this._rounds === 0) {
      pill(ctx, c, 'turn the dial, then run it', 145, 452, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _verdict() {
    const s = this._shown;
    if (this._on) return null;
    if (s.rounds === 0) return ['nothing has run yet', 'warn'];
    if (this._free) return ['energy from nowhere', 'bad'];
    return [`${s.lv}% left: a leak`, 'warn'];
  }

}
