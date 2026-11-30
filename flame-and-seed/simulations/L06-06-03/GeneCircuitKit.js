/**
 * GeneCircuitKit - the shared model and the shared drawing for L06-06-03
 * "Only when needed": the lac switch with a second input. Not a scene: no
 * scene class, no prose from the slides.
 *
 * The one idea: yesterday's operon had one input (is lactose here?). This
 * lesson adds the other (is glucose scarce?). Two shaped proteins, each bent
 * by one small molecule, decide together whether the copyist gets to work.
 *
 *   repressor (from L06-06-02)  grips the operator while no lactose is here.
 *                               Lactose fits its second pocket, bends it off.
 *   helper = CRP                grips the site just before the promoter only
 *                               when cAMP is bound to its second pocket, and
 *                               cAMP rises when glucose is scarce.
 *
 * The picture is the cell the last lessons drew, in a broth, with the operon
 * blown up beside it. Reused rather than redrawn (the same world, the same
 * props):
 *   L06-02-02/TranscribeKit.js  - drawCopyist (the little cart with a lamp and
 *                                 a face) and drawBaseToken, drawEmptyToken.
 *   L06-02-04/MessageBudgetKit.js - drawCoin, levelBar, caption, drawMark, and
 *                                 the coin and bar vocabulary the cost ledger
 *                                 of the course already uses.
 *   shared/StoryKit.js          - the chips, the wall, the shelf, the maths.
 *
 * Numbers (this scene's own; every one is logged in GENERATION-LOG.md):
 *   a meal is 6 cell hours, a day is 4 meals = 24 h. A plate of glucose holds
 *     9.6 units, exactly 6 h of eating; a plate of lactose holds 9.0, a little
 *     over 6 h of digestion at full rate;
 *   glucose goes in and is used at 1.6 units an hour with no cutter at all -
 *     it needs no enzyme, which is the whole reason glucose is the first choice;
 *   lactose is cut by enzyme: 1.4 units an hour at full rate, so the helper
 *     cannot make lactose a better food than glucose, only a usable one;
 *   the copyist's rate: 0 with the repressor on ("nothing"), 0.10 with the
 *     repressor off and the helper idle ("a trickle"), 1.00 with the helper
 *     gripping ("full speed"). Those three words are the slide's own;
 *   with the helper REMOVED, the gene is on whenever lactose is here: 0.55,
 *     a rate of its own, which is Kabir's world and not the real one (a cell
 *     with no CRP keeps only basal transcription, so 0.55 is generous);
 *   enzyme: 1.4 units an hour at full rate, half of it gone in about 1.4 h;
 *   coins: 42 for a day, 0.5 per unit of enzyme, 0.45 per unit of food turned
 *     into cell, and 0.4 an hour just staying alive. A cell that runs out of
 *     coins can make nothing at all and the day stops there - the same rule
 *     the VI.2 lesson used;
 *   coins wasted = what those cutters cost (made x COIN_COST) while there is
 *     glucose in the broth, because then there is nothing for them to cut. So
 *     the row on the cards is in coins, like the till it is read against.
 *
 * Two honest simplifications, one of them said out loud on the slide that owns
 * it: the helper's rate without it (0.55) is Kabir's broken world, not a real
 * mutant, and a day runs in 12 s.
 */
import {
  W, H, mix, alpha, darken, lighten, font, rr, ellipse, blob, pill, drawCard, sparkle, outBack,
} from '../shared/StoryKit.js';
import { drawCopyist } from '../L06-02-02/TranscribeKit.js';
import { drawCoin, levelBar, caption, drawMark } from '../L06-02-04/MessageBudgetKit.js';

export { drawCoin, levelBar, caption, drawMark, drawCopyist };

// Glyphs as code points, so this file stays ASCII whatever writes it.
export const DOT = String.fromCharCode(183);
export const ARROW = String.fromCharCode(8594);
export const UP = String.fromCharCode(8593);
export const TIMES = String.fromCharCode(215);
export const CHECK = String.fromCharCode(10003);
export const CROSS = String.fromCharCode(10007);

// -- The numbers -------------------------------------------------------------------

export const MEAL_H = 6;                 // cell hours in one meal
export const MEALS = 4;                  // meals in a day
export const DAY_H = MEAL_H * MEALS;     // 24 cell hours
export const GLU_RATE = 1.6;             // units of glucose an hour, no cutter
export const LAC_K = 2.0;                // units of lactose an hour, per unit of enzyme
export const ENZ_RATE = 1.4;             // enzyme units an hour at rate 1
export const ENZ_DECAY = 0.5;            // fraction of the enzyme pool lost an hour
export const COIN_COST = 0.5;            // coins per unit of enzyme
export const COIN_FOOD = 0.45;           // coins per unit of food turned into cell
export const MAINT = 0.4;                // coins an hour, staying alive
export const COINS0 = 42;                // coins for a day
export const GLU_PLATE = 9.6;            // units on a plate carrying glucose
export const LAC_UNIT = 1.6;             // units of milk sugar offered per cell hour of meal
export const R_BLOCK = 0;                // repressor on the operator
export const R_BASE = 0.10;              // repressor off, helper idle: a trickle
export const R_FULL = 1.0;               // repressor off, helper gripping
export const R_SOLO = 0.55;              // no helper: on whenever lactose is here
export const CAMP_UP = 1.1;              // cAMP rises: 1/e in 0.9 h
export const CAMP_DOWN = 6.0;            // cAMP falls: 1/e in 0.17 h

