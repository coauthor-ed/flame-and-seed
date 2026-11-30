/**
 * MangoCellKit - the model and the drawings for L05-01-05, "A cell the size of a
 * mango". One model (MangoCell), one wall, one set of drawings, shared by
 * GrowTheCellScene-mango (the observe slide s02 and the what-if slide s03) and
 * GrowTheCellScene-mango-labelled (the explain slide s04). Not a scene: nothing
 * here extends StoryScene, and every value below is a plain model number.
 *
 * The numbers are the scene's own (GENERATION-LOG.md lists them):
 *   one root cell   0.01 mm radius   - the lesson's "a hundredth of a millimetre"
 *   a mango        40 mm radius     - 8 cm across
 *   supply reaches 0.1 mm in        - the slide's "about a tenth of a millimetre"
 *   the front       FEED_FRONT_S s of wall time to walk that 0.1 mm in from the skin
 *   the core        1 sim-minute of oxygen, then 60 sim-minutes of its own sugar,
 *                   then DEAD_SPAN sim-minutes for the dead core to spread outward
 *                   to the edge of the fed band, leaving only the lit shell alive
 *   a sim-hour      HOUR_S s of wall time
 *
 * Everything drawn flat: one darker cushion under each thing, one lighter
 * highlight, no gradients. Supply is drawn as shading (the Lens says the real dots
 * are too small to see at mango size) and the lit band is widened to be visible.
 */
import { mix, lighten, darken, font, pill, rr, stadium, ellipse, blob, leader, mulberry32 } from '../shared/StoryKit.js';
import { drawCoin } from '../shared/HillKit.js';

export const TAU = Math.PI * 2;

// -- Model numbers ---------------------------------------------------------------------

// one root cell, radius. 0.05 is the radius of the 0.1 mm cell that the slides
// and this scene's own Lens card both state; 0.01 drew it five times too small.
export const CELL_MM = 0.05;
export const MANGO_MM = 40;           // a mango, radius: 8 cm across
export const FEED_MM = 0.1;           // how far supply reaches in, the random walk of III.5
export const FEED_FRONT_S = 3.4;      // wall time for the front to walk that 0.1 mm in
export const O2_MIN = 1;              // sim-minutes of oxygen in the core
export const SUGAR_MIN = 60;          // sim-minutes its own sugar lasts after that
export const DEAD_SPAN = 40;          // sim-minutes the dead core takes to spread out
export const HOUR_S = 10;             // a sim-hour of wall time
export const RUN_END = SUGAR_MIN + DEAD_SPAN;          // 100 sim-minutes
export const BUILD_S = 3.2;           // molecules flying in and packing into the wall
export const PX_PER_MM = 3.3;         // the true-scale drawing: a mango is 132 px across
export const CELL_COUNT = 4000000;    // the moong seedling's cell count, for the count-up
export const GROW_S = 4.5;            // wall time for the seedling to count up to it

/** The radius dial: a slider position 0..100 on a log scale from one cell to a mango. */
export const U_MAX = 100;
const DECADES = Math.log10(MANGO_MM / CELL_MM);
export function mmFromU(u) { return CELL_MM * Math.pow(10, ((u || 0) / U_MAX) * DECADES); }
export function uFromMm(mm) { return Math.max(0, Math.min(U_MAX, (U_MAX * Math.log10(Math.max(mm, CELL_MM) / CELL_MM)) / DECADES)); }
export function mmLabel(mm) {
  if (mm < 0.1) return `${mm.toFixed(2)} mm`;
  if (mm < 1) return `${mm.toFixed(1)} mm`;
  if (mm < 10) return `${mm.toFixed(0)} mm`;
  return `${(mm / 10).toFixed(0)} cm`;
}
/**
 * The fed band, widened so it can be seen at all. The real depth is 0.1 mm, a third
 * of a pixel on a 40 mm mango, so it is drawn FED_WIDEN times too wide: 14 x 0.1 mm =
 * 1.4 mm, which means a cell narrower than 1.4 mm is lit all the way in and a mango is
 * lit 3.5% of the way in. Both the widened band and the shell the dead core leaves are
 * stated on the Lens card.
 */
