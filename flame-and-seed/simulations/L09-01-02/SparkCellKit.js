/**
 * SparkCellKit - the Flame and Seed's L09-01-02 bench, "the loop": the cell
 * bubble on the bench, the six parts you can take away one at a time, the run
 * of a hundred hours each removal gets, and the Prologue's deck of cards each
 * failure is matched against. Not a scene: no class here extends a simulation.
 *
 * The deck is the course's own (see simulations/shared/AliveKit.js and the
 * Prologue, blk-l00-01-01-s02): a candle flame, a moong seed from the dabba,
 * a salt crystal, a mule, a bowl of dahi, a virus, a robot vacuum cleaner and
 * a monsoon cloud, plus the three the notebooks add - the live seed, the boiled
 * seed and the dormant seed. The arrows of the loop are the course's six:
 *   a wall / energy caught in steps / a tape / machines built from the tape /
 *   copying / a kind that changes.
 *
 * Numbers here are the scene's own and are stated on the Lens card: every
 * removal runs HOURS = 100 hours, compressed into RUN_S seconds on screen.
 * The readouts are the bench's own test from the previous lesson: the inside
 * staying different from the outside, the coins recharged, the proteins made,
 * the tape copied, and a second copy that also passes.
 *
 * Colours come from theme tokens only; flat fills, one darker cushion, one
 * lighter highlight.
 */
import {
  W, H, alpha, mix, darken, lighten, font, rr, ellipse, blob, pill, sparkle,
  mulberry32, outBack, drawCard, drawFlame, drawMicrobe,
} from '../shared/StoryKit.js';
import { drawBilayer, ringPts } from '../L05-03-01/MacrophageKit.js';

export * from '../shared/StoryKit.js';

// -- Numbers -------------------------------------------------------------------

/** Each removal runs a hundred hours (the Lens line), in this many seconds. */
export const HOURS = 100;
export const RUN_S = 9.0;
export const HP_S = HOURS / RUN_S;          // hours per second on screen

/** The bench, in design coordinates. */
export const BENCH = { x: 200, y: 292, r: 108 };
export const RECORD = { x: 392, y: 30, w: 272, h: 456, rowH: 70 };

/** The Prologue's deck: id, the short tag the scene shows, and the arrows it lacks. */
export const DECK = {
  flame: { tag: 'flame', lacks: 'a wall', blurb: 'no wall' },
  boiled: { tag: 'boiled seed', lacks: 'machines folded', blurb: 'no machines' },
  dryseed: { tag: 'dry seed', lacks: 'nothing; every arrow paused', blurb: 'paused' },
  mule: { tag: 'mule', lacks: 'copying', blurb: 'no second' },
  machine: { tag: 'a machine', lacks: 'nothing, if it were built', blurb: 'not yet built' },
  seed: { tag: 'live seed', lacks: '', blurb: 'all six' },
  salt: { tag: 'salt crystal', lacks: 'a tape', blurb: 'a pattern' },
  virus: { tag: 'a virus', lacks: 'a wall', blurb: 'a tape in a coat' },
  robot: { tag: 'robot vacuum', lacks: 'a tape', blurb: 'a program, a battery' },
  cloud: { tag: 'monsoon cloud', lacks: 'a wall', blurb: 'water and air' },
  none: { tag: 'no card', lacks: '', blurb: 'none fits' },
};

/** The failures the removals match, in the order the record reads them. */
export const PICKS = ['flame', 'mule', 'dryseed', 'boiled', 'none'];
/** The colour a card is drawn and chipped in, all from the theme. */
export const CARD_COL = (c, id) => ({
  flame: c.flame, boiled: c.mold, dryseed: c.labelMuted, mule: c.wood,
  machine: c.s5, seed: c.good, none: c.labelMuted,
  salt: c.glass, virus: c.s4, robot: c.s7, cloud: c.s6,
}[id] ?? c.s5);

/**
 * The order the removals are read in, the order s02 gives them. `card` is null
 * where the bench's failure is not one of the Prologue's cards at all, and the
 * record then shows the "no card fits" face. `opt` and `head` exist only where
 * the row cannot be named with "no <short>": too much heat is added, not taken.
 */
export const REMOVALS = [
  {
    id: 'turbine', chip: 'turbine + steps', short: 'turbine',
    gone: 'the turbine and the staircase', part: 'turbine',
    card: null,                                    // a cell out of energy: not a card
    fails: 'the till is empty',
  },
  {
    id: 'wall', chip: 'the wall', short: 'wall',
    gone: 'the wall, and the staircase out with it', part: 'wall',
    card: 'flame',
    fails: 'burned once, then gone',
  },
  {
    id: 'tape', chip: 'the tape', short: 'tape',
    gone: 'the tape', part: 'tape',
    card: null,                                    // a red blood cell: not a card
    fails: 'machines wore out',
  },
  {
    id: 'copyist', chip: 'the copyist', short: 'copyist',
    gone: 'the copyist', part: 'copyist',
    card: 'mule',
    fails: 'one span, no second',
  },
  {
    id: 'supply', chip: 'sugar and light', short: 'supply',
    gone: 'the sugar and the light', part: 'supply',
    card: null,                                    // starvation, twice over: not a card
    fails: 'the coins are spent',
  },
  {
    id: 'water', chip: 'the water', short: 'water',
    gone: 'the water', part: 'water',
    card: 'dryseed',
    fails: 'nothing spent',
  },
  {
    id: 'heat', chip: 'the heat', short: 'heat',
    opt: 'too much heat', head: 'too much heat',
    gone: 'the fold in the machines', part: 'heat',
    card: 'boiled',
    fails: 'the fold came apart',
  },
  {
    id: 'pumps', chip: 'the pumps', short: 'pumps',
    gone: 'the pumps', part: 'pumps',
    card: null,                                    // the slide names no card here
    fails: 'alive, and useless',
  },
];

