/**
 * TwoCupsKit - lesson III.4, "Same flame, water and oil": the two steel cups on
 * identical burner flames, their thermometers, the cut-away Crowd under each cup,
 * the energy counter and the record of what ten degrees costs.
 *
 * Not a scene: no class here is a StoryScene. Shared by TwoCupsScene (observe),
 * TwoCupsScene-labelled (explain) and TwoCupsScene-preview-fever (what-if).
 *
 * Units: grams, degrees C, joules. A run always delivers the SAME energy to both
 * cups, so only the substance and the amount can change how far they warm - that
 * is the whole lesson. Numbers are the real specific heat capacities, so the
 * water:oil and water:sand ratios the slide quotes (about twice, about five
 * times) fall out of the model rather than being asserted.
 */
import {
  rr, stadium, ellipse, pill, font, alpha, mix, darken, lighten, mulberry32, drawFlame,
} from '../shared/StoryKit.js';

// -- The lesson's numbers ------------------------------------------------------

/** C on the bench when a run starts. */
export const T0 = 25;
/** g of liquid in a full cup. */
export const CUP_G = 100;
/** J per second the small burner flame pushes into a cup, at flame size 1. */
export const FLAME_J = 1050;
/** Sim seconds one run lasts: Ajji's "two minutes" (time is compressed 15x). */
export const RUN_S = 8;
/** The cut-away jiggle is drawn this much livelier than the real curve (Lens row). */
export const JIG = 12;
/** Thermometer scale, C. */
export const SCALE_LO = 20, SCALE_HI = 150;

/** Specific heat capacity (J per gram per degree), boiling point in C, theme colour. */
export const FLUIDS = {
  water: { label: 'water', c: 4.18, key: 'water', bp: 100 },
  alcohol: { label: 'alcohol', c: 2.40, key: 's3', bp: 78 },
  oil: { label: 'oil', c: 1.90, key: 's2', bp: 300 },
  sand: { label: 'sand', c: 0.83, key: 's5', bp: Infinity },
};
export const FLUID_KEYS = Object.keys(FLUIDS);

export const fluidCol = (c, f) => c[FLUIDS[f].key];
export const fluidOptions = () => FLUID_KEYS.map((k) => ({ value: k, label: FLUIDS[k].label }));
/** kJ needed to raise grams g of fluid f by ten degrees - the number the record keeps. */
export const tenDegKJ = (f, g = CUP_G) => (FLUIDS[f].c * g * 10) / 1000;
/** True once the liquid in the cup has reached its boiling point and cannot climb further. */
export const atBoil = (f, T) => T >= FLUIDS[f].bp - 1;
/**
 * Temperature of grams g of fluid f after joules have gone into it. A liquid in
 * an open cup stops at its boiling point: past that the surplus energy tears
 * molecules apart into vapour rather than pushing the thermometer higher. Sand
 * has no boiling point, so it climbs for as long as the flame runs.
 */
export const tempAt = (f, g, joules) => Math.min(FLUIDS[f].bp, T0 + joules / (g * FLUIDS[f].c));
export const kj = (j) => (j / 1000).toFixed(1);

/** The five rows of the learner's record, in the order the lesson asks for them. */
export const RECORD = [
  { f: 'water', g: CUP_G },
  { f: 'oil', g: CUP_G },
  { f: 'sand', g: CUP_G },
  { f: 'alcohol', g: CUP_G },
  { f: 'water', g: CUP_G / 2 },
];
export const recKey = (f, g) => `${f}|${g}`;

// -- Where everything sits ----------------------------------------------------

export const LAY = {
  shelfY: 322,
  cupTop: 190, cupBot: 292, cupW: 128,
  thermoTop: 94, thermoBot: 250,
  cutTop: 348, cutBot: 440,
  slots: [
    { cx: 132, thermoX: 172, cutX0: 60, cutX1: 204 },
    { cx: 366, thermoX: 406, cutX0: 294, cutX1: 438 },
  ],
  counter: { x: 462, y: 14, w: 204, h: 106 },
  rec: { x: 462, y: 134, w: 204, h: 372 },
  hintY: 492,
};

