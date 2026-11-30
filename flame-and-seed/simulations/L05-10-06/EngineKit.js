/**
 * EngineKit - the L05-10-06 family (SteamEngineScene, "Ledger duel V").
 *
 * Two machines on one bench, judged by one ledger: Ajji's toy steam engine at
 * real size on the left, and the cell beside it - the staircase and turbine of
 * V.6 and V.7, drawn a hundred million times too big - on the right. The four
 * readouts are the same for both (fuel in, work out, heat out, and what the work
 * is spent on), so the ledger is a two-column card with one row per readout and
 * a catch bar under each column.
 *
 * The model, in fuel units. Both are given the same 100, so the fraction caught
 * is directly comparable:
 *   toy engine   work 5, heat 95   (the slide's "about a twentieth caught")
 *   cell         work 33, heat 67   (the slide's "about a third caught")
 *   a week later the engine is low on fuel; the cell made its own, so it still has 100
 *
 * Time is compressed, and says so on the Lens card: an hour is HOUR_S seconds on
 * screen, a week is WEEK_S, a refill POUR_S.
 *
 * Not a scene: no scene class here, only the Machine model and the drawing. The
 * course look comes from ../shared/StoryKit.js, the coins from shared/HillKit.js
 * and Kabir from shared/CastKit.js.
 */
import {
  mix, lighten, darken, alpha, rr, ellipse, blob, font, pill, drawCard, drawFlame,
} from '../shared/StoryKit.js';
import { drawCoin } from '../shared/HillKit.js';
import { drawKabir } from '../shared/CastKit.js';

export { drawCoin, drawKabir };

const TAU = Math.PI * 2;

// -- The model numbers ---------------------------------------------------------

export const FUEL = 100;             // units of fuel given to each machine
export const ENGINE_WORK = 5;         // the slide's "about a twentieth caught as work"
export const CELL_WORK = 33;          // the slide's "about a third caught as coins"
export const HOUR_S = 8;              // one hour on screen, seconds
export const WEEK_S = 10;             // one week on screen, seconds
export const WEEK_SPEND = 0.7;        // a week burns seven tenths of the tank, not
                                      // all of it: the engine is left low, so beat 3
                                      // still has fuel for the learner to take away
export const POUR_S = 6;              // a refilled engine, seconds
export const REFILL_S = 3.4;          // the cell filling its own tank, seconds
export const SPIN_UP = 0.9;           // a wheel takes this long to reach full speed
export const COAST_S = 2.2;           // and this long to stop when the fuel goes
export const COUNT_HOLD = 0.8;        // the readouts sit at their dashes this long
export const COUNT_EVERY = 0.32;      // and then move at this rate, so no two
                                      // different numbers share one sampled frame
export const BIG = String.fromCharCode(0xd7);   // the multiplication sign

/** The ledger rows for the hour beat, and the two for the week beat. */
export const ROWS_HOUR = ['fuel in', 'work out', 'heat out', 'spent on'];
export const ROWS_WEEK = ['fuel left', 'condition', 'caught', 'spent on'];
export const SPENT_ENGINE = 'a flywheel';
export const SPENT_CELL = 'pumps, parts, copies, fuel';
export const COND_ENGINE = 'worn a little';
export const COND_CELL = 'new parts, copies';
export const COND_ENGINE_OUT = 'waiting to be filled';

export const work0 = (kind) => (kind === 'cell' ? CELL_WORK : ENGINE_WORK);
export const heat0 = (kind) => (kind === 'cell' ? FUEL - CELL_WORK : FUEL - ENGINE_WORK);

/**
 * "1 in 20" and "1 in 3": the fraction the slide asks the learner to compare.
 * The engine catches 5 of 100, the cell 33 of 100 - the slide's "about a
 * twentieth" and "about a third" - so these are the labels, not a reduction.
 */
export const FRACTION = { engine: '1 in 20', cell: '1 in 3' };
export function fractionLabel(kind) { return FRACTION[kind]; }

// -- Layout --------------------------------------------------------------------

export const PANEL = { w: 320, h: 236, y: 50 };
export const LEFT = { x: 16, y: PANEL.y, w: PANEL.w, h: PANEL.h };
export const RIGHT = { x: 344, y: PANEL.y, w: PANEL.w, h: PANEL.h };
export const LEDGER = { x: 16, y: 292, w: 648, h: 194 };
export const HEAD_Y = 318;            // the column heads
export const ROW_Y0 = 346;            // the first readout row
export const ROW_H = 31;
export const LABEL_X = 30;
export const COL_X = { engine: 150, cell: 402 };
export const BAR_Y = 464;             // the two catch bars, one under each column
export const COL_W = 236;