export const FED_WIDEN = 14;
/** The lit share of a radius mm wide, with the front arrived. */
export function fedBandFrac(mm) { return mm > 0 ? Math.min(1, (FED_WIDEN * FEED_MM) / mm) : 0; }
/** How much of the drawn radius is lit. Grows from nothing as the front walks in. */
export function fedVisible(m) { return Math.min(1, FED_WIDEN * m.fedFrac); }

export const WALLS = {
  phospholipid: { tails: 2, tailTag: 'two tails', tag: 'a bilayer' },
  soap: { tails: 1, tailTag: 'one tail', tag: 'no interior' },
};

/** The run's log: five short state chips, lit as the model reaches each one. */
export const RUN_LOG = [
  { test: (m) => m.front >= 1, chip: 'front stops at 0.1 mm' },
  { test: (m) => m.t >= 1, chip: 'no oxygen at the centre' },
  { test: (m) => m.t >= 60, chip: 'sugar gone, ATP flat' },
  { test: (m) => m.t >= 66, chip: 'acid bags open' },
  { test: (m) => m.t >= RUN_END, chip: 'dead core spreads out' },
];

// -- The model ---------------------------------------------------------------------------

export class MangoCell {
  constructor() { this.reset(); }

  reset(mm = CELL_MM, mol = 'phospholipid') {
    this.mm = mm;
    this.mol = mol;
    // A cell that fits inside the fed depth starts fed; a mango-sized one starts dark.
    this.front = mm <= FEED_MM ? 1 : 0;
    this.t = 0;            // sim-minutes since the run started
    this.build = mol === 'soap' ? 0 : 1;   // molecules flying in and packing
    this.on = false;       // a run is playing
    this.stopAt = 'hour';  // 'front' plays only the front, 'hour' plays the whole hour
  }

  get rPx() { return Math.max(5, this.mm * PX_PER_MM); }
  get inside() { return this.mol === 'phospholipid'; }
  /** Depth supply reaches in, mm: FEED_MM once the front has arrived. */
  get feedMm() { return FEED_MM * this.front; }
  get fedFrac() { return this.mm > 0 ? Math.min(1, this.feedMm / this.mm) : 0; }
  /** The whole cell is inside the fed depth: a cell up to 0.1 mm stays lit. */
  get lit() { return this.fedFrac >= 0.999; }
  get sugar() { return Math.max(0, 1 - (this.t - O2_MIN) / (SUGAR_MIN - O2_MIN)); }
  get atp() { return this.sugar; }
  get spilt() { return Math.max(0, Math.min(1, (this.t - SUGAR_MIN) / 5)); }
  /**
   * How far the dead core spreads: everything the fed band does not reach, so what the
   * picture leaves alive is the same band the supply map draws. At a mango that is a
   * shell of 3.5% of the drawn radius; the real one is thinner still (Lens card).
   */
  get deadMax() { return 1 - fedBandFrac(this.mm); }
  get dead() { return this.deadMax * Math.max(0, Math.min(1, (this.t - SUGAR_MIN) / DEAD_SPAN)); }
  get moving() { return this.on || this.build < 1; }
  get simLabel() {
    if (this.t < 60) return `${Math.round(this.t)} min`;
    const h = Math.floor(this.t / 60), mm = Math.round(this.t % 60);
    return mm ? `${h} h ${mm} min` : `${h} h`;
  }

  run(stopAt) { if (stopAt) this.stopAt = stopAt; this.on = true; }
  setMm(mm) { this.mm = mm; this.front = mm <= FEED_MM ? 1 : 0; this.t = 0; this.on = false; }
  setMol(mol) { this.mol = mol; this.build = 0; this.t = 0; this.on = false; }
  rebuild() { this.build = 0; }

  /** Advance by d seconds. Returns the name of the thing that just finished, or null. */
  step(d) {
    let ev = null;
    if (this.build < 1) {
      this.build = Math.min(1, this.build + d / BUILD_S);
      if (this.build >= 1) ev = 'built';
    }
    if (!this.on) return ev;
    if (this.front < 1) {
      this.front = Math.min(1, this.front + d / FEED_FRONT_S);
      if (this.front >= 1) {
        ev = 'front';
        if (this.stopAt === 'front') this.on = false;
      }
    } else if (this.t < RUN_END) {
      this.t = Math.min(RUN_END, this.t + (d / HOUR_S) * 60);
      if (this.t >= RUN_END) { ev = 'done'; this.on = false; }
    } else this.on = false;
    return ev;
  }
}

// -- Layout shared by both scenes -------------------------------------------------------

