/**
 * LaddooKit - the LaddooKitchenScene family's shared model and drawing
 * (L03-02-04, Book III.2 "The chemist's dozen"). Two kitchens that run the same
 * arithmetic: Ajji's laddoo kitchen (besan, ghee, sugar, real cups) and the
 * molecule kitchen (H2, O2, real moles), which is the fixed recipe from Book I
 * seen from the cook's side.
 *
 * Numbers (Ajji's recipe, blk-l03-02-04-s01/s03):
 *   2 cups besan + 1 cup ghee + 1 cup sugar  ->  12 laddoos per batch.
 *   Shelf 6, 2, 5  ->  batches min(3, 2, 5) = 2  ->  24 laddoos, ghee is gone,
 *   and 2 cups of besan + 3 cups of sugar are left over.
 *   Molecule kitchen: 2 H2 + O2 -> 2 H2O. Stock 3 mol H2, 2 mol O2:
 *   hydrogen would make 3 mol of water, oxygen 4 mol, so hydrogen runs out
 *   first: 3 mol of water = 54 g, and 0.5 mol of oxygen is left over.
 *   One ball is half a mole, so 3 mol H2 is 6 white balls and 2 mol O2 is
 *   4 red balls: 3 waters (2 white + 1 red each) and 1 red ball left.
 *
 * Not a scene: no class extends a scene base here. Colours from StoryKit and
 * the closed palette; the molecule art is L01-01-04's RecipeKit, so the
 * molecule kitchen looks like the fixed-recipe bench from Book I.
 */
import {
  alpha, mix, lighten, darken, font, rr, ellipse, mulberry32, pill, drawShelf,
} from '../shared/StoryKit.js';
import { drawJar, jarBox, jarNeck } from '../shared/LabKit.js';
import {
  drawBall, drawDrop, drawBeaker, drawBoard, cardText, drawMark,
} from '../L01-01-04/RecipeKit.js';

// -- The recipe ------------------------------------------------------------------

export const PER_BATCH = 12;          // laddoos from 2 : 1 : 1
export const RECIPE = { besan: 2, ghee: 1, sugar: 1 };
export const MAX_CUPS = 8;            // slider range
export const H2_PER_WATER = 1;        // mol H2 per mol H2O
export const O2_PER_WATER = 0.5;      // mol O2 per mol H2O
export const WATER_G = 18;            // molar mass of water, g/mol
export const MOL_PER_BALL = 0.5;      // one drawn ball
export const MAX_MOLES = 4;

export const ING = [
  { key: 'besan', name: 'besan' },
  { key: 'ghee', name: 'ghee' },
  { key: 'sugar', name: 'sugar' },
];
/** Each ingredient's own colour, all from the closed palette. */
export function ingCol(c, key) {
  if (key === 'besan') return c.broth;
  if (key === 'ghee') return mix(c.warning, c.label, 0.45);
  return mix(c.label, c.labelMuted, 0.25);
}
export function laddooCol(c) { return mix(c.broth, c.waste, 0.34); }

/** "2", "2.5", "0.5" - no trailing zeros, so chips stay short. */
export function num(v) {
  const r = Math.round(v * 100) / 100;
  return Number.isInteger(r) ? String(r) : String(r);
}

// -- Layout (design space, 680 x 520) -------------------------------------------------

export const LAYOUT = {
  shelfY: 196,
  midShelfY: 322,
  benchY: 400,
  bowls: [{ x: 90, r: 48 }, { x: 210, r: 48 }, { x: 330, r: 48 }],
  bowlY: 194,
  dishChipY: 240,
  pan: { x: 118, y: 356, r: 62 },
  plate: { x: 300, y: 396, r: 66 },
  benchLabelY: 426,
  hintY: 472,
  findY: 500,
  log: { x: 446, y: 24, w: 220, h: 224 },
  read: { x: 446, y: 262, w: 220, h: 100 },
  // molecule kitchen
  mShelfY: 228,
  mBenchY: 410,
  hJar: { x: 120, y: 228, w: 112, h: 112 },
  oJar: { x: 320, y: 228, w: 112, h: 112 },
  mix: { x: 220, y: 228, r: 43 },
  mStockY: 266,
  beaker: { x: 120, y: 410, w: 96, h: 76 },
  leftJar: { x: 320, y: 410, w: 96, h: 96 },
};

// -- Kitchen arithmetic ---------------------------------------------------------------

/** What the shelf can do: batches each ingredient allows, and what comes out. */
export function cook(stock) {
  const b = {
    besan: Math.floor((stock.besan || 0) / RECIPE.besan),
    ghee: Math.floor(stock.ghee || 0),
    sugar: Math.floor(stock.sugar || 0),
  };
  const made = Math.max(0, Math.min(b.besan, b.ghee, b.sugar));
  const left = {
    besan: (stock.besan || 0) - made * RECIPE.besan,
    ghee: (stock.ghee || 0) - made * RECIPE.ghee,
    sugar: (stock.sugar || 0) - made * RECIPE.sugar,
  };
  // The limit is the ingredient with strictly the fewest batches; a tie is no limit.
  const lo = Math.min(b.besan, b.ghee, b.sugar);
  const tied = ING.filter((i) => b[i.key] === lo);
  const limit = made > 0 && lo > 0 && tied.length === 1 ? tied[0].key : null;
  const tie = made > 0 && lo > 0 && tied.length > 1;
  return {
    b, made, laddoos: made * PER_BATCH, left, limit, tie,
    tied: tied.map((i) => i.key),
    noneLeft: made > 0 && left.besan === 0 && left.ghee === 0 && left.sugar === 0,
    sugarFirst: limit === 'sugar',
  };
}

