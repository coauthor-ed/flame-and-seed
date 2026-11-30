/**
 * RemoveKit - the three sabotages, the bottle beside the Earth, and the
 * carbon that was banked and never came back. One kit for both scenes of
 * L08-08-05:
 *
 *   BottleWorldScene-remove          the real carbon dioxide record since 1800,
 *                                    the Earth model that runs on it, and the
 *                                    readouts both sides are judged on
 *   BottleWorldScene-remove-labelled  the slow loop: fern to seam to furnace
 *
 * The bottle, its soil in section, its plants, snails, beetles, fungi and its
 * small bottle are the family's: drawn once in L08-08-03/BottleWorldKit.js and
 * imported here, so the two lessons are one world.
 *
 * Model numbers, all of them the scenes' own unless a line says it is measured:
 *   the record      carbon dioxide in ppm, ice cores to 1958 and Mauna Loa
 *                   after it (CO2_RECORD); past the last measured year it keeps
 *                   rising at RATE = 2.5 ppm a year, the pace it has actually
 *                   risen at
 *   PPM0 = 280      the pre-industrial air, and the doubling PPM2X = 560
 *   temperature     1.5 C for each doubling of the air, which is the rise the
 *                   Earth has actually taken from carbon dioxide alone, so the
 *                   425 ppm of 2025 reads +0.9 C. The other well-mixed
 *                   greenhouse gases account for most of the rest of the
 *                   warming the Earth has shown
 *   sea             the sea soaks up SEA_TAKE = 0.8 of the extra air, and loses
 *                   PH_K = 0.6 of a pH unit for each tenfold step of its own
 *                   carbon dioxide: 8.20 at 280 ppm, 8.11 at 425 ppm. The model
 *                   calls it given out PH_FAIL below PH0, that is at pH 8.1
 *   soil            260 mg/kg of usable nitrogen, the bottle's own number; with
 *                   the returners gone it is used up in N_YEARS = 45 years
 *   forest          100 = the ground under forest in 1800. Doubling the carbon
 *                   dioxide lifts it by at most 8%, and then no further: the
 *                   leaves are limited by something other than the air
 *   plant-eaters    1 = a forest with a wolf on it. Without one they pass 11 in
 *                   a decade, strip the forest in about 25 years, then crash
 *
 * No scene class lives in this file. Colours are StoryKit's closed palette.
 */
import {
  mix, alpha, lighten, darken, font, rr, ellipse, pill, mulberry32, drawClockIcon,
} from '../shared/StoryKit.js';
import { drawMolIcon } from '../L08-08-01/OneCarbonKit.js';
import {
  Bottle, M, drawSoilPanel, drawSnail, drawMiniBottle, drawPlant, drawDeadMatter,
} from '../L08-08-03/BottleWorldKit.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const T = Math.PI * 2;

// -- The carbon dioxide record ------------------------------------------------------

/** Measured carbon dioxide in the air, ppm. Ice cores to 1958, Mauna Loa after. */
export const CO2_RECORD = [
  [1800, 283], [1850, 285], [1900, 296], [1910, 299], [1920, 303], [1930, 306],
  [1940, 310], [1950, 311], [1960, 317], [1970, 326], [1980, 339], [1990, 354],
  [2000, 369], [2010, 389], [2015, 401], [2020, 414], [2024, 422], [2025, 425],
];
export const PPM0 = 280;              // the pre-industrial air
export const PPM2X = 560;             // twice it
export const NOW = 2025;              // the last year in the record
const RATE = 2.5;                     // ppm a year, the pace it has actually risen

/** The air's carbon dioxide in a year: the record, then the record's own pace. */
export function co2At(year) {
  const rec = CO2_RECORD;
  if (year <= rec[0][0]) return rec[0][1];
  for (let i = 1; i < rec.length; i++) {
    if (year <= rec[i][0]) {
      const [ya, pa] = rec[i - 1];
      const [yb, pb] = rec[i];
      return pa + ((pb - pa) * (year - ya)) / (yb - ya);
    }
  }
  const [ly, lp] = rec[rec.length - 1];
  return lp + RATE * (year - ly);
}

export const EM = {
  Y0: 1800,              // the year the Earth model starts in
  Y1: 2100,              // the furthest year the record is run out to
  RUN_S: 6.5,            // a run, in seconds
  // How far each removal is run: the two removals are read over the century the
  // slide asks for, and the doubling has to reach past the present year, so it
  // gets the three centuries up to 2100.
  YEARS: { none: 300, decomp: 100, predator: 100, co2: 300 },
  T_PER_DBL: 1.5,        // degrees for each doubling of the air, CO2 alone
  T0: 15,                // the pre-industrial sea surface
  PH0: 8.2,              // the sea at 280 ppm
  SEA_TAKE: 0.8,         // the share of the extra air the sea soaks up
  PH_K: 0.6,             // pH lost per tenfold step of the sea's own carbon dioxide
  PH_FAIL: 0.1,          // pH units down at which the model calls the sea given out
  N0: 260,               // mg/kg of usable nitrogen in the soil
  N_YEARS: 45,           // with no returners, that nitrogen is gone in this many years
  FOREST0: 100,          // per cent of the ground under forest, 1800
  DEER0: 1,              // plant-eaters, an index
  LITTER0: 1,            // the dead on the forest floor, an index
  LEAF_GAIN: 0.08,       // the most the leaves can make of a doubling: 8% more
};

/** The Earth's three removals, with the year each one reads on the model. */
export const SAB = [
  {
    key: 'decomp', short: 'no decomposers', name: 'decomposers',
    picks: ['the plants', 'the soil', 'the sea'], answer: 'the soil',
  },
  {
    key: 'predator', short: 'no top predator', name: 'top predator',
    picks: ['the sea', 'the plants', 'the soil'], answer: 'the plants',
  },
  {
    key: 'co2', short: 'double the CO2', name: 'carbon dioxide',
    picks: ['the plants', 'the air', 'the sea'], answer: 'the sea',
  },
];
export const sabOf = (key) => SAB.find((s) => s.key === key) ?? null;

// -- The Earth model -----------------------------------------------------------------

/**
 * The whole Earth with the same readouts as the bottle, scaled up: the air's
 * carbon dioxide on the measured record, the forest, the plant-eaters, the
 * dead on the floor, the soil's usable nitrogen, the sea surface and the sea's
 * acidity. `step` advances whole years; the run covers 1800 to 2100 in RUN_S.
 */
export class Earth {
  constructor(seed = 5) {
    this.seed = seed;
    this.sab = 'none';
    this.reset();
  }

  /** o: { sab: 'none' | 'decomp' | 'predator' | 'co2' } */
  configure(o = {}) { this.sab = o.sab ?? 'none'; return this; }

  reset() {
    this.year = EM.Y0;
    this.running = false;
    this.done = false;
    this.soilN = EM.N0;
    this.litter = EM.LITTER0;
    this.forest = EM.FOREST0;
    this.deer = EM.DEER0;
    this.peakDeer = EM.DEER0;
    this.failYear = -1;
    this.failPart = '';
    return this;
  }

