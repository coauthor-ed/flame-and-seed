/**
 * PasteurKit - the shared world of the PasteurYeast family (V.8 L04): Pasteur's
 * two flasks of grape juice, one open to air and one corked, the budding yeast
 * that has a face, the two pipelines inside one yeast, the coin pouch that
 * counts what each pipeline earns, the wine barrel, and the two models the
 * scenes run through - a week in two flasks, and a week in one open flask with
 * two strains in it. No scene class lives here.
 *
 * Everything is drawn in the shared 680 x 520 design space. The flasks stand on
 * a shelf at BENCH_Y; the record card sits under it at CARD.
 *
 * Model numbers (the scene's own; the slide gives only the ratios):
 *   each flask starts with 10.0 g of yeast in 20.0 g of grape sugar
 *   after one week BOTH flasks have used up 6.0 g of that sugar; what it
 *   bought is what differs:
 *     with air   2.60 g of new yeast, 0.0 g alcohol, 4.0 g of carbon dioxide
 *     sealed     0.65 g of new yeast, 2.9 g alcohol, 2.1 g of carbon dioxide
 *   so sugar per gram of new yeast is 2.3 g with air and 9.2 g sealed (4x),
 *   the spread real yeast gives: about 0.43 g of new yeast per g of glucose
 *   with air and about 0.11 g sealed
 *   the powerhouse earns 30 coins per glucose, fermentation 2 (28 left behind)
 *   a week on screen takes WEEK_S seconds
 */
import {
  W, rr, ellipse, blob, font, pill, mix, lighten, darken, alpha, mulberry32,
  drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import { drawCoin } from '../shared/HillKit.js';

const TAU = Math.PI * 2;

// -- Layout -----------------------------------------------------------------------

export const TOP = 42;              // the state-chip row
export const BENCH_Y = 336;         // the shelf line the flasks stand on
export const FLASK_BASE = 340;
export const FLASK = { hw: 76, h: 204, nw: 20 };
export const AIR_X = 186, SEAL_X = 494;
export const CARD = { x: 24, y: 356, w: 632, h: 152 };
export const WEEK_S = 8;            // one week on screen
export const CELL_R = 1.9;          // drawn cells per gram of yeast
export const START_CELLS = 20;

/**
 * The carbon dioxide a flask gave off, from where its carbon went. Glucose is
 * 40% carbon and dry yeast about half, so a week's sugar ends up either inside
 * the new yeast or inside the alcohol; whatever carbon is left over left as
 * CO2. That is why the open flask gives off more of it than the corked one,
 * even though the two spend exactly the same sugar.
 */
export function co2Mass(used, grown, alcohol) {
  const left = used * 0.4 - grown * 0.5 - (alcohol || 0) * (24 / 46);
  return Math.max(0, left * (44 / 12));
}

export const LAB = {
  startYeast: 10.0,
  startSugar: 20.0,
  days: 7,
  used: 6.0,
  air: { grown: 2.6, alcohol: 0.0 },
  sealed: { grown: 0.65, alcohol: 2.9 },
  coinsAir: 30,
  coinsSealed: 2,
  waste: 28,          // 30 - 2: what a yeast that cannot switch leaves on the table
  ratio: 4,           // 9.2 / 2.3, the slide's "about four times as much"
  cousin: 10,         // "a competitor that can switch grows ten times as fast"
};
LAB.air.co2 = co2Mass(LAB.used, LAB.air.grown, LAB.air.alcohol);
LAB.sealed.co2 = co2Mass(LAB.used, LAB.sealed.grown, LAB.sealed.alcohol);
export const PER_GRAM_AIR = LAB.used / LAB.air.grown;        // 2.31
export const PER_GRAM_SEALED = LAB.used / LAB.sealed.grown;  // 9.23

// -- Numbers ----------------------------------------------------------------------

export function g1(v) { return `${(Math.round(v * 10) / 10).toFixed(1)} g`; }
export function g2(v) { return `${(Math.round(v * 100) / 100).toFixed(2)} g`; }
export function one(v) { return (Math.round(v * 10) / 10).toFixed(1); }

// -- The bench ---------------------------------------------------------------------

/** The cellar: warm wall, a wooden shelf, and a stoneware jar of sugar behind it. */
export function drawBench(ctx, c, t) {
  drawWall(ctx, c);
  const rnd = mulberry32(19);
  for (let i = 0; i < 7; i++) {
    const x = 40 + rnd() * (W - 80);
    const y = 96 + rnd() * 150;
    ctx.beginPath();
    ctx.arc(x + Math.sin(t * 0.4 + i) * 3, y, 1.6 + rnd() * 1.4, 0, TAU);
    ctx.fillStyle = alpha(c.s2, 0.16);
    ctx.fill();
  }
  drawShelf(ctx, c, 14, W - 14, BENCH_Y);
}

/** A small sugar jar on the shelf, for the world's texture. */
export function drawSugarJar(ctx, c, x, y, s = 1) {
  const w = 46 * s, h = 58 * s;
  rr(ctx, x - w / 2, y - h + 4, w, h, 9);
  ctx.fillStyle = darken(c.glass, 0.45);
  ctx.fill();
  rr(ctx, x - w / 2, y - h, w, h, 9);
  ctx.fillStyle = alpha(c.glass, 0.24);
  ctx.fill();
  rr(ctx, x - w / 2 + 5, y - h * 0.42, w - 10, h * 0.42 - 4, 6);
  ctx.fillStyle = mix(c.bgDeep, c.broth, 0.75);
  ctx.fill();
  ellipse(ctx, x, y - h * 0.42, (w - 10) / 2, 4, 0);
  ctx.fillStyle = lighten(c.broth, 0.3);
  ctx.fill();
  rr(ctx, x - w / 2 - 3, y - h - 6 * s, w + 6, 9 * s, 4);
  ctx.fillStyle = darken(c.wood, 0.35);
  ctx.fill();
  rr(ctx, x - w / 2 - 3, y - h - 8 * s, w + 6, 9 * s, 4);
  ctx.fillStyle = darken(c.wood, 0.12);
  ctx.fill();
}

// -- Small parts ---------------------------------------------------------------------

/** A carbon: flat disc, one cushion under it, one highlight, and sometimes a face. */
export function drawCarbon(ctx, c, x, y, r, col, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.38, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.face) face(ctx, x, y, r * 0.5, o.mood || 'ok', o.t || 0, darken(col, 0.78));
  ctx.restore();
}

