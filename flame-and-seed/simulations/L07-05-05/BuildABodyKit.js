/**
 * BuildABodyKit - L07-05-05 ("A cell that ignores stop"), the three sabotages
 * Ajji names and the drawings they share. Not a scene: no simulation class here.
 *
 * The lesson turns on one idea. A body renews itself from reserves of cells that
 * can still divide, and holds them in check with signals that say stop. Take
 * either away and the body still runs, but it can no longer mend:
 *
 *   gut       one epithelial cell in the gut lining has lost the receptor for
 *             its neighbours' stop signal, and goes on dividing unchecked -
 *             once every seven and a half days, so sixteen cells in a month -
 *             its daughters inherit the fault, and the clone is a lump doing
 *             no job, pushing the lining aside and taking a quarter of the
 *             blood's sugar at that patch. The sim names it: a tumour. If a
 *             further change lets those cells come unstuck, three of them
 *             travel to the liver, and the body's own supply starts to fail.
 *   plant     every meristem removed. The plant keeps the five leaves it has,
 *             makes no new cell at all, cannot replace a leaf a caterpillar
 *             takes, cannot flower, and dies when the leaves it has are used up.
 *   animal    one meristem, at the head, and none anywhere else. It grows only
 *             there, about one division a month; a wound in its tail never
 *             closes, and every organ but the head ages with nothing to replace
 *             what is lost.
 *
 * Every number in the model is a function of one clock, `day`, so a board drawn
 * at a given day is the same board every time: nothing in the model can drift
 * while the loop is parked. The randomness is only in where specks sit, and it
 * is seeded, so two runs of the same world look the same.
 */
