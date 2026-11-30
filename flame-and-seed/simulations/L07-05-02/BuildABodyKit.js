/**
 * BuildABodyKit - the L07-05-02 model and the shared drawings for the Build a
 * Body family: BuildABodyScene-leaf (observe: staff a leaf with the right
 * cells and read what it makes and moves), -leaf-labelled (explain: the leaf's
 * tissues, one paragraph each) and -no-xylem (what-if: the same plant with and
 * without its water pipes). Not a scene: nothing here extends a base
 * simulation and no scene class is exported.
 *
 * Numbers are ours, and the ones the lesson leans on are real. A dorsiventral
 * leaf blade is about 0.15 mm thick, and the section is drawn at the Lens's
 * hundred times, so the 0.15 mm of leaf we show fills a panel. One moong leaf
 * in full sun makes about 0.20 g of sugar a day and passes about 1.2 g of water
 * a day up the xylem to the rest of the plant; almost all of its sugar leaves
 * by the phloem. That 1:6 sugar-to-water pair is the LEAF's own ratio: a leaf
 * fixes roughly 20 umol of CO2 per m2 per second and loses about 200 umol of
 * water vapour over the same stomata, so one gram of sugar per six or seven
 * grams of water is what one leaf does. Whole-canopy figures are far worse -
 * they count every drop the soil and the whole plant lose - and must not be
 * used to check this pair. A shoot tip adds about 3 mm a day and a root tip about 2 mm,
 * so a week is 20 mm and 15 mm. Without pipes, water moves by diffusion a few
 * millimetres and the plant stops there; with them it climbs into the trees.
 *
 * Colours come from the theme only: c.water is the water pipe, c.broth is the
 * palette's glucose token and so is the sugar pipe, c.s3 is a green cell.
 */
import {
  pill, rr, ellipse, blob, font, mix, lighten, darken, alpha,
  drawCard, mulberry32, outBack, leader,
} from '../shared/StoryKit.js';

const TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Clamp to a range; exported so the scenes can use the same one. */
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, u) => a + (b - a) * u;

/** How long a day run and a week run take on screen, in seconds. */
export const DAY_S = 2.8;
export const WEEK_S = 4.4;

/** Sugar one palisade cell makes in full sun, grams a day. Eight fill the layer. */
export const SUGAR_PER_GREEN = 0.025;
/** CO2 only leaks through the wax coat: this share of what the open pores give. */
export const PORE_SHARE = 0.2;
/** Water the xylem brings up to the leaf and on to the plant, grams a day. */
export const WATER_G = 1.2;
/** The share of the leaf's sugar the phloem carries away. */
export const OUT_SHARE = 0.9;
/** A week at each tip, millimetres. */
export const SHOOT_MM = 20, ROOT_MM = 15;

/** The six cell types in the bin, in the order the section holds them. */
export const CELLS = {
  skin: { key: 'skin', name: 'skin cell', short: 'skin', col: 's2', job: 'water in' },
  green: { key: 'green', name: 'green cell', short: 'green', col: 's3', job: 'sugar' },
  spongy: { key: 'spongy', name: 'spongy cell', short: 'spongy', col: 's8', job: 'air gaps' },
  pore: { key: 'pore', name: 'pore cell', short: 'pore', col: 's7', job: 'gas in' },
  xylem: { key: 'xylem', name: 'water-pipe cell', short: 'xylem', col: 's1', job: 'water up' },
  phloem: { key: 'phloem', name: 'sugar-pipe cell', short: 'phloem', col: 's4', job: 'sugar out' },
};
export const BIN_KEYS = ['skin', 'green', 'spongy', 'pore', 'xylem', 'phloem'];
/** The seventh cell, and it is not in the bin: it lives in the plant already. */
export const MERISTEM = { key: 'meristem', name: 'dividing cell', short: 'dividing', col: 's5', job: 'new cells' };

/** Where the observe scene puts things: the section between the plant and the
 *  readouts, with a tag gutter down its left edge, and the seven bin cards in a
 *  row along the bottom, the way a tray of parts sits on a bench. */
export const BOXES = {
  plant: { x: 12, y: 40, w: 140, h: 320 },
  sec: { x: 160, y: 40, w: 344, h: 320 },
  read: { x: 512, y: 40, w: 156, h: 320 },
  binHead: 380,
  binY: 394,
  binH: 84,
  binW: 88,
  binGap: 6,
  binX: 14,
  hint: 502,
};
/** The what-if's own arrangement: a plant, a height gauge and a result card. */
export const WT = {
  groundY: 432,
  plantX: 292,
  gauge: { x: 40, y: 72, w: 96, h: 344 },
  card: { x: 448, y: 68, w: 218, h: 356 },
  hint: 502,
};

/** The explain scene's own arrangement: a bigger section, a magnifier and a note card. */
export const LAB = {
  sec: sectionLayout({ x: 22, y: 44, w: 396, h: 372 }),
  card: { x: 16, y: 38, w: 408, h: 384 },
  inset: { x: 442, y: 42, w: 224, h: 224 },
  notes: { x: 442, y: 284, w: 224, h: 150 },
  hint: 450,
};

/** The seven bin cards, laid out in a row along the bottom of the bench. */
export function binBoxes() {
  return [...BIN_KEYS, 'meristem'].map((_, i) => ({
    x: BOXES.binX + i * (BOXES.binW + BOXES.binGap),
    y: BOXES.binY, w: BOXES.binW, h: BOXES.binH,
  }));
}

/**
 * The bands of a leaf section inside a box, top to bottom, and the tap rects,
 * so a scene and its drawing can never disagree about where a place is.
 */
export function sectionLayout(box) {
  const { x, y, w } = box;
  const gut = 76;                       // the tag gutter
  const inX = x + gut + 4, inW = w - gut - 18;
  const head = 32;
  const face = { y: y + head, h: 30 };
  const top = { y: face.y + face.h, h: 80 };
  const spongy = { y: top.y + top.h, h: 84 };
  const low = { y: spongy.y + spongy.h, h: 30 };
  const vein = { y: spongy.y + 38, h: 46 };
  const zones = {
    face: { x: inX, y: face.y, w: inW, h: face.h, name: 'top face' },
    top: { x: inX, y: top.y, w: inW, h: top.h, name: 'top layer' },
    spongy: { x: inX, y: spongy.y, w: inW, h: spongy.h - 42, name: 'gap layer' },
    xylem: { x: inX, y: vein.y, w: inW, h: 22, name: 'water pipe' },
    phloem: { x: inX, y: vein.y + 24, w: inW, h: 22, name: 'sugar pipe' },
    pore: { x: inX + inW * 0.36, y: low.y, w: inW * 0.28, h: low.h, name: 'mouth' },
    low: { x: inX, y: low.y, w: inW, h: low.h, name: 'bottom face' },
  };
  return { x, y, w, h: box.h, gut, inX, inW, head, face, top, spongy, low, vein, zones, tagX: x + gut - 4 };
}

/** The whole-plant panel: a slim seedling in a bed of soil, with its two tips. */
export function plantLayout(box) {
  const soilY = box.y + 196;
  const stemX = box.x + box.w / 2;
  return {
    x: box.x, y: box.y, w: box.w, h: box.h, soilY, stemX,
    tip: { x: stemX - 38, y: box.y + 28, w: 76, h: 38, name: 'shoot tip' },
    stem: { x: stemX - 11, y: box.y + 66, w: 22, h: soilY - (box.y + 66) },
    root: { x: stemX - 34, y: soilY + 6, w: 68, h: 34, name: 'root' },
    rootTip: { x: stemX - 32, y: soilY + 44, w: 64, h: 26, name: 'root tip' },
  };
}

/** Readouts: the four the slide names, with the units they are read in. */
export const ROWS = [
  { key: 'sugar', name: 'sugar made', unit: 'g a day' },
  { key: 'water', name: 'water arriving', unit: 'g a day' },
  { key: 'out', name: 'sugar leaving', unit: 'g a day' },
  { key: 'grow', name: 'growth at the tip', unit: 'mm a week' },
];