  start() { this.running = !this.done; return this; }
  stop() { this.running = false; return this; }
  get busy() { return this.running; }
  /** True once the clock has passed the year the model started in. */
  get started() { return this.year > EM.Y0; }

  get co2() { return co2At(this.year); }
  /** The year this removal's run ends in. */
  get endYear() { return EM.Y0 + (EM.YEARS[this.sab] ?? EM.YEARS.none); }
  /** How many years the run covers. */
  get span() { return this.endYear - EM.Y0; }
  /** The rise above the pre-industrial sea surface, in degrees C. */
  get temp() { return EM.T_PER_DBL * Math.log2(Math.max(1e-6, this.co2 / PPM0)); }
  /** The sea's acidity. 8.20 before the industrial age, 8.11 now. */
  get ph() {
    const sea = this.co2 * EM.SEA_TAKE + PPM0 * (1 - EM.SEA_TAKE);
    return EM.PH0 - EM.PH_K * Math.log10(Math.max(1e-6, sea / PPM0));
  }
  /** 1 = a shell as thick as it was in 1800. */
  get shell() { return clamp((this.ph - 7.95) / 0.25, 0.15, 1); }
  get progress() { return clamp((this.year - EM.Y0) / this.span, 0, 1); }

  advance(dYears) {
    let ev = null;
    let left = dYears;
    while (left > 0 && this.running) {
      const d = Math.min(1, left);
      left -= d;
      this.year += d;
      const e = this.step(d);
      if (e && !ev) ev = e;
      if (this.year >= this.endYear) {
        this.year = this.endYear;
        this.running = false;
        this.done = true;
        this._checkFail();
        if (!ev) ev = 'end';
      }
    }
    return ev;
  }

  /** A year (or a fraction of one) passes. Returns an event name or null. */
  step(dy) {
    let ev = null;
    if (this.sab === 'decomp') {
      this.soilN = Math.max(0, this.soilN - (EM.N0 / EM.N_YEARS) * dy);
      this.litter = Math.min(9, this.litter + 0.09 * dy);
      const feed = this.soilN / EM.N0;
      this.forest = clamp(this.forest + (feed - 0.5) * 2.6 * dy, 3, 100);
    } else if (this.sab === 'predator') {
      const cap = 1 + 0.11 * this.forest;
      const rel = 0.22 * (1 - this.deer / cap) - 0.05;
      this.deer = clamp(this.deer + clamp(this.deer * rel, -0.3, 0.3) * dy, 0.05, 14);
      this.forest = clamp(this.forest - Math.max(0, this.deer - 1) * 0.36 * dy, 1, 100);
      this.litter = Math.min(9, this.litter + 0.012 * dy);
      this.peakDeer = Math.max(this.peakDeer, this.deer);
    } else if (this.sab === 'co2') {
      const extra = clamp((this.co2 - PPM0) / (PPM2X - PPM0), 0, 1);
      const want = EM.FOREST0 * (1 + EM.LEAF_GAIN * extra);
      this.forest += (want - this.forest) * 0.06 * dy;
      this.litter = Math.min(9, this.litter + 0.006 * dy);
    }
    ev = this._checkFail();
    return ev;
  }

  /** The first part of the world to give way, and the year it did. */
  _checkFail() {
    let part = '';
    let year = -1;
    if (this.sab === 'decomp') {
      if (this.soilN <= 0) { part = 'the soil'; year = Math.round(this.year); }
    } else if (this.sab === 'predator') {
      if (this.forest <= 50) { part = 'the plants'; year = Math.round(this.year); }
    } else if (this.sab === 'co2') {
      if (this.ph <= EM.PH0 - EM.PH_FAIL) { part = 'the sea'; year = Math.round(this.year); }
    }
    if (part && (this.failYear < 0 || year < this.failYear)) {
      this.failYear = year;
      this.failPart = part;
      return 'fail';
    }
    return null;
  }

  /** Everything the readouts and the log need, in one object. */
  verdict() {
    return {
      year: Math.round(this.year),
      forest: this.forest,
      deer: this.deer,
      peakDeer: this.peakDeer,
      litter: this.litter,
      n: Math.round(this.soilN),
      co2: Math.round(this.co2),
      temp: this.temp,
      ph: this.ph,
      failYear: this.failYear,
      failPart: this.failPart,
      gone: this.forest <= 6,
    };
  }
}

// -- The Earth, drawn ---------------------------------------------------------------