/**
 * Top surface of the liquid in a cup holding g grams. `full` is what the cup
 * looks like when it is brimming, so a small beaker can be drawn at its own
 * scale instead of looking nearly empty inside a big cup.
 */
export function levelY(g, top = LAY.cupTop, bot = LAY.cupBot, full = 130) {
  const inner0 = top + 11, inner1 = bot - 8;
  return inner1 - (Math.min(g, full) / full) * (inner1 - inner0);
}

// -- The model ----------------------------------------------------------------

/**
 * Two cups on two identical flames. `flame` scales what each flame delivers, so
 * a double flame doubles the energy in a run; everything else is the substance
 * and the amount. start() then step(d) until step() returns 'done'.
 */
export class TwoCups {
  constructor() { this.reset('water', 'oil', CUP_G, 1); }

  reset(left, right, grams = CUP_G, flame = 1) {
    this.left = left;
    this.right = right;
    this.grams = grams;
    this.flame = flame;
    this.energy = 0;
    this.clock = 0;
    this.started = false;
    this.done = false;
  }

  start() {
    this.energy = 0;
    this.clock = 0;
    this.started = true;
    this.done = false;
  }

  get rate() { return FLAME_J * this.flame; }
  /** The energy one run delivers: the same number goes into both cups. */
  get target() { return this.rate * RUN_S; }
  get progress() { return Math.min(1, this.energy / this.target); }
  get running() { return this.started && !this.done; }

  tL() { return tempAt(this.left, this.grams, this.energy); }
  tR() { return tempAt(this.right, CUP_G, this.energy); }

  /** Returns 'done' on the frame the run lands, else null. */
  step(d) {
    if (!this.running) return null;
    this.clock += d;
    this.energy = Math.min(this.target, this.energy + this.rate * d);
    if (this.energy >= this.target) { this.done = true; return 'done'; }
    return null;
  }
}

// -- The cut-away Crowd -------------------------------------------------------

/**
 * The Crowd from II.4, magnified: a packed liquid whose jiggling grows with the
 * temperature of the cup above it. Motion is the model here, so the field is
 * called `dots` and the freeze probe treats it as the idle decoration it is once
 * a run has finished.
 */
export class Cutaway {
  constructor(o = {}) {
    this.x0 = o.x0; this.y0 = o.y0; this.x1 = o.x1; this.y1 = o.y1;
    this.n = o.n ?? 28;
    this.r = o.r ?? 9;
    this.dots = [];
    const rnd = mulberry32(o.seed ?? 5);
    const cols = 7;
    const dx = this.r * 2.05, dy = this.r * 1.78;
    const x0 = this.x0 + (this.x1 - this.x0 - dx * (cols - 1)) / 2;
    for (let i = 0; i < this.n; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      this.dots.push({
        hx: x0 + col * dx + (row % 2) * dx * 0.5,
        hy: this.y1 - this.r - 2 - row * dy,
        ph: rnd() * 6.283,
      });
    }
  }

  /** Jiggle amplitude, px, at a temperature. Linear in C and JIG times too lively. */
  static amp(T) { return (0.16 + 0.011 * (T - 20)) * JIG; }
  /** Jiggle rate, rad/s, at a temperature. */
  static rate(T) { return 4.4 + 0.035 * (T - 20); }

  /** Each dot's offset from its home, at temperature T. */
  offsets(T, t) {
    const a = Cutaway.amp(T), w = Cutaway.rate(T);
    return this.dots.map((d) => ({
      x: d.hx + a * Math.sin(d.ph + t * w),
      y: d.hy + a * 0.62 * Math.sin(d.ph * 1.7 + t * w * 1.28),
    }));
  }
}