/** What the molecule kitchen can do. h2, o2 in moles. */
export function waterRun(h2, o2) {
  const byH = (h2 || 0) / H2_PER_WATER;      // mol of water the hydrogen allows
  const byO = (o2 || 0) / O2_PER_WATER;      // mol of water the oxygen allows
  const w = Math.min(byH, byO);
  // The limit is the side that allows strictly less water; a tie is no limit,
  // the same rule cook() uses. At 2 : 1 both jars empty together, so naming one
  // of them would contradict the "nothing left" the leftover jar already shows.
  const tie = Math.abs(byH - byO) < 1e-9;
  return {
    byH, byO, water: w, grams: w * WATER_G, tie,
    hLeft: (h2 || 0) - w * H2_PER_WATER,
    oLeft: (o2 || 0) - w * O2_PER_WATER,
    limit: w > 0 && !tie ? (byH < byO ? 'H2' : 'O2') : null,
  };
}

/**
 * The one phrase a finished run gets, so the log pill and the readout card
 * cannot disagree with each other or with the dish chips beside them. It counts
 * the dishes that are actually empty, not the ingredients that tie for the
 * limit: 3, 1, 1 lets all three make one batch, but only ghee and sugar empty.
 * `sep` and `exact` are the readout card's own wording.
 */
export function runVerdict(r, o = {}) {
  if (r.made === 0) return o.zero ?? 'no batches';
  if (r.noneLeft) return o.exact ?? 'nothing left';
  const sep = o.sep ?? ' ';
  if (r.limit) return `${r.limit}${sep}gone`;
  const gone = ING.filter((i) => r.left[i.key] === 0);
  if (gone.length === 1) return `${gone[0].key}${sep}gone`;
  return 'two run out';
}

/** Drawn balls for a mole stock: one ball = 0.5 mol, so a water is 2 white + 1 red. */
export function moleBalls(h2, o2) {
  const nh = Math.round((h2 || 0) / MOL_PER_BALL);
  const no = Math.round((o2 || 0) / MOL_PER_BALL);
  const waters = Math.min(Math.floor(nh / 2), no);
  return { nh, no, waters, leftH: nh - 2 * waters, leftO: no - waters };
}

// -- Drawing: bowls, pan, plate, laddoos -------------------------------------------------

const CERAMIC = (c) => mix(c.labelMuted, c.bgSurface, 0.3);
const STEEL = (c) => mix(c.labelMuted, c.bgSurface, 0.18);

/**
 * A steel ingredient bowl seen a little from above, with the contents as a
 * surface whose height is the fill. frac 0..1; frac 0 is an empty bowl.
 */
export function drawDish(ctx, c, x, y, r, kind, frac, t) {
  const st = STEEL(c);
  const top = y - 12;                    // the opening's centre line
  ellipse(ctx, x, y + 4, r + 2, 7);
  ctx.fillStyle = darken(st, 0.55);
  ctx.fill();
  // Outer bowl: the opening ellipse plus the wall that drops to a rounded base.
  for (const [grow, col] of [[3, darken(st, 0.45)], [0, st]]) {
    ctx.beginPath();
    ctx.moveTo(x - r - grow, top);
    ctx.lineTo(x - (r - 8) - grow, y + 10);
    ctx.quadraticCurveTo(x - (r - 8) - grow, y + 20, x, y + 20);
    ctx.quadraticCurveTo(x + (r - 8) + grow, y + 20, x + (r - 8) + grow, y + 10);
    ctx.lineTo(x + r + grow, top);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }
  // The inside, and what is in it.
  const k = Math.max(0, Math.min(1, frac));
  const inX = r - 6, inTop = top - 5, inBot = y + 14;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - inX, inTop);
  ctx.lineTo(x - inX + 4, inBot);
  ctx.lineTo(x + inX - 4, inBot);
  ctx.lineTo(x + inX, inTop);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = darken(st, 0.5);
  ctx.fillRect(x - inX, inTop, inX * 2, inBot - inTop);
  if (k > 0.02) {
    const col = ingCol(c, kind);
    const lvl = inBot - 4 - k * (inBot - inTop - 5);
    ctx.beginPath();
    ctx.moveTo(x - inX, lvl + 5);
    ctx.quadraticCurveTo(x, lvl - 6, x + inX, lvl + 5);
    ctx.lineTo(x + inX, inBot);
    ctx.lineTo(x - inX, inBot);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, lvl + 3, inX - 1, 5.5, 0, Math.PI, Math.PI * 2);
    ctx.fillStyle = lighten(col, kind === 'ghee' ? 0.5 : 0.3);
    ctx.fill();
    if (kind === 'sugar') {
      const rnd = mulberry32(9);
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.rect(x + (rnd() - 0.5) * inX * 1.7, lvl - 2 + rnd() * 7, 4, 4);
        ctx.fillStyle = lighten(col, 0.6);
        ctx.fill();
      }
    }
  } else {
    ellipse(ctx, x, inBot - 5, inX - 8, 4);
    ctx.fillStyle = darken(st, 0.6);
    ctx.fill();
  }
  ctx.restore();
  // The opening's rim.
  ellipse(ctx, x, top, r, 8.5);
  ctx.fillStyle = darken(st, 0.3);
  ctx.fill();
  ellipse(ctx, x, top, r - 3, 6.5);
  ctx.fillStyle = mix(darken(st, 0.55), st, k > 0.02 ? 0.25 : 0);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, top, r - 2, 7.5, 0, Math.PI * 1.04, Math.PI * 1.92);
  ctx.strokeStyle = lighten(st, 0.5);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * The kitchen wall above the shelf: a rail with Ajji's three tools hanging on
 * it. Pure scenery, drawn once, so the middle band is not a bare wall.
 */
