/**
 * MembraneKit - L05-03-03 (Book V.3, "Spit and recycle"): the shared model and
 * the drawings for the three MembraneBudgetScene presets. Not a scene: no scene
 * class, no prose from the slides.
 *
 * The one idea: a bubble the cell takes in is a piece of its own wall, and the
 * wall the cell puts back out is a bubble made on the workshop floor that fuses
 * with the outer wall from the inside. So the surface holds its size exactly
 * when the two rates match, and the whole argument is a pair of numbers: wall in
 * per minute against wall out per minute. The rates balance; the wall that goes
 * out is not the wall that came in.
 *
 * Reused rather than redrawn (the same world, the same props):
 *   L05-03-01/MacrophageKit.js - drawBilayer, ringPts, drawCellFace,
 *     drawProtein, cytoCol/cytoHi/outsideCol/spentCol, BAND. The cell here is
 *     the same 20 um macrophage at a slightly smaller drawn scale (15 px/um
 *     instead of 16, to leave room for the ledger), and the wall is the same
 *     lipid bilayer the macrophage lesson drew.
 *   shared/StoryKit.js - the chips, the confetti, the wall texture, the colours.
 *
 * Numbers (the scene's own; logged in GENERATION-LOG.md):
 *   the cell: 20 um across, surface 1257 um2, drawn at 15 px/um -> radius 150 px;
 *   one bubble: 2.2 um across, the same bubble L05-03-01 pinched off, so its
 *     wall is 15.2 um2 = 1.21 per cent of the cell's surface;
 *   the clock: one minute of cell time takes 3 s on screen (the clock chip);
 *   a run stops at half the wall left, or at an eighth more than it began with,
 *     and only on the way it is actually going - so it always ends, and a cell
 *     that has reached the floor can still be dialled back into balance.
 *   The rates are the scene's own bookkeeping units (bubbles a minute on that
 *   compressed clock), chosen so a learner can reach the balance in seconds.
 *
 * The acid bag and the workshop floor are drawn several times life size, and
 * the Lens card says so; the cell and its bubbles keep their true sizes, so the
 * bubble's share of the wall is the number the lesson is about. Everything
 * inside the wall moves in as the cell shrinks, so nothing is ever left hanging
 * outside a wall that has got smaller.
 *
 * Wall that came IN is drawn in the spent (amber) colour and wall that goes
 * OUT in the free (blue) colour, so "the wall is inside now" and "this wall is
 * back on the surface" are visible rather than told.
 */
import {
  W, H, font, mix, alpha, darken, lighten, rr, ellipse, blob, pill, mulberry32, drawCard,
} from '../shared/StoryKit.js';
import {
  drawBilayer, ringPts, drawProtein, cytoCol, cytoHi, outsideCol, spentCol, BAND,
} from '../L05-03-01/MacrophageKit.js';

const TAU = Math.PI * 2;

// -- Numbers -------------------------------------------------------------------------

export const PX_UM = 15;                                   // px per micrometre
export const CELL_UM = 20;                                 // the macrophage, across
export const R0_UM = CELL_UM / 2;                          // 10
export const CELL_AREA = 4 * Math.PI * R0_UM ** 2;         // 1257 um2
export const CELL_R = (CELL_UM / 2) * PX_UM;               // 150 px
export const VES_UM = 2.2;                                 // one bubble, across
export const VES_R = (VES_UM / 2) * PX_UM;                 // 16.5 px
export const VES_AREA = Math.PI * VES_UM * VES_UM;         // 15.2 um2
export const VES_PCT = (100 * VES_AREA) / CELL_AREA;       // 1.21 per cent
export const MIN_S = 3.0;                                  // one cell minute takes 3 s
export const RATE_MAX = 12;                                // both dials
export const FLOOR = 0.5;                                  // a run ends at half the wall left
export const CEIL = 1.15;                                  // ... and at an eighth more wall than it began with
export const PILE_MAX = 12;                                // drawn waiting bubbles
export const STUCK_MAX = 8;                                // drawn blocked bubbles on the wall

/** How long each step of an animation takes, in seconds. */
export const T_BUD = 0.5, T_FLY = 0.55, T_OUT = 0.8, T_FUSE = 0.55, T_SPILL = 0.9;
export const T_LEG = { bud: 0.6, travel: 1.2, touch: 0.5, fuse: 0.7, spill: 1.0, settle: 0.7 };
export const T_LEG_IN = { leave: 0.7, travel: 1.2, fuse: 0.4, cut: 1.1, out: 0.8 };
/** The steps of each followed leg, in order (the leg cards tick these off). */
export const LEG_IN_ORDER = ['leave', 'travel', 'fuse', 'cut', 'out'];
export const LEG_OUT_ORDER = ['bud', 'travel', 'touch', 'fuse', 'spill', 'settle'];

// -- Layouts -------------------------------------------------------------------------

/** The observe scene and the what-if share one cell, so one lesson reads as one place. */
export const LAY_OBS = {
  cell:  { x: 222, y: 292, r: CELL_R },
  bag:   { x: 176, y: 252, r: 40 },
  floor: { x: 274, y: 352, r: 26 },
  pile:  { x: 278, y: 258, cols: 3, gap: 32, max: PILE_MAX },
  face:  { x: 166, y: 344, s: 28 },
  cardA: { x: 448, y: 40, w: 216, h: 240 },
  cardB: { x: 448, y: 300, w: 216, h: 184 },
  fuse:  -Math.PI / 2,          // the point on the wall the outgoing bubbles meet
  chipY: 486,
};

/** The explain scene: the same cell, moved left, with two leg cards on the right. */
export const LAY_SIDE = {
  cell:  { x: 210, y: 300, r: 136 },
  bag:   { x: 172, y: 266, r: 36 },
  floor: { x: 252, y: 352, r: 24 },
  pile:  { x: 258, y: 270, cols: 3, gap: 28, max: 9 },
  face:  { x: 160, y: 342, s: 26 },
  cardA: { x: 424, y: 44, w: 240, h: 214 },   // the in leg
  cardB: { x: 424, y: 280, w: 240, h: 204 },  // the out leg
  fuse:  -Math.PI / 2,
  chipY: 502,
};