// -- One machine ---------------------------------------------------------------

/**
 * A toy engine or a cell. Both burn the same 100 units and hand back the same
 * two totals; only the split, and what the work pays for, differ.
 * kind: 'engine' | 'cell'
 *
 * phase: idle | run | coast | refill | out
 */
export class Machine {
  constructor(kind) {
    this.kind = kind;
    this.reset();
  }

  reset() {
    this.fuel = FUEL;        // units left in the tank
    this.fuel0 = FUEL;       // what the run now starting found in it
    this.spend = 1;          // how much of that this run gets through
    this.in = 0;             // units of fuel taken in so far
    this.work = 0;           // units caught as work
    this.heat = 0;           // units that left as heat
    this.spin = 0;           // wheel angle, radians
    this.rate = 0;           // 0..1, how fast the wheels are turning
    this.landed = 0;         // coins the cell has put down (the tray counts these)
    this.made = 0;           // units the cell made for itself
    this.drain = false;      // does this run spend the tank?
    this.phase = 'idle';
    this.t = 0;              // seconds inside this phase
    this.len = HOUR_S;
    this.making = false;     // the sunbeam is down
    this.coins = [];         // coins in flight
    this.mood = 'ok';
  }

  get busy() { return this.phase === 'run' || this.phase === 'coast' || this.phase === 'refill'; }
  get running() { return this.phase === 'run'; }
  get out() { return this.phase === 'out'; }
  get turned() { return this.rate > 0.02; }

  /**
   * Burn. s seconds of screen time. o.drain spends the tank as it goes (the
   * week); o.spend is how much of it this run gets through, so the rest is
   * what the learner finds still in the tank; o.refill means the machine makes
   * its own fuel while it burns.
   */
  run(s = HOUR_S, o = {}) {
    if (this.busy) return false;
    this.phase = 'run';
    this.t = 0;
    this.len = s;
    this.drain = !!o.drain;
    this.spend = o.spend == null ? 1 : o.spend;
    this.fuel0 = this.fuel;      // this run spends what it found, never the last run's total
    this.making = !!o.refill;
    this.mood = this.making ? 'happy' : 'work';
    return true;
  }

  /** Take the fuel away: the wheels coast down, then the machine is out. */
  empty() {
    if (!this.fuel || this.out) return false;
    this.fuel = 0;
    this.making = false;
    this.drain = false;
    this.phase = 'coast';
    this.t = 0;
    this.mood = 'sad';
    return true;
  }

  /** A person pours the tank back up. The engine only. */
  pour() {
    if (this.kind !== 'engine' || this.busy || this.fuel >= FUEL - 0.01) return false;
    this.fuel = FUEL;
    this.fuel0 = FUEL;         // and this run gets the whole tank again
    this.spend = 1;
    this.phase = 'run';
    this.t = 0;
    this.len = POUR_S;
    this.drain = true;
    this.making = false;
    this.mood = 'work';
    return true;
  }

  /** The cell fills its own tank: the sunbeam comes down while the wheels turn. */
  selfFeed() {
    if (this.kind !== 'cell' || this.busy || this.fuel >= FUEL - 0.01) return false;
    this.fuel = 0;
    this.phase = 'refill';
    this.t = 0;
    this.drain = false;
    this.making = true;
    this.mood = 'happy';
    return true;
  }

  step(d) {
    for (const q of this.coins) {
      q.t += d;
      q.u = Math.min(1, q.t / 0.55);
    }
    if (this.coins.length) {
      const before = this.coins.length;
      this.coins = this.coins.filter((q) => q.u < 1);
      this.landed += before - this.coins.length;
    }
    this.spin += d * this.rate * (this.kind === 'cell' ? 3.1 : 5.2);

    if (this.phase === 'run') {
      this.t += d;
      const u = Math.min(1, this.t / this.len);
      this.rate = Math.min(1, this.t / SPIN_UP);      // a short lead-in, never a jump
      const want = FUEL * u;
      if (want > this.in) {
        this.in = want;
        this.work = (this.in * work0(this.kind)) / FUEL;
        this.heat = (this.in * heat0(this.kind)) / FUEL;
        if (this.kind === 'cell') this._mint(d);
      }
      if (this.drain) {
        // the tank is what this run is spending, and it spends it across its own
        // length: a run that finds a part-full tank drains that tank, not the
        // total of every run before it. A cell that is making its own fuel keeps
        // up with what it burns and never falls
        if (this.making) this.fuel = Math.min(FUEL, this.fuel + (FUEL / (0.6 * this.len)) * d);
        else this.fuel = Math.max(0, this.fuel0 * (1 - u * this.spend));
      }
      if (this.making) this.made += d * (FUEL / (0.6 * this.len));
      if (u >= 1) { this.phase = 'coast'; this.t = 0; this.making = false; return 'landed'; }
      return '';
    }
    if (this.phase === 'refill') {
      this.t += d;
      this.rate = Math.min(1, this.t / SPIN_UP);
      this.made += (FUEL / REFILL_S) * d;
      this.fuel = Math.min(FUEL, this.fuel + (FUEL / REFILL_S) * d);
      if (this.fuel >= FUEL - 0.01) {
        this.made = FUEL;
        this.phase = 'coast';
        this.t = 0;
        this.making = false;
        return 'made';
      }
      return '';
    }
    if (this.phase === 'coast') {
      this.t += d;
      this.rate = Math.max(0, 1 - this.t / COAST_S);
      if (this.t >= COAST_S) {
        this.rate = 0;
        this.making = false;
        this.phase = this.fuel > 0.5 ? 'idle' : 'out';
        this.mood = this.phase === 'out' ? 'sad' : 'ok';
        return this.phase === 'out' ? 'stopped' : 'rested';
      }
      return '';
    }
    return '';
  }