export const STAGE = { cx: 268, cy: 236, mangoRx: MANGO_MM * PX_PER_MM, mangoRy: MANGO_MM * PX_PER_MM * 1.1 };
export const PANEL = { x: 424, w: 236 };

/** Chained chips that wrap, measured before drawing: no overlaps whatever the text. */
export function chainChips(ctx, c, items, x0, y0, maxX, rowH, o = {}) {
  const size = o.size ?? 14;
  ctx.save();
  ctx.font = font(c, 800, size);
  let x = x0, y = y0;
  for (const it of items) {
    const w = ctx.measureText(it.text).width + 24;
    if (x > x0 && x + w + 10 > maxX) { x = x0; y += rowH; }
    pill(ctx, c, it.text, x, y, { bg: it.bg, size, align: 'left', ...(it.extra || {}) });
    x += w + 8;
  }
  ctx.restore();
  return y;
}

// -- The parts -------------------------------------------------------------------------

/** One wall molecule: a charged head with one or two oily tails, tails along +x. */
export function drawMolecule(ctx, c, x, y, s, tails, ang, t = 0) {
  const hs = 3.1 * s, tl = 6.2 * s;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const wob = Math.sin(t * 2.4 + x * 0.07) * 0.8 * s;
  ctx.strokeStyle = darken(c.s2, 0.22);
  ctx.lineWidth = Math.max(1.4, 1.7 * s);
  ctx.lineCap = 'round';
  const spread = tails === 2 ? 0.34 : 0;
  for (let i = 0; i < tails; i++) {
    ctx.save();
    ctx.rotate((i - (tails - 1) / 2) * spread);
    ctx.beginPath();
    ctx.moveTo(hs * 0.6, 0);
    ctx.quadraticCurveTo(tl * 0.5, wob, tl, wob * 0.7);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0.7, 1.1, hs, 0, TAU);
  ctx.fillStyle = darken(c.s1, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, hs, 0, TAU);
  ctx.fillStyle = c.s1;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-hs * 0.3, -hs * 0.32, hs * 0.34, 0, TAU);
  ctx.fillStyle = lighten(c.s1, 0.55);
  ctx.fill();
  ctx.restore();
}

/** A soap micelle: tails in to a centre, heads out, no room inside. */
export function drawMicelle(ctx, c, x, y, r, t = 0) {
  const oil = mix(c.s2, c.label, 0.2);
  ctx.beginPath();
  ctx.arc(x, y + r * 0.18, r, 0, TAU);
  ctx.fillStyle = darken(c.s2, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = oil;
  ctx.fill();
  const n = r > 15 ? 9 : 6;
  ctx.strokeStyle = darken(c.s2, 0.3);
  ctx.lineWidth = Math.max(1.6, r * 0.15);
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.6;
    ctx.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2);
    ctx.lineTo(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.34, r * 0.28, 0, TAU);
  ctx.fillStyle = lighten(oil, 0.35);
  ctx.fill();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + t * 0.3;
    const px = x + Math.cos(a) * r * 0.86, py = y + Math.sin(a) * r * 0.86;
    ctx.beginPath();
    ctx.arc(px, py + 0.8, Math.max(1.7, r * 0.16), 0, TAU);
    ctx.fillStyle = darken(c.s1, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.7, r * 0.16), 0, TAU);
    ctx.fillStyle = c.s1;
    ctx.fill();
  }
}

/** The wall seen face-on: two rows of heads with the oily tails meeting between them. */
export function drawWall(ctx, c, cx, cy, rPx) {
  const wall = Math.max(4, Math.min(8, rPx * 0.08));
  const oil = mix(c.s2, c.bgDeep, 0.42);
  const n = Math.max(18, Math.min(88, Math.round((TAU * rPx) / 8)));
  const rIn = rPx - wall + 3.2, rOut = rPx + wall - 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy + 5, rPx + wall + 1, 0, TAU);
  ctx.fillStyle = darken(c.s2, 0.62);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, rPx + wall, 0, TAU);
  ctx.fillStyle = oil;
  ctx.fill();
  ctx.strokeStyle = darken(oil, 0.4);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, ca = Math.cos(a), sa = Math.sin(a);
    ctx.moveTo(cx + ca * rIn, cy + sa * rIn);
    ctx.lineTo(cx + ca * rOut, cy + sa * rOut);
  }
  ctx.stroke();
  for (const rr0 of [rIn, rOut]) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const px = cx + Math.cos(a) * rr0, py = cy + Math.sin(a) * rr0;
      ctx.beginPath();
      ctx.arc(px, py + 1.1, 2.8, 0, TAU);
      ctx.fillStyle = darken(c.s1, 0.5);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, TAU);
      ctx.fillStyle = c.s1;
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(cx, cy, rPx + wall, Math.PI * 0.74, Math.PI * 1.3);
  ctx.strokeStyle = lighten(oil, 0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
  return wall;
}

