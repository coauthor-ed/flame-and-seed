/**
 * LeafColourKit - the leaf and the light (Book V.9, L05). Ajji's bench with a
 * seedling under a lamp and a sheet of coloured cellophane; and the six bands
 * of sunlight a leaf catches or throws back. One model and one set of drawings
 * serve both scenes of the LeafColourScene family (green-only, spectrum).
 *
 * The week model, read on one balance (the green-only scene). A week of growth
 * for five seedlings, one filter each:
 *   START_G  0.50 g   every seedling starts here
 *   white  +0.34 g    the best of the five
 *   red    +0.27 g    blue +0.27 g   (the lesson groups them: both far better)
 *   green  +0.18 g    two-thirds of red: a leaf still absorbs about 75 % of green
 *                     light, against about 90 % of red or blue
 *   none   -0.04 g    a week in the dark spends the seed's own reserves
 * Sugar made is the gain in milligrams (a plant's new dry mass is mostly
 * carbohydrate) and the oxygen given out is 1.07x that, from
 * 6CO2 + 6H2O -> C6H12O6 + 6O2. The Lens says the filters pass a range of
 * colours, as real cellophane does, so every sheet is drawn as a band with a
 * soft edge rather than as one wavelength.
 *
 * The spectrum model (the spectrum scene). Six bands of sunlight, the sun's
 * share of each (out) and the share each leaf's rungs catch (grab). A band
 * counts as caught when the rungs grab a fifth of it or more. Chlorophyll has
 * rungs at the blue end and at the red end and none in between, which is why
 * the green leaf throws green back and a red leaf throws red back. Yellow and
 * orange fall in the same gap as green (L05-09-02's rungs agree), so a green
 * leaf's rungs miss them too.
 *
 * `grab` is the LADDER's share, not a leaf's reflectance. A real green leaf
 * absorbs 85-90 % of the light that lands on it and returns 5-15 %; green is
 * the band it returns most of, not most of the band. So the card's two summary
 * bars are worded as the rungs' catch and miss, and a leaf is called green
 * because green is caught least, never because half the green comes back.
 *
 * Not a scene: nothing here extends StoryScene. Colours from StoryKit only.
 */
