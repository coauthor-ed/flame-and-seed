/**
 * SabotageKit - the shared model and the shared drawing for L06-06-05
 * "All genes on": the lesson's two sabotages, the models behind them, and the
 * props they need. Not a scene: no scene class, no prose from the slides.
 *
 * The two sabotages, and the one rule they are both about:
 *
 *   1. every switch on. The cell copies its whole tape at once, spends every
 *      coin it has, and the acid cutters it made for the acid bag start on
 *      the cell's own wall. Bankruptcy, then chaos.
 *   2. a repressor whose second pocket is plated over. Nothing can ever fit
 *      it, so the switch can never flip: the gene is intact, and the cell
 *      starves in a bath full of food.
 *
 * Reused rather than redrawn, so the picture is the same world the learner has
 * been looking at since Book VI.4:
 *   L06-06-04/SwitchKit.js      - the genome map yesterday's lesson built: the
 *                                 seven regions, the till of 42 coins, the
 *                                 factors, the copyist, the coins and bars.
 *   L06-06-02/LacKit.js         - the lac switch: the tape, the two-pocket
 *                                 repressor and its plated second pocket, the
 *                                 bath, lactose, the message, LacRun.
 *   L06-06-03/GeneCircuitKit.js - the bacterium with its face and its cutters,
 *                                 the broth panel, the sugar shapes.
 *   shared/StoryKit.js          - chips, the wall, the maths.
 *
 * Numbers (this scene's own; every one is logged):
 *   The till is 42 coins: the coin comes from Book IV.6, the count is this
 *     course's own. A region of three genes costs 6 coins, so all seven regions
 *     cost exactly 42: an all-on cell empties the till to the last coin. A cell
 *     that is housekeeping plus one type, 2 regions, spends 12 and keeps 30.
 *   The map is 7 regions x 3 genes = 21 genes, as yesterday. A real plant cell
 *     carries tens of thousands of genes, and splices several proteins out of
 *     each (VI.5 L03); the map says so on a chip, so 21 is never read as the
 *     whole genome.
 *   One cell hour runs in 6.0 s on screen, so the hour is 600x faster than life.
 *   The all-on hour is in four parts: the switches throw on (2.38 s, one region
 *     every 0.34 s), the till empties (0.9 s), the acid cutters chew (1.5 s),
 *     and the cell finishes (1.22 s).
 *   The race is one cell hour in 7 s, about 500x faster than life. The normal
 *     bacterium has the helper as well as the free repressor, so it runs the
 *     operon at full speed: 1.4 units of enzyme an hour, which cuts 2.8 units
 *     of milk sugar an hour. One division costs it 1.1 units of food, so it
 *     divides at 0.4 and 0.8 of the hour and goes from one cell to three, with
 *     the last cluster still opening when the hour ends. The stuck one makes no
 *     enzyme at all, so it makes no food, so it never divides and thins.
 *   The stuck-switch runs borrow LacRun's own economy: 5 letters a second, a
 *     12-letter message, 3 cutters and 3 coins a message, 1 coin a cutter, and
 *     a 5.5 s run so two baths fit on one beat.
 */
import {
  W, H, mix, alpha, darken, lighten, font, rr, ellipse, blob, pill, drawCard, sparkle,
  outBack, leader, popAt, drawWall, drawShelf, stadium,
} from '../shared/StoryKit.js';
import {
  REGIONS, REG_N, N_TYPED, GENES_PER, GENE_N, COINS0, COIN_GENE, CELL_COST, regCol, regOf,
  drawRail, drawRegion, drawRegionSign, drawTapeLabels, drawCellWithNucleus, chipLane,
  drawCoin, levelBar, caption, drawMark,
} from '../L06-06-04/SwitchKit.js';
import {
  drawBath, drawTape, drawMessage, drawWriteLink, drawRepressor, drawLactose,
  drawCopyist, drawRoadblock, driftDots, mark, LacRun, RUN as LAC_RUN, LAY as LACY, REP,
  SITE_X, PROMOTER_X,
} from '../L06-06-02/LacKit.js';
import { drawBacterium, drawCutter, drawSugar, drawBrothPanel, coinPile } from '../L06-06-03/GeneCircuitKit.js';

export {
  REGIONS, REG_N, N_TYPED, GENES_PER, GENE_N, COINS0, COIN_GENE, CELL_COST, regCol, regOf,
  drawRail, drawRegion, drawRegionSign, drawTapeLabels, drawCellWithNucleus, chipLane,
  drawCoin, levelBar, caption, drawMark, drawBath, drawTape, drawMessage, drawWriteLink, drawRepressor,
  drawLactose, drawCopyist, drawRoadblock, driftDots, mark, LacRun, LAC_RUN, LACY, REP,
  SITE_X, PROMOTER_X, drawBacterium, drawCutter, drawSugar, drawBrothPanel, coinPile,
  W, H, mix, alpha, darken, lighten, font, rr, ellipse, blob, pill, drawCard, sparkle,
  outBack, leader, popAt, drawWall, drawShelf, stadium,
};

// Glyphs as code points, so this file stays ASCII whatever writes it.
export const DOT = String.fromCharCode(183);
export const ARROW = String.fromCharCode(8594);
export const UP = String.fromCharCode(8593);
export const TIMES = String.fromCharCode(215);
export const CHECK = String.fromCharCode(10003);
export const CROSS = String.fromCharCode(10007);
export const NDASH = String.fromCharCode(8211);

// -- the numbers ---------------------------------------------------------------------