// -- Colours, on theme tokens only --------------------------------------------------------

export const acidCol = (c) => mix(c.bgSurface, c.warning, 0.58);
export const acidHi = (c) => mix(c.bgSurface, c.warning, 0.82);
export const floorCol = (c) => mix(c.bgSurface, c.s6, 0.44);
export const floorHi = (c) => mix(c.bgSurface, c.s6, 0.66);
export const loadCol = (c, k) => c[{ hormone: 's7', cutter: 's6', fence: 's3' }[k] || 's1'];
export const pieceCol = (c, k) => c[{ sugar: 's7', amino: 's4', fatty: 's1' }[k] || 's7'];
export const inCol = (c) => spentCol(c);      // wall that came in
export const outCol = (c) => mix(c.s1, c.bgSurface, 0.14);  // wall going back out

const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) * (1 - u));
const clamp01 = (u) => (Number.isFinite(u) ? (u < 0 ? 0 : u > 1 ? 1 : u) : 0);

// -- Small text helper -------------------------------------------------------------------------

/** One line of text in a card, left by default. Never under 14 px. */
export function ctext(ctx, c, x, y, text, o = {}) {
  ctx.font = font(c, o.weight || 700, o.size || 15, o.display);
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = o.col || c.label;
  ctx.fillText(text, x, y);
}

// -- The backdrop --------------------------------------------------------------------------------

/**
 * Inside the body: a soft field of collagen strokes and a few pale cells out of
 * focus, in the same idiom as MacrophageKit's drawTissue (which draws the
 * scrape this lesson does not need). Seeded, so the scene always opens the
 * same way and a parked scene still sits still.
 */
export function drawBody(ctx, c) {
  ctx.fillStyle = mix(c.bgDeep, c.s5, 0.07);
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 4; i++) {
    ellipse(ctx, 90 + i * 200, 190 + (i % 2) * 180, 250, 148, 0.3);
    ctx.fillStyle = alpha(i % 2 ? c.s4 : c.s2, 0.032);
    ctx.fill();
  }
  const rnd = mulberry32(21);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const x = -40 + rnd() * (W + 80), y = 60 + rnd() * (H - 90);
    const a = -0.5 + rnd() * 1.0, L = 130 + rnd() * 180, bow = 26 + rnd() * 30;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * L * 0.5 - Math.sin(a) * bow * s,
        y + Math.sin(a) * L * 0.5 + Math.cos(a) * bow * s,
        x + Math.cos(a) * L, y + Math.sin(a) * L);
      ctx.strokeStyle = alpha(c.labelMuted, 0.10 + rnd() * 0.06);
      ctx.lineWidth = 3 + rnd() * 2.5;
      ctx.stroke();
    }
  }
  ctx.restore();
  for (const v of [[64, 92, 9], [612, 128, 7], [40, 452, 8], [596, 470, 9], [128, 500, 7]]) {
    const col = mix(c.bgSurface, c.s1, 0.3);
    blob(ctx, v[0], v[1] + 2, v[2], v[2] * 0.9, 6, 0.1, 0);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    blob(ctx, v[0], v[1], v[2], v[2] * 0.9, 6, 0.1, 0);
    ctx.fillStyle = alpha(col, 0.8);
    ctx.fill();
  }
  // other cells of the same tissue, out of focus, so the field is not a void
  for (const g of [{ x: 596, y: 86, r: 40 }, { x: 74, y: 462, r: 46 }, { x: 520, y: 500, r: 32 }]) {
    ctx.save();
    ctx.globalAlpha *= 0.5;
    ctx.beginPath();
    ctx.arc(g.x + 2, g.y + 3, g.r, 0, TAU);
    ctx.fillStyle = darken(cytoCol(c), 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(g.x, g.y, g.r, 0, TAU);
    ctx.fillStyle = cytoCol(c);
    ctx.fill();
    drawBilayer(ctx, c, ringPts(g.x, g.y, g.r, 40), {
      closed: true, band: 9, pitch: 12, bead: 2.2, head: mix(c.s1, c.bgDeep, 0.2),
    });
    ctx.restore();
  }
}

// -- Things: what a cut-up vesicle leaves, and what an outgoing one carries --------------------------

/**
 * A piece of a cut-up thing. kind: sugar (a six-ring), amino (a bean with a
 * spot), fatty (a head with a tail). Cushion shade, flat fill, one highlight.
 */
export function drawPiece(ctx, c, kind, x, y, s, o = {}) {
  const col = o.col || pieceCol(c, kind);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y);
  ctx.rotate(o.rot || 0);
  if (kind === 'sugar') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      const px = Math.cos(a) * 5 * s, py = Math.sin(a) * 5 * s;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.32);
    ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = col;
    ctx.stroke();
    ellipse(ctx, -1.6 * s, -1.6 * s, 1.6 * s, 1.1 * s, -0.5);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
  } else if (kind === 'amino') {
    ctx.beginPath(); ctx.arc(-2.4 * s, 0.8 * s, 3.6 * s, 0, TAU);
    ctx.arc(2.4 * s, -0.8 * s, 3.6 * s, 0, TAU);
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    ctx.beginPath(); ctx.arc(-2.4 * s, 0, 3.2 * s, 0, TAU);
    ctx.arc(2.4 * s, -1.6 * s, 3.2 * s, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, -3.2 * s, -1.4 * s, 1.3 * s, 0.8 * s, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  } else {
    ctx.strokeStyle = darken(col, 0.3);
    ctx.lineWidth = 3.2 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1 * s, 0);
    ctx.quadraticCurveTo(5 * s, 2 * s, 7.5 * s, 1 * s);
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(1 * s, -0.6 * s);
    ctx.quadraticCurveTo(5 * s, 1.2 * s, 7.5 * s, 0.2 * s);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(-1.6 * s, 0, 3.2 * s, 0, TAU);
    ctx.fillStyle = darken(col, 0.32); ctx.fill();
    ctx.beginPath(); ctx.arc(-1.6 * s, -0.8 * s, 2.8 * s, 0, TAU);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, -2.4 * s, -1.6 * s, 1.1 * s, 0.7 * s, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  ctx.restore();
}