  /** The cell drops a coin for each coin's worth of work it has caught. */
  _mint(d) {
    this._mintT = (this._mintT || 0) + d;
    if (this._mintT < 0.34 || this.coins.length > 2) return;   // a short queue, never a pile
    this._mintT = 0;
    this.coins.push({ u: 0, t: 0, i: this.landed + this.coins.length });
  }
}

// -- The toy steam engine ------------------------------------------------------

/** Where the engine's own parts stand inside its panel, in panel coordinates. */
export const ENG = { bx: 92, by: 178, wx: 246, wy: 144, rw: 52 };

/**
 * The toy engine: a spirit burner, a copper boiler with a glass eye, a steam
 * vent, a piston rod, a flywheel, and a load on the axle so the work has
 * somewhere to go. m.rate turns everything; nothing here depends on wall time.
 */
export function drawToyEngine(ctx, c, m, t, o = {}) {
  const x0 = o.x0 ?? LEFT.x, y0 = o.y0 ?? LEFT.y;
  const bx = x0 + ENG.bx, by = y0 + ENG.by;
  const wx = x0 + ENG.wx, wy = y0 + ENG.wy, rw = ENG.rw;
  const rate = m.rate;
  const col = mix(c.wood, c.flame, rate > 0.02 ? 0.36 : 0.2);

  // the base plate it stands on
  rr(ctx, x0 + 16, by + 14, 288, 13, 6);
  ctx.fillStyle = darken(c.wood, 0.55);
  ctx.fill();
  rr(ctx, x0 + 12, by + 10, 288, 13, 6);
  ctx.fillStyle = mix(c.wood, c.bgSurface, 0.5);
  ctx.fill();

  // the burner: a squat brass drum with a wick, right under the boiler
  rr(ctx, bx - 30, by - 8, 60, 16, 7);
  ctx.fillStyle = darken(c.s2, 0.55);
  ctx.fill();
  rr(ctx, bx - 32, by - 11, 60, 16, 7);
  ctx.fillStyle = mix(c.s2, c.bgSurface, 0.2);
  ctx.fill();
  ellipse(ctx, bx - 2, by - 11, 30, 8);
  ctx.fillStyle = lighten(c.s2, 0.35);
  ctx.fill();
  ellipse(ctx, bx - 2, by - 9, 12, 3.4, 0);
  ctx.fillStyle = mix(c.waste, c.bgDeep, 0.45);
  ctx.fill();
  ctx.strokeStyle = darken(c.waste, 0.25);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx - 2, by - 9);
  ctx.lineTo(bx - 1, by - 18);
  ctx.stroke();
  if (rate > 0.02) drawFlame(ctx, c, bx - 1, by - 19, 1.0, t);

  // the boiler: a copper drum lying on its side, with a glass eye in the end
  const bw = 122, bh = 62;
  const top = by - bh - 14;
  rr(ctx, bx - bw / 2, top + 4, bw, bh, 20);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, bx - bw / 2, top, bw, bh, 20);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, bx - 32, top - 5, 16, 6, -0.35);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  // two brass bands and their rivets, the way a little boiler is made
  for (const dx of [-44, 6]) {
    rr(ctx, bx + dx, top + 3, 9, bh - 6, 4);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    rr(ctx, bx + dx - 1, top + 2, 8, bh - 6, 4);
    ctx.fillStyle = lighten(col, 0.32);
    ctx.fill();
    for (const dy of [10, bh - 20]) {
      ctx.beginPath();
      ctx.arc(bx + dx + 3, top + dy, 2.2, 0, TAU);
      ctx.fillStyle = darken(col, 0.45);
      ctx.fill();
    }
  }
  // the pressure gauge, Ajji's kind of prop
  const gx = bx - 34, gy = top + 14;
  ctx.beginPath();
  ctx.arc(gx, gy + 3, 11, 0, TAU);
  ctx.fillStyle = darken(c.raised, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(gx, gy, 11, 0, TAU);
  ctx.fillStyle = mix(c.raised, c.bgSurface, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  const na = -2.2 + rate * 2.4;
  ctx.lineTo(gx + Math.cos(na) * 7, gy + Math.sin(na) * 7);
  ctx.strokeStyle = rate > 0.02 ? c.bad : c.labelMuted;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the steam dome on top of the drum
  rr(ctx, bx + 8, top - 16, 34, 18, 8);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  rr(ctx, bx + 6, top - 18, 34, 18, 8);
  ctx.fillStyle = lighten(col, 0.16);
  ctx.fill();
  const ex = bx + 14, ey = top + bh / 2, er = 19;
  ctx.beginPath();
  ctx.arc(ex, ey, er, 0, TAU);
  ctx.fillStyle = darken(c.glass, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ex, ey, er - 3, 0, TAU);
  ctx.fillStyle = mix(c.glass, c.bgSurface, rate > 0.02 ? 0.45 : 0.72);
  ctx.fill();
  if (rate > 0.02) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(ex, ey, er - 4, 0, TAU);
    ctx.clip();
    for (let k = 0; k < 4; k++) {
      const u = (t * 1.4 + k / 4) % 1;
      ctx.beginPath();
      ctx.arc(ex - 9 + k * 6, ey + 8 - u * 14, 3 + k * 0.4, 0, TAU);
      ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.85 * (1 - u));
      ctx.fill();
    }
    ctx.restore();
  }
  engineFace(ctx, c, ex, ey, m.mood, t, rate);

  // the steam vent, puffing only while the burner is lit
  if (rate > 0.02) {
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.8 + k / 3) % 1;
      const sy = top - 26 - u * 30;
      ctx.beginPath();
      ctx.arc(bx + 23 + Math.sin(u * 6 + k) * 6, sy, 4 + u * 11, 0, TAU);
      ctx.fillStyle = alpha(lighten(c.glass, 0.45), 0.5 * (1 - u));
      ctx.fill();
    }
  }

  // the piston rod, sliding with the wheel
  const slide = Math.cos(m.spin) * 12;
  ctx.beginPath();
  ctx.moveTo(bx + bw / 2 - 6, top + bh / 2);
  ctx.lineTo(wx - 8 + slide, wy - 4);
  ctx.strokeStyle = darken(mix(c.s7, c.bgSurface, 0.25), 0.3);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();

  flywheel(ctx, c, wx, wy, rw, m.spin, rate);

  // the load: the caught work leaves the engine as a weight going up and down
  const lift = Math.max(0, Math.sin(m.spin)) * 15;
  const lx = wx + rw - 20;
  ctx.beginPath();
  ctx.moveTo(wx + 4, wy - 34);
  ctx.lineTo(lx, wy - 34);
  ctx.strokeStyle = mix(c.stroke, c.bgSurface, 0.25);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lx, wy - 34);
  ctx.lineTo(lx, wy - 12 + lift);
  ctx.strokeStyle = darken(c.labelMuted, 0.2);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  rr(ctx, lx - 14, wy - 12 + lift, 28, 19, 5);
  ctx.fillStyle = darken(c.s5, 0.4);
  ctx.fill();
  rr(ctx, lx - 16, wy - 14 + lift, 28, 19, 5);
  ctx.fillStyle = rate > 0.02 ? c.s5 : mix(c.s5, c.bgSurface, 0.55);
  ctx.fill();
  ellipse(ctx, lx - 4, wy - 8 + lift, 5, 2.4, -0.4);
  ctx.fillStyle = lighten(rate > 0.02 ? c.s5 : c.s5, 0.4);
  ctx.fill();
}