export const REMOVAL_IDS = REMOVALS.map((r) => r.id);
export const byId = (id) => REMOVALS.find((r) => r.id === id) || null;
/** The label a removal carries in the dial, and the one over the bench. */
export const optLabel = (r) => r?.opt ?? r?.short ?? '';
export const headLabel = (r) => r?.head ?? (r ? `no ${r.short}` : 'the passing set');

/** What the beat tells the learner to take away next; 'tape' beat runs twice. */
export const BEAT_REMOVALS = {
  0: null,
  1: ['turbine'],
  2: ['wall'],
  3: ['tape', 'copyist'],
  4: ['supply'],
  5: ['water'],
  6: ['heat'],
  7: ['pumps'],
};

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ramp = (h, at, over) => clamp01((h - at) / over);

// -- The run ---------------------------------------------------------------------

/**
 * One removal, run for a hundred hours. h() reads every number straight off
 * the hours, so a run is deterministic and always ends; step(d) only advances
 * the clock and reports when the run is over.
 *
 *   coins   ATP in the till, 0..1
 *   inside  how different the inside is from the outside, 0..1
 *   mach    folded machines still working, 0..1
 *   copies  tape copies made
 *   second  a second bubble made that also passes
 *   flare   the brief burn (no wall), 0..1
 *   gone    how much has drifted out (no wall), 0..1
 */
export class Run {
  constructor(part = null) {
    this.reset(part);
  }

  reset(part = null) {
    this.part = part;                 // the removal id, or null for the passing set
    this.h = 0;                       // hours, 0..HOURS
    this.t = 0;                       // seconds on screen
    this.running = false;
    this.done = false;
    this.firedAt = -1;                // hours at which the failure was logged
    return this;
  }

  start(part = this.part) {
    this.reset(part);
    this.running = true;
    return this;
  }

  /** Advance by d seconds; returns true on the frame the hundred hours end. */
  step(d) {
    if (!this.running || this.done) return false;
    this.t += d;
    this.h = Math.min(HOURS, this.h + d * HP_S);
    if (this.h >= HOURS) {
      this.done = true;
      this.running = false;
      return true;
    }
    return false;
  }

  /** The till: coins made by the turbine, spent by the pumps and the copyist. */
  coins() {
    const h = this.h;
    if (!this.part) return 0.55 + 0.35 * (0.5 + 0.5 * Math.sin(h * 0.42));
    switch (this.part) {
      case 'turbine': return Math.max(0, 0.18 - h * 0.014);        // the last ATP, gone by h 13
      case 'wall':    return 0.85 * (1 - this.gone());
      case 'tape':    return this.mach() > 0 ? 0.55 + 0.3 * (0.5 + 0.5 * Math.sin(h * 0.42))
                                            : Math.max(0, 0.5 - (h - 58) * 0.012);
      case 'copyist': return 0.6 + 0.3 * (0.5 + 0.5 * Math.sin(h * 0.42));
      case 'supply':  return Math.max(0, 0.55 - h * 0.0075);       // the fire goes out slowly
      case 'water':   return 0.75;                                 // loaded, and nothing spent
      case 'heat':    return Math.max(0, 0.85 - h * 0.06);         // an unfolded fold catches nothing
      case 'pumps':   return Math.min(1, 0.4 + h * 0.006);         // made, and never spent
      default:        return 0.5;
    }
  }

  /** Inside against outside. The pumps hold it up; the wall is what holds it in. */
  inside() {
    const h = this.h;
    if (!this.part) return 0.95;
    switch (this.part) {
      case 'turbine': return this.coins() > 0 ? 1 : Math.max(0, 1 - (h - 13) * 0.035);
      case 'wall':    return 0;                                    // no wall: nothing to differ
      case 'tape':    return this.mach() > 0 ? 1 : Math.max(0, 1 - (h - 58) * 0.02);
      case 'copyist': return 0.95;
      case 'supply':  return Math.max(0, 0.85 - h * 0.011);
      case 'water':   return 0.95;                                 // held, and nothing happening
      case 'heat':    return Math.max(0, 1 - h * 0.05);            // nothing to hold it with
      case 'pumps':   return Math.max(0, 1 - h * 0.11);            // the inside levels
      default:        return 0.5;
    }
  }

  /** Folded machines: worn by use, mended from the tape, or just left alone. */
  mach() {
    const h = this.h;
    if (!this.part) return 0.9;
    switch (this.part) {
      case 'turbine': return 0.9;                                  // still folded, doing nothing
      case 'wall':    return 0.9 * (1 - this.gone());
      case 'tape':    return Math.max(0, 1 - h / 58);              // nothing replaces them
      case 'copyist': return 0.9;
      case 'supply':  return 0.85;                                 // intact, and idle
      case 'water':   return 0.9;                                  // intact, and idle
      case 'heat':    return 0.9 * (1 - ramp(h, 0, 8));            // the fold comes apart
      case 'pumps':   return 0.9;
      default:        return 0.5;
    }
  }

  /** How much has drifted out of a wall-less bubble. */
  gone() { return this.part === 'wall' ? ramp(this.h, 0, 8) : 0; }

  /** The brief burn, with no wall and no load: sugar meets oxygen at once. */
  flare() {
    if (this.part !== 'wall') return 0;
    return Math.sin(clamp01(ramp(this.h, 1, 11)) * Math.PI);
  }

  /** Tape copies the copyist has made. */
  copies() {
    if (!this.part) return this.h >= 40 ? 1 : 0;
    return 0;
  }

  /** A second bubble that also passes: the bench's own test. */
  second() {
    if (!this.part) return this.h >= 70 ? 1 : 0;
    return 0;
  }