import {
  W, H, alpha, mix, lighten, darken, font, rr, ellipse, pill, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';

// -- Numbers ---------------------------------------------------------------------

export const START_G = 0.50;      // g, what a seedling weighs at the start
export const DAYS = 7;            // a week
export const DAY_S = 0.62;        // seconds per day on screen: a week in 4.3
export const MAX_GAIN = 0.34;     // white, the best of the five

/** The five filters, in the order the lesson runs them. */
export const FILTERS = [
  { id: 'green', label: 'green', mass: 0.18, pale: 0.30, stretch: 1.00, tint: 'green' },
  { id: 'red', label: 'red', mass: 0.27, pale: 0.05, stretch: 1.00, tint: 'red' },
  { id: 'blue', label: 'blue', mass: 0.27, pale: 0.05, stretch: 1.00, tint: 'blue' },
  { id: 'white', label: 'white', mass: 0.34, pale: 0.00, stretch: 1.00, tint: 'white' },
  { id: 'none', label: 'none', mass: -0.04, pale: 1.00, stretch: 1.34, tint: 'none' },
];
export const FILTER_IDS = FILTERS.map((f) => f.id);
export const DIAL_SIZE = 14;

export function filterOf(id) {
  return FILTERS.find((f) => f.id === id) || FILTERS[0];
}

/** +0.18 g / -0.04 g - the balance is Ajji's, so sign matters. */
export function gainText(v) {
  return `${v < 0 ? '-' : '+'}${Math.abs(v).toFixed(2)} g`;
}

export function filterCol(c, id) {
  if (id === 'green') return mix(c.s3, c.bgDeep, 0.10);
  if (id === 'red') return mix(c.s6, c.bgDeep, 0.08);
  if (id === 'blue') return mix(c.s1, c.bgDeep, 0.20);
  if (id === 'white') return mix(c.label, c.bgSurface, 0.30);
  return c.labelMuted;   // no filter is a pale sheet; the dark chamber does the saying
}

/** The leaf colour under a filter: chlorophyll plus, for a poor week, yellow. */
export function plantCol(c, pale) {
  return mix(c.mold, c.warning, Math.min(0.92, pale * 0.92));
}

// -- The week model -------------------------------------------------------------

export class WeekModel {
  constructor() { this.reset(); }

  reset() {
    this.filter = 'green';
    this.results = {};        // id -> { mass, sugar, o2, pale, stretch }
    this.running = false;
    this.day = 0;             // 0..DAYS
    this.mass = START_G;
  }

  spec(id = this.filter) { return filterOf(id); }
  has(id) { return !!this.results[id]; }
  doneCount() { return Object.keys(this.results).length; }

  /** Showing a filter that has already been run just re-displays that plant. */
  pick(id) {
    if (this.running || this.has(id) || !FILTERS.some((f) => f.id === id)) return false;
    this.filter = id;
    this.day = 0;
    this.mass = START_G;
    return true;
  }

  start() {
    if (this.running || this.has(this.filter)) return false;
    this.running = true;
    this.day = 0;
    this.mass = START_G;
    return true;
  }

  /** Returns 'done' on the frame the week closes, else null. */
  step(d) {
    if (!this.running) return null;
    this.day = Math.min(DAYS, this.day + d / DAY_S);
    const f = this.spec();
    this.mass = START_G + f.mass * (this.day / DAYS);
    if (this.day < DAYS) return null;
    this.running = false;
    const sugar = Math.max(0, Math.round(f.mass * 1000));
    this.results[f.id] = {
      mass: f.mass, sugar, o2: Math.round(sugar * 1.07), pale: f.pale, stretch: f.stretch,
    };
    return 'done';
  }

  busy() { return this.running; }

  /** 0..1 how big the plant on the bench looks: a seedling until the week adds. */
  grow() {
    return Math.max(0.10, 0.24 + 0.66 * ((this.mass - START_G) / MAX_GAIN));
  }
  /** 0..1 how pale it looks by the end of the week it is having. */
  pale() {
    if (this.running) return this.spec().pale * (this.day / DAYS);
    return this.results[this.filter]?.pale ?? 0;
  }
  stretch() {
    if (this.running) return 1 + (this.spec().stretch - 1) * (this.day / DAYS);
    return this.results[this.filter]?.stretch ?? 1;
  }
  /** The numbers for the readout card, live during a run and settled after it. */
  numbers() {
    if (this.results[this.filter]) return this.results[this.filter];
    if (!this.running) return null;
    const sugar = Math.max(0, Math.round((this.mass - START_G) * 1000));
    return { mass: this.mass - START_G, sugar, o2: Math.round(sugar * 1.07) };
  }
}

// -- Layout ---------------------------------------------------------------------

export const BENCH_Y = 486;       // the plank's top edge
export const POT = { x: 200, y1: 424, w: 100, h: 88 };
export const SHEET = { x: 144, y: 150, w: 112, h: 60 };
export const LAMP = { x: 200, y: 62 };
export const SOIL_Y = POT.y1 - POT.h + 6;
export const DIAL_Y = 500;
export const DIAL_X = 16;
export const CARD = { x: 356, w: 304 };
export const READ = { y: 46, h: 152 };
export const RUNS = { y: 210, h: 268 };

/** The three-seedling bench the Lens beat opens on. */
export const TRIO = [200, 340, 480];

// -- The spectrum scene's layout -------------------------------------------------

export const SPEC = { x0: 26, bw: 52, gap: 6, base: 150, hMin: 34, hMax: 62 };
export const LEAF = { x: 196, y: 286, rx: 76, ry: 48 };
export const RUNGS = { x0: 20, y0: 366, w: 352, h: 134, x: 150, top: 414, mid: 444, bot: 474, len: 78 };
export const SIDE = { x: 388, w: 272, y0: 44, h: 456 };

/** The sun's six bands: share of the sunlight, and what each leaf catches. */
export const BANDS = [
  { id: 'violet', label: 'violet', out: 0.55, col: 's5' },
  { id: 'blue', label: 'blue', out: 0.85, col: 's1' },
  { id: 'green', label: 'green', out: 1.00, col: 's3' },
  { id: 'yellow', label: 'yellow', out: 0.95, col: 's2' },
  { id: 'orange', label: 'orange', out: 0.75, col: 's8' },
  { id: 'red', label: 'red', out: 0.70, col: 's6' },
];

export const LEAVES = [
  { id: 'green', label: 'a green leaf', col: 'mold', grab: [0.85, 0.90, 0.15, 0.10, 0.15, 0.80] },
  { id: 'black', label: 'a black leaf', col: 's5', grab: [0.95, 0.95, 0.95, 0.95, 0.95, 0.95] },
  { id: 'red', label: 'a red leaf', col: 's6', grab: [0.60, 0.70, 0.55, 0.35, 0.20, 0.15] },
];

export function leafOf(id) {
  return LEAVES.find((l) => l.id === id) || LEAVES[0];
}
export function bandOf(i) { return BANDS[Math.max(0, Math.min(BANDS.length - 1, i))]; }
export function bandCol(c, i) { return c[bandOf(i).col]; }
export function leafColOf(c, id) {
  return id === 'black' ? darken(c.s5, 0.58) : c[leafOf(id).col];
}
export function caughtAt(leafId, i) { return leafOf(leafId).grab[i] >= 0.2; }

/** Share of the whole sunlight this leaf's rungs catch, in percent. */
export function caughtFrac(leafId) {
  const g = leafOf(leafId).grab;
  const out = BANDS.reduce((s, b) => s + b.out, 0);
  const hit = BANDS.reduce((s, b, i) => s + (caughtAt(leafId, i) ? b.out * g[i] : 0), 0);
  return hit / out;
}

/** Spectrum bar i: its box on the bench. Fixed, so hit-testing can use it. */
export function bandBox(i) {
  const x = SPEC.x0 + i * (SPEC.bw + SPEC.gap);
  return { x0: x, x1: x + SPEC.bw, cx: x + SPEC.bw / 2, w: SPEC.bw };
}
export function bandTop(i) {
  const b = BANDS[i];
  return SPEC.base - (SPEC.hMin + SPEC.hMax * b.out);
}
/** Which of chlorophyll's two rungs a band of this energy would land on. */
export function rungOf(i) {
  return i >= BANDS.length - 1 ? 'red' : 'blue';
}

// -- Bench, pot, lamp, sheet ------------------------------------------------------

export function drawBench(ctx, c, y = BENCH_Y) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 12, W - 12, y);
}

