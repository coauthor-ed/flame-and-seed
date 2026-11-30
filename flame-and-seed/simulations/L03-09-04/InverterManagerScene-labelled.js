/**
 * InverterManagerScene-labelled - blk-l03-09-04-s03 (explain). The four
 * things the lesson claims, one picture each: a redox that runs downhill and
 * can be pushed back uphill, energy in against energy out, a fall carried up
 * the stairs and stored, and a gate quietly discharging itself into rust.
 *
 * Beats (splitSteps counts 5):
 *   0 Downhill - the cell, the wire and the fridge. Electrons fall from the
 *                giver to the taker; the mains dial runs the same electrons
 *                back the other way, and the chip says what that costs.
 *   1 Four fifths - 100 Wh in, 80 Wh out, 20 Wh of heat. The round trip runs
 *                again on the button, and the gap puffs off the plates.
 *   2 Stored    - a marble carried up the stairs at noon, released at the
 *                evening cut, and it stops a step short.
 *   3 The gate  - iron in damp air, magnified. Salt is a better bridge, so the
 *                dial changes how fast the rust arrives.
 *   4 Nails     - the two bold lines, over the three pictures in miniature.
 *
 * Canvas: electrons climbing, bars filling, a marble rolling and a rust bloom
 * spreading are all motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, rr, pill, popAt, alpha } from '../shared/StoryKit.js';
import { drawMarble } from '../shared/HillKit.js';
import {
  Inverter, LAY, WIRES, CELL_WH, CHARGE_EFF, DISCHARGE_EFF, ROUND_TRIP, GATE_KEYS, GATE_WEAR,
  whStr, drawCell, drawFridge, drawMains, drawCorrosion, drawGate, drawStairs, StairMarble,
  drawRail, drawRecord, drawEnergyBars, drawWire, Electrons,
} from './InverterKit.js';

const S_DOWN = 0, S_FOURTH = 1, S_STORED = 2, S_GATE = 3, S_NAILS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_DOWN, dwellMs: null }],
  [{ idx: S_FOURTH, dwellMs: null }],
  [{ idx: S_STORED, dwellMs: null }],
  [{ idx: S_GATE, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const BOX = LAY.wide;
const IN_W = 100, OUT_W = 80, HEAT_W = IN_W - OUT_W;
const MARBLE_S = 3.4;
const GATE_RUN_S = 4.2;

/** The circuit of beat 0: the cell above, the fridge and the mains below it. */
const LOOP = [
  { x: 96, y: 300 }, { x: 96, y: 356 }, { x: 150, y: 356 },
  { x: 150, y: 392 }, { x: 322, y: 392 }, { x: 322, y: 356 }, { x: 372, y: 356 },
  { x: 372, y: 300 },
];

export class InverterManagerSceneLabelled extends StoryScene {
  static CONTINUOUS = false;             // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Four pictures of the same battery. First, a cell driving electrons downhill through a fridge; the mains dial ' +
    'pushes the same reaction back uphill, running the electrons the other way round the loop, and the chip says ' +
    'the push costs more than the fall returns. Second, 100 watt-hours into the cell and 80 out, the missing 20 ' +
    'leaving as heat. Third, a marble carried up five stairs and released at the evening cut, which rolls down only ' +
    'four. Fourth, an iron gate in damp air: one patch gives electrons, the water carries the ions, oxygen takes ' +
    'the electrons, and rust is what is left.';

  static CONTROLS = [
    { type: 'button', id: 'moff', label: 'The mains: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'mon', label: 'The mains: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'charge', label: 'Run the round trip' },
    { type: 'button', id: 'lift', label: 'Carry it up' },
    { type: 'button', id: 'roll', label: 'Let it roll down' },
    { type: 'select', id: 'air', label: 'The gate:', options: [
      { value: 'dry', label: 'dry air' },
      { value: 'damp', label: 'damp air' },
      { value: 'salty', label: 'salt spray' },
    ] },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._elec = new Electrons(11, 5);
    this._marble = new StairMarble(5);
    this._down = { dir: 1, turn: 0 };      // dir 1 = downhill, -1 = pushed uphill
    this._bars = 0;                        // 0..1 how far the round trip has run
    this._gate = { key: 'damp', rust: 0, run: false };
    this._mini = { bars: 0, marble: 0, rust: 0, on: false };
    this._ageCell = -1;
    this._ageNails = -1;
    this._agePop = 0;
    this._labelAt = 0.7;
    this._label = 'at the bottom';
    this._released = false;          // true once the evening cut has let it go
    this._won = false;
    this.mode = 'moff';
  }