/** Two eyes and a mouth. mood: ok | work | happy | sad. ink is a dark shade of the body. */
export function face(ctx, x, y, r, mood, t, ink) {
  const k = ink;
  const blink = Math.sin(t * 1.1 + x * 0.05) > 0.96 ? 0.18 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.42, y - r * 0.12, r * 0.24, r * 0.28 * blink);
    ctx.fillStyle = k;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.6, r * 0.16);
  ctx.strokeStyle = k;
  if (mood === 'happy') ctx.arc(x, y + r * 0.16, r * 0.5, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (mood === 'sad') ctx.arc(x, y + r * 0.95, r * 0.5, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (mood === 'work') ctx.arc(x, y + r * 0.7, r * 0.42, 1.1 * Math.PI, 1.9 * Math.PI);
  else ctx.arc(x, y + r * 0.3, r * 0.4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

/** Glucose: a hexagon, cushioned, with a little face. */
export function drawSugar(ctx, c, x, y, r, o = {}) {
  const col = o.col || c.broth;
  const ring = (dy) => {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU - Math.PI / 2;
      const px = x + Math.cos(a) * r, py = y + dy + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ring(4);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ring(0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.44, r * 0.3, r * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  if (o.face) face(ctx, x, y + r * 0.05, r * 0.44, o.mood || 'ok', o.t || 0, darken(col, 0.78));
  ctx.restore();
}
/** Ethanol: two carbons on a bond, and a bead for the -OH. */
export function drawEthanol(ctx, c, x, y, s, o = {}) {
  const r = 6 * s;
  const col = o.col || c.glass;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y);
  ctx.lineTo(x + 13 * s, y);
  ctx.strokeStyle = darken(col, 0.5);
  ctx.lineWidth = 4 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  drawCarbon(ctx, c, x - 13 * s, y, r, col, {});
  drawCarbon(ctx, c, x + 13 * s, y, r, col, {});
  ctx.beginPath();
  ctx.arc(x + 28 * s, y - 5 * s, 6 * s, 0, TAU);
  ctx.fillStyle = darken(c.good, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 28 * s, y - 6.5 * s, 6 * s, 0, TAU);
  ctx.fillStyle = c.good;
  ctx.fill();
  ctx.restore();
}

/** Carbon dioxide: one carbon between two oxygens. */
export function drawCO2(ctx, c, x, y, s, o = {}) {
  const r = 5.5 * s;
  const col = o.col || c.s7;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  drawCarbon(ctx, c, x - 12 * s, y, r, col, {});
  drawCarbon(ctx, c, x + 12 * s, y, r, col, {});
  drawCarbon(ctx, c, x, y, r * 1.15, c.waste, { face: o.face, mood: 'happy', t: o.t || 0 });
  ctx.restore();
}

/** A budding yeast cell: an oval body, a daughter bud, and a face. */
export function drawYeast(ctx, c, x, y, r, col, t, o = {}) {
  const body = o.body || col;
  const mood = o.mood || 'ok';
  const rx = r * 1.15, ry = r * 0.92;
  const bud = o.bud ?? 0.55;
  const ang = o.ang ?? -0.5;
  const bx = x + Math.cos(ang) * rx * 1.02, by = y + Math.sin(ang) * ry * 1.02;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the bud first, so the body overlaps it
  const br = r * 0.52 * (0.5 + 0.5 * bud);
  if (bud > 0.05) {
    ctx.beginPath();
    ctx.arc(bx, by + 2, br, 0, TAU);
    ctx.fillStyle = darken(body, 0.42);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, TAU);
    ctx.fillStyle = lighten(body, 0.12);
    ctx.fill();
  }
  ellipse(ctx, x, y + ry * 0.24, rx, ry, 0);
  ctx.fillStyle = darken(body, 0.4);
  ctx.fill();
  ellipse(ctx, x, y, rx, ry, 0);
  ctx.fillStyle = body;
  ctx.fill();
  ellipse(ctx, x - rx * 0.32, y - ry * 0.4, rx * 0.3, ry * 0.2, -0.5);
  ctx.fillStyle = lighten(body, 0.6);
  ctx.fill();
  if (r >= 6) face(ctx, x - r * 0.06, y + r * 0.02, r * 0.5, mood, t, darken(body, 0.78));
  ctx.restore();
}

// -- The flask -------------------------------------------------------------------------

/** The geometry of one flask: centre x, base y, half width, height, neck half width. */
export function flaskGeom(cx, base, o = {}) {
  const hw = o.hw ?? FLASK.hw, h = o.h ?? FLASK.h, nw = o.nw ?? FLASK.nw;
  const top = base - h;
  const sh = top + h * 0.30;      // where the shoulder meets the neck
  const bh = base - sh;           // height of the conical body
  return { cx, base, hw, h, nw, top, sh, bh };
}

function flaskPath(ctx, g) {
  ctx.beginPath();
  ctx.moveTo(g.cx - g.hw, g.base);
  ctx.lineTo(g.cx - g.hw * 0.95, g.base - g.bh * 0.5);
  ctx.lineTo(g.cx - g.nw, g.sh);
  ctx.lineTo(g.cx - g.nw, g.top);
  ctx.lineTo(g.cx + g.nw, g.top);
  ctx.lineTo(g.cx + g.nw, g.sh);
  ctx.lineTo(g.cx + g.hw * 0.95, g.base - g.bh * 0.5);
  ctx.lineTo(g.cx + g.hw, g.base);
  ctx.closePath();
}

function neckPath(ctx, g) {
  ctx.beginPath();
  ctx.moveTo(g.cx - g.nw, g.top);
  ctx.lineTo(g.cx - g.nw, g.sh);
  ctx.lineTo(g.cx + g.nw, g.sh);
  ctx.lineTo(g.cx + g.nw, g.top);
  ctx.closePath();
}

// where the drawn yeast cells sit: fixed slots in the lower body of the flask
const SLOTS = (() => {
  const rnd = mulberry32(404);
  return Array.from({ length: 46 }, () => ({ dx: (rnd() - 0.5) * 1.42, dy: rnd(), ph: rnd() * TAU, s: 0.82 + rnd() * 0.34 }));
})();

/**
 * One flask of grape juice.
 * o: { juice 0..1 fill, grown g of new yeast, alcohol g, co2 g, air bool,
 *      open 0..1 the cork lifted off, dim bool, ph 'idle'|'run'|'switch' }
 * Everything that moves is a function of t, so the model never drifts.
 */
export function drawFlask(ctx, c, t, o) {
  const g = flaskGeom(o.cx, o.base, o);
  const juice = darken(mix(c.s5, c.s6, 0.55), 0.42);   // grape must, deep in both themes
  const yeastCol = lighten(c.broth, 0.42);
  const glassA = o.dim ? 0.5 : 1;
  ctx.save();
  if (o.dim) ctx.globalAlpha *= 0.62;

  // 1. the glass, behind the contents
  flaskPath(ctx, g);
  ctx.fillStyle = alpha(c.glass, 0.1);
  ctx.fill();

  // 2. the contents, clipped inside the glass
  ctx.save();
  flaskPath(ctx, g);
  ctx.clip();
  const lvl = g.base - (o.juice ?? 1) * (g.bh + g.h * 0.12);
  ctx.fillStyle = juice;
  ctx.fillRect(g.cx - g.hw - 2, lvl, g.hw * 2 + 4, g.base - lvl + 4);
  // the meniscus
  ellipse(ctx, g.cx, lvl, g.hw * 0.9, 7, 0);
  ctx.fillStyle = lighten(juice, 0.14);
  ctx.fill();
  // alcohol sits as a pale layer on top of the must
  const alc = o.alcohol || 0;
  if (alc > 0.02) {
    const th = Math.min(34, (alc / 3.2) * 40);
    ctx.fillStyle = alpha(lighten(c.glass, 0.2), 0.66);
    ctx.fillRect(g.cx - g.hw - 2, lvl, g.hw * 2 + 4, th);
    ellipse(ctx, g.cx, lvl + th, g.hw * 0.86, 6, 0);
    ctx.fillStyle = alpha(lighten(c.glass, 0.45), 0.75);
    ctx.fill();
  }
  // the yeast: START_CELLS old ones, then the new ones as the biomass grows.
  // o.share is the fraction of the flask a second strain has taken over.
  const total = Math.min(SLOTS.length, START_CELLS + Math.round((o.grown || 0) * CELL_R));
  const guest = Math.round(total * (o.share ?? 0));   // the cousin's fraction of the flask
  const guestCol = lighten(c.s3, 0.32);
  for (let i = 0; i < total; i++) {
    const s = SLOTS[i];
    const isGuest = i >= total - guest;
    const old = i < START_CELLS;
    const span = g.bh * 0.82;
    const y = g.base - 16 - s.dy * span + Math.sin(t * 0.9 + s.ph) * 2.2;
    const x = g.cx + s.dx * (g.hw * 0.66) * (0.6 + 0.4 * (1 - s.dy * 0.4));
    drawYeast(ctx, c, x, y, 7.4 * s.s, isGuest ? guestCol : old ? yeastCol : lighten(yeastCol, 0.3), t + s.ph, {
      mood: isGuest ? 'happy' : (o.mood || (old ? 'ok' : 'happy')),
      bud: 0.25 + 0.4 * Math.abs(Math.sin(t * 1.2 + s.ph)),
      ang: -0.5 + Math.sin(s.ph) * 1.6,
    });
  }
  // gas bubbles climbing
  const bub = Math.round((o.co2 || 0) * 7);
  for (let i = 0; i < bub; i++) {
    const s = SLOTS[(i * 3 + 11) % SLOTS.length];
    const u = ((t * 0.34 + s.dy) % 1);
    const y = lvl + 4 + u * (g.base - lvl - 10);
    const x = g.cx + s.dx * g.hw * 0.6;
    ctx.beginPath();
    ctx.arc(x + Math.sin(u * 7 + s.ph) * 4, y, 2.2 + 3 * (1 - u), 0, TAU);
    ctx.fillStyle = alpha(lighten(c.s7, 0.5), 0.75 * (1 - u * 0.5));
    ctx.fill();
  }
  // a highlight down the left of the glass, so it reads as glass
  ctx.beginPath();
  ctx.moveTo(g.cx - g.hw * 0.66, g.base - 14);
  ctx.lineTo(g.cx - g.nw * 1.1, g.sh + 6);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.65), 0.4);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // 3. the glass itself, over the contents
  flaskPath(ctx, g);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, g.cx - g.hw - 5, g.base - 9, g.hw * 2 + 10, 11, 5);
  ctx.fillStyle = alpha(c.glass, 0.9);
  ctx.fill();
  neckPath(ctx, g);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, g.cx - g.nw - 5, g.top - 7, g.nw * 2 + 10, 10, 5);
  ctx.fillStyle = alpha(c.glass, 0.92);
  ctx.fill();

  // 4. how the air gets in (or not)
  if (!o.air) cork(ctx, c, g, o.open || 0, o.dim);
  ctx.restore();
  return g;
}