  /** Did this run close the loop? Only the passing set does. */
  alive() {
    return !this.part && this.inside() > 0.5 && this.h >= HOURS && this.second() > 0.5;
  }

  /** The first thing that gave out, in the words the bench prints. */
  firstFail() {
    const h = this.h;
    if (!this.part) return h < 40 ? 'still running' : h < 70 ? 'coins recharged' : 'second copy alive';
    switch (this.part) {
      case 'turbine': return this.coins() > 0 ? 'the till is emptying' : 'the pumps stopped';
      case 'wall':    return this.flare() > 0.25 ? 'sugar met oxygen' : 'the parts drifted apart';
      case 'tape':    return 'the machines wore out';
      case 'copyist': return 'the span ended, no second';
      case 'supply':  return this.coins() > 0 ? 'the fire is going out' : 'the coins are spent';
      case 'water':   return 'nothing spent, nothing started';
      case 'heat':    return this.mach() > 0 ? 'the fold is coming apart' : 'the machines are unfolded';
      case 'pumps':   return this.inside() > 0 ? 'the inside is levelling' : 'the coins pile up';
      default:        return '';
    }
  }

  /** A held number for the readout, so the canvas never redraws a live value. */
  snapshot() {
    return {
      coins: this.coins(), inside: this.inside(), mach: this.mach(),
      copies: this.copies(), second: this.second(), hour: Math.floor(this.h),
      unfold: this.part === 'heat' ? clamp01(1 - this.mach() / 0.9) : 0,
    };
  }
}

// -- The bubble -------------------------------------------------------------------

/** The inside of the bubble: a warm fluid, a shade darker than the wall's inside. */
export function cytoCol(c) { return mix(c.bgSurface, c.s5, 0.42); }
export function cytoHi(c) { return lighten(cytoCol(c), 0.3); }

/**
 * The bilayer bubble, drawn as the course draws a wall: the Book V molecules,
 * heads out on both faces, tails meeting in the middle. o:
 *   missing  true paints only the cushion, so the leak reads
 *   gone     0..1 how far the contents have drifted (fades the fill)
 */
export function drawWall(ctx, c, x, y, r, o = {}) {
  const band = o.band ?? 18;
  ctx.save();
  if (o.missing) {
    ctx.beginPath();
    ctx.arc(x + 3, y + 5, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    ctx.setLineDash([9, 8]);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.labelMuted, 0.55);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }
  const gone = o.gone ?? 0;
  if (gone > 0) ctx.globalAlpha = 1 - gone * 0.75;
  drawBilayer(ctx, c, ringPts(x, y, r, 44), { closed: true, band, bead: 3.6, pitch: 15 });
  ctx.restore();
}

/** The fluid and the wall together, in one call: fill, cushion, membrane. */
export function drawBubble(ctx, c, x, y, r, o = {}) {
  const gone = o.gone ?? 0;
  ctx.save();
  ctx.save();
  if (o.missing) ctx.globalAlpha = 0.3;
  else if (gone > 0) ctx.globalAlpha = 1 - gone * 0.6;
    // Cushion under the fluid, then the fluid, then one lighter crescent.
    ctx.beginPath();
    ctx.arc(x + 2, y + 4, r - band2(o), 0, Math.PI * 2);
    ctx.fillStyle = darken(cytoCol(c), 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r - band2(o), 0, Math.PI * 2);
    ctx.fillStyle = cytoCol(c);
    ctx.fill();
    ellipse(ctx, x - r * 0.34, y - r * 0.38, r * 0.4, r * 0.2, -0.6);
    ctx.fillStyle = alpha(cytoHi(c), 0.4);
    ctx.fill();
  ctx.restore();
  drawWall(ctx, c, x, y, r, o);
}

const band2 = (o) => (o.band ?? 18) / 2 + 1;

// -- The parts on the bench ----------------------------------------------------------

/** A stack of ATP coins, n of them, the till. */
export function drawCoins(ctx, c, x, y, n, o = {}) {
  const s = o.s ?? 1;
  const full = Math.max(0, Math.min(6, Math.round(n * 6)));
  for (let i = 0; i < full; i++) {
    const cy = y - i * 7 * s;
    const cx = x + (i % 2 ? 3 : -2) * s;
    ellipse(ctx, cx, cy + 2.5 * s, 11 * s, 5.5 * s);
    ctx.fillStyle = darken(c.warning, 0.45);
    ctx.fill();
    ellipse(ctx, cx, cy, 11 * s, 5.5 * s);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ellipse(ctx, cx - 3 * s, cy - 1.6 * s, 4.5 * s, 2 * s, -0.3);
    ctx.fillStyle = lighten(c.warning, 0.55);
    ctx.fill();
  }
  if (o.till) {
    rr(ctx, x - 20 * s, y + 6 * s, 40 * s, 9 * s, 4 * s);
    ctx.fillStyle = darken(c.wood, 0.3);
    ctx.fill();
    rr(ctx, x - 20 * s, y + 3 * s, 40 * s, 9 * s, 4 * s);
    ctx.fillStyle = c.wood;
    ctx.fill();
  }
}

/** The tape: two strands of beads with rungs, wound into a loose coil. */
export function drawTape(ctx, c, x, y, s, t, o = {}) {
  const n = o.beads ?? 16;
  const col = o.col ?? c.s4;
  const alt = o.alt ?? c.s7;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const a = u * Math.PI * 2.4 + (o.phase ?? 0);
    const px = x + Math.cos(a) * 22 * s + (u - 0.5) * 10 * s;
    const py = y + Math.sin(a) * 11 * s;
    const other = i % 2 ? alt : col;
    rr(ctx, px - 3 * s, py - 4 * s + 1.5 * s, 6 * s, 8 * s, 2.5 * s);
    ctx.fillStyle = darken(other, 0.45);
    ctx.fill();
    rr(ctx, px - 3 * s, py - 4 * s, 6 * s, 8 * s, 2.5 * s);
    ctx.fillStyle = other;
    ctx.fill();
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a) * 9 * s, py + Math.sin(a) * 9 * s);
      ctx.strokeStyle = alpha(c.labelMuted, 0.5);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  void t;
}