  enter(stage) {
    this._elec.reset();
    this._down = { dir: 1, turn: 0 };
    this._bars = 0;
    this._labelAt = 0.7;
    this._label = 'at the bottom';
    this._released = false;
    this._ageCell = -1;
    this._ageNails = -1;
    this._agePop = 0;
    this._won = false;
    this._marble.reset();
    // the gate's rust belongs to the gate beat: reset it everywhere else, so a
    // beat reached after that one is not showing a hinge already corroded shut
    this._gate = { key: 'damp', rust: 0, run: stage === S_GATE };
    if (stage === S_FOURTH) { this._bars = 0.0001; }
    if (stage === S_NAILS) { this._mini = { bars: 0, marble: 0, rust: 0, on: true }; this._ageNails = 0; }
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    const s = this.stage;
    if (id === 'moff' || id === 'mon') return s !== S_DOWN;
    if (id === 'charge') return s !== S_FOURTH;
    if (id === 'lift' || id === 'roll') return s !== S_STORED;
    if (id === 'air') return s !== S_GATE;
    if (id === 'again') return s !== S_NAILS;
    return false;
  }

  isControlDisabled() { return this._down.turn > 0 && this._down.turn < 1; }

  getControlValue(id) { return id === 'air' ? this._gate.key : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'moff' || id === 'mon') {
      this.mode = id;
      this._down.dir = id === 'mon' ? -1 : 1;
      this._down.turn = 0;
      this._ageCell = 0;
    } else if (id === 'charge') {
      this._bars = 0.0001;
    } else if (id === 'lift') {
      this._released = false;
      this._marble.reset();
    } else if (id === 'roll') {
      this._released = true;
      this._marble.release();
    } else if (id === 'air') {
      this._gate.key = value;
      this._gate.rust = 0;
      this._gate.run = true;
    } else if (id === 'again') {
      this._mini = { bars: 0, marble: 0, rust: 0, on: true };
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    for (const k of ['_ageCell', '_ageNails']) {
      if (this[k] >= 0) this[k] = Math.min(9, this[k] + d);
    }
    this._agePop = Math.min(9, this._agePop + d);
    // A chip's words are latched: a label that swapped inside one beat would be
    // two different strings in one place, which the legibility check reads as a
    // collision. The 0.7 s lead-in keeps the first swap out of the opening.
    if (this._agePop > this._labelAt) {
      const m = this._marble;
      const want = m.rolling ? 'rolling down'
        : m.u >= 1 ? 'stored, waiting'
        : m.restU > 0.02 ? 'landed a step short'
        : m.u > 0.02 ? 'carried up' : 'at the bottom';
      if (want !== this._label) { this._label = want; this._labelAt = this._agePop + 0.7; }
    }
    this._down.turn = Math.min(1, this._down.turn + d / 0.8);
    // Electrons: downhill at 1, uphill only while the mains is pushing, and
    // uphill means the other way round the loop, not the same way slower.
    if (this._down.dir < 0 && this._down.turn < 0.55) this._elec.step(d, 0.22, this._down.dir);
    else this._elec.step(d, 0.3, this._down.dir);
    if (this.stage === S_FOURTH) this._bars = Math.min(1, this._bars + d / 2.6);
    // Once the evening cut has let it go, the marble stays where it lands: the
    // carry stops at the release, so the step it failed to come back down is
    // the last thing on the stairs.
    if (!this._released) this._marble.carryUp(d, 0.34);
    this._marble.stepRoll(d);
    if (this._gate.run) {
      const rate = 0.5 + 0.7 * GATE_KEYS.indexOf(this._gate.key);
      this._gate.rust = Math.min(1, this._gate.rust + d * rate / GATE_RUN_S);
      if (this._gate.rust >= 1) this._gate.run = false;
    }
    if (this._mini.on) {
      this._mini.bars = Math.min(1, this._mini.bars + d / 2.6);
      this._mini.rust = Math.min(1, this._mini.rust + d * 1.1 / 3.2);
      this._mini.marble = Math.min(1, this._mini.marble + d / 2.6);
      if (this._mini.bars >= 1 && this._mini.rust >= 1) this._mini.on = false;
    }
  }