/** The inside, shaded by depth: lit at the skin, dark past the supply front. */
export function drawSupply(ctx, c, cx, cy, r0, m) {
  // lit: bright and saturated in the dark theme, deep and saturated against the pale
  // light theme's interior. c.glass is light in both, c.water is the theme's water, so
  // the lit band reads as "full" and the mix below reads as "empty" in either theme.
  const lit = mix(c.glass, c.water, 0.4);
  const ff = fedVisible(m);
  if (r0 < 15) {
    ctx.beginPath();
    ctx.arc(cx, cy, r0, 0, TAU);
    ctx.fillStyle = ff >= 0.999 ? lit : mix(c.bgDeep, c.water, 0.12);
    ctx.fill();
    return;
  }
  const NB = 9;
  for (let k = 0; k < NB; k++) {
    const q = 1 - (k + 0.5) / NB;
    // a faint ambient lift towards the skin, so an unfed core is not a flat void
    const deep = mix(c.bgDeep, c.water, 0.05 + 0.13 * q);
    const s = ff >= 0.999 ? 1 : Math.max(0, Math.min(1, (q - (1 - ff * 2.2)) / (ff * 1.1)));
    ctx.beginPath();
    ctx.arc(cx, cy, (r0 * (1 - k / NB)), 0, TAU);
    ctx.fillStyle = mix(deep, lit, s * s * (3 - 2 * s));
    ctx.fill();
  }
}

// The supply dots: fixed positions, their depth a pure function of the front and the clock.
const DOTS = (() => {
  const rnd = mulberry32(404);
  return Array.from({ length: 24 }, () => ({ a: rnd() * TAU, d: rnd(), sp: 0.6 + rnd() * 1.1, ph: rnd() * TAU }));
})();

/** The dots of supply walking in from the surface, III.5. Only while you can see them. */
export function drawDots(ctx, c, cx, cy, r0, m, t) {
  const band = fedVisible(m);
  if (band <= 0.02) return;
  if (r0 > 46 && m.front >= 0.999) return;   // mango size: the Lens says shading, not dots
  for (const d of DOTS) {
    const wob = Math.sin(t * d.sp + d.ph) * 0.05 * m.front;
    const depth = Math.min(1.15, (1 - m.front) * (0.3 + 0.6 * d.d) + d.d * 0.85);
    const q = Math.max(0.03, 1 - band * depth + wob);
    const rr0 = r0 * q;
    const px = cx + Math.cos(d.a) * rr0, py = cy + Math.sin(d.a) * rr0;
    const rad = Math.max(1.6, Math.min(4, rr0 * 0.055));
    ctx.beginPath();
    ctx.arc(px, py + 1.1, rad, 0, TAU);
    ctx.fillStyle = darken(c.accent, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, TAU);
    ctx.fillStyle = c.accent;
    ctx.fill();
  }
}

