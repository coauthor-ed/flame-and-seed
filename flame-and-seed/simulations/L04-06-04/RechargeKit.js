/**
 * RechargeKit - L04-06-04 "Pay for everything in glucose". The corner-shop till
 * of L04-06-03, asked to pay the same jobs in the wrong currency: a two-rupee
 * job is a small lift, an ATP coin is the right-sized coin for it, and a whole
 * glucose burn is a note thirty times too big. Everything both scenes in this
 * folder draw, and every number they run on, lives here.
 *
 * The course's coin scale is fixed at L05-06-01 (Book V, V.6 L01) and this
 * folder follows it: one ATP is one coin, and one glucose burn is worth about
 * NINETY coins, of which a cell catches about THIRTY as ATP and lets the other
 * sixty go as heat. The thirty is the yield, never the size of the fall. A
 * thirty-coin fall caught as thirty coins would make the seed lossless, which
 * is the one thing it is not - and it is the number V.6's StaircaseKit
 * (TOTAL_COINS 90, CEILING 30) already runs on.
 *
 * The lesson's own numbers (all from the slides, none invented):
 *   s01  Kabir has a two-thousand-rupee note for a two-rupee toffee; the shop
 *        has no change.
 *   s02  "The glucose note is one full burn of glucose, about ninety coins'
 *        worth; about thirty of them come back to the seed as coins." "Heat is
 *        drawn as a thermometer on the shop wall."
 *   s03  "Every job in the seed is tiny... Pay it with a whole glucose note,
 *        ninety coins' worth, and about one part in ninety does the work;
 *        eighty-nine parts are wasted as heat. ... In a minute the shop is at
 *        60 degrees and its proteins are denaturing, from IV.5."
 *   s04  "Glucose burning is a huge fall, ninety coins' worth. About thirty of
 *        those coins come back as ATP"; "Pay for a tiny lift with the whole
 *        glucose fall and you waste eighty-nine ninetieths"; ATP's fall is the
 *        right size for one job; the flame spends the whole fall at once.
 *
 * The numbers this kit adds, because no slide states them (all in the log):
 *   a job's worth of work, JOB = 1 coin-unit. Paying it with an ATP coin wastes
 *   one coin in three (ATP_WASTE); paying it with a whole glucose note wastes
 *   eighty-nine of the note's ninety (NOTE_WASTE, the slide's own ratio).
 *   CAUGHT is the thirty coins the seed gets back out of the note: that is the
 *   break, and it is a different number from NOTE_COINS on purpose.
 *   K_PER_UNIT is fixed by the slide, not chosen: a minute of note-paying wastes
 *   2670 units (30 jobs x 89), and the slide says that minute ends at 60 C from
 *   a 25 C shop, so one wasted unit is 35/2670 K. Paying the same minute of jobs
 *   with ATP coins wastes 10 units, so the shop moves 0.13 C and stays cool.
 *   That contrast is the whole lesson, and it comes out of the slide's numbers,
 *   not out of a dial.
 *   Rates: 15 / 30 / 90 jobs a minute (slow / normal / sprint), so a run is
 *   15 / 30 / 90 jobs. The till's float is 100 coins, from L04-06-03.
 *
 * Time on screen: one minute of shop in 10 s (RUN_S), said on the Lens card.
 *
 * Not a scene: no class export, and no name the engine base classes own.
 */
import {
  W, H, rr, ellipse, blob, mix, alpha, lighten, darken, font,
  pill, popAt, leader, drawFlame, drawWall, drawShelf, drawStink, sparkle, outBack, mulberry32,
} from '../shared/StoryKit.js';
import { drawCoin } from '../shared/HillKit.js';
import { drawATP } from '../shared/WaterKit.js';

export { pill, popAt, leader, drawFlame, drawStink, sparkle, drawCoin, drawATP, font, mix, darken, lighten, alpha, rr, ellipse, blob, W, H, mulberry32, outBack };

// -- glyphs: built from code points, so every file here stays plain ASCII ------

export const DEG = String.fromCharCode(0xb0);
export const ARROW_R = String.fromCharCode(0x2192);
export const MIDDOT = String.fromCharCode(0xb7);
export const TIMES = String.fromCharCode(0x00d7);

// -- the numbers ------------------------------------------------------------------

/** Seconds of play for one minute of shop time (the Lens card says so). */
export const RUN_S = 10;
export const SHOP_S = 60;               // seconds of shop time in a full run
export const RATES = [
  { id: 'slow', label: 'slow', chip: 'slow rate', perMin: 15 },
  { id: 'normal', label: 'normal', chip: 'normal rate', perMin: 30 },
  { id: 'sprint', label: 'sprint', chip: 'sprint rate', perMin: 90 },
];
export function rateById(id) { return RATES.find((r) => r.id === id) || RATES[1]; }

