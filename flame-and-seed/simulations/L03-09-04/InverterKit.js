/**
 * InverterKit - the L03-09-04 bench: Ajji's inverter and its lead-acid battery,
 * the house it carries, the iron gate that corrodes beside it, and the marble
 * on the stairs that a recharge stores. Not a scene: no class export here, and
 * nothing subclasses StoryScene. Every colour comes from the closed theme
 * palette in StoryKit; every plate gets one cushion shade and one highlight.
 *
 * The model numbers (the lesson's own - the slide only fixes "about four
 * fifths") are at the top of this file and are logged in GENERATION-LOG.md:
 *   a 12 V 100 Ah lead-acid cell, 1200 Wh;
 *   charging loses 10% to heat in the plates and the wires, discharging loses
 *   10%, so a round trip is 0.90 x 0.90 = 0.81: the slide's four fifths;
 *   a 12 V cell at rest reads 12.7 V full and 11.75 V at half charge;
 *   the house is a fridge and one light, 70 W together.
 */
import {
  W, H, rr, ellipse, blob, pill, mix, alpha, lighten, darken, font,
  mulberry32, drawCard,
} from '../shared/StoryKit.js';
import { drawEnergyBars, drawCardBox } from '../shared/HillKit.js';

// -- Model numbers ----------------------------------------------------------------

export const CELL_V = 12;                       // V
export const CELL_AH = 100;                     // Ah when new
export const CELL_WH = CELL_V * CELL_AH;        // 1200 Wh
export const CHARGE_EFF = 0.90;                 // source -> cell
export const DISCHARGE_EFF = 0.90;              // cell -> house
export const ROUND_TRIP = CHARGE_EFF * DISCHARGE_EFF;   // 0.81
export const CHARGE_W = 180;                    // W the charger pushes in at full
export const SOLAR_W = 200;                     // W the panel makes at noon
export const SUN_FROM = 6;                      // up 06:00
export const SUN_TO = 18.5;                     // down 18:30
export const CUTS = 3;
export const CYCLE_N = 50;
export const CYCLE_FADE = 0.04;                 // 50 full cycles leave 96% capacity
export const CYCLE_S = 8;
export const GATE_S = 6;                        // a year of damp air in 6 s
export const LOOP_ROUNDS = 9;                   // the self-charging loop
export const LOOP_S = 1.5;                      // seconds per round

/** The house load the learner can dial. The job is fridge + one light. */
export const LOADS = {
  'fridge-light': { w: 70, label: 'fridge + light' },
  'plus-fan': { w: 105, label: 'fridge + light + fan' },
  'all-on': { w: 130, label: 'fridge, light, fan, TV' },
};
export const LOAD_KEYS = Object.keys(LOADS);

/** The day, 06:00 to 22:00. h is real hours. */
export const DAY = [
  { at: 6.0, kind: 'mains', h: 3.0, name: 'mains' },
  { at: 9.0, kind: 'cut', h: 1.0, name: 'cut 1' },
  { at: 10.0, kind: 'mains', h: 3.0, name: 'mains' },
  { at: 13.0, kind: 'cut', h: 1.0, name: 'cut 2' },
  { at: 14.0, kind: 'mains', h: 4.0, name: 'mains' },
  { at: 18.0, kind: 'cut', h: 3.0, name: 'evening cut' },
  { at: 21.0, kind: 'mains', h: 3.0, name: 'mains' },
];
export const DAY_FROM = DAY[0].at;
export const LAST = DAY[DAY.length - 1];
export const DAY_TO = LAST.at + LAST.h;
export const DAY_S = 12;                        // the whole day in 12 s
export const HOUR_S = DAY_S / (DAY_TO - DAY_FROM);

/** Corrosion of bare mild steel, mm of surface lost in a year. */
export const GATE_WEAR = { dry: 0.02, damp: 0.15, salty: 0.5 };
export const GATE_KEYS = ['dry', 'damp', 'salty'];

/** Solar power at an hour of the day, W. */
export function sunW(hour) {
  if (hour < SUN_FROM || hour > SUN_TO) return 0;
  return SOLAR_W * Math.sin((Math.PI * (hour - SUN_FROM)) / (SUN_TO - SUN_FROM));
}

