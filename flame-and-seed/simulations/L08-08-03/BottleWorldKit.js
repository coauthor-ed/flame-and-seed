/**
 * BottleWorldKit - Ajji's sealed bottle world, drawn once for every scene of
 * L08-08-03: the big glass jar on the verandah, its soil in cross-section, the
 * plants, snails and beetle that live in it, the fungi and bacteria that eat
 * the dead, the water going round, and the four sensor cards the Lens promises
 * (oxygen, carbon dioxide, usable nitrogen, dead matter).
 *
 * One model, `Bottle`, drives all three scenes. Numbers are the sim's own and
 * are written out in M: a hundred model days run in 20 s.
 *
 * Not a scene: no class export. Colours from StoryKit's closed palette only.
 */
import {
  mix, alpha, lighten, darken, font, rr, pill, ellipse, mulberry32,
} from '../shared/StoryKit.js';
import { drawJar, jarBox } from '../shared/LabKit.js';

// -- Layout (the 680 x 520 design space) ---------------------------------------

/** The jar: bottom rim on the shelf at y1, straight sides from y0 + w/2 down. */
export const JAR = jarBox(184, 436, 250, 330);        // x 59..309, y 106..436
export const SOIL = { x0: 72, x1: 296, y0: 296, y1: 430 };
export const POOL = { y0: 278, y1: 296 };
export const SHELF_Y = 436;

/** The four sensor cards down the right-hand column, then the run log. */
export const GAUGE = { x: 344, w: 320, h: 62, y0: 92, gap: 6 };
export const LOGBOX = { x: 344, y: 368, w: 320, h: 96 };
export const gaugeY = (i) => GAUGE.y0 + i * (GAUGE.h + GAUGE.gap);

export const DAYS_PER_S = 8.33;      // 100 model days in 12 seconds
export const RUN_S = 12;

/** Where the sun (or moon) sits, and the beam it throws into the jar. */
export const SUN = { x: 48, y: 40, r: 15 };

// -- The model ------------------------------------------------------------------

export const M = {
  days: 100,
  co2_0: 400,          // ppm in the jar's air at day 0
  o2_0: 20.90,         // % oxygen in the jar's air at day 0
  co2K: 250,           // photosynthesis half-saturation, ppm
  photo: 0.021,        // ppm of CO2 taken per day per unit of plant, full light
  respPlant: 0.0021,   // ppm/day per unit of plant
  respSnail: 0.030,    // ppm/day per snail
  respBeetle: 0.080,   // ppm/day per beetle
  respSoil: 0.45,      // ppm/day, roots and the soil itself
  decarb: 17,          // ppm of CO2 released per gram of dead matter eaten
  nPerG: 12,           // mg/kg of locked nitrogen per gram of dead matter
  n0: 260,             // mg/kg of usable nitrogen in the soil at day 0
  nOrg0: 2400,         // mg/kg of nitrogen in the soil's organic matter
  minK: 0.0072,        // share of the organic nitrogen a full crowd frees per day
  nBack: 0.88,         // share of what is freed that lands as usable nitrogen
  nDeny: 0.12,         // share lost to the air as gas (denitrifying bacteria)
  nCap: 520,           // mg/kg: above this, nitrogen is locked back into the soil
  uptake: 0.062,       // mg/kg per day the plants take at full vigour
  shed: 0.00055,       // g of leaf fall per unit of plant per day
  eatG: 0.045,         // g of dead matter one decomposer eats per day, once settled
  graze: 0.050,        // plant mass one snail takes per day
  snailGrow: 0.120, snailDie: 0.020, snailMax: 40, snailCrowd: 0.4, predation: 0.02,
  beetleGrow: 0.050, beetleDie: 0.020, beetleMax: 2,
  corpse: 0.03,        // g of dead matter per animal that dies
  lightDays: 20,       // model days per drawn day-and-night cycle
};

/** How well a crowd of decomposers works: none, a few, many. */
export const DECOMP = [
  { key: 'none', n: 0, dec: 0, lag: 0, label: 'none' },
  { key: 'few', n: 2, dec: 0.35, lag: 14, label: 'a few' },
  { key: 'many', n: 6, dec: 1, lag: 4, label: 'many' },
];
export const decompOf = (key) => DECOMP.find((d) => d.key === key) ?? DECOMP[0];