/** The face in the boiler's glass eye. */
function engineFace(ctx, c, x, y, mood, t, rate) {
  const ink = darken(c.glass, 0.62);
  const blink = Math.sin(t * 1.1) > 0.94 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * 7, y - 4, 2.6, 4 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink;
  if (mood === 'sad') ctx.arc(x, y + 14, 7, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (mood === 'work' || mood === 'happy') ctx.arc(x, y + 3, 7, 0.14 * Math.PI, 0.86 * Math.PI);
  else ctx.arc(x, y + 8, 7, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();
  if (rate > 0.02) {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * 12, y + 4, 4, 2.4, s * 0.4);
      ctx.fillStyle = alpha(lighten(c.flame, 0.3), 0.5);
      ctx.fill();
    }
  }
}

/** A spoked wheel. Still when rate is 0; nothing about it depends on wall time. */
export function flywheel(ctx, c, x, y, r, ang, rate) {
  const col = rate > 0.02 ? c.s8 : mix(c.s8, c.bgSurface, 0.18);
  const hole = mix(c.bgDeep, col, 0.18);
  ctx.beginPath();
  ctx.arc(x, y + 5, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.55);
  ctx.fill();
  // the rim
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.1, y - r * 0.1, r - 6, 0, TAU);
  ctx.fillStyle = hole;
  ctx.fill();
  // the spokes, turning with the wheel
  for (let k = 0; k < 5; k++) {
    const a = ang + (k * TAU) / 5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.strokeStyle = darken(col, 0.3);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // the hub
  ctx.beginPath();
  ctx.arc(x, y + 3, 11, 0, TAU);
  ctx.fillStyle = darken(col, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, TAU);
  ctx.fillStyle = lighten(col, 0.18);
  ctx.fill();
  ellipse(ctx, x - 4, y - 4, 4.5, 2.6, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
}

// -- The cell ------------------------------------------------------------------

/** Where the cell's own parts stand inside its panel, in panel coordinates. */
export const CEL = { cx: 142, cy: 112, rx: 112, ry: 74, st: { x: 40, y: 120, sw: 36, sd: 24 },
  turb: { x: 206, y: 74 }, tray: { x: 150, y: 130, w: 76, h: 30 } };

/**
 * The cell, a hundred million times too big, and the thing inside it is the
 * V.6 staircase with the V.7 turbine at the end of it: three steps, a wheel on
 * each, the turbine on its stalk, and a tray the coins drop into. When it makes
 * its own fuel a sunbeam comes down and air dots drift in.
 */
export function drawCellMachine(ctx, c, m, t, o = {}) {
  const x0 = o.x0 ?? RIGHT.x, y0 = o.y0 ?? RIGHT.y;
  const cx = x0 + CEL.cx, cy = y0 + CEL.cy, rx = CEL.rx, ry = CEL.ry;
  const st = { x0: x0 + CEL.st.x, y0: y0 + CEL.st.y, sw: CEL.st.sw, sd: CEL.st.sd };

  // the cell's own body: a cushion, a soft blob, a membrane rim and a highlight
  blob(ctx, cx, cy + 7, rx, ry, 9, 0.05, t * 0.4);
  ctx.fillStyle = darken(c.s3, 0.62);
  ctx.fill();
  blob(ctx, cx, cy, rx, ry, 9, 0.05, t * 0.4);
  ctx.fillStyle = mix(c.bgSurface, c.s3, 0.3);
  ctx.fill();
  // a few slow motes in the cytoplasm
  for (let k = 0; k < 6; k++) {
    const a = t * 0.25 + k * 1.9;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a * 1.3) * rx * 0.72, cy + Math.sin(a) * ry * 0.7, 3 + (k % 2), 0, TAU);
    ctx.fillStyle = alpha(lighten(c.s3, 0.4), 0.4);
    ctx.fill();
  }

  // the staircase, the way Book V.6 drew it: a rock ramp, a green step line
  const steps = () => {
    ctx.beginPath();
    ctx.moveTo(st.x0, st.y0);
    for (let i = 0; i < 3; i++) {
      ctx.lineTo(st.x0 + (i + 1) * st.sw, st.y0 - i * st.sd);
      ctx.lineTo(st.x0 + (i + 1) * st.sw, st.y0 + 16 - i * st.sd);
    }
    ctx.lineTo(st.x0 + 3 * st.sw, st.y0 + 20);
    ctx.lineTo(st.x0 - 6, st.y0 + 20);
    ctx.closePath();
  };
  steps();
  ctx.fillStyle = mix(c.waste, c.bgDeep, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(st.x0, st.y0);
  for (let i = 0; i < 3; i++) {
    ctx.lineTo(st.x0 + (i + 1) * st.sw, st.y0 - i * st.sd);
    ctx.lineTo(st.x0 + (i + 1) * st.sw, st.y0 + 16 - i * st.sd);
  }
  ctx.strokeStyle = c.s3;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const on = m.rate > 0.02 && i < Math.round(m.rate * 3);
    stairWheel(ctx, c, st.x0 + (i + 0.5) * st.sw, st.y0 - i * st.sd - 11,
      11, on ? m.spin * (i % 2 ? -1 : 1) : 0, on);
  }
  // the drop, still falling down the steps
  if (m.rate > 0.3) {
    const v = ((t * 0.85) % 1) * 3;
    const i = Math.min(2, Math.floor(v));
    const f = v - i;
    const across = f < 0.66 ? f / 0.66 : 1;         // along the tread, then down it
    const down = f < 0.66 ? 0 : (f - 0.66) / 0.34;
    const px = st.x0 + (i + across) * st.sw;
    const py = st.y0 - i * st.sd - 26 + down * st.sd;
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, TAU);
    ctx.fillStyle = alpha(c.warning, 0.25);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, TAU);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }

  // the turbine: the big three-armed wheel on its stalk, and the air it is given
  const tx = x0 + CEL.turb.x, ty = y0 + CEL.turb.y;
  ctx.beginPath();
  ctx.moveTo(tx, ty - 19);
  ctx.lineTo(tx, ty - 30);
  ctx.strokeStyle = mix(c.s4, c.bgSurface, 0.25);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  turbineWheel(ctx, c, tx, ty, 18, m.rate > 0.02 ? m.spin * 1.5 : 0, m.rate > 0.02);
  if (m.rate > 0.02) {
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.7 + k / 3) % 1;
      ctx.beginPath();
      ctx.arc(tx + 22 + u * 24, ty - 20 + Math.sin(u * 7) * 7, 3.4, 0, TAU);
      ctx.fillStyle = alpha(c.s1, 0.75 * (1 - u));
      ctx.fill();
    }
  }

  // the tray the coins drop into
  const tray = { x: x0 + CEL.tray.x, y: y0 + CEL.tray.y, w: CEL.tray.w, h: CEL.tray.h };
  ctx.beginPath();
  ctx.moveTo(tray.x - 5, tray.y - 11);
  ctx.lineTo(tray.x + tray.w + 5, tray.y - 11);
  ctx.lineTo(tray.x + tray.w + 2, tray.y + 1);
  ctx.lineTo(tray.x - 2, tray.y + 1);
  ctx.closePath();
  ctx.fillStyle = mix(c.wood, c.bgSurface, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(tray.x, tray.y);
  ctx.lineTo(tray.x + tray.w, tray.y);
  ctx.lineTo(tray.x + tray.w - 8, tray.y + tray.h);
  ctx.lineTo(tray.x + 8, tray.y + tray.h);
  ctx.closePath();
  ctx.fillStyle = darken(c.wood, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(tray.x, tray.y - 3);
  ctx.lineTo(tray.x + tray.w, tray.y - 3);
  ctx.lineTo(tray.x + tray.w - 8, tray.y + tray.h - 3);
  ctx.lineTo(tray.x + 8, tray.y + tray.h - 3);
  ctx.closePath();
  ctx.fillStyle = mix(c.wood, c.bgSurface, 0.5);
  ctx.fill();
  for (let i = 0; i < m.landed && i < 9; i++) {
    drawCoin(ctx, c, tray.x + 18 + (i % 3) * 24, tray.y + tray.h - 11 - Math.floor(i / 3) * 10, 9);
  }
  // coins in flight ride smaller than the ones at rest, so a flying mark can
  // never be paired with a stale mark of its own
  for (const q of m.coins) {
    const u = q.u;
    const px = tray.x + tray.w / 2 + ((q.i % 3) - 1) * 16 * (1 - u);
    const py = tray.y - 30 - 16 * Math.sin(u * Math.PI) - u * 6;
    drawCoin(ctx, c, px, py, 9 * (1 - 0.34 * u));
  }

  if (m.making) sunbeam(ctx, c, cx, cy, t);
  cellFace(ctx, c, cx - rx * 0.61, cy - ry * 0.6, m.mood, t, m.rate);

  // the membrane, over the parts, so the whole thing reads as one cell
  blob(ctx, cx, cy, rx, ry, 9, 0.05, t * 0.4);
  ctx.strokeStyle = mix(c.s3, c.bgSurface, 0.05);
  ctx.lineWidth = 4;
  ctx.stroke();
  blob(ctx, cx, cy - 4, rx - 9, ry - 8, 9, 0.06, t * 0.4 + 1);
  ctx.strokeStyle = alpha(lighten(c.s3, 0.5), 0.4);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ellipse(ctx, cx - rx * 0.44, cy - ry * 0.5, rx * 0.2, ry * 0.1, -0.32);
  ctx.fillStyle = alpha(lighten(c.s3, 0.6), 0.4);
  ctx.fill();
}

/** The sunbeam and the air, while the cell is making its own fuel. */
function sunbeam(ctx, c, cx, cy, t) {
  const rx = CEL.rx, ry = CEL.ry, top = cy - ry;
  ctx.save();
  blob(ctx, cx, cy, rx, ry, 9, 0.05, t * 0.4);
  ctx.clip();                                  // the light lands inside the cell
  const g = ctx.createLinearGradient(0, top - 10, 0, cy + ry * 0.7);
  g.addColorStop(0, alpha(mix(c.warning, c.flame, 0.3), 0.62));
  g.addColorStop(0.55, alpha(mix(c.warning, c.flame, 0.3), 0.34));
  g.addColorStop(1, alpha(c.warning, 0.06));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - 46, top - 10);
  ctx.lineTo(cx + 18, top - 10);
  ctx.lineTo(cx + 46, cy + ry * 0.5);
  ctx.lineTo(cx - 58, cy + ry * 0.5);
  ctx.closePath();
  ctx.fill();
  for (let k = 0; k < 5; k++) {
    const u = (t * 0.55 + k / 5) % 1;
    ctx.beginPath();
    ctx.arc(cx - 46 + k * 18, top + 6 + u * (ry * 1.5), 4.2, 0, TAU);
    ctx.fillStyle = alpha(c.s1, 0.9 * (1 - u));
    ctx.fill();
  }
  ctx.restore();
}