/** The phase a run is in, as a 0..1 progress, so the drawings share one clock. */
export const PHASES = { light: 0.08, gas: 0.34, water: 0.62, sugar: 0.86 };

/** The places, in the order a tap is tested: the small ones win. */
const TAP_ORDER = ['xylem', 'phloem', 'pore', 'top', 'spongy', 'face', 'low'];
/** Which cell each place wants, so a right tap can be ticked. */
export const WANTS = {
  face: 'skin', top: 'green', spongy: 'spongy', low: 'skin', pore: 'pore',
  xylem: 'xylem', phloem: 'phloem', stemtip: 'meristem', roottip: 'meristem',
  root: 'green',
};

/** What each earlier beat of the observe scene already put in the leaf. */
/**
 * What each earlier beat of the observe scene already put in the leaf, so a beat
 * mounted on its own shows the work the slide has already asked for. The spongy
 * layer is on from the vein beat: the slide never asks for it, and a leaf with
 * an empty middle reads as broken rather than as a build in progress.
 */
const DONE2 = [['top', 'green'], ['face', 'skin'], ['low', 'skin']];
const DONE3 = [...DONE2, ['pore', 'pore'], ['spongy', 'spongy']];
const DONE4 = [...DONE3, ['xylem', 'xylem'], ['phloem', 'phloem']];
export const PRIOR = {
  2: DONE2,
  3: DONE3,
  4: DONE4,
  5: [...DONE4, ['stemtip', 'meristem'], ['roottip', 'meristem']],
};

/**
 * The leaf, staffed or not. One cell type per place, and the eight palisade
 * cells are the leaf's stock of green: put one in the root and seven are left
 * in the top layer, with a gap you can see. A run's numbers come from what is
 * in the leaf at the moment it lands, so the readouts never show a number the
 * leaf cannot make.
 */
export class Leaf {
  constructor() { this.reset(0); }

  reset(stage) {
    this.stage = stage;
    this.at = {};
    for (const [zone, key] of PRIOR[stage] ?? []) this.at[zone] = key;
    this.run = null;
    this.landed = false;      // a run has finished since the last placement
    this.moved = false;       // the green cell has been put where it cannot work
    this.wasWeek = false;     // the last run was a week, so the card header says so
    this.grew = 0;            // 0..1, how far the week run has grown the plant
    return this;
  }

  get busy() { return this.run != null; }
  /** Progress of the run now, 0..1; 0 when idle. */
  get p() { return this.run ? clamp01(this.run.t / this.run.dur) : 0; }
  get week() { return this.run ? this.run.week : false; }

  /** Place a cell, or take it out again by placing nothing. */
  place(zone, key) {
    if (this.busy || !zone) return false;
    if (this.at[zone] === key) return false;
    this.at[zone] = key || undefined;
    this.landed = false;
    if (key === 'green' && zone === 'root') this.moved = true;
    if (!key && zone === 'root') this.moved = false;
    return true;
  }

  /** A cell in a place that has no use for it. */
  wrong(zone) {
    const key = this.at[zone];
    return !!key && WANTS[zone] !== key;
  }

  /** Palisade cells still in the top layer: eight, less any that went to the root. */
  greenCount() {
    if (this.at.top !== 'green') return 0;
    return this.at.root === 'green' ? 7 : 8;
  }

  /** Everything the leaf would make and move in a day, from what is in it now. */
  measure() {
    const n = this.greenCount();
    const gas = (this.at.pore === 'pore' ? 1 : PORE_SHARE) * (this.at.spongy === 'spongy' ? 1 : 0.6);
    const sugar = n * SUGAR_PER_GREEN * gas;
    const kept = this.at.face === 'skin' && this.at.low === 'skin' ? 1 : 0.7;
    const water = this.at.xylem === 'xylem' ? WATER_G * kept : 0;
    const out = this.at.phloem === 'phloem' ? sugar * OUT_SHARE : 0;
    return {
      sugar, water, out,
      grow: this.at.stemtip === 'meristem' ? SHOOT_MM : 0,
      growRoot: this.at.roottip === 'meristem' ? ROOT_MM : 0,
      greenInRoot: this.at.root === 'green' ? 1 : 0,
    };
  }

  /** Start a run: a day, or a week when the tips are in. */
  go(week) {
    if (this.busy) return this;
    this.run = { week: !!week, t: 0, dur: week ? WEEK_S : DAY_S, next: 0 };
    this.wasWeek = !!week;
    this.grew = 0;
    return this;
  }

  /**
   * Advance the run. Returns the name of the phase that just ended, or null, and
   * 'land' on the frame the readings arrive.
   */
  step(d) {
    const r = this.run;
    if (!r) return null;
    r.t += d;
    const p = clamp01(r.t / r.dur);
    let ev = null;
    if (r.week) {
      const day = Math.min(7, Math.floor(p * 7) + 1);
      if (day !== r.next) { r.next = day; ev = 'day'; }
    } else {
      for (const [name, at] of Object.entries(PHASES)) {
        if (p >= at && r.next < at) { r.next = at; ev = name; }
      }
    }
    if (p >= 1) {
      this.run = null;
      this.landed = true;
      this.grew = 1;
      ev = 'land';
    }
    return ev;
  }
}

/**
 * The what-if plant: the same seedling with and without its water pipes. The
 * run is a year of growth and height is the whole result, so it is read off a
 * gauge in decades, from a millimetre to a hundred metres.
 */
export class Plant {
  constructor() { this.reset(true); }

  reset(pipes) {
    this.pipes = !!pipes;
    this.h = 0.003;                  // metres: a just-germinated seed, 3 mm up
    this.target = this.pipes ? 12 : 0.003;
    this.dry = 0;                    // 0..1, how much of the plant has died back
    this.t = 0;
    this.run = null;
    return this;
  }

  go() {
    if (this.run) return this;
    this.t = 0;
    this.run = { t: 0, dur: 3.4 };
    return this;
  }

  step(d) {
    const r = this.run;
    if (!r) return null;
    r.t += d;
    this.t = clamp01(r.t / r.dur);
    let ev = null;
    if (this.pipes) {
      // easy ground: a whole year of steady growth, eased so the tip keeps
      // moving to the last frame instead of arriving early and hanging
      const u = clamp01((this.t - 0.06) / 0.88);
      this.h = lerp(0.003, this.target, u * u * (3 - 2 * u));
      this.dry = 0;
    } else {
      // diffusion only: a few millimetres, and then nothing
      this.h = 0.003;
      this.dry = clamp01((this.t - 0.28) / 0.45);
    }
    if (this.t >= 1) { this.run = null; ev = 'land'; }
    return ev;
  }

  get busy() { return this.run != null; }
}

// -- Molecules and small marks ------------------------------------------------

/** A sugar bead: the glucose token, as a little ringed hexagon. */
export function drawBead(ctx, c, x, y, r, col = c.broth, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  for (const [k, style] of [[1, darken(col, 0.3)], [0.76, col]]) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const th = (i / 6) * TAU;
      const px = x + Math.cos(th) * r * k, py = y + Math.sin(th) * r * k;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = style;
    ctx.fill();
  }
  ctx.restore();
}

/** A water bead: a drop, the water token. */
export function drawDrop(ctx, c, x, y, r, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.3);
  ctx.quadraticCurveTo(x + r * 0.85, y - r * 0.1, x + r * 0.55, y + r * 0.5);
  ctx.quadraticCurveTo(x, y + r * 1.1, x - r * 0.55, y + r * 0.5);
  ctx.quadraticCurveTo(x - r * 0.85, y - r * 0.1, x, y - r * 1.3);
  ctx.closePath();
  ctx.fillStyle = c.water;
  ctx.fill();
  ellipse(ctx, x - r * 0.2, y + r * 0.16, r * 0.2, r * 0.28, -0.5);
  ctx.fillStyle = lighten(c.water, 0.55);
  ctx.fill();
  ctx.restore();
}

/** A CO2 molecule: a carbon between two oxygens, as three touching discs. */
export function drawCo2(ctx, c, x, y, r, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  for (const [dx, dy, cc] of [[-r, 0, c.s7], [0, -r * 0.5, c.labelMuted], [r, 0, c.s7]]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r * 0.62, 0, TAU);
    ctx.fillStyle = cc;
    ctx.fill();
  }
  ctx.restore();
}