/**
 * A cork stopper. open 0..1 lifts it off the neck, carries it aside over the
 * rim of the glass and sets it down on the shelf, where a cork would land.
 */
function cork(ctx, c, g, open, dim) {
  const w = g.nw * 2 + 6, h = 22;
  const cx = g.cx + open * 82;
  const cy = g.top - 4 + open * 196 - 52 * Math.sin(open * Math.PI);
  ctx.save();
  if (dim) ctx.globalAlpha *= 0.6;
  ctx.translate(cx, cy);
  ctx.rotate(open * 1.5);
  rr(ctx, -w / 2 + 2, -h / 2 + 4, w, h, 6);
  ctx.fillStyle = darken(c.wood, 0.55);
  ctx.fill();
  rr(ctx, -w / 2 + 2, -h / 2, w, h, 6);
  ctx.fillStyle = darken(c.wood, 0.18);
  ctx.fill();
  ellipse(ctx, 0, -h / 2 + 4, w * 0.3, 3, 0);
  ctx.fillStyle = lighten(c.wood, 0.25);
  ctx.fill();
  ctx.restore();
}

/** Oxygen drifting into an open neck. */
export function drawOxygen(ctx, c, g, t, k) {
  if (k <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= k;
  for (let i = 0; i < 7; i++) {
    const u = ((t * 0.55 + i / 7) % 1);
    const y = g.top - 74 + u * 74;
    const x = g.cx + Math.sin(i * 2.1) * 26;
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, TAU);
    ctx.fillStyle = alpha(c.s1, 0.85 * (1 - u * 0.4));
    ctx.fill();
  }
  ctx.restore();
}