/** The ribosome: two lobes and the cleft the new chain comes out of. */
export function drawRibosome(ctx, c, x, y, s, t, o = {}) {
  const col = o.col ?? c.s5;
  const lobe = (dx, dy, rr2) => {
    blob(ctx, x + dx * s, y + dy * s + 2.5 * s, rr2 * s, rr2 * 0.82 * s, 7, 0.07, t * 0.6 + dx);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    blob(ctx, x + dx * s, y + dy * s, rr2 * s, rr2 * 0.82 * s, 7, 0.07, t * 0.6 + dx);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x + dx * s - rr2 * 0.34 * s, y + dy * s - rr2 * 0.36 * s, rr2 * 0.3 * s, rr2 * 0.16 * s, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  };
  lobe(-8, -5, 12);
  lobe(9, 6, 9);
  // the chain leaving the cleft
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x + 16 * s + i * 6 * s, y + 11 * s + Math.sin(t * 2 + i) * 1.5 * s, 3 * s, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? c.s1 : c.s2;
    ctx.fill();
  }
}

/** The copyist: a body with a nib, working along the tape. */
export function drawCopyist(ctx, c, x, y, s, t, o = {}) {
  const col = o.col ?? c.s3;
  const bob = Math.sin(t * 2.2) * 2 * s;
  blob(ctx, x, y + bob + 2 * s, 13 * s, 10 * s, 7, 0.08, t * 0.8);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, x, y + bob, 13 * s, 10 * s, 7, 0.08, t * 0.8);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 4 * s, y + bob - 4 * s, 4.5 * s, 2.4 * s, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // eyes, and they follow the tape
  for (const k of [-1, 1]) {
    ellipse(ctx, x + k * 4.5 * s, y + bob - 1 * s, 2.2 * s, 2.4 * s);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  // the nib
  ctx.beginPath();
  ctx.moveTo(x + 11 * s, y + bob + 3 * s);
  ctx.lineTo(x + 20 * s, y + bob + 8 * s);
  ctx.lineTo(x + 13 * s, y + bob + 9 * s);
  ctx.closePath();
  ctx.fillStyle = c.labelMuted;
  ctx.fill();
}

/** The staircase and turbine: a fall down the steps, a wheel that turns. */
export function drawTurbine(ctx, c, x, y, s, t, o = {}) {
  const live = o.live ?? 1;
  const col = o.col ?? c.s2;
  // the fall, as three steps
  for (let i = 0; i < 3; i++) {
    const sx = x - 26 * s + i * 11 * s;
    const sy = y - i * 9 * s;
    rr(ctx, sx, sy, 12 * s, 6 * s, 2 * s);
    ctx.fillStyle = darken(c.labelMuted, 0.3);
    ctx.fill();
    rr(ctx, sx, sy - 1.5 * s, 12 * s, 6 * s, 2 * s);
    ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.35);
    ctx.fill();
  }
  // a bead on the steps
  const u = (t * 0.5) % 1;
  ctx.beginPath();
  ctx.arc(x - 24 * s + u * 30 * s, y - u * 22 * s - 5 * s, 3.4 * s, 0, Math.PI * 2);
  ctx.fillStyle = c.water;
  ctx.fill();
  // the wheel
  const wx = x + 18 * s, wy = y - 26 * s;
  ctx.save();
  ctx.translate(wx, wy);
  ctx.rotate(t * (1.2 + live * 5));
  ctx.beginPath();
  ctx.arc(0, 2.5 * s, 15 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 15 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.2);
  ctx.fill();
  for (let k = 0; k < 6; k++) {
    ctx.rotate(Math.PI / 3);
    rr(ctx, -2.6 * s, -15 * s, 5.2 * s, 12 * s, 2 * s);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 4.5 * s, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fill();
  ctx.restore();
  if (live < 0.5) {
    ctx.beginPath();
    ctx.moveTo(wx - 9 * s, wy - 9 * s);
    ctx.lineTo(wx + 9 * s, wy + 9 * s);
    ctx.moveTo(wx + 9 * s, wy - 9 * s);
    ctx.lineTo(wx - 9 * s, wy + 9 * s);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** A pump in the wall: a little gated channel that keeps the inside different. */
export function drawPump(ctx, c, x, y, ang, o = {}) {
  const col = o.col ?? c.s1;
  const live = o.live ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  rr(ctx, -13, -5, 26, 10, 5);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, -13, -7, 26, 10, 5);
  ctx.fillStyle = col;
  ctx.fill();
  // the channel it pumps through
  rr(ctx, -7, -4, 14, 4, 2);
  ctx.fillStyle = live > 0.4 ? lighten(col, 0.6) : darken(col, 0.15);
  ctx.fill();
  ellipse(ctx, -5, -3.4, 4, 1.8, -0.3);
  ctx.fillStyle = lighten(col, 0.7);
  ctx.fill();
  ctx.restore();
}

/** An enzyme: a folded blob with a cleft, working, idle, or coming unfolded. */
export function drawEnzyme(ctx, c, x, y, s, t, o = {}) {
  const col = o.col ?? c.s6;
  const live = o.live ?? 1;
  const un = o.unfold ?? 0;                 // 0 folded, 1 the fold has come apart
  const rx = 13 * s * (1 + un * 0.4);
  const ry = 10 * s * (1 - un * 0.3);
  const wob = un
    ? 0.3 * (0.6 + 0.4 * Math.sin(t * 1.7 + (o.ph ?? 0)))
    : 0.05 + live * 0.06 * Math.sin(t * 3 + (o.ph ?? 0));
  blob(ctx, x, y + 2.5 * s, rx, ry, 7, wob, t + (o.ph ?? 0));
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, x, y, rx, ry, 7, wob, t + (o.ph ?? 0));
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 4 * s, y - 4 * s, 4 * s, 2.2 * s, -0.4);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 2 * s, y, 4 * s, -0.9, 0.9);
  ctx.strokeStyle = darken(col, 0.55);
  ctx.lineWidth = 2.5 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The supply: a saucer of sugar outside, and a lamp for the light. */