/** A conifer or a bare trunk: a flat fill, a cushion, a highlight, and a face. */
export function drawTree(ctx, c, x, yBase, h, health, t, seed = 0) {
  const v = clamp(health, 0, 1.1);
  const trunk = mix(c.wood, c.waste, 0.55);
  const leaf = v > 0.35 ? mix(c.s3, c.warning, clamp(1 - v, 0, 1) * 0.9)
    : mix(c.warning, c.waste, 0.45);
  const sway = Math.sin(t * 0.8 + seed) * (v > 0.3 ? 1.2 : 0.2);
  const w = h * 0.34;
  const fy = yBase - h * 0.2;
  ctx.save();
  // trunk
  ctx.fillStyle = darken(trunk, 0.3);
  rr(ctx, x - w * 0.16 + 1.5, yBase - h * 0.42, w * 0.32, h * 0.42, 3);
  ctx.fill();
  ctx.fillStyle = trunk;
  rr(ctx, x - w * 0.16, yBase - h * 0.44, w * 0.32, h * 0.44, 3);
  ctx.fill();
  const tiers = h > 34 ? 3 : 2;
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers;
    const cy = yBase - h * (0.32 + u * 0.56);
    const rw = w * (0.5 + 0.5 * (1 - u));
    const rh = h * 0.3;
    const dx = sway * (0.4 + u);
    ctx.beginPath();
    ctx.moveTo(x + dx - rw, cy);
    ctx.quadraticCurveTo(x + dx - rw * 0.5, cy - rh * 1.25, x + dx, cy - rh);
    ctx.quadraticCurveTo(x + dx + rw * 0.5, cy - rh * 1.25, x + dx + rw, cy);
    ctx.closePath();
    ctx.fillStyle = darken(leaf, 0.32);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + dx - rw + 1.5, cy + 1.5);
    ctx.quadraticCurveTo(x + dx - rw * 0.5, cy - rh * 1.25 + 1.5, x + dx, cy - rh + 1.5);
    ctx.quadraticCurveTo(x + dx + rw * 0.5, cy - rh * 1.25 + 1.5, x + dx + rw - 1.5, cy + 1.5);
    ctx.closePath();
    ctx.fillStyle = leaf;
    ctx.fill();
    ellipse(ctx, x + dx - rw * 0.28, cy - rh * 0.5, rw * 0.26, rh * 0.16, -0.4);
    ctx.fillStyle = alpha(lighten(leaf, 0.55), 0.75);
    ctx.fill();
  }
  if (v > 0.4) {
    // a face, only while there is something to smile about
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * 2.6, fy, 1.5, 0, T);
      ctx.fillStyle = darken(trunk, 0.7);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, fy + 2.2, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(trunk, 0.7);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else if (v > 0.12) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * 1.4, fy - 1.6);
      ctx.lineTo(x + s * 3.8, fy + 1.6);
      ctx.moveTo(x + s * 3.8, fy - 1.6);
      ctx.lineTo(x + s * 1.4, fy + 1.6);
      ctx.strokeStyle = darken(trunk, 0.7);
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A deer: four legs, a body, a neck, a head with antlers, and a face. */
export function drawDeer(ctx, c, x, y, s, t, o = {}) {
  const coat = o.tan ? mix(c.s6, c.warning, 0.4) : mix(c.wood, c.warning, 0.55);
  const bob = Math.sin(t * 2.2 + x * 0.03) * 0.8;
  ctx.save();
  ctx.translate(x, y + bob * 0.5);
  ctx.scale(s, s);
  const leg = (lx) => {
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx + Math.sin(t * 2.2 + lx) * 1.2, 9);
    ctx.strokeStyle = darken(coat, 0.35);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  };
  leg(-7); leg(-3); leg(4); leg(8);
  // body
  ellipse(ctx, 0, -4, 11, 6.5);
  ctx.fillStyle = darken(coat, 0.3);
  ctx.fill();
  ellipse(ctx, -0.5, -5.5, 11, 6.5);
  ctx.fillStyle = coat;
  ctx.fill();
  ellipse(ctx, -3, -8, 4.5, 2.2, -0.2);
  ctx.fillStyle = alpha(lighten(coat, 0.5), 0.7);
  ctx.fill();
  // neck and head
  ctx.beginPath();
  ctx.moveTo(6, -8);
  ctx.quadraticCurveTo(12, -16, 10, -22);
  ctx.strokeStyle = coat;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ellipse(ctx, 11, -24, 5.4, 4, 0.2);
  ctx.fillStyle = darken(coat, 0.28);
  ctx.fill();
  ellipse(ctx, 10.5, -25, 5.4, 4, 0.2);
  ctx.fillStyle = coat;
  ctx.fill();
  ellipse(ctx, 7.2, -22.5, 2.4, 1.8, -0.3);
  ctx.fillStyle = darken(coat, 0.5);
  ctx.fill();
  // antlers
  ctx.strokeStyle = darken(coat, 0.45);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(12, -28);
  ctx.lineTo(15, -35);
  ctx.moveTo(13.6, -32);
  ctx.lineTo(9, -34);
  ctx.moveTo(9.6, -27.5);
  ctx.lineTo(5.5, -33);
  ctx.moveTo(7.6, -31);
  ctx.lineTo(11, -33);
  ctx.stroke();
  // face
  ctx.beginPath();
  ctx.arc(12.6, -24.6, 1.4, 0, T);
  ctx.fillStyle = darken(coat, 0.7);
  ctx.fill();
  ctx.beginPath();
  if (o.happy) ctx.arc(13.4, -21.4, 1.8, 0.15 * Math.PI, 0.85 * Math.PI);
  else ctx.arc(13.4, -20.6, 1.8, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.strokeStyle = darken(coat, 0.7);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

/** A wolf: low, long, grey, with a brush tail and a pointed snout. */
export function drawWolf(ctx, c, x, y, s, t, o = {}) {
  const coat = mix(c.stroke, c.label, 0.42);
  const bob = Math.sin(t * 2.4 + x * 0.05) * 0.6;
  ctx.save();
  ctx.translate(x, y + bob * 0.4);
  ctx.scale(s, s);
  const leg = (lx) => {
    ctx.beginPath();
    ctx.moveTo(lx, -2);
    ctx.lineTo(lx + Math.sin(t * 2.4 + lx) * 1.4, 6);
    ctx.strokeStyle = darken(coat, 0.35);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  };
  leg(-8); leg(-4); leg(5); leg(9);
  // brush tail
  ctx.beginPath();
  ctx.moveTo(-10, -8);
  ctx.quadraticCurveTo(-20, -12 + Math.sin(t * 3) * 2, -22, -6);
  ctx.strokeStyle = darken(coat, 0.2);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  // body
  ellipse(ctx, 0, -7, 12, 6);
  ctx.fillStyle = darken(coat, 0.3);
  ctx.fill();
  ellipse(ctx, -0.5, -8.5, 12, 6);
  ctx.fillStyle = coat;
  ctx.fill();
  ellipse(ctx, -4, -11, 5, 2, -0.2);
  ctx.fillStyle = alpha(lighten(coat, 0.45), 0.7);
  ctx.fill();
  // neck and head
  ctx.beginPath();
  ctx.moveTo(8, -11);
  ctx.quadraticCurveTo(14, -17, 12, -21);
  ctx.strokeStyle = coat;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ellipse(ctx, 14, -22, 5.6, 4.2, -0.3);
  ctx.fillStyle = darken(coat, 0.28);
  ctx.fill();
  ellipse(ctx, 13.5, -23, 5.6, 4.2, -0.3);
  ctx.fillStyle = coat;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(17, -24);
  ctx.lineTo(21, -21.5);
  ctx.lineTo(17, -19.6);
  ctx.closePath();
  ctx.fillStyle = darken(coat, 0.15);
  ctx.fill();
  for (const e of [11.4, 15.4]) {
    ctx.beginPath();
    ctx.moveTo(e, -26);
    ctx.lineTo(e - 1.4, -30);
    ctx.lineTo(e + 1.8, -27.4);
    ctx.closePath();
    ctx.fillStyle = darken(coat, 0.3);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(15, -24.4, 1.3, 0, T);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  if (o.happy === false) ctx.arc(16, -20.6, 1.8, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(16, -21.4, 1.8, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(coat, 0.7);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(19.4, -21.6, 1.1, 0, T);
  ctx.fillStyle = darken(coat, 0.7);
  ctx.fill();
  ctx.restore();
}

/** Where the wolf stands, drawn as a dashed ring and a cross when it is gone. */
export function drawWolfMark(ctx, c, x, y, r, gone, t) {
  ctx.save();
  if (gone) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, T);
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = alpha(c.bad, 0.9);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x - r * 0.45, y - r * 0.45);
    ctx.lineTo(x + r * 0.45, y + r * 0.45);
    ctx.moveTo(x + r * 0.45, y - r * 0.45);
    ctx.lineTo(x - r * 0.45, y + r * 0.45);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x, y, r + 2 + Math.sin(t * 2) * 0.8, 0, T);
    ctx.strokeStyle = alpha(c.good, 0.75);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** A shell on the sea bed. `thin` 1 is a full shell, 0.15 a dissolving one. */
export function drawShell(ctx, c, x, y, s, t, thin, o = {}) {
  const col = mix(c.s5, c.label, 0.25);
  const worn = 1 - thin;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.quadraticCurveTo(-13, -12, 0, -14);
  ctx.quadraticCurveTo(13, -12, 14, 4);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-13, 3);
  ctx.quadraticCurveTo(-12, -12, 0, -13.5);
  ctx.quadraticCurveTo(12, -12, 13, 3);
  ctx.closePath();
  ctx.fillStyle = mix(col, c.bgDeep, worn * 0.45);
  ctx.fill();
  ctx.strokeStyle = alpha(darken(col, 0.4), 0.9);
  ctx.lineWidth = Math.max(0.8, 1.8 * thin);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 4.6, 3);
    ctx.lineTo(i * 2.4, -11 + Math.abs(i) * 1.4);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-13, 3);
  ctx.lineTo(13, 3);
  ctx.stroke();
  if (worn > 0.4 && !o.silent) {
    // the shell is dissolving: a chip of it goes
    ctx.globalAlpha = (worn - 0.4) * 1.6;
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.3 + i / 3) % 1);
      ctx.beginPath();
      ctx.arc(-6 + u * 12, 4 - u * 8, 2 - u, 0, T);
      ctx.fillStyle = mix(col, c.bgDeep, 0.3);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The warmth the ground and the sea give off: up into the air, and back down. */
