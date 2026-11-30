/**
 * SealedJarKit - Ajji's sealed jar (Book V.10): a glass jar with a small plant
 * in soil and a garden snail, a lamp on a switch, and a gas sensor that reads
 * the jar's air the way a real one would. One model serves all three scenes of
 * the family (observe, labelled, preview-dark).
 *
 * The model is the loop: every living cell burns sugar with oxygen and gives
 * carbon dioxide back, all day and all night; a green plant in the light also
 * runs the other half, and while the lamp is on it runs it bigger than its own
 * breathing. Both halves move oxygen and carbon dioxide by equal amounts, so
 * O2 + CO2 never changes - the jar is closed.
 *
 * Rates are the scene's own (see the log): percent of the jar's air per day.
 *   O2_0 21.0 %   CO2_0 0.04 %   (air, as it starts)
 *   RP 0.30 plant breathing, RS 0.90 snail breathing, all day and all night
 *   lamp always on: the plant makes 1.20, exactly what both of them burn
 *   lamp always off: nothing made, 1.20 burnt
 *   twelve-hour lamp: the plant makes its day's 1.20 inside the twelve hours of
 *   light, so 0.60 up by dusk, 0.60 down by dawn, level over 24 h
 *
 * Not a scene: no class extends StoryScene here. Colours from StoryKit only.
 */
import {
  alpha, mix, lighten, darken, font, rr, stadium, ellipse, blob, pill,
  drawWall, drawShelf, drawSunbeam, mulberry32, outBack,
} from '../shared/StoryKit.js';

// -- The model's numbers ---------------------------------------------------------------

export const O2_0 = 21.0;          // % of the jar's air at the start
export const CO2_0 = 0.04;         // %
export const RP = 0.3;             // %/day, the plant's own breathing (day and night)
export const RS = 0.9;             // %/day, the snail's breathing
export const P_ON = RP + RS;       // 1.2, what a plant makes under a lamp that never goes off
export const P_CYCLE = 2.40;       // %/day while the twelve-hour lamp burns: the whole day's making, halved in time
export const SNAIL_O2 = 6.0;       // % O2 below which the snail cannot go on
export const PLANT_O2 = 2.5;      // % O2 below which the roots cannot go on
// The jar is closed, so O2 and CO2 are two views of one number: CO2 climbs
// exactly as O2 falls. A threshold on either gas is therefore the same
// threshold read from the other side, and the two deaths are a change of air
// rather than the running out of one ingredient.
export const CO2_FLOOR = 0.02;      // % CO2 at which the light reaction is no longer throttled
export const SUGAR_0 = 40;         // the plant's starch store, in days of both burnings
export const DAY_S = 0.62;         // one day of the jar's life, in seconds on screen
export const SEEK_S = 2.2;          // days per second while the jar is seeking a reading
export const O2_MAX = 25;          // the meter's full scale, %

/** Half-life of a gas dot crossing the jar, in seconds. */
const CROSS_S = 0.62;

/** Which half of the loop the lamp is running. */
export const LAMPS = ['on', 'off', 'cycle'];
export const LAMP_LABEL = { on: 'lamp always on', off: 'lamp always off', cycle: 'lamp on a 12 h cycle' };

// -- Layout -------------------------------------------------------------------------

export const JAR = { cx: 176, y1: 404, w: 208, h: 258, soilY: 362, soilX0: 150, waterX: 90 };
export const COL = { x: 336, w: 320 };            // the right-hand column of readouts

/** Colours the three scenes share, derived from the theme tokens only. */
export function jarCols(c) {
  return {
    o2: c.s1,
    co2: c.s6,
    sugar: c.broth,
    leaf: c.mold,
    leafDark: darken(c.mold, 0.32),
    soil: mix(c.waste, c.bgDeep, 0.5),
    soilTop: mix(mix(c.waste, c.bgDeep, 0.5), c.wood, 0.42),
    shell: c.s8,
    foot: mix(c.wood, c.labelMuted, 0.45),
    glass: c.glass,
  };
}

// -- The model ------------------------------------------------------------------------

/**
 * The jar's air and the two lives in it.
 * o = { lamp, snail, days }  lamp 'on' | 'off' | 'cycle'
 */
/** Six places is far finer than the jar is ever read to, and it keeps the sum
 *  of the hours from carrying a difference the learner could never see. */
function r6(v) { return Math.round(v * 1e6) / 1e6; }

export class JarModel {
  constructor(o = {}) {
    this.lamp = o.lamp ?? 'on';
    this.snailIn = o.snail ?? true;
    this.days = o.days ?? 10;
    this.dayS = o.dayS ?? DAY_S;   // seconds on screen for one day of the jar's life
    this.running = false;
    this.paused = false;
    this.finished = false;
    this.ffTo = null;
    this.trace = [];          // one sample per sim-hour: { h, o2, co2, lit }
    this.sugar = SUGAR_0;
    this.reset();
  }

  reset() {
    this.o2 = O2_0;
    this.co2 = CO2_0;
    this.day = 0;
    this.sugar = SUGAR_0;
    this.snailAlive = true;   // lifted out is not dead: it simply stops breathing the jar's air
    this.plantAlive = true;
    this.died = { snail: -1, plant: -1 };
    this.running = false;
    this.paused = false;
    this.finished = false;
    this.ffTo = null;
    this.trace = [];
    for (let h = -48; h <= 0; h++) this.trace.push({ h, o2: O2_0, co2: CO2_0, lit: this.litAt(h / 24) });
    this.trail = 0;
  }