/** The turbine: three arms on a hub, the way the V.7 tour drew the enzyme. */
function turbineWheel(ctx, c, x, y, r, ang, on) {
  const col = on ? c.s4 : mix(c.s4, c.bgSurface, 0.2);
  for (let k = 0; k < 3; k++) {
    const a = ang + (k * TAU) / 3;
    const ax = x + Math.cos(a) * r * 1.25, ay = y + Math.sin(a) * r * 1.25;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ax, ay);
    ctx.strokeStyle = darken(col, 0.25);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ax, ay, r * 0.26, 0, TAU);
    ctx.fillStyle = darken(col, 0.2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + 4, r * 0.62, 0, TAU);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.24, y - r * 0.26, r * 0.2, r * 0.11, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}

/** A small wheel standing on a step. */
function stairWheel(ctx, c, x, y, r, ang, on) {
  const col = on ? c.warning : darken(c.labelMuted, 0.3);
  const hole = mix(c.bgDeep, col, 0.16);
  ctx.beginPath();
  ctx.arc(x, y + r * 0.22, r + 1.3, 0, TAU);
  ctx.fillStyle = darken(col, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.1, y - r * 0.1, r * 0.6, 0, TAU);
  ctx.fillStyle = hole;
  ctx.fill();
  for (let k = 0; k < 3; k++) {
    const a = ang + (k * TAU) / 3;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 2, y + Math.sin(a) * 2);
    ctx.lineTo(x + Math.cos(a) * (r - 1.5), y + Math.sin(a) * (r - 1.5));
    ctx.strokeStyle = darken(col, 0.35);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, r * 0.22, 0, TAU);
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fill();
}