/** An O2 molecule: a joined pair. */
export function drawO2(ctx, c, x, y, r, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  for (const dx of [-r * 0.52, r * 0.52]) {
    ctx.beginPath();
    ctx.arc(x + dx, y, r * 0.66, 0, TAU);
    ctx.fillStyle = c.accent;
    ctx.fill();
  }
  ctx.restore();
}

export function crossMark(ctx, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
  ctx.stroke();
  ctx.restore();
}

export function tickMark(ctx, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x - r * 0.2, y + r * 0.8);
  ctx.lineTo(x + r, y - r * 0.8);
  ctx.stroke();
  ctx.restore();
}

/** A short up or down arrow, drawn as strokes. dir 1 is up. */
export function arrowMark(ctx, x, y, dir, col, s = 8) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + s * dir);
  ctx.lineTo(x, y - s * dir);
  ctx.moveTo(x - 5, y - s * dir + 5 * dir);
  ctx.lineTo(x, y - s * dir);
  ctx.lineTo(x + 5, y - s * dir + 5 * dir);
  ctx.stroke();
  ctx.restore();
}

/** A little face on a cell, so a layer of them reads as living tissue. */
export function face(ctx, c, x, y, r, mood, col) {
  const ink = darken(col, 0.7);
  for (const s of [-1, 1]) {
    if (mood === 'oops') {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.3 - 3.5, y - 4); ctx.lineTo(x + s * r * 0.3 + 3.5, y);
      ctx.moveTo(x + s * r * 0.3 + 3.5, y - 4); ctx.lineTo(x + s * r * 0.3 - 3.5, y);
      ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * r * 0.32, y, r * 0.11, r * 0.15);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === 'oops') ctx.arc(x, y + r * 0.5, r * 0.2, Math.PI * 1.15, Math.PI * 1.85);
  else if (mood === 'strain') ctx.arc(x, y + r * 0.42, r * 0.18, 0.1 * Math.PI, 0.9 * Math.PI);
  else ctx.arc(x, y + r * 0.2, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  ctx.stroke();
}

// -- One cell, of any of the six kinds ----------------------------------------

/**
 * A single cell of the given kind, filling the box (x, y, w, h).
 * o: { t, mood, n, a (alpha), face (bool), flow (0..1), seed, outside }
 * Every cell is a flat fill, a darker cushion under it and one lighter
 * highlight, in that order, so a layer of them reads as tissue.
 */
export function drawCell(ctx, c, key, x, y, w, h, o = {}) {
  const meta = CELLS[key] ?? CELLS.skin;
  const col = o.col ?? c[meta.col];
  const t = o.t ?? 0;
  ctx.save();
  ctx.globalAlpha *= o.a ?? 1;
  if (key === 'skin') drawSkinCell(ctx, c, x, y, w, h, col, o);
  else if (key === 'green') drawGreenCell(ctx, c, x, y, w, h, col, o);
  else if (key === 'spongy') drawSpongyCell(ctx, c, x, y, w, h, col, o);
  else if (key === 'pore') drawPoreCell(ctx, c, x, y, w, h, col, t);
  else if (key === 'xylem') drawXylemCell(ctx, c, x, y, w, h, col, o);
  else if (key === 'phloem') drawPhloemCell(ctx, c, x, y, w, h, col, o);
  else drawDividingCell(ctx, c, x, y, w, h, col, t, o);
  ctx.restore();
}

/** A skin cell: flat, and wearing its wax coat along the outside edge. */
function drawSkinCell(ctx, c, x, y, w, h, col, o) {
  rr(ctx, x + 1, y + 3, w - 2, h - 4, 6);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  rr(ctx, x + 1, y + 1, w - 2, h - 4, 6);
  ctx.fillStyle = mix(col, c.bgSurface, 0.18);
  ctx.fill();
  const wy = o.outside === 'bottom' ? y + h - 9 : y + 1;
  rr(ctx, x + 3, wy, w - 6, 5, 2.5);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  if (o.face && w > 34) face(ctx, c, x + w / 2, y + h * 0.62, w * 0.3, o.mood ?? 'happy', col);
}

/** A palisade cell: tall, packed with chloroplasts. */
function drawGreenCell(ctx, c, x, y, w, h, col, o) {
  rr(ctx, x + 1, y + 4, w - 2, h - 5, 7);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  rr(ctx, x + 1, y + 1, w - 2, h - 5, 7);
  ctx.fillStyle = mix(col, c.bgSurface, 0.12);
  ctx.fill();
  ellipse(ctx, x + w * 0.5, y + 6, w * 0.24, 3, 0);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  // the chloroplasts: two neat columns of discs, the cell's reason for being
  const rowsN = clamp(Math.floor((h - 16) / 12), 2, 5);
  for (let i = 0; i < rowsN; i++) {
    for (const s of [-1, 1]) {
      const cx = x + w / 2 + s * w * 0.2;
      const cy = y + 12 + ((h - 20) * i) / (rowsN - 1);
      ellipse(ctx, cx, cy, w * 0.14, 2.6, s * 0.5);
      ctx.fillStyle = darken(c.s3, 0.12);
      ctx.fill();
      ellipse(ctx, cx - 0.8, cy - 0.7, w * 0.07, 1.2, s * 0.5);
      ctx.fillStyle = lighten(c.s3, 0.45);
      ctx.fill();
    }
  }
  if (o.face && w > 34) face(ctx, c, x + w / 2, y + h - 11, w * 0.28, o.mood ?? 'happy', col);
}

/** A spongy cell: round, and sitting in air. */
function drawSpongyCell(ctx, c, x, y, w, h, col, o) {
  const rx = w * 0.36, ry = h * 0.4;
  blob(ctx, x + w / 2, y + h * 0.56 + 3, rx, ry, 6, 0.09, (o.t ?? 0) * 0.7 + x);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  blob(ctx, x + w / 2, y + h * 0.56, rx, ry, 6, 0.09, (o.t ?? 0) * 0.7 + x);
  ctx.fillStyle = mix(col, c.bgSurface, 0.2);
  ctx.fill();
  ellipse(ctx, x + w / 2 - rx * 0.3, y + h * 0.56 - ry * 0.4, rx * 0.34, ry * 0.2, -0.4);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  if (o.face && w > 36) face(ctx, c, x + w / 2, y + h * 0.6, w * 0.24, o.mood ?? 'happy', col);
}

/** A pair of pore cells, two beans with a slit between them, opening by turgor. */
function drawPoreCell(ctx, c, x, y, w, h, col, t) {
  const open = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 1.6));
  const slit = w * 0.2 * open;
  for (const s of [-1, 1]) {
    const cx = x + w / 2 + s * (slit / 2 + w * 0.26);
    rr(ctx, cx - w * 0.24, y + 3, w * 0.24, h - 5, 9);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, cx - w * 0.24, y + 1, w * 0.24, h - 5, 9);
    ctx.fillStyle = mix(col, c.bgSurface, 0.18);
    ctx.fill();
    ellipse(ctx, cx - w * 0.05, y + 7, w * 0.1, 3, -0.3);
    ctx.fillStyle = lighten(col, 0.4);
    ctx.fill();
  }
}

/** A water-pipe cell: dead, so only the wall is drawn and the middle is empty. */
function drawXylemCell(ctx, c, x, y, w, h, col, o) {
  const pad = Math.min(w, h) * 0.2;
  rr(ctx, x + 2, y + 3, w - 4, h - 4, 8);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  rr(ctx, x + 2, y + 1, w - 4, h - 4, 8);
  ctx.fillStyle = mix(col, c.bgSurface, 0.1);
  ctx.fill();
  // the lumen: hollow, and that is the whole point of a dead tube
  rr(ctx, x + pad, y + pad * 0.7, w - pad * 2, h - 3 - pad * 0.7, Math.max(3, pad * 0.6));
  ctx.fillStyle = mix(c.bgDeep, col, 0.16);
  ctx.fill();
  if (o.flow > 0.02) {
    const ph = (o.flow * 1.6 + (o.seed ?? 0.5)) % 1;
    drawDrop(ctx, c, x + w / 2, lerp(y + h - pad, y + pad, ph), Math.min(w, h) * 0.15);
  }
}