function drawDeadCore(ctx, c, cx, cy, r0, m) {
  const f = m.dead;
  if (f <= 0.001) return;
  const r = r0 * f;
  const edge = (ox, oy) => { ctx.beginPath(); blob(ctx, cx + ox, cy + oy, r, r * 0.97, 11, 0.07, 1.3); };
  edge(0, 3);
  ctx.fillStyle = darken(c.waste, 0.5);
  ctx.fill();
  edge(0, 0);
  ctx.fillStyle = mix(c.waste, c.bgDeep, 0.22);
  ctx.fill();
  // fissures, not spokes: short bent lines that stop short of the edge
  ctx.strokeStyle = darken(c.waste, 0.34);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.4;
    const d1 = r * (0.3 + 0.16 * ((i % 3) - 1));
    const d2 = r * (0.55 + 0.12 * ((i % 2) ? 1 : -1));
    ctx.moveTo(cx + Math.cos(a) * d1, cy + Math.sin(a) * d1);
    ctx.lineTo(cx + Math.cos(a + 0.18) * (d1 + d2) * 0.5, cy + Math.sin(a + 0.18) * (d1 + d2) * 0.5);
    ctx.lineTo(cx + Math.cos(a - 0.1) * (d1 + d2), cy + Math.sin(a - 0.1) * (d1 + d2));
  }
  ctx.stroke();
  ctx.beginPath();
  blob(ctx, cx, cy, r, r * 0.97, 11, 0.07, 1.3);
  ctx.strokeStyle = mix(c.waste, c.bgDeep, 0.5);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.82, Math.PI * 1.26);
  ctx.strokeStyle = mix(c.waste, c.bgSurface, 0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** The acid bag, the power plant, and the ATP coins, all of them going out with the core. */
export function drawOrganelles(ctx, c, cx, cy, r0, m, t) {
  if (r0 < 30) return;
  const sc = Math.min(1, r0 / 92);
  const dead = m.dead > 0.05;
  // the acid bag: a bag, drawn as a rim with its cutters loose inside
  const bx = cx - r0 * 0.38, by = cy - r0 * 0.3, br = 16 * sc;
  const open = m.spilt;
  const bag = dead ? mix(c.s6, c.bgDeep, 0.5) : c.s6;
  ctx.beginPath();
  ctx.arc(bx, by + 2.5, br * (1 + open * 0.55), 0, TAU);
  ctx.fillStyle = darken(c.s6, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx, by, br * (1 + open * 0.55), 0, TAU);
  ctx.fillStyle = dead ? mix(c.bgDeep, c.s6, 0.22) : mix(c.bgDeep, c.s6, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx, by, br * (1 + open * 0.55), 0, TAU);
  ctx.strokeStyle = bag;
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const a = i * 1.7 + 0.3;
    const d = (0.22 + 0.5 * open) * br;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * d, by + Math.sin(a) * d, Math.max(1.7, br * 0.12), 0, TAU);
    ctx.fillStyle = dead ? mix(c.warning, c.bgDeep, 0.45) : c.warning;
    ctx.fill();
  }
  // the power plant: a bean with folds, its light going out with the ATP
  const mx = cx + r0 * 0.34, my = cy + r0 * 0.3, mr = 21 * sc;
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(-0.4);
  ellipse(ctx, 0, 3, mr, mr * 0.6);
  ctx.fillStyle = darken(c.flame, 0.45);
  ctx.fill();
  ellipse(ctx, 0, 0, mr, mr * 0.6);
  ctx.fillStyle = dead ? mix(c.flame, c.bgDeep, 0.5) : c.flame;
  ctx.fill();
  ctx.strokeStyle = mix(c.bgDeep, c.flame, 0.25);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = -1; i <= 1; i++) {
    ctx.moveTo(-mr * 0.6, i * mr * 0.26);
    ctx.quadraticCurveTo(0, i * mr * 0.26 + mr * 0.22, mr * 0.6, i * mr * 0.26);
  }
  ctx.stroke();
  ctx.restore();
  // the ATP coins: their count is the reading
  const n = Math.round(6 * m.atp);
  for (let i = 0; i < n; i++) {
    const a = 2.5 + i * 0.9;
    const d = r0 * (0.1 + 0.09 * (i % 3));
    drawCoin(ctx, c, cx + Math.cos(a) * d, cy + Math.sin(a) * d + Math.sin(t * 1.3 + i) * 2,
      Math.max(3.2, 5.6 * sc), false);
  }
}