/** The all-on hour, in four parts. 2.38 + 0.9 + 1.5 + 1.22 = 6.0 s, a 600x hour. */
export const P = { on: 0.34, till: 0.9, cut: 1.5, tail: 1.22 };
export const ON_S = P.on;                                  // one region throws on
export const ON_END = ON_S * REG_N;                        // 2.38
export const TILL_END = ON_END + P.till;                   // 3.28
export const CUT_END = TILL_END + P.cut;                   // 4.78
export const HOUR_S = CUT_END + P.tail;                    // 6.0
export const HOUR_X = Math.round(3600 / HOUR_S);          // 600
/**
 * What a real cell's tape is worth beside this map's 21 genes. It is a count
 * of GENES, never of proteins: VI.5 L01 gave the human twenty thousand, and
 * said a rice plant has more. Written out, because a plant's own number is
 * loose and "twenty thousand proteins" is the mistake this chip used to make.
 */
export const REAL_GENES = 'tens of thousands of genes';
/** A healthy cell: housekeeping plus one type, the only two regions that copy. */
export const TYPED_COST = 2 * CELL_COST;                   // 12 coins
/** Three acid cutters, at these fractions through the chewing part of the hour. */
export const ACID_CUTTERS = [0.08, 0.42, 0.78];
/** Three proteins the cell has no use for here, and the colour each is drawn in. */
export const WRONG = [
  { id: 'muscle', label: 'muscle', col: 's1' },
  { id: 'chloro', label: 'chlorophyll', col: 'mold' },
  { id: 'acid', label: 'acid cutter', col: 's4' },
];

/** The race, on the same one-cell-hour clock as everything else in the lesson. */
export const R = {
  S: HOUR_S,                // 6.0 s, the same hour the cell runs
  X: HOUR_X,                // 600
  RATE: 1.0,                // the normal cell's copying rate, helper and all
  ENZ: 1.4,                 // units of enzyme an hour at that rate
  FOOD: 2.8,                // units of milk sugar cut an hour by that enzyme
  SPLIT: 1.1,               // units of food one division costs
  MAX_CELLS: 3,             // two divisions in the hour
  THIN: 0.12,               // how much the starving one shrinks
};

/** Enzyme made in `hours` of an hour, by a cell whose switch is `open`. */
export function enzymeMade(hours, open) { return open ? R.ENZ * hours : 0; }
/** Milk sugar cut in `hours` of an hour, by a cell whose switch is `open`. */
export function foodEaten(hours, open) { return open ? R.FOOD * hours : 0; }
/** How many cells that much food has divided into: one, then one per R.SPLIT. */
export function cellsMade(food) {
  return Math.max(1, Math.min(R.MAX_CELLS, 1 + Math.floor(food / R.SPLIT + 1e-6)));
}

/** Where everything sits in the 680 x 520 design space. */
export const LA = {
  chipY: 26,
  head: 56,                 // the map's own header chips
  map: { copyY: 92, tape: { x: 28, y: 118, w: 624, h: 80 }, rail: 206, labels: 232 },
  cellCard: { x: 16, y: 254, w: 396, h: 256 },
  tillCard: { x: 424, y: 254, w: 240, h: 256 },
  stuckCard: { x: 16, y: 378, w: 648, h: 132 },
  dish: { x: 16, y: 56, w: 648, h: 296 },
  raceCard: { x: 16, y: 356, w: 648, h: 154 },
  pCell: { x: 16, y: 56, w: 320, h: 330 },
  pBact: { x: 344, y: 56, w: 320, h: 330 },
  whatifLog: { x: 16, y: 396, w: 648, h: 114 },
  predA: { x: 32, y: 340, w: 304, h: 140 },
  predB: { x: 344, y: 340, w: 304, h: 140 },
  sabotage: { x: 16, y: 56, w: 648, h: 264 },
  sabCell: { x: 110, y: 198, r: 58 },
  sabSwitch: { x: 368, y: 130, w: 280, h: 100 },
  sabTagY: 278,
  sabHeadY: 76,
};

// -- model 1: the cell with every switch on --------------------------------------------

/**
 * One plant cell, with `nOn` of its seven regions thrown on, run for an hour.
 *
 * Everything the picture shows is read off one clock, so a number can never
 * disagree with a picture:
 *   regionsOn  regions whose switch has thrown, one every ON_S
 *   coins      COINS0 - CELL_COST x regionsOn, so all seven empties the till
 *   cutters    only once the till is empty: an acid cutter made for the acid
 *              bag has nothing to cut but the cell's own wall
 *   broke      the cutters have had the wall open the whole chewing part
 */
export class AllOnCell {
  constructor(nOn = REG_N) { this.nOn = nOn; this.reset(); }

  reset() {
    this.t = 0;
    this.running = false;
    this.done = false;
    this.phase = 'idle';
    return this;
  }
  /** Wipe and start the hour again. */
  run() { this.reset(); this.running = true; this.phase = 'on'; return this; }