/** A sugar-pipe cell: alive, so it carries a nucleus and a sieve plate. */
function drawPhloemCell(ctx, c, x, y, w, h, col, o) {
  const pad = Math.min(w, h) * 0.18;
  rr(ctx, x + 2, y + 3, w - 4, h - 4, 8);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  rr(ctx, x + 2, y + 1, w - 4, h - 4, 8);
  ctx.fillStyle = mix(col, c.bgSurface, 0.14);
  ctx.fill();
  ellipse(ctx, x + w * 0.34, y + h * 0.5, Math.min(w, h) * 0.15, Math.min(w, h) * 0.12, 0);
  ctx.fillStyle = lighten(c.s5, 0.35);
  ctx.fill();
  // the sieve plate: the cross wall between one cell and the next
  ctx.strokeStyle = alpha(c.bgDeep, 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const yy = y + pad * 0.9 + (i * (h - pad * 1.8)) / 2;
    ctx.moveTo(x + w - 2.5, yy);
    ctx.lineTo(x + w - 2.5, yy + 3);
  }
  ctx.stroke();
  if (o.flow > 0.02) {
    const ph = (o.flow * 1.5 + (o.seed ?? 0.2)) % 1;
    drawBead(ctx, c, x + w / 2, lerp(y + pad, y + h - pad, ph), Math.min(w, h) * 0.16);
  }
}

/** A dividing cell: pinched into two, which is all a meristem does. */
function drawDividingCell(ctx, c, x, y, w, h, col, t, o) {
  const split = 0.5 + 0.5 * Math.sin((o.clock ?? t) * 2.2);
  const gap = w * 0.1 * split;
  for (const s of [-1, 1]) {
    const cx = x + w / 2 + s * (gap / 2 + w * 0.2);
    ctx.beginPath();
    ctx.ellipse(cx, y + h / 2 + 3, w * 0.22, h * 0.4, 0, 0, TAU);
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, y + h / 2, w * 0.22, h * 0.4, 0, 0, TAU);
    ctx.fillStyle = mix(col, c.bgSurface, 0.16);
    ctx.fill();
    ellipse(ctx, cx - w * 0.07, y + h * 0.34, w * 0.09, h * 0.1, -0.4);
    ctx.fillStyle = lighten(col, 0.42);
    ctx.fill();
  }
  if (split > 0.75) {
    ctx.strokeStyle = alpha(c.label, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 4); ctx.lineTo(x + w / 2, y + h - 4);
    ctx.stroke();
  }
}

/** An empty place waiting for a cell: a dashed outline that breathes. */
function drawEmpty(ctx, c, x, y, w, h, a, t) {
  if (a <= 0.22) return;
  ctx.save();
  ctx.globalAlpha *= a * (0.75 + 0.25 * Math.sin(t * 3));
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 5]);
  ctx.lineCap = 'round';
  rr(ctx, x + 2, y + 2, w - 4, h - 4, 7);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// -- The leaf section ---------------------------------------------------------

/** How many cells fit across a band, and how wide one is. */
function rowOf(lay, n) {
  const w = lay.inW / n;
  return { w, xs: Array.from({ length: n }, (_, i) => lay.inX + i * w) };
}

/** The slice the bands sit in: a piece of leaf with a bright cut edge. */
function drawSlab(ctx, c, lay, lit) {
  const y0 = lay.face.y - 7, y1 = lay.low.y + lay.low.h + 7;
  const x0 = lay.inX - 9, ww = lay.inW + 18;
  rr(ctx, x0, y0 + 6, ww, y1 - y0, 18);
  ctx.fillStyle = alpha(c.bgDeep, 0.5);
  ctx.fill();
  rr(ctx, x0, y0, ww, y1 - y0, 18);
  ctx.fillStyle = mix(c.bgSurface, c.s3, lit ? 0.14 : 0.07);
  ctx.fill();
  ctx.strokeStyle = alpha(lighten(c.s3, 0.35), lit ? 0.8 : 0.5);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/**
 * The whole leaf cross-section, at the Lens's hundred times.
 * o: { leaf, t, lit (bool), focus (a place name or null), run (bool) }
 */
export function drawSection(ctx, c, lay, o) {
  const leaf = o.leaf;
  const t = o.t ?? 0;
  const p = o.run ? leaf.p : 0;
  const lit = !!o.lit;
  const focus = o.focus ?? null;
  const dim = (zone) => !!focus && focus !== zone;
  drawSlab(ctx, c, lay, lit);

  // the wax coat on each face, as a lit lip along the cut edge
  for (const yy of [lay.face.y + 2, lay.low.y + lay.low.h - 4]) {
    rr(ctx, lay.inX - 7, yy, lay.inW + 14, 4, 2);
    ctx.fillStyle = alpha(c.s2, lit ? 0.9 : 0.6);
    ctx.fill();
  }

  // -- the top face, one cell thick
  const face = rowOf(lay, 9);
  face.xs.forEach((x) => {
    if (leaf.at.face) drawCell(ctx, c, leaf.at.face, x + 1, lay.face.y, face.w - 2, lay.face.h, { t, a: dim('face') ? 0.45 : 1 });
    else drawEmpty(ctx, c, x + 1, lay.face.y, face.w - 2, lay.face.h, focus === 'face' ? 0.55 : 0.24, t);
  });

  // -- the palisade: tall green cells, the ones that make the sugar
  const top = rowOf(lay, 8);
  const gone = leaf.at.root === 'green' ? 1 : 0;   // the one the learner moved
  top.xs.forEach((x, i) => {
    if (!leaf.at.top) { drawEmpty(ctx, c, x + 1, lay.top.y, top.w - 2, lay.top.h, focus === 'top' ? 0.55 : 0.24, t); return; }
    if (i >= top.xs.length - gone) { drawEmpty(ctx, c, x + 1, lay.top.y, top.w - 2, lay.top.h, 0.5, t); return; }
    drawCell(ctx, c, 'green', x + 1, lay.top.y, top.w - 2, lay.top.h, { t, a: dim('top') ? 0.45 : 1 });
  });
  if (leaf.at.top && p > PHASES.sugar) {
    // the sugar forming in the palisade, before it goes anywhere
    for (let i = 0; i < 5; i++) {
      const u = clamp01((p - PHASES.sugar) * 5 - i * 0.12);
      if (u <= 0) continue;
      drawBead(ctx, c, lay.inX + lay.inW * (0.16 + i * 0.17), lay.top.y + lay.top.h * 0.55, 4.4, c.broth, Math.sin(u * Math.PI));
    }
  }

  // -- the spongy layer: round cells and the air between them
  const sp = rowOf(lay, 7);
  const spH = lay.vein.y - lay.spongy.y - 8;
  sp.xs.forEach((x) => {
    if (!leaf.at.spongy) { drawEmpty(ctx, c, x + 2, lay.spongy.y + 4, sp.w - 4, spH, focus === 'spongy' ? 0.55 : 0.24, t); return; }
    drawCell(ctx, c, 'spongy', x + 2, lay.spongy.y + 4, sp.w - 4, spH, { t, a: dim('spongy') ? 0.45 : 1 });
  });

  // -- the vein: the water pipe above, the sugar pipe below
  drawVein(ctx, c, lay, leaf, { t, p, dim });

  // -- the bottom face, with the mouth in it
  const low = rowOf(lay, 9);
  low.xs.forEach((x) => {
    const mid = x + low.w / 2;
    const inPore = mid > lay.zones.pore.x && mid < lay.zones.pore.x + lay.zones.pore.w;
    if (inPore && leaf.at.pore) drawCell(ctx, c, 'pore', x + 1, lay.low.y, low.w - 2, low.h, { t });
    else if (leaf.at.low) drawCell(ctx, c, leaf.at.low, x + 1, lay.low.y, low.w - 2, low.h, { t, outside: 'bottom', a: dim('low') ? 0.45 : 1 });
    else drawEmpty(ctx, c, x + 1, lay.low.y, low.w - 2, low.h, focus === 'low' ? 0.55 : 0.24, t);
  });

  drawGas(ctx, c, lay, leaf, p);
  if (o.tags !== false) drawTags(ctx, c, lay, leaf, o);
}

/**
 * The vein drawn across the section: one long tube above the other, each a
 * chain of dead or living cells end to end, with the cross walls between.
 */
function drawVein(ctx, c, lay, leaf, o) {
  const { t, p, dim } = o;
  const vx = lay.inX - 7, vw = lay.inW + 14;
  const vy = lay.vein.y, vh = lay.vein.h;
  // the bundle, with its sheath of cells round it
  rr(ctx, vx, vy + 6, vw, vh, 16);
  ctx.fillStyle = alpha(c.bgDeep, 0.55);
  ctx.fill();
  rr(ctx, vx, vy, vw, vh, 16);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.28);
  ctx.fill();
  ctx.strokeStyle = alpha(c.s8, 0.65);
  ctx.lineWidth = 3;
  ctx.stroke();
  const nb = 8;
  const bw = (vw - 8) / nb;
  for (let i = 0; i < nb; i++) {
    const x = vx + 4 + i * bw;
    const flowX = p > PHASES.water ? clamp01((p - PHASES.water) * 2.4 - i * 0.06) : 0;
    const flowP = p > PHASES.sugar ? clamp01((p - PHASES.sugar) * 2.1 - i * 0.05) : 0;
    if (leaf.at.xylem) drawCell(ctx, c, 'xylem', x, vy + 5, bw - 1, 17, { t, a: dim('xylem') ? 0.45 : 1, flow: flowX, seed: 0.35 });
    else drawEmpty(ctx, c, x, vy + 5, bw - 1, 17, 0.24, t);
    if (leaf.at.phloem) drawCell(ctx, c, 'phloem', x, vy + 25, bw - 1, 16, { t, a: dim('phloem') ? 0.45 : 1, flow: flowP, seed: 0.6 });
    else drawEmpty(ctx, c, x, vy + 25, bw - 1, 16, 0.24, t);
  }
  if (leaf.at.xylem && p > PHASES.water) arrowMark(ctx, vx + vw + 17, vy + 14, 1, c.water, 8);
  if (leaf.at.phloem && p > PHASES.sugar) arrowMark(ctx, vx + vw + 17, vy + 33, -1, c.broth, 8);
}