/** Full scale of each bar, so the numbers sit on a picture. */
export const BAR_CELL = 44;
export const BAR_WASTE = 4;                 // coins, not enzyme units
export const BAR_COINS = COINS0;

/** The three rates, in cell hours, for a diet and a set of proteins. */
export function rateFor(o) {
  if (!o.lac) return R_BLOCK;                          // nobody home
  if (!o.helper) return R_SOLO;                       // one input only
  return R_BASE + (R_FULL - R_BASE) * o.camp;         // two inputs
}

/** The word the slide uses for a rate. */
export function rateWord(r) {
  if (r <= 0.001) return 'nothing';
  if (r < 0.5) return 'a trickle';
  if (r < 0.9) return 'on';
  return 'full speed';
}

/**
 * A plate: what is in the broth for a meal of `hours` cell hours. A pot of
 * glucose is always 9.6 units, so it is used up in about 6 h whatever the
 * meal's length - that is what makes the bacterium switch. Milk sugar is
 * offered at 1.6 units a cell hour, more than any cell can cut in that time,
 * so the cutters are always the limit and never the plate.
 */
export function plate(kind, hours = MEAL_H) {
  const k = PLATES[kind] ?? PLATES.none;
  return {
    kind, glu: k.glu, lac: k.lac, label: k.label, short: k.short,
    gluU: k.glu ? GLU_PLATE : 0, lacU: k.lac ? LAC_UNIT * hours : 0,
  };
}
export const PLATES = {
  glu: { glu: true, lac: false, label: 'glucose', short: 'glu' },
  lac: { glu: false, lac: true, label: 'milk sugar', short: 'lac' },
  both: { glu: true, lac: true, label: 'both sugars', short: 'both' },
  none: { glu: false, lac: false, label: 'nothing', short: 'none' },
};
export const PLATE_KINDS = ['both', 'glu', 'lac', 'none'];

// -- The model ---------------------------------------------------------------------

/**
 * One cell on a day of meals. step(d) advances it by d screen seconds; it
 * returns the name of an event when something worth logging has just happened
 * ('meal', 'gluGone', 'broke', 'done').
 *
 * meals: an array of plate kinds, one per meal (4 for a day, 1 for a single
 *        continuous broth). helper: is the helper in the cell? A cell without
 *        it runs on one input.
 */
export class Day {
  constructor(o = {}) {
    this.helper = o.helper !== false;
    this.meals = (o.meals ?? ['both', 'both', 'both', 'both']).slice();
    this.hps = o.hps ?? (DAY_H / 12);          // a day in 12 s
    this.reset();
  }

  setMeals(list) { this.meals = list.slice(); this.reset(); return this; }
  setHelper(on) { this.helper = !!on; this.reset(); return this; }

  reset() {
    this.tH = 0;                 // cell hours into the day
    this.meal = 0;               // which meal is on the clock
    this.glu = 0; this.lac = 0;  // what is in the broth right now
    this.enzyme = 0;
    this.camp = 0;
    this.rate = 0;
    this.made = 0;               // enzyme made so far
    this.waste = 0;              // coins spent on cutters with nothing to cut
    this.cell = 0;               // growth
    this.coins = COINS0;
    this.spent = 0;
    this.broke = false;
    this.state = 'rest';         // rest | run | done
    this.events = [];
    this.gluGone = false;
    this._plate();
    this.rate = rateFor({ lac: this.lacHere, helper: this.helper, camp: this.camp });
    return this;
  }

  run() { if (this.state === 'done') this.reset(); this.state = 'run'; this.events = []; return this; }
  get busy() { return this.state === 'run'; }
  get done() { return this.state === 'done'; }
  /** The plate on the clock, sized for the meal. */
  get plateNow() { return plate(this.meals[Math.min(this.meal, this.meals.length - 1)], this.mealHours); }
  /** Cell hours in one meal of this day. */
  get mealHours() { return DAY_H / this.meals.length; }
  /** 0..1 through the meal on the clock. */
  get mealU() {
    const per = this.mealHours;
    return Math.max(0, Math.min(1, (this.tH - this.meal * per) / per));
  }
  /** Cell hours left in the day. */
  get hoursLeft() { return Math.max(0, DAY_H - this.tH); }
  /** A clock chip for the run. */
  get clockChip() {
    const h = Math.floor(this.tH);
    const meal = this.meals.length > 1 ? `  ${DOT}  meal ${Math.min(this.meal + 1, this.meals.length)}` : '';
    return `hour ${h} of ${DAY_H}${meal}`;
  }

  _plate() {
    const p = this.plateNow;
    this.glu = p.gluU;
    this.lac = p.lacU;
    this.lacHere = p.lac;
  }