/** Alcohol vapour leaving an open neck. */
export function drawVapour(ctx, c, g, t, k) {
  if (k <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= k * 0.85;
  ctx.strokeStyle = lighten(c.glass, 0.35);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.45 + i / 3) % 1;
    const x = g.cx + (i - 1) * 13;
    const y = g.top - 12 - u * 44;
    ctx.globalAlpha *= 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 7, y - 8, x, y - 16);
    ctx.quadraticCurveTo(x - 7, y - 24, x, y - 30);
    ctx.stroke();
  }
  ctx.restore();
}

// -- The week model ---------------------------------------------------------------------

/** A flask's ledger at a point in the week: what the sugar went on, and the CO2 that got away. */
export function flaskState(air, days, switchDay, switched) {
  const u = Math.max(0, Math.min(1, days / LAB.days));
  const used = LAB.used * u;
  let grown, alcohol;
  if (air) {
    grown = LAB.air.grown * u;
    alcohol = 0;
  } else if (switched) {
    const d = Math.max(0, Math.min(u, switchDay / LAB.days));
    grown = LAB.sealed.grown * d + LAB.air.grown * (u - d);
    alcohol = LAB.sealed.alcohol * d;
  } else {
    grown = LAB.sealed.grown * u;
    alcohol = LAB.sealed.alcohol * u;
  }
  return { used, grown, alcohol, co2: co2Mass(used, grown, alcohol), u };
}

/**
 * The week's run. Both flasks go together; the sealed one can be opened halfway
 * through, which turns its ledger into the open flask's from that day on.
 */
export class Week {
  constructor() { this.reset(); }
  reset() {
    this.days = 0;
    this.running = false;
    this.switched = false;
    this.switchDay = 0;
    this.openK = 0;      // how far the cork has lifted, 0..1
  }
  get busy() { return this.running; }
  start() { this.days = 0; this.running = true; this.switched = false; this.switchDay = 0; this.openK = 0; }
  /** Lift the cork off the sealed flask. Only while the week is running. */
  open() {
    if (!this.running || this.switched) return false;
    this.switched = true;
    this.switchDay = this.days;
    return true;
  }
  step(d) {
    if (this.switched && this.openK < 1) this.openK = Math.min(1, this.openK + d / 0.5);
    if (!this.running) return;
    this.days += (d * LAB.days) / WEEK_S;
    if (this.days >= LAB.days) { this.days = LAB.days; this.running = false; }
  }
  air() { return flaskState(true, this.days, 0, false); }
  sealed() { return flaskState(false, this.days, this.switchDay, this.switched); }
  /** Sugar per gram of new yeast, or 0 when there is not enough biomass to divide. */
  ratio(st) { return st.grown > 0.02 ? st.used / st.grown : 0; }
}