import {
  W, H, font, pill, popAt, rr, stadium, ellipse, blob, sparkle, leader,
  alpha, mix, lighten, darken, mulberry32, outBack, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import { cytoCol, cytoHi, drawCellFace } from '../L05-03-01/MacrophageKit.js';

// -- The three worlds ------------------------------------------------------------

export const KINDS = ['gut', 'plant', 'animal'];
/** What the body under test is called on a chip. */
export const KIND_NAME = { gut: 'the gut wall', plant: 'the plant', animal: 'the animal' };
/** The sabotage, as Ajji names it. */
export const KIND_SAB = { gut: 'deaf cell', plant: 'no meristems', animal: 'one tip only' };
/** The untouched body, for the what-if's control. */
export const KIND_OK = { gut: 'all cells hear', plant: 'tips intact', animal: 'reserves spread' };

// -- Numbers (the sim's own; see the log) ---------------------------------------

/** The gut: a month, a day every 0.30 s, so a run is 9 s. */
export const GUT_DAYS = 30;
export const GUT_DAY_S = 0.30;
export const GUT_SHEET = 15;          // cells drawn across the patch of lining
export const ROGUE_AT = 5;            // which cell of the sheet is the deaf one
export const ROGUE_DOUBLING = 7.5;     // days per doubling: 1 -> 16 in a month
export const ROGUE_MAX = 16;
export const LUMP_CELLS = 16;         // cells in the mound: 1, then 3, 5, 7
export const LUMP_H = 17;             // px one row of the mound is tall
/** The mound's rows, widest last: a lump, not a column. */
export const LUMP_ROWS = [1, 3, 5, 7];
export const SUGAR_TAKE = 0.25;       // share of the blood's sugar a full lump takes
export const SHED_MAX = 12;           // lining cells the lump squeezes out
export const UNSTICK_DAY = 20;        // the further change: the cells come loose
export const TRAVEL_S = 8;            // days to reach the liver
export const TRAVELLERS = 3;
export const LIVER_COST = 10;         // body cells lost once they have arrived

/** The plant: a season, a day every 0.11 s, so a run is 9.9 s. */
export const PLANT_DAYS = 90;
export const PLANT_DAY_S = 0.11;
export const PLANT_LEAVES = 5;
export const LEAF_DROP = [22, 38, 54, 70, 86];   // the day each leaf is used up
export const CHEW_DAY = 30;           // the caterpillar arrives
export const BITE_DAY = 34;           // ... and takes its bite
export const RESERVE0 = 100;

/** The animal: a year, a day every 0.0275 s, so a run is 10 s. */
export const ANIMAL_DAYS = 365;
export const ANIMAL_DAY_S = 0.0275;
export const HEAD_GROW = 0.34;        // the head this much bigger after a year
export const WEAR_YEAR = 0.7;         // how far the organs age in a year
export const HEAD_DIV = 30;           // days per division at the head
export const BITE_DAY_A = 30;         // a bite on the tail, if nobody wounds it

export const PIPS = 6;                // the clock: one pip per sixth of the run

// -- Colours -------------------------------------------------------------------

/** The rogue cells: the bad token, so a lump is unmistakable against the sheet. */
export const rogueCol = (c) => c.bad;
/** An ordinary body cell. */
export const bodyCol = (c) => mix(c.s1, c.bgSurface, 0.18);
/** A reserve that can still divide. */
export const reserveCol = (c) => c.s7;
/** The stop signal, as a haze. */
export const stopCol = (c) => c.s2;
/** What a body keeps: the blood's sugar, the plant's reserve. */
export const foodCol = (c) => c.broth;

// -- The model -----------------------------------------------------------------

/**
 * One body under test. `day` is the only clock: every reading below is a
 * function of it, so a board at a given day never drifts. step(d) returns the
 * name of an event the day just crossed, so the scene can log it.
 */
export class Rogue {
  constructor() { this.reset('gut'); }

  reset(kind = 'gut', o = {}) {
    this.kind = kind;
    this.day = 0;
    this.running = false;
    this.unstick = !!o.unstick;
    this.wounded = !!o.wound;
    return this;
  }

  get days() { return this.kind === 'gut' ? GUT_DAYS : this.kind === 'plant' ? PLANT_DAYS : ANIMAL_DAYS; }
  /** The clock, in words, for the log's last line. */
  get dayWord() {
    const d = Math.floor(this.day);
    return this.kind === 'gut' ? `day ${d}` : this.kind === 'plant' ? `day ${d}` : `day ${d}`;
  }
  get dayS() { return this.kind === 'gut' ? GUT_DAY_S : this.kind === 'plant' ? PLANT_DAY_S : ANIMAL_DAY_S; }
  get frac() { return Math.max(0, Math.min(1, this.day / this.days)); }
  get pips() { return Math.round(this.frac * PIPS); }
  get done() { return this.day >= this.days; }

  run() { this.day = 0; this.running = true; }

  // -- the gut ---------------------------------------------------------------

  /** The deaf clone: one cell doubling every seven and a half days, so 16 in a month. */
  get rogue() { return Math.min(ROGUE_MAX, 2 ** Math.floor(this.day / ROGUE_DOUBLING)); }
  get lumpCells() { return Math.min(LUMP_CELLS, this.rogue); }
  /** How many rows of the mound are filled, and so how far it stands above the sheet. */
  get lumpRows() {
    let n = 0, rows = 0;
    for (let i = 0; i < LUMP_ROWS.length; i += 1) {
      if (this.lumpCells <= n) break;
      n += LUMP_ROWS[i];
      rows = i + 1;
    }
    return rows;
  }
  get lumpH() { return (this.lumpRows - 1) * LUMP_H; }
  get rogueFrac() { return (this.rogue - 1) / (ROGUE_MAX - 1); }
  get sugar() { return 1 - SUGAR_TAKE * this.rogueFrac; }
  get shed() { return Math.round(SHED_MAX * this.rogueFrac); }
  get bodyCells() { return Math.max(0, 100 - this.shed - (this.liver ? LIVER_COST : 0)); }
  get inVessel() { return this.unstick && this.day >= UNSTICK_DAY; }
  get travelU() { return this.inVessel ? Math.max(0, Math.min(1, (this.day - UNSTICK_DAY) / TRAVEL_S)) : 0; }
  get liver() { return this.inVessel && this.travelU >= 1 ? TRAVELLERS : 0; }
  /** Sugar dots a full lump pulls out of the blood at this patch. */
  get stealing() { return this.inVessel && this.rogueFrac > 0.15; }

  // -- the plant -------------------------------------------------------------

  get leaves() { return LEAF_DROP.filter((d) => this.day < d).length; }
  get reserve() { return (this.leaves / PLANT_LEAVES) * RESERVE0; }
  get dead() { return this.leaves === 0; }
  get bitten() { return this.day >= BITE_DAY; }
  /** 0 before the caterpillar arrives, 1 once it has crossed the pot. */
  get crawlU() { return this.day < CHEW_DAY ? 0 : Math.max(0, Math.min(1, (this.day - CHEW_DAY) / 10)); }
  /** How worn leaf i is, 0 fresh to 1 falling. */
  leafWear(i) {
    const start = i === 0 ? 0 : LEAF_DROP[i - 1] + 2;
    return Math.max(0, Math.min(1, (this.day - start) / (LEAF_DROP[i] - start)));
  }

  // -- the animal ------------------------------------------------------------

  get head() { return 1 + HEAD_GROW * this.frac; }
  get wear() { return WEAR_YEAR * this.frac; }
  get headCells() { return Math.floor(this.day / HEAD_DIV); }
  /** The tail is wounded from day 30 on unless somebody wounds it sooner. */
  get wound() { return this.wounded || this.day >= BITE_DAY_A; }
  get woundDay() { return this.wounded ? 0 : BITE_DAY_A; }
  get woundOpen() { return this.wound ? Math.max(0, Math.min(1, 0.4 + (this.day - this.woundDay) * 0.02)) : 0; }

  // -- the run ---------------------------------------------------------------

  /** Advance the clock; returns the name of the event the day just crossed. */
  step(d) {
    if (!this.running) return null;
    const before = this.day;
    this.day = Math.min(this.days, this.day + d / this.dayS);
    let ev = null;
    for (const e of this._events(before, this.day)) if (ev == null) ev = e;
    if (this.day >= this.days) { this.running = false; return ev ?? 'end'; }
    return ev;
  }

  _events(a, b) {
    const out = [];
    const cross = (d) => a < d && b >= d;
    if (this.kind === 'gut') {
      for (const d of [8, 15, 23, 30]) if (cross(d)) out.push(`d${d}`);
      if (this.unstick && cross(UNSTICK_DAY)) out.push('unstuck');
      if (this.unstick && cross(UNSTICK_DAY + TRAVEL_S)) out.push('arrived');
    } else if (this.kind === 'plant') {
      for (const d of LEAF_DROP) if (cross(d)) out.push(`d${d}`);
      if (cross(CHEW_DAY)) out.push('chew');
      if (cross(BITE_DAY)) out.push('bite');
    } else {
      if (cross(BITE_DAY_A) && !this.wounded) out.push('bite');
      for (const d of [120, 245, 365]) if (cross(d)) out.push(`d${d}`);
    }
    return out;
  }

  // -- the readouts, the same three questions of every body -------------------

  /**
   * Three rows, the same three for every sabotage: how many new cells, what
   * happens to the structure, and what is left of the body. Values are short
   * state words, so no number on the canvas is ever changing text.
   */
  reads(c) {
    if (this.kind === 'gut') {
      const r = this.rogue;
      return [
        { label: 'cells', frac: r / ROGUE_MAX, word: r < 2 ? 'one cell' : r < 8 ? 'a few' : r < 24 ? 'a dozen' : r < 48 ? 'scores' : 'a lump', col: rogueCol(c) },
        { label: 'structure', frac: this.lumpH / (3 * LUMP_H), word: this.lumpH <= 0 ? 'lining flat' : this.lumpH < 30 ? 'lining bowed' : 'lining pinched', col: c.warning },
        { label: 'survival', frac: this.bodyCells / 100, word: this.bodyCells > 92 ? 'body fine' : this.bodyCells > 80 ? 'body strained' : 'body hurt', col: this.bodyCells > 92 ? c.good : c.warning },
      ];
    }
    if (this.kind === 'plant') {
      // The survival word follows the model's own dead getter, not the reserve
      // percentage: a plant on its last leaf is fading, not dead, and the row
      // must not contradict the structure row beside it.
      const survival = this.dead ? 'dead' : this.reserve > 60 ? 'alive' : this.reserve > 25 ? 'starving' : 'fading';
      return [
        { label: 'cells', frac: 0, word: 'none', col: rogueCol(c) },
        { label: 'structure', frac: this.leaves / PLANT_LEAVES, word: this.leaves === 5 ? 'full crown' : this.leaves >= 3 ? 'thinning' : this.leaves >= 1 ? 'one left' : 'bare stem', col: c.warning },
        { label: 'survival', frac: this.reserve / RESERVE0, word: survival, col: this.dead ? rogueCol(c) : this.reserve > 60 ? c.good : c.warning },
      ];
    }
    return [
      { label: 'cells', frac: this.headCells / (ANIMAL_DAYS / HEAD_DIV), word: this.headCells < 2 ? 'head only' : 'head only', col: reserveCol(c) },
      { label: 'structure', frac: this.wound ? 0.15 : 1, word: this.wound ? 'tail open' : 'intact', col: this.wound ? rogueCol(c) : c.good },
      { label: 'survival', frac: 1 - this.wear, word: this.wear < 0.25 ? 'fresh' : this.wear < 0.5 ? 'ageing' : 'worn out', col: this.wear < 0.3 ? c.good : this.wear < 0.55 ? c.warning : rogueCol(c) },
    ];
  }

  /** The line the run ends on: a short tag, never a sentence. */
  verdict(c) {
    if (this.kind === 'gut') {
      if (this.liver) return { tag: 'in the liver now', col: rogueCol(c) };
      if (this.lumpCells > 0) return { tag: this.rogue >= ROGUE_MAX ? 'a lump of 16' : `a lump: ${this.rogue}`, col: rogueCol(c) };
      return { tag: 'stop still heard', col: c.good };
    }
    if (this.kind === 'plant') {
      if (this.dead) return { tag: 'bare and dead', col: rogueCol(c) };
      return { tag: `${this.leaves} ${this.leaves === 1 ? 'leaf' : 'leaves'} left`, col: c.warning };
    }
    if (this.wound) return { tag: 'wound never closed', col: rogueCol(c) };
    return { tag: 'nothing to mend', col: c.labelMuted };
  }
}

// -- The bench ------------------------------------------------------------------

/** The wall and the bench every board in this lesson stands on. */
export function drawBench(ctx, c, t = 0) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 10, 670, 452);
  void t;
}