export function drawRail(ctx, c) {
  const st = STEEL(c);
  rr(ctx, 26, 108, 372, 8, 4);
  ctx.fillStyle = darken(c.wood, 0.35);
  ctx.fill();
  rr(ctx, 26, 106, 372, 8, 4);
  ctx.fillStyle = c.wood;
  ctx.fill();
  const tools = [
    { x: 62, kind: 'ladle' },
    { x: 200, kind: 'spatula' },
    { x: 378, kind: 'whisk' },
  ];
  for (const tl of tools) {
    ctx.beginPath();
    ctx.moveTo(tl.x, 114);
    ctx.lineTo(tl.x, 130);
    ctx.strokeStyle = alpha(st, 0.9);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (tl.kind === 'ladle') {
      ellipse(ctx, tl.x, 152, 15, 17);
      ctx.fillStyle = darken(st, 0.4);
      ctx.fill();
      ellipse(ctx, tl.x, 149, 15, 17);
      ctx.fillStyle = st;
      ctx.fill();
      ellipse(ctx, tl.x - 5, 143, 5, 7, -0.4);
      ctx.fillStyle = darken(st, 0.5);
      ctx.fill();
    } else if (tl.kind === 'spatula') {
      rr(ctx, tl.x - 12, 130, 24, 34, 6);
      ctx.fillStyle = darken(st, 0.4);
      ctx.fill();
      rr(ctx, tl.x - 12, 128, 24, 34, 6);
      ctx.fillStyle = st;
      ctx.fill();
      rr(ctx, tl.x - 7, 136, 14, 4, 2);
      ctx.fillStyle = lighten(st, 0.4);
      ctx.fill();
    } else {
      ctx.strokeStyle = darken(st, 0.3);
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (const dx of [-8, -3, 3, 8]) {
        ctx.moveTo(tl.x, 132);
        ctx.quadraticCurveTo(tl.x + dx * 1.3, 152, tl.x + dx * 0.7, 168);
      }
      ctx.stroke();
      rr(ctx, tl.x - 10, 126, 20, 9, 4);
      ctx.fillStyle = st;
      ctx.fill();
    }
  }
}

/**
 * The middle shelf: Ajji's measuring cup and rolling pin. Pure scenery, so the
 * band between the dishes and the stove is not a bare wall.
 */