/** The seven pips of the week track: one lights up per day. */
export function drawWeekTrack(ctx, c, cx, y, days) {
  const step = 22;
  const x0 = cx - (LAB.days - 1) * step / 2;
  for (let i = 0; i < LAB.days; i++) {
    const lit = days >= i + 1;
    const x = x0 + i * step;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, TAU);
    ctx.fillStyle = darken(c.bgDeep, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 1.5, 5, 0, TAU);
    ctx.fillStyle = lit ? c.warning : mix(c.stroke, c.bgDeep, 0.45);
    ctx.fill();
    if (lit) {
      ctx.beginPath();
      ctx.arc(x, y - 1.5, 2.2, 0, TAU);
      ctx.fillStyle = alpha(lighten(c.warning, 0.6), 0.9);
      ctx.fill();
    }
  }
}

// -- The what-if: one open flask, two strains -----------------------------------------------

export const RIVAL = { runS: 7, hostEnd: 0.09, tie: 0.5 };   // Kabir's share of the flask, week end

/**
 * The open flask in the what-if. `noSwitch` is Kabir's rule: the yeast ferments
 * whether or not there is air, so it grows poorly, pours its alcohol into the
 * air, and a cousin that can switch takes the flask. With the real rule the two
 * strains tie and the flask grows well.
 */
export class RivalWeek {
  constructor() { this.reset(); }
  reset() {
    this.noSwitch = false;
    this.days = 0;
    this.running = false;
  }
  get busy() { return this.running; }
  get rule() { return this.noSwitch ? 'ON' : 'OFF'; }
  get coins() { return this.noSwitch ? LAB.coinsSealed : LAB.coinsAir; }
  start(noSwitch) { this.noSwitch = !!noSwitch; this.days = 0; this.running = true; }
  step(d) {
    if (!this.running) return;
    this.days += (d * LAB.days) / RIVAL.runS;
    if (this.days >= LAB.days) { this.days = LAB.days; this.running = false; }
  }
  get u() { return Math.max(0, Math.min(1, this.days / LAB.days)); }
  /** What the flask holds now. */
  get state() {
    const u = this.u;
    if (this.noSwitch) {
      return { used: LAB.used * u, grown: LAB.sealed.grown * u, alcohol: LAB.sealed.alcohol * u, ratio: PER_GRAM_SEALED };
    }
    return { used: LAB.used * u, grown: LAB.air.grown * u, alcohol: 0, ratio: PER_GRAM_AIR };
  }
  /** Kabir's share of the flask: half to begin with, nine per cent if he cannot switch. */
  get share() {
    if (!this.noSwitch) return RIVAL.tie;
    const k = this.u * this.u * (3 - 2 * this.u);
    return RIVAL.tie + (RIVAL.hostEnd - RIVAL.tie) * k;
  }
}

// -- The record card --------------------------------------------------------------------

const ROWS = 5;
const ROW_Y = (i) => CARD.y + 52 + i * 26;
export const CARD_COLS = [322, 636];
export const CARD_MID = 340;

/**
 * Pasteur's record, as he wrote it: a label down the left, one column per flask.
 * rows: [{ label, air, sealed }] - a value of null leaves that cell empty, which
 * is how the card stays still while the week is running and fills in at the end.
 */