// -- Drawing ------------------------------------------------------------------

const steel = (c) => mix(c.waste, c.bgSurface, 0.22);

/** A steel cup with its liquid in it. o: { cx, top, bot, w, g, f, T, t }. */
export function drawCup(ctx, c, o) {
  const { cx, top, bot, w, f, T, t } = o;
  const x0 = cx - w / 2;
  const body = steel(c);
  // Body: cushion shade, flat fill, then a light strip down the left.
  rr(ctx, x0, top + 4, w, bot - top, 9);
  ctx.fillStyle = darken(body, 0.32);
  ctx.fill();
  rr(ctx, x0, top, w, bot - top, 9);
  ctx.fillStyle = body;
  ctx.fill();
  // Liquid.
  const ly = levelY(o.g, top, bot, o.full ?? 130);
  const lx = x0 + 8, lw = w - 16, lb = bot - 8;
  const col = fluidCol(c, f);
  rr(ctx, lx, ly + 3, lw, lb - ly, 6);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  if (f === 'sand') {
    // A powder heaps up in the middle instead of levelling off.
    ctx.quadraticCurveTo(cx, ly - 9, lx + lw, ly);
  } else {
    ctx.quadraticCurveTo(cx, ly - 3 + 1.6 * Math.sin(t * 4.2), lx + lw, ly);
  }
  ctx.lineTo(lx + lw, lb);
  ctx.lineTo(lx, lb);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  // A lighter band just under the surface.
  ctx.beginPath();
  if (f === 'sand') ctx.moveTo(lx + 6, ly + 2), ctx.quadraticCurveTo(cx, ly - 5, lx + lw - 6, ly + 2);
  else ctx.moveTo(lx + 5, ly + 2), ctx.quadraticCurveTo(cx, ly - 1 + 1.6 * Math.sin(t * 4.2), lx + lw - 5, ly + 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = lighten(col, 0.45);
  ctx.stroke();
  // Bubbles and steam once the liquid has reached its own boiling point.
  if (atBoil(f, T)) {
    for (let i = 0; i < 4; i++) {
      const u = ((t * 0.7 + i / 4) % 1);
      const bx = lx + 12 + ((i * 37) % (lw - 24));
      const by = lb - u * (lb - ly - 6);
      ctx.beginPath();
      ctx.arc(bx, by, 2.5 + (i % 2), 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(col, 0.6), 0.85 * Math.sin(u * Math.PI));
      ctx.fill();
    }
    // Vapour lifting off the surface, kept inside the cup by the clip.
    const steam = lighten(c.glass, 0.5);
    ctx.save();
    rr(ctx, lx, top + 6, lw, bot - top - 14, 8);
    ctx.clip();
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.35 + i / 3) % 1);
      const sx = lx + 16 + ((i * 47) % (lw - 32)) + 5 * Math.sin(u * 5 + i * 2);
      ctx.beginPath();
      ctx.arc(sx, ly - 4 - u * 30, 3 + 5 * u, 0, Math.PI * 2);
      ctx.fillStyle = alpha(steam, 0.55 * (1 - u));
      ctx.fill();
    }
    ctx.restore();
  }
  // Steel: a highlight strip, then the rim.
  ctx.beginPath();
  ctx.moveTo(x0 + 12, top + 8); ctx.lineTo(x0 + 12, bot - 12);
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.strokeStyle = alpha(lighten(body, 0.45), 0.75);
  ctx.stroke();
  stadium(ctx, x0 - 4, top - 3, w + 8, 12);
  ctx.fillStyle = darken(body, 0.34);
  ctx.fill();
  stadium(ctx, x0 - 4, top - 6, w + 8, 12);
  ctx.fillStyle = lighten(body, 0.12);
  ctx.fill();
  // A handle, so it reads as a cup and not a beaker.
  ctx.beginPath();
  ctx.arc(x0 + w - 1, top + (bot - top) * 0.42, 17, -1.05, 1.05);
  ctx.lineWidth = 4;
  ctx.strokeStyle = darken(body, 0.2);
  ctx.stroke();
}