  /** Advance by d screen seconds; pushes event names into this.events. */
  step(d) {
    this.events = [];
    if (this.state !== 'run') return this.events;
    const h = d * this.hps;
    this.tH += h;
    const per = DAY_H / this.meals.length;
    if (this.meal * per + per <= this.tH && this.meal < this.meals.length - 1) {
      this.meal += 1;
      this._plate();
      this.events.push('meal');
    }
    // cAMP follows the glucose: scarce glucose, plenty of messenger
    const tgt = this.glu > 0 ? 0 : 1;
    const k = tgt > this.camp ? CAMP_UP : CAMP_DOWN;
    this.camp += (tgt - this.camp) * (1 - Math.exp(-k * h));

    // the copyist's rate this moment
    this.rate = rateFor({ lac: this.lacHere, helper: this.helper, camp: this.camp });

    // Cutters made, and the ones with nothing to cut: while there is glucose in
    // the broth the cell has an easier food, so the cutters it makes in that
    // window are made and lost - the coins never reach anything. Waste is
    // counted in coins, the same unit as the till it is read against.
    let made = 0;
    if (!this.broke) {
      made = this.rate * ENZ_RATE * h;
      this.made += made;
      this.spendCoins(made * COIN_COST);
      if (this.glu > 0) this.waste += made * COIN_COST;
      else this.enzyme += made;
    }
    this.enzyme = Math.max(0, this.enzyme - this.enzyme * ENZ_DECAY * h);

    // eating: glucose needs no cutter, milk sugar is cut by the pool
    let dG = 0, dL = 0;
    if (!this.broke) {
      dG = Math.min(this.glu, GLU_RATE * h);
      this.glu -= dG;
      if (dG > 0 && !this.gluGone && this.glu <= 0.001) { this.gluGone = true; this.events.push('gluGone'); }
      dL = Math.min(this.lac, this.enzyme * LAC_K * h);
      this.lac -= dL;
      this.enzyme = Math.max(0, this.enzyme - dL / LAC_K);   // the cutters doing the cutting
    }
    const food = dG + dL;
    this.cell += food;
    if (!this.broke) this.spendCoins(food * COIN_FOOD + MAINT * h);

    if (this.coins <= 0) {
      this.coins = 0;
      this.broke = true;
      this.events.push('broke');
    }
    if (this.tH >= DAY_H) {
      this.tH = DAY_H;
      this.state = 'done';
      this.events.push('done');
    }
    return this.events;
  }

  spendCoins(n) {
    this.coins -= n;
    this.spent += n;
  }

  /** One line for the record card: the run in five short words. Waste in coins. */
  summary() {
    return `growth ${this.cell.toFixed(0)} ${DOT} wasted ${this.waste.toFixed(1)}`;
  }
}

/** The same numbers, computed without drawing, for a quick comparison. */
export function runDay(meals, helper, hps = DAY_H / 12) {
  const d = new Day({ meals, helper, hps });
  d.run();
  let guard = 0;
  while (d.state === 'run' && guard++ < 20000) d.step(1 / 60);
  return { cell: d.cell, waste: d.waste, coins: d.coins, made: d.made, broke: d.broke, rate: d.rate, camp: d.camp };
}

// -- Where everything sits, in the 680 x 520 design space --------------------------

export const LA = {
  head: 28,
  shelf: 242,
  operon: { x: 16, y: 52, w: 648, h: 196 },
  broth: { x: 16, y: 258, w: 300, h: 246 },
  cell: { x: 158, y: 368, rx: 94, ry: 82 },
  cellDay: { x: 158, y: 330, rx: 82, ry: 56 },
  read: { x: 332, y: 258, w: 332, h: 140 },
  log: { x: 332, y: 410, w: 332, h: 94 },
  plateRow: { x: 32, y: 410, w: 60, h: 52, gap: 8, n: 4 },
  wantGrowth: 36,
  wantWaste: 0.4,                           // coins
};

/** The letters of one message: the first ten of the copy the copyist makes. */
export const MSG_LETTERS = 'AUGCAUGCA';
export const MSG_STEP = 26;

/** The tape inside the operon card: five marks from left to right. */
export const OP = {
  y: 150,                 // the tape's own line
  crp: 78,                // the helper's site, just before the promoter
  prom: 168,              // the promoter
  oper: 246,              // the repressor's site
  geneX: [312, 398, 484], // three genes in a row
  geneW: 66,
  x0: 40, x1: 640,
  copyR: 21,
  copyLane: 96,           // where the copyist rides
  protLane: 106,          // where the two proteins wait, above the tape
};

// -- The broth, the cell, and what is in them --------------------------------------