export function drawRecord(ctx, c, rows, o = {}) {
  drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = font(c, 800, 15);
  ctx.fillStyle = o.mute === 'air' ? c.labelMuted : (o.airCol || c.s1);
  ctx.fillText(o.airName || 'with air', 182, CARD.y + 24);
  ctx.fillStyle = o.mute === 'sealed' ? c.labelMuted : (o.sealCol || c.s5);
  ctx.fillText(o.sealName || 'sealed', 498, CARD.y + 24);
  ctx.beginPath();
  ctx.moveTo(CARD_MID, CARD.y + 12);
  ctx.lineTo(CARD_MID, CARD.y + CARD.h - 12);
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  rows.slice(0, ROWS).forEach((r, i) => {
    const y = ROW_Y(i);
    ctx.textAlign = 'left';
    ctx.font = font(c, 700, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(r.label, CARD.x + 16, y);
    [r.air, r.sealed].forEach((v, k) => {
      const x = CARD_COLS[k];
      const muted = o.mute === (k ? 'sealed' : 'air');
      if (v == null) {
        // a blank cell, waiting: a chip-coloured bar, not text, so the card
        // never rewrites a number while the week is still running
        rr(ctx, x - 46, y - 8, 46, 16, 8);
        ctx.fillStyle = mix(c.bgDeep, c.bgSurface, k ? 0.5 : 0.35);
        ctx.fill();
        return;
      }
      ctx.textAlign = 'right';
      ctx.font = font(c, 800, 15);
      ctx.fillStyle = r.hi && !muted ? c.good : muted ? c.labelMuted : c.label;
      ctx.fillText(v, x, y);
    });
  });
}

/** A warm pool of lamplight on the shelf, so the glass stands out from the wall. */
export function drawLightPool(ctx, c, x, y, rx, ry) {
  for (let i = 3; i >= 1; i--) {
    ellipse(ctx, x, y, rx * (0.5 + 0.25 * i), ry * (0.5 + 0.25 * i), 0);
    ctx.fillStyle = alpha(c.warning, 0.05 * i);
    ctx.fill();
  }
}

// -- The comparison panel: sugar per gram of yeast ---------------------------------------

/**
 * Two bars, one per flask, against a shared scale. The scale is straight, not
 * square-rooted: the bars are read as a ratio, so they have to be one. A value
 * only ever appears in a chip once it is known, so nothing on screen rewrites
 * itself mid-run.
 * o: { x, y, w, title, max, rows: [{ name, v, col, value, valueCol }], chips: [[text, bg, dx, dy, pop]] }
 */
export function drawRatioPanel(ctx, c, o) {
  const { x, y, w } = o;
  const bx = x + 100, bw = w - 100 - 84;
  if (o.title) pill(ctx, c, o.title, x, y - 28, { bg: c.labelMuted, size: 14, align: 'left' });
  o.rows.forEach((r, i) => {
    const ry = y + i * 36;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 15);
    ctx.fillStyle = r.col;
    ctx.fillText(r.name, x, ry);
    rr(ctx, bx, ry - 11, bw, 22, 8);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.55);
    ctx.fill();
    if (r.v > 0) {
      const k = Math.min(1, r.v / (o.max || 10));
      const fw = Math.max(12, bw * k);
      rr(ctx, bx, ry - 7, fw, 22, 8);
      ctx.fillStyle = darken(r.col, 0.35);
      ctx.fill();
      rr(ctx, bx, ry - 11, fw, 22, 8);
      ctx.fillStyle = r.col;
      ctx.fill();
    }
    if (r.value != null) {
      ctx.textAlign = 'right';
      ctx.font = font(c, 800, 17, true);
      ctx.fillStyle = r.valueCol || c.label;
      ctx.fillText(r.value, x + w, ry + 1);
    }
  });
  (o.chips || []).forEach(([text, bg, dx, dy, pop]) => {
    if (pop) pill(ctx, c, text, x + dx, y + dy, { bg, size: 15, ...pop });
  });
}

// -- The Lens cell and the two pipelines ---------------------------------------------------

/** The round field of view: a brass rim with a handle, looking at one yeast. */
export function drawLensRing(ctx, c, x, y, r, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 5, r, 0, TAU);
  ctx.fillStyle = darken(c.warning, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.warning, 0.22);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = c.warning;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r - 9, 0, TAU);
  ctx.fillStyle = o.dim ? mix(c.bgSurface, c.s5, 0.12) : mix(c.bgSurface, c.s3, 0.16);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = alpha(darken(c.warning, 0.3), 0.7);
  ctx.stroke();
  ellipse(ctx, x - r * 0.42, y - r * 0.44, r * 0.24, r * 0.11, -0.7);
  ctx.fillStyle = alpha(lighten(c.glass, 0.7), 0.18);
  ctx.fill();
  ctx.restore();
}

/** One yeast, big: a wall, a nucleus, a face, and a bud. */
export function drawCell(ctx, c, x, y, r, col, t, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  blob(ctx, x, y + 5, r, r * 0.94, 7, 0.05, t * 0.5);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.94, 7, 0.05, t * 0.5);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.26, r * 0.15, -0.6);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // the wall
  blob(ctx, x, y, r * 0.86, r * 0.8, 7, 0.05, t * 0.5 + 1.2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = darken(col, 0.22);
  ctx.stroke();
  // the nucleus
  ctx.beginPath();
  ctx.arc(x + r * 0.3, y - r * 0.3, r * 0.2, 0, TAU);
  ctx.fillStyle = alpha(mix(c.bgDeep, c.s5, 0.5), 0.55);
  ctx.fill();
  // the bud on the rim
  ctx.beginPath();
  ctx.arc(x - r * 0.98, y + r * 0.42, r * 0.3, 0, TAU);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 1.0, y + r * 0.4, r * 0.3, 0, TAU);
  ctx.fillStyle = lighten(col, 0.2);
  ctx.fill();
  if (!o.noFace) drawCellFace(ctx, x - r * 0.06, y + r * 0.06, r * 0.5, col, o.mood || 'ok', t);
  ctx.restore();
}

/** The face on a big cell, drawn on its own so machinery can sit over the body. */
export function drawCellFace(ctx, x, y, r, col, mood, t) {
  face(ctx, x, y, r, mood, t, darken(col, 0.78));
}

const T_IN = 0.9, T_WORK = 2.2, T_OUT = 1.2;

/**
 * One glucose through one yeast. With air the powerhouse turns and the pouch
 * fills with thirty coins; sealed, fermentation turns and it fills with two, and
 * what comes out is alcohol and gas instead of gas and water.
 * step(d) returns the name of the phase that just ended.
 */