/** The three removals the what-if offers, in the book brief's order. */
export const SABOTAGE = [
  { key: 'decomp', name: 'decomposers', short: 'no decomposers', sub: 'locked in corpses' },
  { key: 'predator', name: 'top predator', short: 'no top predator', sub: 'snails uneaten' },
  { key: 'co2', name: 'double CO2', short: 'double the CO2', sub: 'more to spend' },
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * The bottle world. `advance(dDays)` steps whole model days and returns the
 * name of the first event that ended, or null. `step()` is one model day.
 */
export class Bottle {
  constructor(seed = 11) {
    this.seed = seed;
    this.dots = [];                 // water in flight: decoration, safe to freeze
    this.configure({});
    this.reset();
  }

  /** o: { decomp: 'none'|'few'|'many', beetle: n, snail: n, co2: ppm } */
  configure(o = {}) {
    this.decompKey = o.decomp ?? 'none';
    this.dec = decompOf(this.decompKey);
    this.snail0 = o.snail ?? 8;
    this.beetle0 = o.beetle ?? 2;
    this.co20 = o.co2 ?? M.co2_0;
  }

  reset() {
    this.day = 0;
    this.co2 = this.co20;
    this.o2 = M.o2_0;
    this.nFree = M.n0;
    this.nOrg = M.nOrg0;
    this.nDead = 24;                // the spoon of compost from the heap
    this.dead = 0.2;                // g
    this.plant = 100;               // plant mass, 0..100
    this.vigor = 100;               // how green and upright it is
    this.snail = this.snail0;
    this.beetle = this.beetle0;
    this.water = 58;                // mL standing on the soil
    this.running = false;
    this.done = false;
    this.fed = 1;
    this.drips = 0;
    this.yellowDay = -1;
    this.failDay = -1;              // the day the plants could not carry on
  }

  start() { this.running = !this.done; return this; }
  stop() { this.running = false; return this; }

  get busy() { return this.running; }
  /** Light at this moment of the drawn day, 0.25 (night) .. 1 (noon). */
  get light() { return 0.25 + 0.75 * (0.5 + 0.5 * Math.cos((this.day / M.lightDays) * Math.PI * 2)); }
  /** Round of the drawn day, 0 at dawn .. 1 at the next dawn. */
  get dayPhase() { return (this.day / M.lightDays) % 1; }

  advance(dDays) {
    let ev = null;
    let left = dDays;
    while (left > 0 && this.running) {
      const d = Math.min(1, left);
      left -= d;
      this.day += d;
      const e = this.step(d);
      if (e && !ev) ev = e;
      if (this.day >= M.days) { this.day = M.days; this.running = false; this.done = true; if (!ev) ev = 'end'; }
    }
    return ev;
  }

  /** One model day (or a fraction of one). Returns an event name or null. */
  step(d = 1) {
    const L = 0.25 + 0.75 * (0.5 + 0.5 * Math.cos(((this.day + d) / M.lightDays) * Math.PI * 2));
    // 1. the crowd of decomposers, once it has multiplied in
    const ramp = this.dec.lag ? clamp((this.day - this.dec.lag) / 8, 0, 1) : 1;
    const crowd = this.dec.dec * ramp;
    const eaten = Math.min(this.dead, this.dec.n * M.eatG * ramp) * d;

    // 2. gases: what the plants fix, what everything breathes out
    const photo = this.plant * M.photo * L * (this.co2 / (this.co2 + M.co2K));
    const resp = (this.plant * M.respPlant + this.snail * M.respSnail + this.beetle * M.respBeetle
      + M.respSoil) * (0.7 + 0.6 * L) + eaten * M.decarb;
    this.co2 = clamp(this.co2 + (resp - photo) * d, 0, 4000);
    this.o2 = M.o2_0 - (this.co2 - this.co20) / 10000;   // 1 ppm of CO2 is 1 ppm of O2

    // 3. nitrogen: what the crowd frees, and what it takes out of the litter
    const denyFrac = M.nDeny + 0.2 * (1 - crowd);
    const freed = this.nOrg * M.minK * crowd * d;
    const litter = eaten * M.nPerG;
    this.nOrg = Math.max(0, this.nOrg - freed);
    this.nDead = Math.max(0, this.nDead - litter);
    this.nFree += (freed + litter) * (1 - denyFrac);
    if (this.nFree > M.nCap) { this.nOrg += this.nFree - M.nCap; this.nFree = M.nCap; }
    const demand = Math.max(0.0001, this.plant * M.uptake);
    const take = Math.min(this.nFree, demand * d);
    this.nFree -= take;
    this.fed = clamp(take / (demand * d), 0, 1);

    // 4. the plants: grow on what is left over, go yellow on what is not
    const surplus = clamp((this.fed - 0.55) * 2.2, -1, 1);
    this.plant = clamp(this.plant + this.plant * 0.02 * surplus * d, 2, 100);
    const target = 12 + 88 * this.fed * clamp(this.plant / 60, 0.15, 1);
    this.vigor = clamp(this.vigor + (target - this.vigor) * 0.16 * d, 0, 100);

    // 5. leaf fall, and the animals
    const shed = this.plant * M.shed * d;
    this.dead += shed;
    this.nDead += shed * M.nPerG;
    this.dead = Math.max(0, this.dead - eaten);
    const sn0 = this.snail, be0 = this.beetle;
    const graze = Math.min(this.plant, this.snail * M.graze * (1 + this.snail / 4) * d);
    this.plant = Math.max(2, this.plant - graze);
    this.dead += graze * 0.012;
    // The beetles crop the crowd the snails can grow to, and take a share of it.
    const room = Math.min(M.snailMax, Math.max(4, this.plant * M.snailCrowd)) / (1 + 3 * this.beetle);
    const share = M.predation * this.beetle;
    const growth = this.plant > 25 ? this.snail * M.snailGrow * (1 - this.snail / room) : -this.snail * M.snailDie;
    this.snail = clamp(this.snail + (growth - this.snail * share) * d, 0, room);
    this.beetle = clamp(this.beetle + (this.snail > 3 ? this.beetle * M.beetleGrow * d : -this.beetle * M.beetleDie * d), 0, M.beetleMax);
    this.dead += ((Math.max(0, sn0 - this.snail) + sn0 * share) + Math.max(0, be0 - this.beetle)) * M.corpse * d;

    // 6. the water: it leaves the soil, and it comes back
    this.water = clamp(this.water + (0.09 * (L - 0.6)) * d - 0.012 * d, 34, 92);
    this.drips = Math.floor(this.day * 2.3);

    // 7. the two days the learner is watching for
    let ev = null;
    if (this.yellowDay < 0 && this.vigor < 55) { this.yellowDay = Math.floor(this.day); ev = 'yellow'; }
    if (this.failDay < 0 && this.vigor < 30) { this.failDay = Math.floor(this.day); ev = ev || 'fail'; }
    return ev;
  }

  /** The verdict, in the scene's own words. */
  verdict() {
    return {
      n: Math.round(this.nFree),
      dead: this.dead,
      co2: Math.round(this.co2),
      o2: this.o2,
      vigor: Math.round(this.vigor),
      green: this.vigor >= 55,
      alive: this.plant > 10 && this.vigor >= 55,
    };
  }
}

// -- The jar and what is in it ----------------------------------------------------

/** Jar, soil in cross-section, the pool of water on top. o.haze tints the glass. */
export function drawBottleBody(ctx, c, o = {}) {
  const soil = mix(mix(c.waste, c.wood, 0.62), c.bgDeep, 0.3);
  // soil body, with its cushion and a lighter crumb band along the top
  rr(ctx, SOIL.x0, SOIL.y0, SOIL.x1 - SOIL.x0, SOIL.y1 - SOIL.y0, 6);
  ctx.fillStyle = darken(soil, 0.3);
  ctx.fill();
  rr(ctx, SOIL.x0 + 3, SOIL.y0, SOIL.x1 - SOIL.x0 - 6, SOIL.y1 - SOIL.y0 - 4, 6);
  ctx.fillStyle = soil;
  ctx.fill();
  ctx.fillStyle = lighten(soil, 0.18);
  rr(ctx, SOIL.x0 + 6, SOIL.y0 + 3, SOIL.x1 - SOIL.x0 - 12, 7, 4);
  ctx.fill();
  // grit: pebbles and crumbs, seeded so the same soil is drawn every frame
  const rnd = mulberry32(3);
  ctx.fillStyle = darken(soil, 0.45);
  for (let i = 0; i < 46; i++) {
    const x = SOIL.x0 + 6 + rnd() * (SOIL.x1 - SOIL.x0 - 12);
    const y = SOIL.y0 + 12 + rnd() * (SOIL.y1 - SOIL.y0 - 18);
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + rnd() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // the pool of water standing on the soil
  if (o.water !== 0) {
    const top = POOL.y0 + (1 - (o.water ?? 58) / 92) * 12;
    rr(ctx, SOIL.x0 + 3, top, SOIL.x1 - SOIL.x0 - 6, POOL.y1 - top + 4, 5);
    ctx.fillStyle = darken(c.water, 0.35);
    ctx.fill();
    rr(ctx, SOIL.x0 + 5, top + 2, SOIL.x1 - SOIL.x0 - 10, POOL.y1 - top, 4);
    ctx.fillStyle = mix(c.water, c.bgDeep, 0.25);
    ctx.fill();
    ctx.fillStyle = alpha(lighten(c.water, 0.6), 0.7);
    ctx.beginPath();
    ctx.ellipse((SOIL.x0 + SOIL.x1) / 2, top + 5, (SOIL.x1 - SOIL.x0) * 0.34, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawJar(ctx, c, JAR, o.haze ?? 0.16, {});
}

/** The dead matter pile on the soil: dead leaves and corpses, heaped up. */
export function drawDeadMatter(ctx, c, grams, t, o = {}) {
  if (grams < 0.06) return;
  const x0 = o.x0 ?? 132, w = o.w ?? 140, base = o.y ?? SOIL.y0;
  const n = Math.max(1, Math.min(16, Math.round(grams * 2.6)));
  const rnd = mulberry32(9);
  const hgt = Math.min(26, grams * 4.6);
  ellipse(ctx, x0 + w / 2, base - 1, w * 0.36 + grams * 3, 5 + hgt * 0.42);
  ctx.fillStyle = alpha(darken(mix(c.wood, c.waste, 0.7), 0.45), 0.55);
  ctx.fill();
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const x = x0 + u * w + (rnd() - 0.5) * 10;
    const y = base - 2 - hgt * (1 - Math.abs(u - 0.5) * 1.7) - (i % 2) * 2.5 + Math.sin(t * 1.4 + i) * 0.4;
    leafShape(ctx, x, y, 20, 8, (rnd() - 0.5) * 1.6,
      i % 3 === 0 ? mix(c.wood, c.waste, 0.62) : darken(mix(c.wood, c.waste, 0.78), 0.18));
  }
}

/** A dead leaf: a pointed lens shape with a midrib. */
export function leafShape(ctx, x, y, len, wid, ang, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.quadraticCurveTo(0, -wid, len / 2, 0);
  ctx.quadraticCurveTo(0, wid, -len / 2, 0);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.32);
  ctx.save();
  ctx.translate(1.5, 2.5);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-len / 2 + 1, 0);
  ctx.lineTo(len / 2 - 1, 0);
  ctx.strokeStyle = alpha(darken(col, 0.5), 0.8);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A moong seedling: stem, leaves, and a face while it is still green. */
export function drawPlant(ctx, c, x, yBase, h, vigour, t, seed = 0) {
  const v = clamp(vigour / 100, 0, 1);
  const leafCol = mix(c.s3, c.warning, (1 - v) * 0.95);
  const stemCol = mix(leafCol, c.waste, 0.35);
  const lean = Math.sin(t * 0.9 + seed) * 2 + (1 - v) * 6;
  const droop = (1 - v) * 0.9;
  const top = yBase - h;
  ctx.save();
  ctx.strokeStyle = stemCol;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, yBase);
  ctx.quadraticCurveTo(x + lean * 0.4, yBase - h * 0.55, x + lean, top);
  ctx.stroke();
  const rows = h > 40 ? 3 : 2;
  for (let i = 0; i < rows; i++) {
    const u = 0.34 + (i / rows) * 0.58;
    const lx = x + lean * u * 1.05;
    const ly = yBase - h * u;
    const s = (1 - i * 0.12) * (0.82 + 0.18 * v);
    for (const side of [-1, 1]) {
      const len = 24 * s + 5;
      leafShape(ctx, lx + side * len * 0.4, ly + droop * 5 * (i + 1), len, len * 0.5,
        side * (0.28 + droop * 0.75), leafCol);
    }
  }
  // a face at the top, while there is something to smile about
  const fr = clamp(h / 90, 0.5, 1) * 7;
  if (fr >= 4) {
    const fy = top + fr * 0.4;
    for (const s of [-1, 1]) {
      ellipse(ctx, x + lean + s * fr * 0.42, fy, fr * 0.16, fr * 0.2, 0);
      ctx.fillStyle = darken(stemCol, 0.6);
      ctx.fill();
    }
    ctx.beginPath();
    if (v > 0.55) ctx.arc(x + lean, fy + fr * 0.45, fr * 0.3, 0.15 * Math.PI, 0.85 * Math.PI);
    else ctx.arc(x + lean, fy + fr * 0.75, fr * 0.3, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.strokeStyle = darken(stemCol, 0.6);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** A snail: shell with a spiral, a body, and two eye stalks. */
export function drawSnail(ctx, c, x, y, s, t, col = null) {
  const shell = col ?? mix(c.waste, c.wood, 0.45);
  const body = mix(c.waste, c.label, 0.3);
  const wob = Math.sin(t * 2 + x * 0.05) * 0.6;
  ctx.save();
  ctx.translate(x + wob, y);
  ctx.scale(s, s);
  // body
  ctx.beginPath();
  ctx.moveTo(-13, 2);
  ctx.quadraticCurveTo(-6, -5, 6, -4);
  ctx.quadraticCurveTo(13, -2, 12, 3);
  ctx.closePath();
  ctx.fillStyle = darken(body, 0.3);
  ctx.fill();
  ctx.translate(-1, -1.5);
  ctx.beginPath();
  ctx.moveTo(-13, 2);
  ctx.quadraticCurveTo(-6, -5, 6, -4);
  ctx.quadraticCurveTo(13, -2, 12, 3);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  // eye stalks
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(9 + side * 3, -3);
    ctx.quadraticCurveTo(13 + side * 4, -10, 11 + side * 6, -15);
    ctx.strokeStyle = darken(body, 0.2);
    ctx.lineWidth = 2;
    ctx.stroke();
    ellipse(ctx, 11 + side * 6, -16, 2.4, 2.8);
    ctx.fillStyle = darken(c.bgDeep, 0.15);
    ctx.fill();
  }
  // shell
  ctx.beginPath();
  ctx.arc(-1, -11, 10, 0, Math.PI * 2);
  ctx.fillStyle = darken(shell, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-2, -12, 10, 0, Math.PI * 2);
  ctx.fillStyle = shell;
  ctx.fill();
  ellipse(ctx, -6, -16, 3.6, 2.4, -0.6);
  ctx.fillStyle = lighten(shell, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-2, -12, 5.2, 0.4, 4.6);
  ctx.strokeStyle = alpha(darken(shell, 0.45), 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** A beetle: dark shell, split down the middle, legs and antennae. */
export function drawBeetle(ctx, c, x, y, s, t) {
  const body = darken(mix(c.waste, c.wood, 0.35), 0.5);
  const walk = Math.sin(t * 3 + x * 0.04) * 1.2;
  ctx.save();
  ctx.translate(x, y + walk * 0.4);
  ctx.scale(s, s);
  ctx.strokeStyle = darken(body, 0.45);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const lx = -6 + i * 6;
      ctx.beginPath();
      ctx.moveTo(lx, 2);
      ctx.lineTo(lx + side * 3, 8 + Math.sin(t * 6 + i + side) * 1.5);
      ctx.stroke();
    }
  }
  ellipse(ctx, 0, -2, 11, 8.5, 0);
  ctx.fillStyle = darken(body, 0.3);
  ctx.fill();
  ellipse(ctx, -0.5, -3.5, 11, 8.5, 0);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-0.5, -12);
  ctx.lineTo(-0.5, 4.6);
  ctx.strokeStyle = darken(body, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, 3, -9, 3.4, 2, -0.5);
  ctx.fillStyle = lighten(body, 0.45);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(9, -6);
    ctx.quadraticCurveTo(15, -12, 17, -8);
    ctx.strokeStyle = darken(body, 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** Grass tufts, for the small bottles. */
export function drawGrass(ctx, c, x, y, h, vigour, t, seed = 0) {
  const v = clamp(vigour / 100, 0, 1);
  const col = mix(c.s3, c.warning, (1 - v) * 0.9);
  for (let i = 0; i < 4; i++) {
    const u = (i - 1.5) / 1.5;
    const hh = h * (0.5 + 0.5 * (1 - Math.abs(u)));
    const tip = u * 10 + Math.sin(t * 1.4 + seed + i) * 3 + (1 - v) * u * 9;
    ctx.beginPath();
    ctx.moveTo(x + u * 8, y);
    ctx.quadraticCurveTo(x + u * 10 + Math.sin(t * 1.4 + seed + i) * 2, y - hh * 0.55, x + tip, y - hh);
    ctx.strokeStyle = darken(col, 0.25);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + u * 8, y - 1);
    ctx.quadraticCurveTo(x + u * 10 + Math.sin(t * 1.4 + seed + i) * 2, y - hh * 0.55, x + tip, y - hh);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

// -- The decomposers, at true size and at the Lens's hundred times ----------------

/** The soil crowd at true size: a few specks, or none at all. */
export function drawDecompTrue(ctx, c, world, t) {
  if (world.decompKey === 'none') return;
  const rnd = mulberry32(21);
  const n = world.decompKey === 'many' ? 11 : 5;
  for (let i = 0; i < n; i++) {
    const x = SOIL.x0 + 14 + rnd() * (SOIL.x1 - SOIL.x0 - 28);
    const y = SOIL.y0 + 18 + rnd() * (SOIL.y1 - SOIL.y0 - 26);
    const b = 0.7 + 0.3 * Math.sin(t * 1.6 + i);
    ctx.beginPath();
    ctx.arc(x, y, 2.4 * b, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.mold, 0.15), 0.9);
    ctx.fill();
  }
}

/** The Lens's hundred times: a magnified soil panel with real faces. */
export function drawDecompZoom(ctx, c, box, world, t, o = {}) {
  const soil = mix(mix(c.waste, c.wood, 0.55), c.bgDeep, 0.3);
  rr(ctx, box.x, box.y + 5, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  pill(ctx, c, 'a hundred times bigger', box.x + 12, box.y + 16, { bg: c.accent, size: 14, align: 'left' });
  const cx0 = box.x + 8, cx1 = box.x + box.w - 8, cy0 = box.y + 32, cy1 = box.y + box.h - 8;
  rr(ctx, cx0, cy0, cx1 - cx0, cy1 - cy0, 8);
  ctx.fillStyle = soil;
  ctx.fill();
  ctx.fillStyle = lighten(soil, 0.16);
  rr(ctx, cx0 + 3, cy0 + 3, cx1 - cx0 - 6, 8, 4);
  ctx.fill();
  const rnd = mulberry32(31);
  for (let i = 0; i < 34; i++) {
    const x = cx0 + 8 + rnd() * (cx1 - cx0 - 16);
    const y = cy0 + 14 + rnd() * (cy1 - cy0 - 20);
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + rnd() * 2.4, 0, Math.PI * 2);
    ctx.fillStyle = darken(soil, 0.4);
    ctx.fill();
  }
  if (world.decompKey === 'none') {
    pill(ctx, c, 'no decomposers in this soil', (cx0 + cx1) / 2, (cy0 + cy1) / 2, { bg: c.bad, size: 15 });
    return;
  }
  // roots reaching down into it
  ctx.strokeStyle = alpha(darken(mix(c.wood, c.waste, 0.6), 0.4), 0.8);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const rx = cx0 + (i + 1) * ((cx1 - cx0) / 4);
    ctx.beginPath();
    ctx.moveTo(rx, cy0 + 4);
    ctx.quadraticCurveTo(rx + (i % 2 ? 16 : -16), cy0 + 40, rx + (i % 2 ? -8 : 8), cy0 + 74);
    ctx.stroke();
  }
  const many = world.decompKey === 'many';
  drawFungi(ctx, c, cx0 + 58, cy1 - 30, 30, t, 0);
  drawBacterium(ctx, c, cx1 - 66, cy0 + 62, 1.15, t, 1);
  if (many) {
    drawFungi(ctx, c, cx1 - 62, cy1 - 24, 22, t, 2.2);
    drawBacterium(ctx, c, cx0 + 56, cy0 + 64, 0.95, t, 3);
    drawBacterium(ctx, c, (cx0 + cx1) / 2 + 10, cy1 - 22, 0.8, t, 4.4);
  }
  // a leaf being eaten, and what leaves it
  const lx = (cx0 + cx1) / 2, ly = cy0 + (cy1 - cy0) * 0.42;
  leafShape(ctx, lx, ly, 46, 17, -0.22, mix(c.wood, c.waste, 0.6));
  const co2s = many ? 5 : 2;
  for (let i = 0; i < co2s; i++) {
    const u = (t * 0.45 + i / co2s) % 1;
    ctx.beginPath();
    ctx.arc(lx + 8 + u * 30, ly - 8 - u * 34, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.labelMuted, 0.9 * (1 - u * 0.35));
    ctx.fill();
  }
  for (let i = 0; i < (many ? 6 : 3); i++) {
    const u = (t * 0.6 + i / 6) % 1;
    ctx.beginPath();
    ctx.arc(cx1 - 90 + u * 46, cy1 - 34 - u * 30, 3, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
  if (o.tag !== false) {
    pill(ctx, c, many ? 'a full crowd' : 'a few, still settling', cx0 + 14, cy0 + 20, { bg: c.good, size: 13, align: 'left' });
    pill(ctx, c, 'CO2 to the air', cx1 - 14, cy0 + 20, { bg: c.labelMuted, size: 13, align: 'right' });
    pill(ctx, c, 'N to the soil', cx0 + 14, cy1 - 16, { bg: c.s2, size: 13, align: 'left' });
  }
}

/** A fungus: cap, stalk, and a small face. */
export function drawFungi(ctx, c, x, y, s, t, seed = 0) {
  const cap = mix(c.s5, c.bgDeep, 0.12);
  const stalk = mix(c.label, c.wood, 0.35);
  const bob = Math.sin(t * 1.3 + seed) * 1.2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s / 20, s / 20);
  ctx.beginPath();
  ctx.moveTo(-6, 2);
  ctx.quadraticCurveTo(-5, -14, -4, -18);
  ctx.lineTo(4, -18);
  ctx.quadraticCurveTo(5, -14, 6, 2);
  ctx.closePath();
  ctx.fillStyle = darken(stalk, 0.3);
  ctx.fill();
  ctx.fillStyle = stalk;
  ctx.fill();
  for (const s2 of [-1, 1]) {
    ellipse(ctx, s2 * 2.1, -12, 1.5, 1.8);
    ctx.fillStyle = darken(stalk, 0.65);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, -9.5, 2, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.strokeStyle = darken(stalk, 0.6);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, -16);
  ctx.quadraticCurveTo(0, -32, 16, -16);
  ctx.quadraticCurveTo(0, -11, -16, -16);
  ctx.closePath();
  ctx.fillStyle = darken(cap, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, -18);
  ctx.quadraticCurveTo(0, -34, 16, -18);
  ctx.quadraticCurveTo(0, -13, -16, -18);
  ctx.closePath();
  ctx.fillStyle = cap;
  ctx.fill();
  ellipse(ctx, -7, -27, 4.2, 2.4, -0.4);
  ctx.fillStyle = lighten(cap, 0.5);
  ctx.fill();
  ctx.restore();
}

/** A bacterium: a rod with a wagging tail and eyes. */
export function drawBacterium(ctx, c, x, y, s, t, seed = 0) {
  const col = c.mold;
  const wag = Math.sin(t * 2.4 + seed) * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.quadraticCurveTo(-24, wag, -32, wag * 0.6);
  ctx.strokeStyle = darken(col, 0.35);
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.save();
  ctx.rotate(0.5 * Math.sin(t * 1.6 + seed));
  rr(ctx, -14 - 4, -8, 32, 16, 8);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  rr(ctx, -14, -10, 32, 16, 8);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -8, -5, 5, 2.4, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (const s2 of [-1, 1]) {
    ellipse(ctx, 6 + s2 * 4, -2, 2.2, 2.6);
    ctx.fillStyle = darken(col, 0.7);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(11, 2, 2.6, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.strokeStyle = darken(col, 0.6);
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// -- Water going round -------------------------------------------------------------

/**
 * The water cycle's droplets: each rises off the pool and the leaves, condenses
 * on the shoulder of the glass, runs down the inside and drips back. Pure
 * decoration, kept in `dots` so a parked loop may freeze it.
 */
export function drawWaterDrops(ctx, c, dots, t) {
  for (const d of dots) {
    const p = ((d.p + t * d.speed) % 1 + 1) % 1;
    const top = JAR.y0 + 34;
    let x, y, r = 3.2;
    if (p < 0.42) {                                   // evaporating off the soil
      const u = p / 0.42;
      x = JAR.x0 + 40 + u * (JAR.x1 - JAR.x0 - 80) + Math.sin(u * 6 + d.ph) * 12;
      y = SOIL.y0 - 2 - u * (SOIL.y0 - 30 - top);
      r = 3.4 - u * 1.2;
    } else if (p < 0.62) {                            // condensing on the glass
      const u = (p - 0.42) / 0.2;
      x = JAR.x0 + 14 + u * 6;
      y = top + 6 + u * 44;
      r = 2.2 + u * 1.4;
    } else {                                          // running down and dripping back
      const u = (p - 0.62) / 0.38;
      x = JAR.x0 + 18 + u * 16;
      y = top + 50 + u * (SOIL.y0 - top - 58);
      r = 2.6 + (1 - u) * 0.8;
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.water, 0.85);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.water, 0.6), 0.9);
    ctx.fill();
  }
}

/** Make n droplets with staggered phases. */
export function makeDrops(n = 9, seed = 5) {
  const rnd = mulberry32(seed);
  return Array.from({ length: n }, () => ({
    p: rnd(), ph: rnd() * 6, speed: 0.055 + rnd() * 0.05,
  }));
}

// -- The sensor cards ---------------------------------------------------------------

// A sealed jar barely changes its air in a hundred days: the model moves the
// carbon dioxide by tens of ppm and the oxygen by three thousandths of a point.
// So both gas gauges are scaled to the narrow band the model actually visits,
// and the oxygen is read to three decimals, or the drift would be invisible.
const GAUGE_DEF = [
  { key: 'o2', label: 'oxygen', unit: '%', max: 20.90, min: 20.88, col: 's1', dp: 3 },
  { key: 'co2', label: 'carbon dioxide', unit: 'ppm', max: 560, min: 380, col: 's2', dp: 0 },
  { key: 'n', label: 'usable nitrogen', unit: 'mg/kg', max: 560, min: 0, col: 's3', dp: 0 },
  { key: 'dead', label: 'dead matter', unit: 'g', max: 6, min: 0, col: 's5', dp: 1 },
];

/** fmt: { o2, co2, n, dead } with the strings already held by the caller. */
export function drawGauges(ctx, c, fmt, o = {}) {
  if (o.skip) return;
  GAUGE_DEF.forEach((g, i) => {
    const y = gaugeY(i);
    const x = GAUGE.x, w = GAUGE.w, h = GAUGE.h;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.32);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    const col = c[g.col];
    const p1 = pill(ctx, c, g.label, x + 13, y + 17, { bg: mix(c.bgSurface, col, 0.28), ink: c.label, size: 14, align: 'left' });
    pill(ctx, c, g.unit, p1.x0 + p1.w + 6, y + 17, { bg: c.bgSurface, ink: c.labelMuted, size: 13, align: 'left' });
    const val = fmt[g.key];
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 22, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(val, x + w - 14, y + 20);
    // the bar, read on the gauge's own window
    const bx = x + 14, bw = w - 30, by = y + h - 11;
    rr(ctx, bx, by, bw, 8, 4);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.4);
    ctx.fill();
    const raw = g.key === 'n' ? (parseFloat(fmt.n) || 0) : (parseFloat(val) || 0);
    const fw = Math.max(8, bw * Math.max(0, Math.min(1, (raw - g.min) / (g.max - g.min))));
    rr(ctx, bx, by, fw, 8, 4);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, bx + 2, by + 1.5, Math.max(4, fw - 6), 2.5, 1.5);
    ctx.fillStyle = alpha(lighten(col, 0.5), 0.8);
    ctx.fill();
  });
}

// -- Small bottles, for the what-if --------------------------------------------------

/** A bottle in a box, no text: x is the centre, y the shelf line. */
export function drawMiniBottle(ctx, c, x, y, h, world, t, o = {}) {
  const w = h * 0.62;
  const x0 = x - w / 2, y0 = y - h;
  const soilTop = y - h * 0.34;
  const soil = mix(mix(c.waste, c.wood, 0.6), c.bgDeep, 0.32);
  rr(ctx, x0 + 3, y - 4, w - 6, 4, 2);
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x0 + 4, soilTop, w - 8, y - soilTop - 6, 4);
  ctx.fillStyle = soil;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0 + 7, soilTop + 3);
  ctx.lineTo(x0 + w - 7, soilTop + 3);
  ctx.strokeStyle = lighten(soil, 0.28);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the pool of water standing on the soil
  rr(ctx, x0 + 5, soilTop - 5, w - 10, 6, 2);
  ctx.fillStyle = mix(c.water, c.bgDeep, 0.3);
  ctx.fill();
  ctx.fillStyle = darken(mix(c.waste, c.wood, 0.4), 0.35);
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(x0 + 10 + i * ((w - 20) / 7), soilTop + 12 + (i % 3) * 9, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const gr = Math.min(1, world.dead / 5.5);
  for (let i = 0; i < Math.round(gr * 7); i++) {
    ctx.beginPath();
    ctx.arc(x0 + 12 + i * ((w - 26) / 7), soilTop + 1, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.wood, c.waste, 0.5);
    ctx.fill();
  }
  const px = x0 + w * 0.34;
  drawPlant(ctx, c, px, soilTop - 1, h * 0.3 * (0.4 + 0.6 * world.vigor / 100), world.vigor, t, x);
  drawGrass(ctx, c, x0 + w * 0.68, soilTop - 1, h * 0.18 * (0.4 + 0.6 * world.vigor / 100), world.vigor, t, x + 2);
  if (world.snail > 0.5) drawSnail(ctx, c, x0 + w * 0.55, soilTop - 3, h / 130, t);
  if (world.beetle > 0.4) drawBeetle(ctx, c, x0 + w * 0.2, soilTop - 8, h / 150, t);
  if (world.decompKey !== 'none') {
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(x0 + 10 + i * ((w - 22) / 4), soilTop + 8 + (i % 2) * 7, 1.6, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.mold, 0.9);
      ctx.fill();
    }
  }
  // the glass over the top
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x0, y0 + r);
  ctx.arc(x0 + r, y0 + r, r, Math.PI, 0);
  ctx.lineTo(x0 + w, y);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.08);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x0 + r * 1.5, y0 + r * 0.4, r * 0.55, Math.PI * 1.15, Math.PI * 1.45);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.8);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (o.mark) {
    ctx.beginPath();
    ctx.arc(x0 + w * 0.5, y0 + r * 0.7, 9, 0, Math.PI * 2);
    ctx.fillStyle = o.mark;
    ctx.fill();
  }
}