/** A soft wedge of light. Light is allowed a gradient, so this one fades. */
export function drawBeam(ctx, c, x, yTop, yBot, wTop, wBot, col, k = 1) {
  if (k <= 0.01) return;
  const g = ctx.createLinearGradient(0, yTop, 0, yBot);
  g.addColorStop(0, alpha(col, 0.26 * k));
  g.addColorStop(1, alpha(col, 0.02 * k));
  ctx.beginPath();
  ctx.moveTo(x - wTop / 2, yTop);
  ctx.lineTo(x + wTop / 2, yTop);
  ctx.lineTo(x + wBot / 2, yBot);
  ctx.lineTo(x - wBot / 2, yBot);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
}

/** A clamp lamp: arm, shade, bulb, and rays when it is burning. */
export function drawLamp(ctx, c, x, y, s, col, on, t) {
  const arm = darken(c.stroke, 0.18);
  ctx.beginPath();
  ctx.moveTo(x, y - 34 * s);
  ctx.quadraticCurveTo(x - 16 * s, y - 12 * s, x - 20 * s, y + 8 * s);
  ctx.strokeStyle = arm;
  ctx.lineWidth = 4 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  const shade = mix(c.stroke, c.bgSurface, 0.5);
  ctx.beginPath();
  ctx.moveTo(x - 32 * s, y + 30 * s);
  ctx.lineTo(x + 32 * s, y + 30 * s);
  ctx.lineTo(x + 17 * s, y);
  ctx.lineTo(x - 17 * s, y);
  ctx.closePath();
  ctx.fillStyle = darken(shade, 0.28);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 32 * s, y + 27 * s);
  ctx.lineTo(x + 32 * s, y + 27 * s);
  ctx.lineTo(x + 17 * s, y - 3 * s);
  ctx.lineTo(x - 17 * s, y - 3 * s);
  ctx.closePath();
  ctx.fillStyle = shade;
  ctx.fill();
  rr(ctx, x - 17 * s, y + 25 * s, 34 * s, 5 * s, 2.5);
  ctx.fillStyle = lighten(shade, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + 30 * s, 11 * s, 0, Math.PI * 2);
  ctx.fillStyle = on ? mix(c.bgDeep, lighten(col, 0.3), 0.55) : mix(c.bgSurface, c.stroke, 0.5);
  ctx.fill();
  if (!on) return;
  ctx.beginPath();
  ctx.arc(x, y + 30 * s, 19 * s, 0, Math.PI * 2);
  ctx.fillStyle = alpha(col, 0.18);
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 23 * s, y + 30 * s + Math.sin(a) * 23 * s);
    ctx.lineTo(x + Math.cos(a) * 31 * s, y + 30 * s + Math.sin(a) * 31 * s);
    ctx.strokeStyle = alpha(lighten(col, 0.4), 0.8);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** A hanging sheet of coloured cellophane: soft band, two creases, a wire hook. */