export class Pipeline {
  constructor(air) { this.air = air; this.reset(); }
  reset() {
    this.ph = 'idle';
    this.t = 0;
    this.coins = 0;
    this.ang = 0;
    this.made = 0;
    this.mood = 'ok';
  }
  get busy() { return this.ph !== 'idle' && this.ph !== 'done'; }
  get finished() { return this.ph === 'done'; }
  get earned() { return this.coins; }
  run() { this.reset(); this.ph = 'in'; return true; }
  step(d) {
    if (!this.busy) return '';
    this.t += d;
    if (this.ph === 'work' || this.ph === 'out') this.ang += d * 3.2;
    const end = (dur, next) => {
      if (this.t < dur) return false;
      this.t -= dur;
      this.ph = next;
      return true;
    };
    if (this.ph === 'in') {
      if (end(T_IN, 'work')) { this.mood = 'work'; return 'in'; }
    } else if (this.ph === 'work') {
      const u = Math.min(1, this.t / (T_WORK * 0.86));
      this.coins = this.air ? u * LAB.coinsAir : Math.min(LAB.coinsSealed, u * LAB.coinsSealed);
      this.mood = 'work';
      if (end(T_WORK, 'out')) { this.made = 1; this.mood = 'ok'; return 'made'; }
    } else if (this.ph === 'out') {
      if (end(T_OUT, 'done')) return 'done';
    }
    return '';
  }
}

/**
 * The inside of one yeast, with the running pipeline on it. Everything sits
 * inside the lens circle: the cell, the machine in it, the pouch of coins it
 * fills, the sugar coming in from the left and the products leaving right.
 * box: { x, y, r } the lens circle.
 */
export function drawPipeline(ctx, c, t, p, box) {
  const air = p.air;
  drawLensRing(ctx, c, box.x, box.y, box.r);
  const cellR = box.r * 0.5;
  const body = air ? lighten(c.broth, 0.34) : lighten(c.broth, 0.52);
  drawCell(ctx, c, box.x, box.y, cellR, body, t, { noFace: true });
  const wheelR = cellR * 0.36;
  const wx = box.x - cellR * 0.3, wy = box.y - cellR * 0.08;
  if (air) drawPowerhouse(ctx, c, wx, wy, wheelR, p.ang, { t });
  else drawVat(ctx, c, wx, wy, wheelR, { t, made: p.made });
  drawCellFace(ctx, box.x - cellR * 0.46, box.y + cellR * 0.56, cellR * 0.3, body, p.mood, t);
  // the sugar on its way in
  if (p.ph === 'in') {
    const u = Math.min(1, p.t / T_IN);
    drawSugar(ctx, c, box.x - box.r - 24 + u * (box.r + 24 - cellR * 0.9), wy, 14, { t, mood: 'ok' });
  }
  // what comes out
  if (p.made > 0 && (p.ph === 'out' || p.ph === 'done')) {
    const u = p.ph === 'out' ? Math.min(1, p.t / T_OUT) : 1;
    const ex = box.x + box.r * 0.34 + u * 20;
    if (air) {
      drawCO2(ctx, c, ex, box.y - cellR * 0.42, 0.9, { t });
      ctx.beginPath();
      ctx.arc(ex, box.y + cellR * 0.5, 6, 0, TAU);
      ctx.fillStyle = c.s1;
      ctx.fill();
    } else {
      drawEthanol(ctx, c, ex, box.y - cellR * 0.42, 0.9, {});
      drawCO2(ctx, c, ex, box.y + cellR * 0.52, 0.7, { t });
    }
  }
  // the coins piling into the pouch, and the coins in flight
  const px = box.x + cellR * 0.62, py = box.y + cellR * 0.2;
  pouchCoins(ctx, c, px, py, p.coins);
  if (p.ph === 'work') {
    const u = Math.min(1, p.t / (T_WORK * 0.86));
    const n = Math.min(3, Math.round(u * 3));
    for (let i = 0; i < n; i++) {
      const k = Math.max(0, Math.min(1, u * 1.6 - i * 0.22));
      const sx = wx + wheelR * 1.2, sy = wy - wheelR * 0.4;
      drawCoin(ctx, c, sx + (px - 18 - sx) * k, sy + (py - sy) * k - 22 * Math.sin(k * Math.PI), 5);
    }
  }
}

/** The count the pipeline earned, as a chip that only ever appears once. */
export function drawEarned(ctx, c, box, air, n, pop) {
  if (!pop) return;
  pill(ctx, c, `${Math.round(n)} coin${n === 1 ? '' : 's'}`, box.x, box.y + box.r - 26, {
    bg: air ? c.s4 : c.s7, size: 15, ...pop,
  });
}

/** The powerhouse: a turbine wheel with folds, spinning. */
export function drawPowerhouse(ctx, c, x, y, r, ang, o = {}) {
  const col = c.s4;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  for (let i = 0; i < 5; i++) {
    const a = ang + (i * TAU) / 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r * 0.98, y + Math.sin(a) * r * 0.98);
    ctx.strokeStyle = darken(col, 0.2);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.38, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.t != null) face(ctx, x, y + r * 0.05, r * 0.5, o.mood || 'ok', o.t, darken(col, 0.8));
  else {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.3, 0, TAU);
    ctx.fillStyle = mix(c.bgDeep, col, 0.5);
    ctx.fill();
  }
  ctx.restore();
}