  /** 0 = midnight, 0.25 = 06:00 (dawn), 0.5 = noon, 0.75 = 18:00 (dusk). */
  hour() { return (this.day % 1 + 1) % 1; }
  /**
   * Is the lamp burning right now? The twelve-hour lamp is a photoperiod: it
   * burns from dawn to dusk, so the jar's oxygen is at its lowest when the clock
   * says dawn and at its highest when it says dusk.
   */
  litAt(d) {
    if (this.lamp === 'on') return true;
    if (this.lamp === 'off') return false;
    const h = ((d % 1) + 1) % 1;
    return h >= 0.25 && h < 0.75;
  }
  lit() { return this.litAt(this.day); }
  /** Photosynthesis, %/day, right now. */
  making() {
    if (!this.plantAlive) return 0;
    if (this.lamp === 'on') return P_ON;
    if (this.lamp === 'cycle') return this.lit() ? P_CYCLE : 0;
    return 0;
  }
  /** How fast oxygen is going out, %/day: the plant always, the snail while it is in. */
  burning() {
    return (this.plantAlive ? RP : 0) + (this.snailIn && this.snailAlive ? RS : 0);
  }
  /** Net oxygen change, %/day: positive while the jar is making more than it burns. */
  net() { return this.making() - this.burning(); }

  start() {
    this.running = true;
    this.paused = false;
    this.finished = false;
    this.ffTo = null;
  }
  /**
   * The next dawn or the next dusk strictly after now, or null when the run
   * ends before there is one: the last day of a run finishes at midnight, which
   * is not a marked moment, so the buttons must go before then.
   */
  nextMark(which) {
    if (this.lamp !== 'cycle') return null;
    // Dawns are at a quarter of the day and dusks at three quarters.
    const f = which === 'dawn' ? 0.25 : 0.75;
    const t = Math.floor(this.day - f) + 1 + f;
    return t < this.days - 1e-9 ? t : null;
  }
  /**
   * Hurry the jar on to the next dawn or the next dusk and stop there, so a
   * reading can actually be taken at that moment: a whole day passes in less
   * than a second, and nobody can hit pause on it by hand.
   */
  seek(which) {
    if (this.finished) return false;
    const t = this.nextMark(which);
    if (t == null) return false;
    this.ffTo = t;
    this.running = true;
    this.paused = false;
    return true;
  }
  busy() { return this.running && !this.finished && (this.ffTo != null || !this.paused); }

  /**
   * Advance by d seconds. Returns 'done' on the frame the run reaches its last
   * day, so a scene can log the reading and celebrate exactly once.
   */
  step(d) {
    if (!this.busy()) return null;
    const a = this.day;
    let ev = null;
    if (this.ffTo != null) {
      const gap = this.ffTo - this.day;
      const adv = Math.min(gap, d / SEEK_S);
      this.day += adv;
      this._advance(a, this.day);
      if (this.day >= this.ffTo - 1e-9) { this.ffTo = null; this.paused = true; ev = 'seeked'; }
    } else {
      this.day = Math.min(this.days, this.day + d / this.dayS);
      this._advance(a, this.day);
    }
    if (this.day >= this.days - 1e-9) { this.finished = true; this.ffTo = null; return 'done'; }
    return ev;
  }

  /**
   * Move the gases from day a to day b, split at every whole sim-hour, and take
   * the hourly trace as it goes. Splitting on the hour - rather than only at the
   * lamp's dawns and dusks - is what makes the jar deterministic, and so is
   * taking the rate from the START of the hour the piece sits in rather than
   * from the piece's own edge: one sim-hour then moves the same amount of air
   * whether a single long frame crossed it or six short ones did, so the same
   * hour reads the same whether the learner walked here or opened here. Dawn
   * and dusk are whole hours, so the twelve-hour lamp's switch is still never
   * averaged over, and a death is still dated to a whole hour of the jar.
   */
  _advance(a, b) {
    const edges = [a, b];
    for (let k = (Math.floor(a * 24) + 1) / 24; k < b - 1e-9; k += 1 / 24) edges.push(k);
    edges.sort((p, q) => p - q);
    for (let i = 0; i < edges.length - 1; i++) {
      const u = edges[i], v = edges[i + 1];
      const hs = Math.floor(u * 24) / 24;      // the hour this piece belongs to
      const rate = this.makingAt(hs) - this.burningAt(hs);
      const o0 = this.o2, c0 = this.co2;
      // Rounded to six places after every hour. The jar is read to a tenth of a
      // per cent, and without this the last bit of the sum depends on how the
      // hours happened to be split into frames - the same hour read 0.0749999
      // one way and 0.075 the other, which is not a difference in the air.
      this.o2 = r6(Math.max(0, o0 + rate * (v - u)));
      this.co2 = r6(Math.max(0, c0 - rate * (v - u)));
      // photosynthesis fills the store, both of them empty it
      this.sugar = r6(Math.max(0, Math.min(SUGAR_0, this.sugar + rate * (v - u))));
      this._sample(u, v, o0, this.o2, c0, this.co2);
      // A death is dated to the hour it happened in, so the day the card shows
      // is the same one however the frames fell.
      if (Math.abs(v * 24 - Math.round(v * 24)) < 1e-6) this._deaths(v);
    }
    if (this.trace.length > 54) {
      const cut = Math.floor(b * 24) - 49;
      this.trace = this.trace.filter((p) => p.h > cut);
    }
  }

  /** One point per sim-hour of oxygen and carbon dioxide, taken along the way. */
  _sample(a, b, o0, o1, c0, c1) {
    const h0 = Math.ceil(a * 24 - 1e-9), h1 = Math.floor(b * 24 + 1e-9);
    for (let h = h0; h <= h1; h++) {
      const k = (b - a) < 1e-12 ? 0 : (h / 24 - a) / (b - a);
      this.trace.push({ h, o2: o0 + (o1 - o0) * k, co2: c0 + (c1 - c0) * k, lit: this.litAt(h / 24) });
    }
  }

  /**
   * Who cannot go on in this air, and when. Both thresholds are the same
   * change of air read from two sides: the snail is a much smaller animal than
   * the plant, so it is the one that goes first.
   */
  _deaths(day) {
    if (this.snailIn && this.snailAlive && this.o2 <= SNAIL_O2) {
      this.snailAlive = false;
      this.died.snail = day;
    }
    if (this.plantAlive && this.o2 <= PLANT_O2) {
      this.plantAlive = false;
      this.died.plant = day;
    }
  }