// -- The loops, drawn once and reused by all three scenes ---------------------------

/**
 * The five places every atom goes round: air, plants, animals, the dead, soil.
 * Five places, six legs: the soil hands its nitrogen straight back to the plants,
 * and neither the lane nor the ring can carry that, so `drawLoopUptake` and
 * `drawCycleUptake` draw it on their own.
 */
export const NODES = [
  { key: 'air', label: 'in the air', chip: 'the air', col: 's7' },
  { key: 'plant', label: 'in plants', chip: 'plants', col: 's3' },
  { key: 'animal', label: 'in animals', chip: 'animals', col: 's4' },
  { key: 'dead', label: 'in the dead', chip: 'the dead', col: 's5' },
  { key: 'soil', label: 'in the soil', chip: 'the soil', col: 's2' },
];

/**
 * The nitrogen loop as one closed lane: down the left, round the bottom, up the
 * right, round the top. The node cards sit between the two lanes, so a token
 * on the lane never lands on a label.
 */
export function loopLane(box) {
  const L = box.x + 26, R = box.x + box.w - 26, T = box.y + 26, B = box.y + box.h - 26;
  const cr = Math.min(30, (R - L) / 2, (B - T) / 2);
  const segs = [
    { len: B - T - 2 * cr, f: (t) => ({ x: L, y: T + cr + t * (B - T - 2 * cr) }) },
    { len: (Math.PI / 2) * cr, f: (t) => arcPt(L + cr, B - cr, cr, Math.PI, Math.PI / 2, t) },
    { len: R - L - 2 * cr, f: (t) => ({ x: L + cr + t * (R - L - 2 * cr), y: B }) },
    { len: (Math.PI / 2) * cr, f: (t) => arcPt(R - cr, B - cr, cr, Math.PI / 2, 0, t) },
    { len: B - T - 2 * cr, f: (t) => ({ x: R, y: B - cr - t * (B - T - 2 * cr) }) },
    { len: (Math.PI / 2) * cr, f: (t) => arcPt(R - cr, T + cr, cr, 0, -Math.PI / 2, t) },
    { len: R - L - 2 * cr, f: (t) => ({ x: R - cr - t * (R - L - 2 * cr), y: T }) },
    { len: (Math.PI / 2) * cr, f: (t) => arcPt(L + cr, T + cr, cr, -Math.PI / 2, -Math.PI, t) },
  ];
  const total = segs.reduce((a, s2) => a + s2.len, 0);
  return { L, R, T, B, cr, cx: (L + R) / 2, segs, total };
}
function arcPt(cx, cy, r, a0, a1, t) {
  const a = a0 + (a1 - a0) * t;
  return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
}