/** A labelled bar: cushion, fill. Carries no text, so it can never mispair. */
export function drawBar(ctx, c, x, y, w, h, frac, col) {
  const f = Math.max(0, Math.min(1, frac));
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgDeep, 0.25);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.16);
  ctx.fill();
  if (f > 0.005) {
    rr(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * f), h - 4, (h - 4) / 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

/** A row of pips: the clock, one pip per sixth of the run. */
export function drawPips(ctx, c, x, y, n, filled, col) {
  const step = 15, r = 5;
  for (let i = 0; i < n; i += 1) {
    const px = x + i * step;
    ctx.beginPath();
    ctx.arc(px, y + 3, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgDeep, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, y, r, 0, Math.PI * 2);
    ctx.fillStyle = i < filled ? col : mix(c.bgDeep, c.labelMuted, 0.22);
    ctx.fill();
  }
  return n * step - (step - r * 2);
}

/** Three rows of readings: a label chip, a value chip, then the bar beneath. */
export function drawGaugeCard(ctx, c, x, y, w, title, rows) {
  const row = 42;
  const h = 30 + rows.length * row;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, title, x + 10, y + 15, { bg: c.labelMuted, size: 13, align: 'left' });
  rows.forEach((r, i) => {
    const ry = y + 38 + i * row;
    pill(ctx, c, r.label, x + 10, ry, { bg: c.bgSurface, size: 13, align: 'left', ink: c.labelMuted });
    pill(ctx, c, r.word, x + w - 10, ry, { bg: r.col ?? c.accent, size: 13, align: 'right' });
    drawBar(ctx, c, x + 12, ry + 11, w - 24, 10, r.frac, r.col ?? c.accent);
  });
  return h;
}

/** A running log of what the run did, the numbers the learner can compare. */
export function drawLog(ctx, c, x, y, w, h, title, rows) {
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, title, x + 10, y + 14, { bg: c.labelMuted, size: 13, align: 'left' });
  if (!rows.length) {
    pill(ctx, c, 'nothing logged yet', x + w / 2, y + 46, { bg: c.bgSurface, size: 13, ink: c.labelMuted });
    return;
  }
  rows.forEach((e, i) => {
    const ry = y + 38 + i * 26;
    pill(ctx, c, e.text, x + 10, ry, { bg: c.bgSurface, size: 13, align: 'left', ink: c.labelMuted });
    pill(ctx, c, e.tag, x + w - 10, ry, { bg: e.col ?? c.good, size: 13, align: 'right' });
  });
}

/** A dashed tag pointing at the part it names; it pops in `delay` seconds in. */
export function drawTag(ctx, c, text, x, y, tx, ty, col, age, delay, align = 'left') {
  const p = popAt(age, delay);
  leader(ctx, x, y, tx, ty, col, p ? p.alpha * 0.9 : 0.9);
  pill(ctx, c, text, x, y, { bg: col, size: 14, align, ...(p || {}) });
}

// -- The gut wall ---------------------------------------------------------------

export const GUT_BOX = { x: 30, y: 82, w: 380, h: 310 };
/** The board the plant and the animal stand on, tall enough to reach the bench. */
export const BOARD = { x: 30, y: 82, w: 380, h: 370 };
const GUT_IN = 16;
const GUT_CELL_H = 52;
const GUT_MEM = 160;              // the basement membrane, below the box's top
const GUT_VESSEL = 262;           // the blood vessel, under the connective tissue