/** A gas burner ring sitting on the shelf, with its flame above it. */
export function drawBurner(ctx, c, cx, y, flameScale, t) {
  const ring = darken(c.waste, 0.45);
  // The stand: a cross bar on two legs, sitting on the shelf.
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = darken(c.waste, 0.55);
  ctx.beginPath();
  ctx.moveTo(cx - 50, y + 2); ctx.lineTo(cx + 50, y + 2);
  ctx.moveTo(cx - 36, y + 2); ctx.lineTo(cx - 40, y + 12);
  ctx.moveTo(cx + 36, y + 2); ctx.lineTo(cx + 40, y + 12);
  ctx.stroke();
  ellipse(ctx, cx, y + 14, 52, 7);
  ctx.fillStyle = alpha(c.bgDeep, 0.35);
  ctx.fill();
  ellipse(ctx, cx, y + 1, 50, 8);
  ctx.fillStyle = ring;
  ctx.fill();
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(cx + i * 19, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  drawFlame(ctx, c, cx, y - 4, 1.35 * flameScale, t);
  drawFlame(ctx, c, cx - 24, y - 3, 0.5 * flameScale, t + 1.1);
  drawFlame(ctx, c, cx + 24, y - 3, 0.5 * flameScale, t + 2.3);
}

/** Orange chevrons riding up into the cup: energy arriving, not stored. */
export function drawHeatArrows(ctx, c, cx, yBot, yTop, t, on) {
  if (!on) return;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.6 + i / 3) % 1;
    const y = yBot - u * (yBot - yTop);
    ctx.globalAlpha = 0.25 + 0.75 * Math.sin(u * Math.PI);
    ctx.beginPath();
    ctx.moveTo(cx, y - 9);
    ctx.lineTo(cx + 8, y + 1);
    ctx.lineTo(cx + 3.5, y + 1);
    ctx.lineTo(cx + 3.5, y + 8);
    ctx.lineTo(cx - 3.5, y + 8);
    ctx.lineTo(cx - 3.5, y + 1);
    ctx.lineTo(cx - 8, y + 1);
    ctx.closePath();
    ctx.fillStyle = c.flame;
    ctx.fill();
  }
  ctx.restore();
}

/** Thermometer in a cup. The scale is a printed plate and never changes; the
 *  column is the reading. o: { scale: false hides the plate, boil, hi }.
 *  `hi` is the top of the printed scale, for a scene whose liquid can climb
 *  past SCALE_HI; the plate prints its own numbers, so the reading is never
 *  measured against a scale the learner cannot see. */