/** The whole cell: shaded inside, the wall, the rooms inside, the dead core. */
export function drawCell(ctx, c, cx, cy, rPx, m, t) {
  if (!m.inside) return drawGreaseBall(ctx, c, cx, cy, rPx, m, t);
  if (rPx < 11) {
    // Too small for a wall of molecules: one root cell at true scale is a bright dot.
    const col = m.lit ? mix(c.water, c.label, 0.34) : mix(c.bgDeep, c.water, 0.22);
    ctx.beginPath();
    ctx.arc(cx, cy + 2, rPx + 2, 0, TAU);
    ctx.fillStyle = darken(col, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, rPx, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, rPx, Math.PI * 0.78, Math.PI * 1.32);
    ctx.strokeStyle = lighten(col, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }
  const wall = drawWall(ctx, c, cx, cy, rPx);
  const r0 = Math.max(0.5, rPx - wall);
  drawSupply(ctx, c, cx, cy, r0, m);
  if (m.lit) drawSpeckle(ctx, c, cx, cy, r0, t);
  drawDots(ctx, c, cx, cy, r0, m, t);
  drawDeadCore(ctx, c, cx, cy, r0, m);
  drawOrganelles(ctx, c, cx, cy, r0, m, t);
}

/**
 * The wall card: the bilayer, or the micelles packing, at 40x the size a root cell's
 * own wall would be drawn. The scene labels the magnification; nothing else changes.
 */
export function drawWallZoom(ctx, c, x, y, r, m, t) {
  if (!m.inside) return drawGreaseBall(ctx, c, x, y, r, m, t);
  const oil = mix(c.s2, c.bgDeep, 0.42);
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, TAU);
  ctx.fillStyle = darken(c.s2, 0.62);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = oil;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.4, 0, TAU);
  ctx.fillStyle = c.water;
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    const a = -0.5 * Math.PI + (i - 2.5) * 0.5;
    drawMolecule(ctx, c, x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84, r / 21, 2, a + Math.PI, t);
    drawMolecule(ctx, c, x + Math.cos(a) * r * 0.34, y + Math.sin(a) * r * 0.34, r / 21, 2, a, t);
  }
}

/** The soap wall: a grease ball of micelles with nothing inside. */
export function drawGreaseBall(ctx, c, cx, cy, rPx, m, t) {
  const b = m.build;
  const oil = mix(c.s2, c.bgDeep, 0.45);
  ctx.beginPath();
  ctx.arc(cx, cy + 5, rPx, 0, TAU);
  ctx.fillStyle = darken(c.s2, 0.62);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, rPx, 0, TAU);
  ctx.fillStyle = oil;
  ctx.fill();
  const mr = Math.max(4, rPx * (rPx > 60 ? 0.16 : 0.23));
  const n = Math.max(5, Math.min(44, Math.round(0.75 * (rPx / mr) ** 2)));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996;                       // golden angle: a packed, even spread
    const d = Math.max(0, rPx * 0.8 * Math.sqrt((i + 0.5) / n) - mr * 0.35) * b;
    drawMicelle(ctx, c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, mr * (0.6 + 0.4 * b), t);
  }
  ctx.beginPath();
  ctx.arc(cx, cy, rPx, Math.PI * 0.76, Math.PI * 1.28);
  ctx.strokeStyle = lighten(oil, 0.28);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** A mango, drawn at the same scale as the cell so the two can be compared honestly. */
export function drawMango(ctx, c, x, y, rx, ry, t, outline = false) {
  // s8 is the palette's orange and stays orange in both themes (the warm state tokens
  // go deep in the light theme, which turned a mix of them into mud)
  const col = mix(c.s8, c.warning, 0.25);
  const shape = (ox, oy) => {
    ctx.beginPath();
    blob(ctx, x + ox, y + oy, rx, ry, 9, 0.05, 0.6);
  };
  if (outline) {
    ctx.save();
    ctx.setLineDash([9, 8]);
    ctx.strokeStyle = mix(c.s8, c.bgDeep, 0.2);
    ctx.lineWidth = 3;
    shape(0, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }
  shape(0, 6);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  shape(0, 0);
  ctx.fillStyle = col;
  ctx.fill();
  // the red cheek that makes it read as a fruit rather than an egg: a blush on the
  // body, not a second brighter object sitting on it
  ctx.beginPath();
  blob(ctx, x - rx * 0.4, y - ry * 0.26, rx * 0.44, ry * 0.3, 7, 0.08, 2.1);
  ctx.fillStyle = mix(c.s6, col, 0.6);
  ctx.fill();
  ellipse(ctx, x - rx * 0.34, y - ry * 0.36, rx * 0.22, ry * 0.11, -0.6);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - rx * 0.18, y + ry * 0.1, rx * 0.26, Math.PI * 1.15, Math.PI * 1.6);
  ctx.strokeStyle = mix(col, c.bgDeep, 0.25);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the stem and one leaf
  ctx.strokeStyle = darken(c.wood, 0.45);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + rx * 0.06, y - ry * 0.94);
  ctx.quadraticCurveTo(x + rx * 0.2, y - ry * 1.14, x + rx * 0.34, y - ry * 1.1);
  ctx.stroke();
  ctx.save();
  ctx.translate(x + rx * 0.44, y - ry * 1.08);
  ctx.rotate(-0.5 + 0.05 * Math.sin(t * 1.1));
  ellipse(ctx, 0, 0, rx * 0.22, ry * 0.08);
  ctx.fillStyle = c.s3;
  ctx.fill();
  ctx.restore();
}