/** A panel of broth: a card, a liquid fill, and a few drifting specks. */
export function drawBrothPanel(ctx, c, box, t, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const pad = 8;
  ctx.save();
  rr(ctx, box.x + pad, box.y + pad, box.w - pad * 2, box.h - pad * 2, 9);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.10);
  ctx.fill();
  ctx.clip();
  ellipse(ctx, box.x + box.w * 0.3, box.y + box.h * 0.24, box.w * 0.6, box.h * 0.5, 0.3);
  ctx.fillStyle = alpha(c.glass, 0.05);
  ctx.fill();
  if (!o.still) {
    for (let i = 0; i < 9; i++) {
      const ph = i * 1.7;
      const x = box.x + 16 + ((i * 97) % (box.w - 32));
      const y = box.y + 20 + ((i * 53) % (box.h - 40)) + Math.sin(t * 0.5 + ph) * 5;
      ctx.beginPath();
      ctx.arc(x, y, 2.4 + (i % 3) * 0.8, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.glass, 0.18);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** A sugar: glucose one warm lump, milk sugar two linked halves in a ring. */
export function drawSugar(ctx, c, x, y, r, kind, t, o = {}) {
  if (kind === 'camp') { drawCamp(ctx, c, x, y, r, t, o); return; }
  const glu = kind === 'glu';
  const col = glu ? c.broth : c.s4;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.pop != null && o.pop < 1) {
    const k = 0.5 + 0.5 * o.pop;
    ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y);
  }
  if (glu) {
    ctx.beginPath(); ctx.arc(x, y + r * 0.16, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35); ctx.fill();
    blob(ctx, x, y, r, r * 0.92, 6, 0.09, t * 1.4 + x);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.18, -0.5);
    ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(x, y + r * 0.14, r * 1.06, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.32); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r * 1.02, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, col, 0.25); ctx.fill();
    for (const s of [-1, 1]) {
      blob(ctx, x + s * r * 0.68, y - r * 0.12, r * 0.36, r * 0.34, 5, 0.1, t * 1.6 + s + x);
      ctx.fillStyle = darken(col, 0.28); ctx.fill();
      blob(ctx, x + s * r * 0.68, y - r * 0.2, r * 0.34, r * 0.32, 5, 0.1, t * 1.6 + s + x);
      ctx.fillStyle = lighten(col, 0.18); ctx.fill();
    }
    ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.26, r * 0.15, -0.5);
    ctx.fillStyle = alpha(lighten(col, 0.6), 0.9); ctx.fill();
  }
  if (o.face) {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.26, y - r * 0.06, r * 0.1, r * 0.13);
      ctx.fillStyle = darken(col, 0.72); ctx.fill();
    }
  }
  ctx.restore();
}

/** A plate of broth, seen from above: a dish, its rim, and what is in it. */
export function drawDish(ctx, c, x, y, w, h, kind, t, o = {}) {
  const p = plate(kind, MEAL_H);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ellipse(ctx, x + w / 2, y + h / 2 + 4, w / 2, h / 2, 0);
  ctx.fillStyle = darken(c.bgDeep, 0.3); ctx.fill();
  ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2, 0);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.34); ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = mix(c.bgSurface, c.label, 0.42);
  ctx.stroke();
  ellipse(ctx, x + w / 2, y + h / 2, w / 2 - 7, h / 2 - 7, 0);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.12 + (p.lac ? 0.08 : 0));
  ctx.fill();
  // what is in it: glucose lumps on the left, milk sugar rings on the right
  if (p.glu) {
    for (let i = 0; i < 3; i++) {
      const a = 0.6 + i * 0.5;
      drawSugar(ctx, c, x + w * 0.3 + Math.cos(a + 0.4) * w * 0.1, y + h * 0.5 + Math.sin(a) * h * 0.16, Math.min(11, h * 0.17), 'glu', t, { alpha: 0.95 });
    }
  }
  if (p.lac) {
    for (let i = 0; i < 2; i++) {
      const a = 2.2 + i * 0.9;
      drawSugar(ctx, c, x + w * 0.7 + Math.cos(a) * w * 0.08, y + h * 0.5 + Math.sin(a) * h * 0.15, Math.min(10, h * 0.16), 'lac', t, { alpha: 0.95 });
    }
  }
  ellipse(ctx, x + w * 0.38, y + h * 0.3, w * 0.16, h * 0.09, -0.3);
  ctx.fillStyle = alpha(c.label, 0.12); ctx.fill();
  ctx.restore();
}

/** The cell's own pile of coins, emptying as it spends them. */
export function coinPile(ctx, c, x, y, coins, o = {}) {
  const r = o.r ?? 8;
  const rows = 5, per = 3;
  const n = Math.max(0, Math.min(rows * per, Math.round((coins / COINS0) * rows * per)));
  for (let i = 0; i < rows * per; i++) {
    const row = Math.floor(i / per), col = i % per;
    drawCoin(ctx, c, x + (col - 1) * (r * 2.2), y - row * (r * 1.05), r, i >= n);
  }
  return n;
}