export function drawThermo(ctx, c, x, top, bot, T, o = {}) {
  const hi = o.hi ?? SCALE_HI;
  const glass = mix(c.bgSurface, c.glass, 0.22);
  // The printed scale strip, sitting hard against the side of the tube.
  const yTop = top;
  const yBot = bot - (50 - SCALE_LO) / (hi - SCALE_LO) * (bot - top);
  const px = x - 31, pw = 30;
  rr(ctx, px - 3, yTop - 11, pw + 6, yBot - yTop + 22, 8);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, px, yTop - 13, pw, yBot - yTop + 26, 7);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.28);
  ctx.fill();
  // The glass tube and its bulb.
  rr(ctx, x - 8, top, 16, bot - top + 6, 8);
  ctx.fillStyle = darken(glass, 0.3);
  ctx.fill();
  rr(ctx, x - 8, top, 16, bot - top + 6, 8);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, bot, 12, 0, Math.PI * 2);
  ctx.fillStyle = darken(glass, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, bot, 12, 0, Math.PI * 2);
  ctx.fillStyle = glass;
  ctx.fill();
  const yAt = (deg) => bot - ((Math.max(SCALE_LO, Math.min(hi, deg)) - SCALE_LO) / (hi - SCALE_LO)) * (bot - top);
  // Ticks: a small one every ten degrees, a long one at each fifty.
  ctx.beginPath();
  for (let deg = 30; deg < hi; deg += 10) {
    const y = yAt(deg);
    ctx.moveTo(px - (deg % 50 === 0 ? 7 : 4), y); ctx.lineTo(px - 1, y);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(c.labelMuted, 0.9);
  ctx.stroke();
  if (o.scale !== false) {
    for (const deg of [50, 100, 150, 200]) {
      if (deg > hi) continue;
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(deg), px + 16, yAt(deg) - 2);
    }
  }
  // The column, and a pointer riding on its top.
  const ty = yAt(T);
  rr(ctx, x - 3.5, ty + 3, 7, bot - ty, 3.5);
  ctx.fillStyle = darken(c.s6, 0.32);
  ctx.fill();
  rr(ctx, x - 3.5, ty, 7, bot - ty, 3.5);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, bot, 8, 0, Math.PI * 2);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 12, ty - 6); ctx.lineTo(x + 12, ty - 6); ctx.lineTo(x, ty + 5);
  ctx.closePath();
  ctx.fillStyle = darken(c.s6, 0.2);
  ctx.fill();
  if (o.boil && T < 99) {
    ctx.beginPath();
    ctx.moveTo(px + pw + 3, yAt(100) - 6); ctx.lineTo(px + pw + 17, yAt(100)); ctx.lineTo(px + pw + 3, yAt(100) + 6);
    ctx.closePath();
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
}

/** The glass cut-away window under a cup, with the Crowd inside it. */
export function drawCutaway(ctx, c, box, cut, T, f, t) {
  const { x0, y0, x1, y1 } = box;
  rr(ctx, x0 + 4, y0 + 5, x1 - x0, y1 - y0, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x0, y0, x1 - x0, y1 - y0, 10);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.13);
  ctx.fill();
  const col = fluidCol(c, f);
  // A tint of the liquid behind the dots, so the pool reads as a pool.
  ctx.save();
  rr(ctx, x0 + 3, y0 + 3, x1 - x0 - 6, y1 - y0 - 6, 8);
  ctx.clip();
  rr(ctx, x0 + 3, y1 - 70, x1 - x0 - 6, 67, 8);
  ctx.fillStyle = alpha(col, 0.26);
  ctx.fill();
  const pts = cut.offsets(T, t);
  for (const p of pts) {
    ctx.beginPath();
    ctx.arc(p.x, p.y + 2.5, cut.r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.36);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y, cut.r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, p.x - cut.r * 0.34, p.y - cut.r * 0.36, cut.r * 0.28, cut.r * 0.17, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  ctx.restore();
  // Glass frame, and a small tag in the corner that says what the window is.
  rr(ctx, x0, y0, x1 - x0, y1 - y0, 10);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** A progress bar with a cushion and a flat fill. */
export function drawBar(ctx, c, x, y, w, h, frac, col) {
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.22);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 3) {
    rr(ctx, x, y, fw, h, h / 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

/** A tick or a cross, the way every scene in the course marks a claim. */
export function drawMark(ctx, c, x, y, good, r = 8) {
  ctx.beginPath();
  ctx.arc(x, y, r + 2, 0, Math.PI * 2);
  ctx.fillStyle = good ? c.good : c.bad;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y);
  ctx.lineTo(x - r * 0.1, y + r * 0.4);
  ctx.lineTo(x + r * 0.5, y - r * 0.42);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = c.bgDeep;
  good ? ctx.stroke() : ctx.stroke();
  if (!good) {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.4, y - r * 0.4); ctx.lineTo(x + r * 0.4, y + r * 0.4);
    ctx.moveTo(x + r * 0.4, y - r * 0.4); ctx.lineTo(x - r * 0.4, y + r * 0.4);
    ctx.stroke();
  }
}