  /**
   * Photosynthesis, %/day. In a sealed jar the plant runs short of carbon
   * dioxide long before it runs short of light, so a nearly empty jar throttles
   * the light reaction down to what it needs just to keep itself.
   */
  makingAt(d) {
    if (!this.plantAlive) return 0;
    let base = 0;
    if (this.lamp === 'on') base = P_ON;
    else if (this.lamp === 'cycle' && this.litAt(d)) base = P_CYCLE;
    else return 0;
    return base * (0.15 + 0.85 * Math.min(1, this.co2 / CO2_FLOOR));
  }
  burningAt(d) {
    // The snail stops breathing the moment it dies, on the day it dies.
    if (this.snailIn && (!this.snailAlive ? d < this.died.snail : true)) {
      return (this.plantAlive || d < this.died.plant ? RP : 0) + RS;
    }
    return this.plantAlive ? RP : 0;
  }

  /**
   * 'dawn' or 'dusk' at the two marked instants, and '' everywhere else, so the
   * jar names a moment only when the learner can usefully stop there. Dawn is the
   * oxygen's low point, dusk its high one.
   */
  clock() {
    if (this.lamp !== 'cycle') return '';
    const h = this.hour();
    if (Math.abs(h - 0.25) < 0.015) return 'dawn';
    if (Math.abs(h - 0.75) < 0.015) return 'dusk';
    return '';
  }

  /** Strain on the snail, 0 (fine) to 1 (out of air). */
  strain() {
    if (!this.snailAlive) return 1;
    if (this.o2 > 14) return 0;
    return Math.max(0, Math.min(1, (14 - this.o2) / (14 - SNAIL_O2)));
  }
  plantStrain() {
    if (!this.plantAlive) return 1;
    if (this.o2 > 7) return 0;
    return Math.max(0, Math.min(1, (7 - this.o2) / (7 - PLANT_O2)));
  }

  /** Oxygen and carbon dioxide as the sensor prints them. */
  reading() {
    return { o2: this.o2.toFixed(1), co2: this.co2 < 1 ? this.co2.toFixed(2) : this.co2.toFixed(1) };
  }
  /** Whole days done, for a chip. */
  dayText() { return `${Math.min(this.days, Math.floor(this.day + 1e-6))}`; }
}

// -- Gas dots crossing the jar ---------------------------------------------------------

/**
 * Dots that show the two halves running: oxygen leaving the leaves for the
 * snail, carbon dioxide coming back the other way. Each dot arcs through the
 * open air above the plant and has a whole crossing, then it is gone, so
 * nothing piles up in the jar.
 *
 * step(d, o2Rate, co2Rate, o2Path, co2Path, rise)
 *   o2Rate / co2Rate  dots per second on each path
 *   a path is { x0, y0, x1, y1, bow, sway }: bow lifts the arc, sway drifts it
 *   rise: with nothing taking the carbon dioxide in, it climbs and fades
 */
export class GasFlow {
  constructor(seed = 11) {
    this.rnd = mulberry32(seed);
    this.dots = [];
    this.acc = 0;
  }
  reset() { this.dots = []; this.acc = 0; }

  step(d, o2Rate, co2Rate, o2Path, co2Path, rise = false) {
    const total = o2Rate + co2Rate;
    if (total <= 0) {
      // Nothing is being made, so there is no spawn time to bank: the dots
      // already in flight finish their crossing and the accumulator starts
      // clean next run, rather than bursting a backlog the moment it restarts.
      this.acc = 0;
      this._advanceDots(d, o2Path, co2Path, rise);
      return;
    }
    this.acc += d;
    while (this.acc > 1 / total && this.dots.length < 60) {
      this.acc -= 1 / total;
      this.dots.push({
        u: 0, up: this.rnd() < o2Rate / total,
        k: 0.62 + this.rnd() * 0.34, j: (this.rnd() - 0.5) * 12,
      });
    }
    this._advanceDots(d, o2Path, co2Path, rise);
  }

  /** Carry the dots on their way; nothing here is read back by the model. */
  _advanceDots(d, o2Path, co2Path, rise) {
    for (const p of this.dots) {
      p.u += (d / CROSS_S) * p.k;
      if (!p.up && rise) {
        p.x = co2Path.x0 + 24 * p.u + p.j * 0.6;
        p.y = co2Path.y0 - 170 * p.u;
      } else {
        const P = p.up ? o2Path : co2Path;
        p.x = P.x0 + (P.x1 - P.x0) * p.u + (P.sway ?? 0) * Math.sin(p.u * Math.PI);
        p.y = P.y0 + (P.y1 - P.y0) * p.u - (P.bow ?? 0) * Math.sin(p.u * Math.PI) + p.j * Math.sin(p.u * 3.1);
      }
    }
    this.dots = this.dots.filter((p) => p.u < 1);
  }
  count() { return this.dots.length; }

  draw(ctx, c, cols) {
    for (const p of this.dots) {
      const a = Math.sin(Math.min(1, p.u) * Math.PI);
      const r = 5.6;
      const col = p.up ? cols.o2 : cols.co2;
      ctx.globalAlpha = 0.45 + 0.55 * a;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.42);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, r - 1.7, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x - r * 0.34, p.y - r * 0.38, r * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// -- Backdrop and the lamp ---------------------------------------------------------------

/** The warm kitchen wall, the bench, and the plate the jar stands on. */
export function drawJarRoom(ctx, c) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 20, 332, JAR.y1 + 6);
  const w = JAR.w * 0.62, x = JAR.cx - w / 2, y = JAR.y1 - 4;
  rr(ctx, x, y + 6, w, 14, 7);
  ctx.fillStyle = darken(mix(c.labelMuted, c.bgSurface, 0.34), 0.4);
  ctx.fill();
  rr(ctx, x, y, w, 14, 7);
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.34);
  ctx.fill();
  rr(ctx, x + 8, y + 3, w - 16, 4, 2);
  ctx.fillStyle = lighten(mix(c.labelMuted, c.bgSurface, 0.34), 0.3);
  ctx.fill();
}

/** The shadow the raised jar leaves on its plate. */
export function drawJarShadow(ctx, c, lift) {
  if (lift < 2) return;
  const w = JAR.w * 0.62;
  ctx.beginPath();
  ctx.ellipse(JAR.cx, JAR.y1 - 3, w / 2 - 14 - lift * 0.4, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.18);
  ctx.fill();
}