function drawHeatArrows(ctx, c, x0, x1, top, gY, caught, t) {
  const xs = [0.16, 0.5, 0.84].map((u) => x0 + (x1 - x0) * u);
  const span = gY - top;
  xs.forEach((x, i) => {
    const back = caught > 0.1 && (i + 0.5) / xs.length < caught;
    const ph = t * 1.4 + i * 2.1;
    const col = back ? c.s6 : c.warning;
    ctx.save();
    ctx.globalAlpha = 0.6 + 0.3 * Math.sin(ph);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (back) {
      // up out of the ground, stopped by the blanket, and back down again
      const turn = gY - span * 0.42;
      ctx.beginPath();
      ctx.moveTo(x - 7, gY - 2);
      ctx.quadraticCurveTo(x - 12, (gY + turn) / 2, x - 7, turn + 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 16, turn);
      ctx.lineTo(x + 16, turn);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 7, turn + 3);
      ctx.quadraticCurveTo(x + 12, (turn + gY) / 2, x + 7, gY - 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 2, gY - 10);
      ctx.lineTo(x + 7, gY - 2);
      ctx.lineTo(x + 12, gY - 10);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(x, gY);
      ctx.quadraticCurveTo(x + 8, (gY + top) / 2, x, top + 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 5, top + 12);
      ctx.lineTo(x, top + 3);
      ctx.lineTo(x + 5, top + 12);
      ctx.stroke();
    }
    ctx.restore();
  });
}

/**
 * The whole Earth in cross-section, in any box: air with its carbon dioxide and
 * its warmth, the forest, the soil, the sea and its bed.
 * o: { t, e, showHeat, scale }
 */
export function drawEarthWorld(ctx, c, box, e, t, o = {}) {
  const gY = box.y + box.h * 0.44;              // the ground and the sea surface
  const bedY = box.y + box.h * 0.70;            // the sea bed
  const seaX = box.x + box.w * 0.60;
  const ppm = e.co2;
  const k = clamp((ppm - PPM0) / (PPM2X - PPM0), 0, 1.3);
  const veg = clamp(e.forest / 100, 0, 1.1);
  const rock = mix(c.waste, c.bgDeep, 0.45);
  const soil = mix(c.wood, c.waste, 0.72);

  // -- the air
  const sky = mix(c.bgSurface, c.s1, 0.08 + 0.13 * Math.min(1, k));
  rr(ctx, box.x, box.y, box.w, gY - box.y, 8);
  ctx.fillStyle = sky;
  ctx.fill();
  if (k > 0.15) {
    // the blanket: the air itself warms, warmest where the gas sits
    rr(ctx, box.x, gY - (gY - box.y) * 0.42, box.w, (gY - box.y) * 0.42, 8);
    ctx.fillStyle = mix(sky, c.s6, 0.1 + 0.12 * Math.min(1, k));
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(box.x + 26, box.y + 24, 9, 0, T);
  ctx.fillStyle = c.warning;
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * T + t * 0.12;
    ctx.beginPath();
    ctx.moveTo(box.x + 26 + Math.cos(a) * 12, box.y + 24 + Math.sin(a) * 12);
    ctx.lineTo(box.x + 26 + Math.cos(a) * 16, box.y + 24 + Math.sin(a) * 16);
    ctx.strokeStyle = alpha(c.warning, 0.7);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  const rnd = mulberry32(20250805);
  const nDot = 8 + Math.round(20 * Math.min(1.15, k));
  for (let i = 0; i < nDot; i++) {
    const dx = rnd() * (seaX - box.x - 30) + 16;
    const dy = 8 + rnd() * (gY - box.y - 34);
    const ph = rnd() * 6;
    ctx.beginPath();
    ctx.arc(box.x + dx + Math.sin(t * 0.5 + ph) * 2.4, box.y + dy + Math.cos(t * 0.4 + ph) * 1.6, 3, 0, T);
    ctx.fillStyle = alpha(c.s1, 0.85);
    ctx.fill();
  }

  // -- the rock under everything
  rr(ctx, box.x, bedY, box.w, box.y + box.h - bedY, 8);
  ctx.fillStyle = rock;
  ctx.fill();
  for (let i = 0; i < 14; i++) {
    const x = box.x + 10 + ((i * 47) % (box.w - 20));
    const y = bedY + 8 + ((i * 29) % Math.max(6, box.y + box.h - bedY - 14));
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + (i % 3) * 0.7, 0, T);
    ctx.fillStyle = darken(rock, 0.3);
    ctx.fill();
  }

  // -- the sea
  const seaTop = gY;
  rr(ctx, seaX - 2, seaTop, box.x + box.w - seaX + 2, bedY - seaTop + 2, 6);
  ctx.fillStyle = darken(c.water, 0.4);
  ctx.fill();
  rr(ctx, seaX, seaTop + 2, box.x + box.w - seaX - 2, bedY - seaTop, 6);
  ctx.fillStyle = mix(c.water, c.bgDeep, 0.3 + 0.14 * (1 - e.shell));
  ctx.fill();
  rr(ctx, seaX + 2, seaTop + 3, box.x + box.w - seaX - 6, 9, 4);
  ctx.fillStyle = mix(c.water, c.bgSurface, 0.25);
  ctx.fill();
  ctx.strokeStyle = alpha(lighten(c.water, 0.5), 0.6);
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    for (let x = seaX + 4; x <= box.x + box.w - 4; x += 12) {
      const y = seaTop + 7 + i * 9 + Math.sin((x + t * (16 + i * 9)) / 22) * 1.6;
      if (x === seaX + 4) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  drawShell(ctx, c, box.x + box.w - 32, bedY - 3, 0.9, t, e.shell);

  // -- the land
  const ground = mix(c.warning, c.s3, clamp(veg * 1.4, 0, 1));
  rr(ctx, box.x, gY - 3, seaX - box.x + 4, 9, 4);
  ctx.fillStyle = darken(ground, 0.3);
  ctx.fill();
  rr(ctx, box.x, gY - 4, seaX - box.x + 4, 9, 4);
  ctx.fillStyle = ground;
  ctx.fill();
  rr(ctx, box.x, gY + 4, seaX - box.x, bedY - gY, 6);
  ctx.fillStyle = soil;
  ctx.fill();
  rr(ctx, box.x + 4, gY + 8, seaX - box.x - 8, 6, 3);
  ctx.fillStyle = lighten(soil, 0.2);
  ctx.fill();
  // roots, thinned with the nitrogen
  ctx.strokeStyle = alpha(darken(soil, 0.45), 0.8);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const nRoot = Math.max(1, Math.round(veg * 4));
  for (let i = 0; i < nRoot; i++) {
    const rx = box.x + 16 + i * ((seaX - box.x - 32) / Math.max(1, nRoot - 0.001));
    ctx.beginPath();
    ctx.moveTo(rx, gY + 6);
    ctx.quadraticCurveTo(rx + (i % 2 ? 8 : -8), gY + 20, rx + (i % 2 ? -4 : 4), gY + 32);
    ctx.stroke();
  }
  // the pile of the dead
  if (e.litter > 1.1) {
    const n = Math.min(9, Math.round(e.litter));
    const r2 = mulberry32(31);
    for (let i = 0; i < n; i++) {
      const x = box.x + 12 + r2() * (seaX - box.x - 24);
      ellipse(ctx, x, gY - 6 - r2() * 5, 6 + r2() * 4, 2.4 + r2() * 1.6, r2() * 1.4);
      ctx.fillStyle = alpha(darken(mix(c.wood, c.waste, 0.7), 0.3), 0.9);
      ctx.fill();
    }
  }
  // the returners, in the soil
  if (e.sab !== 'decomp') {
    const r3 = mulberry32(17);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(box.x + 14 + r3() * (seaX - box.x - 28), gY + 14 + r3() * (bedY - gY - 20), 2.2, 0, T);
      ctx.fillStyle = alpha(c.mold, 0.9);
      ctx.fill();
    }
  }
  // the soil's usable nitrogen, as a bar the learner can watch fall
  const nFrac = clamp(e.soilN / EM.N0, 0, 1);
  const nY = box.y + box.h - 22;
  rr(ctx, box.x + 10, nY, 96, 7, 3.5);
  ctx.fillStyle = darken(c.bgDeep, 0.15);
  ctx.fill();
  rr(ctx, box.x + 10, nY, Math.max(6, 96 * nFrac), 7, 3.5);
  ctx.fillStyle = nFrac > 0.2 ? c.s2 : c.bad;
  ctx.fill();

  // -- the forest
  const nTree = clamp(Math.round(veg * 6), 0, 6);
  for (let i = 0; i < nTree; i++) {
    const u = (i + 0.5) / nTree;
    const th = 30 + 16 * (0.6 + 0.4 * Math.sin(i * 2.1 + e.year * 0.01));
    drawTree(ctx, c, box.x + 18 + u * (seaX - box.x - 40), gY - 4, th, veg, t, i * 1.7);
  }
  // the plant-eaters, and the wolf that keeps them in check
  const nDeer = clamp(Math.round(e.deer / 3), 1, 4);
  const gone = e.sab === 'predator';
  for (let i = 0; i < nDeer; i++) {
    const u = (i + 0.5) / nDeer;
    drawDeer(ctx, c, box.x + 24 + u * (seaX - box.x - 76), gY - 5, 0.8, t + i * 1.3, {
      happy: e.deer < 3,
    });
  }
  const wx = box.x + (seaX - box.x) * 0.76;
  if (gone) drawWolfMark(ctx, c, wx, gY - 11, 10, true, t);
  else { drawWolf(ctx, c, wx, gY - 5, 0.72, t + 1.1); drawWolfMark(ctx, c, wx, gY - 11, 17, false, t); }
  // the warmth, last, so it is never hidden behind a tree
  if (o.showHeat !== false) {
    drawHeatArrows(ctx, c, seaX + 6, box.x + box.w - 10, box.y + 10, gY, clamp(k * 0.9, 0, 0.99), t);
  }
  return { gY, bedY, seaX };
}