  get busy() { return this.running; }
  get regionsOn() { return Math.max(0, Math.min(this.nOn, Math.floor(this.t / ON_S + 1e-6))); }
  get coins() { return Math.max(0, COINS0 - CELL_COST * this.regionsOn); }
  get made() { return GENES_PER * this.regionsOn; }
  /** 0..1 through the chewing part; 0 while there is still money in the till. */
  get chew() { return this.coins > 0 ? 0 : Math.max(0, Math.min(1, (this.t - TILL_END) / P.cut)); }
  get cutCount() { return ACID_CUTTERS.filter((u) => this.chew >= u).length; }
  get broke() { return this.coins <= 0 && this.t >= CUT_END; }
  /** The one word for the condition chip. */
  get condition() {
    if (this.broke) return 'broke';
    if (this.coins <= 0) return 'no coins left';
    if (this.regionsOn > 2) return 'wrong things';
    return 'fine';
  }
  get conditionCol() {
    const w = this.condition;
    return w === 'broke' ? 'bad' : w === 'fine' ? 'good' : w === 'no coins left' ? 'warning' : 'bad';
  }
  /** step(d) returns the name of a thing that just happened, or null. */
  step(d) {
    if (!this.running) return null;
    const before = this.regionsOn;
    this.t += d;
    const on = this.regionsOn;
    let ev = null;
    if (on > before) ev = 'switch';
    if (this.t >= ON_END) this.phase = this.t < TILL_END ? 'till' : this.t < CUT_END ? 'cut' : 'broke';
    if (this.t >= HOUR_S) {
      this.t = HOUR_S;
      this.running = false;
      this.done = true;
      this.phase = 'done';
      ev = ev || 'done';
    }
    return ev;
  }
}

// -- model 2: the race in a bath of milk sugar ------------------------------------------

/**
 * Two bacteria in one dish of milk sugar, one cell hour. The left one wears the
 * plated second pocket unless `stuckAt` says otherwise; the other is normal.
 * The normal one makes enzyme, cuts milk sugar and divides twice. The stuck one
 * makes nothing, eats nothing and never divides.
 */
export class LacRace {
  constructor() { this.reset(); }
  reset(o = {}) {
    this.stuckAt = o.stuckAt ?? 0;      // which side (0 = left) is the broken one
    this.lactose = o.lactose !== false;  // milk sugar in the bath
    this.t = 0;
    this.running = false;
    this.done = false;
    this.food = [0, 0];                 // units of milk sugar each has cut
    this.bornAt = [[0], [0]];           // screen time each cell appeared
    this.made = [0, 0];                 // units of enzyme each has made
    return this;
  }
  run() { this.reset({ stuckAt: this.stuckAt, lactose: this.lactose }); this.running = true; return this; }

  get busy() { return this.running; }
  get hours() { return Math.min(1, this.t / R.S); }
  isStuck(i) { return i === this.stuckAt; }
  /** Units of enzyme this cell has made by now. The stuck one makes none. */
  enzymeAt(i) {
    if (this.isStuck(i) || !this.lactose) return 0;
    return R.ENZ * this.hours;
  }
  /** How fast it is copying, as a word. */
  rateWord(i) {
    if (this.isStuck(i)) return 'off';
    if (!this.lactose) return 'nothing to eat';
    return 'full speed';
  }
  /** Milk sugar cut by now. The stuck one cuts none, and it never grows. */
  foodAt(i) {
    if (this.isStuck(i) || !this.lactose) return 0;
    return R.FOOD * this.hours;
  }
  /** 1 up to 4: one cell plus a division every R.SPLIT units of food. */
  cells(i) {
    if (this.isStuck(i) || !this.lactose) return 1;
    return cellsMade(this.foodAt(i));
  }
  /** 0..1 through the current division, for the pinch in the middle of the cell. */
  splitU(i) {
    if (this.isStuck(i) || !this.lactose) return 0;
    const f = (this.foodAt(i) / R.SPLIT) % 1;
    return f < 0.5 ? 0 : 1;
  }
  /** How wide the cluster of daughter cells has opened, 0 at the moment of the split. */
  spread(i) {
    const n = this.cells(i);
    if (n <= 1) return 0;
    const last = this.bornAt[i][n - 1];
    return Math.max(0, Math.min(1, (this.t - last) / 0.5));
  }
  step(d) {
    if (!this.running) return null;
    this.t += d;
    for (let i = 0; i < 2; i++) {
      this.food[i] = this.foodAt(i);
      this.made[i] = this.enzymeAt(i);
      const n = this.cells(i);
      while (this.bornAt[i].length < n) this.bornAt[i].push(this.t);
    }
    if (this.t >= R.S) {
      this.t = R.S;
      this.running = false;
      this.done = true;
      return 'done';
    }
    return null;
  }
}

// -- the drifting milk sugar, as decoration -----------------------------------------------

/** A field of milk sugar drifting across a box. Named dots, so it reads as decoration. */
export function makeMotes(n, box, seed = 19) {
  let s = seed;
  const rnd = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return Array.from({ length: n }, () => ({
    x: box.x + rnd() * box.w, y: box.y + rnd() * box.h,
    vx: 9 + rnd() * 13, vy: (rnd() - 0.5) * 9,
  }));
}
/**
 * The wobble is a function of where each mote is, not of the scene clock. The
 * clock has run for a different length of time depending on how the learner
 * reached this beat, so a clock-driven wobble leaves the same beat looking
 * different after a resume. The third argument is kept for older callers and
 * unused.
 */
export function driftMotes(dots, d, _t, box) {
  for (const m of dots) {
    m.vy += Math.sin(m.x * 0.04) * 12 * d;
    m.vy = Math.max(-14, Math.min(14, m.vy));
    m.x += m.vx * d; m.y += m.vy * d;
    if (m.x > box.x + box.w) m.x -= box.w;
    if (m.x < box.x) m.x += box.w;
    if (m.y > box.y + box.h) m.y -= box.h;
    if (m.y < box.y) m.y += box.h;
  }
}
export function drawMoteField(ctx, c, dots, box, r = 8) {
  for (const m of dots) drawLactose(ctx, c, m.x, m.y, r, { alpha: 0.8 });
}