/** A bench lamp over the jar. lit: the bulb burns. k: 0..1 how far through the crossing. */
export function drawLamp(ctx, c, lit, k = 0) {
  const x = JAR.cx, y = 74;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 24, 86, x - 30, 104);
  ctx.strokeStyle = darken(c.stroke, 0.15);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  // The shade, with a cushion and a lit lower lip.
  ctx.beginPath();
  ctx.moveTo(x - 34, 116);
  ctx.lineTo(x + 34, 116);
  ctx.lineTo(x + 18, 86);
  ctx.lineTo(x - 18, 86);
  ctx.closePath();
  ctx.fillStyle = darken(mix(c.stroke, c.bgSurface, 0.3), 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 34, 113);
  ctx.lineTo(x + 34, 113);
  ctx.lineTo(x + 18, 83);
  ctx.lineTo(x - 18, 83);
  ctx.closePath();
  ctx.fillStyle = mix(c.stroke, c.bgSurface, 0.55);
  ctx.fill();
  rr(ctx, x - 18, 111, 36, 5, 2.5);
  ctx.fillStyle = lighten(mix(c.stroke, c.bgSurface, 0.55), 0.3);
  ctx.fill();
  // The bulb.
  ctx.beginPath();
  ctx.arc(x, 118, 12, 0, Math.PI * 2);
  ctx.fillStyle = lit ? mix(c.bgDeep, c.warning, 0.2) : mix(c.bgSurface, c.stroke, 0.5);
  ctx.fill();
  if (lit) {
    ctx.beginPath();
    ctx.arc(x, 118, 21, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + k * 1.2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 25, 118 + Math.sin(a) * 25);
      ctx.lineTo(x + Math.cos(a) * 33, 118 + Math.sin(a) * 33);
      ctx.strokeStyle = alpha(c.warning, 0.7);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
}

/** The lamp's light on the jar. k: 0..1 strength, so it can breathe in and out. */
export function jarLight(ctx, c, k) {
  if (k <= 0.01) return;
  drawSunbeam(ctx, c, JAR.cx - 44, JAR.cx + 44, JAR.cx - 38, JAR.cx + 38, 124, JAR.y1, k * 1.15);
  ctx.beginPath();
  ctx.ellipse(JAR.cx, 190, JAR.w * 0.62, 96, 0, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.warning, 0.04 * k);
  ctx.fill();
}

// -- What lives in the jar -------------------------------------------------------------------