/** One cutter: two blades, a body, and a face that chews while it works. */
export function drawCutter(ctx, c, x, y, s, work, t) {
  const col = c.s4;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const open = 0.25 + 0.75 * (work ? Math.abs(Math.sin(t * 7 + x)) : 0.1);
  for (const sg of [-1, 1]) {
    ctx.save();
    ctx.translate(sg * 3, 5);
    ctx.rotate(sg * open);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(sg * 3, 11); ctx.lineTo(sg * 9, 9);
    ctx.closePath();
    ctx.fillStyle = darken(mix(c.s7, c.bgDeep, 0.1), 0.2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(sg * 3, 10); ctx.lineTo(sg * 8, 8.4);
    ctx.closePath();
    ctx.fillStyle = mix(c.s7, c.bgDeep, 0.05); ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 3, 13, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  blob(ctx, 0, 0, 13, 12, 7, 0.06, t * 2.6 + x);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, -4.6, -4.6, 4, 2.4, -0.5);
  ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  for (const sg of [-1, 1]) {
    ellipse(ctx, sg * 4.8, -2.2, 2.9, 3.3);
    ctx.fillStyle = lighten(col, 0.86); ctx.fill();
    ellipse(ctx, sg * 4.8 + 0.6, -1.9, 1.5, 1.8);
    ctx.fillStyle = darken(col, 0.75); ctx.fill();
  }
  ctx.restore();
}

/**
 * The bacterium: a big round cell in the broth, with a wall, a face that shows
 * how the day is going, the cutters it has made, and its own pile of coins.
 * o: { mood: 'good'|'bad'|'flat', cutters: [{born}], coins, rx, ry, grow, t, face }
 */
export function drawBacterium(ctx, c, x, y, rx, ry, t, o = {}) {
  const k = 1 + Math.min(1, o.grow ?? 0) * 0.3;   // growth shows as a bigger cell
  const RX = rx * k, RY = ry * k;
  const mood = o.mood ?? 'flat';
  ctx.save();
  // cushion, body, wall
  blob(ctx, x, y + 6, RX, RY, 9, 0.02, t * 0.3);
  ctx.fillStyle = alpha(c.bgDeep, 0.5); ctx.fill();
  blob(ctx, x, y, RX, RY, 9, 0.02, t * 0.3);
  ctx.fillStyle = mix(c.bgSurface, c.s3, 0.24); ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = mix(c.s3, c.bgSurface, 0.1);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = alpha(lighten(c.s3, 0.5), 0.5);
  ctx.stroke();
  ellipse(ctx, x - RX * 0.36, y - RY * 0.44, RX * 0.3, RY * 0.16, -0.45);
  ctx.fillStyle = alpha(c.label, 0.16); ctx.fill();

  // the cutters it has made, idle ones stacking up
  const n = o.cutters?.length ?? 0;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.15 + i * 0.175);          // an arc low across the cell
    const rad = Math.min(RX, RY) * 0.6;
    const cx = x + Math.cos(a) * rad;
    const cy = y + Math.sin(a) * rad * 0.72 + RY * 0.1;
    const born = o.cutters[i].born;
    const pop = born == null ? 1 : Math.max(0, Math.min(1, (t - born) / 0.4));
    if (pop <= 0) continue;
    const idle = o.cutters[i].work ? 1 : 0;
    ctx.save();
    if (pop < 1) { const s = 0.4 + 0.6 * pop; ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy); }
    drawCutter(ctx, c, cx, cy, Math.min(0.8, 0.5 + pop * 0.3), idle, t);
    ctx.restore();
  }
  // the coin pile, at the cell's own corner
  if (o.coins != null) {
    coinPile(ctx, c, x - RX * 0.66, y + RY * 0.06, o.coins, { r: 7 });
    pill(ctx, c, `coins ${Math.round(o.coins)}`, x - RX * 0.5, y + RY * 0.62, { bg: mix(c.warning, c.wood, 0.3), size: 14 });
  }
  // the face
  if (o.face !== false) {
    const fy = y - RY * 0.16, fx = x + RX * 0.34;
    const blink = Math.sin(t * 1.1 + 1.3) > 0.965 ? 0.16 : 1;
    for (const s of [-1, 1]) {
      ellipse(ctx, fx + s * RX * 0.19, fy, RX * 0.1, RX * 0.12 * blink);
      ctx.fillStyle = lighten(c.bgSurface, 0.9); ctx.fill();
      ellipse(ctx, fx + s * RX * 0.19 + RX * 0.03, fy + RX * 0.015, RX * 0.052, RX * 0.062 * blink);
      ctx.fillStyle = darken(c.s3, 0.66); ctx.fill();
    }
    ctx.save();
    ctx.strokeStyle = darken(c.s3, 0.58); ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'good') ctx.arc(fx, fy + RX * 0.13, RX * 0.16, 0.1 * Math.PI, 0.9 * Math.PI);
    else if (mood === 'bad') ctx.arc(fx, fy + RX * 0.3, RX * 0.16, 1.15 * Math.PI, 1.85 * Math.PI);
    else { ctx.moveTo(fx - RX * 0.09, fy + RX * 0.2); ctx.lineTo(fx + RX * 0.09, fy + RX * 0.2); }
    ctx.stroke();
    ctx.restore();
    for (const s of [-1, 1]) {
      ellipse(ctx, fx + s * RX * 0.3, fy + RX * 0.2, RX * 0.1, RX * 0.06);
      ctx.fillStyle = alpha(c.s6, 0.35); ctx.fill();
    }
  }
  ctx.restore();
  return { x, y, rx: RX, ry: RY };
}

// -- The two shaped proteins ---------------------------------------------------------

/**
 * A two-pocket protein, drawn as a fold: two arms on a hinge, with a pocket at
 * the end of each. A small molecule fitting one pocket bends the fold shut
 * (allostery), which is the whole trick of this lesson.
 *
 * o: {
 *   col     body colour
 *   bound   0..1 how far the fold is bent (1 = shut on its signal)
 *   token   null | 'lac' | 'camp' - the small molecule in the first pocket
 *   lit     null | 'second' - light the second pocket (the one that bends it)
 *   mood    'flat' | 'good' | 'bad'
 *   on      true when it is gripping the DNA
 *   grip    0..1 how deep it grips
 * }
 */