export function drawProps(ctx, c) {
  const st = STEEL(c);
  const y = LAYOUT.midShelfY;
  // Measuring cup.
  const mx = 76;
  rr(ctx, mx - 22, y - 44, 44, 44, 6);
  ctx.fillStyle = darken(st, 0.4);
  ctx.fill();
  rr(ctx, mx - 22, y - 47, 44, 44, 6);
  ctx.fillStyle = st;
  ctx.fill();
  ctx.beginPath();
  ellipse(ctx, mx, y - 47, 22, 6);
  ctx.fillStyle = darken(st, 0.5);
  ctx.fill();
  rr(ctx, mx - 16, y - 42, 32, 4, 2);
  ctx.fillStyle = lighten(st, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(mx + 22, y - 40);
  ctx.quadraticCurveTo(mx + 38, y - 34, mx + 24, y - 18);
  ctx.strokeStyle = darken(st, 0.25);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  // Rolling pin.
  const px = 254, pw = 108, ph = 22;
  for (const s of [-1, 1]) {
    rr(ctx, px + s * (pw / 2 + 2) - 4, y - 26, 8, 7, 3);
    ctx.fillStyle = darken(c.wood, 0.45);
    ctx.fill();
  }
  rr(ctx, px - pw / 2, y - 32, pw, ph, 10);
  ctx.fillStyle = darken(c.wood, 0.55);
  ctx.fill();
  rr(ctx, px - pw / 2, y - 35, pw, ph, 10);
  ctx.fillStyle = darken(c.wood, 0.2);
  ctx.fill();
  rr(ctx, px - pw / 2 + 12, y - 30, pw - 24, 5, 3);
  ctx.fillStyle = darken(c.wood, 0.42);
  ctx.fill();
  rr(ctx, px - pw / 2 + 12, y - 30, pw - 24, 3, 2);
  ctx.fillStyle = darken(c.wood, 0.05);
  ctx.fill();
}

/** The kadhai on its stove: pan (x, y) is the rim line. hot 0..1. */
export function drawPan(ctx, c, x, y, r, hot, t) {
  const iron = mix(c.waste, c.bgSurface, 0.22);
  // Stove flame, in the gap between the legs.
  if (hot > 0.02) {
    for (let i = 0; i < 3; i++) {
      const fx = x - r * 0.4 + i * r * 0.4;
      const f = 1 + 0.14 * Math.sin(t * 17 + i * 2);
      ctx.beginPath();
      ctx.moveTo(fx - 8, y + 44);
      ctx.quadraticCurveTo(fx + 9, y + 34, fx, y + 24 * f);
      ctx.quadraticCurveTo(fx - 9, y + 34, fx - 8, y + 44);
      ctx.closePath();
      ctx.globalAlpha = Math.min(1, hot);
      ctx.fillStyle = i === 1 ? c.warning : c.flame;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  for (const s of [-1, 1]) {
    rr(ctx, x + s * r * 0.64 - 6, y + 22, 12, 22, 5);
    ctx.fillStyle = darken(iron, 0.35);
    ctx.fill();
  }
  // Body: a wide bowl with a rounded base.
  const body = (dy, col) => {
    ctx.beginPath();
    ctx.moveTo(x - r, y + dy);
    ctx.lineTo(x - (r - 14), y + 26 + dy);
    ctx.quadraticCurveTo(x, y + 34 + dy, x + (r - 14), y + 26 + dy);
    ctx.lineTo(x + r, y + dy);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  body(4, darken(iron, 0.45));
  body(0, iron);
  // The inside, and the mixture cooking in it.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - r + 5, y + 2);
  ctx.lineTo(x - (r - 20), y + 24);
  ctx.quadraticCurveTo(x, y + 30, x + (r - 20), y + 24);
  ctx.lineTo(x + r - 5, y + 2);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = darken(iron, 0.55);
  ctx.fillRect(x - r, y, r * 2, 36);
  const dough = laddooCol(c);
  ctx.beginPath();
  ctx.moveTo(x - r + 6, y + 12);
  ctx.quadraticCurveTo(x, y + 4 + 2 * Math.sin(t * 3), x + r - 6, y + 12);
  ctx.lineTo(x + r, y + 34);
  ctx.lineTo(x - r, y + 34);
  ctx.closePath();
  ctx.fillStyle = dough;
  ctx.fill();
  ctx.beginPath();
  ellipse(ctx, x, y + 12, r - 8, 4.5);
  ctx.fillStyle = lighten(dough, 0.4);
  ctx.fill();
  if (hot > 0.5) {
    for (let i = 0; i < 3; i++) {
      const sx = x - r * 0.5 + i * r * 0.5;
      ctx.beginPath();
      ctx.arc(sx, y + 6 + 2 * Math.sin(t * 6 + i), 3, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.warning, 0.6);
      ctx.fill();
    }
  }
  ctx.restore();
  // Rim and handles.
  ctx.beginPath();
  ellipse(ctx, x, y, r, 8);
  ctx.fillStyle = darken(iron, 0.2);
  ctx.fill();
  ctx.beginPath();
  ellipse(ctx, x, y - 1, r, 7);
  ctx.fillStyle = iron;
  ctx.fill();
  ctx.beginPath();
  ellipse(ctx, x, y - 1, r - 4, 5);
  ctx.fillStyle = darken(iron, 0.5);
  ctx.fill();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + s * (r + 9), y + 8, 10, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(iron, 0.5);
    ctx.fill();
  }
}

/** A steel plate for the laddoos: (x, y) is the rim line. */
export function drawPlate(ctx, c, x, y, r) {
  const steel = mix(c.labelMuted, c.bgSurface, 0.12);
  ellipse(ctx, x, y + 4, r, r * 0.27);
  ctx.fillStyle = darken(steel, 0.4);
  ctx.fill();
  ellipse(ctx, x, y, r, r * 0.27);
  ctx.fillStyle = steel;
  ctx.fill();
  ellipse(ctx, x, y, r - 9, r * 0.21);
  ctx.fillStyle = darken(steel, 0.16);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, r - 5, r * 0.24, 0, Math.PI * 1.08, Math.PI * 1.88);
  ctx.strokeStyle = lighten(steel, 0.5);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** One laddoo. Faces appear only when there are few enough to read. */
export function drawLaddoo(ctx, c, x, y, r, t) {
  const col = laddooCol(c);
  ellipse(ctx, x, y + r * 0.22, r, r * 0.94);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ellipse(ctx, x, y, r, r * 0.94);
  ctx.fillStyle = col;
  ctx.fill();
  if (r >= 5) {
    ellipse(ctx, x - r * 0.33, y - r * 0.38, r * 0.34, r * 0.2, -0.5);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
  }
  const rnd = mulberry32(Math.round(x * 7 + y * 13));
  for (let i = 0; i < 3; i++) {
    const a = rnd() * 6.28, d = rnd() * r * 0.6;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, Math.max(0.8, r * 0.09), 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.28);
    ctx.fill();
  }
  if (r >= 9) {
    const ink = darken(col, 0.72);
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.3, y - r * 0.05, r * 0.1, r * 0.14);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.26, r * 0.2, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** Packed positions for n laddoos, relative to the plate centre, rows going up. */
export function pileSpots(n, r) {
  if (n <= 0) return [];
  const cols = Math.max(1, Math.ceil(Math.sqrt(n * 1.4)));
  const dx = r * 1.86, dy = r * 1.5;
  const out = [];
  for (let i = 0; i < n; i++) {
    const col = i % cols, row = Math.floor(i / cols);
    out.push([(col - (cols - 1) / 2) * dx + (row % 2 ? dx / 2 : 0), -row * dy]);
  }
  return out;
}

/** Laddoo radius that fits a pile of n on the plate. */
export function pileR(n) {
  if (n <= 0) return 0;
  if (n <= 6) return 13;
  if (n <= 12) return 10;
  if (n <= 24) return 8;
  if (n <= 36) return 7;
  return 6;
}

/** The heap on the plate: n laddoos, rising as they arrive. */
export function drawPile(ctx, c, x, y, n, t) {
  if (n <= 0) return;
  const r = pileR(n);
  const spots = pileSpots(n, r);
  // rows behind first
  for (let i = spots.length - 1; i >= 0; i--) {
    const [dx, dy] = spots[i];
    drawLaddoo(ctx, c, x + dx, y - r * 0.5 + dy, r, t);
  }
}

// -- Cards and chips ---------------------------------------------------------------------

/** "your batches" log: rows { stock, laddoos, limit }. */
export function drawLog(ctx, c, x, y, w, rows, o = {}) {
  const rowH = 30, n = o.max ?? 5;
  const h = 48 + n * rowH;
  drawBoard(ctx, c, x, y, w, h, o.title ?? 'your batches', 1, c.labelMuted);
  ctx.save();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('cups in', x + 14, y + 31);
  ctx.fillText('laddoos', x + w - 78, y + 31);
  ctx.restore();
  const shown = rows.slice(-n);
  shown.forEach((r, i) => {
    const ry = y + 52 + i * rowH;
    if (i === shown.length - 1 && o.highlight) {
      rr(ctx, x + 6, ry - rowH / 2 + 2, w - 12, rowH - 4, 8);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.16);
      ctx.fill();
    }
    cardText(ctx, c, `${r.besan} \u00b7 ${r.ghee} \u00b7 ${r.sugar}`, x + 14, ry);
    cardText(ctx, c, `${r.laddoos}`, x + w - 78, ry, { size: 15, display: false });
    // A run that made nothing is not a clean run, so it reads muted, not good.
    const bg = r.made === 0 ? c.labelMuted : r.limit ? c.warning : c.good;
    pill(ctx, c, runVerdict(r), x + w - 14, ry, { bg, size: 14, align: 'right' });
  });
  if (!rows.length) {
    cardText(ctx, c, 'runs land here', x + w / 2, y + 52 + rowH, { muted: true, size: 15, align: 'center' });
  }
  return h;
}

/** "your moles" log for the molecule kitchen: rows { h2, o2, water, left }. */
export function drawMolLog(ctx, c, x, y, w, rows, o = {}) {
  const rowH = 30, n = o.max ?? 5;
  const h = 48 + n * rowH;
  drawBoard(ctx, c, x, y, w, h, o.title ?? 'your moles', 1, c.labelMuted);
  cardText(ctx, c, 'H2 \u00b7 O2 in', x + 14, y + 31, { muted: true, size: 14 });
  cardText(ctx, c, 'water', x + w - 78, y + 31, { muted: true, size: 14 });
  const shown = rows.slice(-n);
  shown.forEach((r, i) => {
    const ry = y + 52 + i * rowH;
    if (i === shown.length - 1 && o.highlight) {
      rr(ctx, x + 6, ry - rowH / 2 + 2, w - 12, rowH - 4, 8);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.16);
      ctx.fill();
    }
    cardText(ctx, c, `${num(r.h2)} \u00b7 ${num(r.o2)}`, x + 14, ry);
    cardText(ctx, c, `${num(r.water)} mol`, x + w - 78, ry);
    // `excess` is the boolean, not `left`: left is always a non-empty string,
    // so testing it would paint "nothing left" in the warning colour.
    pill(ctx, c, r.left || 'nothing left', x + w - 14, ry,
      { bg: r.excess ? c.warning : c.good, size: 14, align: 'right' });
  });
  if (!rows.length) {
    cardText(ctx, c, 'runs land here', x + w / 2, y + 52 + rowH, { muted: true, size: 15, align: 'center' });
  }
  return h;
}

// -- The laddoo rig ---------------------------------------------------------------------------

const SCOOP_S = 0.38;     // one scoop of one ingredient
const LADDOO_S = 0.05;     // one laddoo onto the plate
const HOLD_S = 0.45;      // a beat to read the verdict

function bez(p0, p1, p2, p3, u) {
  const v = 1 - u;
  return [
    v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
    v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1],
  ];
}
const ease = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