export function drawSheet(ctx, c, x, y, w, h, col, lit = true) {
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = alpha(lighten(col, 0.28), lit ? 0.44 : 0.24);
  ctx.fill();
  ctx.strokeStyle = alpha(lighten(col, 0.5), 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  // Two creases catching the light, so the plastic reads as plastic.
  ctx.beginPath();
  ctx.moveTo(x + w * 0.24, y + 8);
  ctx.lineTo(x + w * 0.14, y + h - 8);
  ctx.moveTo(x + w * 0.72, y + 8);
  ctx.lineTo(x + w * 0.82, y + h - 8);
  ctx.strokeStyle = alpha(lighten(col, 0.72), 0.55);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  // The wire hook the sheet hangs from.
  ctx.beginPath();
  ctx.moveTo(x + 6, y);
  ctx.quadraticCurveTo(x + w / 2, y - 20, x + w - 6, y);
  ctx.strokeStyle = darken(c.stroke, 0.1);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** A terracotta pot: tapered body, rim, cushion under it, soil on top. */
export function drawPot(ctx, c, x, y1, w, h) {
  const clay = mix(c.s8, c.waste, 0.34);
  const th = w * 0.44, bh = w * 0.32;
  const body = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x - th, y1 - h + dy);
    ctx.lineTo(x + th, y1 - h + dy);
    ctx.lineTo(x + bh, y1 - 12 + dy);
    ctx.quadraticCurveTo(x + bh * 0.86, y1 + dy, x, y1 + dy);
    ctx.quadraticCurveTo(x - bh * 0.86, y1 + dy, x - bh, y1 - 12 + dy);
    ctx.closePath();
  };
  body(5);
  ctx.fillStyle = darken(clay, 0.42);
  ctx.fill();
  body(0);
  ctx.fillStyle = clay;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - th + 8, y1 - h + 12);
  ctx.lineTo(x - th + 17, y1 - h + 12);
  ctx.lineTo(x - bh + 11, y1 - 14);
  ctx.lineTo(x - bh + 4, y1 - 14);
  ctx.closePath();
  ctx.fillStyle = lighten(clay, 0.26);
  ctx.fill();
  // Rim, then the soil sitting in it.
  rr(ctx, x - th - 5, y1 - h - 8, w * 0.88 + 10, 16, 7);
  ctx.fillStyle = darken(clay, 0.24);
  ctx.fill();
  rr(ctx, x - th - 5, y1 - h - 11, w * 0.88 + 10, 16, 7);
  ctx.fillStyle = lighten(clay, 0.04);
  ctx.fill();
  const soil = mix(c.waste, c.bgDeep, 0.48);
  ellipse(ctx, x, y1 - h - 3, th - 4, 9);
  ctx.fillStyle = darken(soil, 0.35);
  ctx.fill();
  ellipse(ctx, x, y1 - h - 6, th - 4, 8);
  ctx.fillStyle = soil;
  ctx.fill();
  ellipse(ctx, x - 9, y1 - h - 8, 5, 3, -0.3);
  ctx.fillStyle = lighten(soil, 0.25);
  ctx.fill();
  ellipse(ctx, x + 11, y1 - h - 7, 4, 2.6, 0.3);
  ctx.fillStyle = lighten(soil, 0.25);
  ctx.fill();
}