/** A small plant in soil, with a face on its top bud. strain 0..1, alive: false for the slump. */
export function drawPlant(ctx, c, cols, x, y, alive, strain, t, o = {}) {
  const s = o.s ?? 1;
  const green = alive ? cols.leaf : mix(cols.leaf, c.waste, 0.68);
  const sway = Math.sin(t * 1.6) * 3.4 * s;
  // Stem: a thick stroke with a lighter one laid over it.
  ctx.beginPath();
  ctx.moveTo(x, y + 2);
  ctx.quadraticCurveTo(x + sway * 0.4, y - 30 * s, x + sway, y - 62 * s);
  ctx.strokeStyle = darken(green, 0.32);
  ctx.lineWidth = 6 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 1.4 * s, y + 2);
  ctx.quadraticCurveTo(x + sway * 0.4 - 1.4 * s, y - 30 * s, x + sway - 1.4 * s, y - 62 * s);
  ctx.strokeStyle = lighten(green, 0.22);
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  // Five leaves, each a flat lens with a cushion and a highlight.
  const leaf = (lx, ly, rx, ry, rot) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 2, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(green, 0.34);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = green;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-rx * 0.28, -ry * 0.34, rx * 0.42, ry * 0.32, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = lighten(green, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-rx * 0.8, 0);
    ctx.lineTo(rx * 0.8, 0);
    ctx.strokeStyle = darken(green, 0.4);
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    ctx.restore();
  };
  leaf(x - 20 * s + sway * 0.35, y - 20 * s, 20 * s, 10 * s, -0.42);
  leaf(x + 20 * s + sway * 0.35, y - 26 * s, 20 * s, 10 * s, 0.42);
  leaf(x - 16 * s + sway * 0.6, y - 42 * s, 17 * s, 8.5 * s, -0.5);
  leaf(x + 15 * s + sway * 0.6, y - 48 * s, 16 * s, 8 * s, 0.55);
  // The bud, with a face on it.
  const bx = x + sway, by = y - 72 * s;
  ctx.beginPath();
  ctx.arc(bx, by + 3, 14 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(green, 0.36);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx, by, 14 * s, 0, Math.PI * 2);
  ctx.fillStyle = green;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(bx - 5.5 * s, by - 5.5 * s, 5 * s, 3.2 * s, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(green, 0.55);
  ctx.fill();
  const blink = Math.sin(t * 1.4) > 0.965 ? 0.2 : 1;
  for (const sg of [-1, 1]) {
    if (strain > 0.45 || !alive) {
      ctx.beginPath();
      ctx.moveTo(bx + sg * 3.4 * s, by - 6.6 * s);
      ctx.lineTo(bx + sg * 8 * s, by - 3.2 * s);
      ctx.moveTo(bx + sg * 8 * s, by - 6.6 * s);
      ctx.lineTo(bx + sg * 3.4 * s, by - 3.2 * s);
      ctx.strokeStyle = darken(green, 0.78);
      ctx.lineWidth = 2.2 * s;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(bx + sg * 5.6 * s, by - 4.4 * s, 2.6 * s, 3.4 * s * blink, 0, 0, Math.PI * 2);
      ctx.fillStyle = darken(green, 0.82);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx + sg * 5.6 * s + 0.9 * s, by - 5.4 * s, 1.1 * s, 0, Math.PI * 2);
      ctx.fillStyle = lighten(green, 0.9);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (alive && strain < 0.45) ctx.arc(bx, by + 2 * s, 5.4 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  else ctx.arc(bx, by + 7.5 * s, 4.4 * s, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.strokeStyle = darken(green, 0.72);
  ctx.lineWidth = 2.2 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(bx + sg * 10.5 * s, by + 3 * s, 3.2 * s, 1.9 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.s4, 0.2), 0.5);
    ctx.fill();
  }
}

/** A garden snail. strain 0..1, alive: false for the slump with x-eyes. */
export function drawSnail(ctx, c, cols, x, y, alive, strain, t, o = {}) {
  const s = o.s ?? 1;
  const body = alive ? cols.foot : mix(cols.foot, c.waste, 0.6);
  const shell = alive ? cols.shell : mix(cols.shell, c.waste, 0.6);
  const wob = Math.sin(t * 1.8) * 1.2 * s;
  // The foot.
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, y + 4 * s);
  ctx.quadraticCurveTo(x - 22 * s, y - 5 * s, x - 8 * s, y - 4 * s);
  ctx.quadraticCurveTo(x + 6 * s, y - 3 * s, x + 16 * s, y - 6 * s);
  ctx.quadraticCurveTo(x + 22 * s, y - 8 * s, x + 22 * s, y - 15 * s);
  ctx.lineTo(x + 27 * s, y - 15 * s);
  ctx.lineTo(x + 27 * s, y + 4 * s);
  ctx.closePath();
  ctx.fillStyle = darken(body, 0.28);
  ctx.fill();
  ctx.save();
  ctx.translate(0, -2.5 * s);
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, y + 4 * s);
  ctx.quadraticCurveTo(x - 22 * s, y - 5 * s, x - 8 * s, y - 4 * s);
  ctx.quadraticCurveTo(x + 6 * s, y - 3 * s, x + 16 * s, y - 6 * s);
  ctx.quadraticCurveTo(x + 22 * s, y - 8 * s, x + 22 * s, y - 15 * s);
  ctx.lineTo(x + 27 * s, y - 15 * s);
  ctx.lineTo(x + 27 * s, y + 4 * s);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.restore();
  // The shell: a flat coil with a cushion and a highlight.
  const sx = x - 2 * s, sy = y - 12 * s, R = 15 * s;
  ctx.beginPath();
  ctx.arc(sx, sy + 3, R, 0, Math.PI * 2);
  ctx.fillStyle = darken(shell, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx, sy, R, 0, Math.PI * 2);
  ctx.fillStyle = shell;
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(sx + R * 0.1, sy - R * 0.9);
  ctx.quadraticCurveTo(sx + R * 0.85, sy - R * 0.55, sx + R * 0.6, sy + R * 0.15);
  ctx.strokeStyle = darken(shell, 0.42);
  ctx.lineWidth = 3.4 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(sx - R * 0.36, sy - R * 0.42, R * 0.3, R * 0.2, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(shell, 0.5);
  ctx.fill();
  // Eye stalks.
  const top = y - 15 * s;
  for (const sg of [-1, 1]) {
    const ex = x + 22 * s + sg * 4 * s, ey = top - 11 * s + (sg > 0 ? 1 : 0);
    ctx.beginPath();
    ctx.moveTo(x + 18 * s, y - 12 * s);
    ctx.quadraticCurveTo(x + 20 * s, ey + 5 * s, ex, ey);
    ctx.strokeStyle = darken(body, 0.2);
    ctx.lineWidth = 3.2 * s;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ex, ey, 4.4 * s, 0, Math.PI * 2);
    ctx.fillStyle = darken(body, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex, ey, 2.9 * s, 0, Math.PI * 2);
    ctx.fillStyle = alive ? lighten(cols.foot, 0.8) : mix(cols.foot, c.waste, 0.4);
    ctx.fill();
    if (alive && strain < 0.5) {
      ctx.beginPath();
      ctx.arc(ex + 0.9 * s, ey + 0.4 * s, 1.3 * s, 0, Math.PI * 2);
      ctx.fillStyle = darken(cols.shell, 0.8);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(ex - 2 * s, ey - 2 * s);
      ctx.lineTo(ex + 2 * s, ey + 2 * s);
      ctx.moveTo(ex + 2 * s, ey - 2 * s);
      ctx.lineTo(ex - 2 * s, ey + 2 * s);
      ctx.strokeStyle = darken(body, 0.55);
      ctx.lineWidth = 1.8 * s;
      ctx.stroke();
    }
  }
  if (alive && strain > 0.3) {
    // Gasping: sweat beads above the head.
    const n = Math.round(1 + strain * 2);
    for (let i = 0; i < n; i++) {
      const u = (t * 0.8 + i / 3) % 1;
      ctx.beginPath();
      ctx.ellipse(x + 30 * s + i * 6 * s, y - 30 * s - u * 16 * s, 2.2 * s, 3.2 * s, 0, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s7, 0.85);
      ctx.fill();
    }
  }
  if (!alive) {
    ctx.beginPath();
    ctx.arc(x - 14 * s, y - 4 * s, 3.4 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(body, 0.55);
    ctx.lineWidth = 2 * s;
    ctx.stroke();
  }
}