export const JOB = 1;                   // one job's worth of work, in coin-units
export const NOTE_COINS = 90;          // s02: one burn of glucose, about ninety coins
export const CAUGHT = 30;              // s03/s04: about thirty of the ninety come back as coins
export const ATP_WASTE = 1 / 3;        // of an ATP coin, one part in three is heat
export const NOTE_WASTE = 89 / 90;     // s03: one part in ninety does the work
export const TILL_FLOAT = 100;          // coins in the till at the start (L04-06-03)

export const START_C = 25;             // the shop before a run
export const DENAT_C = 60;             // s03: proteins denature at 60 C
export const TEMP_MIN = 20, TEMP_MAX = 70;

/** What one job costs in each currency, and how much of it misses the job. */
export const TICKET = {
  coins: { id: 'coins', label: 'ATP coins', short: 'coins', paid: JOB, waste: JOB * ATP_WASTE, work: JOB * (1 - ATP_WASTE) },
  notes: { id: 'notes', label: 'glucose notes', short: 'notes', paid: NOTE_COINS, waste: NOTE_COINS * NOTE_WASTE, work: NOTE_COINS * (1 - NOTE_WASTE) },
};

/**
 * Kelvin per wasted coin-unit, and it is the slide's own arithmetic, not a dial:
 * a minute of note-paying at the normal rate wastes 2670 units (30 jobs x 89),
 * and the slide says that minute ends at 60 C in a 25 C shop.
 */
export const K_PER_UNIT = (DENAT_C - START_C) / (RATES[1].perMin * TICKET.notes.waste);

/** The two currencies, in the order the control bar shows them. */
export const CURRENCIES = ['coins', 'notes'];

/** Jobs the seed does, in the order the tags march: bead join, ion pump, protein bend. */
export const JOBS = [
  { id: 'beads', name: 'join beads', lift: 'two beads, one link' },
  { id: 'ion', name: 'pump an ion', lift: 'one ion across a wall' },
  { id: 'protein', name: 'bend a protein', lift: 'one protein, bent' },
];

/** The colour a temperature deserves. */
export function tempCol(c, temp) {
  return temp >= DENAT_C - 3 ? c.bad : temp >= 44 ? c.warning : c.good;
}
export function tempText(temp) { return `${Math.round(temp)} ${DEG}C`; }
/** Whole jobs, or a note's worth, without a decimal point. */
export function unitText(v) {
  const n = Math.round(v);
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

// -- layout (design space, 680 x 520) --------------------------------------------

export const LAY = {
  counterY: 330,                       // the counter top
  till: { x: 180, w: 140, h: 70 },
  seed: { x: 128, s: 1.12 },
  lane: { x0: 332, x1: 636, y: 310, gap: 76 },
  cardCoins: { x: 18, y: 352, w: 306, h: 152 },
  cardNotes: { x: 352, y: 352, w: 306, h: 152 },
  split: { x: 400, y: 52, w: 262, h: 118 },
  therm: { x: 400, y: 182, w: 262, h: 110 },
  tube: { x: 434, y0: 200, y1: 272 },  // 70 C at y0, 20 C at y1
  shelfY: 160,
};
export const KABIR = { x: 52, y: 330, s: 0.5 };

/** Where the mercury sits for a temperature. */
export function tubeY(temp, tube = LAY.tube) {
  const k = (Math.max(TEMP_MIN, Math.min(TEMP_MAX, temp)) - TEMP_MIN) / (TEMP_MAX - TEMP_MIN);
  return tube.y1 - k * (tube.y1 - tube.y0);
}

// -- the shop ---------------------------------------------------------------------

/** Wall, a window, the shelf of sweets, and the counter. Everything but the cast. */
export function drawShopBack(ctx, c, t) {
  drawWall(ctx, c);
  drawWindow(ctx, c, 250, 58, 138, 92);
  drawShelf(ctx, c, 24, 214, LAY.shelfY);
  drawSweetJar(ctx, c, 62, LAY.shelfY, 1, t);
  drawSweetJar(ctx, c, 132, LAY.shelfY, 0.86, t, 1);
  // the counter: a lit top slab, then a plank front
  drawShelf(ctx, c, 0, W, LAY.counterY);
  const wood = mix(c.wood, c.bgSurface, 0.5);
  ctx.fillStyle = darken(wood, 0.18);
  ctx.fillRect(0, LAY.counterY + 12, W, H - LAY.counterY - 12);
  ctx.fillStyle = wood;
  ctx.fillRect(0, LAY.counterY + 12, W, 8);
  ctx.strokeStyle = alpha(darken(wood, 0.35), 0.7);
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 68; x < W; x += 96) { ctx.moveTo(x, LAY.counterY + 24); ctx.lineTo(x, H); }
  ctx.stroke();
}