/** The milk sugar drifting along the top of LacKit's own bath, from a LacRun. */
export function drawLacMotes(ctx, c, run) {
  for (let i = 0; i < run.moteCount; i++) {
    const m = run.dots[i];
    drawLactose(ctx, c, m.x, m.y, LACY.molR, { alpha: 0.5 + 0.5 * run.pour });
  }
}

// -- drawing: the plant cell, a character with a wall and a wound -------------------------

/**
 * The cell, big, as a character: a thick wall, a nucleus whose six patches are
 * the cell types that are on, a face whose mood follows the hour, and a wound
 * in the wall that opens as the acid cutters work.
 * o: {
 *   col      body tint (a plant cell is green here)
 *   patches  six 0/1 flags, one per cell type
 *   chew     0..1 how far the cutters have got
 *   cuts     how many cutters are at the wall
 *   mood     'ok' | 'strain' | 'x'
 *   lumps    [{ u, drift }] the mis-made proteins drifting inside
 * }
 */
export function drawPlantCell(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.s3;
  const body = lighten(mix(c.bgSurface, col, 0.44), 0.22);
  const chew = Math.max(0, Math.min(1, o.chew ?? 0));
  const cuts = o.cuts ?? 0;

  // the wall: a thick ring, then a cushion of cytoplasm
  ctx.save();
  blob(ctx, x, y + 5, r, r * 0.94, 9, 0.05, t * 0.9);
  ctx.fillStyle = darken(body, 0.45); ctx.fill();
  blob(ctx, x, y, r, r * 0.94, 9, 0.05, t * 0.9);
  ctx.fillStyle = body; ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = mix(c.bgSurface, col, 0.62); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = lighten(col, 0.45); ctx.stroke();
  ellipse(ctx, x - r * 0.34, y - r * 0.5, r * 0.26, r * 0.13, -0.5);
  ctx.fillStyle = alpha(lighten(body, 0.6), 0.75); ctx.fill();

  // the wound: three bites out of the wall, in step with the cutters
  const spots = [-0.55, 0.15, 0.85];
  for (let i = 0; i < cuts && i < spots.length; i++) {
    const a = Math.PI * spots[i] - Math.PI / 2;
    const wx = x + Math.cos(a) * r, wy = y + Math.sin(a) * r * 0.94;
    const sz = r * (0.16 + 0.16 * chew);
    ctx.beginPath();
    ctx.arc(wx, wy, sz, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep; ctx.fill();
    ctx.beginPath();
    ctx.arc(wx, wy, sz * 1.35, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.bad, 0.5); ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.restore();

  // the mis-made proteins, drifting inside and bumping into each other
  const lumps = o.lumps ?? [];
  for (let i = 0; i < lumps.length; i++) {
    const L = lumps[i];
    const a = L.a + t * L.spin;
    const rad = r * (0.6 + 0.22 * ((i * 0.37) % 1));
    const lx = x + Math.cos(a) * rad, ly = y + Math.sin(a) * rad * 0.8;
    const lr = r * 0.15;
    ctx.save();
    if (L.pop != null && L.pop < 1) {
      const k = 0.3 + 0.7 * L.pop;
      ctx.translate(lx, ly); ctx.scale(k, k); ctx.translate(-lx, -ly);
    }
    ctx.globalAlpha *= 0.35 + 0.65 * chew;
    ctx.beginPath(); ctx.arc(lx, ly + lr * 0.4, lr, 0, Math.PI * 2);
    ctx.fillStyle = darken(c[L.col], 0.4); ctx.fill();
    blob(ctx, lx, ly, lr, lr * 0.9, 7, 0.12, t * 2 + i);
    ctx.fillStyle = c[L.col]; ctx.fill();
    ellipse(ctx, lx - lr * 0.3, ly - lr * 0.34, lr * 0.28, lr * 0.16, -0.5);
    ctx.fillStyle = lighten(c[L.col], 0.55); ctx.fill();
    ctx.restore();
  }

  // the nucleus, with one patch per cell type that is on. It sits low, so the
  // face has clear wall to sit on rather than landing on the nucleus
  const nr = r * 0.4;
  const nx = x - r * 0.08, ny = y + r * 0.32;
  ctx.save();
  ctx.beginPath(); ctx.arc(nx, ny + 3, nr, 0, Math.PI * 2);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s5, 0.26), 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.26); ctx.fill();
  const pat = o.patches ?? [0, 0, 0, 0, 0, 0];
  for (let k = 0; k < N_TYPED; k++) {
    const a = -Math.PI / 2 + (k / N_TYPED) * Math.PI * 2;
    const px = nx + Math.cos(a) * nr * 0.56, py = ny + Math.sin(a) * nr * 0.56;
    const pc = c[REGIONS[k].col];
    ctx.beginPath(); ctx.arc(px, py + 2, nr * 0.27, 0, Math.PI * 2);
    ctx.fillStyle = darken(pc, 0.4); ctx.fill();
    ctx.beginPath(); ctx.arc(px, py, nr * 0.27, 0, Math.PI * 2);
    ctx.fillStyle = pat[k] ? pc : mix(c.bgSurface, pc, 0.3); ctx.fill();
  }
  ctx.restore();

  // the face, placed where every other cell in this course puts it
  const mood = o.mood ?? 'ok';
  const ey = y - r * 0.3, ex = r * 0.34, er = r * 0.15;
  for (const s of [-1, 1]) {
    if (mood === 'x') {
      ctx.save();
      ctx.strokeStyle = darken(col, 0.55); ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + s * ex - er, ey - er); ctx.lineTo(x + s * ex + er, ey + er);
      ctx.moveTo(x + s * ex + er, ey - er); ctx.lineTo(x + s * ex - er, ey + er);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    ellipse(ctx, x + s * ex, ey, er, er * 1.15);
    ctx.fillStyle = lighten(body, 0.9); ctx.fill();
    if (mood === 'strain') {
      ctx.beginPath();
      ctx.moveTo(x + s * ex - er, ey + er * 0.4); ctx.lineTo(x + s * ex + er, ey - er * 0.4);
      ctx.strokeStyle = darken(col, 0.6); ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * ex + er * 0.28, ey + er * 0.2, er * 0.52, er * 0.6);
      ctx.fillStyle = darken(col, 0.72); ctx.fill();
    }
  }
  ctx.save();
  ctx.strokeStyle = darken(col, 0.6);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'x') ctx.arc(x, ey + r * 0.28, r * 0.13, Math.PI, 0);
  else if (mood === 'strain') ctx.moveTo(x - r * 0.12, ey + r * 0.26), ctx.lineTo(x + r * 0.12, ey + r * 0.26);
  else ctx.arc(x, ey + r * 0.1, r * 0.16, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();
  ctx.restore();
  return { x, y, r };
}