/** The bed of soil the plant stands in, and the little pool beside it. */
export function drawJarBase(ctx, c, cols) {
  const sx0 = JAR.soilX0, sx1 = JAR.x1() - 4, sy = JAR.soilY, fy = JAR.y1 - 5;
  // The pool, on the bare floor of the jar where the snail walks.
  ctx.beginPath();
  ctx.ellipse(JAR.waterX, fy - 2, 17, 5.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.water, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(JAR.waterX, fy - 3.5, 11, 2.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.water, 0.62);
  ctx.fill();
  // Soil, with a cushion and a lit top edge.
  ctx.beginPath();
  ctx.moveTo(sx0, sy + 5);
  ctx.lineTo(sx0, sy);
  ctx.quadraticCurveTo((sx0 + sx1) / 2, sy - 6, sx1, sy);
  ctx.lineTo(sx1, fy + 3);
  ctx.lineTo(sx0, fy + 3);
  ctx.closePath();
  ctx.fillStyle = darken(cols.soil, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sx0, sy + 2);
  ctx.lineTo(sx0, sy);
  ctx.quadraticCurveTo((sx0 + sx1) / 2, sy - 6, sx1, sy);
  ctx.lineTo(sx1, fy);
  ctx.lineTo(sx0, fy);
  ctx.closePath();
  ctx.fillStyle = cols.soil;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sx0 + 8, sy - 1);
  ctx.quadraticCurveTo((sx0 + sx1) / 2, sy - 6, sx1 - 8, sy - 1);
  ctx.strokeStyle = cols.soilTop;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  // Grit: a few pale specks, so the bed reads as soil and not a grey block.
  const grit = [[0.16, 0.36, 3.2], [0.34, 0.62, 2.4], [0.52, 0.3, 2.8], [0.68, 0.55, 3.4], [0.86, 0.36, 2.2], [0.44, 0.78, 2.6], [0.74, 0.74, 2]];
  for (const [u, v, r] of grit) {
    const gx = sx0 + (sx1 - sx0) * u, gy = sy + (fy - sy) * v;
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fillStyle = alpha(cols.soilTop, 0.75);
    ctx.fill();
  }
}
JAR.x0 = () => JAR.cx - JAR.w / 2;
JAR.x1 = () => JAR.cx + JAR.w / 2;
JAR.y0 = () => JAR.y1 - JAR.h;

/** The sealed glass: the bell, its rim, its shoulder, and the lid. */
export function drawJarGlass(ctx, c, cols) {
  const x0 = JAR.x0(), x1 = JAR.x1(), y0 = JAR.y0(), y1 = JAR.y1;
  const r = (x1 - x0) / 2;
  ctx.beginPath();
  ctx.moveTo(x0, y1);
  ctx.lineTo(x0, y0 + r);
  ctx.arc(x0 + r, y0 + r, r, Math.PI, 0);
  ctx.lineTo(x1, y1);
  ctx.closePath();
  ctx.fillStyle = alpha(cols.glass, 0.1);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0, y0 + r * 1.4);
  ctx.quadraticCurveTo(x0 + 2, y0 + r * 0.7, x0 + r * 0.55, y0 + r * 0.42);
  ctx.strokeStyle = alpha(lighten(cols.glass, 0.6), 0.75);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0, y1);
  ctx.lineTo(x0, y0 + r);
  ctx.arc(x0 + r, y0 + r, r, Math.PI, 0);
  ctx.lineTo(x1, y1);
  ctx.closePath();
  ctx.strokeStyle = alpha(cols.glass, 0.85);
  ctx.lineWidth = 4;
  ctx.stroke();
  // The rim, and the lid that caps the dome.
  rr(ctx, x0 - 7, y1 - 9, x1 - x0 + 14, 11, 5);
  ctx.fillStyle = alpha(cols.glass, 0.9);
  ctx.fill();
  const lw = (x1 - x0) * 0.34;
  rr(ctx, x0 + r - lw / 2, y0 - 14, lw, 15, 6);
  ctx.fillStyle = darken(mix(c.wood, c.bgSurface, 0.25), 0.4);
  ctx.fill();
  rr(ctx, x0 + r - lw / 2, y0 - 18, lw, 15, 6);
  ctx.fillStyle = mix(c.wood, c.bgSurface, 0.25);
  ctx.fill();
  rr(ctx, x0 + r - lw / 2 + 6, y0 - 15, lw - 12, 4, 2);
  ctx.fillStyle = lighten(c.wood, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x0 + r, y0 - 22, 7, 0, Math.PI * 2);
  ctx.fillStyle = darken(mix(c.wood, c.bgSurface, 0.25), 0.2);
  ctx.fill();
}

// -- Readouts -------------------------------------------------------------------------------

/** A bar that fills 0..1 of its length, with a cushion and a lit lower lip. */
export function gasBar(ctx, c, x, y, w, h, frac, col) {
  rr(ctx, x, y + 4, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.25);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.35);
  ctx.fill();
  const fw = Math.max(h, w * Math.max(0, Math.min(1, frac)));
  stadium(ctx, x + 2, y + 4, fw - 4, h - 4);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  stadium(ctx, x + 2, y + 2, fw - 4, h - 4);
  ctx.fillStyle = col;
  ctx.fill();
  if (fw > 24) {
    rr(ctx, x + 6, y + 5, Math.min(fw - 12, w * 0.4), 3.5, 2);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
  }
}

/** Sugar: the plant's starch store, in days of both burnings. */
export function sugarBar(ctx, c, x, y, w, h, frac, cols) {
  const segs = 10;
  rr(ctx, x, y, w, h, 7);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3);
  ctx.fill();
  const cw = (w - 8) / segs;
  for (let i = 0; i < segs; i++) {
    const on = i < Math.round(frac * segs);
    rr(ctx, x + 4 + i * cw + 1, y + 4, cw - 3, h - 8, 2.5);
    ctx.fillStyle = on ? darken(cols.sugar, 0.32) : mix(c.bgSurface, c.stroke, 0.55);
    ctx.fill();
    if (on) {
      rr(ctx, x + 4 + i * cw + 1, y + 3, cw - 3, h - 8, 2.5);
      ctx.fillStyle = cols.sugar;
      ctx.fill();
    }
  }
}