// -- The seedling -------------------------------------------------------------------

/**
 * A seedling on the bench. grow 0..1 (cotyledons only to a full plant),
 * pale 0..1 (how yellow it has gone), stretch > 1 (etiolated: long and thin).
 */
export function drawSeedling(ctx, c, x, y, s, o = {}) {
  const grow = o.grow ?? 0.4;
  const pale = o.pale ?? 0;
  const stretch = o.stretch ?? 1;
  const t = o.t ?? 0;
  const col = plantCol(c, pale);
  const stemH = (30 + 74 * grow) * stretch * s;
  const lean = (stretch - 1) * 22 * s + Math.sin(t * 1.5) * 2.2 * s;
  const topX = x + lean, topY = y - stemH;
  const stem = (colr, wdt) => {
    ctx.beginPath();
    ctx.moveTo(x, y + 2 * s);
    ctx.quadraticCurveTo(x + lean * 0.35, y - stemH * 0.55, topX, topY);
    ctx.strokeStyle = colr;
    ctx.lineWidth = wdt;
    ctx.lineCap = 'round';
    ctx.stroke();
  };
  stem(darken(col, 0.4), 7 * s);
  stem(col, 4 * s);
  stem(lighten(col, 0.28), 2 * s);
  // An etiolated seedling hooks over at the top: that is what the dark does.
  if (stretch > 1.12) {
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(topX + 13 * s, topY + 2 * s, topX + 11 * s, topY + 12 * s);
    ctx.strokeStyle = col;
    ctx.lineWidth = 4 * s;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // A leaf: cushion, flat fill, one highlight, one midrib.
  const leaf = (lx, ly, rx, ry, rot) => {
    const shape = (dx) => {
      ctx.beginPath();
      ctx.moveTo(lx + dx - rx, ly);
      ctx.quadraticCurveTo(lx + dx, ly - ry, lx + dx + rx, ly);
      ctx.quadraticCurveTo(lx + dx, ly + ry, lx + dx - rx, ly);
      ctx.closePath();
    };
    shape(0);
    ctx.fillStyle = darken(col, 0.36);
    ctx.fill();
    ctx.save();
    ctx.translate(0, 3.5 * s);
    shape(0);
    ctx.fillStyle = darken(col, 0.36);
    ctx.fill();
    ctx.restore();
    shape(0);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, lx - rx * 0.3, ly - ry * 0.34, rx * 0.34, ry * 0.24, -0.5);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(lx - rx * 0.86, ly);
    ctx.lineTo(lx + rx * 0.86, ly);
    ctx.strokeStyle = darken(col, 0.22);
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  // Two cotyledons low down, then the true leaves under the growing point.
  const cl = (9 + 9 * grow) * s;
  leaf(x - cl - 3 * s, y - stemH * 0.22, cl, cl * 0.5, -0.3);
  leaf(x + cl + 3 * s, y - stemH * 0.18, cl, cl * 0.5, 0.3);
  const bl = (10 + 24 * grow) * s;
  const by = topY + stemH * 0.3;
  leaf(topX - bl * 0.66, by, bl, bl * 0.42, -0.42);
  leaf(topX + bl * 0.66, by - 5 * s, bl, bl * 0.42, 0.42);
  if (grow > 0.5) {
    const tl = bl * 0.68;
    leaf(topX - tl * 0.6, by - 24 * s, tl, tl * 0.4, -0.62);
    leaf(topX + tl * 0.6, by - 28 * s, tl, tl * 0.4, 0.62);
  }
  // The growing point carries the face, so even a sprout has one.
  const br = 7.5 * s * (0.85 + 0.3 * grow);
  ctx.beginPath();
  ctx.arc(topX, topY + 3 * s, br, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(topX, topY, br, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, topX - br * 0.34, topY - br * 0.4, br * 0.28, br * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  const fr = br * 0.86;
  const fy = topY;
  ellipse(ctx, topX - fr * 0.62, fy, fr * 0.4, fr * 0.5);
  ctx.fillStyle = lighten(col, 0.9);
  ctx.fill();
  ellipse(ctx, topX + fr * 0.62, fy, fr * 0.4, fr * 0.5);
  ctx.fillStyle = lighten(col, 0.9);
  ctx.fill();
  ellipse(ctx, topX - fr * 0.5, fy + fr * 0.08, fr * 0.2, fr * 0.26);
  ctx.fillStyle = darken(col, 0.82);
  ctx.fill();
  ellipse(ctx, topX + fr * 0.74, fy + fr * 0.08, fr * 0.2, fr * 0.26);
  ctx.fillStyle = darken(col, 0.82);
  ctx.fill();
  ctx.beginPath();
  if (pale > 0.45) ctx.arc(topX, fy + fr * 0.85, fr * 0.26, 0, Math.PI * 2);
  else ctx.arc(topX, fy + fr * 0.6, fr * 0.34, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = 2;
  ctx.stroke();
}

// -- Readouts -------------------------------------------------------------------------

/** Seven dots on the front of the bench: how much of the week has gone. */
export function drawWeekDots(ctx, c, x, y, frac, col) {
  for (let i = 0; i < DAYS; i++) {
    const dx = x + i * 15;
    const on = frac > (i + 0.35) / DAYS;
    ctx.beginPath();
    ctx.arc(dx, y, on ? 5.5 : 4, 0, Math.PI * 2);
    ctx.fillStyle = on ? col : mix(c.bgDeep, c.stroke, 0.85);
    ctx.fill();
    if (on) {
      ctx.beginPath();
      ctx.arc(dx - 1.4, y - 1.6, 2, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.5);
      ctx.fill();
    }
  }
}

export function drawTick(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x - r * 0.25, y + r * 0.75);
  ctx.lineTo(x + r, y - r * 0.7);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** The little bounce mark: a ray coming off a leaf and turning away. */
export function drawBounce(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.moveTo(x - r, y + r * 0.8);
  ctx.lineTo(x, y - r * 0.4);
  ctx.lineTo(x + r * 0.8, y + r * 0.2);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + r * 0.8, y + r * 0.2);
  ctx.lineTo(x + r * 0.1, y + r * 0.05);
  ctx.moveTo(x + r * 0.8, y + r * 0.2);
  ctx.lineTo(x + r * 0.5, y - r * 0.7);
  ctx.stroke();
}

/** A horizontal bar with a track. frac 0..1, clamped inside. */
export function drawBar(ctx, c, x, y, w, h, frac, col) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.35);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 3) {
    rr(ctx, x + 2, y + 2, fw, h - 4, (h - 4) / 2);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, x + 4, y + 3.5, Math.max(0, fw - 6), 2.5, 1.2);
    ctx.fillStyle = lighten(col, 0.4);
    ctx.fill();
  }
}