/** One epithelial cell: a column with a dome top, a nucleus, and a face. */
function drawSheetCell(ctx, c, x, y, w, h, o) {
  const col = o.rogue ? rogueCol(c) : bodyCol(c);
  const bob = Math.sin(o.t * 1.3 + o.ph) * 1.2;
  const cx = x + w / 2;
  const top = y + bob;
  rr(ctx, x + 1, top + 4, w - 2, h - 4, 8);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x + 1, top, w - 2, h - 4, 8);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x + w * 0.34, top + h * 0.2, w * 0.3, h * 0.11, -0.4);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ellipse(ctx, cx, top + h * 0.68, w * 0.22, h * 0.13);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  const blink = Math.sin(o.t * 1.1 + o.ph * 2) > 0.96 ? 0.14 : 1;
  const ex = w * 0.24, ey = top + h * 0.42, er = w * 0.14;
  for (const s of [-1, 1]) {
    ellipse(ctx, cx + s * ex, ey, er, er * 1.1 * blink);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ellipse(ctx, cx + s * ex + er * 0.3, ey + er * 0.15, er * 0.45, er * 0.5 * blink);
    ctx.fillStyle = lighten(col, 0.9);
    ctx.fill();
  }
  ctx.beginPath();
  if (o.rogue) ctx.arc(cx, top + h * 0.62, w * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (o.worried) ctx.arc(cx, top + h * 0.78, w * 0.14, 1.1 * Math.PI, 1.9 * Math.PI);
  else ctx.arc(cx, top + h * 0.6, w * 0.16, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.strokeStyle = darken(col, 0.6);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the receptor: a notch on the apical face, and on the rogue a gap in it
  const rx = cx, ry = top + 2;
  ctx.beginPath();
  if (o.rogue) {
    ctx.moveTo(rx - w * 0.2, ry + 4);
    ctx.lineTo(rx - w * 0.05, ry);
    ctx.moveTo(rx + w * 0.05, ry);
    ctx.lineTo(rx + w * 0.2, ry + 4);
  } else {
    ctx.moveTo(rx - w * 0.2, ry + 4);
    ctx.lineTo(rx, ry);
    ctx.lineTo(rx + w * 0.2, ry + 4);
  }
  ctx.strokeStyle = o.rogue ? mix(c.bgDeep, rogueCol(c), 0.4) : darken(col, 0.45);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (o.rogue) {
    ctx.beginPath();
    ctx.moveTo(rx - 4, ry - 6);
    ctx.lineTo(rx + 4, ry + 2);
    ctx.moveTo(rx + 4, ry - 6);
    ctx.lineTo(rx - 4, ry + 2);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

/** A cell of the mound: smaller, rounder, and always one of the rogue's. */
function drawLumpCell(ctx, c, x, y, s, t, ph) {
  const col = rogueCol(c);
  const bob = Math.sin(t * 2.1 + ph) * 1.1;
  ctx.beginPath();
  ctx.arc(x, y + s * 0.3, s, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + bob, s, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - s * 0.3, y + bob - s * 0.34, s * 0.3, s * 0.18, -0.4);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, x + sgn * s * 0.3, y + bob - s * 0.02, s * 0.12, s * 0.14);
    ctx.fillStyle = darken(col, 0.72);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + bob + s * 0.34, s * 0.2, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.strokeStyle = darken(col, 0.55);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * The gut wall in section: the lumen above, a sheet of epithelial cells on its
 * basement membrane, connective tissue below, and the blood vessel with the
 * sugar in it. The lump of rogue cells grows in the sheet, the sheet bulges into
 * the lumen, and the neighbours are shoved aside. Returns the anchors the tags
 * point at.
 */
export function drawGut(ctx, c, box, app, t, o = {}) {
  const { x: bx, y: by, w: bw, h: bh } = box;
  const inner = bx + GUT_IN, innerW = bw - 2 * GUT_IN;
  const cw = innerW / GUT_SHEET;
  const memY = by + GUT_MEM;                     // the basement membrane
  const sheetTop = memY - GUT_CELL_H;            // an undamaged lining
  const vy = by + GUT_VESSEL;                    // the blood vessel
  const lumpR = cw * 0.42;
  const rogueX = inner + (ROGUE_AT + 0.5) * cw;
  // the mound's rows, widest last, so it reads as a lump and not a column
  const rows = [];
  let n = 0;
  for (const wdt of LUMP_ROWS) {
    if (app.lumpCells <= n) break;
    const take = Math.min(wdt, app.lumpCells - n);
    rows.push(take);
    n += take;
  }
  const lumpHalf = (rows.length ? rows[rows.length - 1] * cw * 0.86 : 0) / 2 + lumpR;
  const lumpTop = sheetTop - 6 - Math.max(0, rows.length - 1) * LUMP_H - lumpR;

  // The stand the section sits on, so the board is on the bench and not floating.
  rr(ctx, bx + bw * 0.32, by + bh, bw * 0.36, 452 - (by + bh), 6);
  ctx.fillStyle = darken(c.wood, 0.42);
  ctx.fill();
  rr(ctx, bx + bw * 0.2, 440, bw * 0.6, 14, 7);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();

  drawCard(ctx, c, bx, by, bw, bh);

  // The lumen: everything above the highest thing drawn, so a lump narrows it.
  const rnd = mulberry32(4);
  const surface = (x) => {
    const inLump = rows.length > 0 && Math.abs(x - rogueX) <= lumpHalf;
    return inLump ? Math.min(sheetTop, lumpTop) : sheetTop;
  };
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(inner, by + 8);
  ctx.lineTo(inner + innerW, by + 8);
  for (let sx = inner + innerW; sx >= inner; sx -= 4) ctx.lineTo(sx, surface(sx));
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.broth, 0.34);
  ctx.fill();
  ctx.clip();
  // chyme: soft masses of digested food, drifting down the gut
  for (let i = 0; i < 5; i += 1) {
    const px = inner + 30 + rnd() * (innerW - 60);
    const py = by + 26 + ((rnd() * 74 + t * (5 + rnd() * 6)) % 74);
    const r = 11 + rnd() * 9;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(foodCol(c), 0.2), 0.16);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(foodCol(c), 0.35), 0.16);
    ctx.fill();
  }
  for (let i = 0; i < 14; i += 1) {
    const px = inner + 12 + rnd() * (innerW - 24);
    const py = by + 18 + ((rnd() * 80 + t * (4 + rnd() * 5)) % 80);
    ctx.beginPath();
    ctx.arc(px, py, 1.6 + rnd() * 2.2, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(foodCol(c), 0.15), 0.4);
    ctx.fill();
  }
  ctx.restore();

  // The sheet, its cells shoved aside from the lump and lifted by it.
  for (let i = 0; i < GUT_SHEET; i += 1) {
    const d = (i - ROGUE_AT) / 1.6;
    const near = Math.exp(-d * d);
    const dx = (i === ROGUE_AT ? 0 : (i < ROGUE_AT ? -1 : 1) * near * Math.min(13, app.lumpH * 0.2));
    const lift = near * app.lumpH * 0.18;
    drawSheetCell(ctx, c, inner + i * cw + dx, sheetTop - lift, cw - 2, GUT_CELL_H, {
      rogue: i === ROGUE_AT, t, ph: i * 0.7, worried: i !== ROGUE_AT && near > 0.5 && app.lumpH > 20,
    });
  }

  // The lump: a mound on the rogue's own cell, widening as it fills.
  let k = 0;
  rows.forEach((wdt, row) => {
    for (let col = 0; col < wdt; col += 1) {
      drawLumpCell(ctx, c,
        rogueX + (col - (wdt - 1) / 2) * (cw * 0.86),
        sheetTop - 6 - row * LUMP_H, lumpR, t, k * 0.9);
      k += 1;
    }
  });

  // The basement membrane and the connective tissue under it.
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.3);
  ctx.fillRect(inner - 6, memY, innerW + 12, 7);
  ctx.fillStyle = darken(c.bgSurface, 0.15);
  ctx.fillRect(inner - 6, memY + 7, innerW + 12, 3);
  ctx.save();
  ctx.strokeStyle = alpha(mix(c.bgSurface, c.s5, 0.45), 0.3);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    const yy = memY + 24 + i * 16;
    for (const sgn of [1, -1]) {
      ctx.beginPath();
      ctx.moveTo(inner - 6, yy - 14 * sgn);
      ctx.quadraticCurveTo(inner + innerW * 0.5, yy + 9 * sgn, inner + innerW + 6, yy + 2 * sgn);
      ctx.stroke();
    }
  }
  ctx.restore();

  // The blood vessel, and the sugar the lump takes out of it.
  const vx0 = inner - 4, vx1 = inner + innerW + 4;
  stadium(ctx, vx0, vy - 15, vx1 - vx0, 30);
  ctx.fillStyle = darken(mix(c.s6, c.bgSurface, 0.45), 0.3);
  ctx.fill();
  stadium(ctx, vx0, vy - 19, vx1 - vx0, 30);
  ctx.fillStyle = mix(c.s6, c.bgSurface, 0.4);
  ctx.fill();
  stadium(ctx, vx0 + 6, vy - 13, vx1 - vx0 - 12, 18);
  ctx.fillStyle = mix(c.s6, c.bgDeep, 0.3);
  ctx.fill();
  const dots = Math.max(4, Math.round(20 * app.sugar));
  for (let i = 0; i < dots; i += 1) {
    const px = vx0 + 14 + ((i * 37 + t * 22) % (vx1 - vx0 - 28));
    ctx.beginPath();
    ctx.arc(px, vy - 4 + Math.sin(i * 1.7 + t * 2) * 4, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = foodCol(c);
    ctx.fill();
  }
  if (app.stealing) {
    for (let i = 0; i < 3; i += 1) {
      const u = ((t * 0.5 + i / 3) % 1);
      ctx.beginPath();
      ctx.arc(rogueX + (u - 0.5) * 34, vy - 6 - u * (vy - 6 - sheetTop), 3.4, 0, Math.PI * 2);
      ctx.fillStyle = foodCol(c);
      ctx.fill();
    }
  }

  // The stop signal: a haze just above the apical face, which the rogue cell
  // cannot hear. Three layers, so it reads as a wash of molecules against the
  // lumen rather than a tint too faint to see: the wash, a denser core, and a
  // bright speck at the centre of each.
  const hazeY = sheetTop - 22;
  for (let i = 0; i < 16; i += 1) {
    const px = inner + 12 + ((i * 23 + t * 15) % (innerW - 24));
    const near = Math.exp(-(((px - rogueX) / 30) ** 2));
    if (near > 0.5) continue;                      // nothing settles on the rogue
    const py = hazeY + Math.sin(i * 2.1 + t * 0.9) * 8;
    ctx.beginPath();
    ctx.arc(px, py, 17, 0, Math.PI * 2);
    ctx.fillStyle = alpha(stopCol(c), 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, Math.PI * 2);
    ctx.fillStyle = alpha(stopCol(c), 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = alpha(stopCol(c), 0.5);
    ctx.fill();
  }

  // The liver, and the cells that come unstuck and travel to it.
  const liver = { x: bx + bw - 46, y: vy - 42, rx: 28, ry: 21 };
  if (app.inVessel) {
    for (let i = 0; i < TRAVELLERS; i += 1) {
      const u = Math.max(0, Math.min(1, app.travelU * 1.15 - i * 0.06));
      const e = u < 0.55 ? u / 0.55 : 1;
      const inVessel = u >= 0.55;
      drawLumpCell(ctx, c,
        inVessel ? liver.x + (i - 1) * 7 : rogueX + (liver.x - rogueX) * e,
        inVessel ? liver.y + (i - 1) * 5 : sheetTop + (liver.y - sheetTop) * e,
        8, t, i * 1.3);
    }
    if (app.liver) {
      ellipse(ctx, liver.x, liver.y + 4, liver.rx + 3, liver.ry + 3);
      ctx.fillStyle = darken(mix(c.s6, c.bgDeep, 0.4), 0.3);
      ctx.fill();
      ellipse(ctx, liver.x, liver.y, liver.rx, liver.ry);
      ctx.fillStyle = mix(c.s6, c.bgDeep, 0.36);
      ctx.fill();
      ellipse(ctx, liver.x - 8, liver.y - 7, 11, 6, -0.4);
      ctx.fillStyle = alpha(lighten(c.s6, 0.35), 0.5);
      ctx.fill();
      for (let i = 0; i < app.liver; i += 1) drawLumpCell(ctx, c, liver.x + (i - 1) * 7, liver.y + 2, 5, t, i);
    }
  }

  void o;
  return {
    rogue: { x: rogueX, y: sheetTop },
    lump: { x: rogueX, y: Math.max(lumpTop, sheetTop - 20) },
    haze: { x: inner + innerW * 0.82, y: hazeY },
    vessel: { x: inner + innerW * 0.3, y: vy },
    lumen: { x: inner + 24, y: by + 26 },
    liver,
  };
}

// -- The plant -------------------------------------------------------------------

/** A leaf, wilting as it is used up. */
export function drawLeaf(ctx, c, x, y, len, wid, ang, wear, col) {
  const col2 = wear < 0.5 ? mix(col, c.warning, wear * 2) : mix(c.warning, c.waste, (wear - 0.5) * 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang + wear * 0.5);
  const path = (k) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -wid * k, len, 0);
    ctx.quadraticCurveTo(len * 0.5, wid * k, 0, 0);
    ctx.closePath();
  };
  path(1.06);
  ctx.fillStyle = darken(col2, 0.32);
  ctx.fill();
  ctx.translate(0, -3);
  path(1);
  ctx.fillStyle = col2;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.quadraticCurveTo(len * 0.5, 1.5, len - 4, 0);
  ctx.strokeStyle = alpha(darken(col2, 0.4), 0.8);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A pot, the soil in it, and the stem that comes out. */