function drawWindow(ctx, c, x, y, w, h) {
  const sky = mix(c.glass, c.s2, 0.22);
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = darken(c.wood, 0.25);
  ctx.fill();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 6);
  ctx.fillStyle = sky;
  ctx.fill();
  rr(ctx, x + 7, y + 7, (w - 14) / 2 - 3, (h - 14) / 2 - 3, 4);
  ctx.fillStyle = lighten(sky, 0.25);
  ctx.fill();
  rr(ctx, x + w / 2 + 2, y + h / 2, (w - 14) / 2 - 3, (h - 14) / 2 - 3, 4);
  ctx.fillStyle = lighten(sky, 0.25);
  ctx.fill();
  rr(ctx, x + 7, y + h / 2, (w - 14) / 2 - 3, (h - 14) / 2 - 3, 4);
  ctx.fillStyle = lighten(sky, 0.12);
  ctx.fill();
  rr(ctx, x + w / 2 + 2, y + 7, (w - 14) / 2 - 3, (h - 14) / 2 - 3, 4);
  ctx.fillStyle = lighten(sky, 0.12);
  ctx.fill();
  // sill
  rr(ctx, x - 6, y + h, w + 12, 8, 4);
  ctx.fillStyle = c.wood;
  ctx.fill();
}

/** A jar of wrapped sweets on the shelf - the shop Kabir walked into. */
function drawSweetJar(ctx, c, x, baseY, s, t, kind = 0) {
  const w = 34 * s, h = 48 * s;
  const y0 = baseY - h;
  rr(ctx, x - w / 2 + 2, y0 + 4, w, h, 7);
  ctx.fillStyle = alpha(darken(c.bgDeep, 0.4), 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, y0, w, h, 7);
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.55);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const col = kind ? c.s2 : [c.s6, c.s4, c.warning][i];
    const cx = x - w * 0.2 + i * w * 0.2;
    const cy = y0 + h - 10 - i * 3 + Math.sin(t * 1.5 + i) * 0.6;
    rr(ctx, cx - 6 * s, cy - 6 * s, 12 * s, 12 * s, 3);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, cx - 6 * s, cy - 7 * s, 12 * s, 12 * s, 3);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fillRect(cx - 4 * s, cy - 5 * s, 3 * s, 3 * s);
  }
  rr(ctx, x - w / 2 - 2, y0 - 5 * s, w + 4, 6 * s, 3);
  ctx.fillStyle = c.s1;
  ctx.fill();
  rr(ctx, x - w / 2 + 3, y0 + 6, 4, h - 16, 2);
  ctx.fillStyle = alpha(lighten(c.glass, 0.6), 0.5);
  ctx.fill();
}

/**
 * The till. o: { currency, open 0..1, spin radians, hot } - the crank turns and
 * the drawer slides while a job is being paid.
 */
export function drawTill(ctx, c, x, baseY, w, h, o = {}) {
  const y0 = baseY - h;
  const steel = mix(c.labelMuted, c.bgSurface, 0.22);
  // body
  rr(ctx, x, y0 + 5, w, h, 10);
  ctx.fillStyle = darken(steel, 0.4);
  ctx.fill();
  rr(ctx, x, y0, w, h, 10);
  ctx.fillStyle = steel;
  ctx.fill();
  rr(ctx, x + 8, y0 + 7, w - 16, h * 0.3, 8);
  ctx.fillStyle = lighten(steel, 0.2);
  ctx.fill();
  // top plate and slot
  rr(ctx, x + 6, y0 - 7, w - 12, 13, 5);
  ctx.fillStyle = lighten(steel, 0.1);
  ctx.fill();
  rr(ctx, x + w / 2 - 22, y0 - 3, 44, 5, 2.5);
  ctx.fillStyle = darken(steel, 0.62);
  ctx.fill();
  // the currency plate: a coin, or a note
  const plate = mix(c.bgSurface, c.s2, 0.18);
  rr(ctx, x + 10, y0 + 26, 30, 30, 7);
  ctx.fillStyle = plate;
  ctx.fill();
  if (o.currency === 'notes') drawNote(ctx, c, x + 25, y0 + 41, 0.2, { face: false });
  else drawCoin(ctx, c, x + 25, y0 + 41, 9, false);
  // the crank
  const cx = x + w - 26, cy = y0 + 41;
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fillStyle = darken(steel, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, 11, 0, Math.PI * 2);
  ctx.fillStyle = c.s1;
  ctx.fill();
  ctx.strokeStyle = darken(c.s1, 0.5);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(o.spin ?? 0) * 9, cy + Math.sin(o.spin ?? 0) * 9);
  ctx.lineTo(cx - Math.cos(o.spin ?? 0) * 9, cy - Math.sin(o.spin ?? 0) * 9);
  ctx.stroke();
  // the drawer, out by open * 12
  const out = (o.open ?? 0) * 12;
  rr(ctx, x + 8 + out, y0 + 62, w - 16, 12, 4);
  ctx.fillStyle = darken(steel, 0.35);
  ctx.fill();
  rr(ctx, x + 8 + out, y0 + 60, w - 16, 12, 4);
  ctx.fillStyle = lighten(steel, 0.05);
  ctx.fill();
  rr(ctx, x + w / 2 - 14 + out, y0 + 63, 28, 5, 2.5);
  ctx.fillStyle = darken(steel, 0.55);
  ctx.fill();
}