/** The five-filter row along the front of the bench. Returns the hit boxes. */
export function drawDial(ctx, c, x, y, model, t) {
  const boxes = [];
  let px = x;
  for (const f of FILTERS) {
    const done = model.has(f.id);
    const active = model.filter === f.id;
    const bg = active ? filterCol(c, f.id) : (done ? mix(c.bgSurface, filterCol(c, f.id), 0.45) : c.bgSurface);
    const b = pill(ctx, c, f.label, px, y,
      { bg, size: DIAL_SIZE, align: 'left', ink: active ? c.bgDeep : c.label });
    boxes.push({ id: f.id, x0: b.x0, x1: b.x0 + b.w });
    px = b.x0 + b.w + 6;
  }
  return boxes;
}

/** The green-only scene's five-row card: one row per filter, live or settled. */
export function runCard(ctx, c, model, o = {}) {
  const x = CARD.x, y = RUNS.y, w = CARD.w, h = RUNS.h;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, o.title ?? 'your five weeks', x + 10, y + 14, { bg: c.accent, size: 14, align: 'left' });
  const bx = x + 82, bw = 118;
  FILTERS.forEach((f, i) => {
    const ry = y + 34 + i * 36;
    const active = model.filter === f.id;
    if (active) {
      rr(ctx, x + 6, ry - 16, w - 12, 32, 8);
      ctx.fillStyle = mix(c.bgSurface, filterCol(c, f.id), 0.16);
      ctx.fill();
    }
    pill(ctx, c, f.label, x + 12, ry, { bg: filterCol(c, f.id), size: 14, align: 'left' });
    const res = model.results[f.id];
    const live = model.running && active;
    const val = res ? res.mass : (live ? model.mass - START_G : null);
    drawBar(ctx, c, bx, ry - 7, bw, 14, (val ?? 0) / MAX_GAIN, res || live ? filterCol(c, f.id) : c.stroke);
    if (res) {
      pill(ctx, c, gainText(res.mass), x + w - 12, ry, { bg: mix(c.bgSurface, c.good, 0.24), size: 14, align: 'right', ink: c.label });
    } else if (live) {
      pill(ctx, c, 'growing', x + w - 12, ry, { bg: c.accent, size: 14, align: 'right' });
    } else {
      pill(ctx, c, 'not run', x + w - 12, ry, { bg: mix(c.bgSurface, c.stroke, 0.3), size: 14, align: 'right', ink: c.label });
    }
  });
}