function drawPot(ctx, c, cx, base, w, o = {}) {
  const h = o.h ?? 86;
  const top = base - h;
  const pot = mix(c.s8, c.bgSurface, 0.24);
  const path = (dy) => {
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, top + 6 + dy);
    ctx.lineTo(cx + w / 2, top + 6 + dy);
    ctx.lineTo(cx + w / 2 - 14, base + dy);
    ctx.quadraticCurveTo(cx, base + 9 + dy, cx - w / 2 + 14, base + dy);
    ctx.closePath();
  };
  path(5);
  ctx.fillStyle = darken(pot, 0.35);
  ctx.fill();
  path(0);
  ctx.fillStyle = pot;
  ctx.fill();
  rr(ctx, cx - w / 2 - 7, top - 2, w + 14, 16, 6);
  ctx.fillStyle = darken(pot, 0.3);
  ctx.fill();
  rr(ctx, cx - w / 2 - 7, top - 5, w + 14, 16, 6);
  ctx.fillStyle = lighten(pot, 0.22);
  ctx.fill();
  ellipse(ctx, cx, top + 4, w / 2 - 4, 8);
  ctx.fillStyle = darken(c.wood, 0.62);
  ctx.fill();
  ellipse(ctx, cx - 14, top + 2, 12, 3.4, -0.2);
  ctx.fillStyle = alpha(lighten(c.wood, 0.2), 0.35);
  ctx.fill();
  return top + 4;
}