/** Oxygen over the last 48 hours, with the lamp's day and night shaded behind it. */
export function stripChart(ctx, c, trace, cols, o = {}) {
  const litAt = o.litAt ?? ((d) => (d % 1) < 0.5);
  const x = o.x, y = o.y, w = o.w, h = o.h;
  const x0 = x + 4, y0 = y + 4, w0 = w - 8, h0 = h - 8;
  rr(ctx, x, y + 4, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.4);
  ctx.fill();
  if (!trace.length) return;
  const span = 48;
  const hNow = trace[trace.length - 1].h;
  const from = hNow - span;
  const pts = trace.filter((p) => p.h >= from);
  if (pts.length < 2) return;
  let lo = Infinity, hi = -Infinity;
  for (const p of pts) { lo = Math.min(lo, p.o2); hi = Math.max(hi, p.o2); }
  const pad = Math.max(0.25, (hi - lo) * 0.35);
  lo -= pad; hi += pad;
  // Day and night, banded behind the line.
  for (let hh = Math.ceil(from); hh <= hNow; hh++) {
    if (hh % 24 === 0) continue;
    const lit = litAt(hh / 24);
    const bx0 = x0 + ((hh - from) / span) * w0;
    const bx1 = x0 + ((hh + 1 - from) / span) * w0;
    ctx.beginPath();
    const ex0 = Math.max(x0, bx0), ex1 = Math.min(x0 + w0, bx1);
    if (ex1 > ex0) ctx.rect(ex0, y0, ex1 - ex0, h0);
    ctx.fillStyle = lit ? mix(c.bgDeep, c.warning, 0.2) : mix(c.bgDeep, c.s5, 0.3);
    ctx.fill();
  }
  // The oxygen line.
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = x0 + ((p.h - from) / span) * w0;
    const py = y0 + h0 - ((p.o2 - lo) / (hi - lo)) * h0;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  });
  ctx.strokeStyle = cols.o2;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  // The present, as a dot on the line.
  const last = pts[pts.length - 1];
  const lx = x0 + ((last.h - from) / span) * w0;
  const ly = y0 + h0 - ((last.o2 - lo) / (hi - lo)) * h0;
  ctx.beginPath();
  ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = cols.o2;
  ctx.fill();
  return { lo, hi };
}

/** A card of readings, one line each, filled as the run gives them up. */
export function readingCard(ctx, c, x, y, w, h, title, rows, o = {}) {
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, title, x + 10, y + 17, { bg: c.accent, size: 14, align: 'left' });
  if (!rows.length) {
    pill(ctx, c, o.empty ?? 'nothing read yet', x + w / 2, y + h - 24, { bg: mix(c.bgSurface, c.stroke, 0.45), size: 14, ink: c.labelMuted });
    return;
  }
  const n = Math.min(rows.length, o.max ?? 4);
  const first = rows.length - n;
  for (let i = 0; i < n; i++) {
    const r = rows[first + i];
    const pop = r.pop ?? 9;
    if (pop < 0) continue;
    const ry = y + 46 + i * 25;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (pop / 0.35) * 1.6);
    ctx.fillStyle = r.col ?? c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.a, x + 16, ry);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'right';
    ctx.fillText(r.b, x + w - 16, ry);
    ctx.restore();
  }
}

/** The sun and moon on a 24-hour ring: where the lamp is in the day. */
export function dayRing(ctx, c, x, y, r, dayFrac, lit, o = {}) {
  ctx.beginPath();
  ctx.arc(x, y, r + 4, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.stroke, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  const a = (dayFrac - 0.5) * Math.PI * 2;
  const bx = x + Math.sin(a) * r, by = y - Math.cos(a) * r;
  if (lit) {
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const sa = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(sa) * 12, by + Math.sin(sa) * 12);
      ctx.lineTo(bx + Math.cos(sa) * 16, by + Math.sin(sa) * 16);
      ctx.strokeStyle = alpha(c.warning, 0.75);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(bx, by, 8, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.7);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx + 3.5, by - 2, 7, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.7);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.stroke, 0.9);
  ctx.fill();
}

// -- The two halves of the loop, as a picture ----------------------------------------------

/** A molecule token: sugar (a hexagon), oxygen (O2), carbon dioxide (O=C=O), water. */
export function speciesToken(ctx, c, cols, kind, x, y, s = 1, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const atom = (ax, ay, r, col, letter) => {
    ctx.beginPath();
    ctx.arc(ax, ay + 2, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ax, ay, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    if (letter) {
      ctx.beginPath();
      ctx.arc(ax - r * 0.32, ay - r * 0.34, r * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.55);
      ctx.fill();
    }
  };
  if (kind === 'sugar') {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * 17 * s, py = y + Math.sin(a) * 17 * s;
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = darken(cols.sugar, 0.3);
    ctx.fill();
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * 17 * s, py = y - 1.5 + Math.sin(a) * 17 * s;
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = cols.sugar;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - 6 * s, y - 8 * s, 4 * s, 2.4 * s, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(cols.sugar, 0.5);
    ctx.fill();
  } else if (kind === 'o2') {
    ctx.beginPath();
    ctx.moveTo(x - 9 * s, y - 9 * s);
    ctx.lineTo(x + 9 * s, y + 9 * s);
    ctx.strokeStyle = mix(c.bgDeep, c.stroke, 0.6);
    ctx.lineWidth = 5 * s;
    ctx.stroke();
    atom(x - 11 * s, y - 11 * s, 10 * s, cols.o2, true);
    atom(x + 11 * s, y + 11 * s, 10 * s, cols.o2, true);
  } else if (kind === 'co2') {
    ctx.beginPath();
    ctx.moveTo(x - 15 * s, y);
    ctx.lineTo(x + 15 * s, y);
    ctx.strokeStyle = mix(c.bgDeep, c.stroke, 0.6);
    ctx.lineWidth = 5 * s;
    ctx.stroke();
    atom(x - 22 * s, y, 9 * s, cols.co2, true);
    atom(x, y, 11 * s, cols.co2, true);
    atom(x + 22 * s, y, 9 * s, cols.co2, true);
  } else if (kind === 'h2o') {
    atom(x, y, 10 * s, cols.co2, true);
    ctx.beginPath();
    ctx.moveTo(x - 7 * s, y - 5 * s);
    ctx.lineTo(x - 16 * s, y - 13 * s);
    ctx.moveTo(x + 7 * s, y - 5 * s);
    ctx.lineTo(x + 16 * s, y - 13 * s);
    ctx.strokeStyle = mix(c.bgDeep, c.stroke, 0.6);
    ctx.lineWidth = 4 * s;
    ctx.stroke();
    atom(x - 18 * s, y - 14 * s, 6 * s, mix(c.label, c.bgDeep, 0.25), false);
    atom(x + 18 * s, y - 14 * s, 6 * s, mix(c.label, c.bgDeep, 0.25), false);
  }
  ctx.restore();
}

/** A thick arrow with a head, drawn as a filled path (no line-width surprises). */
export function fatArrow(ctx, x1, y1, x2, y2, col, w = 6, head = 13) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - Math.cos(a) * head * 0.9, by = y2 - Math.sin(a) * head * 0.9;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(bx - Math.sin(a) * w * 0.5, by + Math.cos(a) * w * 0.5);
  ctx.lineTo(bx + Math.sin(a) * w * 0.5, by - Math.cos(a) * w * 0.5);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(bx - Math.sin(a) * head * 0.5, by + Math.cos(a) * head * 0.5);
  ctx.lineTo(bx + Math.sin(a) * head * 0.5, by - Math.cos(a) * head * 0.5);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
}