/** The cell's face, on its own wall. */
function cellFace(ctx, c, x, y, mood, t, rate) {
  const ink = darken(c.s3, 0.62);
  const blink = Math.sin(t * 1.3) > 0.95 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * 8, y - 3, 3.2, 5 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
    ellipse(ctx, x + s * 8 + 1.2, y - 4, 1.3, 2 * blink);
    ctx.fillStyle = lighten(c.s3, 0.85);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink;
  if (mood === 'sad') ctx.arc(x, y + 16, 8, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (mood === 'work' || mood === 'happy') ctx.arc(x, y + 3, 8, 0.14 * Math.PI, 0.86 * Math.PI);
  else ctx.arc(x, y + 9, 8, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * 17, y + 5, 5, 2.8, s * 0.4);
    ctx.fillStyle = alpha(lighten(c.s3, 0.4), rate > 0.02 ? 0.5 : 0.28);
    ctx.fill();
  }
}

// -- The two-column ledger ------------------------------------------------------

/**
 * One card, one row per readout, one column per machine. Nothing is written
 * inside a coloured band: every value is ink on the card's own surface, and the
 * two catch bars sit below the rows, well clear of the text. The two rows the
 * catch bars are split into are named in the bars' own colours, which is the key.
 * rows: label strings. vals: { engine: [...], cell: [...] }, an entry either a
 *   string or null for a dash the learner has not measured yet.
 */