/**
 * The gas exchange at the mouth: carbon dioxide in through the pore and down
 * to the palisade, oxygen back out. Only moves while a run is at that phase.
 */
function drawGas(ctx, c, lay, leaf, p) {
  const pore = lay.zones.pore;
  if (!leaf.at.pore || p <= PHASES.gas) return;
  const u = clamp01((p - PHASES.gas) / 0.36);
  const cx = pore.x + pore.w / 2;
  const mouthY = lay.low.y + 2;
  for (let i = 0; i < 3; i++) {
    const k = clamp01(u * 1.8 - i * 0.2);
    if (k <= 0 || k >= 1) continue;
    drawCo2(ctx, c, cx, lerp(mouthY - 24, lay.top.y + 24, k), 4.6, Math.sin(k * Math.PI) * 0.95);
  }
  for (let i = 0; i < 3; i++) {
    const k = clamp01(u * 1.8 - 0.4 - i * 0.2);
    if (k <= 0 || k >= 1) continue;
    drawO2(ctx, c, cx + 15, lerp(lay.top.y + 24, mouthY - 22, k), 4.4, Math.sin(k * Math.PI) * 0.9);
  }
}

/** A tag down the left gutter for each named part, with a leader to the band. */
function drawTags(ctx, c, lay, leaf, o) {
  const rows = [
    ['face', 'skin', lay.face.y + 8],
    ['top', 'palisade', lay.top.y + 10],
    ['spongy', 'spongy', lay.spongy.y + 4],
    ['xylem', 'xylem', lay.vein.y + 12],
    ['phloem', 'phloem', lay.vein.y + 34],
    ['low', 'skin', lay.low.y + 26],
  ];
  for (const [zone, text, y] of rows) {
    const here = leaf.at[zone];
    const on = o.focus === zone;
    const col = here ? (leaf.wrong(zone) ? c.bad : c[CELLS[here].col]) : c.labelMuted;
    const g = pill(ctx, c, text, lay.tagX, y, { bg: col, size: 14, align: 'right', ...(on ? { scale: 1.06 } : {}) });
    leader(ctx, g.x0 + 4, y, lay.inX - 12, y, alpha(col, on ? 0.9 : 0.45), on ? 1 : 0.6);
  }
}

// -- The whole plant ----------------------------------------------------------

/** A bed of soil with a paler top band, so the root is clearly underground. */
export function drawSoil(ctx, c, pl) {
  const h = pl.y + pl.h - pl.soilY;
  rr(ctx, pl.x + 4, pl.soilY + 4, pl.w - 8, h - 4, 10);
  ctx.fillStyle = alpha(c.bgDeep, 0.4);
  ctx.fill();
  rr(ctx, pl.x + 4, pl.soilY, pl.w - 8, h - 4, 10);
  ctx.fillStyle = mix(c.bgSurface, c.wood, 0.3);
  ctx.fill();
  ctx.strokeStyle = alpha(c.wood, 0.5);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pl.x + 10, pl.soilY + 3);
  ctx.lineTo(pl.x + pl.w - 10, pl.soilY + 3);
  ctx.stroke();
  const rnd = mulberry32(88);
  for (let i = 0; i < 24; i++) {
    const px = pl.x + 12 + rnd() * (pl.w - 24);
    const py = pl.soilY + 12 + rnd() * (h - 20);
    ctx.beginPath();
    ctx.arc(px, py, 1.6 + rnd() * 1.8, 0, TAU);
    ctx.fillStyle = alpha(c.wood, 0.45);
    ctx.fill();
  }
}

/** A stem or root: a rounded column with a cushion and a highlight. */
function drawStem(ctx, c, x, y, w, h, col, o = {}) {
  rr(ctx, x + 3, y + 4, w, h, 9);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = mix(col, c.bgSurface, o.mix ?? 0.22);
  ctx.fill();
  rr(ctx, x + 4, y + 5, Math.max(3, w * 0.28), Math.max(6, h - 12), 5);
  ctx.fillStyle = lighten(col, 0.35);
  ctx.fill();
}

/**
 * A leaf blade on a stem: a proper pointed leaf, two curves to a tip, with a
 * midrib and a few side veins. dir -1 hangs it to the left of the stem.
 */