export function drawSupply(ctx, c, x, y, s, t, o = {}) {
  const live = o.live ?? 1;
  // the saucer
  ellipse(ctx, x, y + 5 * s, 34 * s, 11 * s);
  ctx.fillStyle = darken(c.labelMuted, 0.4);
  ctx.fill();
  ellipse(ctx, x, y, 34 * s, 11 * s);
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.25);
  ctx.fill();
  ellipse(ctx, x, y - 2 * s, 26 * s, 7 * s);
  ctx.fillStyle = darken(c.broth, 0.35);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4;
    sugar(ctx, c, x + Math.cos(a) * 14 * s, y - 4 * s + Math.sin(a) * 3 * s, 6 * s, live);
  }
  // the lamp above
  const ly = y - 62 * s;
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, ly + 10 * s);
  ctx.lineTo(x + 26 * s, ly + 10 * s);
  ctx.lineTo(x + 17 * s, ly - 8 * s);
  ctx.lineTo(x - 17 * s, ly - 8 * s);
  ctx.closePath();
  ctx.fillStyle = darken(c.wood, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, ly + 14 * s, 8 * s, 0, Math.PI * 2);
  ctx.fillStyle = live > 0.4 ? c.warning : c.labelMuted;
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const u = (t * 0.6 + i / 5) % 1;
    ctx.beginPath();
    ctx.arc(x - 12 * s + u * 24 * s, ly + 16 * s + u * 44 * s, 2.4 * s, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, (1 - u) * live);
    ctx.fill();
  }
}

/** A short stretch of the wall, the way the course draws one: heads out, tails in. */
export function drawWallChip(ctx, c, x, y, ang, s = 1) {
  const half = 34 * s;
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const u = (i / 8 - 0.5) * 2 * half;
    pts.push({ x: x + Math.cos(ang) * u, y: y + Math.sin(ang) * u });
  }
  ctx.save();
  ctx.translate(0, 3 * s);
  drawBilayer(ctx, c, pts, { closed: false, band: 13 * s, bead: 3 * s, pitch: 11 * s });
  ctx.restore();
  drawBilayer(ctx, c, pts, { closed: false, band: 13 * s, bead: 3 * s, pitch: 11 * s });
  ctx.restore();
}

/** Kabir's diya: a clay lamp with a wick and a live flame. */
export function drawDiya(ctx, c, x, y, s, t, lit = 1) {
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, y - 4 * s);
  ctx.quadraticCurveTo(x - 20 * s, y + 14 * s, x, y + 15 * s);
  ctx.quadraticCurveTo(x + 20 * s, y + 14 * s, x + 26 * s, y - 4 * s);
  ctx.closePath();
  ctx.fillStyle = darken(c.s8, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, y - 7 * s);
  ctx.quadraticCurveTo(x - 20 * s, y + 11 * s, x, y + 12 * s);
  ctx.quadraticCurveTo(x + 20 * s, y + 11 * s, x + 26 * s, y - 7 * s);
  ctx.closePath();
  ctx.fillStyle = c.s8;
  ctx.fill();
  ellipse(ctx, x, y - 7 * s, 26 * s, 7 * s);
  ctx.fillStyle = mix(c.s8, c.bgDeep, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 1.5 * s, y - 8 * s);
  ctx.lineTo(x + 1.5 * s, y - 8 * s);
  ctx.lineTo(x, y - 16 * s);
  ctx.closePath();
  ctx.fillStyle = darken(c.waste, 0.3);
  ctx.fill();
  if (lit > 0.05) drawFlame(ctx, c, x, y - 16 * s, 0.7 * s * (0.9 + lit * 0.1), t);
}

/** A sugar hexagon; greyed when there is no supply. */
function sugar(ctx, c, x, y, r, live) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = live > 0.4 ? c.broth : mix(c.waste, c.bgSurface, 0.35);
  ctx.fill();
  ctx.strokeStyle = darken(live > 0.4 ? c.broth : c.waste, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
}

// -- The Prologue's deck, drawn on canvas ------------------------------------------------

/**
 * One card face at (x, y), s scales it. The eight are the course's own: a
 * flame, a seed, a salt crystal, a mule, a bowl of dahi, a virus, a robot
 * vacuum and a cloud; the three the notebooks add are the live seed, the
 * boiled seed and the dormant seed in its dabba. Every face gets a cushion,
 * a highlight and, where it is a living thing, a face.
 */