// -- The spectrum scene's furniture -----------------------------------------------

/** The sun's six bands, in the strip of light they fall through. Tappable. */
export function drawSpectrum(ctx, c) {
  const n = BANDS.length;
  const x1 = SPEC.x0 + n * SPEC.bw + (n - 1) * SPEC.gap;
  drawBeam(ctx, c, (SPEC.x0 + x1) / 2, 40, SPEC.base + 4, x1 - SPEC.x0 + 24, x1 - SPEC.x0 + 24, c.warning, 0.4);
  for (let i = 0; i < n; i++) {
    const b = bandBox(i), col = bandCol(c, i), top = bandTop(i), h = SPEC.base - top;
    rr(ctx, b.x0, top + 4, b.w, h, 7);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, b.x0, top, b.w, h, 7);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, b.x0 + 5, top + 5, 11, Math.max(0, h - 10), 5);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(SPEC.x0 - 4, SPEC.base + 1.5);
  ctx.lineTo(x1 + 4, SPEC.base + 1.5);
  ctx.strokeStyle = darken(c.stroke, 0.1);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(c, 800, 14);
  ctx.fillStyle = c.label;
  for (let i = 0; i < n; i++) ctx.fillText(BANDS[i].label, bandBox(i).cx, SPEC.base + 20);
}