// -- The readouts ------------------------------------------------------------------------

/**
 * The supply depth bar: a lit 0.1 mm at the skin, a break, then the dark run to the
 * centre with a caret where this cell's radius sits. A root scale, so the lit sliver
 * would be a third of a pixel; the bar says so with its own labels.
 */
export function drawDepthBar(ctx, c, x, y, w, m, litLabel = '0.1 mm in') {
  ctx.save();
  const litW = Math.min(46, w * 0.3), gap = 12;
  const darkX = x + litW + gap, darkW = w - litW - gap;
  const h = 13;
  rr(ctx, x, y, litW, h, 6);
  ctx.fillStyle = c.water;
  ctx.fill();
  rr(ctx, darkX, y, darkW, h, 6);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.4);
  ctx.fill();
  ctx.strokeStyle = mix(c.labelMuted, c.bgDeep, 0.3);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 2; i++) {
    const gx = x + litW + 2 + i * 5;
    ctx.moveTo(gx, y + h - 3);
    ctx.lineTo(gx + 4, y + 3);
  }
  ctx.stroke();
  // the caret: a rule through the bar where this cell's radius sits on 0 to a mango
  const k = Math.max(0, Math.min(1, m.mm / MANGO_MM));
  const cxp = darkX + darkW * k;
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cxp, y - 3);
  ctx.lineTo(cxp, y + h + 3);
  ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(litLabel, x, y - 16);
  ctx.textAlign = 'right';
  ctx.fillText('to the centre', x + w, y - 16);
  ctx.restore();
}

/**
 * The run's record: a row of entries that light up as the model reaches them. Reached
 * entries are a filled dot and full-strength text; the ones still to come are a hollow
 * dot and muted text, so a dimmed chip (which would have too little contrast against
 * its own dark ink to read) is never needed.
 */
export function drawRunLog(ctx, c, rows, x0, y0, maxX, rowH) {
  ctx.save();
  ctx.font = font(c, 800, 14);
  let x = x0, y = y0;
  for (const row of rows) {
    const on = row.test();
    const w = ctx.measureText(row.chip).width;
    if (x > x0 && x + w + 34 > maxX) { x = x0; y += rowH; }
    ctx.beginPath();
    ctx.arc(x + 7, y, 5, 0, TAU);
    ctx.fillStyle = on ? c.good : c.stroke;
    ctx.fill();
    ctx.fillStyle = on ? c.label : c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(row.chip, x + 18, y + 1);
    x += w + 40;
  }
  ctx.restore();
  return y;
}

/**
 * How long a cell of this radius has been starving, in sim-minutes, once its radius
 * is past the depth supply reaches. The explain scene sets the model's clock straight
 * from the radius dial, so turning the dial walks the core from lit to dead.
 */
export function starveTo(mm) {
  if (mm <= FEED_MM) return 0;
  return SUGAR_MIN + DEAD_SPAN * Math.min(1, Math.log(mm / FEED_MM) / Math.log(MANGO_MM / FEED_MM));
}

/** 4000000 -> "4,000,000", without Intl. */
export function groupNum(n) {
  const s = String(Math.round(n));
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (i && (s.length - i) % 3 === 0) out += ',';
    out += s[i];
  }
  return out;
}

/**
 * A chip with a tick drawn on it. The course font has no U+2713, so the mark is
 * two strokes; a written tick glyph renders as a missing-glyph box in the browser.
 */
export function tickChip(ctx, c, x, y, text, bg, size = 15) {
  ctx.save();
  ctx.font = font(c, 800, size);
  const tw = ctx.measureText(text).width;
  const markW = size * 0.95;
  const w = tw + markW + 44;
  const h = size + 13;
  const y0 = y - h / 2;
  stadium(ctx, x, y0 + 3, w, h);
  ctx.fillStyle = darken(bg, 0.35);
  ctx.fill();
  rr(ctx, x, y0, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  const k = size * 0.3;
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2, k * 0.36);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 15, y + 1);
  ctx.lineTo(x + 15 + k * 0.85, y + k * 0.8);
  ctx.lineTo(x + 15 + k * 2.2, y - k * 0.95);
  ctx.stroke();
  ctx.fillStyle = c.bgDeep;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 19 + markW, y + 1);
  ctx.restore();
  return w;
}