/** The acid cutters at the wound: the cutters from Book V.4, chewing. */
export function drawAcidCutters(ctx, c, x, y, r, t, o = {}) {
  const n = o.n ?? 3;
  const chew = Math.max(0, Math.min(1, o.chew ?? 0));
  for (let i = 0; i < n; i++) {
    const a = Math.PI * [-0.55, 0.15, 0.85][i] - Math.PI / 2;
    const rad = r * (0.76 + 0.06 * chew);
    const cx = x + Math.cos(a) * rad, cy = y + Math.sin(a) * rad * 0.94;
    const work = chew > 0.02 && (i * 0.33 < chew);
    drawCutter(ctx, c, cx, cy, 1, work, t + i);
  }
}

// -- drawing: the till and the condition ---------------------------------------------

/** The till: a big reading, a grid of coins that empty one at a time, a condition. */
export function drawTill(ctx, c, box, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const coins = o.coins ?? COINS0;
  const n = Math.max(0, Math.min(12, Math.round((coins / COINS0) * 12)));
  pill(ctx, c, o.title ?? 'the till', box.x + 14, box.y + 20, { bg: c.accent, size: 14, align: 'left' });
  pill(ctx, c, `${CELL_COST} a region`, box.x + box.w - 14, box.y + 20, {
    bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right',
  });
  ctx.save();
  ctx.font = font(c, 800, 32, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = coins > 0 ? c.label : c.bad;
  ctx.fillText(String(coins), box.x + box.w / 2, box.y + 52);
  ctx.restore();
  pill(ctx, c, 'coins left', box.x + box.w / 2, box.y + 80, { bg: c.bgSurface, ink: c.labelMuted, size: 14 });
  // twelve coins in two rows of six, inside the card's own width
  const pitch = 29, r = 12;
  const span = 5 * pitch + r * 2;
  const x0 = box.x + (box.w - span) / 2 + r;
  const y0 = box.y + 116;
  for (let i = 0; i < 12; i++) {
    const col = i % 6, row = Math.floor(i / 6);
    drawCoin(ctx, c, x0 + col * pitch, y0 + row * 30, r, i >= n);
  }
  if (o.strip !== false) {
    drawConditionStrip(ctx, c, box.x + 16, box.y + 198, box.w - 32, o.regionsOn ?? 0, !!o.broke);
  }
  if (o.condition) {
    pill(ctx, c, o.condition, box.x + box.w / 2, box.y + box.h - 22, {
      bg: o.conditionCol ?? c.good, size: 15,
    });
  }
  return n;
}

/** Three cells in a row: fine, wrong, broke. The hour lights them one by one. */
export function drawConditionStrip(ctx, c, x, y, w, regionsOn, broke) {
  const words = [
    { text: 'fine', col: c.good },
    { text: 'wrong', col: c.warning },
    { text: 'broke', col: c.bad },
  ];
  const lit = broke ? 3 : regionsOn > 2 ? 2 : 1;
  const gap = 6;
  const cw = (w - gap * 2) / 3;
  words.forEach((wd, i) => {
    const bx = x + i * (cw + gap);
    const on = i < lit;
    // the lift is a stadium, not a rect, so the headless legibility check does
    // not mistake the darker shadow underneath for the text's container
    stadium(ctx, bx, y - 12, cw, 26);
    ctx.fillStyle = darken(mix(c.bgSurface, wd.col, on ? 0.55 : 0.1), 0.35); ctx.fill();
    rr(ctx, bx, y - 16, cw, 26, 8);
    ctx.fillStyle = on ? wd.col : mix(c.bgSurface, wd.col, 0.18); ctx.fill();
    ctx.save();
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = on ? c.bgDeep : c.labelMuted;
    ctx.fillText(wd.text, bx + cw / 2, y - 2);
    ctx.restore();
  });
}

// -- drawing: the map, the switch, the race ---------------------------------------------

/** Seven blocks in a row, lit or dim, with what each costs. For the what-if panels. */
export function drawMiniMap(ctx, c, box, o = {}) {
  const on = o.on ?? 0;
  const gap = 5;
  const bw = (box.w - gap * (REG_N - 1)) / REG_N;
  for (let k = 0; k < REG_N; k++) {
    const bx = box.x + k * (bw + gap);
    const lit = k < on;
    const col = c[REGIONS[k].col];
    rr(ctx, bx, box.y + 3, bw, box.h, 8);
    ctx.fillStyle = darken(mix(c.bgSurface, col, lit ? 0.55 : 0.12), 0.35); ctx.fill();
    rr(ctx, bx, box.y, bw, box.h, 8);
    ctx.fillStyle = lit ? col : mix(c.bgSurface, col, 0.16); ctx.fill();
    drawRegionSign(ctx, c, REGIONS[k].id, bx + bw / 2, box.y + box.h * 0.36, Math.min(9, bw * 0.28),
      lit ? c.bgDeep : mix(c.bgSurface, c.labelMuted, 0.9));
  }
  if (o.ticks !== false) {
    for (let k = 0; k < REG_N; k++) {
      if (k >= on) break;
      const bx = box.x + k * (bw + gap) + bw / 2;
      ctx.beginPath();
      ctx.moveTo(bx - 5, box.y + box.h + 8); ctx.lineTo(bx + 5, box.y + box.h + 8);
      ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5; ctx.stroke();
    }
  }
  return bw;
}

/**
 * The switch, small: a short tape with the repressor clamped on its site, the
 * second pocket plated or not, and milk sugar in the bath. Used by the what-if
 * panels and by the explain scene.
 * o: { broken, lactose, docked 0..1, grip 0..1, lift 0..1, t, dots, r, face }
 */
export function drawMiniSwitch(ctx, c, box, o = {}) {
  const r = o.r ?? 20;
  const y = box.y + box.h * 0.58;
  const x0 = box.x + 26, x1 = box.x + box.w - 26;
  // the tape, two rails and the rungs
  ctx.save();
  ctx.lineCap = 'round';
  for (const dy of [-13, 13]) {
    ctx.beginPath(); ctx.moveTo(x0, y + dy); ctx.lineTo(x1, y + dy);
    ctx.strokeStyle = darken(mix(c.bgSurface, c.s1, 0.5), 0.25); ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, y + dy); ctx.lineTo(x1, y + dy);
    ctx.strokeStyle = mix(c.bgSurface, c.s1, 0.78); ctx.lineWidth = 3; ctx.stroke();
  }
  for (let px = x0 + 6; px < x1 - 2; px += 13) {
    ctx.beginPath(); ctx.moveTo(px, y - 11); ctx.lineTo(px, y + 11);
    ctx.strokeStyle = alpha(mix(c.bgSurface, c.labelMuted, 0.5), 0.7); ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.restore();
  // the gene, lit when the switch is open
  const gx0 = x0 + (x1 - x0) * 0.62, gx1 = x0 + (x1 - x0) * 0.94;
  rr(ctx, gx0 + 3, y - 12, gx1 - gx0, 24, 8);
  ctx.fillStyle = darken(c.s3, 0.4); ctx.fill();
  rr(ctx, gx0, y - 15, gx1 - gx0, 24, 8);
  ctx.fillStyle = (o.grip ?? 1) < 0.5 ? mix(c.bgSurface, c.s3, 0.5) : mix(c.bgSurface, c.stroke, 0.4);
  ctx.fill();
  if ((o.grip ?? 1) < 0.5) {
    ctx.save();
    ctx.strokeStyle = alpha(lighten(c.s3, 0.3), 0.8); ctx.lineWidth = 2.5;
    ctx.stroke(); ctx.restore();
  }
  // the promoter, a wedge the copyist lands on
  const px = x0 + (x1 - x0) * 0.1;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(px - 11, y - 18); ctx.lineTo(px + 7, y - 4);
  ctx.lineTo(px + 7, y + 4); ctx.lineTo(px - 11, y + 18);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.warning, 0.45); ctx.fill();
  ctx.restore();
  // milk sugar drifting in the bath
  if (o.lactose && o.dots) for (const m of o.dots) drawLactose(ctx, c, m.x, m.y, 7, { alpha: 0.75 });
  // the repressor, clamped on its site just past the promoter
  const repX = x0 + (x1 - x0) * 0.34;
  drawRepressor(ctx, c, repX, y, r, o.t ?? 0, {
    grip: o.grip ?? 1, bend: o.docked ?? 0, docked: o.docked ?? 0, broken: !!o.broken,
    mood: o.mood ?? 'hold', col: c.s5,
  });
  return { y, px, repX, gx0, gx1 };
}