/** Where a coin leaves the till, in design coordinates. */
export function tillMouth() {
  return { x: LAY.till.x + LAY.till.w / 2, y: LAY.counterY - LAY.till.h - 2 };
}

// -- the money --------------------------------------------------------------------

/**
 * A glucose note: one full burn, ninety coins' worth, printed as ninety little
 * coins on the right of the paper, with the note's own face on the left.
 * o: { s, face, warm, rot } - warm is the flame-lit version.
 */
export function drawNote(ctx, c, x, y, s = 1, o = {}) {
  const w = 132 * s, h = 72 * s;
  const paper = o.warm ? mix(c.broth, c.bgSurface, 0.42) : mix(c.bgSurface, c.label, 0.45);
  const edge = o.warm ? c.flame : mix(c.broth, c.bgDeep, 0.3);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.rot ?? 0);
  rr(ctx, -w / 2 + 2, -h / 2 + 4, w, h, 7 * s);
  ctx.fillStyle = darken(paper, 0.4);
  ctx.fill();
  rr(ctx, -w / 2, -h / 2, w, h, 7 * s);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 3;
  ctx.stroke();
  // the portrait panel on the left, the way a note is printed
  const pw = w * 0.3;
  rr(ctx, -w / 2 + 6 * s, -h / 2 + 6 * s, pw, h - 12 * s, 5 * s);
  ctx.fillStyle = alpha(edge, 0.18);
  ctx.fill();
  // ninety coins, ten across and nine down, on the rest of the paper
  const cols = 10, rows = 9;
  const gx = (w - pw - 22 * s) / cols, gy = (h - 18 * s) / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const px = -w / 2 + pw + 12 * s + gx * (k + 0.5);
      const py = -h / 2 + 9 * s + gy * (r + 0.5);
      ctx.beginPath();
      ctx.arc(px, py, Math.min(gx, gy) * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = o.warm ? c.flame : darken(c.warning, 0.05);
      ctx.fill();
    }
  }
  // a corner fold of light
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 4, -h / 2 + 4);
  ctx.lineTo(-w / 2 + 26 * s, -h / 2 + 4);
  ctx.lineTo(-w / 2 + 4, -h / 2 + 20 * s);
  ctx.closePath();
  ctx.fillStyle = alpha(lighten(paper, 0.5), 0.5);
  ctx.fill();
  if (o.face) {
    const ex = -w / 2 + 6 * s + pw / 2, ey = -h * 0.12;
    const er = w * 0.045;
    for (const sgn of [-1, 1]) {
      ellipse(ctx, ex + sgn * er * 1.5, ey, er, er * 1.25);
      ctx.fillStyle = lighten(paper, 0.8);
      ctx.fill();
      ellipse(ctx, ex + sgn * er * 1.5, ey + er * 0.25, er * 0.55, er * 0.65);
      ctx.fillStyle = darken(edge, 0.45);
      ctx.fill();
    }
    ctx.beginPath();
    if (o.warm) ctx.arc(ex, h * 0.16, er * 1.3, Math.PI, Math.PI * 2, true);
    else ctx.arc(ex, h * 0.1, er * 1.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(edge, 0.4);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/** A job waiting to be paid: a ticket with the smallest possible picture of it. */
export function drawJobTag(ctx, c, x, y, kind, o = {}) {
  const w = 40, h = 34;
  const hot = o.hot ? 1 : 0;
  const col = hot ? mix(c.bgSurface, c.waste, 0.55) : mix(c.bgSurface, c.s1, 0.42);
  const ink = hot ? mix(c.labelMuted, c.waste, 0.3) : c.s1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(hot ? 0.22 : 0);
  const shrink = o.shrink ?? 1;
  if (shrink !== 1) ctx.scale(shrink, shrink);
  rr(ctx, -w / 2 + 2, -h / 2 + 3, w, h, 6);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, -w / 2, -h / 2, w, h, 6);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = alpha(darken(col, 0.35), 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  if (kind === 0) {                                  // two beads, one link
    ctx.beginPath();
    ctx.arc(-6, 0, 5, 0, Math.PI * 2);
    ctx.moveTo(11, 0);
    ctx.arc(6, 0, 5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 1) {                           // one ion across a wall
    ctx.beginPath();
    ctx.moveTo(-1, -10);
    ctx.lineTo(-1, 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, 0, 5, 0, Math.PI * 2);
    ctx.stroke();
  } else {                                           // one protein, bent
    ctx.beginPath();
    ctx.moveTo(-11, 5);
    ctx.lineTo(-4, -6);
    ctx.lineTo(3, 5);
    ctx.lineTo(11, -5);
    ctx.stroke();
  }
  ctx.restore();
  if (o.spin != null && o.spin > 0) {
    const a = 0.25 + 0.75 * o.spin;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(x, y - 22, 7, 0, Math.PI * 2);
    ctx.fillStyle = c.good;
    ctx.fill();
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 3.5, y - 22);
    ctx.lineTo(x - 0.5, y - 19);
    ctx.lineTo(x + 4, y - 25);
    ctx.stroke();
    ctx.restore();
  }
}

/** Heat going up from a job that has just been paid for. */
export function drawPuff(ctx, c, x, y, k, col) {
  const u = Math.max(0, Math.min(1, k));
  const rise = u * 46;
  const r = 5 + u * 7;
  ctx.save();
  ctx.globalAlpha = 0.85 * (1 - u) * (u < 0.15 ? u / 0.15 : 1);
  ellipse(ctx, x + Math.sin(u * 5 + k * 3) * 6, y - rise, r, r * 0.86);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}

// -- the cast ----------------------------------------------------------------------

/**
 * The moong seed that works in the shop: the one doing the jobs, and the one the
 * shop cooks. o: { mood 'ok' | 'sweat' | 'cooked', bob px }. At s = 1 it is 46
 * wide and 58 tall, standing on whatever it is told to stand on.
 */
export function drawShopSeed(ctx, c, x, baseY, s, t, o = {}) {
  const mood = o.mood || 'ok';
  const cook = mood === 'cooked' ? 1 : 0;
  const sweat = mood === 'sweat' ? 1 : 0;
  const coat = cook ? mix(c.s3, c.waste, 0.42) : c.s3;
  const rx = 23 * s, ry = 29 * s;
  const cy = -ry - 1;                       // the middle of the body
  const bob = o.bob ?? 0;
  ctx.save();
  ctx.translate(x, baseY - bob);
  ctx.rotate(cook ? 0.13 : 0);
  ellipse(ctx, 0, cy + 3, rx, ry);
  ctx.fillStyle = darken(coat, 0.38);
  ctx.fill();
  ellipse(ctx, 0, cy, rx, ry);
  ctx.fillStyle = coat;
  ctx.fill();
  ellipse(ctx, -rx * 0.36, cy - ry * 0.44, rx * 0.3, ry * 0.17, -0.5);
  ctx.fillStyle = lighten(coat, 0.5);
  ctx.fill();
  // the pale scar where it was tied to the pod
  rr(ctx, rx * 0.06, cy + ry * 0.5, rx * 0.5, Math.max(3, ry * 0.16), 3);
  ctx.fillStyle = lighten(coat, 0.72);
  ctx.fill();
  // eyes, in the upper half of the body
  const ey = cy - ry * 0.3, ex = rx * 0.36, er = rx * 0.23;
  for (const sgn of [-1, 1]) {
    if (cook) {
      ctx.strokeStyle = darken(coat, 0.62);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sgn * ex - er, ey - er);
      ctx.lineTo(sgn * ex + er, ey + er);
      ctx.moveTo(sgn * ex + er, ey - er);
      ctx.lineTo(sgn * ex - er, ey + er);
      ctx.stroke();
    } else {
      ellipse(ctx, sgn * ex, ey, er, er * 1.15);
      ctx.fillStyle = lighten(coat, 0.84);
      ctx.fill();
      ellipse(ctx, sgn * ex + er * 0.2, ey + er * 0.22, er * 0.56, er * 0.64);
      ctx.fillStyle = darken(coat, 0.72);
      ctx.fill();
      ellipse(ctx, sgn * ex - er * 0.32, ey - er * 0.36, er * 0.26, er * 0.26);
      ctx.fillStyle = lighten(coat, 0.95);
      ctx.fill();
    }
  }
  // mouth
  const my = cy + ry * 0.1;
  ctx.strokeStyle = darken(coat, 0.6);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (cook) {
    ctx.ellipse(0, my, rx * 0.15, rx * 0.19, 0, 0, Math.PI * 2);
  } else if (sweat) {
    ctx.moveTo(-rx * 0.24, my + 2);
    ctx.quadraticCurveTo(-rx * 0.12, my - 3, 0, my + 1);
    ctx.quadraticCurveTo(rx * 0.12, my + 4, rx * 0.24, my - 2);
  } else {
    ctx.arc(0, my - rx * 0.16, rx * 0.24, 0.25 * Math.PI, 0.75 * Math.PI);
  }
  ctx.stroke();
  // cheeks
  if (!cook) {
    for (const sgn of [-1, 1]) {
      ellipse(ctx, sgn * rx * 0.66, my - ry * 0.1, rx * 0.15, ry * 0.08);
      ctx.fillStyle = alpha(c.s6, 0.4);
      ctx.fill();
    }
  }
  ctx.restore();
  // sweat, then steam
  if (sweat) {
    for (let i = 0; i < 2; i++) {
      const u = ((t * 0.7 + i * 0.5) % 1);
      const px = x + (i ? 22 : -24) * s, py = baseY - bob - ry * 1.7 - u * 26 * s;
      ctx.save();
      ctx.globalAlpha = 0.85 * (1 - u);
      ellipse(ctx, px, py, 3.4 * s, 4.6 * s);
      ctx.fillStyle = c.water;
      ctx.fill();
      ctx.restore();
    }
  }
  if (cook) drawStink(ctx, x, baseY - bob - ry * 2.2, t, c.flame, 0.8);
}

// -- the wall thermometer -----------------------------------------------------------

/** The thermometer on the shop wall: tube, column, bulb, and the 60 C red band. */
export function drawWallThermo(ctx, c, temp, o = {}) {
  const tube = o.tube || LAY.tube;
  const y60 = tubeY(DENAT_C, tube);
  const yStart = tubeY(START_C, tube);
  const top = y60 - 12;
  // the red band above the denature point
  ctx.save();
  rr(ctx, tube.x - 9, top, 18, y60 - top, 5);
  ctx.fillStyle = alpha(c.bad, 0.4);
  ctx.fill();
  ctx.restore();
  // the tube
  rr(ctx, tube.x - 8, tube.y0 - 6, 16, tube.y1 - tube.y0 + 12, 8);
  ctx.fillStyle = mix(c.bgSurface, c.label, 0.16);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  // the column
  const yNow = tubeY(temp, tube);
  if (yNow < tube.y1) {
    ctx.save();
    rr(ctx, tube.x - 4, tube.y1, 8, tube.y1 - yNow, 4);
    ctx.clip();
    ctx.fillStyle = tempCol(c, temp);
    ctx.fillRect(tube.x - 4, yNow, 8, tube.y1 - yNow);
    ctx.restore();
  }
  // the bulb
  ctx.beginPath();
  ctx.arc(tube.x, tube.y1 + 8, 10, 0, Math.PI * 2);
  ctx.fillStyle = darken(tempCol(c, temp), 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(tube.x, tube.y1 + 6, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = tempCol(c, temp);
  ctx.fill();
  ellipse(ctx, tube.x - 2.6, tube.y1 + 3.6, 2.6, 1.8, -0.5);
  ctx.fillStyle = alpha(c.label, 0.55);
  ctx.fill();
  // where the shop started, and the denature line
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.85);
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(tube.x - 13, yStart);
  ctx.lineTo(tube.x + 13, yStart);
  ctx.moveTo(tube.x - 13, y60);
  ctx.lineTo(tube.x + 13, y60);
  ctx.stroke();
  ctx.restore();
}

// -- cards and bars ------------------------------------------------------------------

export function drawPanel(ctx, c, x, y, w, h, fill) {
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = fill || c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/**
 * One reading: the label and its number on one line, the bar under them, full
 * width. k is 0..1 of the bar.
 */
export function drawBarRow(ctx, c, x, y, w, label, k, col, text) {
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y);
  ctx.fillStyle = col;
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y);
  ctx.textAlign = 'left';
  const by = y + 16;
  rr(ctx, x, by - 9, w, 18, 9);
  ctx.fillStyle = c.raised;
  ctx.fill();
  const kk = Math.max(0, Math.min(1, k));
  if (kk > 0.006) {
    rr(ctx, x, by - 9, Math.max(7, w * kk), 18, 9);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

/**
 * The card on the counter for one currency: what the last run paid, wasted, and
 * how hot the shop ended. o: { title, paid, waste, jobs, temp, done, hot }.
 */
export function drawRunCard(ctx, c, box, o) {
  drawPanel(ctx, c, box.x, box.y, box.w, box.h);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.title, box.x + 14, box.y + 22);
  if (!o.done) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'center';
    ctx.fillText('not run yet', box.x + box.w / 2, box.y + box.h / 2);
    return;
  }
  pill(ctx, c, tempText(o.temp), box.x + box.w - 14, box.y + 22, {
    bg: tempCol(c, o.temp), size: 15, align: 'right',
  });
  const rows = [
    ['energy paid', unitText(o.paid), c.label],
    ['energy wasted', unitText(o.waste), o.waste > o.paid * 0.5 ? c.bad : c.warning],
    ['jobs done', String(o.jobs), c.label],
  ];
  rows.forEach((r, i) => {
    const y = box.y + 60 + i * 28;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.fillText(r[0], box.x + 14, y);
    ctx.fillStyle = r[2];
    ctx.font = font(c, 800, 18, true);
    ctx.textAlign = 'right';
    ctx.fillText(r[1], box.x + box.w - 14, y);
  });
}

// -- the model -------------------------------------------------------------------------

/**
 * The shop, running. reset() clears it; begin(currency, rate) opens a run of
 * one minute of shop time; step(d) advances d seconds of play and returns how
 * many jobs were paid for in that slice, so the scene can pay them out one by one.
 */
export class Shop {
  constructor(currency = 'coins', rate = 'normal') { this.reset(currency, rate); }

  reset(currency = 'coins', rate = 'normal') {
    this.currency = currency;
    this.rateId = rate;
    this.running = false;
    this.done = false;
    this.begun = false;
    this.jobs = 0;
    this.paid = 0;
    this.waste = 0;
    this.work = 0;
    this.temp = START_C;
    this.shopT = 0;
    this.frac = 0;
    this.float = TILL_FLOAT;
    this.hit = false;
    this.spin = 0;
    this.open = 0;
    return this;
  }

  get rate() { return rateById(this.rateId); }
  get ticket() { return TICKET[this.currency]; }
  /** Jobs this run will pay for: one minute at this rate. */
  get planned() { return this.rate.perMin; }
  /** What the whole run will cost, in coin-units. */
  get plannedPaid() { return this.planned * this.ticket.paid; }

  begin(currency = this.currency, rate = this.rateId) {
    this.reset(currency, rate);
    this.running = true;
    this.begun = true;
    return this;
  }

  /** Advance d seconds of play. Returns the number of jobs paid for in it. */
  step(d) {
    if (!this.running) return 0;
    const per = SHOP_S / this.rate.perMin;                 // shop seconds per job
    const before = this.jobs;
    this.shopT = Math.min(SHOP_S, this.shopT + d * (SHOP_S / RUN_S));
    this.frac = this.shopT / SHOP_S;
    const target = Math.min(this.planned, Math.floor(this.shopT / per + 1e-9));
    this._pay(target - this.jobs);
    this.spin += (this.jobs - before) * 1.5;
    if (this.jobs > before) this.open = 1;
    this._recalc();
    if (this.open > 0) this.open = Math.max(0, this.open - d * 2.6);
    if (this.shopT >= SHOP_S) { this.running = false; this.done = true; }
    return this.jobs - before;
  }

  /**
   * Finish the minute at once, with the jobs still to come paid for. A beat can
   * be reached before its run has played, and the card it needs must be there
   * anyway - every beat has to be right the first time it is seen.
   */
  settle() {
    if (this.done) return false;
    this._pay(this.planned - this.jobs);
    this.shopT = SHOP_S;
    this.frac = 1;
    this.running = false;
    this.done = true;
    this.open = 0;
    this._recalc();
    return true;
  }

  _pay(n) {
    const ticket = this.ticket;
    for (let i = 0; i < n; i++) {
      this.jobs += 1;
      this.paid += ticket.paid;
      this.waste += ticket.waste;
      this.work += ticket.work;
    }
    this.float = TILL_FLOAT;      // refilled as fast as the seed works
  }

  _recalc() {
    this.temp = Math.min(TEMP_MAX, START_C + this.waste * K_PER_UNIT);
    if (!this.hit && this.temp >= DENAT_C) this.hit = true;
  }

  /** The snapshot a run leaves on the card. */
  record() {
    return {
      done: true,
      paid: this.paid, waste: this.waste, jobs: this.jobs,
      work: this.work, temp: this.temp, hit: this.hit,
      kWork: this.paid > 0 ? this.work / this.paid : 0,
      kWaste: this.paid > 0 ? this.waste / this.paid : 0,
    };
  }
}

/** The seed's mood, from the shop's temperature. */
export function seedMood(temp) {
  return temp >= DENAT_C ? 'cooked' : temp >= 44 ? 'sweat' : 'ok';
}

// -- the fall-and-lift gauge (the explain scene) -------------------------------------

/**
 * The coupling gauge of s04: a glucose burn is a fall of ninety coin-units, and
 * a job in the seed is a lift of one. The column is drawn to scale, so the heat
 * above the one-unit line is what a whole fall costs a small lift. The break
 * beat fills thirty coin slots, which is CAUGHT - the thirty that come back out
 * of the ninety, not the ninety.
 */
export const GAUGE = {
  x0: 90, x1: 230, top: 118, bot: 420,      // the column: 90 coin-units tall
  lift: { x0: 252, x1: 296, y: 410 },        // the one-unit lift, the same scale
  note: { x: 160, y: 76, s: 1 },
  rope: { x: 240, y0: 74, pulley: 9 },
  job: { x: 274, y: 392 },
  slots: { x0: 350, y: 400, n: CAUGHT, pitch: 8, r: 4.5 },
  tube: { x: 620, y0: 140, y1: 300 },
  seed: { x: 58, y: 450, s: 1.1 },
  labY: 368,
};
/** Pixels per coin-unit on the column, and the y of the one-unit line. */
export const UNIT_PX = (GAUGE.bot - GAUGE.top) / NOTE_COINS;
/**
 * One coin of ninety would be a third of a pixel a unit, so the one-unit lift is
 * drawn with a floor of seven pixels. It is the smallest mark on the canvas and
 * it has to read as a lift the learner can point at; every other measure on the
 * column is exact.
 */
export const LIFT_PX = Math.max(UNIT_PX, 7);
export const LIFT_Y = GAUGE.bot - LIFT_PX;

/** The column: o = { heat 0..90 units, work units, burn 0..1, t } */
export function drawGauge(ctx, c, o) {
  const g = GAUGE;
  const heatUnits = Math.max(0, Math.min(NOTE_COINS, o.heat ?? 0));
  const heatPx = heatUnits * UNIT_PX;
  // the flame colour arrives once most of the fall has missed the job
  const hot = (o.heat ?? 0) > NOTE_COINS * 0.66;
  // the well, ticked every ten coin-units so the empty part still reads as a measure
  rr(ctx, g.x0, g.top, g.x1 - g.x0, g.bot - g.top, 12);
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.45);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = alpha(c.stroke, 0.55);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let u = 10; u < NOTE_COINS; u += 10) {
    const y = g.bot - u * UNIT_PX;
    ctx.moveTo(g.x0 + 12, y);
    ctx.lineTo(g.x1 - 12, y);
  }
  ctx.stroke();
  // the heat, filling from the bottom of the column
  if (heatPx > 1) {
    const col = hot ? c.flame : c.warning;
    const y = g.bot - heatPx;
    rr(ctx, g.x0 + 7, y, g.x1 - g.x0 - 14, heatPx, 8);
    ctx.fillStyle = mix(col, c.bgSurface, 0.25);
    ctx.fill();
    ctx.save();
    rr(ctx, g.x0 + 7, y, g.x1 - g.x0 - 14, heatPx, 8);
    ctx.clip();
    // the bands are strokes, never thin fillRects: a filled strip reads as the
    // container of any chip that lands on it
    ctx.strokeStyle = alpha(lighten(col, 0.4), 0.45);
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let k = 0; k < 9; k++) {
      const sy = y + 14 + k * 34;
      ctx.moveTo(g.x0 + 7, sy);
      ctx.lineTo(g.x1 - 7, sy);
    }
    ctx.stroke();
    ctx.restore();
  }
  // the one unit that reaches the job
  rr(ctx, g.x0 + 7, LIFT_Y, g.x1 - g.x0 - 14, LIFT_PX, 5);
  ctx.fillStyle = c.good;
  ctx.fill();
  // the one-unit line, across the column and out to the lift
  ctx.save();
  ctx.strokeStyle = alpha(c.good, 0.85);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(g.x0 - 12, LIFT_Y);
  ctx.lineTo(g.lift.x1 + 14, LIFT_Y);
  ctx.stroke();
  ctx.restore();
  // the lift itself: the same one unit, on the same scale
  rr(ctx, g.lift.x0, g.lift.y, g.lift.x1 - g.lift.x0, LIFT_PX, 4);
  ctx.fillStyle = darken(c.good, 0.3);
  ctx.fill();
  rr(ctx, g.lift.x0, g.lift.y - 3, g.lift.x1 - g.lift.x0, LIFT_PX, 4);
  ctx.fillStyle = c.good;
  ctx.fill();
}