/** The meristem: the few cells at a tip that never stop being able to divide. */
export function drawMeristem(ctx, c, x, y, r, t, o = {}) {
  const col = reserveCol(c);
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + (o.ph ?? 0));
  const lift = Math.max(1.5, r * 0.23);
  ctx.save();
  if (o.glow) {
    ctx.beginPath();
    ctx.arc(x, y, r + 9 + pulse * 4, 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.16);
    ctx.fill();
  }
  for (const [dx, dy, kk] of [[-0.8, 0.5, 0.7], [0.8, 0.5, 0.7], [0, -0.6, 0.8]]) {
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r + lift, r * kk, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r, r * kk, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

/** A cross over a reserve that is not there: the sabotage, marked. */
export function drawGone(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.labelMuted, 0.45);
  ctx.lineWidth = Math.max(2, 2.5 * (r / 10));
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y - r * 0.55);
  ctx.lineTo(x + r * 0.55, y + r * 0.55);
  ctx.moveTo(x + r * 0.55, y - r * 0.55);
  ctx.lineTo(x - r * 0.55, y + r * 0.55);
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** A caterpillar, on its way up the stem. */
function drawCaterpillar(ctx, c, x, y, dir, t, k = 1) {
  const col = mix(c.s2, c.s3, 0.35);
  for (let i = 3; i >= 0; i -= 1) {
    const px = x + i * 11 * k * dir;
    const py = y + Math.sin(t * 5 + i) * 1.4;
    ctx.beginPath();
    ctx.arc(px, py + 2.5 * k, 8 * k, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 8 * k, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? col : mix(col, c.bgSurface, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - 3 * k * dir, py - 3 * k, 2.6 * k, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.6);
    ctx.fill();
  }
  const hx = x + 3 * 11 * k * dir;
  ctx.beginPath();
  ctx.moveTo(hx + 3 * k * dir, y - 7 * k);
  ctx.lineTo(hx + 7 * k * dir, y - 13 * k);
  ctx.moveTo(hx - 1 * k * dir, y - 7 * k);
  ctx.lineTo(hx - 1 * k * dir, y - 13 * k);
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hx + 5 * k * dir, y - 1 * k, 1.8 * k, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.7);
  ctx.fill();
}

/**
 * The plant with every meristem taken off it. Returns the anchors its tags
 * point at: the stem tip, the bitten leaf, and the flower bud.
 *
 * `o.reserve` is the state of the meristems: 'gone' (the default, the sabotage
 * this drawing was written for) crosses out the tip and the two side sites;
 * 'intact' draws real meristems there instead, for the panel that is about
 * where the reserve sits rather than whether it has one.
 */