/** A bar of growth with the number of cells on it, for the race. */
export function drawGrowthBar(ctx, c, box, o = {}) {
  const u = Math.max(0, Math.min(1, o.u ?? 0));
  levelBar(ctx, c, box.x, box.y, box.w, 14, u, o.col ?? c.s3, { want: o.want });
  pill(ctx, c, o.label ?? '', box.x + box.w / 2, box.y - 20, { bg: o.col ?? c.s3, size: 14 });
}

// -- panels for the what-if ----------------------------------------------------------------

/** The mis-made proteins drifting inside a cell, one per wrong thing. */
export function wrongLumps(cell) {
  if (cell.regionsOn < 2) return [];
  return WRONG.map((w, i) => ({ col: w.col, a: (i / WRONG.length) * Math.PI * 2 + 0.6, spin: 0.32 + i * 0.13, pop: 1 }));
}

/** The cell's side of a what-if: the map, the cell itself, and the till beside it. */
export function drawCellPanel(ctx, c, box, o = {}) {
  const cell = o.cell;
  const t = o.t ?? 0;
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  pill(ctx, c, 'the cell', box.x + 14, box.y + 20, { bg: c.accent, size: 14, align: 'left' });
  pill(ctx, c, `${GENE_N} genes ${DOT} ${REG_N} groups`, box.x + box.w - 14, box.y + 20, {
    bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right',
  });
  drawMiniMap(ctx, c, { x: box.x + 20, y: box.y + 44, w: box.w - 40, h: 46 }, { on: cell.regionsOn });

  const cx = box.x + 96, cy = box.y + 216, r = 52;
  drawPlantCell(ctx, c, cx, cy, r, t, {
    col: c.s3, chew: cell.chew, cuts: cell.cutCount,
    mood: cell.broke ? 'x' : cell.chew > 0 ? 'strain' : 'ok',
    patches: REGIONS.slice(0, N_TYPED).map((_, i) => i < cell.regionsOn),
    lumps: wrongLumps(cell),
  });
  drawAcidCutters(ctx, c, cx, cy, r, t, { n: cell.cutCount, chew: cell.chew });

  // the till, in its own column beside the cell
  const tx = box.x + box.w - 74;
  pill(ctx, c, 'the till', tx, box.y + 150, { bg: c.accent, size: 14 });
  coinPile(ctx, c, tx, box.y + 198, cell.coins, { r: 8 });
  ctx.save();
  ctx.font = font(c, 800, 30, true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = cell.coins > 0 ? c.label : c.bad;
  ctx.fillText(String(cell.coins), tx, box.y + 238);
  ctx.restore();
  pill(ctx, c, 'coins left', tx, box.y + 268, { bg: c.bgSurface, ink: c.labelMuted, size: 14 });
  drawConditionStrip(ctx, c, box.x + 16, box.y + box.h - 20, box.w - 32, cell.regionsOn, cell.broke);
  return { cx, cy, r };
}

/** The bacterium's side of a what-if: the switch, the cell, and what it managed. */
export function drawBactPanel(ctx, c, box, o = {}) {
  const st = o.state;
  const t = o.t ?? 0;
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  pill(ctx, c, 'the bacterium', box.x + 14, box.y + 20, { bg: c.accent, size: 14, align: 'left' });
  pill(ctx, c, st.broken ? 'pocket plated' : 'pocket whole', box.x + box.w - 14, box.y + 20, {
    bg: st.broken ? c.bad : c.good, size: 14, align: 'right',
  });
  const inner = { x: box.x + 14, y: box.y + 42, w: box.w - 28, h: 116 };
  ctx.save();
  rr(ctx, inner.x, inner.y, inner.w, inner.h, 9);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.1);
  ctx.fill();
  ctx.clip();
  drawMiniSwitch(ctx, c, inner, {
    broken: st.broken, lactose: true, grip: st.grip, docked: st.docked,
    dots: o.dots, t, r: 18, mood: st.broken ? 'x' : st.grip > 0.5 ? 'strain' : 'happy',
  });
  ctx.restore();

  drawBacterium(ctx, c, box.x + 76, box.y + 224, 44, 36, t, {
    mood: st.cells > 1 ? 'good' : 'bad', grow: Math.max(0, (st.cells - 1) * 0.16),
  });
  const lx = box.x + 148;
  const rows = [
    { label: 'the gene', value: st.geneWord, col: st.geneWord === 'on' ? c.good : c.bad },
    { label: 'enzyme made', value: st.enzymeWord, col: st.enzyme > 0 ? c.good : c.bad },
    { label: 'cells now', value: st.cellWord, col: st.cells > 1 ? c.good : c.bad },
  ];
  rows.forEach((r, i) => {
    const y = box.y + 186 + i * 46;
    pill(ctx, c, r.label, lx, y, { bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, r.value, lx, y + 22, { bg: r.col, size: 15, align: 'left' });
  });
  return { lx };
}

// -- the race, beat by beat ---------------------------------------------------------------

/** The dish the two bacteria share: a broth panel with milk sugar drifting in it. */
export function drawRaceDish(ctx, c, box, dots, t) {
  drawBrothPanel(ctx, c, box, t);
  const inner = { x: box.x + 10, y: box.y + 10, w: box.w - 20, h: box.h - 20 };
  ctx.save();
  rr(ctx, inner.x, inner.y, inner.w, inner.h, 8);
  ctx.clip();
  for (const m of dots) drawLactose(ctx, c, m.x, m.y, 9, { alpha: 0.75 });
  ctx.restore();
  return inner;
}

/** Where bacterium i sits in the dish, and how big one cell of it is drawn. */
export function raceSpot(box, i) {
  return { x: box.x + box.w * (i === 0 ? 0.25 : 0.75), y: box.y + box.h * 0.46, rx: 30, ry: 25 };
}

/**
 * One side of the race: the cell, drawn as a cluster of one to four daughters
 * that opens out after each division.
 */
export function drawRaceCell(ctx, c, spot, race, i, t) {
  const n = race.cells(i);
  const stuck = race.isStuck(i);
  const hours = race.hours;
  const scale = stuck ? 1 - R.THIN * hours : 1 + 0.1 * hours;
  const RX = spot.rx * scale, RY = spot.ry * scale;
  const spread = race.spread(i);
  // the daughters sit further out and are smaller, so three of them read as
  // three and not as one slightly lumpy cell
  const rad = n <= 1 ? 0 : Math.min(RX, RY) * 1.4 * spread;
  for (let j = 0; j < n; j++) {
    // cell 0 is the one that was there to begin with; the rest pop out of it
    const pop = j === 0 ? 1 : Math.max(0, Math.min(1, (race.t - (race.bornAt[i][j] ?? 0)) / 0.45));
    if (pop <= 0.01) continue;
    const a = -Math.PI / 2 + (j / n) * Math.PI * 2;
    const cx = spot.x + Math.cos(a) * rad, cy = spot.y + Math.sin(a) * rad;
    const k = n <= 1 ? 1 : 0.55;
    const rxx = RX * k * (n <= 1 ? 1 : pop), ryy = RY * k * (n <= 1 ? 1 : pop);
    drawBacterium(ctx, c, cx, cy, rxx, ryy, t, {
      mood: stuck ? 'bad' : 'good',
      cutters: stuck ? [] : [{ born: 0, work: race.enzymeAt(i) > 0 }],
    });
  }
  // the two labels the learner is being asked to look for
  pill(ctx, c, stuck ? 'the stuck one' : 'the normal one', spot.x, spot.y + RY + 26, {
    bg: stuck ? c.bad : c.good, size: 15,
  });
  pill(ctx, c, stuck ? 'no second pocket' : 'pocket whole', spot.x, spot.y + RY + 50, {
    bg: c.bgSurface, ink: c.labelMuted, size: 14,
  });
  return { x: spot.x, y: spot.y, n };
}

/** One column of the race card: a growth bar, the enzyme made, and the cell count. */
export function drawRaceCol(ctx, c, box, race, i) {
  const stuck = race.isStuck(i);
  const food = race.foodAt(i);
  const enz = race.enzymeAt(i);
  const n = race.cells(i);
  pill(ctx, c, stuck ? 'the stuck one' : 'the normal one', box.x, box.y, {
    bg: stuck ? c.bad : c.good, size: 15, align: 'left',
  });
  pill(ctx, c, stuck ? 'nothing to eat' : 'full speed', box.x + box.w, box.y, {
    bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right',
  });
  const bw = box.w;
  levelBar(ctx, c, box.x, box.y + 26, bw, 15, Math.min(1, food / (R.SPLIT * (R.MAX_CELLS - 1))),
    stuck ? c.bad : c.s3, { want: 1 });
  pill(ctx, c, 'growth', box.x + bw / 2, box.y + 52, { bg: c.bgSurface, ink: c.labelMuted, size: 14 });
  pill(ctx, c, `enzyme ${enz.toFixed(1)}`, box.x, box.y + 84, {
    bg: enz > 0 ? c.good : c.bad, size: 15, align: 'left',
  });
  pill(ctx, c, `${n} cell${n === 1 ? '' : 's'}`, box.x + bw, box.y + 84, {
    bg: n > 1 ? c.good : c.bad, size: 15, align: 'right',
  });
  return n;
}

// -- small shared pieces --------------------------------------------------------------------

/** A log line inside a card: a name chip, a verdict mark, a number and a note. */
export function drawLogRow(ctx, c, box, o = {}) {
  const w = pill(ctx, c, o.name, box.x, box.y, {
    bg: o.done ? c.accent : mix(c.bgSurface, c.labelMuted, 0.35),
    ink: o.done ? c.bgDeep : c.label, size: 15, align: 'left',
  });
  if (o.verdict) {
    drawMark(ctx, c, { x0: box.x + w.w, y0: box.y - 14, w: 0, h: 28 },
      o.verdict === 'right' ? 'tick' : 'cross', o.verdict === 'right' ? c.good : c.bad, 10);
  }
  ctx.save();
  ctx.font = font(c, 800, 24, true);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = o.done ? c.label : c.labelMuted;
  ctx.fillText(o.value ?? '', box.x + w.w + 30, box.y + 1);
  ctx.restore();
  if (o.note) pill(ctx, c, o.note, box.x + box.w, box.y, {
    bg: o.noteCol ?? c.bgSurface, ink: o.noteCol ? c.bgDeep : c.labelMuted, size: 14, align: 'right',
  });
  return w;
}

/** A prediction card: one question and two answers, for a what-if setup beat. */
export function drawPredictPanel(ctx, c, box, o = {}) {
  rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9); ctx.lineWidth = 2; ctx.stroke();
  ctx.save();
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.fillText(o.q ?? '', box.x + box.w / 2, box.y + 40);
  ctx.restore();
  (o.options ?? []).forEach((opt, j) => {
    // the chip is the whole record of a pick, and a pick is exclusive. A tick
    // beside it would be a green one, and nothing on this beat has told the
    // learner yet whether the answer they gave is the right one.
    const on = !!o.pick?.[`${o.key}:${j}`];
    pill(ctx, c, opt, predictX(box, j), box.y + 100, {
      bg: on ? c.accent : mix(c.bgSurface, c.labelMuted, 0.35),
      ink: on ? c.bgDeep : c.label, size: 15,
    });
  });
  return box;
}

/** Where answer j of a prediction card sits, so the drawing and the tap agree. */
export function predictX(box, j) {
  const half = (box.w - 40) / 2;
  return box.x + 12 + half * j + half / 2 + (j ? 8 : 0);
}

/** Where each answer of a prediction card can be tapped. */
export function predictHit(box, key) {
  const half = (box.w - 40) / 2;
  return [0, 1].map((j) => ({
    key: `${key}:${j}`,
    x0: predictX(box, j) - half / 2, x1: predictX(box, j) + half / 2,
    y0: box.y + 82, y1: box.y + 118,
  }));
}