export function drawProt(ctx, c, x, y, s, t, o = {}) {
  const col = o.col ?? c.s5;
  const b = Math.max(0, Math.min(1, o.bound ?? 0));
  const half = (0.98 - 0.5 * b) * (o.spread ?? 1);     // the angle of each arm
  const L = 24 * s, Wd = 15 * s;
  const hx = x, hy = y + 9 * s;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the arms, cushion then fill then highlight
  for (const sg of [-1, 1]) {
    const ax = hx + sg * Math.sin(half) * L;
    const ay = hy - Math.cos(half) * L;
    const nx = sg * Math.cos(half), ny = Math.sin(half);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(hx - sg * Wd * 0.5 * nx, hy + sg * Wd * 0.5 * ny + 3.5);
    ctx.lineTo(ax + Wd * 0.6 * nx, ay - Wd * 0.6 * ny + 3.5);
    ctx.lineTo(ax - Wd * 0.6 * nx, ay + Wd * 0.6 * ny + 3.5);
    ctx.lineTo(hx + sg * Wd * 0.5 * nx, hy - sg * Wd * 0.5 * ny + 3.5);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.38); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - sg * Wd * 0.5 * nx, hy + sg * Wd * 0.5 * ny);
    ctx.lineTo(ax + Wd * 0.6 * nx, ay - Wd * 0.6 * ny);
    ctx.lineTo(ax - Wd * 0.6 * nx, ay + Wd * 0.6 * ny);
    ctx.lineTo(hx + sg * Wd * 0.5 * nx, hy - sg * Wd * 0.5 * ny);
    ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
    ctx.beginPath();
    ctx.ellipse(hx + (ax - hx) * 0.45 - sg * 2.2, hy + (ay - hy) * 0.45, Wd * 0.28, Wd * 0.5, sg * half, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.5); ctx.fill();
    ctx.restore();
    // the pocket at the end of the arm: a shallow dent, or a token sitting in it
    const bound = (o.token && sg < 0) || (o.token2 && sg > 0);
    ctx.beginPath(); ctx.arc(ax, ay + 1.5, Wd * (bound ? 0.66 : 0.44), 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.45); ctx.fill();
    ctx.beginPath(); ctx.arc(ax, ay, Wd * (bound ? 0.62 : 0.4), 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, darken(col, 0.5), bound ? 0.4 : 0.7); ctx.fill();
    if (o.token && sg < 0) drawSugar(ctx, c, ax, ay, Wd * 0.55, o.token === 'lac' ? 'lac' : 'camp', t);
    if (o.token2 && sg > 0) drawSugar(ctx, c, ax, ay, Wd * 0.55, o.token2 === 'lac' ? 'lac' : 'camp', t);
    if (o.lit === 'first' && sg < 0) pocketRing(ctx, c, ax, ay, Wd * 0.8, c.s2);
    if (o.lit === 'second' && sg > 0) pocketRing(ctx, c, ax, ay, Wd * 0.8, c.s2);
  }
  // the foot that grips the DNA, when it is gripping
  if (o.on) {
    ctx.save();
    rr(ctx, hx - 15 * s, hy - 1 * s, 30 * s, 11 * s, 4 * s);
    ctx.fillStyle = darken(col, 0.45); ctx.fill();
    rr(ctx, hx - 15 * s, hy - 4 * s, 30 * s, 11 * s, 4 * s);
    ctx.fillStyle = lighten(col, 0.2); ctx.fill();
    ctx.restore();
  }
  // the hinge, with the face
  ctx.beginPath(); ctx.arc(hx, hy + 2.5 * s, 12 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(hx, hy, 12 * s, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, hx - 4 * s, hy - 4.6 * s, 3.8 * s, 2.2 * s, -0.5);
  ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  for (const sg of [-1, 1]) {
    ellipse(ctx, hx + sg * 4.4 * s, hy - 0.6 * s, 2.4 * s, 2.8 * s);
    ctx.fillStyle = darken(col, 0.72); ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = darken(col, 0.55); ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath();
  if (o.mood === 'good') ctx.arc(hx, hy + 3.4 * s, 3.4 * s, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (o.mood === 'bad') ctx.arc(hx, hy + 7 * s, 3.4 * s, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(hx, hy + 5.4 * s, 2.8 * s, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  return { hx, hy, ax: hx - Math.sin(half) * L, ay: hy - Math.cos(half) * L };
}

/** A ring that marks the pocket a signal fits. */
function pocketRing(ctx, c, x, y, r, col) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** cAMP: the small messenger that rises when glucose is scarce. */
export function drawCamp(ctx, c, x, y, r, t, o = {}) {
  const col = c.s3;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.pop != null && o.pop < 1) { const k = 0.4 + 0.6 * o.pop; ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y); }
  ctx.beginPath(); ctx.arc(x, y + r * 0.16, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * 0.46, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, col, 0.3); ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.34, r * 0.26, r * 0.15, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.9); ctx.fill();
  ctx.restore();
}

// -- The switch itself ---------------------------------------------------------------

/**
 * The operon, big: the tape, the helper's site just before the promoter, the
 * promoter, the repressor's site, and the three genes in a row. The copyist
 * rides the promoter; the message grows to the right at the rate the two
 * proteins allow; each protein sits where it belongs, gripping or floating.
 *
 * st: {
 *   lac, glu, camp, helper, rate       what the cell can read right now
 *   repOn, crpOn                       where each protein is
 *   copyU  0..1 how far along the tape the copyist's message has got
 *   pop    -1 or 0..1 the pop-in of a chip
 *   labels true to draw the part names
 * }
 */
export function drawOperon(ctx, c, box, st, t) {
  const y = OP.y + (box.y - LA.operon.y);
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const yT = y - 22, yB = y + 22;
  const x0 = box.x + (OP.x0 - 16), x1 = box.x + (OP.x1 - 16);
  const at = (v) => box.x + (v - 16);
  // the lit slide the switch is lying on
  ctx.save();
  rr(ctx, box.x + 12, yT - 40, box.w - 24, (yB - yT) + 78, 12);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.13);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, box.x + box.w * 0.26, yT - 26, box.w * 0.4, 26, -0.2);
  ctx.fillStyle = alpha(c.glass, 0.05);
  ctx.fill();
  ctx.restore();

  // the tape: two rails and the rungs between them
  ctx.save();
  ctx.lineCap = 'round';
  for (const [yy, k] of [[yT, 0.28], [yB, 0.28]]) {
    ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy);
    ctx.strokeStyle = mix(c.bgSurface, c.s1, 0.55 - k);
    ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy);
    ctx.strokeStyle = mix(c.bgSurface, c.s1, 0.78 - k);
    ctx.lineWidth = 3; ctx.stroke();
  }
  for (let x = x0 + 8; x < x1; x += 15) {
    ctx.beginPath(); ctx.moveTo(x, yT + 2); ctx.lineTo(x, yB - 2);
    ctx.strokeStyle = alpha(mix(c.bgSurface, c.labelMuted, 0.55), 0.75);
    ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.restore();

  // the helper's site, just before the promoter
  const crpX = at(OP.crp);
  ctx.save();
  rr(ctx, crpX - 13, yT - 13, 26, (yB - yT) + 26, 8);
  ctx.fillStyle = mix(c.bgSurface, c.s6, st.crpOn ? 0.45 : 0.16);
  ctx.fill();
  ctx.strokeStyle = st.crpOn ? c.s6 : alpha(c.stroke, 0.7);
  ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();

  // the promoter: a wedge the copyist lands on
  const pX = at(OP.prom);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pX - 16, yT - 16); ctx.lineTo(pX + 10, yT - 4);
  ctx.lineTo(pX + 10, yB + 4); ctx.lineTo(pX - 16, yB + 16);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.warning, 0.42);
  ctx.fill();
  ctx.strokeStyle = alpha(c.warning, 0.9); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();

  // the repressor's site, just after the promoter
  const oX = at(OP.oper);
  ctx.save();
  rr(ctx, oX - 15, yT - 12, 30, (yB - yT) + 24, 8);
  ctx.fillStyle = mix(c.bgSurface, c.s5, st.repOn ? 0.42 : 0.14);
  ctx.fill();
  ctx.strokeStyle = st.repOn ? c.s5 : alpha(c.stroke, 0.7);
  ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();

  // the three genes, in a row
  for (let i = 0; i < 3; i++) {
    const gx = at(OP.geneX[i]);
    const lit = st.rate > 0.5;
    rr(ctx, gx - 3, yT - 10, OP.geneW, (yB - yT) + 20, 9);
    ctx.fillStyle = mix(c.bgSurface, c.s1, lit ? 0.3 : 0.15);
    ctx.fill();
    if (lit) {
      rr(ctx, gx - 3, yT - 10, OP.geneW, (yB - yT) + 20, 9);
      ctx.strokeStyle = alpha(lighten(c.s1, 0.4), 0.75);
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  // the message: a strip of letters, as far along the genes as the rate allows
  const mx0 = at(OP.geneX[0]) - 4;
  const room = (at(OP.geneX[2] + OP.geneW) - mx0 - 22) / MSG_STEP;
  const nMsg = Math.max(0, Math.min(MSG_LETTERS.length, Math.floor(st.copyU * room) + (st.copyU > 0.02 ? 1 : 0)));
  if (nMsg > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pX + 16, y); ctx.lineTo(mx0 - 6, y);
    ctx.strokeStyle = alpha(mix(c.bgSurface, c.s7, 0.8), 0.9);
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 5]);
    ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < nMsg; i++) {
    const mx = mx0 + i * MSG_STEP;
    rr(ctx, mx, y - 14, 22, 24, 7);
    ctx.fillStyle = mix(c.bgSurface, c.s2, 0.88);
    ctx.fill();
    rr(ctx, mx + 4, y - 11, 14, 5, 2.5);
    ctx.fillStyle = alpha(lighten(c.s2, 0.5), 0.7);
    ctx.fill();
    ctx.fillStyle = darken(c.s2, 0.8);
    ctx.font = font(c, 800, 16, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(MSG_LETTERS[i], mx + 11, y - 1);
  }

  // the copyist, on the promoter, working harder as the rate rises
  const work = Math.min(1, st.rate);
  const spin = work > 0.02 ? t * (2 + 7 * work) : t * 0.5;
  drawCopyist(ctx, c, pX, y - 46 - (work > 0.02 ? 0 : 3), OP.copyR, t, {
    col: c.s8,
    working: work, grip: st.repOn ? 0.15 : 0.85, spin, mood: st.repOn ? 'sad' : work > 0.5 ? 'happy' : 'flat',
  });

  // the two proteins
  const plY = y - 34;
  // the bin, on the beats where the helper is still waiting in it
  if (st.binned) {
    const bx = x1 - 22, by = y + 76;
    ctx.save();
    rr(ctx, bx - 32, by - 21, 64, 44, 11);
    ctx.fillStyle = mix(c.bgSurface, c.s6, 0.16);
    ctx.fill();
    ctx.strokeStyle = alpha(c.s6, 0.85); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    drawProt(ctx, c, bx, by - 3, 0.62, t, { col: c.s6, bound: 0, lit: 'first', mood: 'flat' });
    if (st.pop) pill(ctx, c, 'in the bin', bx, by - 44, { bg: c.s6, size: 14, ...st.pop });
  }
  const repX = st.repOn ? oX : oX + 32;
  const crpX2 = st.crpOn ? crpX : crpX + 42;
  const repBound = st.lac ? 1 : 0;
  const crpBound = st.camp;
  drawProt(ctx, c, repX, plY, 1.1, t, {
    col: c.s5, bound: repBound, token: st.lac ? 'lac' : null, lit: st.lac ? null : 'first',
    on: st.repOn, mood: st.repOn ? 'bad' : 'good',
  });
  if (st.helper !== false) {
    drawProt(ctx, c, crpX2, plY, 1.1, t, {
      col: c.s6, bound: crpBound, token2: crpBound > 0.5 ? 'camp' : null,
      lit: crpBound > 0.5 ? 'second' : 'first', on: st.crpOn, mood: st.crpOn ? 'good' : 'flat',
    });
  }
  if (st.labels !== false) {
    if (st.helper !== false) caption(ctx, c, 'helper', crpX2, plY - 38, 14, st.crpOn ? c.label : c.labelMuted, 'center');
    caption(ctx, c, 'repressor', repX, plY - 38, 14, st.repOn ? c.label : c.labelMuted, 'center');
    caption(ctx, c, 'three cutters', at(OP.geneX[1]), yB + 26, 14, c.labelMuted, 'center');
    caption(ctx, c, 'promoter', pX, yB + 26, 14, c.labelMuted, 'center');
  }
  return { y, yT, yB, x0, x1, pX, oX, crpX, at };
}