/** A load an outgoing vesicle carries: a hormone, a cutter, or a bit of new fence. */
export function drawLoad(ctx, c, kind, x, y, s, o = {}) {
  const col = o.col || loadCol(c, kind);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y);
  ctx.rotate(o.rot || 0);
  if (kind === 'hormone') {
    for (const [dx, dy, r] of [[-3.4, 1.6, 2.6], [3.4, 1.6, 2.6], [0, -3.4, 3.2]]) {
      ctx.beginPath(); ctx.arc(dx, dy + 1, r + 0.9, 0, TAU);
      ctx.fillStyle = darken(col, 0.32); ctx.fill();
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, TAU);
      ctx.fillStyle = col; ctx.fill();
      ellipse(ctx, dx - r * 0.3, dy - r * 0.34, r * 0.36, r * 0.24, -0.5);
      ctx.fillStyle = lighten(col, 0.55); ctx.fill();
    }
  } else if (kind === 'cutter') {
    wedge(ctx, 0, 0, 5.2 * s, 1.0, col);
  } else {
    rr(ctx, -5.5 * s, -1.6 * s, 11 * s, 3.2 * s, 1.6 * s);
    ctx.fillStyle = darken(col, 0.32); ctx.fill();
    rr(ctx, -5.5 * s, -2.6 * s, 11 * s, 3.2 * s, 1.6 * s);
    ctx.fillStyle = col; ctx.fill();
    for (const s2 of [-1, 1]) {
      ctx.beginPath(); ctx.arc(s2 * 3.4 * s, -2.6 * s, 1.5 * s, 0, TAU);
      ctx.fillStyle = lighten(col, 0.4); ctx.fill();
    }
  }
  ctx.restore();
}

/** A cutter: a disc with a notch, the notch closing as `close` goes 0..1. */
export function wedge(ctx, x, y, r, close, col) {
  const g = 1.15 - 0.82 * close;     // half the mouth, in radians
  const body = (rr2, fill) => {
    ctx.beginPath();
    ctx.moveTo(x + rr2 * Math.cos(-g), y + rr2 * Math.sin(-g));
    ctx.lineTo(x, y);
    ctx.arc(x, y, rr2, -g, g);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  body(r, darken(col, 0.32));
  body(r * 0.88, col);
  ctx.strokeStyle = darken(col, 0.45);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.88, g, TAU - g);
  ctx.stroke();
  ellipse(ctx, x - r * 0.36, y - r * 0.3, r * 0.26, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}

// -- The apparatus pieces ---------------------------------------------------------------------------

/** One bubble of wall: a soft disc, then the wall itself, in the colour given. */
export function drawBubble(ctx, c, x, y, r, col, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x + 1, y + 2.5, r, 0, TAU);
  ctx.fillStyle = darken(mix(col, c.bgDeep, 0.35), 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = mix(outsideCol(c), c.bgSurface, 0.42);
  ctx.fill();
  drawBilayer(ctx, c, ringPts(x, y, r, 30), {
    closed: true, band: o.band ?? 9, pitch: o.pitch ?? 8.5, bead: o.bead ?? 2.4, head: col,
  });
  ctx.restore();
}

/**
 * The acid bag: a room of wall with acid in it and cutters that only work in
 * acid. o.cut is 0..1 (the cutters closing), o.load a piece kind to show inside.
 */
export function drawAcidBag(ctx, c, D, t, o = {}) {
  const { x, y, r } = D;
  const cut = o.cut ?? 0;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + 2, y + 4, r, 0, TAU);
  ctx.fillStyle = darken(acidCol(c), 0.34);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = acidCol(c);
  ctx.fill();
  // the acid, a little lighter towards the middle so it is not one flat disc
  ellipse(ctx, x, y, r * 0.82, r * 0.82);
  ctx.fillStyle = alpha(acidHi(c), 0.4);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = t * 0.5 + i * 2.1;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.52, y + Math.sin(a * 1.3) * r * 0.5, 2.4, 0, TAU);
    ctx.fillStyle = alpha(c.warning, 0.5);
    ctx.fill();
  }
  const spots = [[-0.42, -0.3, 1.15], [0.36, -0.12, 1.25], [0.05, 0.42, 1.05]];
  spots.forEach(([dx, dy, sc], i) => {
    wedge(ctx, x + dx * r, y + dy * r, 10 * sc, i === 0 ? cut : 0.1 + 0.12 * Math.sin(t + i), c.s6);
  });
  if (o.load) drawLoad(ctx, c, o.load, x, y, 0.9, { alpha: 1 - cut * 0.7 });
  if (o.ring !== false) drawBagRing(ctx, c, D);
  ctx.restore();
}

/**
 * The workshop floor: a short stack of flattened sacs, with the bubble that is
 * being made on it. o.bud is 0..1 (how far the new bubble has come off).
 */