/**
 * A ladder rung or a choice: a solid chip when it is the current one, a hollow dot
 * and muted text when it is not. (A dimmed chip would need a light fill to keep its
 * own dark ink readable, which stops it reading as dim at all.)
 * Returns the width it used, so callers can chain or space by it.
 */
export function rungChip(ctx, c, x, y, text, on, onBg, size = 14, mark = false) {
  if (on) return mark ? tickChip(ctx, c, x, y, text, onBg, size) : pill(ctx, c, text, x, y, { bg: onBg, size, align: 'left' }).w;
  ctx.save();
  ctx.font = font(c, 800, size);
  const w = ctx.measureText(text).width;
  ctx.beginPath();
  ctx.arc(x + 6, y, 4.5, 0, TAU);
  ctx.strokeStyle = c.stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 16, y + 1);
  ctx.restore();
  return w + 26;
}

/** Protein and sugar specks, so a lit interior is a working inside and not a flat disc. */
const SPECKS = (() => {
  const rnd = mulberry32(9182);
  return Array.from({ length: 18 }, () => ({ a: rnd() * TAU, d: Math.sqrt(rnd()) * 0.92, r: 0.5 + rnd() * 0.8, ph: rnd() * TAU }));
})();

export function drawSpeckle(ctx, c, cx, cy, r0, t) {
  for (const s of SPECKS) {
    const d = r0 * s.d;
    const px = cx + Math.cos(s.a) * d + Math.sin(t * 0.7 + s.ph) * 2.5;
    const py = cy + Math.sin(s.a) * d + Math.cos(t * 0.6 + s.ph) * 2.5;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.5, r0 * 0.016 * s.r), 0, TAU);
    ctx.fillStyle = mix(c.bgDeep, c.water, 0.28);
    ctx.fill();
  }
}

/** A labelled part: a chip with a dashed leader to the thing it names. */
export function labelPart(ctx, c, x, y, text, tx, ty, col) {
  const r = pill(ctx, c, text, x, y, { bg: col, size: 14, align: 'left' });
  leader(ctx, r.x0 + r.w / 2, y + r.h / 2, tx, ty, col, 0.75);
  return r;
}

/** One small round tile for the two summary claims: a big dark cell, a soap ball. */
export function drawMiniTile(ctx, c, x, y, r, kind, t) {
  const fake = new MangoCell();
  if (kind === 'big') { fake.mm = MANGO_MM; fake.front = 1; fake.t = RUN_END; }
  else { fake.mol = 'soap'; fake.mm = MANGO_MM * 0.5; fake.build = 1; }
  drawCell(ctx, c, x, y, r, fake, t);
}

/** A cluster of small lit cells: the seedling's "more cells, not bigger ones". */
export function drawCluster(ctx, c, x, y, r, n, t) {
  const lit = mix(c.bgDeep, c.water, 0.12), inside = mix(c.water, c.label, 0.3);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.18);
  ctx.fill();
  const rnd = mulberry32(77);
  const k = Math.max(1, Math.round(n));
  const cr = Math.max(3, r * 0.155);
  for (let i = 0; i < k; i++) {
    const a = i * 2.39996, d = Math.max(0, r * 0.8 * Math.sqrt((i + 0.5) / k) - cr * 0.3);
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    const q = Math.max(0, 1 - d / r);
    ctx.beginPath();
    ctx.arc(px, py + 1.4, cr, 0, TAU);
    ctx.fillStyle = darken(c.s1, 0.55);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, cr, 0, TAU);
    ctx.fillStyle = mix(lit, inside, 0.4 + 0.5 * q);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, cr, 0, TAU);
    ctx.strokeStyle = c.s1;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (cr > 7) {
      ctx.beginPath();
      ctx.arc(px - cr * 0.32, py - cr * 0.34, cr * 0.24, 0, TAU);
      ctx.fillStyle = lighten(inside, 0.5);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.strokeStyle = c.s1;
  ctx.lineWidth = 3;
  ctx.stroke();
}