export function drawBlade(ctx, c, x, y, len, wide, dir, col) {
  const leaf = (dy, style) => {
    ctx.beginPath();
    ctx.moveTo(0, dy);
    ctx.quadraticCurveTo(len * 0.42, dy - wide, len, dy);
    ctx.quadraticCurveTo(len * 0.42, dy + wide, 0, dy);
    ctx.closePath();
    ctx.fillStyle = style;
    ctx.fill();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  leaf(4, darken(col, 0.3));
  leaf(0, mix(col, c.bgSurface, 0.1));
  ctx.strokeStyle = alpha(darken(col, 0.35), 0.85);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(len * 0.04, 0);
  ctx.lineTo(len * 0.95, 0);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(darken(col, 0.25), 0.5);
  for (let i = 1; i <= 3; i++) {
    const vx = len * (0.2 + i * 0.2);
    ctx.beginPath();
    ctx.moveTo(vx, 0);
    ctx.lineTo(vx + len * 0.1, -wide * 0.55);
    ctx.moveTo(vx, 0);
    ctx.lineTo(vx + len * 0.1, wide * 0.55);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The seedling, with its two tips and its root, and the leaf the section is cut
 * from. o: { leaf, t, p, focus, run, clock }
 */
export function drawPlant(ctx, c, pl, o) {
  const leaf = o.leaf;
  const t = o.t ?? 0;
  const p = o.run ? leaf.p : 0;
  // a week of growth: the shoot extends upward and the root pushes down, both
  // eased, so the tips visibly move and then stop for good. Only a tip that has
  // a dividing cell in it grows, so the lesson's own cause is on screen.
  const grow = leaf.wasWeek && leaf.at.stemtip ? outBack(clamp01(leaf.grew)) : 0;
  const rgrow = leaf.wasWeek && leaf.at.roottip ? outBack(clamp01(leaf.grew)) : 0;
  const g = {
    ...pl,
    tip: { ...pl.tip, y: pl.tip.y - 8 * grow },
    stem: { ...pl.stem, h: pl.stem.h + 8 * grow },
    rootTip: { ...pl.rootTip, y: pl.rootTip.y + 8 * rgrow },
  };
  drawSoil(ctx, c, pl);
  const green = c.s3;
  if (leaf.at.stemtip) {
    drawCell(ctx, c, 'meristem', pl.tip.x + 8, g.tip.y, pl.tip.w - 16, pl.tip.h, {
      t, clock: t, a: o.focus && o.focus !== 'stemtip' ? 0.5 : 1,
    });
    face(ctx, c, pl.stemX, g.tip.y + pl.tip.h - 9, 9, 'happy', c[MERISTEM.col]);
  } else {
    drawEmpty(ctx, c, pl.tip.x + 8, g.tip.y, pl.tip.w - 16, pl.tip.h, o.focus === 'stemtip' ? 0.55 : 0.26, t);
  }
  drawStem(ctx, c, pl.stem.x, pl.stem.y, pl.stem.w, g.stem.h, green, { mix: 0.3 });
  // the stem nodes, where new tissue is added
  for (let i = 0; i < 4; i++) {
    const ny = pl.stem.y + 20 + i * ((g.stem.h - 24) / 4);
    rr(ctx, pl.stem.x - 3, ny, pl.stem.w + 6, 5, 3);
    ctx.fillStyle = darken(green, 0.28);
    ctx.fill();
  }
  drawBlade(ctx, c, pl.stem.x + pl.stem.w - 2, pl.stem.y + 58, 46, 17, 1, green);
  drawBlade(ctx, c, pl.stem.x + 2, pl.stem.y + 96, 38, 14, -1, mix(green, c.bgSurface, 0.12));
  // the root, its hairs, and its tip
  const rootCol = lighten(mix(green, c.wood, 0.45), 0.1);
  drawStem(ctx, c, pl.stem.x + 1, pl.soilY + 2, pl.stem.w - 2, g.rootTip.y + pl.rootTip.h - pl.soilY - 6, rootCol, { mix: 0.4 });
  for (let i = 0; i < 4; i++) {
    const yy = pl.soilY + 16 + i * 14;
    ctx.strokeStyle = alpha(rootCol, 0.7);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pl.stem.x - 1, yy);
    ctx.lineTo(pl.stem.x - 11, yy - 5);
    ctx.moveTo(pl.stem.x + pl.stem.w + 1, yy);
    ctx.lineTo(pl.stem.x + pl.stem.w + 11, yy - 5);
    ctx.stroke();
  }
  if (leaf.at.roottip) {
    drawCell(ctx, c, 'meristem', pl.rootTip.x + 4, g.rootTip.y, pl.rootTip.w - 8, pl.rootTip.h, {
      t, clock: t + 1.1, a: o.focus && o.focus !== 'roottip' ? 0.5 : 1,
    });
  } else {
    drawEmpty(ctx, c, pl.rootTip.x + 4, g.rootTip.y, pl.rootTip.w - 8, pl.rootTip.h, o.focus === 'roottip' ? 0.55 : 0.26, t);
  }
  drawRootCell(ctx, c, g, leaf, t, o);
  // the two flows, only while the run is at their phase
  if (o.run) {
    if (leaf.at.xylem && p > PHASES.water) {
      for (let i = 0; i < 4; i++) {
        const u = clamp01((p - PHASES.water) * 2.4 - i * 0.09);
        if (u <= 0 || u >= 1) continue;
        drawDrop(ctx, c, pl.stem.x + pl.stem.w / 2, lerp(pl.soilY, g.tip.y + pl.tip.h, u), 5, Math.sin(u * Math.PI));
      }
    }
    if (leaf.at.phloem && p > PHASES.sugar) {
      for (let i = 0; i < 4; i++) {
        const u = clamp01((p - PHASES.sugar) * 2.2 - i * 0.09);
        if (u <= 0 || u >= 1) continue;
        drawBead(ctx, c, pl.stem.x + pl.stem.w / 2 + 6, lerp(pl.tip.y + pl.tip.h, pl.soilY, u), 4.4, c.broth, Math.sin(u * Math.PI));
      }
    }
  }
  drawPlantTags(ctx, c, g, leaf, o);
}

/**
 * A green cell put where there is no light: pale, and letting go of its
 * chloroplasts, which is the last beat's whole point.
 */
function drawRootCell(ctx, c, pl, leaf, t, o) {
  if (!leaf.at.root) return;
  const cx = pl.root.x + pl.root.w / 2, cy = pl.root.y + pl.root.h / 2;
  const fade = leaf.moved ? 1 : 0;
  const col = fade ? mix(c.s8, c.bgSurface, 0.5) : c.s8;
  blob(ctx, cx, cy + 4, 17, 15, 6, 0.08, t);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  blob(ctx, cx, cy, 17, 15, 6, 0.08, t);
  ctx.fillStyle = mix(col, c.bgSurface, 0.12);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const a = t * 0.8 + i * 1.6;
    const k = fade ? 0.5 + 0.5 * Math.sin(a * 1.3) : 1;
    ellipse(ctx, cx + Math.cos(a) * 9, cy + Math.sin(a) * 8, 3.2, 2.1, a);
    ctx.fillStyle = alpha(c.s3, 0.85 * k);
    ctx.fill();
  }
  face(ctx, c, cx, cy + 3, 9, fade ? 'oops' : 'happy', col);
  if (fade && leaf.landed) {
    // the chloroplasts coming off it, one every fifth of a second
    for (let i = 0; i < 5; i++) {
      const u = clamp01(((o.clock ?? 0) - 0.4) * 0.5 - i * 0.11);
      if (u <= 0 || u >= 1) continue;
      ellipse(ctx, cx - 8 + i * 5, cy + 14 + u * 24, 3, 2, 0.4);
      ctx.fillStyle = alpha(c.s3, 0.8 * (1 - u));
      ctx.fill();
    }
  }
}

/** The place tags round the plant, each lit when it is the one in hand. */
function drawPlantTags(ctx, c, pl, leaf, o) {
  // Both tags sit UNDER their tip, so a week of growth moves the tip away from
  // its own label and never onto it.
  for (const [zone, text, y] of [
    ['stemtip', 'shoot tip', pl.tip.y + pl.tip.h + 14],
    ['roottip', 'root tip', pl.rootTip.y + pl.rootTip.h + 14],
  ]) {
    const here = leaf.at[zone];
    const on = o.focus === zone;
    const col = here ? c[MERISTEM.col] : c.labelMuted;
    pill(ctx, c, text, pl.stemX, y, { bg: col, size: 14, ...(on ? { scale: 1.06 } : {}) });
  }
  if (leaf.at.root) {
    const g = pill(ctx, c, 'a green cell', pl.stemX, pl.root.y - 6, { bg: c.s8, size: 14 });
    leader(ctx, pl.stemX, g.y0 + g.h, pl.root.x + pl.root.w / 2, pl.root.y + 4, alpha(c.s8, 0.8));
  }
}

// -- The bin: seven cell cards the learner picks from --------------------------

/**
 * One cell card in the bin. o: { sel (bool), used (bool), t }
 * The cell is drawn big and with a face, so the six read as six characters
 * rather than six swatches.
 */
export function drawBinCard(ctx, c, box, key, o = {}) {
  const meta = key === 'meristem' ? MERISTEM : CELLS[key];
  const col = c[meta.col];
  const sel = !!o.sel;
  const t = o.t ?? 0;
  rr(ctx, box.x, box.y + 5, box.w, box.h, 11);
  ctx.fillStyle = alpha(c.bgDeep, 0.5);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = sel ? mix(c.bgSurface, col, 0.28) : mix(c.bgSurface, col, 0.1);
  ctx.fill();
  ctx.strokeStyle = sel ? col : alpha(c.stroke, 0.85);
  ctx.lineWidth = sel ? 4 : 2;
  ctx.stroke();
  const cx = box.x + box.w / 2;
  if (key === 'meristem') drawCell(ctx, c, 'meristem', cx - 24, box.y + 12, 48, 34, { t, clock: t });
  else drawCell(ctx, c, key, cx - 24, box.y + 12, 48, 34, { t, face: true, outside: 'bottom' });
  pill(ctx, c, meta.short, cx, box.y + box.h - 14, { bg: col, size: 14 });
  if (o.used) {
    // already placed somewhere: a dot in the corner, no room for words
    ctx.beginPath();
    ctx.arc(box.x + box.w - 11, box.y + 11, 5, 0, TAU);
    ctx.fillStyle = c.good;
    ctx.fill();
  }
}

/** A tick or a cross on a bin card: the cell this place wanted, or did not. */
export function drawBinMark(ctx, c, box, ok) {
  if (ok) tickMark(ctx, box.x + 13, box.y + 13, 7, c.good);
  else crossMark(ctx, box.x + 13, box.y + 13, 6, c.bad);
}

// -- The readout card ---------------------------------------------------------

/**
 * The four numbers the slide asks for. o: { m (the Leaf measure), shown, week }
 * The text only changes on events - a landing - never frame by frame, so the
 * draw check never sees two different numbers in one place.
 */
export function drawReadCard(ctx, c, box, o) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h, 0.97);
  pill(ctx, c, o.week ? 'after a week' : 'after a day', box.x + box.w / 2, box.y + 17, {
    bg: o.week ? c.s5 : c.accent, size: 14,
  });
  const rh = 62;
  ROWS.forEach((r, i) => {
    const y = box.y + 48 + i * rh;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.name, box.x + 14, y);
    const v = o.m[r.key];
    const txt = r.key === 'grow' ? String(Math.round(v)) : v.toFixed(v < 1 ? 2 : 1);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 26, true);
    ctx.fillText(txt, box.x + 14, y + 30);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(r.unit, box.x + 26 + txt.length * 26 * 0.55, y + 32);
  });
  // a week grows two tips at once, so the growth row carries both numbers
  if (o.m.growRoot > 0) {
    pill(ctx, c, `root tip: ${Math.round(o.m.growRoot)} mm`, box.x + box.w / 2, box.y + box.h - 16, { bg: c.s3, size: 14 });
  } else if (!o.shown) {
    pill(ctx, c, 'not run yet', box.x + box.w / 2, box.y + box.h - 16, { bg: c.labelMuted, size: 14 });
  }
}