/**
 * Ajji's laddoo kitchen. u < 0 means "not cooking yet". runLen is the length of
 * the run this stock needs, so busy() ends on its own.
 */
export class Kitchen {
  constructor() {
    this.stock = { besan: 6, ghee: 2, sugar: 5 };
    this.u = -1;
    this.stopAt = 1;          // fraction of the run to play (explain beat 3 freezes it)
    this.res = cook(this.stock);
    this.doneAt = -1;
    this._scoops = [];
    this._plan();
  }

  set(besan, ghee, sugar) {
    this.stock = { besan, ghee, sugar };
    this.u = -1;
    this.doneAt = -1;
    this._plan();
  }

  reset() {
    this.u = -1;
    this.doneAt = -1;
    this.res = cook(this.stock);
  }

  _plan() {
    this.res = cook(this.stock);
    const scoops = [];
    for (let b = 0; b < this.res.made; b++) {
      for (const ing of ING) scoops.push({ ing: ing.key, b });
    }
    this._scoops = scoops;
    this.scoopEnd = scoops.length * SCOOP_S;
    this.laddooEnd = this.scoopEnd + this.res.laddoos * LADDOO_S;
    this.runLen = (this.laddooEnd + HOLD_S) * this.stopAt;
  }

  run() { this.reset(); this.u = 0; }
  /** Jump straight to the end (a beat reached directly, or a "show me" control). */
  finish() { this.reset(); this.u = this.runLen; this.doneAt = 0; }