/** The rate, as a word on a chip, plus the little dial the number sits on. */
export function rateChip(ctx, c, rate, x, y, o = {}) {
  const word = rateWord(rate);
  const col = rate <= 0.001 ? c.bad : rate < 0.5 ? c.warning : c.good;
  return pill(ctx, c, `${word}  ${DOT}  ${Math.round(rate * 100)}%`, x, y, {
    bg: col, size: o.size ?? 15, scale: o.scale, alpha: o.alpha, display: o.display,
  });
}

// -- The diauxie curve ----------------------------------------------------------------

/**
 * The cell's size at every hour of a day, for the growth card: glucose first,
 * then the pause while the cutters are made, then milk sugar. The same model
 * the observe scene runs, sampled once an hour.
 */
export function growthCurve(meals = ['both'], helper = true) {
  const d = new Day({ meals, helper, hps: DAY_H / 12 });
  d.run();
  const out = [0];
  let nextHour = 1;
  let guard = 0;
  while (d.state === 'run' && guard++ < 20000) {
    d.step(1 / 60);
    if (d.tH >= nextHour) { out.push(d.cell); nextHour += 1; }
  }
  out.push(d.cell);
  return out;
}

/** The pause: the flattest hour after the glucose is gone, where nothing is cut yet. */
export function pauseAt(curve) {
  let worst = 1e9, at = 3;
  for (let i = 3; i < curve.length - 3; i++) {
    const v = curve[i + 1] - curve[i];
    if (v < worst) { worst = v; at = i; }
  }
  return at;
}

/**
 * The growth curve on a card: a filled shape with the cells' dots on it, and
 * the shoulder marked. o: { x, y, w, h, curve, want, label }
 */
export function drawGrowthCurve(ctx, c, o) {
  const cv = o.curve;
  const top = Math.max(...cv) * 1.08;
  const X = (i) => o.x + (i / (cv.length - 1)) * o.w;
  const Y = (v) => o.y + o.h - (v / top) * o.h;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(X(0), Y(0));
  for (let i = 1; i < cv.length; i++) ctx.lineTo(X(i), Y(cv[i]));
  ctx.lineTo(X(cv.length - 1), o.y + o.h);
  ctx.lineTo(X(0), o.y + o.h);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.s3, 0.3);
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < cv.length; i++) (i ? ctx.lineTo(X(i), Y(cv[i])) : ctx.moveTo(X(i), Y(cv[i])));
  ctx.strokeStyle = c.s3;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < cv.length; i += 3) {
    ctx.beginPath();
    ctx.arc(X(i), Y(cv[i]), 3.2, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.s3, 0.7);
    ctx.fill();
  }
  if (o.mark != null) {
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(X(o.mark), o.y - 4);
    ctx.lineTo(X(o.mark), o.y + o.h + 4);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
}