export function drawCardFace(ctx, c, id, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const face = (col, r, mood, ph = 0) => {
    for (const k of [-1, 1]) {
      ellipse(ctx, k * r * 0.34, -r * 0.06, r * 0.14, r * 0.17);
      ctx.fillStyle = lighten(col, 0.85);
      ctx.fill();
      ellipse(ctx, k * r * 0.34 + r * 0.04, -r * 0.04, r * 0.07, r * 0.09);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
    ctx.beginPath();
    if (mood === 'flat') {
      ctx.moveTo(-r * 0.24, r * 0.28);
      ctx.lineTo(r * 0.24, r * 0.24);
    } else if (mood === 'cross') {
      ctx.moveTo(-r * 0.18, r * 0.18); ctx.lineTo(r * 0.18, r * 0.4);
      ctx.moveTo(r * 0.18, r * 0.18); ctx.lineTo(-r * 0.18, r * 0.4);
    } else {
      ctx.arc(0, r * 0.12, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
    }
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    void ph;
  };
  const cushion = (fn, col) => {
    ctx.save(); ctx.translate(0, 3); fn(col, 0.35); ctx.restore();
  };

  if (id === 'none') {
    // no card on the table fits this one: a dashed empty card face
    ctx.save();
    ctx.setLineDash([7, 6]);
    rr(ctx, -22, -18, 44, 38, 8);
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    // the question mark, drawn rather than typed: no font, no text box
    ctx.beginPath();
    ctx.arc(0, -4, 9, Math.PI * 0.95, Math.PI * 0.35, false);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 12, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = c.labelMuted;
    ctx.fill();
    return finish(ctx);
  }
  if (id === 'flame') {
    ctx.beginPath();
    ctx.ellipse(0, 20, 12, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.warning, 0.4);
    ctx.fill();
    drawFlame(ctx, c, 0, 18, 1.15, t);
    return finish(ctx);
  }
  if (id === 'seed' || id === 'boiled' || id === 'dryseed') {
    seedFace(ctx, c, id, t);
    return finish(ctx);
  }
  if (id === 'robot') {
    ellipse(ctx, 0, 13, 26, 9);
    ctx.fillStyle = darken(c.s7, 0.4);
    ctx.fill();
    ellipse(ctx, 0, 9, 26, 9);
    ctx.fillStyle = c.s7;
    ctx.fill();
    ellipse(ctx, 0, 4, 17, 6);
    ctx.fillStyle = lighten(c.s7, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 5, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = c.good;
    ctx.fill();
    ellipse(ctx, -8, 1, 3, 2, -0.3);
    ctx.fillStyle = darken(c.s7, 0.6);
    ctx.fill();
    ellipse(ctx, 8, 1, 3, 2, 0.3);
    ctx.fillStyle = darken(c.s7, 0.6);
    ctx.fill();
    return finish(ctx);
  }
  if (id === 'mule') {
    const col = mix(c.waste, c.wood, 0.45);
    cushion(() => muleBody(ctx, col, 3), col);
    muleBody(ctx, col, 0);
    face(col, 15, 'flat', 0);
    return finish(ctx);
  }
  if (id === 'machine') {
    ctx.save();
    ctx.setLineDash([6, 5]);
    rr(ctx, -24, -20, 48, 40, 8);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    for (const [gx, gy, gr] of [[-8, 4, 10], [11, -4, 7]]) {
      ctx.beginPath();
      ctx.arc(gx, gy + 2.5, gr, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s2, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.strokeStyle = c.s2;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(24, 0); ctx.lineTo(32, 0);
    ctx.moveTo(29, -5); ctx.lineTo(29, 5);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    return finish(ctx);
  }
  if (id === 'salt') {
    ctx.beginPath();
    ctx.moveTo(-14, 16); ctx.lineTo(-14, -8); ctx.lineTo(0, -18); ctx.lineTo(14, -8); ctx.lineTo(14, 16);
    ctx.closePath();
    ctx.fillStyle = darken(c.glass, 0.25);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -8); ctx.lineTo(0, 0); ctx.lineTo(14, -8); ctx.lineTo(0, -18);
    ctx.closePath();
    ctx.fillStyle = lighten(c.glass, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 17, 26, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.water, 0.5);
    ctx.fill();
    return finish(ctx);
  }
  if (id === 'dahi') {
    ctx.beginPath();
    ctx.moveTo(-24, -6); ctx.lineTo(24, -6);
    ctx.quadraticCurveTo(20, 24, 0, 24);
    ctx.quadraticCurveTo(-20, 24, -24, -6);
    ctx.closePath();
    ctx.fillStyle = darken(c.s8, 0.25);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -6, 24, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.label, 0.5);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      drawMicrobe(ctx, -10 + i * 10, -7 + (i % 2) * 2, 3.4, c.mold, t, { ph: i });
    }
    return finish(ctx);
  }
  if (id === 'virus') {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22);
      ctx.strokeStyle = c.s4;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 2.5, 15, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s4, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fillStyle = c.s4;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-7, -3); ctx.quadraticCurveTo(-2, -10, 3, -3);
    ctx.quadraticCurveTo(8, 4, 12, -3);
    ctx.strokeStyle = lighten(c.s4, 0.6);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    return finish(ctx);
  }
  if (id === 'cloud') {
  ctx.beginPath();
  ctx.moveTo(-22, 14);
  ctx.quadraticCurveTo(-30, 14, -27, 4);
  ctx.quadraticCurveTo(-26, -6, -12, -5);
  ctx.quadraticCurveTo(-8, -18, 8, -13);
  ctx.quadraticCurveTo(24, -14, 24, -2);
  ctx.quadraticCurveTo(31, 2, 26, 10);
  ctx.quadraticCurveTo(22, 16, 12, 14);
  ctx.closePath();
  ctx.fillStyle = darken(c.labelMuted, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-22, 11);
  ctx.quadraticCurveTo(-30, 11, -27, 1);
  ctx.quadraticCurveTo(-26, -9, -12, -8);
  ctx.quadraticCurveTo(-8, -21, 8, -16);
  ctx.quadraticCurveTo(24, -17, 24, -5);
  ctx.quadraticCurveTo(31, -1, 26, 7);
  ctx.quadraticCurveTo(22, 13, 12, 11);
  ctx.closePath();
  ctx.fillStyle = mix(c.label, c.glass, 0.35);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-12 + i * 12, 16); ctx.lineTo(-15 + i * 12, 26);
    ctx.strokeStyle = alpha(c.water, 0.8);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  return finish(ctx);
  }
}