  busy() {
    if (this._down.turn < 1) return true;
    if (this.stage === S_FOURTH && this._bars < 1) return true;
    if (this._marble.carrying || this._marble.rolling) return true;
    if (this._gate.run) return true;
    if (this._mini.on) return true;
    return false;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_DOWN) this._downhill(ctx, c, t);
    else if (this.stage === S_FOURTH) this._fourFirths(ctx, c, t);
    else if (this.stage === S_STORED) this._stored(ctx, c, t);
    else if (this.stage === S_GATE) this._gatePanel(ctx, c, t);
    else this._nails(ctx, c, t);
    this._rail(ctx, c, t);
  }

  // -- beat 0: downhill, and the mains pushing it back -------------------------

  _downhill(ctx, c, t) {
    const uphill = this._down.dir < 0;
    drawCell(ctx, c, { x: 40, y: 116, w: 388, h: 188 }, { level: 1, t, charging: uphill, dir: this._down.dir });
    pill(ctx, c, uphill ? 'pushed uphill' : 'running downhill', 140, 88,
      { bg: uphill ? c.warning : c.good, size: 15, ...popAt(this._ageCell, 0) });
    // The charger, not the mains, is what faces the cell: it steps 230 V down
    // and puts a little more across the cell than the cell gives out itself.
    pill(ctx, c, uphill ? '14.4 V against 12.7 V' : 'the cell: 12.7 V', 416, 88,
      { bg: uphill ? c.accent : c.labelMuted, size: 14, align: 'right' });
    // The circuit: the cell, the wire and the fridge, in one loop. The mains
    // stands beside it, feeding the loop only when the dial is on.
    drawWire(ctx, c, LOOP, { col: uphill ? c.accent : c.warning });
    this._elec.draw(ctx, c, LOOP, { col: uphill ? c.accent : c.warning, r: 4.5 });
    drawFridge(ctx, c, 236, 392, true, t, { s: 0.86 });
    drawMains(ctx, c, { x: 388, y: 316, w: 74, h: 76 }, { on: uphill });
    pill(ctx, c, 'mains in: 230 V', 425, 440, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'the fridge', 236, 424, { bg: c.good, size: 14 });
    pill(ctx, c, uphill ? 'electrolysis: the same run, backwards' : 'a redox, running downhill', 234, 476,
      { bg: uphill ? c.s7 : c.s3, size: 15 });
  }

  // -- beat 1: four fifths ----------------------------------------------------

  _fourFirths(ctx, c, t) {
    const k = this._bars;
    drawCard(ctx, c, BOX.x, BOX.y, BOX.w, BOX.h);
    pill(ctx, c, 'the round trip of one charge', BOX.x + 12, BOX.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    // The cell, with the lost fifth leaving the plates as heat.
    drawCell(ctx, c, { x: BOX.x + 12, y: BOX.y + 44, w: BOX.w - 24, h: 126 },
      { level: 1, t, charging: k > 0.1 && k < 0.9 });
    if (k > 0.2) {
      const a = Math.min(1, (k - 0.2) / 0.25);
      for (let i = 0; i < 4; i++) {
        const u = ((t * 0.4 + i * 0.25) % 1);
        ctx.save();
        ctx.globalAlpha = a * (1 - u);
        ctx.strokeStyle = c.flame;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const hx = BOX.x + 96 + i * 96, hy = BOX.y + 138 - u * 38;
        ctx.moveTo(hx, hy);
        ctx.quadraticCurveTo(hx + 7, hy - 7, hx, hy - 14);
        ctx.quadraticCurveTo(hx - 7, hy - 21, hx, hy - 28);
        ctx.stroke();
        ctx.restore();
      }
    }
    // The ledger.
    const inW = IN_W * k, outW = OUT_W * k, heatW = HEAT_W * k;
    drawEnergyBars(ctx, c, BOX.x + 20, BOX.y + 202, BOX.w - 40, [
      { label: 'into the cell', value: inW, col: c.s1, text: k >= 1 ? whStr(inW) : '' },
      { label: 'to the house', value: outW, col: c.s3, text: k >= 1 ? whStr(outW) : '' },
      { label: 'lost as heat', value: heatW, col: c.flame, text: k >= 1 ? whStr(heatW) : '' },
    ], 110, { labelW: 120 });
    pill(ctx, c, 'a lead cell: four fifths, no more', BOX.x + BOX.w / 2, BOX.y + 338,
      { bg: c.labelMuted, size: 15 });
    if (k >= 1) {
      pill(ctx, c, '5 in, 4 out', BOX.x + BOX.w / 2, BOX.y + BOX.h - 46,
        { bg: c.good, size: 15, ...popAt(this._agePop, 0) });
      pill(ctx, c, 'nothing gives back all', BOX.x + BOX.w / 2, BOX.y + BOX.h - 16,
        { bg: c.warning, size: 15, ...popAt(this._agePop, 0.3) });
    } else {
      pill(ctx, c, 'run the round trip', BOX.x + BOX.w / 2, BOX.y + BOX.h - 16,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // -- beat 2: a fall carried up the stairs and stored --------------------------

  _stored(ctx, c, t) {
    drawCard(ctx, c, BOX.x, BOX.y, BOX.w, BOX.h);
    pill(ctx, c, 'a fall, carried up and stored', BOX.x + 12, BOX.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    const x0 = 66, x1 = 452, yTop = 214, yBot = 402;
    const yAt = drawStairs(ctx, c, x0, x1, yTop, yBot, 5);
    const m = this._marble;
    const mx = x0 + m.u * (x1 - x0);
    const my = yAt(mx) - 17;
    // Where it started, dashed, so "one step short" is visible.
    ctx.save();
    ctx.strokeStyle = alpha(c.label, 0.5);
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x0 + 4, yBot - 17);
    ctx.lineTo(x1 - 4, yBot - 17);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'where it started', x1 - 4, yBot + 14, { bg: c.labelMuted, size: 14, align: 'right' });
    if (m.u > 0.01) drawMarble(ctx, c, mx, my, 17, c.s2, { face: true, spin: m.spin, shadowY: yAt(mx) + 3 });
    // The mains, pushing it up.
    drawMains(ctx, c, { x: 372, y: 106, w: 76, h: 78 }, { on: m.carrying || m.topped });
    pill(ctx, c, this._label, 236, 136, {
      bg: this._label === 'rolling down' ? c.warning : this._label === 'at the bottom' ? c.labelMuted : c.accent,
      size: 15,
    });
    // Nothing has come back yet while the marble waits at the top, so the count
    // of steps only appears once it has landed.
    const landed = !m.rolling && m.u < 1 && m.restU > 0.02;
    pill(ctx, c, landed ? 'back 4 of 5 steps' : 'the evening cut releases it', 236, 172,
      { bg: c.good, size: 14 });
    if (!m.carrying && !m.rolling) {
      pill(ctx, c, m.u < 0.5 ? 'carry it up' : 'let it roll', BOX.x + BOX.w / 2, BOX.y + BOX.h - 22,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // -- beat 3: the gate ---------------------------------------------------------

  _gatePanel(ctx, c, t) {
    const g = this._gate;
    drawCard(ctx, c, BOX.x, BOX.y, BOX.w, BOX.h);
    drawGate(ctx, c, { x: BOX.x + 12, y: BOX.y + 12, w: 226, h: 300 }, { rust: g.rust, t });
    drawCorrosion(ctx, c, { x: BOX.x + 250, y: BOX.y + 12, w: 214, h: 300 }, { key: g.key, rust: g.rust, t });
    pill(ctx, c, 'iron \u2192 water \u2192 oxygen', BOX.x + BOX.w / 2, BOX.y + 330, { bg: c.s7, size: 15 });
    pill(ctx, c, `rust: ${(GATE_WEAR[g.key] * g.rust).toFixed(2)} mm a year`,
      BOX.x + 12, BOX.y + BOX.h - 46, { bg: c.s6, size: 15, align: 'left' });
    pill(ctx, c, GATE_KEYS.indexOf(g.key) === 2 ? 'salt: a better bridge' : GATE_KEYS.indexOf(g.key) === 1 ? 'damp air' : 'too dry to rust',
      BOX.x + BOX.w - 12, BOX.y + BOX.h - 46, { bg: c.s7, size: 15, align: 'right' });
    if (!g.run) {
      pill(ctx, c, 'a battery nobody built', BOX.x + BOX.w / 2, BOX.y + BOX.h - 16, { bg: c.warning, size: 15 });
    }
  }

  // -- beat 4: the two bold lines ------------------------------------------------

  _nails(ctx, c, t) {
    const m = this._mini;
    drawCard(ctx, c, BOX.x, BOX.y, BOX.w, BOX.h);
    pill(ctx, c, 'three pictures, one rule', BOX.x + 12, BOX.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    const colW = (BOX.w - 48) / 3;
    const capY = BOX.y + 214;
    const pY = BOX.y + 44, pH = 150;
    // 1. the round trip: two bars that fill to four fifths of each other
    const x0 = BOX.x + 12;
    [['into the cell', 100, c.s1], ['to the house', 80, c.s3]].forEach(([lab, val, col], i) => {
      const by = pY + 24 + i * 76;
      pill(ctx, c, lab, x0 + colW / 2, by, { bg: col, size: 14 });
      rr(ctx, x0 + 6, by + 26, colW - 12, 22, 11);
      ctx.fillStyle = c.raised;
      ctx.fill();
      const k = (val / 100) * m.bars;
      if (k > 0.02) {
        rr(ctx, x0 + 6, by + 22, Math.max(12, (colW - 12) * k), 22, 11);
        ctx.fillStyle = col;
        ctx.fill();
      }
    });
    // 2. the stairs, with the marble
    const x1 = x0 + colW + 12;
    const yAt = drawStairs(ctx, c, x1 + 6, x1 + colW - 6, pY + 50, pY + pH, 5);
    const u = m.marble < 0.55 ? m.marble / 0.55 : 1 - ((m.marble - 0.55) / 0.45) * 0.8;
    const mx = x1 + 6 + u * (colW - 12);
    drawMarble(ctx, c, mx, yAt(mx) - 12, 12, c.s2, { face: true, shadowY: yAt(x1 + 6) + 2 });
    // 3. the gate
    const x2 = x1 + colW + 12;
    drawGate(ctx, c, { x: x2, y: pY, w: colW, h: pH }, { rust: m.rust, t, title: null, bars: 5 });
    pill(ctx, c, '5 in, 4 out', x0 + colW / 2, capY, { bg: c.good, size: 14 });
    pill(ctx, c, 'a fall, stored', x1 + colW / 2, capY, { bg: c.accent, size: 14 });
    pill(ctx, c, 'rust, a slow leak', x2 + colW / 2, capY, { bg: c.s6, size: 14 });
    const q = this._ageNails >= 0 ? popAt(this._ageNails, 0.2) : null;
    if (q) {
      pill(ctx, c, 'pushing a redox uphill costs more than it returns', BOX.x + BOX.w / 2, BOX.y + 262,
        { bg: c.accent, size: 15, ...q });
      pill(ctx, c, 'corrosion is a battery nobody built', BOX.x + BOX.w / 2, BOX.y + 346,
        { bg: c.s6, size: 15, ...popAt(this._ageNails, 0.4) });
      pill(ctx, c, 'every stored fall costs more to store', BOX.x + BOX.w / 2, BOX.y + 396,
        { bg: c.warning, size: 15, ...popAt(this._ageNails, 0.8) });
    } else {
      pill(ctx, c, 'run it again', BOX.x + BOX.w / 2, BOX.y + 262,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // -- the rail of labels ---------------------------------------------------------

  _rail(ctx, c, t) {
    const s = this.stage;
    // Pushed uphill the plates trade places: the charger pulls electrons off
    // the lead dioxide plate and pushes them back into the lead plate.
    const up = this._down.dir < 0;
    const rows = s === S_DOWN ? [
      ['the giver', up ? c.s3 : c.s5, up ? 'pulled off here' : 'they leave here'],
      ['the taker', up ? c.s5 : c.s3, up ? 'pushed back in' : 'they arrive here'],
      ['the wire', up ? c.accent : c.warning, 'through the fridge'],
      ['the mains', c.accent, 'a bigger push'],
    ] : s === S_FOURTH ? [
      ['into the cell', c.s1, '100 Wh'],
      ['to the house', c.s3, '80 Wh'],
      ['lost as heat', c.flame, '20 Wh'],
      ['a lead cell', c.labelMuted, 'four fifths'],
    ] : s === S_STORED ? [
      ['carried up', c.accent, 'at noon'],
      ['rolled down', c.warning, 'at the cut'],
      ['back 4 of 5', c.good, 'one step is heat'],
    ] : s === S_GATE ? [
      ['iron gives', c.s5, 'the electrons go'],
      ['water carries', c.s7, 'the ions cross'],
      ['oxygen takes', c.s3, 'they end there'],
      ['rust', c.s6, 'what is left'],
    ] : [
      ['uphill', c.warning, 'costs more'],
      ['heat', c.flame, 'the difference'],
      ['rust', c.s6, 'nobody built it'],
    ];
    drawRail(ctx, c, LAY.rail, 'the labels', rows);
  }
}