// -- The what-if: a gauge, a plant, a moss -------------------------------------

/** The height gauge, in decades from a millimetre to a hundred metres. */
export const DECADES = [
  { h: 0.001, text: '1 mm' },
  { h: 0.01, text: '1 cm' },
  { h: 0.1, text: '10 cm' },
  { h: 1, text: '1 m' },
  { h: 10, text: '10 m' },
  { h: 100, text: '100 m' },
];
const G_LO = -3.2, G_HI = 2.05;      // log10 metres at the bottom and top of the gauge

/** log10 of a height in metres -> 0..1 up the gauge. */
export function gaugeOf(h) { return clamp((Math.log10(Math.max(h, 1e-4)) - G_LO) / (G_HI - G_LO), 0, 1); }

export function drawGauge(ctx, c, box, o) {
  const yOf = (u) => box.y + box.h - u * box.h;
  const lineX = box.x + box.w - 12;
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(lineX, box.y);
  ctx.lineTo(lineX, box.y + box.h);
  ctx.stroke();
  for (const d of DECADES) {
    const y = yOf(gaugeOf(d.h));
    ctx.strokeStyle = alpha(c.stroke, 0.6);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lineX - 8, y);
    ctx.lineTo(lineX + 6, y);
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.text, lineX - 14, y);
  }
  // a dashed mark for the world that is NOT on: where the plant would have
  // stopped had the other dial been set
  if (o.ghost) {
    const gy = yOf(gaugeOf(o.ghost));
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(box.x + 2, gy);
    ctx.lineTo(lineX + 6, gy);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // where the tip is now: a marker on the scale only. The reading itself sits
  // in the card's own title row, so it can never land on a decade mark.
  const y = yOf(o.u);
  ctx.strokeStyle = o.pipes ? c.good : c.warning;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lineX, y);
  ctx.lineTo(lineX + 12, y);
  ctx.stroke();
  if (o.title) {
    // the reading sits in the title row of the card the gauge is drawn on
    pill(ctx, c, o.title, box.x + (o.titleDx ?? 0), box.y - 22, { bg: o.pipes ? c.good : c.warning, size: 15, align: 'left' });
  }
}

/** A tuft of moss, about 2 cm: taller than the smear a plant with no pipes stops at. */
export function drawMoss(ctx, c, x, y, s) {
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.24;
    const len = s * (0.7 + 0.3 * Math.sin(i * 2.1));
    ctx.strokeStyle = i % 2 ? c.s3 : darken(c.s3, 0.2);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + (i - 3) * 2.4, y);
    ctx.quadraticCurveTo(x + (i - 3) * 3 + Math.cos(a) * len * 0.5, y - len * 0.6,
      x + (i - 3) * 3.4 + Math.cos(a) * len, y - len);
    ctx.stroke();
  }
}

/**
 * The what-if's plant, drawn as one stem from the soil up to wherever the water
 * reached. o: { pipes, dry, t, w }
 * Above the water line the stem browns and droops, because nothing is feeding
 * those cells.
 */