export function drawFloor(ctx, c, D, t, o = {}) {
  const { x, y, r } = D;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const yy = y + r * 0.44 - i * r * 0.42;
    const w = r * (1.5 - i * 0.16);
    rr(ctx, x - w / 2, yy - r * 0.24, w, r * 0.46, r * 0.22);
    ctx.fillStyle = darken(floorCol(c), 0.32);
    ctx.fill();
    rr(ctx, x - w / 2, yy - r * 0.34, w, r * 0.46, r * 0.22);
    ctx.fillStyle = mix(floorCol(c), floorHi(c), i * 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - w * 0.34, yy - r * 0.28);
    ctx.quadraticCurveTo(x, yy - r * 0.42, x + w * 0.34, yy - r * 0.28);
    ctx.strokeStyle = alpha(lighten(floorHi(c), 0.3), 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (o.bud) {
    const b = clamp01(o.bud);
    const bx = x + r * 0.1, by = y - r * 0.5 - b * r * 0.9;
    drawBubble(ctx, c, bx, by, VES_R * 0.8, outCol(c), { band: 8, pitch: 7, bead: 2.2 });
  }
  ctx.restore();
}

/**
 * How much of the cell is left: everything drawn inside the wall moves in with
 * it, so a shrunken cell never has its own furniture hanging outside it. The
 * furniture's own sizes do not change - a lysosome does not shrink when the
 * cell does.
 */
export const fitK = (L, r) => r / L.cell.r;
export function fitPt(L, k, p) {
  return { x: L.cell.x + (p.x - L.cell.x) * k, y: L.cell.y + (p.y - L.cell.y) * k, r: p.r };
}

/** Where the bubble is made on the workshop floor, at the cell's current size. */
export function floorBud(L, k) {
  const f = fitPt(L, k, L.floor);
  return { x: f.x + f.r * 0.1, y: f.y - f.r * 0.5 - VES_R * 0.8 };
}

/** Where the i-th waiting bubble sits in the pile, at the cell's current size. */
export function pileSlot(L, i, k = 1) {
  const p = L.pile, cols = p.cols, gap = p.gap;
  const n = Math.min(i, p.max - 1);
  return {
    x: L.cell.x + (p.x + ((n % cols) - (cols - 1) / 2) * gap - L.cell.x) * k,
    y: L.cell.y + (p.y + (Math.floor(n / cols) - 0.5) * gap - L.cell.y) * k,
  };
}

/** The cell's own furniture: a few power plants and free dots, fixed so it rests. */
export function drawOrganelles(ctx, c, x, y, r, t) {
  const spots = [[-0.62, 0.36, 13, 0.5], [-0.10, 0.70, 11, -0.7], [0.52, 0.34, 10, 1.0]];
  for (const [fx, fy, rr0, rot] of spots) {
    const px = x + fx * r, py = y + fy * r;
    ellipse(ctx, px + 1.5, py + 2.5, rr0, rr0 * 0.52, rot);
    ctx.fillStyle = alpha(darken(c.s4, 0.4), 0.95);
    ctx.fill();
    ellipse(ctx, px, py, rr0, rr0 * 0.52, rot);
    ctx.fillStyle = alpha(mix(c.s4, c.bgSurface, 0.3), 0.95);
    ctx.fill();
    ctx.strokeStyle = alpha(darken(c.s4, 0.35), 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const ox = Math.cos(rot + 1.57) * (k - 1) * rr0 * 0.42;
      const oy = Math.sin(rot + 1.57) * (k - 1) * rr0 * 0.42;
      ctx.moveTo(px + ox - Math.cos(rot) * rr0 * 0.6, py + oy - Math.sin(rot) * rr0 * 0.6);
      ctx.lineTo(px + ox + Math.cos(rot) * rr0 * 0.6, py + oy + Math.sin(rot) * rr0 * 0.6);
    }
    ctx.stroke();
  }
  const rnd = mulberry32(9);
  for (let i = 0; i < 16; i++) {
    const a = rnd() * TAU, d = 0.16 + rnd() * 0.74;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d * r, y + Math.sin(a) * d * r, 2 + rnd() * 2.2, 0, TAU);
    ctx.fillStyle = alpha(rnd() < 0.5 ? c.s2 : c.labelMuted, 0.4);
    ctx.fill();
  }
}

/** The cell: cytoplasm, furniture, the wall, and a few surface proteins. */
export function drawCell(ctx, c, L, o = {}) {
  const r = o.r ?? L.cell.r;
  drawCellFill(ctx, c, L, o);
  drawCellWall(ctx, c, L, o);
}