export function drawPlant(ctx, c, box, app, t, o = {}) {
  // everything is measured from the box, so the same plant fills a big board or
  // a small panel without being redrawn
  const k = Math.min(box.w / 300, box.h / 300, 1.2);
  const cx = box.x + box.w / 2;
  const base = box.y + box.h - 12 * k;
  const potW = 168 * k, potH = 96 * k;
  const soil = drawPot(ctx, c, cx, base, potW, { h: potH });
  const stemH = 246 * k;
  const topY = soil - stemH;
  const green = mix(c.s3, c.bgSurface, 0.1);
  const dying = 1 - app.reserve / 100;

  // the stem, drooping as the reserve runs out
  ctx.save();
  ctx.strokeStyle = darken(mix(green, c.waste, dying * 0.8), 0.3);
  ctx.lineWidth = 13 * k;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, soil + 6 * k);
  ctx.quadraticCurveTo(cx + 6 * k * dying, soil - stemH * 0.5, cx + 20 * k * dying, topY + 20 * k);
  ctx.stroke();
  ctx.strokeStyle = mix(green, c.waste, dying * 0.8);
  ctx.lineWidth = 9 * k;
  ctx.stroke();
  ctx.restore();

  // the leaves that are left, and dashed outlines of the ones that are gone
  for (let i = 0; i < PLANT_LEAVES; i += 1) {
    const side = i % 2 ? 1 : -1;
    const yy = soil - 30 * k - i * 38 * k;
    const ang = -side * (1.02 - i * 0.07);
    if (app.day < LEAF_DROP[i]) {
      const wear = app.leafWear(i);
      drawLeaf(ctx, c, cx, yy, (78 - i * 4) * k, (28 - i) * k, ang, wear, green);
      if (i === 2 && app.bitten) {
        ctx.save();
        ctx.translate(cx, yy);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.arc(44 * k, -15 * k, 11 * k, 0, Math.PI * 2);
        ctx.arc(60 * k, -7 * k, 8 * k, 0, Math.PI * 2);
        ctx.fillStyle = darken(c.wood, 0.5);
        ctx.fill();
        ctx.restore();
      }
    } else {
      ctx.save();
      ctx.translate(cx, yy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(37 * k, -24 * k, 72 * k, 0);
      ctx.quadraticCurveTo(37 * k, 24 * k, 0, 0);
      ctx.closePath();
      ctx.strokeStyle = alpha(c.labelMuted, 0.34);
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // the tip, and either the meristems that are there or the marks where they
  // used to be. o.reserve picks which, so the reserve panel can show a plant
  // that still has them, and the sabotage panels one that has none.
  const tipX = cx + 20 * k * dying, tipY = topY + 20 * k;
  ctx.beginPath();
  ctx.ellipse(tipX, tipY, 7 * k, 5 * k, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.s3, c.bgSurface, 0.45);
  ctx.fill();
  const sites = [[tipX, tipY - 13 * k], [cx - 34 * k, soil - 74 * k], [cx + 38 * k, soil - 148 * k]];
  sites.forEach(([sx, sy], i) => {
    if (o.reserve === 'intact') drawMeristem(ctx, c, sx, sy, 8 * k, t, { ph: i * 1.3, glow: true });
    else drawGone(ctx, c, sx, sy, i === 0 ? 10 * k : 11 * k);
  });

  // the flower bud, which never opens without a meristem
  const budX = tipX + 26 * k, budY = tipY - 2 * k;
  ctx.beginPath();
  ctx.ellipse(budX, budY + 3 * k, 9 * k, 13 * k, 0.3, 0, Math.PI * 2);
  ctx.fillStyle = darken(mix(c.s3, c.waste, 0.4), 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(budX, budY, 9 * k, 13 * k, 0.3, 0, Math.PI * 2);
  ctx.fillStyle = o.reserve === 'intact' ? mix(c.s3, c.bgSurface, 0.1) : mix(c.s3, c.waste, 0.4);
  ctx.fill();
  if (o.reserve !== 'intact') {
    ctx.beginPath();
    ctx.moveTo(budX - 8 * k, budY - 4 * k);
    ctx.lineTo(budX, budY - 14 * k);
    ctx.lineTo(budX + 8 * k, budY - 4 * k);
    ctx.strokeStyle = alpha(c.bad, 0.8);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // the caterpillar, once it has arrived
  if (app.day >= CHEW_DAY) {
    const u = app.crawlU;
    drawCaterpillar(ctx, c, cx - 84 * k + u * 92 * k, soil - 120 * k - u * 74 * k, 1, t, k);
  }

  return {
    tip: { x: tipX, y: tipY },
    bud: { x: budX, y: budY },
    bite: { x: cx + 56 * k, y: soil - 106 * k },
    pot: { x: cx, y: base },
  };
}

// -- The animal --------------------------------------------------------------------

/**
 * The animal with one meristem, at its head, and none anywhere else. It stands
 * on the bench; the head grows over the year, the rest of the body ages, and a
 * wound in the tail never closes.
 */
export function drawCritter(ctx, c, box, app, t, o = {}) {
  // measured from the box, like the plant, so it fits a big board or a panel
  const k = Math.min(box.w / 340, box.h / 250, 1.15);
  const ground = box.y + box.h - 10 * k;
  const bx = box.x + box.w / 2 + 4 * k, by = ground - 104 * k;
  const rx = 96 * k, ry = 60 * k;
  const headR = 40 * k * app.head;
  const hx = bx - rx - headR + 16 * k, hy = by - 34 * k;
  const fur = mix(c.s5, c.waste, app.wear * 0.6);
  const belly = mix(c.s4, c.bgSurface, 0.3 + app.wear * 0.3);

  // tail
  const wag = Math.sin(t * 1.6) * 8 * k;
  ctx.beginPath();
  ctx.moveTo(bx + rx - 14 * k, by - 12 * k);
  ctx.quadraticCurveTo(bx + rx + 54 * k, by - 34 * k + wag, bx + rx + 80 * k, by - 84 * k + wag);
  ctx.strokeStyle = darken(fur, 0.32);
  ctx.lineWidth = 17 * k;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = fur;
  ctx.lineWidth = 12 * k;
  ctx.stroke();

  // legs
  for (const dx of [-58, -22, 22, 56]) {
    rr(ctx, bx + dx * k, by + ry - 14 * k, 21 * k, ground - (by + ry) + 16 * k, 9 * k);
    ctx.fillStyle = darken(fur, 0.3);
    ctx.fill();
    rr(ctx, bx + dx * k, by + ry - 17 * k, 21 * k, ground - (by + ry) + 16 * k, 9 * k);
    ctx.fillStyle = mix(fur, c.bgSurface, 0.15);
    ctx.fill();
  }

  // body
  ellipse(ctx, bx, by + 6 * k, rx + 4 * k, ry + 4 * k);
  ctx.fillStyle = darken(fur, 0.32);
  ctx.fill();
  ellipse(ctx, bx, by, rx, ry);
  ctx.fillStyle = fur;
  ctx.fill();
  ellipse(ctx, bx + 8 * k, by + 20 * k, rx * 0.6, ry * 0.46);
  ctx.fillStyle = belly;
  ctx.fill();
  ellipse(ctx, bx - 34 * k, by - 30 * k, 30 * k, 15 * k, -0.5);
  ctx.fillStyle = alpha(lighten(fur, 0.4), 0.4);
  ctx.fill();

  // the organs inside, fading as they age with nothing to replace them
  const fade = 1 - app.wear;
  for (const [dx, dy, r, col] of [[-6, 4, 15, c.s4], [34, 20, 11, c.s6], [-44, 22, 12, c.s2]]) {
    ctx.save();
    ctx.globalAlpha *= 0.35 + 0.65 * fade;
    ctx.beginPath();
    ctx.arc(bx + dx * k, by + dy * k, r * k, 0, Math.PI * 2);
    ctx.fillStyle = mix(col, c.bgSurface, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx + dx * k, by + dy * k, r * 0.55 * k, 0, Math.PI * 2);
    ctx.fillStyle = mix(col, c.bgSurface, 0.1);
    ctx.fill();
    ctx.restore();
  }

  // head, with the one meristem on it
  ellipse(ctx, hx, hy + 5 * k, headR + 4 * k, headR + 4 * k);
  ctx.fillStyle = darken(fur, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx, hy, headR, 0, Math.PI * 2);
  ctx.fillStyle = fur;
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, hx + sgn * headR * 0.78, hy - headR * 0.55, 13 * k, 9 * k, sgn * 0.5);
    ctx.fillStyle = darken(fur, 0.15);
    ctx.fill();
  }
  const droop = app.wear > 0.4;
  for (const sgn of [-1, 1]) {
    ellipse(ctx, hx + sgn * headR * 0.34, hy - headR * 0.1, 11 * k, 12 * k);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ellipse(ctx, hx + sgn * headR * 0.34 + 2 * k, hy - headR * 0.06, 5.5 * k, 6 * k);
    ctx.fillStyle = c.label;
    ctx.fill();
    if (droop) {
      ctx.beginPath();
      ctx.moveTo(hx + sgn * headR * 0.34 - 12 * k, hy - headR * 0.1 - 9 * k);
      ctx.quadraticCurveTo(hx + sgn * headR * 0.34, hy - headR * 0.1 - 15 * k, hx + sgn * headR * 0.34 + 12 * k, hy - headR * 0.1 - 8 * k);
      ctx.strokeStyle = darken(fur, 0.3);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  ctx.beginPath();
  if (app.wound) ctx.arc(hx, hy + headR * 0.45, 9 * k, 1.1 * Math.PI, 1.9 * Math.PI);
  else ctx.arc(hx, hy + headR * 0.4, 11 * k, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.strokeStyle = darken(fur, 0.66);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  drawMeristem(ctx, c, hx, hy - headR - 6 * k, 11 * k, t, { glow: true });

  // the wound in the tail: it opens and stays open
  if (app.wound) {
    const wx = bx + rx + 30 * k, wy = by - 30 * k;
    const gap = app.woundOpen;
    const dip = (2 + gap * 7) * k;   // how far the gash hangs open
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(-0.62);
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-24 * k, sgn * (5 + gap * 7) * k);
      ctx.quadraticCurveTo(0, sgn * (10 + gap * 12) * k, 24 * k, sgn * (6 + gap * 8) * k);
      ctx.strokeStyle = darken(fur, 0.28);
      ctx.lineWidth = 9 * k;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-24 * k, 0);
    ctx.quadraticCurveTo(0, dip, 24 * k, 0);
    ctx.strokeStyle = rogueCol(c);
    ctx.lineWidth = 8 * k;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-20 * k, -1.5 * k);
    ctx.quadraticCurveTo(0, dip - 2 * k, 20 * k, -1.5 * k);
    ctx.strokeStyle = lighten(rogueCol(c), 0.35);
    ctx.lineWidth = 3 * k;
    ctx.stroke();
    ctx.restore();
  }

  void o;
  return {
    head: { x: hx, y: hy - headR - 6 * k },
    tail: { x: bx + rx + 30 * k, y: by - 30 * k },
    body: { x: bx, y: by },
  };
}

/** A tissue macrophage from Book V.3, drawn with that lesson's own face. */
export function drawDefender(ctx, c, x, y, r, mood, t) {
  const wob = 0.09 + 0.04 * Math.sin(t * 1.4 + x * 0.02);
  ellipse(ctx, x, y + 4, r * 1.02, r * 0.96);
  ctx.fillStyle = darken(cytoCol(c), 0.3);
  ctx.fill();
  ellipse(ctx, x, y, r, r * 0.94);
  ctx.fillStyle = cytoCol(c);
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.36, r * 0.2, -0.5);
  ctx.fillStyle = lighten(cytoHi(c), 0.4);
  ctx.fill();
  drawCellFace(ctx, c, x, y - r * 0.06, r * 0.92, mood, t);
}