// -- The record, drawn as a line ----------------------------------------------------

/**
 * The air's carbon dioxide from 1800 to the year the run has reached: the
 * measured record solid, the run's own continuation bright, the present year
 * pinned, and the doubling marked.
 */
export function drawRecord(ctx, c, box, e, t, o = {}) {
  const x0 = box.x + 6, x1 = box.x + box.w - 6;
  const y0 = box.y + 6, y1 = box.y + box.h - 4;
  const yMax = 640;
  const X = (yr) => x0 + ((clamp(yr, EM.Y0, 2200) - EM.Y0) / (2200 - EM.Y0)) * (x1 - x0);
  const Y = (ppm) => y1 - ((clamp(ppm, 240, yMax) - 240) / (yMax - 240)) * (y1 - y0);
  const card = mix(c.bgDeep, c.bgSurface, 0.5);
  rr(ctx, box.x, box.y, box.w, box.h, 9);
  ctx.fillStyle = card;
  ctx.fill();
  // the doubling, marked
  ctx.beginPath();
  ctx.moveTo(x0, Y(PPM2X));
  ctx.lineTo(x1, Y(PPM2X));
  ctx.strokeStyle = alpha(c.warning, 0.65);
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  // the measured record
  ctx.beginPath();
  let started = false;
  for (const [yr, ppm] of CO2_RECORD) {
    const x = X(yr), y = Y(ppm);
    if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = alpha(c.s1, 0.95);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the run's continuation, to where the clock is now
  if (e.year > NOW) {
    ctx.beginPath();
    for (let yr = NOW; yr <= Math.min(2200, e.year + 1); yr += 4) {
      const x = X(yr), y = Y(co2At(yr));
      if (yr === NOW) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // the present year, pinned
  const px = X(NOW), py = Y(CO2_RECORD[CO2_RECORD.length - 1][1]);
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px, y1);
  ctx.strokeStyle = alpha(c.labelMuted, 0.6);
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(px, py, 4.5, 0, T);
  ctx.fillStyle = c.s1;
  ctx.fill();
  // where the clock is
  const cy = Y(e.co2);
  ctx.beginPath();
  ctx.arc(X(e.year), cy, 5, 0, T);
  ctx.fillStyle = darken(c.warning, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(X(e.year), cy - 1, 5, 0, T);
  ctx.fillStyle = c.warning;
  ctx.fill();
  pill(ctx, c, 'measured', x0 + 4, y0 + 6, { bg: c.s1, size: 13, align: 'left' });
  pill(ctx, c, `now ${CO2_RECORD[CO2_RECORD.length - 1][1]}`, x1 - 4, y0 + 6, { bg: c.warning, size: 13, align: 'right' });
  return { X, Y, x0, x1, y0, y1 };
}

// -- The bottle panel ---------------------------------------------------------------

/** A small card with a title chip, for the two halves of a scene. */
export function panelCard(ctx, c, box, title, o = {}) {
  rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = o.hot ? c.accent : alpha(c.stroke, 0.85);
  ctx.lineWidth = o.hot ? 3 : 2;
  ctx.stroke();
  if (title) pill(ctx, c, title, box.x + box.w / 2, box.y + 16, { bg: o.titleBg ?? c.labelMuted, size: 14 });
}

/**
 * The bottle, in section, in any box: the family's soil panel from
 * L08-08-03 plus the crowd of snails, so a boom is visible.
 */
export function drawBottlePanel(ctx, c, box, b, t, o = {}) {
  const inner = { x: box.x + 5, y: box.y + 26, w: box.w - 10, h: box.h - 34 };
  const { top } = drawSoilPanel(ctx, c, inner, b, t, { title: o.title ?? 'one year' });
  if (o.title) {
    // the family's own slot is in the family's colour; ours says what it means
    rr(ctx, inner.x + 5, inner.y - 4, inner.w - 10, 32, 6);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    pill(ctx, c, o.title, inner.x + 12, inner.y + 12, {
      bg: o.titleBg ?? c.labelMuted, size: 14, align: 'left',
    });
  }
  const n = clamp(Math.round(b.snail / 2), 1, 9);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    drawSnail(ctx, c, inner.x + 22 + u * (inner.w - 44), top - 4 - (i % 2) * 5, 0.8, t + i * 0.8);
  }
  return { top, inner };
}

/** A row of reading chips, chained by measured width so nothing can overlap. */
export function chipRow(ctx, c, cx, y, items, o = {}) {
  const size = o.size ?? 13;
  const widths = items.map((it) => {
    ctx.font = font(c, 800, size);
    return ctx.measureText(it.text).width + 24;
  });
  const gap = o.gap ?? 5;
  const total = widths.reduce((a, w) => a + w, 0) + gap * (items.length - 1);
  let x = cx - total / 2;
  items.forEach((it, i) => {
    pill(ctx, c, it.text, x + widths[i] / 2, y, { bg: it.bg, ink: it.ink, size });
    x += widths[i] + gap;
  });
  return total;
}

/** A clock chip: what a run is doing now, and how long it takes. */
export function clockChip(ctx, c, x, y, text, running, o = {}) {
  return drawClockIcon(ctx, c, x - 8, y, o.t ?? 0), pill(ctx, c, text, x + 6, y, {
    bg: running ? c.accent : c.labelMuted, size: o.size ?? 14, align: 'left',
  });
}

// -- The banked carbon, for the labelled scene ---------------------------------------

/** The four stops of the slow loop, with the time each one holds the carbon. */
export const BANK = [
  { key: 'air', tag: 'the air', hold: 'a breath' },
  { key: 'leaf', tag: 'a fern fixes it', hold: '50 years' },
  { key: 'coal', tag: 'buried unrotted', hold: '300 million years' },
  { key: 'power', tag: 'burnt: the flue', hold: 'a day' },
];

/** Seconds each leg of the walk takes, in the loop's own order. */
export const LEG_S = [1.2, 2.6, 1.6, 1.2];

/** The loop's waypoints, in the world panel's coordinates: air, fern, seam, flue. */
export const ROUTE = [
  [152, 112], [112, 150], [170, 254], [340, 260], [444, 174], [448, 100], [300, 96],
];

/** How far round the loop a leg has walked, 0..1 in the closed route. */
export function routeF(leg, u) {
  const per = LEG_S.reduce((a, b) => a + b, 0);
  const done = LEG_S.slice(0, leg).reduce((a, b) => a + b, 0) + LEG_S[leg] * u;
  return (done / per) % 1;
}

/** The point at fraction f of the closed route. */
export function routeAt(f) {
  const seg = [];
  let total = 0;
  for (let i = 0; i < ROUTE.length; i++) {
    const a = ROUTE[i], b = ROUTE[(i + 1) % ROUTE.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    seg.push({ a, b, len, at: total });
    total += len;
  }
  const s = ((f % 1) + 1) % 1 * total;
  const g = seg.find((x) => s <= x.at + x.len) ?? seg[seg.length - 1];
  const u = g.len ? clamp((s - g.at) / g.len, 0, 1) : 0;
  return { x: g.a[0] + (g.b[0] - g.a[0]) * u, y: g.a[1] + (g.b[1] - g.a[1]) * u };
}

/** The slow loop itself, as one closed dashed lane. */
export function drawRoute(ctx, c, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.strokeStyle = o.col ?? alpha(c.s2, 0.75);
  ctx.lineWidth = o.width ?? 3;
  ctx.setLineDash(o.dash ?? [9, 8]);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ROUTE.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/** The leg the walk is on, drawn bright, so the eye follows the atom. */
export function drawLeg(ctx, c, leg, u) {
  const per = LEG_S.reduce((a, b) => a + b, 0);
  const done = LEG_S.slice(0, leg).reduce((a, b) => a + b, 0) + LEG_S[leg] * u;
  const pts = [];
  for (let i = 0; i < ROUTE.length; i++) {
    const a = ROUTE[i], b = ROUTE[(i + 1) % ROUTE.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    pts.push({ a, b, len, at: pts.reduce((s, p) => s + p.len, 0) });
  }
  const total = pts.reduce((s, p) => s + p.len, 0);
  const f0 = (done - LEG_S[leg] * u) / per;
  const f1 = done / per;
  const pt = (f) => {
    const s = f * total;
    const g = pts.find((x) => s <= x.at + x.len) ?? pts[pts.length - 1];
    const u2 = g.len ? clamp((s - g.at) / g.len, 0, 1) : 0;
    return [g.a[0] + (g.b[0] - g.a[0]) * u2, g.a[1] + (g.b[1] - g.a[1]) * u2];
  };
  const a = pt(f0), b = pt(f1);
  ctx.save();
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
  ctx.restore();
}

/**
 * The three ways the air normally takes the carbon back, drawn thin and slow:
 * down into a leaf, down into the sea, down into rock.
 */
export function drawReturnLoops(ctx, c, o = {}) {
  const y = o.y ?? 0;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 0.4;
  ctx.strokeStyle = c.s1;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 7]);
  const legs = [[112, 116, 112, 160], [576, 116, 576, 190], [400, 116, 400, 292]];
  for (const [x0, yy0, x1, yy1] of legs) {
    ctx.beginPath();
    ctx.moveTo(x0, yy0 + y);
    ctx.quadraticCurveTo(x1 + 10, (yy0 + yy1) / 2 + y, x1, yy1 + y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1 - 5, yy1 - 10 + y);
    ctx.lineTo(x1, yy1 + y);
    ctx.lineTo(x1 + 5, yy1 - 10 + y);
    ctx.stroke();
  }
  ctx.restore();
  pill(ctx, c, 'leaves, sea, rock take it back', 232, y + 128, { bg: c.s1, size: 14 });
}

/**
 * The world the slow loop is drawn in, in any box: a swamp with a fern on the
 * left, the layers it has been pressed into, the coal seam under them, a power
 * station on the right with its flue, and the sea at the far right. o: { fired,
 * shell }, how hard the furnace is burning and how much shell is left.
 */
export function drawBankWorld(ctx, c, box, t, o = {}) {
  const gY = box.y + box.h * 0.36;           // the ground and the sea surface
  const soilY = box.y + box.h * 0.52;        // the bottom of the topsoil
  const seamY = box.y + box.h * 0.60;        // the coal seam
  const bedY = box.y + box.h * 0.70;         // the sea bed
  const seaX = box.x + box.w * 0.78;
  const k = clamp(o.fired ?? 0, 0, 1);
  const shell = o.shell ?? 1;
  const rock = mix(c.waste, c.bgDeep, 0.3);
  const soil = mix(c.wood, c.waste, 0.68);

  // -- the deep rock, under everything
  rr(ctx, box.x, soilY, box.w, box.y + box.h - soilY, 9);
  ctx.fillStyle = rock;
  ctx.fill();
  ctx.strokeStyle = alpha(darken(rock, 0.3), 0.9);
  ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) {
    const ly = soilY + ((box.y + box.h - soilY) * i) / 4;
    ctx.beginPath();
    ctx.moveTo(box.x + 4, ly);
    for (let x = box.x + 4; x <= box.x + box.w - 4; x += 26) ctx.lineTo(x, ly + Math.sin(x / 44 + i) * 3);
    ctx.stroke();
  }
  // two fossils pressed into the rock
  for (const [fx, fy, fr] of [[box.x + 300, soilY + 44, 13], [box.x + 372, soilY + 84, 10]]) {
    ctx.beginPath();
    for (let a = 0; a < 9; a += 0.2) {
      const r = fr * (0.25 + a * 0.09);
      const x = fx + Math.cos(a * 2.2) * r, y = fy + Math.sin(a * 2.2) * r;
      if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = alpha(lighten(rock, 0.55), 0.85);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // -- the sky
  const sky = mix(c.bgSurface, c.s1, 0.06 + 0.13 * k);
  rr(ctx, box.x, box.y, box.w, gY - box.y, 9);
  ctx.fillStyle = sky;
  ctx.fill();
  if (k > 0.04) {
    rr(ctx, box.x, gY - (gY - box.y) * 0.52, box.w, (gY - box.y) * 0.52, 9);
    ctx.fillStyle = mix(sky, c.s6, 0.06 + 0.1 * k);
    ctx.fill();
  }
  const sunX = box.x + 58, sunY = box.y + 28;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 10, 0, T);
  ctx.fillStyle = c.warning;
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * T + t * 0.1;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(a) * 13, sunY + Math.sin(a) * 13);
    ctx.lineTo(sunX + Math.cos(a) * 18, sunY + Math.sin(a) * 18);
    ctx.strokeStyle = alpha(c.warning, 0.7);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  const rnd = mulberry32(20250901);
  const nDot = 7 + Math.round(20 * k);
  for (let i = 0; i < nDot; i++) {
    const dx = rnd() * (box.w - 40) + 20;
    const dy = 8 + rnd() * (gY - box.y - 30);
    const ph = rnd() * 6;
    ctx.beginPath();
    ctx.arc(box.x + dx + Math.sin(t * 0.5 + ph) * 2.4, box.y + dy + Math.cos(t * 0.4 + ph) * 1.6, 3, 0, T);
    ctx.fillStyle = alpha(c.s1, 0.85);
    ctx.fill();
  }

  // -- the sea
  rr(ctx, seaX - 2, gY, box.x + box.w - seaX + 2, bedY - gY + 2, 6);
  ctx.fillStyle = darken(c.water, 0.4);
  ctx.fill();
  rr(ctx, seaX, gY + 2, box.x + box.w - seaX - 2, bedY - gY, 6);
  ctx.fillStyle = mix(c.water, c.bgDeep, 0.22 + 0.16 * (1 - shell));
  ctx.fill();
  ctx.fillStyle = mix(c.water, c.bgDeep, 0.3);
  ctx.fillRect(seaX + 3, gY + 34, box.x + box.w - seaX - 6, bedY - gY - 34);
  ctx.fillStyle = mix(c.water, c.bgDeep, 0.4);
  ctx.fillRect(seaX + 3, gY + 62, box.x + box.w - seaX - 6, bedY - gY - 62);
  rr(ctx, seaX + 2, gY + 3, box.x + box.w - seaX - 6, 8, 4);
  ctx.fillStyle = mix(c.water, c.bgSurface, 0.3);
  ctx.fill();
  ctx.strokeStyle = alpha(lighten(c.water, 0.5), 0.55);
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    for (let x = seaX + 4; x <= box.x + box.w - 4; x += 12) {
      const y = gY + 8 + i * 10 + Math.sin((x + t * (16 + i * 9)) / 22) * 1.6;
      if (x === seaX + 4) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  drawShell(ctx, c, box.x + box.w - 30, bedY - 3, 0.85, t, shell);

  // -- the topsoil, in the layers the swamp has been pressed into
  rr(ctx, box.x, gY + 4, seaX - box.x, soilY - gY - 4, 5);
  ctx.fillStyle = soil;
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const ly = gY + 18 + i * 15;
    ctx.beginPath();
    ctx.moveTo(box.x + 4, ly);
    for (let x = box.x + 4; x <= seaX - 4; x += 22) ctx.lineTo(x, ly + Math.sin(x / 30 + i) * 2);
    ctx.strokeStyle = alpha(darken(soil, 0.42), 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // the ground
  rr(ctx, box.x, gY - 4, seaX - box.x + 4, 10, 4);
  ctx.fillStyle = mix(c.s3, c.warning, 0.4);
  ctx.fill();

  // -- the coal seam: black in both themes, because coal is
  const seam = darken(c.waste, 0.52);
  const sx0 = box.x + 26, sx1 = box.x + box.w * 0.44;
  ctx.beginPath();
  ctx.moveTo(sx0, seamY + 22);
  for (let x = sx0; x <= sx1; x += 20) ctx.lineTo(x, seamY + Math.sin(x / 34) * 3);
  ctx.lineTo(sx1, seamY + 26);
  ctx.lineTo(sx0, seamY + 26);
  ctx.closePath();
  ctx.fillStyle = darken(seam, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sx0, seamY + 19);
  for (let x = sx0; x <= sx1; x += 20) ctx.lineTo(x, seamY + Math.sin(x / 34) * 3);
  ctx.lineTo(sx1, seamY + 23);
  ctx.lineTo(sx0, seamY + 23);
  ctx.closePath();
  ctx.fillStyle = seam;
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    const lx = sx0 + 12 + i * ((sx1 - sx0 - 24) / 5);
    const ly = seamY + 17 + (i % 2) * 3;
    ellipse(ctx, lx, ly, 4.5, 2.6, -0.3);
    ctx.fillStyle = alpha(lighten(seam, 0.5), 0.5);
    ctx.fill();
  }

  // -- the swamp, and the fern that is fixing carbon in it
  drawFernAt(ctx, c, box.x + 96, gY - 2, 1.1, t, 0);
  // -- the power station, and the flue
  drawStationAt(ctx, c, box.x + box.w * 0.66, gY - 4, 0.8, t, true);
  // -- the plume, with the carbon dioxide in it
  for (let i = 0; i < 4; i++) {
    const u = ((t * 0.3 + i / 4) % 1);
    ctx.beginPath();
    ctx.arc(box.x + box.w * 0.66 + 4 - u * 7, gY - 80 - u * 40, 3.5 + u * 9, 0, T);
    ctx.fillStyle = alpha(c.labelMuted, 0.35 * (1 - u));
    ctx.fill();
  }
  if (k > 0.02) {
    const n = 3 + Math.round(4 * k);
    for (let i = 0; i < n; i++) {
      const u = ((t * 0.3 + i / n) % 1);
      drawMolIcon(ctx, c, 'co2', box.x + box.w * 0.66 + 4 + Math.sin(u * 6 + i) * 7,
        gY - 86 - u * 62, 0.38);
    }
  }
  return { gY, seaX, seamY, bedY };
}

/** A swamp pool with a fern standing in it. (x, y) is the pool, s the size. */
export function drawFernAt(ctx, c, x, y, s, t, seed = 0) {
  ellipse(ctx, x, y + 3, 40 * s, 9 * s);
  ctx.fillStyle = mix(c.water, c.bgDeep, 0.45);
  ctx.fill();
  ellipse(ctx, x, y, 35 * s, 7 * s);
  ctx.fillStyle = mix(c.water, c.bgDeep, 0.2);
  ctx.fill();
  ellipse(ctx, x, y - 1, 22 * s, 3.4 * s);
  ctx.fillStyle = alpha(lighten(c.water, 0.55), 0.5);
  ctx.fill();
  const col = mix(c.s3, c.mold, 0.3);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.34;
    const L = 46 * s * (1 + 0.05 * Math.sin(t * 1.4 + i + seed));
    const ex = x + Math.cos(a) * L, ey = y - Math.sin(a) * L;
    ctx.beginPath();
    ctx.moveTo(x, y - 3);
    ctx.quadraticCurveTo(x + Math.cos(a) * L * 0.5, y - Math.sin(a) * L * 0.62, ex, ey);
    ctx.strokeStyle = darken(col, 0.28);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 3);
    ctx.quadraticCurveTo(x + Math.cos(a) * L * 0.5, y - Math.sin(a) * L * 0.62, ex, ey);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    for (let k = 1; k <= 3; k++) {
      const u = k / 4;
      ellipse(ctx, x + (ex - x) * u, y - 3 + (ey - y + 3) * u, 7 * s, 2.6 * s, a);
      ctx.fillStyle = k % 2 ? darken(col, 0.24) : col;
      ctx.fill();
    }
  }
  for (const s2 of [-1, 1]) {
    ellipse(ctx, x + s2 * 3.4, y - 30 * s, 1.6, 1.9);
    ctx.fillStyle = darken(col, 0.62);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y - 27 * s, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.62);
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

/** A power station with a lit firebox and a chimney. (x, y) is its base. */
export function drawStationAt(ctx, c, x, y, s, t, firing = true) {
  const brick = mix(c.broth, c.waste, 0.5);
  rr(ctx, x - 28 * s, y - 28 * s, 56 * s, 30 * s, 5);
  ctx.fillStyle = darken(brick, 0.3);
  ctx.fill();
  rr(ctx, x - 28 * s, y - 30 * s, 56 * s, 30 * s, 5);
  ctx.fillStyle = brick;
  ctx.fill();
  rr(ctx, x - 6 * s, y - 84 * s, 13 * s, 56 * s, 3);
  ctx.fillStyle = darken(brick, 0.4);
  ctx.fill();
  rr(ctx, x - 7 * s, y - 86 * s, 13 * s, 56 * s, 3);
  ctx.fillStyle = mix(brick, c.bgDeep, 0.2);
  ctx.fill();
  rr(ctx, x - 11 * s, y - 92 * s, 21 * s, 9 * s, 4);
  ctx.fillStyle = darken(brick, 0.3);
  ctx.fill();
  rr(ctx, x - 11 * s, y - 93 * s, 21 * s, 9 * s, 4);
  ctx.fillStyle = mix(brick, c.bgDeep, 0.1);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    rr(ctx, x - 20 * s + i * 15 * s, y - 24 * s, 9 * s, 10 * s, 2);
    ctx.fillStyle = firing ? c.warning : darken(brick, 0.3);
    ctx.fill();
  }
  if (firing) {
    ctx.beginPath();
    ctx.moveTo(x - 15 * s, y - 24 * s);
    ctx.quadraticCurveTo(x, y - 38 * s, x + 15 * s, y - 24 * s);
    ctx.closePath();
    ctx.fillStyle = c.flame;
    ctx.fill();
  }
}

/** A tiny Earth for the three-scales beat: sky, forest, sea, in any small box. */
export function drawMiniEarth(ctx, c, box, t, o = {}) {
  const gY = box.y + box.h * 0.44;
  const seaX = box.x + box.w * 0.58;
  const k = clamp(o.co2k ?? 0.5, 0, 1);
  const rock = mix(c.waste, c.bgDeep, 0.45);
  rr(ctx, box.x, box.y, box.w, box.y + box.h - box.y, 8);
  ctx.fillStyle = rock;
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, gY - box.y, 8);
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.08 + 0.12 * k);
  ctx.fill();
  const rnd = mulberry32(7);
  for (let i = 0; i < 3 + Math.round(12 * k); i++) {
    ctx.beginPath();
    ctx.arc(box.x + 8 + rnd() * (box.w - 16), box.y + 6 + rnd() * (gY - box.y - 16), 2.4, 0, T);
    ctx.fillStyle = alpha(c.s1, 0.85);
    ctx.fill();
  }
  rr(ctx, box.x, gY - 3, seaX - box.x + 3, 8, 4);
  ctx.fillStyle = mix(c.s3, c.warning, 0.4);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    drawTree(ctx, c, box.x + 16 + i * ((seaX - box.x - 30) / 2), gY - 4, 22 + (i % 2) * 6, 1, t, i * 1.3);
  }
  rr(ctx, seaX, gY - 2, box.x + box.w - seaX, box.y + box.h - gY, 6);
  ctx.fillStyle = mix(c.water, c.bgDeep, 0.3);
  ctx.fill();
  drawShell(ctx, c, box.x + box.w - 16, box.y + box.h - 6, 0.6, t, o.shell ?? 0.8);
  return { gY, seaX };
}


/** The carbon dioxide molecules going up a chimney, drawn as little pictures. */
export function drawCO2Trail(ctx, c, x, y, n, t) {
  for (let i = 0; i < n; i++) {
    const u = ((t * 0.35 + i / n) % 1);
    drawMolIcon(ctx, c, 'co2', x + Math.sin(u * 5 + i) * 6, y - u * 70, 0.42);
  }
}

export { drawMolIcon, drawMiniBottle, drawPlant, drawDeadMatter, Bottle, M, clamp, drawClockIcon };