  get busy() { return this.u >= 0 && this.u < this.runLen; }
  get done() { return this.u >= this.runLen; }
  get ran() { return this.u >= 0; }
  get cooking() { return this.ran && !this.done; }
  /** Fraction of each ingredient already in the pan. */
  get taken() {
    const t = { besan: 0, ghee: 0, sugar: 0 };
    if (!this.ran) return t;
    this._scoops.forEach((s, i) => {
      if (this.u <= i * SCOOP_S) return;
      t[s.ing] += RECIPE[s.ing];
    });
    return t;
  }
  /** Laddoos on the plate right now. */
  get plated() {
    if (!this.ran) return 0;
    return Math.max(0, Math.min(this.res.laddoos, Math.floor((this.u - this.scoopEnd) / LADDOO_S)));
  }
  /** How much of each ingredient is in its dish right now. */
  get inDish() {
    if (!this.ran) return { besan: this.stock.besan, ghee: this.stock.ghee, sugar: this.stock.sugar };
    const t = this.taken;
    return {
      besan: Math.max(0, this.stock.besan - t.besan),
      ghee: Math.max(0, this.stock.ghee - t.ghee),
      sugar: Math.max(0, this.stock.sugar - t.sugar),
    };
  }

  /** How full each dish still is, 0..1 of its slider range. */
  get dishFrac() {
    const left = this.done ? this.res.left : this.inDish;
    return {
      besan: Math.max(0, left.besan) / MAX_CUPS,
      ghee: Math.max(0, left.ghee) / MAX_CUPS,
      sugar: Math.max(0, left.sugar) / MAX_CUPS,
    };
  }

  /** Advance; returns 'done' on the frame the run ends. */
  step(d) {
    if (!this.busy) return null;
    this.u = Math.min(this.runLen, this.u + d);
    if (this.u >= this.runLen) { this.doneAt = 0; return 'done'; }
    return null;
  }

  /** Where a scoop is at time u, or null once it has landed. */
  scoopAt(s, i) {
    const start = i * SCOOP_S;
    const f = (this.u - start) / (SCOOP_S * 0.86);
    if (f < 0) return null;
    if (f >= 1) return null;
    const b = LAYOUT.bowls[ING.findIndex((g) => g.key === s.ing)];
    const from = [b.x, LAYOUT.bowlY - 16];
    const to = [LAYOUT.pan.x, LAYOUT.pan.y - 6];
    return bez(from, [b.x, LAYOUT.bowlY - 60], [LAYOUT.pan.x - 40, LAYOUT.pan.y - 40], to, ease(f));
  }

  draw(ctx, c, t, o = {}) {
    drawRail(ctx, c);
    drawShelf(ctx, c, 12, 404, LAYOUT.shelfY);
    drawShelf(ctx, c, 12, 404, LAYOUT.midShelfY);
    drawProps(ctx, c);
    drawShelf(ctx, c, 12, 404, LAYOUT.benchY);
    const frac = this.dishFrac;
    ING.forEach((ing, i) => {
      const b = LAYOUT.bowls[i];
      drawDish(ctx, c, b.x, LAYOUT.bowlY, b.r, ing.key, frac[ing.key], t);
    });
    drawPan(ctx, c, LAYOUT.pan.x, LAYOUT.pan.y, LAYOUT.pan.r, this.cooking ? 1 : 0.25, t);
    drawPlate(ctx, c, LAYOUT.plate.x, LAYOUT.plate.y, LAYOUT.plate.r);
    drawPile(ctx, c, LAYOUT.plate.x, LAYOUT.plate.y, this.plated, t);
    // Scoops in flight.
    for (let i = 0; i < this._scoops.length; i++) {
      const p = this.scoopAt(this._scoops[i], i);
      if (!p) continue;
      const col = ingCol(c, this._scoops[i].ing);
      // A little ladle, with the ingredient riding in it.
      ctx.lineCap = 'round';
      ctx.strokeStyle = darken(STEEL(c), 0.2);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1] - 34);
      ctx.lineTo(p[0], p[1] - 12);
      ctx.stroke();
      ellipse(ctx, p[0], p[1], 11, 8);
      ctx.fillStyle = darken(STEEL(c), 0.3);
      ctx.fill();
      ellipse(ctx, p[0], p[1] - 2, 11, 8);
      ctx.fillStyle = STEEL(c);
      ctx.fill();
      ellipse(ctx, p[0], p[1] - 3, 7.5, 5);
      ctx.fillStyle = col;
      ctx.fill();
    }
  }
}

// -- The molecule rig -----------------------------------------------------------------------

const FLOW1 = 1.5, FLOW2 = 1.25, MOL_HOLD = 0.5;
const BOWL_SCALE = 0.62;   // the water molecule's scale while it is in the mixing bowl

/** Home spots for n balls stored as diatomic pairs: even indices lead, odd follow. */
function pairHomes(slots, off, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = slots[Math.floor(i / 2)] || [0, 0];
    out.push(i % 2 === 0 ? [p[0] - off, p[1]] : [p[0] + off, p[1]]);
  }
  return out;
}

/**
 * Where a water's two hydrogens sit around its oxygen, at scale s. The house
 * molOffsets overlaps them so much that the oxygen hides them, so the molecule
 * kitchen spaces them its own way and draws them at r(H) 4.5 s, r(O) 7 s.
 */
export function waterOffsets(s = 1) {
  const d = 11 * s;
  return [[-d, d * 0.2], [d, d * 0.2]];
}