export function drawTallPlant(ctx, c, x, groundY, w, topY, o) {
  const h = groundY - topY;
  if (h < 4) return;
  const green = c.s3;
  const col = mix(green, c.waste, o.pipes ? 0.5 : 0.8);
  // the crown sways, more when the plant is dead
  const sway = Math.sin((o.t ?? 0) * (o.pipes ? 1.3 : 0.7)) * (o.pipes ? 2 : 6);
  ctx.save();
  ctx.translate(x + sway, 0);
  const tw = w * (0.7 + 0.5 * clamp01(h / 260));   // a tall plant has a thicker trunk
  rr(ctx, -tw / 2 + 4, topY + 6, tw, h, tw / 2);
  ctx.fillStyle = alpha(c.bgDeep, 0.45);
  ctx.fill();
  rr(ctx, -tw / 2, topY, tw, h, tw / 2);
  ctx.fillStyle = mix(col, c.bgSurface, 0.14);
  ctx.fill();
  rr(ctx, -tw / 2 + 4, topY + 6, tw * 0.3, Math.max(4, h - 14), tw * 0.2);
  ctx.fillStyle = lighten(col, 0.35);
  ctx.fill();
  // the grain of the trunk, drawn as strokes so nothing reads as a chip
  if (h > 70) {
    ctx.strokeStyle = alpha(darken(col, 0.3), 0.45);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const gx of [-tw * 0.18, tw * 0.22]) {
      ctx.beginPath();
      ctx.moveTo(gx, topY + 24);
      ctx.lineTo(gx + 2, groundY - 10);
      ctx.stroke();
    }
  }
  if (h > 60) {
    for (let i = 0; i < Math.min(5, Math.floor(h / 80)); i++) {
      const yy = topY + h * (0.2 + i * 0.16);
      const len = Math.min(84, 22 + h * 0.1);
      for (const s of [-1, 1]) {
        drawBlade(ctx, c, s < 0 ? -tw / 4 : tw / 4, yy, len, Math.min(20, len * 0.22), s,
          mix(green, c.waste, o.dry * (0.25 + 0.1 * i)));
      }
    }
  }
  if (h > 26) {
    const k = clamp01((h - 26) / 24);
    const cy = topY + Math.min(22, h * 0.4);
    for (const s of [-1, 1]) {
      ellipse(ctx, s * 9 * (0.6 + 0.4 * k), cy - 3, 4.6 * (0.6 + 0.4 * k), 3.2, 0);
      ctx.fillStyle = lighten(col, 0.65);
      ctx.fill();
      ellipse(ctx, s * 9 + 1, cy - 3, 2.3, 2.7, 0);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
    ctx.beginPath();
    if (o.pipes) ctx.arc(0, cy + 5, 8, 0.15 * Math.PI, 0.85 * Math.PI);
    else ctx.arc(0, cy + 13, 7, Math.PI * 1.2, Math.PI * 1.8);
    ctx.strokeStyle = darken(col, 0.6);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else if (!o.pipes) {
    // too short for a face: a green smear at ground level, and two dots for eyes
    const cy = topY + h * 0.5;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(s * 5, cy, 2.2, 0, TAU);
      ctx.fillStyle = darken(col, 0.75);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** A bed of soil for the what-if. */
export function drawGround(ctx, c, x, y, w, h) {
  rr(ctx, x, y + 5, w, h, 14);
  ctx.fillStyle = alpha(c.bgDeep, 0.45);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = mix(c.bgSurface, c.waste, 0.36);
  ctx.fill();
  ctx.strokeStyle = alpha(c.waste, 0.6);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 3);
  ctx.lineTo(x + w - 12, y + 3);
  ctx.stroke();
  const rnd = mulberry32(31);
  for (let i = 0; i < 40; i++) {
    const px = x + 10 + rnd() * (w - 20), py = y + 14 + rnd() * (h - 24);
    ctx.beginPath();
    ctx.arc(px, py, 1.5 + rnd() * 2, 0, TAU);
    ctx.fillStyle = alpha(c.waste, 0.5);
    ctx.fill();
  }
}

/** Format a height the way the gauge reads it: mm below a metre, then m. */
export function fmtHeight(h) {
  if (h < 0.01) return `${Math.round(h * 1000)} mm`;
  if (h < 1) return `${Math.round(h * 100)} cm`;
  return `${h < 10 ? h.toFixed(1) : Math.round(h)} m`;
}

// -- Hit testing --------------------------------------------------------------

/** Which place in the section a tap landed on, or null. */
export function hitSection(lay, p) {
  for (const zone of TAP_ORDER) {
    const z = lay.zones[zone];
    if (p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h) return zone;
  }
  return null;
}

/** Which of the plant's three places a tap landed on, or null. */
export function hitPlant(pl, p) {
  for (const [zone, key] of [['stemtip', 'tip'], ['roottip', 'rootTip'], ['root', 'root']]) {
    const z = pl[key];
    if (p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h) return zone;
  }
  return null;
}

/** Which card a tap landed on, or null. */
export function hitCard(cards, p) {
  for (let i = 0; i < cards.length; i++) {
    const b = cards[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return i;
  }
  return null;
}

// -- The explain scene's parts -------------------------------------------------

/**
 * One magnified part, in the round window. The window is drawn as a filled ring
 * and a clipped scene inside, so nothing is stroked thin. The label goes UNDER
 * the window, at its own size, because a chip inside the scaled context would
 * come out three times too big.
 * o: { t, col, label, evap, faded }
 */
export function drawLens(ctx, c, cx, cy, r, what, o = {}) {
  const t = o.t ?? 0;
  const col = o.col ?? c.s1;
  // the brass rim
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = darken(c.wood, 0.15);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 7, 0, TAU);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 7, 0, TAU);
  ctx.clip();
  ctx.fillStyle = mix(c.bgSurface, col, 0.1);
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale((r - 8) / 34, (r - 8) / 34);
  drawPart(ctx, c, what, 0, 0, t, o);
  ctx.restore();
  ctx.restore();
  // the glass: one highlight arc, no shadowBlur
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 13, Math.PI * 1.12, Math.PI * 1.36);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.35);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  if (o.label) pill(ctx, c, o.label, cx, cy + r + 16, { bg: col, size: 14 });
}

/** The content of the lens window, in its own 68-unit box, scaled to fit. */
function drawPart(ctx, c, what, x, y, t, o) {
  if (what === 'skin') {
    drawCell(ctx, c, 'skin', x - 32, y - 16, 64, 22, { t, outside: 'top' });
    drawCell(ctx, c, 'skin', x - 32, y + 2, 64, 22, { t });
    // the water inside, held in by the wax
    for (let i = 0; i < 4; i++) drawDrop(ctx, c, x - 21 + i * 14, y + 18, 5.5);
  } else if (what === 'pore') {
    drawCell(ctx, c, 'skin', x - 32, y - 8, 64, 18, { t });
    drawCell(ctx, c, 'pore', x - 24, y - 12, 48, 24, { t: t * 1.4 });
    drawCo2(ctx, c, x - 20, y + 22, 6);
    arrowMark(ctx, x, y + 22, 1, c.s7, 8);
    drawO2(ctx, c, x + 20, y + 22, 6);
  } else if (what === 'green') {
    for (let i = -1; i <= 1; i++) drawCell(ctx, c, 'green', x + i * 21 - 10, y - 28, 20, 56, { t });
  } else if (what === 'spongy') {
    for (const [dx, dy] of [[-19, -15], [17, -19], [-4, 13], [-23, 13], [21, 9]]) {
      drawCell(ctx, c, 'spongy', x + dx - 13, y + dy - 11, 26, 22, { t });
    }
  } else if (what === 'xylem') {
    for (let i = -1; i <= 1; i++) {
      drawCell(ctx, c, 'xylem', x + i * 21 - 10, y - 28, 20, 56, { t, flow: (t * 0.5 + 0.3 + i * 0.2) % 1, seed: i * 0.3 });
    }
    if (o.evap) {
      // the pull: drops leaving the top, the reason the column is a column
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.5 + i / 3) % 1;
        ctx.save();
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.85;
        drawDrop(ctx, c, x + (i - 1) * 10, y - 30 - u * 6, 4);
        ctx.restore();
      }
    }
  } else if (what === 'phloem') {
    for (let i = -1; i <= 1; i++) {
      drawCell(ctx, c, 'phloem', x + i * 21 - 10, y - 28, 20, 56, { t, flow: (t * 0.45 + 0.2 + i * 0.25) % 1, seed: i * 0.3 });
    }
  } else if (what === 'root') {
    const col = mix(c.s8, c.bgSurface, o.faded ? 0.55 : 0.1);
    blob(ctx, x, y + 4, 24, 21, 6, 0.08, t);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    blob(ctx, x, y, 24, 21, 6, 0.08, t);
    ctx.fillStyle = mix(col, c.bgSurface, 0.12);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = t * 0.7 + i * 1.3;
      const k = o.faded ? 0.35 + 0.4 * Math.sin(a * 1.2) : 1;
      ellipse(ctx, x + Math.cos(a) * 13, y + Math.sin(a) * 11, 4.4, 3, a);
      ctx.fillStyle = alpha(c.s3, 0.85 * k);
      ctx.fill();
    }
    face(ctx, c, x, y + 4, 12, o.faded ? 'oops' : 'happy', col);
  } else {
    // the meristem: a cell that keeps dividing, its daughters moving off
    drawCell(ctx, c, 'meristem', x - 30, y - 14, 60, 36, { t, clock: t });
    for (let i = 0; i < 2; i++) {
      const u = (t * 0.4 + i * 0.5) % 1;
      drawCell(ctx, c, i ? 'spongy' : 'green', x - 24 + u * 48 - 9, y - 26 - u * 4, 18, 18, { t });
    }
  }
}

/** The note card beside the lens: a name, a job, two chips and a foot line. */
export function drawNoteCard(ctx, c, box, o) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h, 0.97);
  pill(ctx, c, o.name, box.x + box.w / 2, box.y + 19, { bg: o.col, size: 15 });
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 18);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.job, box.x + box.w / 2, box.y + 48);
  const chips = (o.chips ?? []).slice(0, 2);
  chips.forEach((text, i) => {
    pill(ctx, c, text, box.x + box.w / 2, box.y + 76 + i * 28, { bg: o.col, size: 14 });
  });
  if (o.foot) pill(ctx, c, o.foot, box.x + box.w / 2, box.y + box.h - 18, { bg: c.warning, size: 14 });
}