function finish(ctx) { ctx.restore(); }

function muleBody(ctx, col, dy) {
  rr(ctx, -22, -6 + dy, 34, 20, 9);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, 8, -16 + dy, 16, 14, 6);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, 18, -24 + dy, 16, 14, 6);
  ctx.fillStyle = col;
  ctx.fill();
  for (const lx of [-16, -6, 6, 14]) {
    rr(ctx, lx, 10 + dy, 6, 14, 3);
    ctx.fillStyle = darken(col, 0.25);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(22, -22 + dy); ctx.lineTo(20, -32 + dy); ctx.lineTo(28, -25 + dy);
  ctx.moveTo(30, -22 + dy); ctx.lineTo(33, -32 + dy); ctx.lineTo(35, -22 + dy);
  ctx.fillStyle = darken(col, 0.2);
  ctx.fill();
  ellipse(ctx, -14, -2 + dy, 10, 4, -0.1);
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fill();
}

function seedFace(ctx, c, id, t) {
  const boiled = id === 'boiled';
  const dry = id === 'dryseed';
  const coat = dry ? mix(c.mold, c.waste, 0.35) : boiled ? lighten(mix(c.mold, c.waste, 0.45), 0.18) : c.mold;
  if (dry) {
    // the dabba: a steel tin with the lid off
    ellipse(ctx, 0, 16, 26, 9);
    ctx.fillStyle = darken(mix(c.labelMuted, c.bgSurface, 0.3), 0.4);
    ctx.fill();
    ellipse(ctx, 0, 12, 26, 9);
    ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.3);
    ctx.fill();
    ellipse(ctx, 0, 12, 19, 6);
    ctx.fillStyle = mix(c.labelMuted, c.bgDeep, 0.55);
    ctx.fill();
  }
  const wob = 1 + (boiled ? 0.16 : dry ? 0.02 : 0.06) * Math.sin(t * 1.4);
  ellipse(ctx, 0, 1, 20 * wob, 13 * wob);
  ctx.fillStyle = darken(coat, 0.35);
  ctx.fill();
  ellipse(ctx, 0, -2, 20 * wob, 13 * wob);
  ctx.fillStyle = coat;
  ctx.fill();
  ellipse(ctx, -7, -8, 7, 3, -0.25);
  ctx.fillStyle = lighten(coat, 0.45);
  ctx.fill();
  rr(ctx, 1, 3, 12, 3.5, 2);
  ctx.fillStyle = lighten(coat, 0.7);
  ctx.fill();
  if (boiled) {
    ctx.beginPath();
    ctx.moveTo(-11, -2);
    ctx.quadraticCurveTo(-2, 4, 8, -1);
    ctx.strokeStyle = alpha(darken(coat, 0.3), 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const px = -10 + i * 10;
      ctx.beginPath();
      ctx.moveTo(px, -16); ctx.quadraticCurveTo(px + 4, -22, px, -27);
      ctx.strokeStyle = alpha(c.labelMuted, 0.6);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  } else if (!dry) {
    // the live seed: a root curling out below, a shoot with two leaves above
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.bezierCurveTo(26, 14, 26, 24, 16, 27);
    ctx.strokeStyle = darken(lighten(c.warning, 0.6), 0.25);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.bezierCurveTo(26, 14, 26, 24, 16, 27);
    ctx.strokeStyle = lighten(c.warning, 0.68);
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    const shoot = mix(c.good, c.mold, 0.35);
    ctx.beginPath();
    ctx.moveTo(6, -10);
    ctx.quadraticCurveTo(10, -24, 2, -33);
    ctx.strokeStyle = darken(shoot, 0.25);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, -10);
    ctx.quadraticCurveTo(10, -24, 2, -33);
    ctx.strokeStyle = shoot;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.save();
    ctx.translate(0, -33); ctx.rotate(-0.7);
    ellipse(ctx, -9, 0, 11, 6.5, 0);
    ctx.fillStyle = shoot;
    ctx.fill();
    ellipse(ctx, -11, -1.5, 5, 2.6, -0.2);
    ctx.fillStyle = lighten(shoot, 0.45);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(3, -28); ctx.rotate(0.5);
    ellipse(ctx, 9, 0, 10, 6, 0);
    ctx.fillStyle = lighten(shoot, 0.2);
    ctx.fill();
    ellipse(ctx, 11, -1.4, 4.4, 2.4, -0.2);
    ctx.fillStyle = lighten(shoot, 0.6);
    ctx.fill();
    ctx.restore();
  }
  // a face on the seed that is trying
  const col = dry ? mix(c.mold, c.waste, 0.5) : coat;
  const r = 9;
  const closedEyes = dry || boiled;
  for (const k of [-1, 1]) {
    if (closedEyes) {
      ctx.beginPath();
      ctx.moveTo(k * r * 0.5 - 3, -1); ctx.lineTo(k * r * 0.5 + 3, 1);
      ctx.strokeStyle = darken(col, 0.7);
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, k * r * 0.5, -1, 2.6, 3);
      ctx.fillStyle = darken(col, 0.78);
      ctx.fill();
      ellipse(ctx, k * r * 0.5 - 0.8, -2, 1, 1.1);
      ctx.fillStyle = lighten(col, 0.8);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (boiled || dry) {
    ctx.moveTo(-4, 7); ctx.lineTo(4, 6);
  } else {
    ctx.arc(0, 2, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  ctx.strokeStyle = darken(col, 0.65);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// -- Furniture: the wall, the shelf, the record, the loop ring -------------------------

/** The warm kitchen wall and the bench the bubble stands on. */
export function drawBench(ctx, c) {
  ctx.fillStyle = c.bgDeep;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = alpha(c.s2, 0.07);
  for (let row = 0; row * 34 < H; row++) {
    for (let col = 0; col * 34 < W + 34; col++) {
      const x = col * 34 + (row % 2) * 17, y = row * 34 + 10;
      ctx.beginPath();
      ctx.moveTo(x, y - 5); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 5, y);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, 468);
  ctx.lineTo(W, 468); ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.wood, 0.2);
  ctx.fill();
  rr(ctx, -4, 460, W + 8, 16, 7);
  ctx.fillStyle = darken(c.wood, 0.35);
  ctx.fill();
  rr(ctx, -4, 456, W + 8, 16, 7);
  ctx.fillStyle = mix(c.wood, c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, 4, 459, W - 8, 4, 2);
  ctx.fillStyle = lighten(c.wood, 0.3);
  ctx.fill();
  // the grain, drawn as strokes so it never reads as a chip's plate
  ctx.beginPath();
  for (let i = 1; i < 7; i++) {
    ctx.moveTo(i * 96 - 24, 498);
    ctx.lineTo(i * 96 + 30, 498);
  }
  ctx.strokeStyle = alpha(darken(c.wood, 0.45), 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** One row of the record: the part, its fate, and the card it matched. */
export function drawRecordRow(ctx, c, o) {
  const { x, y, w, h } = o;
  const live = o.live;
  drawCard(ctx, c, x, y, w, h, o.alpha ?? 1);
  const cx = x + w / 2;
  // the part that was taken away, as a struck-out tag
  pill(ctx, c, o.label, cx, y + 20, { bg: o.done ? c.labelMuted : mix(c.bgDeep, c.raised, 0.6), size: 14, alpha: o.done ? 1 : 0.75 });
  if (o.done) {
    // the face of the card it matched, small
    drawCardFace(ctx, c, o.card, x + 34, y + h - 26, 0.72, o.t ?? 0);
    pill(ctx, c, o.cardTag, x + 62, y + h - 26, { bg: o.cardCol, size: 14, align: 'left' });
  } else {
    pill(ctx, c, o.hint, cx, y + h - 26, { bg: mix(c.bgDeep, c.raised, 0.6), size: 14, alpha: 0.85 });
  }
}

/** The three readouts the bench prints under the bubble: coins, inside, second. */
export function drawReadout(ctx, c, o) {
  const { x, y, w } = o;
  const rows = o.rows;
  const rh = o.rh ?? 26;
  rows.forEach((r, i) => {
    const ry = y + i * rh;
    pill(ctx, c, r.label, x + 4, ry, { bg: r.bg, size: 14, align: 'left' });
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = r.ink ?? c.label;
    ctx.fillText(r.value, x + w - 4, ry);
  });
}

/** A ring of arrows, the loop the whole lesson is about. */
export function drawLoopRing(ctx, c, o) {
  const { cx, cy, r } = o;
  const ring = o.col ?? c.accent;
  const a0 = o.a0 ?? -Math.PI / 2;
  const turns = o.turns ?? 4;
  const gap = o.gap ?? 0.16;
  ctx.save();
  ctx.lineCap = 'round';
  for (let k = 0; k < turns; k++) {
    const a = a0 + (k / turns) * Math.PI * 2;
    const b = a + Math.PI * 2 / turns - gap;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a, b);
    ctx.strokeStyle = alpha(ring, 0.7);
    ctx.lineWidth = 6;
    ctx.stroke();
    // the head, so the ring reads as going round
    const hx = cx + Math.cos(b) * r, hy = cy + Math.sin(b) * r;
    const ta = b + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(ta) * 13, hy + Math.sin(ta) * 13);
    ctx.lineTo(hx + Math.cos(ta + 2.4) * 13, hy + Math.sin(ta + 2.4) * 13);
    ctx.lineTo(hx + Math.cos(ta - 2.4) * 13, hy + Math.sin(ta - 2.4) * 13);
    ctx.closePath();
    ctx.fillStyle = ring;
    ctx.fill();
  }
  ctx.restore();
}

/** A station of the loop, with a bead running the ring. */
export function drawLoopStation(ctx, c, o) {
  const { x, y, col } = o;
  const r = o.r ?? 17;
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.38, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.glyph) o.glyph(ctx, x, y, r, col);
}

/**
 * The bench's till, as a level bar: how much energy is in it, against the
 * dashed valley floor below which nothing on the Hill stays alive (V.6).
 * o.u is the level, 0..1; o.col is the fill; o.title is the label.
 */
export function drawValleyGauge(ctx, c, o) {
  const { x, y, w, h } = o;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, o.title, x + 12, y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
  const bx = x + 14, bw = w - 28, by = y + 30, bh = 12;
  rr(ctx, bx, by + 3, bw, bh, 6);
  ctx.fillStyle = darken(c.bgDeep, 0.3);
  ctx.fill();
  rr(ctx, bx, by, bw, bh, 6);
  ctx.fillStyle = mix(c.bgDeep, c.raised, 0.8);
  ctx.fill();
  // the valley floor: the level below which nothing is alive
  const floor = bx + bw * 0.18;
  ctx.beginPath();
  ctx.moveTo(floor, by - 5); ctx.lineTo(floor, by + bh + 5);
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  const u = Math.max(0, Math.min(1, o.u));
  const fw = Math.max(8, (bw - 20) * u);
  rr(ctx, bx + 2, by + 2, fw, bh - 4, 4);
  ctx.fillStyle = o.col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx + 2 + fw, by + bh / 2, 5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(o.col, 0.4);
  ctx.fill();
  // the mark's own name, set beside the mark so a narrow card still holds it
  ctx.font = font(c, 700, 13);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.fillText('valley floor', floor + 7, by + bh + 15);
}