/** Fermentation: a tub with a working bubble on top. */
export function drawVat(ctx, c, x, y, r, o = {}) {
  const col = c.s7;
  const t = o.t || 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const w = r * 1.9, h = r * 1.5;
  const body = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h / 2 + dy);
    ctx.lineTo(x + w / 2, y - h / 2 + dy);
    ctx.lineTo(x + w / 2 - 8, y + h / 2 + dy);
    ctx.lineTo(x - w / 2 + 8, y + h / 2 + dy);
    ctx.closePath();
  };
  body(4);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  body(0);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - h / 2, w / 2, 7, 0, 0, TAU);
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - h / 2 - 1, w / 2 - 6, 4.4, 0, 0, TAU);
  ctx.fillStyle = mix(c.bgDeep, col, 0.4);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.7 + i / 3) % 1) * (o.made ? 1 : 0.25);
    ctx.beginPath();
    ctx.arc(x - 12 + i * 12, y - h / 2 - 4 - u * 22, 3 + 2.4 * (1 - u), 0, TAU);
    ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.8 * (1 - u * 0.4));
    ctx.fill();
  }
  ctx.restore();
}

/** A little drawstring pouch with the coins stacking up inside it. */
export function pouchCoins(ctx, c, x, y, n) {
  const w = 34, h = 30;
  const bag = (dy, k) => {
    ctx.beginPath();
    ctx.moveTo(x - w * 0.22 * k, y - h / 2 + dy);
    ctx.lineTo(x + w * 0.22 * k, y - h / 2 + dy);
    ctx.quadraticCurveTo(x + w * 0.5 * k, y - h * 0.1 + dy, x + w * 0.36 * k, y + h / 2 + dy);
    ctx.lineTo(x - w * 0.36 * k, y + h / 2 + dy);
    ctx.quadraticCurveTo(x - w * 0.5 * k, y - h * 0.1 + dy, x - w * 0.22 * k, y - h / 2 + dy);
    ctx.closePath();
  };
  ctx.save();
  bag(4, 1);
  ctx.fillStyle = darken(c.wood, 0.55);
  ctx.fill();
  bag(0, 1);
  ctx.fillStyle = darken(c.wood, 0.18);
  ctx.fill();
  // the coins inside, up to three rows
  const rows = Math.max(1, Math.min(3, Math.ceil(n / 4)));
  for (let i = 0; i < rows; i++) {
    const k = Math.min(4, n - i * 4);
    for (let j = 0; j < k; j++) {
      drawCoin(ctx, c, x - 10 + j * 6.4, y + 6 - i * 6.4, 3.1, false);
    }
  }
  // the drawstring
  ctx.beginPath();
  ctx.moveTo(x - w * 0.22, y - h / 2);
  ctx.lineTo(x + w * 0.22, y - h / 2);
  ctx.strokeStyle = darken(c.wood, 0.5);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - h / 2 - 4, 4, 0, TAU);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.restore();
}

// -- The wine barrel --------------------------------------------------------------------

/**
 * A cooper's barrel. sour: the vinegar microbe has got in and the wine is gone.
 * open: the bung is out, so the air can.
 */
export function drawBarrel(ctx, c, x, y, s, o = {}) {
  const w = 84 * s, h = 96 * s;
  const stave = o.sour ? mix(c.s3, c.s2, 0.5) : c.s6;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // body: a rounded barrel, wider at the belly
  const belly = (dy, k) => {
    ctx.beginPath();
    ctx.moveTo(x - w * 0.36 * k, y - h + dy);
    ctx.quadraticCurveTo(x - w * 0.56 * k, y - h * 0.5 + dy, x - w * 0.36 * k, y + dy);
    ctx.lineTo(x + w * 0.36 * k, y + dy);
    ctx.quadraticCurveTo(x + w * 0.56 * k, y - h * 0.5 + dy, x + w * 0.36 * k, y - h + dy);
    ctx.closePath();
  };
  const wood = darken(mix(c.wood, c.s6, 0.5), 0.32);
  belly(5, 1.02);
  ctx.fillStyle = darken(wood, 0.55);
  ctx.fill();
  belly(0, 1);
  ctx.fillStyle = wood;
  ctx.fill();
  // the hoops
  // the staves, so it reads as a cask and not a pot
  ctx.beginPath();
  for (const sx of [-0.22, 0, 0.22]) {
    ctx.moveTo(x + w * sx * 0.9, y - h * 0.9);
    ctx.quadraticCurveTo(x + w * sx, y - h * 0.5, x + w * sx * 0.72, y - h * 0.06);
  }
  ctx.strokeStyle = darken(wood, 0.28);
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const fy of [0.24, 0.76]) {
    ctx.beginPath();
    ctx.ellipse(x, y - h * fy, w * 0.47, 5, 0, 0, TAU);
    ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.2);
    ctx.fill();
  }
  // the head: wine, or vinegar with a face on it
  ctx.beginPath();
  ctx.ellipse(x, y - h, w * 0.36, w * 0.13, 0, 0, TAU);
  ctx.fillStyle = darken(stave, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - h - 2, w * 0.33, w * 0.11, 0, 0, TAU);
  ctx.fillStyle = stave;
  ctx.fill();
  if (o.sour) face(ctx, x, y - h - 2, w * 0.2, 'sad', o.t || 0, darken(stave, 0.7));
  // the bung
  const bx = x + (o.open ? 22 * s : 0), by = y - h - 6 - (o.open ? 8 * s : 0);
  ctx.beginPath();
  ctx.arc(bx + 2, by + 2, 7 * s, 0, TAU);
  ctx.fillStyle = darken(wood, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx, by, 7 * s, 0, TAU);
  ctx.fillStyle = lighten(wood, 0.18);
  ctx.fill();
  ctx.restore();
}