export function drawLedgerCard(ctx, c, rows, vals, lit) {
  const b = LEDGER;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  pill(ctx, c, 'the toy engine', COL_X.engine + COL_W / 2, HEAD_Y, { bg: c.s8, size: 15 });
  pill(ctx, c, 'the cell', COL_X.cell + COL_W / 2, HEAD_Y, { bg: c.s3, size: 15 });
  ctx.textBaseline = 'middle';
  rows.forEach((label, i) => {
    const y = ROW_Y0 + i * ROW_H;
    if (i) {
      ctx.beginPath();
      ctx.moveTo(b.x + 14, y - ROW_H / 2);
      ctx.lineTo(b.x + b.w - 14, y - ROW_H / 2);
      ctx.strokeStyle = alpha(c.stroke, 0.3);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = label === 'work out' ? c.warning : label === 'heat out' ? c.flame : c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.fillText(label, LABEL_X, y);
    for (const side of ['engine', 'cell']) {
      const v = vals[side]?.[i];
      ctx.textAlign = 'left';
      if (v == null) {
        rr(ctx, COL_X[side] + 2, y - 3, 92, 6, 3);
        ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.35);
        ctx.fill();
      } else {
        ctx.fillStyle = lit?.[side]?.[i] ? c.label : c.labelMuted;
        ctx.font = font(c, 800, 15);
        ctx.fillText(String(v), COL_X[side], y);
      }
    }
  });
}