/** Point on the lane at u in 0..1: 0 at the top of the left lane, going down. */
export function loopPoint(box, u) {
  const k = loopLane(box);
  let s = (((u % 1) + 1) % 1) * k.total;
  for (const seg of k.segs) {
    if (s <= seg.len || seg === k.segs[k.segs.length - 1]) return seg.f(seg.len ? s / seg.len : 0);
    s -= seg.len;
  }
  return { x: k.L, y: k.T };
}

/** The lane itself, dashed. */
export function drawLoopLane(ctx, c, box, col, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.strokeStyle = col;
  ctx.lineWidth = o.width ?? 3;
  ctx.setLineDash(o.dash ?? [9, 8]);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const p = loopPoint(box, i / 120);
    if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/** The node cards: how wide, and where each one sits down the lane. */
const CARD_W = 152, CARD_H = 40;

/** Where node i sits, top to bottom, so other drawings can meet the cards. */
export function loopNodeY(k, i) {
  const top = k.T + 36, bot = k.B - 36;
  return top + ((bot - top) / (NODES.length - 1)) * i;
}

/** The five node cards, stacked between the two lanes. */
export function drawLoopNodes(ctx, c, box, o = {}) {
  const k = loopLane(box);
  NODES.forEach((n, i) => {
    const y = loopNodeY(k, i);
    const on = !o.on || o.on.has(n.key);
    const col = c[n.col];
    rr(ctx, k.cx - CARD_W / 2, y - 16, CARD_W, CARD_H, 9);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, k.cx - CARD_W / 2, y - 20, CARD_W, CARD_H, 9);
    ctx.fillStyle = on ? mix(c.bgSurface, col, 0.26) : mix(c.bgSurface, c.stroke, 0.12);
    ctx.fill();
    if (on) {
      ctx.strokeStyle = alpha(col, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    pill(ctx, c, o.chips?.[n.key] ?? n.chip, k.cx, y, {
      bg: on ? col : mix(c.bgSurface, c.stroke, 0.3),
      ink: on ? c.bgDeep : c.labelMuted,
      size: 14,
    });
  });
}

/**
 * The sixth leg of the loop, the one the closed lane cannot carry: the soil's
 * usable nitrogen taken up by the roots and carried into the plants. Drawn as an
 * elbow out of the soil card, up the channel between the left lane and the
 * cards, and back in through the edge of the plants card, so it names the two
 * cards it joins and cannot be read as part of the lane.
 */
export function drawLoopUptake(ctx, c, box, o = {}) {
  const k = loopLane(box);
  const col = c[o.col ?? 's3'];
  const ySoil = loopNodeY(k, 4), yPlant = loopNodeY(k, 1);
  const card = k.cx - CARD_W / 2;              // the cards' left edge
  const x = card - 24;                         // in the channel beside the lane
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = o.width ?? 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(card - 2, ySoil);
  ctx.lineTo(x, ySoil);
  ctx.lineTo(x, yPlant);
  ctx.lineTo(card - 2, yPlant);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(card + 9, yPlant);
  ctx.lineTo(card - 1, yPlant - 6.5);
  ctx.lineTo(card - 1, yPlant + 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  return { x, ySoil, yPlant, mid: (ySoil + yPlant) / 2 };
}

/** A labelled atom on the lane. u is 0..1; tag is a short name beside it. */
export function drawLoopToken(ctx, c, box, u, col, tag) {
  const p = loopPoint(box, u);
  const pulse = 1 + 0.08 * Math.sin(u * Math.PI * 8);
  ctx.beginPath();
  ctx.arc(p.x, p.y, 12 * pulse + 2.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.x, p.y - 1, 12 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.x - 3.5, p.y - 4, 3, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (tag) {
    const side = p.x < box.x + box.w / 2 ? -1 : 1;
    pill(ctx, c, tag, p.x + side * 30, p.y, { bg: col, size: 13 });
  }
  return p;
}

/** Arrowheads on the lane, pointing the way the loop runs. */
export function drawLoopArrows(ctx, c, box, col, n = 6, u = 0) {
  for (let i = 0; i < n; i++) {
    const uu = (i + 0.5) / n + u;
    const p = loopPoint(box, uu);
    const a = loopPoint(box, uu + 0.004);
    const b = loopPoint(box, uu - 0.004);
    const ang = Math.atan2(a.y - b.y, a.x - b.x);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-5, 5.5);
    ctx.lineTo(-5, -5.5);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }
}

/** Where node i sits on the ring, as an angle: the air at the top, then round. */
function ringAngle(i) { return -Math.PI / 2 + (i / NODES.length) * Math.PI * 2; }

/**
 * The sixth leg of the ring: the soil's usable nitrogen taken up by the roots
 * and carried into the plants. The five-node lane cannot carry it, so it is
 * drawn as the short chord between the soil card and the plants card, with a
 * tag naming it. Call it after the cards: the head is meant to pierce them.
 */
export function drawCycleUptake(ctx, c, o) {
  const col = c[o.col ?? 's3'];
  const cw = o.cardW ?? 116;
  const p0 = { x: o.cx + Math.cos(ringAngle(4)) * o.r, y: o.cy + Math.sin(ringAngle(4)) * o.r };
  const p1 = { x: o.cx + Math.cos(ringAngle(1)) * o.r, y: o.cy + Math.sin(ringAngle(1)) * o.r };
  const dx = p1.x >= p0.x ? 1 : -1;
  const edge = cw / 2 - 4;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = o.width ?? 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p0.x + dx * edge, p0.y);
  ctx.lineTo(p1.x - dx * edge, p1.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p1.x - dx * edge + dx * 12, p1.y);
  ctx.lineTo(p1.x - dx * edge, p1.y - 6.5);
  ctx.lineTo(p1.x - dx * edge, p1.y + 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (o.tag) pill(ctx, c, o.tag, (p0.x + p1.x) / 2, p0.y - 22, { bg: col, size: 13 });
}

/**
 * The whole cycle as a ring: five node cards round a circle, coloured lanes
 * outside them for each element that travels the loop, a chord across the
 * middle for the soil-to-plants leg, and a token riding an inner orbit.
 * o: { cx, cy, r, cardW, cardH, lanes, on, u, tokenCol, tokenR, tokenOrbit,
 *      uptake, t, chips }
 */
export function drawCycleRing(ctx, c, o) {
  const cx = o.cx, cy = o.cy, r = o.r;
  const cw = o.cardW ?? 116, ch = o.cardH ?? 60;
  for (const ln of o.lanes ?? []) {
    const rr2 = r + (ln.d ?? 30);
    ctx.save();
    ctx.globalAlpha *= ln.on === false ? 0.18 : 1;
    ctx.strokeStyle = c[ln.col];
    ctx.lineWidth = ln.w ?? 3;
    ctx.setLineDash(ln.dash ?? []);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, rr2, ln.a0, ln.a1);
    ctx.stroke();
    ctx.translate(cx + Math.cos(ln.a1) * rr2, cy + Math.sin(ln.a1) * rr2);
    ctx.rotate(ln.a1 + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(-6, -6);
    ctx.lineTo(6, -6);
    ctx.closePath();
    ctx.fillStyle = c[ln.col];
    ctx.fill();
    ctx.restore();
    if (ln.tag) {
      const am = ln.tagA ?? (ln.a0 + ln.a1) / 2;
      pill(ctx, c, ln.tag, cx + Math.cos(am) * (rr2 + 2), cy + Math.sin(am) * (rr2 + 2), {
        bg: c[ln.col], size: 13, alpha: ln.on === false ? 0.35 : 1,
      });
    }
  }
  if (o.u != null && o.tokenCol) {
    // the token rides its own orbit, inside the cards: on a lane it would pass
    // behind every card it passes. Draw the orbit, so the path is a seen one.
    const tr = o.tokenR ?? (r - (o.tokenIn ?? 46));
    if (o.tokenOrbit) {
      ctx.save();
      ctx.globalAlpha *= 0.4;
      ctx.strokeStyle = c[o.tokenCol];
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 9]);
      ctx.beginPath();
      ctx.arc(cx, cy, tr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const a = (((o.u % 1) + 1) % 1) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * tr, y = cy + Math.sin(a) * tr;
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fillStyle = darken(c[o.tokenCol], 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 1, 14, 0, Math.PI * 2);
    ctx.fillStyle = c[o.tokenCol];
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 4, y - 5, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c[o.tokenCol], 0.55);
    ctx.fill();
  }
  NODES.forEach((n, i) => {
    const a = ringAngle(i);
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    const on = !o.on || o.on.has(n.key);
    const col = c[n.col];
    rr(ctx, x - cw / 2, y - ch / 2 + 4, cw, ch, 10);
    ctx.fillStyle = darken(c.bgSurface, 0.32);
    ctx.fill();
    rr(ctx, x - cw / 2, y - ch / 2, cw, ch, 10);
    ctx.fillStyle = on ? mix(c.bgSurface, col, 0.26) : mix(c.bgSurface, c.stroke, 0.14);
    ctx.fill();
    if (on) {
      ctx.strokeStyle = alpha(col, 0.85);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawNodeArt(ctx, c, n.key, x, y, ch, o.t ?? 0);
    pill(ctx, c, o.chips?.[n.key] ?? n.chip, x, y + ch / 2 - 15, {
      bg: on ? col : mix(c.bgSurface, c.stroke, 0.3), ink: on ? c.bgDeep : c.labelMuted, size: 14,
    });
  });
  if (o.uptake) drawCycleUptake(ctx, c, { ...o, tag: typeof o.uptake === 'string' ? o.uptake : null });
}

/** The little drawing inside a node card. */
export function drawNodeArt(ctx, c, key, x, y, ch, t) {
  if (key === 'plant') drawPlant(ctx, c, x, y + ch / 2 - 26, 40, 100, t, 1);
  else if (key === 'animal') drawSnail(ctx, c, x, y - 2, 0.8, t);
  else if (key === 'dead') {
    ctx.save();
    ctx.translate(x, y - 4);
    leafShape(ctx, -9, 4, 40, 15, -0.3, mix(c.wood, c.waste, 0.62));
    leafShape(ctx, 11, -6, 30, 11, 0.5, darken(mix(c.wood, c.waste, 0.75), 0.15));
    ctx.restore();
  } else if (key === 'soil') {
    drawFungi(ctx, c, x - 12, y + 4, 22, t, 0.6);
    drawBacterium(ctx, c, x + 16, y - 6, 0.6, t, 1.4);
  } else {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x - 12 + i * 12, y - 4 + (i % 2) * 8, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s7, 0.9);
      ctx.fill();
    }
  }
}

/**
 * A soil panel in any box: the cross-section with a pool on top, roots, the
 * plants, the pile of the dead, and the crowd. Used by the explain and what-if
 * scenes; scene 1 draws the whole jar instead.
 */
export function drawSoilPanel(ctx, c, box, world, t, o = {}) {
  const top = box.y + box.h * 0.5;
  const soil = mix(mix(c.waste, c.wood, 0.6), c.bgDeep, 0.3);
  rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, o.title ?? 'the jar, in section', box.x + 12, box.y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
  // the rim of the jar, so the panel reads as the bottle and not a box of earth
  ctx.beginPath();
  ctx.moveTo(box.x + 14, top - 12);
  ctx.lineTo(box.x + box.w - 14, top - 12);
  ctx.strokeStyle = alpha(c.glass, 0.8);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the soil block
  rr(ctx, box.x + 6, top, box.w - 12, box.y + box.h - 6 - top, 7);
  ctx.fillStyle = soil;
  ctx.fill();
  rr(ctx, box.x + 9, top + 3, box.w - 18, 7, 4);
  ctx.fillStyle = lighten(soil, 0.2);
  ctx.fill();
  const rnd = mulberry32(17);
  ctx.fillStyle = darken(soil, 0.4);
  for (let i = 0; i < 40; i++) {
    const x = box.x + 14 + rnd() * (box.w - 28);
    const y = top + 12 + rnd() * (box.y + box.h - top - 24);
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + rnd() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // the pool on the soil
  rr(ctx, box.x + 8, top - 9, box.w - 16, 11, 4);
  ctx.fillStyle = darken(c.water, 0.35);
  ctx.fill();
  rr(ctx, box.x + 10, top - 7, box.w - 20, 8, 3);
  ctx.fillStyle = mix(c.water, c.bgDeep, 0.2);
  ctx.fill();
  // roots
  ctx.strokeStyle = alpha(darken(mix(c.wood, c.waste, 0.6), 0.45), 0.85);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const rx = box.x + 26 + i * ((box.w - 60) / 2);
    ctx.beginPath();
    ctx.moveTo(rx, top + 6);
    ctx.quadraticCurveTo(rx + (i % 2 ? 16 : -16), top + 40, rx + (i % 2 ? -10 : 10), top + 76);
    ctx.stroke();
  }
  // what is alive in it
  const vig = world.vigor;
  const h = box.h * 0.4 * (0.45 + 0.55 * (world.plant / 100)) * (0.5 + 0.5 * (vig / 100));
  drawGrass(ctx, c, box.x + 34, top - 1, h * 0.55, vig, t, 0);
  drawPlant(ctx, c, box.x + 66, top - 1, h, vig, t, 0.4);
  drawPlant(ctx, c, box.x + box.w - 60, top - 1, h * 0.85, vig, t, 3.3);
  const sn = Math.min(2, Math.round(world.snail));
  for (let i = 0; i < sn; i++) drawSnail(ctx, c, box.x + box.w - 118 + i * 30, top - 6, 0.95, t + i);
  if (world.beetle > 0.4) drawBeetle(ctx, c, box.x + 128, top + 10, 0.85, t);
  drawDeadMatter(ctx, c, world.dead, t, { x0: box.x + 20, w: box.w - 40, y: top });
  if (world.decompKey !== 'none') {
    const n = world.decompKey === 'many' ? 9 : 4;
    for (let i = 0; i < n; i++) {
      const x = box.x + 20 + rnd() * (box.w - 40);
      const y = top + 18 + rnd() * (box.y + box.h - top - 34);
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.mold, 0.95);
      ctx.fill();
    }
  }
  return { top };
}