/** The big leaf of the spectrum scene, held up in the light. */
export function drawBigLeaf(ctx, c, leafId, t, o = {}) {
  const col = leafColOf(c, leafId);
  const bob = Math.sin(t * 1.3) * 2.5;
  const x = LEAF.x, y = LEAF.y + bob;
  const rx = LEAF.rx * (o.squash ?? 1), ry = LEAF.ry;
  // Petiole, then the blade with a cushion and a vein fan.
  ctx.beginPath();
  ctx.moveTo(x - rx * 0.94, y + ry * 0.2);
  ctx.quadraticCurveTo(x - rx * 1.2, y + ry * 0.9, x - rx * 1.1, y + ry * 1.5);
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  const blade = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x - rx, y + dy);
    ctx.quadraticCurveTo(x - rx * 0.3, y - ry + dy, x + rx * 0.55, y - ry * 0.5 + dy);
    ctx.quadraticCurveTo(x + rx * 1.25, y - ry * 0.1 + dy, x + rx, y + ry * 0.3 + dy);
    ctx.quadraticCurveTo(x + rx * 0.2, y + ry * 0.95 + dy, x - rx, y + dy);
    ctx.closePath();
  };
  blade(0);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.save();
  ctx.translate(0, 4);
  blade(0);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.restore();
  blade(0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - rx * 0.3, y - ry * 0.45, rx * 0.4, ry * 0.2, -0.35);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - rx * 0.92, y + ry * 0.1);
  ctx.quadraticCurveTo(x, y - ry * 0.2, x + rx * 0.86, y - ry * 0.1);
  ctx.strokeStyle = darken(col, 0.25);
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x, y - ry * 0.05);
    ctx.quadraticCurveTo(x + i * rx * 0.2, y - ry * 0.4, x + i * rx * 0.34, y - ry * 0.62);
    ctx.strokeStyle = darken(col, 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // The face, in the middle of the blade: pleased when the light is landing,
  // flat when most of it is being thrown back.
  const fr = 11 * (o.squash ?? 1);
  const fy = y + ry * 0.12;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * fr * 0.72, fy, fr * 0.4, fr * 0.5);
    ctx.fillStyle = lighten(col, 0.9);
    ctx.fill();
    ellipse(ctx, x + s * fr * 0.72 + fr * 0.12, fy + fr * 0.1, fr * 0.2, fr * 0.26);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  if (o.grumpy) {
    ctx.moveTo(x - fr * 0.5, fy + fr * 0.78);
    ctx.quadraticCurveTo(x, fy + fr * 0.44, x + fr * 0.5, fy + fr * 0.78);
  } else {
    ctx.arc(x, fy + fr * 0.5, fr * 0.44, 0.14 * Math.PI, 0.86 * Math.PI);
  }
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * fr * 1.25, fy + fr * 0.5, fr * 0.3, fr * 0.18);
    ctx.fillStyle = alpha(lighten(col, 0.3), 0.4);
    ctx.fill();
  }
}

/** Chlorophyll's ladder: rungs at the blue end and the red end, and a gap between. */
export function drawRungs(ctx, c, lit, dim = 1) {
  const R = RUNGS;
  ctx.save();
  ctx.globalAlpha *= dim;
  drawCard(ctx, c, R.x0, R.y0, R.w, R.h);
  pill(ctx, c, "chlorophyll's rungs", R.x0 + 10, R.y0 + 14, { bg: c.accent, size: 14, align: 'left' });
  pill(ctx, c, 'energy \u2191', R.x0 + 14, R.top, { bg: c.labelMuted, size: 14, align: 'left', ink: c.bgDeep });
  ctx.beginPath();
  ctx.moveTo(R.x, R.y0 + 26);
  ctx.lineTo(R.x, R.bot + 10);
  ctx.strokeStyle = darken(c.stroke, 0.05);
  ctx.lineWidth = 3;
  ctx.stroke();
  const rung = (ry, on, col, label, lx) => {
    rr(ctx, R.x, ry - 7, R.len, 14, 7);
    ctx.fillStyle = on ? col : mix(c.bgSurface, c.stroke, 0.75);
    ctx.fill();
    if (on) {
      rr(ctx, R.x + 4, ry - 4, R.len - 8, 4, 2);
      ctx.fillStyle = lighten(col, 0.45);
      ctx.fill();
    }
    pill(ctx, c, label, lx, ry, { bg: on ? col : c.bgSurface, size: 14, ink: on ? c.bgDeep : c.label });
  };
  // The gap is the whole point: no rung at the green energy.
  ctx.beginPath();
  ctx.setLineDash([7, 6]);
  ctx.moveTo(R.x, R.mid);
  ctx.lineTo(R.x + R.len * 0.78, R.mid);
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
  rung(R.top, lit.blue, lit.blue ? bandCol(c, 1) : c.s1, 'blue', 262);
  rung(R.bot, lit.red, lit.red ? bandCol(c, 5) : c.s6, 'red', 262);
  pill(ctx, c, 'green', 258, R.mid, { bg: c.warning, size: 14 });
  pill(ctx, c, 'no rung', 330, R.mid, { bg: c.bgSurface, size: 14, ink: c.label });
  ctx.restore();
}