/**
 * Heat coming off the column: wavy rising lines, spread up its length, so a
 * column of heat looks like heat and not like a bar of chocolate.
 */
export function drawGaugeHeat(ctx, c, t, top = LIFT_Y, n = 4) {
  const g = GAUGE;
  for (let i = 0; i < n; i++) {
    const x = g.x0 + 24 + i * ((g.x1 - g.x0 - 48) / (n - 1));
    drawStink(ctx, x, top, t + i * 0.37, c.flame, 0.55);
  }
}

/** The coupling: the fall's top joined to the lift's top over one pulley. */
export function drawCoupling(ctx, c, o = {}) {
  const g = GAUGE;
  const x = g.rope.x;
  ctx.save();
  ctx.strokeStyle = alpha(c.warning, 0.9);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(g.x1 - 4, g.note.y - 6);
  ctx.lineTo(x, g.rope.y0);
  ctx.lineTo(x, LIFT_Y - 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, g.rope.y0, g.rope.pulley, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, g.rope.y0 - 1.5, g.rope.pulley - 2, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 2, g.rope.y0 - 4, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.warning, 0.6);
  ctx.fill();
  ctx.restore();
}

/** One slot per job: thirty of them, empty until a coin lands in it. */
export function drawCoinRow(ctx, c, filled, o = {}) {
  const s = GAUGE.slots;
  for (let i = 0; i < s.n; i++) {
    const x = s.x0 + s.pitch / 2 + i * s.pitch;
    if (i < filled) drawCoin(ctx, c, x, s.y, s.r, false);
    else {
      ctx.beginPath();
      ctx.arc(x, s.y, s.r, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.stroke, 0.9);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}