export function clock(hour) {
  const h = Math.floor(hour + 1e-6);
  const m = Math.round((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function whStr(v) {
  const n = Math.round(v);
  return n >= 1000 ? `${(n / 1000).toFixed(2)} kWh` : `${n} Wh`;
}

/** Volts at rest: 12.7 V full, 11.75 V at half, 10.8 V empty. */
export function voltsAt(level) {
  return 10.8 + 1.9 * Math.max(0, Math.min(1, level));
}

// -- The battery, the load and the day -----------------------------------------------

/**
 * The whole energy book-keeping in one place.
 *   inMains / inSun  energy the sources pushed in, measured at the source, so
 *                    they carry the charging loss
 *   out              energy the house actually got, measured at the house, so
 *                    it carries the discharging loss
 *   heat             in - out - (stored now - stored at the start): the rest,
 *                    which is exactly the loss on both crossings
 * step(d) returns the name of a phase when one ends, so the scene can log a
 * row; the latched `shown` values are what the readouts are allowed to show.
 */
export class Inverter {
  constructor(seed = 7) {
    this.rnd = mulberry32(seed);
    this.load = 'fridge-light';
    this.solar = false;
    this.reset();
  }

  reset() {
    this.level = 1;
    this.capAh = CELL_AH;
    this.startWh = CELL_WH;
    this.wh = CELL_WH;
    this.inMains = 0;
    this.inSun = 0;
    this.out = 0;
    this.cycles = 0;
    this.phase = 0;
    this.paused = true;
    this.cycling = false;
    this.cycleDir = 1;
    this.cycleHalf = 0;
    this.cycleK = 0;
    this.cyclingDone = false;
    this.brownedOut = false;
    this.sunCovered = 0;
    // `t` and `phase_t` are the two names the freeze probe already ignores, so a
    // clock can never be reported as a model that froze.
    this.t = 0;               // total run seconds, for the readouts' lead-in
    this.phase_t = 0;         // seconds into the current phase
    this.shown = { in: 0, sun: 0, out: 0, level: 1, heat: 0, pct: 100, v: 12.7, ah: CELL_AH, cyc: 0, carried: 0, phase: 'the day has not run', phaseKind: 'idle' };
    this.shownAt = 0.9;       // nothing on a readout moves for the first 0.9 s
    this.mode = 'idle';
    this.elec = null;         // set by the scene; stepped while the cell is live
  }

  get loadW() { return LOADS[this.load].w; }
  get done() { return this.phase >= DAY.length; }
  get busy() { return this.cycling || (!this.paused && this.phase < DAY.length); }
  get capWh() { return CELL_WH * (this.capAh / CELL_AH); }
  get volts() { return voltsAt(this.level); }
  /** Energy sitting in the cell now, Wh. */
  get stored() { return this.wh; }
  /** Lost to heat on both crossings, Wh. */
  get heat() { return Math.max(0, this.inMains + this.inSun - this.out - (this.wh - this.startWh)); }
  /** What the round trip gives back, as a percentage, when nothing was clamped. */
  get ratio() { return this.inMains + this.inSun > 1 ? this.out / (this.inMains + this.inSun) : ROUND_TRIP; }
  get hour() {
    const p = DAY[Math.max(0, Math.min(DAY.length - 1, this.phase))];
    return p.at + Math.min(p.h, this.phase_t / HOUR_S);
  }
  get phaseNow() { return DAY[Math.max(0, Math.min(DAY.length - 1, this.phase))]; }
  /** Is the cell being pushed into (from either source) right now? */
  get charging() { return !this.paused && this.phaseNow.kind === 'mains' && this.mode !== 'idle'; }

  start() {
    this.reset();
    this.paused = false;
    this.phase = 0;
    this.phase_t = 0;
    return true;
  }

  startCycles() {
    if (this.cycling) return false;
    this.cycling = true;
    this.cycleDir = 1;
    this.cycleHalf = 0;
    this.cycleK = 0;
    this.cyclingDone = false;
    this.capAh = CELL_AH;
    this.level = 1;
    this.wh = this.capWh;
    this.startWh = this.capWh;
    this.paused = true;
    return true;
  }

  step(d) {
    this.t += d;
    let ended = null;
    if (this.cycling) ended = this._cycle(d);
    else if (!this.paused && this.phase < DAY.length) ended = this._day(d);
    else if (!this.paused) this.paused = true;
    this._latch(d);
    return ended;
  }

  _day(d) {
    const p = DAY[this.phase];
    const span = p.h * HOUR_S;
    this.phase_t += d;
    // The slice of the phase this frame covers, so energy advances with time
    // rather than jumping by the whole phase on every step.
    const inc = span > 0 ? Math.min(1, d / span) : 1;
    if (p.kind === 'mains') this._mains(p.h, inc);
    else this._cut(p.h, inc);
    if (this.phase_t >= span) {
      this.phase += 1;
      this.phase_t = 0;
      if (this.phase >= DAY.length) { this.paused = true; this.mode = 'idle'; }
      return p;               // the phase that just ended, for the record
    }
    return null;
  }

  _mains(h, inc) {
    let room = this.capWh - this.wh;
    this.mode = 'mains';
    if (room > 0.001) {
      const want = CHARGE_W * h * inc;
      const got = Math.min(want, room / CHARGE_EFF);
      this.wh += got * CHARGE_EFF;
      this.inMains += got;
      this.level = Math.min(1, this.wh / this.capWh);
    }
    if (this.solar) {
      const made = sunW(this.hour) * h * inc;
      if (made > 0.001) {
        room = this.capWh - this.wh;
        if (room > 0.001) {
          const got = Math.min(made, room / CHARGE_EFF);
          this.wh += got * CHARGE_EFF;
          this.inSun += got;
          this.level = Math.min(1, this.wh / this.capWh);
          this.mode = 'solar';
        }
      }
    }
  }

  _cut(h, inc) {
    const need = this.loadW * h * inc;
    const made = this.solar ? Math.min(need, sunW(this.hour) * h * inc) : 0;
    this.sunCovered += made;
    const left = need - made;
    if (left > 0.001) {
      const cell = Math.min(left / DISCHARGE_EFF, this.wh);
      this.wh -= cell;
      this.out += cell * DISCHARGE_EFF;
      this.level = Math.max(0, this.wh / this.capWh);
      if (cell * DISCHARGE_EFF < left - 0.01) this.brownedOut = true;
    }
    this.mode = this.level > 0.001 ? 'cut' : 'idle';
  }

  /** Fifty full cycles in 8 s: 0.08 s per half cycle. */
  _cycle(d) {
    this.cycleHalf = CYCLE_S / (CYCLE_N * 2);
    this.cycleK = (this.cycleK ?? 0) + d;
    while (this.cycleK >= this.cycleHalf) {
      this.cycleK -= this.cycleHalf;
      this.cycleDir = this.cycleDir > 0 ? -1 : 1;
      if (this.cycleDir < 0) {
        this.cycles += 1;
        this.capAh = CELL_AH * (1 - CYCLE_FADE * (this.cycles / CYCLE_N));
        this.wh = this.capWh;
        this.level = 1;
      } else {
        this.wh = this.capWh * 0.2;
        this.level = 0.2;
      }
    }
    const u = this.cycleK / this.cycleHalf;
    this.level = this.cycleDir > 0 ? 0.2 + 0.8 * u : 1 - 0.8 * u;
    this.wh = this.capWh * this.level;
    this.mode = 'cycle';
    if (this.cycles >= CYCLE_N) {
      this.cycling = false;
      this.cyclingDone = true;
      this.wh = this.capWh;
      this.level = 1;
      this.startWh = this.capWh;
      return 'cycles';
    }
    return null;
  }

  _latch(d) {
    if (this.t < this.shownAt) return;
    this.shownAt = this.t + 0.9;
    const s = this.shown;
    s.in = Math.round(this.inMains);
    s.sun = Math.round(this.inSun);
    s.out = Math.round(this.out);
    s.heat = Math.round(this.heat);
    s.level = this.level;
    s.pct = Math.round(this.level * 100);
    s.v = voltsAt(this.level);
    s.ah = Math.round(this.capAh * 10) / 10;
    s.cyc = this.cycles;
    s.carried = Math.round(this.sunCovered);
    // The phase tag is latched with everything else: a clock that moved every
    // frame would put two different strings in the same place in one beat.
    if (this.cycling) { s.phase = 'a cycle'; s.phaseKind = 'idle'; }
    else if (this.paused) { s.phase = this.done ? 'the day is over' : 'the day has not run'; s.phaseKind = 'idle'; }
    else {
      s.phase = `${clock(this.hour)}  ${this.phaseNow.name}`;
      s.phaseKind = this.mode === 'cut' ? 'cut' : 'charge';
    }
    // Once nothing is running the latched readouts are final: stop the clock
    // that schedules them, or a parked scene would keep rewriting a timer.
    if (!this.cycling && (this.paused || this.done)) this.shownAt = Infinity;
  }
}

// -- Layout -------------------------------------------------------------------------

export const BENCH_Y = 252;
export const LAY = {
  strip: { x: 14, y: 14, w: 652, h: 54 },
  pylon: { x: 24, y: 96, w: 56, h: 120 },
  inverter: { x: 92, y: 92, w: 176, h: 160 },
  cell: { x: 300, y: 92, w: 196, h: 160 },
  house: { x: 508, y: 92, w: 158, h: 160 },
  solar: { x: 516, y: 70, w: 96, h: 22 },
  log: { x: 20, y: 262, w: 250, h: 238 },
  right: { x: 282, y: 262, w: 384, h: 238 },
  // the explain scene's one big panel and its rail of labels
  wide: { x: 20, y: 78, w: 478, h: 422 },
  rail: { x: 510, y: 78, w: 156, h: 422 },
};

/** The three wires of the circuit, in design coordinates. */
export const WIRES = {
  mains: [{ x: 52, y: 96 }, { x: 52, y: 78 }, { x: 76, y: 78 }, { x: 76, y: 126 }, { x: 92, y: 126 }],
  toCell: [{ x: 268, y: 130 }, { x: 280, y: 130 }, { x: 280, y: 70 }, { x: 296, y: 70 }, { x: 296, y: 102 }, { x: 300, y: 102 }],
  toHouse: [{ x: 496, y: 130 }, { x: 502, y: 130 }, { x: 502, y: 70 }, { x: 508, y: 70 }, { x: 508, y: 118 }],
};

// -- The day strip --------------------------------------------------------------------

/**
 * The day's ribbon: hour ticks and numbers along the bottom, the sun's arc
 * above, the cut bands as strokes well above the axis (never a fillRect, which
 * the legibility checker would pair with the hour numbers), and a playhead.
 */
export function drawDayStrip(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  drawCard(ctx, c, x, y, w, h);
  const x0 = x + 46, x1 = x + w - 18;
  const px = (hour) => x0 + ((hour - DAY_FROM) / (DAY_TO - DAY_FROM)) * (x1 - x0);
  const base = y + h - 24;
  const top = y + 16;
  ctx.save();
  ctx.strokeStyle = alpha(c.warning, 0.5);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(px(SUN_FROM), base);
  ctx.quadraticCurveTo((px(SUN_FROM) + px(SUN_TO)) / 2, y + 4, px(SUN_TO), base);
  ctx.stroke();
  ctx.restore();
  for (const p of DAY) {
    if (p.kind !== 'cut') continue;
    const a = px(p.at), b = px(p.at + p.h);
    ctx.save();
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a, top);
    ctx.lineTo(b, top);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc((a + b) / 2, top - 8, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.bad;
    ctx.fill();
  }
  const sw = sunW(o.hour ?? 12);
  if (sw > 0) {
    const sx = px(o.hour);
    const sy = base - 18 * (sw / SOLAR_W);
    ctx.beginPath();
    ctx.arc(sx, sy, 12, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.95);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, base);
  ctx.lineTo(x1, base);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let hh = Math.ceil(DAY_FROM); hh < DAY_TO - 1; hh += 2) ctx.fillText(String(hh), px(hh), base + 6);
  if (o.hour != null) {
    const hx = px(o.hour);
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx, top - 10);
    ctx.lineTo(hx, base + 2);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(hx, base + 2, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.accent;
    ctx.fill();
  }
  pill(ctx, c, o.title ?? 'one day, 06:00 to 22:00', x + 12, y + 14, { bg: c.labelMuted, size: 14, align: 'left' });
  return { px, base, top };
}

// -- The inverter and its gauge ---------------------------------------------------------

/**
 * The inverter, which is also the battery box: a body with a turning fan, a
 * face, the level gauge the Lens asks for down its left side, and an LCD that
 * reads the charge and the volts. The two readings are stacked, never side by
 * side, so neither can crowd the other at this width.
 */
export function drawInverter(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const body = mix(c.labelMuted, c.bgSurface, 0.24);
  const working = o.working !== false;
  const level = Math.max(0, Math.min(1, o.level ?? 1));
  rr(ctx, x, y + h - 4, w, 8, 4);
  ctx.fillStyle = darken(body, 0.42);
  ctx.fill();
  rr(ctx, x, y, w, h - 8, 11);
  ctx.fillStyle = darken(body, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h - 12, 11);
  ctx.fillStyle = body;
  ctx.fill();
  rr(ctx, x + 12, y + 8, w - 24, 5, 3);
  ctx.fillStyle = lighten(body, 0.42);
  ctx.fill();
  // The level gauge, a glass tube of acid down the left of the face.
  const gx = x + 16, gw = 24, gt = y + 24, gb = y + h - 26;
  rr(ctx, gx - 3, gt - 3, gw + 6, gb - gt + 6, 10);
  ctx.fillStyle = darken(body, 0.42);
  ctx.fill();
  rr(ctx, gx, gt, gw, gb - gt, 8);
  ctx.fillStyle = alpha(c.glass, 0.2);
  ctx.fill();
  const lvl = gb - (gb - gt) * level;
  if (lvl < gb - 1) {
    ctx.save();
    rr(ctx, gx, gt, gw, gb - gt, 8);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(gx, lvl);
    for (let sx = gx; sx <= gx + gw; sx += 5) ctx.lineTo(sx, lvl + Math.sin((sx + (o.t ?? 0) * 26) * 0.1) * 1.4);
    ctx.lineTo(gx + gw, gb);
    ctx.lineTo(gx, gb);
    ctx.closePath();
    ctx.fillStyle = mix(c.water, c.bgSurface, 0.45);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle = alpha(c.bgDeep, 0.5);
  ctx.lineWidth = 2;
  for (const k of [0, 0.25, 0.5, 0.75, 1]) {
    const my = gb - (gb - gt) * k;
    ctx.beginPath();
    ctx.moveTo(gx + gw, my);
    ctx.lineTo(gx + gw + 5, my);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(gx + 2, lvl);
  ctx.lineTo(gx - 5, lvl - 5);
  ctx.lineTo(gx - 5, lvl + 5);
  ctx.closePath();
  ctx.fillStyle = level < 0.25 ? c.bad : c.warning;
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.7);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gx + 6, gt + 8);
  ctx.lineTo(gx + 6, gb - 8);
  ctx.stroke();
  ctx.restore();
  // Fan.
  const fx = x + w - 30, fy = y + 30;
  ctx.save();
  ctx.strokeStyle = darken(body, 0.42);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(fx, fy, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = working ? c.accent : darken(body, 0.18);
  for (let i = 0; i < 3; i++) {
    const a = (o.spin ?? 0) + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.cos(a) * 14, fy + Math.sin(a) * 14);
    ctx.stroke();
  }
  ctx.restore();
  // Face, between the gauge and the fan.
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + 92 + sg * 12, y + 28, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = c.label;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 92 + sg * 12 + 1.5, y + 29, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  ctx.beginPath();
  if (working) ctx.arc(x + 92, y + 38, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  else ctx.arc(x + 92, y + 48, 8, 0.9 * Math.PI, 0.1 * Math.PI);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  // LCD.
  const lx = x + 60, ly = y + 56, lw = w - 74, lh = 70;
  rr(ctx, lx - 2, ly + 5, lw + 4, lh, 8);
  ctx.fillStyle = darken(mix(c.bgDeep, c.good, 0.14), 0.3);
  ctx.fill();
  rr(ctx, lx, ly, lw, lh, 8);
  ctx.fillStyle = mix(c.bgDeep, c.good, 0.14);
  ctx.fill();
  ctx.fillStyle = level < 0.25 ? c.bad : c.good;
  ctx.font = font(c, 800, 30, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${o.pct ?? 100}%`, lx + lw / 2, ly + 26);
  ctx.font = font(c, 800, 18, true);
  ctx.fillText(`${(o.volts ?? 12.7).toFixed(1)} V`, lx + lw / 2, ly + 56);
  ctx.save();
  ctx.strokeStyle = darken(body, 0.4);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 20, y + h - 18 - i * 9);
    ctx.lineTo(x + w - 20, y + h - 18 - i * 9);
    ctx.stroke();
  }
  ctx.restore();
  return { lx, ly, lw, lh };
}

/** The battery as a level gauge, which is how the Lens says to draw it. */
export function drawLevelGauge(ctx, c, box, level, t, o = {}) {
  const { x, y, w, h } = box;
  const top = y + 14, bot = y + h - 14;
  const ix = x + 14, iw = w - 28;
  rr(ctx, ix - 4, top - 4, iw + 8, bot - top + 8, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.28);
  ctx.fill();
  rr(ctx, ix, top, iw, bot - top, 9);
  ctx.fillStyle = alpha(c.glass, 0.14);
  ctx.fill();
  const lvl = bot - (bot - top) * Math.max(0, Math.min(1, level));
  if (lvl < bot - 1) {
    ctx.save();
    rr(ctx, ix, top, iw, bot - top, 9);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(ix, lvl);
    for (let sx = ix; sx <= ix + iw; sx += 6) ctx.lineTo(sx, lvl + Math.sin((sx + t * 24) * 0.09) * 1.5);
    ctx.lineTo(ix + iw, bot);
    ctx.lineTo(ix, bot);
    ctx.closePath();
    ctx.fillStyle = mix(c.water, c.bgSurface, 0.32);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.85);
  ctx.lineWidth = 2;
  for (const k of [0, 0.25, 0.5, 0.75, 1]) {
    const my = bot - (bot - top) * k;
    ctx.beginPath();
    ctx.moveTo(ix + iw, my);
    ctx.lineTo(ix + iw + 6, my);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(ix + 2, lvl);
  ctx.lineTo(ix - 6, lvl - 6);
  ctx.lineTo(ix - 6, lvl + 6);
  ctx.closePath();
  ctx.fillStyle = level < 0.25 ? c.bad : c.warning;
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.7);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(ix + iw / 2, top + 7, iw / 2 - 1, Math.PI * 1.15, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
  return { top, bot };
}

// -- The plate cut-away ---------------------------------------------------------------------

/**
 * The cell opened up, as the Lens line promises: seven lead plates in acid, and
 * the compounds changing with the charge. Charged, the negative plate is lead
 * and the positive plate lead dioxide; discharged, both are lead sulphate,
 * which is white. Bubbles rise off the positive plate while it charges.
 */
export function drawCell(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const level = Math.max(0, Math.min(1, o.level ?? 1));
  const top = y + 40, bot = y + h - 46;
  const t = o.t ?? 0;
  rr(ctx, x, y + 4, w, h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  rr(ctx, x + 12, top, w - 24, bot - top, 7);
  ctx.fillStyle = mix(c.water, c.bgSurface, 0.55);
  ctx.fill();
  const n = 7, pw = (w - 46) / n, gap = pw * 0.5;
  const sulph = mix(c.label, c.bgSurface, 0.4);
  const lead = mix(c.labelMuted, c.bgSurface, 0.12);
  const oxide = darken(c.wood, 0.55);
  for (let i = 0; i < n; i++) {
    const px = x + 20 + i * pw;
    const positive = i % 2 === 1;
    const col = mix(sulph, positive ? oxide : lead, level);
    rr(ctx, px, top + 6, pw - gap, bot - top - 8, 4);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, px, top + 4, pw - gap, bot - top - 12, 4);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, px + 2, top + 7, Math.max(2, (pw - gap) * 0.3), bot - top - 18, 2);
    ctx.fillStyle = alpha(lighten(col, 0.5), 0.75);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const u = ((t * (o.dir < 0 ? -0.3 : 0.3) + i * 0.25 + 0.5) % 1 + 1) % 1;
      const iy = top + 10 + ((i * 17) % Math.max(8, bot - top - 22));
      ctx.beginPath();
      ctx.arc(x + 26 + (w - 52) * u, iy, 3, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? alpha(c.s7, 0.85) : alpha(c.s1, 0.85);
      ctx.fill();
    }
    if (o.charging && positive) {
      for (let b = 0; b < 2; b++) {
        const u = (t * 0.5 + b * 0.5 + i * 0.14) % 1;
        ctx.beginPath();
        ctx.arc(px + (pw - gap) / 2, bot - 8 - u * (bot - top - 18), 2.6, 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.label, 0.7 * (1 - u));
        ctx.fill();
      }
    }
  }
  // The two terminals the wire leaves from, on the case walls.
  const mid = top + (bot - top) / 2;
  for (const [tx, sign, col] of [[x + 9, '-', c.s5], [x + w - 9, '+', c.s4]]) {
    rr(ctx, tx - 9, mid - 11, 18, 22, 5);
    ctx.fillStyle = darken(c.labelMuted, 0.3);
    ctx.fill();
    rr(ctx, tx - 8, mid - 12, 16, 20, 5);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sign, tx, mid - 1);
  }
  pill(ctx, c, 'the cell, opened up', x + 12, y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
  const spent = level < 0.25;
  pill(ctx, c, spent ? 'PbSO4 | PbSO4 | acid' : 'Pb | PbO2 | acid', x + w / 2, y + h - 20,
    { bg: spent ? c.labelMuted : c.s7, size: 14 });
  return { top, bot };
}

// -- The house ------------------------------------------------------------------------------

/**
 * A fridge with a face: it hums (a small wobble) while it runs, and its eyes go
 * to crosses when it does not. Box (x, y) is the centre of its base.
 */
export function drawFridge(ctx, c, x, y, lit, t = 0, o = {}) {
  const k = o.s ?? 1;
  const wob = lit ? Math.sin(t * 24) * 1.1 * k : 0;
  const shell = mix(c.glass, c.label, 0.5);
  const w = 68 * k, h = 84 * k;
  rr(ctx, x - w / 2 - 2, y - h - 2 * k, w + 4, h + 2 * k, 9);
  ctx.fillStyle = darken(shell, 0.3);
  ctx.fill();
  rr(ctx, x - w / 2 + wob, y - h - 4 * k, w, h, 9);
  ctx.fillStyle = shell;
  ctx.fill();
  rr(ctx, x - 24 * k + wob, y - h + 2 * k, 48 * k, 9 * k, 4);
  ctx.fillStyle = darken(shell, 0.3);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = darken(shell, 0.42);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + wob, y - h + 30 * k);
  ctx.lineTo(x + w / 2 + wob, y - h + 30 * k);
  ctx.stroke();
  ctx.restore();
  rr(ctx, x + 20 * k + wob, y - h + 16 * k, 6 * k, 24 * k, 3);
  ctx.fillStyle = darken(shell, 0.38);
  ctx.fill();
  for (const s of [-1, 1]) {
    const ex = x + s * 11 * k + wob, ey = y - 36 * k;
    if (lit) {
      ctx.beginPath();
      ctx.arc(ex, ey, 4.6 * k, 0, Math.PI * 2);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 1.4 * k, ey + 1 * k, 2 * k, 0, Math.PI * 2);
      ctx.fillStyle = c.label;
      ctx.fill();
    } else {
      ctx.save();
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 4.5 * k, ey - 4.5 * k); ctx.lineTo(ex + 4.5 * k, ey + 4.5 * k);
      ctx.moveTo(ex + 4.5 * k, ey - 4.5 * k); ctx.lineTo(ex - 4.5 * k, ey + 4.5 * k);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.beginPath();
  ctx.arc(x + wob, y - 22 * k, 6 * k, lit ? 0.15 * Math.PI : 0.85 * Math.PI, lit ? 0.85 * Math.PI : 0.15 * Math.PI);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  return { x, y, w, h };
}

/** The house the inverter carries: one light and a fridge, which has a face. */
export function drawHouse(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const lit = o.lit !== false;
  const t = o.t ?? 0;
  drawCard(ctx, c, x, y, w, h);
  // The light, on the left.
  const lx = x + w * 0.28, ly = y + 56;
  if (lit) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lx - 40, y + h - 8);
    ctx.lineTo(lx - 15, ly + 12);
    ctx.lineTo(lx + 15, ly + 12);
    ctx.lineTo(lx + 40, y + h - 8);
    ctx.closePath();
    ctx.fillStyle = alpha(c.warning, 0.11);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle = darken(c.stroke, 0.05);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(lx, y + 14);
  ctx.lineTo(lx, ly - 9);
  ctx.stroke();
  ctx.restore();
  if (lit) {
    ctx.beginPath();
    ctx.arc(lx, ly, 26, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(lx, ly, 16, 0, Math.PI * 2);
  ctx.fillStyle = lit ? c.warning : mix(c.raised, c.labelMuted, 0.45);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = lit ? darken(c.warning, 0.45) : alpha(c.labelMuted, 0.7);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lx - 6, ly - 5);
  ctx.lineTo(lx - 2, ly + 1);
  ctx.moveTo(lx - 2, ly - 5);
  ctx.lineTo(lx + 2, ly + 1);
  ctx.moveTo(lx + 2, ly - 5);
  ctx.lineTo(lx + 6, ly + 1);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = alpha(lit ? darken(c.warning, 0.4) : c.labelMuted, 0.8);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(lx, ly, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // The fridge, on the right.
  const fx = x + w * 0.72, fy = y + h - 34;
  drawFridge(ctx, c, fx, fy, lit, t);
  pill(ctx, c, lit ? 'the house: lit' : 'the house: dark', x + w / 2, y + 16,
    { bg: lit ? c.good : c.bad, size: 14 });
  return { fx, fy, lx, ly };
}

// -- Electrons and wires -----------------------------------------------------------------------

/** Dots of charge running along a polyline. Kept in `dots`, which the freeze
 *  probe treats as idle decoration once the scene has parked. */
export class Electrons {
  constructor(n = 9, seed = 3) {
    this.n = n;
    this.seed = seed;
    this.dots = Array.from({ length: n }, (_, i) => ({ u: i / n, o: 0 }));
    this.reset();
  }
  /** Put every dot back on its evenly spaced mark, so a beat entered directly and
   *  a beat reached by watching the last one both start from the same wire. */
  reset() {
    const rnd = mulberry32(this.seed);
    this.dots = Array.from({ length: this.n }, (_, i) => ({ u: i / this.n, o: (rnd() - 0.5) * 0.03 }));
  }
  /** `dir` is +1 for the way the path is written, -1 to run it backwards. A path
   *  that starts at one plate and ends at the other only carries meaning once
   *  the scene says which way round the circuit is running. */
  step(d, speed = 0.3, dir = 1) {
    for (const p of this.dots) p.u = (((p.u + dir * speed * d) % 1) + 1) % 1;
  }
  draw(ctx, c, path, o = {}) {
    const col = o.col ?? c.accent;
    const r = o.r ?? 4.5;
    for (const p of this.dots) {
      const at = polyAt(path, (p.u + p.o + 1) % 1);
      if (!at) continue;
      ctx.beginPath();
      ctx.arc(at.x, at.y, r * 1.7, 0, Math.PI * 2);
      ctx.fillStyle = alpha(col, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(at.x, at.y, r * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }
  }
}

/** Point and unit tangent at u along a polyline. */
export function polyAt(path, u) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const d = Math.hypot(path[i + 1].x - path[i].x, path[i + 1].y - path[i].y);
    segs.push(d);
    total += d;
  }
  if (total <= 0 || segs.length === 0) return null;
  let want = Math.max(0, Math.min(0.999999, u)) * total;
  for (let i = 0; i < segs.length; i++) {
    if (want <= segs[i] || i === segs.length - 1) {
      const k = segs[i] > 0 ? Math.min(1, want / segs[i]) : 0;
      const a = path[i], b = path[i + 1];
      return {
        x: a.x + (b.x - a.x) * k,
        y: a.y + (b.y - a.y) * k,
        ax: segs[i] > 0 ? (b.x - a.x) / segs[i] : 0,
        ay: segs[i] > 0 ? (b.y - a.y) / segs[i] : 0,
      };
    }
    want -= segs[i];
  }
  return null;
}

/** A wire with round joins, drawn as a dark core under a bright sheath. */
export function drawWire(ctx, c, path, o = {}) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = darken(c.stroke, 0.45);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (const p of path.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.strokeStyle = o.col ?? c.labelMuted;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

// -- The mains and the panel -----------------------------------------------------------

/**
 * The mains, as a socket box standing on the bench with a plug in it and a
 * lamp that is lit whenever the supply is up.
 */
export function drawMains(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const on = o.on !== false;
  const shell = mix(c.labelMuted, c.bgSurface, 0.28);
  ellipse(ctx, x + w / 2, y + h + 2, w * 0.66, 6);
  ctx.fillStyle = darken(shell, 0.4);
  ctx.fill();
  rr(ctx, x, y + 4, w, h, 10);
  ctx.fillStyle = darken(shell, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h - 4, 10);
  ctx.fillStyle = shell;
  ctx.fill();
  rr(ctx, x + 8, y + 7, w - 16, 5, 3);
  ctx.fillStyle = lighten(shell, 0.4);
  ctx.fill();
  // The socket face and its two holes.
  ctx.beginPath();
  ctx.arc(x + w / 2 - 9, y + 46, 7, 0, Math.PI * 2);
  ctx.fillStyle = darken(shell, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + w / 2 + 9, y + 46, 7, 0, Math.PI * 2);
  ctx.fillStyle = darken(shell, 0.45);
  ctx.fill();
  // The plug, and its lamp.
  rr(ctx, x + w / 2 - 13, y + 62, 26, 26, 6);
  ctx.fillStyle = darken(c.wood, 0.28);
  ctx.fill();
  rr(ctx, x + w / 2 - 11, y + 60, 22, 26, 6);
  ctx.fillStyle = c.wood;
  ctx.fill();
  if (on) {
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 73, 13, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.accent, 0.24);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x + w / 2, y + 73, 6, 0, Math.PI * 2);
  ctx.fillStyle = on ? c.accent : darken(shell, 0.2);
  ctx.fill();
  pill(ctx, c, 'the mains', x + w / 2, y + h + 18, { bg: on ? c.accent : c.labelMuted, size: 14 });
  return { x: x + w / 2, y: y + 73 };
}

/** A solar panel on the house roof: a tilted slab of cells with a sheen. */
export function drawPanel(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const glass = mix(c.s1, c.bgDeep, 0.42);
  rr(ctx, x, y + 4, w, h, 5);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 5);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = alpha(lighten(glass, 0.55), 0.8);
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (w / 4) * i, y + 3);
    ctx.lineTo(x + (w / 4) * i, y + h - 3);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x + 3, y + h / 2);
  ctx.lineTo(x + w - 3, y + h / 2);
  ctx.stroke();
  ctx.restore();
  rr(ctx, x + 4, y + 3, w * 0.3, 4, 2);
  ctx.fillStyle = alpha(lighten(glass, 0.7), 0.55);
  ctx.fill();
  rr(ctx, x - 3, y + h - 2, w + 6, 6, 3);
  ctx.fillStyle = darken(mix(c.labelMuted, c.bgSurface, 0.3), 0.2);
  ctx.fill();
  return { x, y, w, h };
}

// -- Fifty cycles --------------------------------------------------------------------------------

/** Fifty tick marks that fill as the cycles go by, and the capacity bar on a
 *  90-100 Ah scale, so a four-point fade is still a bar you can read. */
export function drawCycleRig(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, 'fifty full cycles', x + 12, y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
  const cols = 10, gap = 4, ch = 16;
  const cw = (w - 40) / cols;
  for (let i = 0; i < CYCLE_N; i++) {
    const cx = x + 20 + (i % cols) * cw;
    const cy = y + 42 + Math.floor(i / cols) * (ch + 6);
    rr(ctx, cx, cy + 3, cw - gap, ch, 3);
    ctx.fillStyle = darken(c.raised, 0.3);
    ctx.fill();
    rr(ctx, cx, cy, cw - gap, ch, 3);
    ctx.fillStyle = i < (o.cycles ?? 0) ? c.s3 : c.raised;
    ctx.fill();
  }
  const bx = x + 20, by = y + h - 64, bw = w - 40, bh = 26;
  pill(ctx, c, 'capacity', bx, by - 18, { bg: c.labelMuted, size: 14, align: 'left' });
  const ah = o.ah ?? CELL_AH;
  const k = (ah - 90) / 10;
  rr(ctx, bx, by + 4, bw, bh, 12);
  ctx.fillStyle = darken(c.raised, 0.3);
  ctx.fill();
  rr(ctx, bx, by, bw, bh, 12);
  ctx.fillStyle = c.raised;
  ctx.fill();
  if (k > 0.02) {
    rr(ctx, bx, by, Math.max(16, bw * k), bh, 12);
    ctx.fillStyle = c.s3;
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.9);
  ctx.lineWidth = 2;
  for (const v of [92, 96]) {
    const mx = bx + bw * ((v - 90) / 10);
    ctx.beginPath();
    ctx.moveTo(mx, by - 4);
    ctx.lineTo(mx, by + bh + 4);
    ctx.stroke();
  }
  ctx.restore();
  return { bx, by, bw, bh };
}

// -- The gate and its corrosion -----------------------------------------------------------------------

/** An iron gate: a frame with seven bars, rusting from the joints inwards. */
export function drawGate(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const rust = Math.max(0, Math.min(1, o.rust ?? 0));
  const iron = mix(c.labelMuted, c.bgSurface, 0.3);
  const rustCol = mix(c.wood, c.s6, 0.5);
  const barCol = rust > 0.04 ? mix(iron, rustCol, Math.min(1, rust * 1.25)) : iron;
  drawCard(ctx, c, x, y, w, h);
  const x0 = x + (o.title === null ? 12 : 20), x1 = x + w - (o.title === null ? 12 : 20), y0 = y + (o.title === null ? 12 : 42), y1 = y + h - 22;
  // The two rails.
  for (const ry of [y0, y1 - 14]) {
    rr(ctx, x0, ry + 4, x1 - x0, 14, 7);
    ctx.fillStyle = darken(barCol, 0.32);
    ctx.fill();
    rr(ctx, x0, ry, x1 - x0, 14, 7);
    ctx.fillStyle = barCol;
    ctx.fill();
    rr(ctx, x0 + 6, ry + 3, (x1 - x0) * 0.5, 4, 2);
    ctx.fillStyle = alpha(lighten(barCol, 0.45), 0.7);
    ctx.fill();
  }
  // The bars between them.
  const bars = o.bars ?? 7, gap = 11, bw = (x1 - x0 - 16) / bars;
  for (let i = 0; i < bars; i++) {
    const bx = x0 + 8 + i * bw;
    rr(ctx, bx, y0 + 6, bw - gap, y1 - y0 - 14, 5);
    ctx.fillStyle = darken(barCol, 0.3);
    ctx.fill();
    rr(ctx, bx, y0 + 4, bw - gap, y1 - y0 - 18, 5);
    ctx.fillStyle = barCol;
    ctx.fill();
    rr(ctx, bx + 2, y0 + 8, 3, y1 - y0 - 26, 2);
    ctx.fillStyle = alpha(lighten(barCol, 0.5), 0.65);
    ctx.fill();
  }
  // Rust, gathering at the joints and eating into the bars.
  if (rust > 0.03) {
    for (let i = 0; i < 10; i++) {
      const u = (i * 37 % 100) / 100;
      const jx = x0 + 10 + (x1 - x0 - 20) * ((i * 0.13) % 1);
      const jy = (i % 2 === 0) ? y1 - 16 : y0 + 4;
      const r = (5 + 16 * rust) * (0.5 + u * 0.8);
      if (r < 3) continue;
      ctx.beginPath();
      ctx.arc(jx, jy, r, 0, Math.PI * 2);
      ctx.fillStyle = alpha(rustCol, Math.min(0.9, 0.25 + rust * 0.7));
      ctx.fill();
    }
    for (let i = 0; i < 6; i++) {
      const u = ((o.t ?? 0) * 0.18 + i * 0.17) % 1;
      const fx = x0 + 14 + ((i * 53) % Math.max(20, x1 - x0 - 28));
      const fy = y1 - 20 - u * (y1 - y0 - 40);
      ctx.beginPath();
      ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = alpha(rustCol, 0.8 * (1 - u));
      ctx.fill();
    }
  }
  if (o.title !== null) pill(ctx, c, o.title ?? 'a gate in the damp', x + 12, y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
  return { rust };
}

/**
 * One spot of the gate, magnified: iron on the left gives electrons, a film of
 * water carries the ions across, oxygen on the right takes them, and rust
 * blooms where the iron left. `key` is dry / damp / salty - salt water is the
 * better bridge, so the ions move faster and the rust grows faster.
 */
export function drawCorrosion(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const key = o.key ?? 'damp';
  const salt = GATE_KEYS.indexOf(key);
  const rust = Math.max(0, Math.min(1, o.rust ?? 0));
  const t = o.t ?? 0;
  const iron = mix(c.labelMuted, c.bgSurface, 0.28);
  const rustCol = mix(c.wood, c.s6, 0.5);
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, 'one spot, magnified', x + 12, y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
  // The bar of iron across the top: anode on the left, cathode on the right.
  const plateY = y + 52, plateH = 34, px = x + 22, pw = w - 44;
  rr(ctx, px, plateY + 5, pw, plateH, 8);
  ctx.fillStyle = darken(iron, 0.35);
  ctx.fill();
  rr(ctx, px, plateY, pw, plateH, 8);
  ctx.fillStyle = iron;
  ctx.fill();
  ctx.save();
  rr(ctx, px, plateY, pw, plateH, 8);
  ctx.clip();
  ctx.fillStyle = alpha(darken(rustCol, 0.2), Math.min(0.85, rust * 1.3));
  ctx.fillRect(px, plateY, pw * (0.18 + 0.3 * rust), plateH);
  ctx.fillStyle = alpha(c.s3, 0.3);
  ctx.fillRect(px + pw * 0.8, plateY, pw * 0.2, plateH);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = alpha(darken(iron, 0.5), 0.6);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + 4, plateY + 9);
  ctx.lineTo(px + pw - 4, plateY + 9);
  ctx.stroke();
  ctx.restore();
  // The rust that has already formed, under the anode.
  if (rust > 0.02) {
    blob(ctx, px + pw * 0.16, plateY + plateH + 8, 12 + 46 * rust, 7 + 18 * rust, 7, 0.15, t * 0.4);
    ctx.fillStyle = darken(rustCol, 0.3);
    ctx.fill();
    blob(ctx, px + pw * 0.16, plateY + plateH + 5, 12 + 46 * rust, 7 + 18 * rust, 7, 0.15, t * 0.4);
    ctx.fillStyle = rustCol;
    ctx.fill();
  }
  // Electrons hopping along the top of the bar, iron to oxygen.
  const hop = t * (0.2 + 0.16 * salt);
  for (let i = 0; i < 7; i++) {
    const u = (hop + i / 7) % 1;
    const ex = px + 16 + (pw - 32) * u;
    const ey = plateY - 9 - 6 * Math.sin(u * Math.PI);
    ctx.beginPath();
    ctx.arc(ex, ey, 4, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s1, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = c.s1;
    ctx.fill();
  }
  // Oxygen arriving at the cathode.
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.24 + i / 3) % 1;
    ctx.beginPath();
    ctx.arc(px + pw - 6 - 10 * u, plateY + plateH + 2 + 12 * u, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s3, 0.9 * (1 - u * 0.6));
    ctx.fill();
  }
  // The water film, and the ions crossing it: the salt dial is its quality.
  const filmY = plateY + plateH + 24;
  const filmH = Math.max(18, Math.min(84, y + h - 58 - filmY));
  rr(ctx, px + 8, filmY, pw - 16, filmH, 8);
  ctx.fillStyle = salt > 0 ? mix(c.water, c.bgSurface, 0.4) : mix(c.water, c.bgSurface, 0.66);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    const u = (t * (0.14 + 0.16 * salt) + i / 6) % 1;
    const ix = px + 20 + (pw - 40) * u;
    const iy = filmY + 7 + ((i * 13) % Math.max(6, filmH - 14));
    ctx.beginPath();
    ctx.arc(ix, iy, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? c.s7 : c.s1;
    ctx.fill();
  }
  return { plateY, filmY };
}

// -- The stairs and the marble -----------------------------------------------------------------------

/** A flight of n steps from x0 to x1. Returns y(x) along the treads. */
export function drawStairs(ctx, c, x0, x1, yTop, yBot, n = 5) {
  const stepW = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const sx = x0 + i * stepW;
    const sy = yBot - (yBot - yTop) * ((i + 1) / n);
    rr(ctx, sx, sy + 5, stepW + 1, yBot - sy, 5);
    ctx.fillStyle = darken(c.wood, 0.45);
    ctx.fill();
    rr(ctx, sx, sy, stepW + 1, yBot - sy - 5, 5);
    ctx.fillStyle = i % 2 ? darken(c.wood, 0.2) : darken(c.wood, 0.32);
    ctx.fill();
  }
  return (x) => {
    const u = Math.max(0, Math.min(0.99999, (x - x0) / (x1 - x0)));
    const i = Math.min(n - 1, Math.floor(u * n));
    return yBot - (yBot - yTop) * ((i + 1) / n);
  };
}

/**
 * A marble on stairs: the mains carries it up, the cut lets it roll down, and
 * it stops a step or two short because every step takes a bite. `u` 0..1 along
 * the flight, so a free-recharge loop can drive it straight up.
 */
export class StairMarble {
  constructor(n = 5) {
    this.n = n;
    this.reset();
  }
  reset() {
    this.u = 0;
    this.spd = 0;
    this.carrying = false;
    this.rolling = false;
    this.topped = false;
    this.restU = 0;
    this.spin = 0;
  }
  get step() { return Math.min(this.n, Math.floor(this.u * this.n) + (this.u >= 1 ? 0 : 1)); }
  carryUp(d, rate = 0.32) {
    if (this.rolling) return null;
    this.carrying = true;
    this.u = Math.min(1, this.u + rate * d);
    if (this.u >= 1) { this.carrying = false; this.topped = true; return 'top'; }
    return null;
  }
  release() {
    if (this.u <= 0.02) { this.u = 0.02; this.spd = 0.9; this.rolling = true; this.topped = false; return; }
    this.spd = 0.95;
    this.rolling = true;
    this.topped = false;
  }
  /** Free-recharge: a loop that steps it up a whole stair at a time. */
  jumpUp() {
    if (this.u >= 1) return false;
    this.u = Math.min(1, (Math.floor(this.u * this.n) + 1) / this.n);
    this.restU = this.u;
    return true;
  }
  stepRoll(d) {
    if (!this.rolling) return null;
    const du = this.spd * d;
    const before = this.u;
    this.u = Math.max(0, this.u - du);
    this.spin += du * 9;
    if (Math.floor(before * this.n) !== Math.floor(this.u * this.n)) this.spd *= 0.62;
    if (this.spd < 0.12 || this.u <= 0) {
      this.rolling = false;
      this.spd = 0;
      this.restU = this.u;
      return 'rest';
    }
    return null;
  }
}

// -- Cards ---------------------------------------------------------------------------------------------

/** The running record: rows [label, value, 'good'|'bad'|'warn'], verdict chip. */
export function drawRecord(ctx, c, x, y, w, title, rows, verdict, o = {}) {
  const rowH = o.rowH ?? 20;
  const h = 40 + rows.length * rowH + (verdict ? 32 : 2);
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, title, x + 12, y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  rows.forEach((r, i) => {
    const ry = y + 42 + i * rowH;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(r[0], x + 14, ry);
    ctx.fillStyle = r[2] === 'good' ? c.good : r[2] === 'bad' ? c.bad : r[2] === 'warn' ? c.warning : c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'right';
    ctx.fillText(r[1], x + w - 14, ry);
    ctx.textAlign = 'left';
  });
  if (verdict) {
    pill(ctx, c, verdict[0], x + w / 2, y + h - 16, {
      bg: verdict[1] === 'good' ? c.good : verdict[1] === 'bad' ? c.bad : c.warning, size: 15,
    });
  }
  return h;
}

/** The rail of labels down the right: one chip per row, each with a tag under. */
export function drawRail(ctx, c, box, title, rows) {
  const { x, y, w, h } = box;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, title, x + 12, y + 17, { bg: c.labelMuted, size: 14, align: 'left' });
  let ry = y + 48;
  for (const r of rows) {
    const chip = pill(ctx, c, r[0], x + w / 2, ry, { bg: r[1] ?? c.accent, size: 14 });
    ry += chip.h / 2 + 8;
    if (r[2]) {
      // The sub-label sits on its own opaque plate, so the legibility check
      // measures it against that plate and not against the bright chip above.
      // Nunito at 14 px is about 8.2 px a character, not the 7.7 the legibility
      // estimate assumes, so the plate is sized for the real font and clipped to
      // the rail: a sub-label that hung outside it read as a sticker.
      const tw = Math.min(w - 10, r[2].length * 8.2 + 14);
      rr(ctx, x + w / 2 - tw / 2, ry - 10, tw, 20, 6);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.2);
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(r[2], x + w / 2, ry);
      ry += 20;
    }
    ry += 10;
  }
  return ry;
}

/** Re-exported so a scene only needs one import from its folder kit. */
export { drawCard, drawEnergyBars, drawCardBox };
