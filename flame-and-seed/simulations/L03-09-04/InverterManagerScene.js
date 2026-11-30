/**
 * InverterManagerScene - blk-l03-09-04-s02 (observe). Ajji's inverter, its
 * lead-acid cell and the house it carries, run through one day with three power
 * cuts; then a solar panel, fifty full cycles, and the gate panel.
 *
 * Beats (splitSteps counts 6):
 *   0 Lens    - the battery is a level gauge, the cell below is a cut-away, a
 *               whole day in 12 s, and the numbers are scaled.
 *   1 The job - the day's ribbon with its three cut bands, the house lit, the
 *               job card. Nothing moves until the learner runs the day.
 *   2 A day   - the mains fills the cell, a cut empties it, three times. Every
 *               phase end writes a row: energy in, energy out.
 *   3 The sun - the same day with the panel on. The sun covers the two cuts in
 *               daylight; the evening cut still comes out of the battery.
 *   4 Fifty   - fifty full cycles in 8 s, and the capacity bar on a 90-100 Ah
 *               scale, so the four points that go are a bar you can read.
 *   5 The gate- the panel swings open on a rusty iron gate: a year of damp air
 *               in 6 s, iron giving electrons and rust taking its place.
 *
 * Canvas: the level falls, the sun crosses, electrons run down the wires, rust
 * creeps up the bars - all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, rr, pill, popAt, mix, alpha, darken } from '../shared/StoryKit.js';
import {
  Inverter, LAY, BENCH_Y, WIRES, DAY, DAY_S, CYCLE_N, GATE_S, GATE_WEAR,
  LOADS, CELL_WH, CELL_AH, ROUND_TRIP, sunW, clock, whStr,
  drawDayStrip, drawInverter, drawCell, drawHouse, drawMains, drawPanel,
  drawCycleRig, drawGate, drawCorrosion, drawRecord, drawEnergyBars, drawWire, Electrons,
} from './InverterKit.js';

const S_LENS = 0, S_JOB = 1, S_DAY = 2, S_SOLAR = 3, S_CYCLES = 4, S_GATE = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_JOB, dwellMs: null }],
  [{ idx: S_DAY, dwellMs: null }],
  [{ idx: S_SOLAR, dwellMs: null }],
  [{ idx: S_CYCLES, dwellMs: null }],
  [{ idx: S_GATE, dwellMs: null }],
];

export class InverterManagerScene extends StoryScene {
  static CONTINUOUS = false;             // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Ajji\'s inverter runs the fridge and one lamp through a day with three power cuts. The mains charges the ' +
    'battery and during a cut the battery carries the house, so more energy goes in than ever comes back out, ' +
    'about four fifths. Adding a solar panel lets the sun cover both cuts in daylight; the evening cut still ' +
    'comes out of the battery. Fifty full cycles leave the capacity a little under what it was, and it never ' +
    'comes back. The gate panel shows iron in damp air handing electrons to oxygen, slowly, and turning to rust.';

  static CONTROLS = [
    { type: 'select', id: 'load', label: 'House load:', options: [
      { value: 'fridge-light', label: 'fridge + light' },
      { value: 'plus-fan', label: 'fridge + light + fan' },
      { value: 'all-on', label: 'fridge, light, fan, TV' },
    ] },
    { type: 'button', id: 'soloff', label: 'Solar panel: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'solon', label: 'Solar panel: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the day' },
    { type: 'button', id: 'cycles', label: 'Fifty cycles' },
    { type: 'button', id: 'gate', label: 'Open the gate panel' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new Inverter(7);
    this._elec = new Electrons(7, 4);
    this._log = [];
    this._lastIn = 0;
    this._lastOut = 0;
    this._lastCarried = 0;
    this._ageVerdict = -1;
    this._ageCycle = -1;
    this._ageGate = -1;
    this._gate = { open: 0, rust: 0, running: false };
    this._won = false;
    this.mode = 'soloff';
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
        g.fillStyle = mix(c.water, c.bgSurface, 0.35); g.fill();
        g.strokeStyle = c.stroke; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x, y + 11); g.stroke();
      }, text: 'the battery is a level gauge', sub: 'a real cell has no gauge' },
      { icon: (g, x, y) => {
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          g.rect(x - 13 + i * 10, y - 11, 6, 22);
          g.fillStyle = i % 2 ? darken(c.wood, 0.5) : c.labelMuted;
          g.fill();
        }
      }, text: 'the cell beside it is opened up', sub: 'lead and lead dioxide go white' },
      { icon: (g, x, y) => lensClock(g, c, x, y), text: 'a whole day in 12 s', sub: 'an hour of a cut in 0.75 s' },
      { icon: (g, x, y) => {
        g.beginPath();
        g.moveTo(x - 8, y - 14); g.lineTo(x + 8, y - 14); g.lineTo(x + 8, y + 14); g.lineTo(x - 8, y + 14);
        g.closePath();
        g.fillStyle = c.accent; g.fill();
        g.beginPath(); g.rect(x - 5, y - 3, 10, 14);
        g.fillStyle = c.bgDeep; g.fill();
        g.beginPath(); g.moveTo(x - 8, y - 8); g.lineTo(x + 8, y - 8);
        g.strokeStyle = c.bgDeep; g.lineWidth = 2.5; g.lineCap = 'round'; g.stroke();
      }, text: 'the numbers are scaled', sub: 'a 1200 Wh cell, a 70 W house' },
    ];
  }

  enter(stage) {
    const a = this._app;
    this._elec.reset();
    this._log = [];
    this._lastIn = 0;
    this._lastOut = 0;
    this._lastCarried = 0;
    this._ageVerdict = -1;
    this._ageCycle = -1;
    this._ageGate = -1;
    this._gate = { open: 0, rust: 0, running: false };
    this._won = false;
    a.reset();
    a.load = this._load ?? a.load;
    // the sun belongs to the solar beat: reset it everywhere else, or a beat
    // reached from that one keeps a panel the learner cannot see
    a.solar = stage === S_SOLAR;
    if (stage === S_CYCLES) a.startCycles();
    if (stage === S_DAY) a.start();
    this.mode = a.solar ? 'solon' : 'soloff';
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    const s = this.stage;
    if (s === S_LENS) return true;
    if (id === 'load') return !(s === S_JOB || s === S_DAY || s === S_SOLAR);
    if (id === 'soloff' || id === 'solon') return s !== S_SOLAR;
    if (id === 'run') return !(s === S_JOB || s === S_DAY || s === S_SOLAR);
    if (id === 'cycles') return s !== S_CYCLES;
    if (id === 'gate') return s !== S_GATE;
    return false;
  }

  isControlDisabled() { return this._app.busy; }

  getControlValue(id) { return id === 'load' ? this._app.load : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const a = this._app;
    if (id === 'load') {
      this._load = value;
      a.load = value;
      a.solar = this.mode === 'solon';
      if (!a.busy) { a.reset(); a.load = value; a.solar = this.mode === 'solon'; }
    } else if (id === 'soloff' || id === 'solon') {
      this.mode = id;
      a.reset();
      a.load = this._load ?? a.load;
      a.solar = id === 'solon';
      this._clear();
    } else if (id === 'run') {
      a.load = this._load ?? a.load;
      a.solar = this.mode === 'solon';
      a.start();
      this._clear();
    } else if (id === 'cycles') {
      a.startCycles();
      this._ageCycle = 0;
    } else if (id === 'gate') {
      this._gate.running = true;
      this._ageGate = 0;
    }
    this.requestUiUpdate?.();
  }

  _clear() {
    this._log = [];
    this._lastIn = 0;
    this._lastOut = 0;
    this._lastCarried = 0;
    this._ageVerdict = -1;
    this._won = false;
  }

  update(d) {
    const a = this._app;
    for (const k of ['_ageVerdict', '_ageCycle', '_ageGate']) {
      if (this[k] >= 0) this[k] = Math.min(9, this[k] + d);
    }
    if (this._gate.running) {
      this._gate.open = Math.min(1, this._gate.open + d / 1.1);
      this._gate.rust = Math.min(1, this._gate.rust + d / GATE_S);
      if (this._gate.rust >= 1) { this._gate.running = false; this.requestUiUpdate?.(); }
    }
    const ended = a.step(d);
    if (ended === 'cycles') this._ageCycle = 0;
    else if (ended) this._logRow(ended);
    if (a.charging) this._elec.step(d, 0.3);
    else if (a.mode === 'cut') this._elec.step(d, -0.3);
    if (a.done && this._ageVerdict < 0) {
      this._ageVerdict = 0;
      if (!this._won) {
        this._won = true;
        this.celebrate(LAY.right.x + LAY.right.w / 2, LAY.right.y + 96, 30);
      }
      this.requestUiUpdate?.();
    }
  }

  /** One row per phase that actually moved energy, so the record is a ledger. */
  _logRow(p) {
    const a = this._app;
    const inTot = a.inMains + a.inSun;
    if (p.kind === 'cut') {
      const d = a.out - this._lastOut;
      const sun = a.sunCovered - this._lastCarried;
      this._lastOut = a.out;
      this._lastCarried = a.sunCovered;
      if (sun > 1) this._log.push([`${clock(p.at)} ${p.name}`, `the sun ${whStr(sun)}`, 'good']);
      if (d < 1) return;
      this._log.push([`${clock(p.at)} ${p.name}`, `out ${whStr(d)}`, 'warn']);
    } else {
      const d = inTot - this._lastIn;
      this._lastIn = inTot;
      if (d < 1) return;
      this._log.push([`${clock(p.at)} ${p.name}`, `in ${whStr(d)}`, 'good']);
    }
  }

  busy() {
    const a = this._app;
    if (a.busy) return true;
    const g = this._gate;
    return this.stage === S_GATE && g.running;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 668, BENCH_Y);
    if (this.stage === S_LENS) {
      this._banner(ctx, c, 'a day, a cell, a house, a gate');
      return;
    }
    this._banner(ctx, c, null);
    this._bench(ctx, c, t);
    if (this.stage === S_CYCLES) this._cycles(ctx, c, t);
    else if (this.stage === S_GATE) this._gateBeat(ctx, c, t);
    else this._dayLower(ctx, c, t);
  }

  /** The top band: the day's ribbon on the day beats, a plain banner after. */
  _banner(ctx, c, plain) {
    const box = LAY.strip;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    if (plain) {
      pill(ctx, c, plain, box.x + 14, box.y + box.h / 2, { bg: c.labelMuted, size: 15, align: 'left' });
      return;
    }
    if (this.stage === S_CYCLES) {
      pill(ctx, c, 'fifty full cycles, fifty in 8 s', box.x + 14, box.y + box.h / 2, { bg: c.labelMuted, size: 15, align: 'left' });
      return;
    }
    if (this.stage === S_GATE) {
      pill(ctx, c, 'the gate panel, one year in 6 s', box.x + 14, box.y + box.h / 2, { bg: c.labelMuted, size: 15, align: 'left' });
      return;
    }
    drawDayStrip(ctx, c, box, { hour: this._app.hour, title: 'one day, 06:00 to midnight' });
  }

  _bench(ctx, c, t) {
    const a = this._app;
    const mainsOn = this.stage === S_CYCLES || this.stage === S_GATE ? false : a.phaseNow.kind === 'mains';
    drawMains(ctx, c, LAY.pylon, { on: mainsOn });
    if (a.solar) drawPanel(ctx, c, LAY.solar, { on: sunW(a.hour) > 0 });
    drawWire(ctx, c, WIRES.mains, { col: mainsOn ? c.accent : c.labelMuted });
    drawWire(ctx, c, WIRES.toCell, { col: a.charging ? c.accent : c.labelMuted });
    drawWire(ctx, c, WIRES.toHouse, { col: a.mode === 'cut' ? c.warning : c.labelMuted });
    if (a.charging) this._elec.draw(ctx, c, WIRES.toCell, { col: c.accent, r: 4 });
    if (a.mode === 'cut') this._elec.draw(ctx, c, WIRES.toHouse, { col: c.warning, r: 4 });
    drawInverter(ctx, c, LAY.inverter, {
      level: a.shown.level, pct: a.shown.pct, volts: a.shown.v, t,
      working: !a.paused && a.level > 0.02, spin: t * 5,
    });
    drawCell(ctx, c, LAY.cell, { level: a.shown.level, t, charging: a.charging });
    drawHouse(ctx, c, LAY.house, { lit: a.level > 0.02, t });
    if (a.level <= 0.02 && !a.paused) {
      pill(ctx, c, 'the house went dark', LAY.house.x + LAY.house.w / 2, LAY.house.y + 14, { bg: c.bad, size: 14 });
    }
  }

  // -- beats 1-3: the day, and what it cost -------------------------------------------

  _dayLower(ctx, c, t) {
    const a = this._app;
    if (this.stage === S_JOB) {
      drawRecord(ctx, c, LAY.log.x, LAY.log.y, LAY.log.w, 'your job today', [
        ['fridge', '55 W', 'good'],
        ['one light', '15 W', 'good'],
        ['the battery', `${CELL_WH} Wh`, null],
        ['power cuts', 'three', 'bad'],
      ], ['keep both on all day', 'warn']);
    } else if (!this._log.length) {
      drawRecord(ctx, c, LAY.log.x, LAY.log.y, LAY.log.w, 'the day so far', [
        ['the mains is on', a.shown.phase.split(' ')[0], 'good'],
      ], ['nothing has run yet', 'warn']);
    } else {
      drawRecord(ctx, c, LAY.log.x, LAY.log.y, LAY.log.w, 'your day, phase by phase',
        this._log.slice(-8), a.done ? ['the house never went out', 'good'] : null);
    }
    this._compare(ctx, c, t);
  }

  _verdict() {
    const a = this._app;
    if (a.brownedOut) return ['the house went dark', 'bad'];
    const pct = Math.round(a.ratio * 100);
    if (pct >= 78 && pct <= 86) return ['5 in, 4 out', 'good'];
    return [`${pct}% came back`, 'warn'];
  }

  _compare(ctx, c, t) {
    const a = this._app;
    const box = LAY.right;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    pill(ctx, c, 'the ledger', box.x + 12, box.y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, a.shown.phase, box.x + box.w - 12, box.y + 16, {
      bg: a.shown.phaseKind === 'cut' ? c.bad : a.shown.phaseKind === 'charge' ? c.good : c.labelMuted,
      size: 14, align: 'right',
    });
    const inW = a.shown.in, outW = a.shown.out;
    const full = Math.max(120, Math.ceil((Math.max(inW, outW) * 1.2) / 50) * 50);
    drawEnergyBars(ctx, c, box.x + 20, box.y + 28, box.w - 56, [
      { label: 'into the cell', value: inW, col: c.s1, text: a.done ? whStr(inW) : '' },
      { label: 'to the house', value: outW, col: c.s3, text: a.done ? whStr(outW) : '' },
      { label: 'lost as heat', value: a.shown.heat, col: c.flame, text: a.done ? whStr(a.shown.heat) : '' },
    ], full, { labelW: 120 });
    pill(ctx, c, LOADS[a.load].label, box.x + 14, box.y + 164, { bg: c.accent, size: 14, align: 'left' });
    if (a.solar) pill(ctx, c, `the sun carried ${whStr(a.shown.carried)}`, box.x + box.w - 14, box.y + 192, { bg: c.warning, size: 14, align: 'right' });
    const q = this._ageVerdict >= 0 ? popAt(this._ageVerdict, 0) : null;
    if (q) {
      const v = this._verdict();
      pill(ctx, c, v[0], box.x + box.w / 2, box.y + 220, {
        bg: v[1] === 'good' ? c.good : v[1] === 'bad' ? c.bad : c.warning, size: 15, ...q,
      });
    } else if (!a.busy) {
      pill(ctx, c, this.stage === S_JOB ? 'run the day' : 'turn the dial, then run',
        box.x + box.w / 2, box.y + 220, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // -- beat 4: fifty full cycles -------------------------------------------------------

  _cycles(ctx, c, t) {
    const a = this._app;
    drawCycleRig(ctx, c, LAY.right, { cycles: a.shown.cyc, ah: a.shown.ah });
    const q = this._ageCycle >= 0 && a.cyclingDone ? popAt(this._ageCycle, 0.2) : null;
    if (q) {
      pill(ctx, c, `${a.shown.ah} Ah, and no more`, LAY.right.x + LAY.right.w / 2, LAY.right.y + LAY.right.h - 20,
        { bg: c.warning, size: 15, ...q });
    }
    drawRecord(ctx, c, LAY.log.x, LAY.log.y, LAY.log.w, 'fifty full cycles', [
      ['cycles done', `${a.shown.cyc} of ${CYCLE_N}`, null],
      ['capacity now', `${a.shown.ah} Ah`, 'warn'],
      ['when it was new', `${CELL_AH} Ah`, null],
      ['round trip', `${Math.round(ROUND_TRIP * 100)}%`, 'bad'],
    ], a.cyclingDone ? ['it never comes back', 'warn'] : null);
  }

  // -- beat 5: the gate panel -------------------------------------------------------------

  _gateBeat(ctx, c, t) {
    const g = this._gate;
    const lx = LAY.log.x, ly = LAY.log.y, lw = LAY.log.w, lh = LAY.log.h;
    if (g.open < 0.03) {
      drawCard(ctx, c, lx, ly, lw, lh);
      pill(ctx, c, 'the gate panel', lx + lw / 2, ly + lh / 2, { bg: c.labelMuted, size: 15 });
    } else {
      ctx.save();
      rr(ctx, lx, ly, lw, lh, 11);
      ctx.clip();
      drawGate(ctx, c, { x: lx + 6, y: ly + 6, w: lw - 12, h: lh - 12 }, { rust: g.rust * 0.8, t });
      // The panel door, sliding off its track to the left as it opens.
      const door = lw;
      const dx = lx - g.open * (door + 6);
      rr(ctx, dx + 4, ly + 4, door, lh - 8, 11);
      ctx.fillStyle = darken(mix(c.wood, c.bgSurface, 0.55), 0.3);
      ctx.fill();
      rr(ctx, dx, ly, door, lh - 4, 11);
      ctx.fillStyle = mix(c.wood, c.bgSurface, 0.55);
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.9);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(dx + 22, ly + lh / 2, 7, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.wood, 0.2);
      ctx.fill();
      ctx.restore();
    }
    drawCorrosion(ctx, c, LAY.right, { key: 'damp', rust: g.rust, t });
    pill(ctx, c, `rust: ${(GATE_WEAR.damp * g.rust).toFixed(2)} mm`,
      LAY.right.x + LAY.right.w - 14, LAY.right.y + 16, { bg: c.s6, size: 15, align: 'right' });
    if (this._ageGate >= 0 && g.rust >= 1 && !this._won) {
      this._won = true;
      this.celebrate(LAY.right.x + LAY.right.w / 2, LAY.right.y + 90, 26);
      this.requestUiUpdate?.();
    }
    if (!g.running && g.open < 0.03) {
      pill(ctx, c, 'open the gate panel', lx + lw / 2, ly + lh - 20, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}

function lensClock(g, c, x, y) {
  g.beginPath();
  g.arc(x, y, 14, 0, Math.PI * 2);
  g.fillStyle = c.s2;
  g.fill();
  g.strokeStyle = c.bgDeep;
  g.lineWidth = 3;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + 7, y - 5);
  g.moveTo(x, y);
  g.lineTo(x - 4, y - 8);
  g.stroke();
}