/** Draw one water molecule (2 white + 1 red) with the given scale. */
export function drawWater(ctx, c, x, y, s = 1) {
  for (const [dx, dy] of waterOffsets(s)) drawBall(ctx, c, 'H', x + dx, y + dy, 4.5 * s);
  drawBall(ctx, c, 'O', x, y, 7 * s);
}

/** Packed slots inside a jar box, bottom up and centred, for n balls of radius r. */
function jarSlots(box, r, n) {
  const cx = (box.x0 + box.x1) / 2;
  const cols = Math.max(1, Math.floor((box.x1 - box.x0 - 18) / (r * 2.3)));
  const out = [];
  for (let i = 0; i < n; i++) {
    const col = i % cols, row = Math.floor(i / cols);
    const inRow = Math.min(cols, n - row * cols);
    out.push([
      cx + (col - (inRow - 1) / 2) * r * 2.3 + (row % 2 ? r * 0.45 : 0),
      box.y1 - 14 - row * r * 2.15,
    ]);
  }
  return out;
}

/**
 * The molecule kitchen: two gas jars, a mixing bowl where 2 H2 + O2 snaps into
 * 2 H2O, a beaker of water and a jar of whatever is in excess. One ball = 0.5 mol.
 */
export class MolKitchen {
  constructor(h2 = 3, o2 = 2) {
    this.h2 = h2;
    this.o2 = o2;
    this.u = -1;
    this.res = waterRun(h2, o2);
    this._build();
  }

  set(h2, o2) {
    this.h2 = h2;
    this.o2 = o2;
    this.u = -1;
    this.res = waterRun(h2, o2);
    this._build();
  }

  /** Back to an un-run kitchen, without rebuilding the jars. */
  reset() { this.u = -1; }

  _build() {
    this.res = waterRun(this.h2, this.o2);
    const mb = moleBalls(this.h2, this.o2);
    this.hBox = jarBox(LAYOUT.hJar.x, LAYOUT.hJar.y, LAYOUT.hJar.w, LAYOUT.hJar.h);
    this.oBox = jarBox(LAYOUT.oJar.x, LAYOUT.oJar.y, LAYOUT.oJar.w, LAYOUT.oJar.h);
    this.lBox = jarBox(LAYOUT.leftJar.x, LAYOUT.leftJar.y, LAYOUT.leftJar.w, LAYOUT.leftJar.h);
    this.bakerBox = { x0: LAYOUT.beaker.x - LAYOUT.beaker.w / 2 + 8, x1: LAYOUT.beaker.x + LAYOUT.beaker.w / 2 - 8,
      y0: LAYOUT.beaker.y - LAYOUT.beaker.h + 8, y1: LAYOUT.beaker.y - 10 };
    const mix = LAYOUT.mix;
    // Gases sit in their jars as diatomic pairs, the way the recipe writes them.
    const hHomes = pairHomes(jarSlots(this.hBox, 7, Math.ceil(mb.nh / 2)), 12.5, mb.nh);
    const oHomes = pairHomes(jarSlots(this.oBox, 10, Math.ceil(mb.no / 2)), 18, mb.no);
    const lSpots = jarSlots(this.lBox, 8, Math.max(1, mb.leftH + mb.leftO));
    const rnd = mulberry32(21);
    this.balls = [];
    this.waterD2 = [];
    let hi = 0, oi = 0, li = 0;
    for (let i = 0; i < mb.nh; i++) {
      const b = { el: 'H', s: hHomes[i], d1: 0.2 * (i % 5), d2: 0.1 * rnd() };
      if (hi < mb.waters * 2) { b.mol = hi >> 1; b.k = hi & 1; hi++; } else { b.li = li++; }
      b.jit = [rnd() * 6 - 3, rnd() * 5 - 2.5];
      this.balls.push(b);
    }
    for (let i = 0; i < mb.no; i++) {
      const b = { el: 'O', s: oHomes[i], d1: 0.28 * (i % 3), d2: 0.12 * rnd() };
      if (oi < mb.waters) { b.mol = oi; b.k = -1; this.waterD2[oi] = b.d2; oi++; } else { b.li = li++; }
      b.jit = [rnd() * 6 - 3, rnd() * 5 - 2.5];
      this.balls.push(b);
    }
    this.waterDone = this.waterD2.map((d2, m) => FLOW1 + d2 + m * 0.06 + FLOW2 * 0.78);
    // Where each water meets in the mixing bowl, and where each ends up in the beaker.
    this.molMeet = [], this.molEnd = [];
    for (let m = 0; m < mb.waters; m++) {
      const col = m % 2, row = Math.floor(m / 2);
      this.molMeet.push([mix.x + (col ? 9 : -9), mix.y - 4 + row * 17]);
      const r = Math.floor(m / 3), q = m % 3;
      this.molEnd.push([
        this.bakerBox.x0 + 18 + q * ((this.bakerBox.x1 - this.bakerBox.x0 - 36) / 2),
        this.bakerBox.y1 - 16 - r * 22,
      ]);
    }
    this.leftMeet = [];
    for (let i = 0; i < Math.max(1, mb.leftH + mb.leftO); i++) this.leftMeet.push(lSpots[i]);
    this.mb = mb;
  }