/** The cytoplasm and what floats in it. */
export function drawCellFill(ctx, c, L, o = {}) {
  const r = o.r ?? L.cell.r;
  const { x, y } = L.cell;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r - BAND * 0.5, 0, TAU);
  ctx.fillStyle = cytoCol(c);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r - BAND * 0.5, 0, TAU);
  ctx.clip();
  ellipse(ctx, x + r * 0.2, y + r * 0.3, r * 0.66, r * 0.56, 0.4);
  ctx.fillStyle = alpha(cytoHi(c), 0.24);
  ctx.fill();
  drawOrganelles(ctx, c, x, y, r - BAND * 0.5, o.t ?? 0);
  ctx.beginPath();
  ctx.arc(x, y, r - BAND * 0.5 - 9, 2.5, 4.6);
  ctx.strokeStyle = alpha(lighten(cytoHi(c), 0.35), 0.28);
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The wall itself, with a few shaped proteins standing on it. */
export function drawCellWall(ctx, c, L, o = {}) {
  const r = o.r ?? L.cell.r;
  const { x, y } = L.cell;
  drawBilayer(ctx, c, ringPts(x, y, r, 76), { closed: true, band: BAND, pitch: 15, bead: 3.6 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.42;
    drawProtein(ctx, c, x + Math.cos(a) * (r + BAND * 0.42), y + Math.sin(a) * (r + BAND * 0.42),
      a - Math.PI / 2, { close: 0.12 + 0.1 * Math.sin((o.t ?? 0) * 1.2 + i), w: 7, h: 11 });
  }
}

/** Clip to just outside the cell, so a bubble still being swallowed stays outside it. */
export function outsideClip(ctx, L, r) {
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.arc(L.cell.x, L.cell.y, r - BAND * 0.5, 0, TAU);
  ctx.clip('evenodd');
}

// -- The ledger cards ---------------------------------------------------------------------------------

/**
 * Card A on the observe scene: the three numbers the slide asks to read.
 * The values are held by the caller, never recomputed here per frame.
 */
export function drawBooks(ctx, c, B, o = {}) {
  const k = B;
  drawCard(ctx, c, k.x, k.y, k.w, k.h);
  pill(ctx, c, 'the books', k.x + 14, k.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
  const rows = [
    ['wall in', `${o.wallIn.toFixed(1)}%/min`, c.s2],
    ['wall out', `${o.wallOut.toFixed(1)}%/min`, c.s1],
    ['cell size', `${o.sizePct}%`, o.sizePct < 55 ? c.bad : c.label],
  ];
  rows.forEach(([lab, val, col], i) => {
    const y = k.y + 62 + i * 52;
    ctext(ctx, c, k.x + 16, y - 11, lab, { size: 14, col: c.labelMuted });
    ctx.font = font(c, 800, 22, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = col;
    ctx.fillText(val, k.x + k.w - 16, y + 5);
    ctx.strokeStyle = alpha(c.stroke, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (i < 2) { ctx.moveTo(k.x + 16, y + 24); ctx.lineTo(k.x + k.w - 16, y + 24); }
    ctx.stroke();
  });
  // so the two readouts can be read against each other
  ctext(ctx, c, k.x + 16, k.y + 214, `one bubble: ${VES_PCT.toFixed(1)}%`, { size: 14, col: c.labelMuted });
}

/** Card B: the waiting bubbles, and the acid bag's tally. */
export function drawPileCard(ctx, c, B, o = {}) {
  const k = B;
  const n = o.waiting ?? 0;
  drawCard(ctx, c, k.x, k.y, k.w, k.h);
  pill(ctx, c, 'inside the cell', k.x + 14, k.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
  ctext(ctx, c, k.x + 16, k.y + 52, 'waiting', { size: 14, col: c.labelMuted });
  ctx.font = font(c, 800, 40, true);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = n ? c.label : c.labelMuted;
  ctx.fillText(String(n), k.x + 16, k.y + 86);
  const cols = 4, gap = 28, gx = k.x + 112, gy = k.y + 58;
  for (let i = 0; i < 12; i++) {
    const cx = gx + (i % cols) * gap, cy = gy + Math.floor(i / cols) * gap;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, TAU);
    ctx.fillStyle = i < Math.min(n, 12) ? inCol(c) : mix(c.bgDeep, c.raised, 0.7);
    ctx.fill();
    if (i < Math.min(n, 12)) {
      drawBilayer(ctx, c, ringPts(cx, cy, 9, 14), { closed: true, band: 4, pitch: 6, bead: 1.5, head: inCol(c) });
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, TAU);
      ctx.fillStyle = alpha(c.labelMuted, 0.6);
      ctx.fill();
    }
  }
  ctext(ctx, c, k.x + 16, k.y + 144, `cut up in the bag: ${o.digested ?? 0}`, { size: 14, col: c.labelMuted });
  ctext(ctx, c, k.x + 16, k.y + 168, `out the wall: ${o.delivered ?? 0}`, { size: 14, col: c.labelMuted });
}

/** The what-if's one card: the size, and what got out. */
export function drawWhatCard(ctx, c, B, o = {}) {
  const k = B;
  drawCard(ctx, c, k.x, k.y, k.w, k.h);
  pill(ctx, c, 'the books', k.x + 14, k.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
  ctx.font = font(c, 800, 52, true);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = o.sizePct < 55 ? c.bad : c.label;
  ctx.fillText(`${o.sizePct}%`, k.x + 16, k.y + 74);
  ctext(ctx, c, k.x + 16, k.y + 118, 'of the wall left', { size: 14, col: c.labelMuted });
  const rows = [
    ['delivered outside', `${o.delivered ?? 0}`, o.delivered ? c.good : c.bad],
    ['bubbles waiting', `${o.waiting ?? 0}`, c.label],
    ['stuck at the wall', `${o.stuck ?? 0}`, o.stuck ? c.warning : c.labelMuted],
  ];
  rows.forEach(([lab, val, col], i) => {
    const y = k.y + 146 + i * 34;
    ctext(ctx, c, k.x + 16, y, lab, { size: 14, col: c.labelMuted });
    ctx.font = font(c, 800, 19, true);
    ctx.textAlign = 'right';
    ctx.fillStyle = col;
    ctx.fillText(val, k.x + k.w - 16, y);
  });
}

/**
 * The steps of each leg, in the words the cards tick off. Short enough to sit
 * inside a 240 px card with the checker's 0.57 char-widths per px.
 */
export const LEG_LINES = {
  in: ['leaves the pile', 'carried to the acid bag', 'fuses with it', 'cut into pieces', 'pieces out to the cell'],
  out: ['made on the floor', 'carried to the wall', 'meets the wall', 'fuses from inside', 'spills out', 'wall joins the cell'],
};
/** The two names the slide gives its two legs, one per card. */
export const LEG_NAME = {
  in: 'lysosome: splitting body',
  out: 'exocytosis: out of the cell',
};

/** One of the explain scene's two leg cards. leg: 'in' | 'out'; o.step is how many steps are done. */
export function drawLegCard(ctx, c, B, leg, o = {}) {
  const k = B;
  const col = leg === 'in' ? c.s2 : c.s1;      // bright, so a tick reads on the card
  const hot = o.hot;
  drawCard(ctx, c, k.x, k.y, k.w, k.h);
  pill(ctx, c, leg === 'in' ? 'in' : 'out', k.x + 14, k.y + 22, { bg: hot ? col : c.labelMuted, size: 14, align: 'left' });
  ctext(ctx, c, k.x + 14, k.y + 41, LEG_NAME[leg], { size: 14, col: c.labelMuted });
  const lines = LEG_LINES[leg];
  const gap = lines.length > 5 ? 26 : 30;
  lines.forEach((text, i) => {
    const on = o.step >= i + 1;
    const y = k.y + 62 + i * gap;
    const cx = k.x + 26;
    ctx.beginPath();
    ctx.arc(cx, y, 9, 0, TAU);
    ctx.fillStyle = on ? col : mix(c.bgDeep, c.raised, 0.7);
    ctx.fill();
    if (on) {
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 4.5, y); ctx.lineTo(cx - 1, y + 3.5); ctx.lineTo(cx + 4.5, y - 3.5);
      ctx.stroke();
    }
    ctext(ctx, c, k.x + 46, y, text, { size: 14, col: on ? c.label : c.labelMuted });
  });
}

/** A padlock, for the block drawn on the fusion step. Flat body, one highlight. */
export function drawLock(ctx, c, x, y, s, col) {
  const w = 15 * s, h = 13 * s, sh = 11 * s;
  ctx.save();
  ctx.lineCap = 'round';
  // the shackle, behind the body
  ctx.strokeStyle = darken(col, 0.34);
  ctx.lineWidth = 3.4 * s;
  ctx.beginPath();
  ctx.arc(x, y - h * 0.5, sh * 0.5, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = lighten(col, 0.2);
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.arc(x, y - h * 0.5, sh * 0.5, Math.PI, 0);
  ctx.stroke();
  rr(ctx, x - w / 2 + 1, y - h * 0.5, w, h, 3.5 * s);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  rr(ctx, x - w / 2, y - h * 0.5 - 1.5 * s, w, h, 3.5 * s);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - w * 0.16, y - h * 0.22, w * 0.16, h * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 0.4 * s, 2.2 * s, 0, TAU);
  ctx.fillStyle = darken(col, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - 0.4 * s);
  ctx.lineTo(x, y + 3.2 * s);
  ctx.strokeStyle = darken(col, 0.5);
  ctx.lineWidth = 1.8 * s;
  ctx.stroke();
  ctx.restore();
}

// -- The traffic: bubbles budding in, bubbles going out, and the one being followed ----------------------

/** The acid bag's own wall, drawn after whatever is inside it. */
export function drawBagRing(ctx, c, D) {
  const { x, y, r } = D;
  drawBilayer(ctx, c, ringPts(x, y, r, 34), { closed: true, band: 11, pitch: 8, bead: 2.4 });
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.strokeStyle = alpha(c.warning, 0.4);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** The bubbles that are budding in at the wall and flying to the pile. */
export function drawBuds(ctx, c, L, m, t) {
  const r = m.rPx;
  const k = fitK(L, r);
  // still outside: clipped to the outside, so the wall's own heads cover them
  ctx.save();
  outsideClip(ctx, L, r);
  for (const b of m.buds) {
    if (b.t >= T_BUD) continue;
    const a = b.a;
    const u = ease(b.t / T_BUD);
    const d = (1 - u) * VES_R * 1.1;
    const bx = L.cell.x + Math.cos(a) * (r + d);
    const by = L.cell.y + Math.sin(a) * (r + d);
    drawBubble(ctx, c, bx, by, VES_R * (0.7 + 0.3 * u), inCol(c));
  }
  ctx.restore();
  // inside: flying on to its place in the pile
  for (const b of m.buds) {
    if (b.t < T_BUD) continue;
    const a = b.a;
    const wx = L.cell.x + Math.cos(a) * r, wy = L.cell.y + Math.sin(a) * r;
    const u = ease((b.t - T_BUD) / T_FLY);
    const slot = pileSlot(L, b.slot, k);
    drawBubble(ctx, c, wx + (slot.x - wx) * u, wy + (slot.y - wy) * u, VES_R, inCol(c));
  }
}

/** The outgoing bubbles: on their way, fusing, spilling - or stuck at the wall. */
export function drawOuts(ctx, c, L, m, t) {
  const r = m.rPx;
  const k = fitK(L, r);
  for (const b of m.outs) {
    if (b.stuck) {
      // piled against the wall in two rings, each one ringed in warning colour
      // so a held bubble reads in the light theme too
      const ring = b.slot < STUCK_MAX / 2 ? 0 : 1;
      const col = ring ? (STUCK_MAX / 2 - 1 - b.slot) : b.slot;
      const a = L.fuse + (col - (STUCK_MAX / 2 - 1) / 2) * 0.3;
      const d = r - VES_R * (ring ? 2.4 : 1.05);
      const bx = L.cell.x + Math.cos(a) * d, by = L.cell.y + Math.sin(a) * d;
      drawBubble(ctx, c, bx, by, VES_R, outCol(c));
      ctx.beginPath();
      ctx.arc(bx, by, VES_R + 4, 0, TAU);
      ctx.strokeStyle = alpha(c.warning, 0.8);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      continue;
    }
    const fx = L.cell.x + Math.cos(L.fuse) * (r - VES_R * 0.55);
    const fy = L.cell.y + Math.sin(L.fuse) * (r - VES_R * 0.55);
    const bud = floorBud(L, k);
    const sx = bud.x, sy = bud.y;
    if (b.t < T_OUT) {
      const u = ease(b.t / T_OUT);
      drawBubble(ctx, c, sx + (fx - sx) * u, sy + (fy - sy) * u, VES_R, outCol(c));
      drawLoad(ctx, c, b.k, sx + (fx - sx) * u, sy + (fy - sy) * u, 0.8, { alpha: 0.9 });
    } else if (b.t < T_OUT + T_FUSE) {
      const u = (b.t - T_OUT) / T_FUSE;
      drawBubble(ctx, c, fx, fy, VES_R * (1 - 0.25 * u), outCol(c));
      drawLoad(ctx, c, b.k, fx, fy, 0.8, { alpha: 1 - u });
      fuseFlash(ctx, c, fx, fy, u);
    } else {
      const u = (b.t - T_OUT - T_FUSE) / T_SPILL;
      ctx.save();
      outsideClip(ctx, L, r);
      for (let i = 0; i < 3; i++) {
        const a = L.fuse + (i - 1) * 0.34;
        const d = r + 20 + u * 60;
        drawLoad(ctx, c, b.k, L.cell.x + Math.cos(a) * d, L.cell.y + Math.sin(a) * d, 1.1,
          { alpha: Math.max(0, 1 - u) * 0.95 });
      }
      ctx.restore();
    }
  }
}

/** A soft burst where a bubble fused with the wall. */
export function fuseFlash(ctx, c, x, y, k) {
  if (k <= 0) return;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, k) * 0.9;
  ctx.beginPath();
  ctx.arc(x, y, VES_R + 6 + (1 - k) * 26, 0, TAU);
  ctx.strokeStyle = lighten(outCol(c), 0.4);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** The one vesicle the learner is following: in to the acid bag, or out to the wall. */
export function drawLeg(ctx, c, L, m, t) {
  const g = m.leg;
  if (!g) return;
  const r = m.rPx;
  const k = fitK(L, r);
  if (g.dir === 'in') {
    const slot = pileSlot(L, g.i, k);
    const b = fitPt(L, k, L.bag);
    const toB = Math.atan2(b.y - slot.y, b.x - slot.x);
    const rim = { x: b.x + Math.cos(toB) * (b.r - VES_R * 0.5), y: b.y + Math.sin(toB) * (b.r - VES_R * 0.5) };
    const kinds = ['sugar', 'amino', 'fatty'];
    let x = slot.x, y = slot.y, show = true;
    if (g.phase === 'leave') y -= 20 * ease(g.u);
    else if (g.phase === 'travel') {
      const u = ease(g.u);
      x = slot.x + (rim.x - slot.x) * u;
      y = slot.y - 20 + (rim.y - slot.y + 20) * u;
    } else { x = b.x; y = b.y; show = g.phase === 'fuse'; }
    if (show) {
      drawBubble(ctx, c, x, y, VES_R * (g.phase === 'fuse' ? 1 - 0.3 * g.u : 1), inCol(c));
      // what is in it, until the cutters have been through it
      const cut = g.phase === 'fuse' ? g.u * 0.6 : 0;
      for (let i = 0; i < 3; i++) {
        const a = toB + (i - 1) * 2.1;
        const d = 4 + cut * 12;
        drawPiece(ctx, c, kinds[i], x + Math.cos(a) * d, y + Math.sin(a) * d, 0.55,
          { alpha: 1 - cut, rot: t * 0.5 + i });
      }
      ctx.save();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(x, y, VES_R + 8 + Math.sin(t * 5) * 1.4, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    // the pieces, once the cutters have been through it
    if (g.phase === 'cut' || g.phase === 'out') {
      for (let i = 0; i < 3; i++) {
        const a = toB + (i - 1) * 0.6;
        const d = 10 + g.pieces * (b.r + 46);
        const px = b.x + Math.cos(a) * d, py = b.y + Math.sin(a) * d;
        drawPiece(ctx, c, kinds[i], px, py, 1.4, { alpha: 1 - g.pieces * 0.3, rot: t * 0.8 + i });
      }
    }
    return;
  }
  // the out leg
  const fx = L.cell.x + Math.cos(L.fuse) * (r - VES_R * 0.55);
  const fy = L.cell.y + Math.sin(L.fuse) * (r - VES_R * 0.55);
  const bud = floorBud(L, k);
  const sx = bud.x, sy = bud.y;
  let x = sx, y = sy;
  if (g.phase === 'bud') { x = sx; y = sy; }
  else if (g.phase === 'travel') {
    const u = ease(g.u);
    x = sx + (fx - sx) * u;
    y = sy + (fy - sy) * u;
  } else { x = fx; y = fy; }
  if (g.phase !== 'spill' && g.phase !== 'settle') {
    const grow = g.phase === 'bud' ? 0.5 + 0.5 * ease(g.u) : 1;
    drawBubble(ctx, c, x, y, VES_R * grow, outCol(c));
    drawLoad(ctx, c, g.load, x, y, 0.8, { alpha: 1 });
  }
  if (g.phase === 'fuse') fuseFlash(ctx, c, x, y, g.u);
  if (g.phase === 'touch' || g.phase === 'fuse') {
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(x, y, VES_R + 8, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  if (g.phase === 'spill' || g.phase === 'settle') {
    ctx.save();
    outsideClip(ctx, L, r);
    for (let i = 0; i < 3; i++) {
      const a = L.fuse + (i - 1) * 0.34;
      const d = r + 12 + g.spill * 70;
      drawLoad(ctx, c, g.load, L.cell.x + Math.cos(a) * d, L.cell.y + Math.sin(a) * d, 0.8,
        { alpha: g.phase === 'settle' ? Math.max(0, 0.9 - g.u) : 0.95 });
    }
    ctx.restore();
  }
}

// -- The model -----------------------------------------------------------------------------------------

/**
 * The whole lesson in one model: the cell's wall, the two rates, the pile of
 * full bubbles waiting, the bubbles budding in and out, and the one vesicle the
 * learner is following. A scene drives it with step() and paints it; step()
 * returns the names of the events since the last call, so a scene can log, pop
 * a chip and fire confetti at the right moment.
 */
export class Budget {
  constructor(o = {}) {
    this.L = o.layout || LAY_OBS;
    this.reset(o);
  }

  reset(o = {}) {
    this.rIn = o.rIn ?? 10;
    this.rOut = o.rOut ?? 0;
    this.running = !!o.running;
    this.blocked = !!o.blocked;
    this.nIn = o.nIn ?? 0;
    this.nOut = o.nOut ?? 0;
    this.waiting = o.waiting ?? 0;
    this.digested = o.digested ?? 0;
    this.delivered = o.delivered ?? 0;
    this.stuck = o.stuck ?? 0;
    this.accIn = 0;
    this.accOut = 0;
    this.over = null;              // 'wall' when a run ran the surface down, 'big' when it grew past the ceiling
    this.buds = [];                // bubbles budding in at the wall right now
    this.outs = [];                // outgoing bubbles on their way, or stuck
    this.leg = null;               // the one vesicle being followed
    this.seedN = o.seedN ?? 0;
    return this;
  }

  get wallInPct() { return this.rIn * VES_PCT; }
  get wallOutPct() { return (this.blocked ? 0 : this.rOut) * VES_PCT; }
  /** Wall in minus wall out, in per cent of the surface a minute. */
  get netPerMin() { return this.wallInPct - this.wallOutPct; }
  get sizeFrac() { return Math.max(0, 1 - ((this.nIn - this.nOut) * VES_AREA) / CELL_AREA); }
  get sizePct() { return Math.round(this.sizeFrac * 100); }
  get rPx() {
    const u = R0_UM * R0_UM - ((this.nIn - this.nOut) * VES_AREA) / (4 * Math.PI);
    return Math.sqrt(Math.max(0, u)) * PX_UM;
  }
  /** True when the two rates match, which is the only way the size holds. */
  get holds() { return this.rIn > 0 && this.rIn === (this.blocked ? 0 : this.rOut); }
  /** Worried while the wall is going in and not coming back; content otherwise. */
  get mood() { return this.blocked || (this.running && !this.holds) ? 'hunt' : 'full'; }
  /** The stuck bubbles are at rest, not in motion: they must not hold the loop open. */
  get busy() {
    return this.running || !!this.leg || this.buds.length > 0 || this.outs.some((b) => !b.stuck);
  }

  /** Start or stop the run; a run that ran the wall down starts again. */
  toggle() {
    if (this.over) {
      this.reset({ rIn: this.rIn, rOut: this.rOut, blocked: this.blocked, running: true });
      return 'reset';
    }
    this.running = !this.running;
    return this.running ? 'start' : 'stop';
  }

  /**
   * Set a rate. A run that had already stopped on the floor or the ceiling
   * starts again, so a learner who has run the wall down can still dial in the
   * balance and watch the size hold.
   */
  setRate(dir, v) {
    const n = Math.max(0, Math.min(RATE_MAX, Math.round(Number(v) || 0)));
    if (dir === 'in') this.rIn = n; else this.rOut = n;
    if (this.over) { this.over = null; this.running = true; }
  }

  /** Follow one waiting bubble: it leaves the pile and goes to the acid bag. */
  followIn() {
    if (this.leg || this.waiting < 1) return false;
    const i = Math.min(this.waiting - 1, PILE_MAX - 1);
    this.leg = { dir: 'in', phase: 'leave', t: 0, u: 0, i, load: this.loadKind, cut: 0, pieces: 0 };
    return true;
  }

  /** Follow one outgoing bubble: the floor makes it and it goes to the wall. */
  followOut() {
    if (this.leg) return false;
    this.leg = { dir: 'out', phase: 'bud', t: 0, u: 0, load: this.loadKind, spill: 0, x: 0, y: 0 };
    return true;
  }

  /** The load an outgoing vesicle carries this time: hormone, cutter, fence. */
  get loadKind() { return ['hormone', 'cutter', 'fence'][(this.seedN++) % 3]; }

  step(d) {
    const ev = [];
    if (this.running && !this.over) {
      const dmin = d / MIN_S;
      this.accIn += this.rIn * dmin;
      while (this.accIn >= 1) {
        this.accIn -= 1;
        // a run always ends, but only on the way it is actually going: a cell
        // that is holding its size must not be stopped by the floor it reached
        if (this.netPerMin > 0 && this.sizeFrac <= FLOOR) {
          this.running = false;
          this.over = 'wall';
          ev.push('out-of-wall');
          break;
        }
        this.nIn += 1;
        this.waiting += 1;
        if (this.buds.length < 5) this.buds.push({ t: 0, a: this._budAngle(), slot: Math.min(this.waiting - 1, PILE_MAX - 1) });
        ev.push('in');
      }
      this.accOut += this.rOut * dmin;
      while (this.accOut >= 1) {
        this.accOut -= 1;
        if (this.blocked) {
          this.stuck += 1;
          if (this.outs.length < STUCK_MAX) this.outs.push({ t: 0, stuck: true, a: 0, slot: this.outs.length });
          ev.push('stuck');
        } else {
          this.nOut += 1;
          this.delivered += 1;
          if (this.outs.length < 5) this.outs.push({ t: 0, stuck: false, k: this.loadKind });
          ev.push('out');
          if (this.netPerMin < 0 && this.sizeFrac >= CEIL) {
            this.running = false;
            this.over = 'big';
            // the ceiling needs its own event: the floor's chip text is wrong here,
            // and without an event the scene has no age to draw any chip from
            ev.push('over-ceiling');
            break;
          }
        }
      }
    }
    for (const b of this.buds) b.t += d;
    this.buds = this.buds.filter((b) => b.t < T_BUD + T_FLY);
    for (const b of this.outs) if (!b.stuck) b.t += d;
    this.outs = this.outs.filter((b) => b.stuck || b.t < T_OUT + T_FUSE + T_SPILL);
    if (this.leg) ev.push(...this._stepLeg(d));
    return ev;
  }

  /** A point on the wall for a bubble to bud in at, away from the fuse point. */
  _budAngle() {
    const f = this.L.fuse;
    const a = f + Math.PI + (Math.random() - 0.5) * 1.5;
    return a;
  }

  _stepLeg(d) {
    const g = this.leg;
    const out = [];
    g.t += d;
    const times = g.dir === 'in' ? T_LEG_IN : T_LEG;
    const order = g.dir === 'in' ? LEG_IN_ORDER : LEG_OUT_ORDER;
    const i = order.indexOf(g.phase);
    let sum = 0;
    let total = 0;
    for (const ph of order) {
      total += times[ph] ?? 0.4;
      if (order.indexOf(ph) < i) sum += times[ph] ?? 0.4;
    }
    const dur = times[g.phase] ?? 0.4;
    g.u = clamp01(g.t / dur);
    g.pu = clamp01((sum + g.t) / total);
    if (g.dir === 'out') g.spill = g.phase === 'spill' ? g.u : g.phase === 'settle' ? 1 : 0;
    else {
      g.cut = g.phase === 'cut' ? g.u : g.phase === 'out' ? 1 : 0;
      g.pieces = g.phase === 'out' ? g.u : 0;
    }
    if (g.t >= dur) {
      const next = order[i + 1];
      if (next) {
        out.push(`leg-${g.dir}:${g.phase}`);
        g.phase = next;
        g.t = 0;
        if (g.dir === 'in' && next === 'fuse') this.waiting = Math.max(0, this.waiting - 1);
      } else {
        out.push(`leg-${g.dir}:done`);
        this.leg = null;
        if (g.dir === 'in') this.digested += 1;
        else { this.nOut += 1; this.delivered += 1; }
      }
    }
    return out;
  }
}