/**
 * One catch bar per column: the whole of the fuel, split into the part caught as
 * work and the part that left as heat. Both bars use the same two colours, so
 * the only thing the learner can compare is how much of each there is.
 * progress 0..1. No text is ever set inside a bar.
 */
export function drawCatchBar(ctx, c, side, kind, progress) {
  const x = COL_X[side], w = COL_W, h = 15;
  rr(ctx, x, BAR_Y + 3, w, h, 7);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, BAR_Y, w, h, 7);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.26);
  ctx.fill();
  if (progress <= 0.01) return;
  const p = Math.max(0, Math.min(1, progress));
  const wWork = w * p * (work0(kind) / 100);
  const wHeat = w * p - wWork;
  if (wWork > 1) { rr(ctx, x, BAR_Y, wWork, h, 7); ctx.fillStyle = c.warning; ctx.fill(); }
  if (wHeat > 1) { rr(ctx, x + wWork, BAR_Y, wHeat, h, 7); ctx.fillStyle = c.flame; ctx.fill(); }
}

/**
 * The fuel can: a small drum with a level window, so the fuel is named by its
 * shape and needs no tag of its own. Drawn top-right of a panel.
 */
export function drawFuelCan(ctx, c, panel, fuel, kind) {
  const w = 44, h = 40;
  const x = panel.x + panel.w - w - 16, y = panel.y + 8;
  const shell = kind === 'cell' ? mix(c.s3, c.bgSurface, 0.15) : mix(c.s8, c.bgDeep, 0.2);
  // the cushion it stands on
  ellipse(ctx, x + w / 2, y + h + 3, w * 0.56, 6);
  ctx.fillStyle = darken(c.wood, 0.6);
  ctx.fill();
  rr(ctx, x + 2, y + 3, w, h - 3, 7);
  ctx.fillStyle = darken(shell, 0.5);
  ctx.fill();
  rr(ctx, x, y, w, h - 3, 7);
  ctx.fillStyle = shell;
  ctx.fill();
  ellipse(ctx, x + w * 0.3, y + 7, 8, 3, -0.3);
  ctx.fillStyle = lighten(shell, 0.45);
  ctx.fill();
  // the level window
  const wx = x + 9, wy = y + 14, ww = w - 18, wh = h - 24;
  rr(ctx, wx, wy, ww, wh, 4);
  ctx.fillStyle = mix(c.bgDeep, c.waste, 0.25);
  ctx.fill();
  const k = Math.max(0, Math.min(1, fuel / FUEL));
  if (k > 0.01) {
    rr(ctx, wx + 2, wy + wh - 2 - (wh - 4) * k, ww - 4, (wh - 4) * k, 3);
    ctx.fillStyle = kind === 'cell' ? mix(c.broth, c.s3, 0.35) : mix(c.warning, c.flame, 0.4);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.rect(wx, wy, ww, wh);
  ctx.strokeStyle = darken(shell, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  return { x, y, w, h };
}

/** A soft accent ring that pulses around the box the beat is about. */
export function spotlight(ctx, c, x, y, w, h, t) {
  rr(ctx, x - 5, y - 5, w + 10, h + 10, 11);
  ctx.strokeStyle = alpha(c.accent, 0.4 + 0.3 * Math.sin(t * 4));
  ctx.lineWidth = 3;
  ctx.stroke();
}