  get runLen() { return FLOW1 + FLOW2 + MOL_HOLD; }
  run() { this.u = 0; }
  finish() { this.u = this.runLen; }
  get busy() { return this.u >= 0 && this.u < this.runLen; }
  get done() { return this.u >= this.runLen; }
  get ran() { return this.u >= 0; }
  /** Waters that have reached the beaker. */
  get poured() {
    if (!this.ran) return 0;
    let n = 0;
    while (n < this.waterDone.length && this.u >= this.waterDone[n]) n++;
    return n;
  }
  get level() { return this.mb.waters ? (this.poured / this.mb.waters) * 0.85 : 0; }

  step(d) {
    if (!this.busy) return null;
    this.u = Math.min(this.runLen, this.u + d);
    if (this.u >= this.runLen) return 'done';
    return null;
  }

  _pos(b, t) {
    const u = this.u;
    const j = (k) => [Math.sin(t * 1.6 + k * 2.1) * 1.6, Math.cos(t * 1.3 + k * 1.7) * 1.6];
    const rest = b.mol != null ? this._bound(this.molMeet, b) : this.leftMeet[Math.min(b.li, this.leftMeet.length - 1)];
    if (u < 0) { const q = j(b.s[0] + b.s[1]); return [b.s[0] + q[0], b.s[1] + q[1]]; }
    const f1 = (u - b.d1) / FLOW1;
    if (f1 < 1) {
      if (f1 < 0) { const q = j(b.s[0] + b.s[1]); return [b.s[0] + q[0], b.s[1] + q[1]]; }
      return bez([b.s[0], b.s[1]], [b.s[0], b.s[1] - 54], [rest[0], rest[1] - 58], rest, ease(f1));
    }
    const end = b.mol != null ? this._bound(this.molEnd, b) : rest;
    const wait = FLOW1 + b.d2 + b.mol * 0.06;
    const g = (u - wait) / (FLOW2 * 0.78);
    if (g <= 0) {
      if (b.mol != null) return rest;
      const q = j(rest[0]); return [rest[0] + q[0], rest[1] + q[1]];
    }
    if (g >= 1) return end;
    const via = b.mol != null
      ? [LAYOUT.beaker.x, LAYOUT.beaker.y - LAYOUT.beaker.h + 10]
      : [LAYOUT.leftJar.x, LAYOUT.leftJar.y - LAYOUT.leftJar.h + 10];
    return bez(rest, [rest[0], rest[1] + 46], via, end, ease(Math.min(1, g)));
  }

  _bound(list, b) {
    const p = list[Math.min(b.mol, list.length - 1)];
    if (b.k < 0) return p;
    const off = waterOffsets(b.mol < 0 ? 1 : BOWL_SCALE)[b.k];
    return [p[0] + off[0], p[1] + off[1]];
  }

  /** Has a leftover ball finished its trip to the excess jar? */
  _landed(b) {
    return this.u - FLOW1 - b.d2 >= FLOW2 * 0.78;
  }

  draw(ctx, c, t) {
    const mix = LAYOUT.mix;
    const poured = this.poured;
    drawShelf(ctx, c, 12, 404, LAYOUT.mShelfY);
    drawShelf(ctx, c, 12, 404, LAYOUT.mBenchY);
    // The mixing bowl, behind the balls.
    drawDish(ctx, c, mix.x, mix.y, mix.r, 'besan', 0.02, t);
    // Balls that are still moving or still in their jar.
    for (const b of this.balls) {
      if (b.mol != null && b.mol < poured) continue;
      if (b.mol == null && this._landed(b)) continue;
      const p = this._pos(b, t);
      const s = b.mol != null && this.u >= FLOW1 ? BOWL_SCALE : 1;
      drawBall(ctx, c, b.el, p[0], p[1], (b.el === 'H' ? 7 : 10) * s);
    }
    // Glassware over the balls.
    drawJar(ctx, c, this.hBox, 0, { neck: true });
    drawJar(ctx, c, this.oBox, 0, { neck: true });
    drawBeaker(ctx, c, LAYOUT.beaker.x, LAYOUT.beaker.y, LAYOUT.beaker.w, LAYOUT.beaker.h, this.level);
    drawJar(ctx, c, this.lBox, 0, { neck: false });
    // And what has arrived, over its own glass.
    for (let m = 0; m < poured; m++) drawWater(ctx, c, this.molEnd[m][0], this.molEnd[m][1], 1.05);
    this._drawExcess(ctx, c, t);
  }

  /** The leftover balls, resting in the excess jar. */
  _drawExcess(ctx, c, t) {
    const rest = this.balls.filter((b) => b.mol == null && this._landed(b));
    const wH = rest.filter((b) => b.el === 'H');
    const wO = rest.filter((b) => b.el === 'O');
    const rows = 4;
    wH.forEach((b, i) => {
      const x = this.lBox.x0 + 16 + (i % rows) * 15;
      const y = this.lBox.y1 - 14 - Math.floor(i / rows) * 16;
      drawBall(ctx, c, 'H', x, y, 6, { alpha: 0.98 });
    });
    wO.forEach((b, i) => {
      const x = this.lBox.x1 - 18 - (i % rows) * 19;
      const y = this.lBox.y1 - 14 - Math.floor(i / rows) * 21;
      drawBall(ctx, c, 'O', x, y, 9, { alpha: 0.98 });
    });
  }
}

export {
  drawJar, jarBox, jarNeck, drawBall, drawDrop, drawBeaker, drawBoard, cardText, drawMark,
  pill, alpha, mix, lighten, darken, font, rr, ellipse, mulberry32, CERAMIC,
};