/** A thick curved arrow: the shaft as a stroke, the head as a filled path. */
export function curveArrow(ctx, x1, y1, x2, y2, bow, col, w = 4, head = 12) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - bow;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
  // The head, pointing along the tangent where the curve ends.
  const a = Math.atan2(y2 - my, x2 - mx);
  const hx = x2 - Math.cos(a) * head, hy = y2 - Math.sin(a) * head;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(hx - Math.sin(a) * head * 0.5, hy + Math.cos(a) * head * 0.5);
  ctx.lineTo(hx + Math.sin(a) * head * 0.5, hy - Math.cos(a) * head * 0.5);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
}

/**
 * A slope against a dashed level: stored energy climbing on light, or running
 * down as it is spent. rise: true means the right-hand end is uphill.
 * The sugar coin starts on the level and finishes where the slope takes it.
 */
export function drawSlope(ctx, c, x, y, w, rise, col, o = {}) {
  const drop = o.drop ?? 32;
  const xa = x, xb = x + w;
  const ya = rise ? y + drop : y;      // where the coin starts
  const yb = rise ? y : y + drop;      // where it ends up
  // The level it started from, dashed, and a plinth under the whole thing.
  ctx.beginPath();
  ctx.moveTo(x - 8, y);
  ctx.lineTo(xb + 8, y);
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x - 8, y + drop + 9);
  ctx.lineTo(xb + 8, y + drop + 9);
  ctx.strokeStyle = alpha(c.stroke, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  // The slope itself, a thick band with a cushion under it.
  ctx.beginPath();
  ctx.moveTo(xa, ya + 4);
  ctx.lineTo(xb, yb + 4);
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(xa, ya);
  ctx.lineTo(xb, yb);
  ctx.strokeStyle = col;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  // The way along it.
  const ax = xa + (xb - xa) * 0.34, ay = ya + (yb - ya) * 0.34;
  const bx = xa + (xb - xa) * 0.72, by = ya + (yb - ya) * 0.72;
  fatArrow(ctx, ax, ay, bx, by, lighten(col, 0.55), 3, 10);
  // The sugar coin, where the slope leaves it.
  const cx = rise ? xb - 16 : xa + 16;
  const cy = rise ? yb - 14 : yb + 14;
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * 11, py = cy + Math.sin(a) * 11;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * 11, py = cy - 1.4 + Math.sin(a) * 11;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = lighten(col, 0.2);
  ctx.fill();
}

/** A little padlock, for the answer Ajji has not given yet. */
export function drawLock(ctx, c, x, y, s = 1) {
  ctx.beginPath();
  ctx.arc(x, y - 8 * s, 8 * s, Math.PI, 0);
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 4 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  rr(ctx, x - 12 * s, y - 8 * s, 24 * s, 20 * s, 5 * s);
  ctx.fillStyle = darken(c.labelMuted, 0.25);
  ctx.fill();
  rr(ctx, x - 12 * s, y - 11 * s, 24 * s, 20 * s, 5 * s);
  ctx.fillStyle = c.labelMuted;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 1 * s, 3 * s, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
}

/** A globe, for the preview that scales the jar up to the planet. */
export function drawGlobe(ctx, c, x, y, r, t, o = {}) {
  const k = o.living ?? 1;
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.water, 0.4);
  ctx.fill();
  const land = mix(c.mold, c.wood, 0.15);
  blob(ctx, x - r * 0.22, y - r * 0.16, r * 0.42, r * 0.34, 6, 0.12 * k, t * 0.4);
  ctx.fillStyle = darken(land, 0.2);
  ctx.fill();
  blob(ctx, x - r * 0.22, y - r * 0.2, r * 0.42, r * 0.34, 6, 0.12 * k, t * 0.4);
  ctx.fillStyle = k > 0.5 ? land : mix(land, c.waste, 0.7);
  ctx.fill();
  blob(ctx, x + r * 0.42, y + r * 0.3, r * 0.3, r * 0.24, 6, 0.14 * k, t * 0.4 + 1.7);
  ctx.fillStyle = darken(land, 0.2);
  ctx.fill();
  blob(ctx, x + r * 0.42, y + r * 0.26, r * 0.3, r * 0.24, 6, 0.14 * k, t * 0.4 + 1.7);
  ctx.fillStyle = k > 0.5 ? land : mix(land, c.waste, 0.7);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.34, y - r * 0.42, r * 0.28, r * 0.16, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.5);
  ctx.fill();
}

/** A row of chained chips, each measured before the next is placed. */
export function chipRow(ctx, c, items, x, y, o = {}) {
  let px = x;
  for (const it of items) {
    const r = pill(ctx, c, it.text, px, y, {
      bg: it.bg ?? c.labelMuted, size: it.size ?? 14, align: 'left',
      alpha: it.alpha ?? o.alpha, scale: o.scale, ink: it.ink,
    });
    px += r.w * (o.scale ?? 1) + (o.gap ?? 8);
  }
  return px;
}

/** The two little lives, as chips. out: the snail is standing on the bench. */
export function lifeChips(ctx, c, plant, snail, y, x = 0, out = false) {
  let px = x;
  const p = pill(ctx, c, plant ? 'plant: alive' : 'plant: dead', px, y, { bg: plant ? c.good : c.bad, size: 14, align: 'left' });
  px += p.w + 8;
  const txt = !snail ? 'snail: dead' : out ? 'snail: out' : 'snail: in the jar';
  const bg = !snail ? c.bad : out ? c.accent : c.good;
  pill(ctx, c, txt, px, y, { bg, size: 14, align: 'left' });
  return px;
}
