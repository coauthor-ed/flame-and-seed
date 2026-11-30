/**
 * ColonyKit - lesson VII.3 "Plaque": the surface-colony bench shared by
 * GrowTheColonyScene-flow (observe), -flow-labelled (explain) and
 * -signal-proof (what-if). Not a scene: nothing here extends StoryScene, and no
 * class in here is a scene class.
 *
 * The picture is one stone slab under a film of water. Bacteria settle on the
 * slab and each leaks a signal molecule. The signal collects in a haze just
 * above the surface. Water flowing past carries that haze away; still water
 * lets it build. Past a threshold the switch in every cell flips and the
 * colony starts making a sticky coat - a slime mat, and a biofilm.
 *
 * The numbers are the sim's own and they are the lesson's physics:
 *   CELLS_0 = 12 cells settle on the drawn patch, and they divide every
 *   DOUBLING_H = 2.2 h up to a cap of CELLS_MAX = 28 on the patch we can draw.
 *   Each cell leaks LEAK = 0.6 signal units an hour, so the leak rises as the
 *   colony grows - which is why a bigger colony gets past the threshold
 *   sooner even in the same water.
 *   THRESH = 40 signal units at the surface. That is the switch.
 *   Flow removes signal at a rate WASH per hour, times the concentration:
 *   fast 1.6, slow 0.30, still 0.02. Fast flow therefore pins the surface
 *   near a quarter of the threshold (10.5 of 40 units); slow flow lets it
 *   build and cross at about hour 5.2; still water crosses at about hour 3.3
 *   and keeps climbing.
 *   A run is HOURS = 8 h shown in RUN_S = 9 s, so the "hours pass in seconds"
 *   on the Lens card is literally true.
 *   Once past the threshold the mat thickens to SLIME_UM = 500 micrometres
 *   over SLIME_H = 3 h. Real plaque films run from about 100 to 1000 um, so
 *   500 um is a thick but ordinary plaque.
 *   Kabir's what-if world gives the signal LEAK_STUCK = 2.2 units a cell an
 *   hour and WASH = 0 whatever the flow does: it crosses at about hour 1.2
 *   and ends near 440 units, so the count never falls.
 */
import {
  rr, stadium, ellipse, blob, pill, font, mix, alpha, lighten, darken, mulberry32, drawCard,
} from '../shared/StoryKit.js';

// -- The lesson's numbers ---------------------------------------------------------

export const CELLS_0 = 12;
export const CELLS_MAX = 28;
export const DOUBLING_H = 2.2;
export const LEAK = 0.6;                       // signal units per cell per hour
export const LEAK_STUCK = 2.2;                 // Kabir's un-washable signal
export const THRESH = 40;                       // signal units at the surface
export const HOURS = 8;                         // one run, in sim hours
export const RUN_S = 9;                         // one run, in seconds on screen
export const SLIME_UM = 500;
export const SLIME_H = 3;

/** Washout per hour, and the on-screen arrow speed, for each flow setting. */
export const FLOW = {
  fast: { k: 1.6, px: 150, label: 'fast flow' },
  slow: { k: 0.30, px: 55, label: 'slow flow' },
  none: { k: 0.02, px: 0, label: 'still water' },
};
export const FLOW_KEYS = ['fast', 'slow', 'none'];

/** The genes the switch turns on, in the slide's words: sugars and proteins. */
export const GENES = [
  { key: 'sugars', label: 'sugar coat' },
  { key: 'proteins', label: 'protein coat' },
  { key: 'glue', label: 'glue to surface' },
];

/** The four places Kabir's one big biofilm reaches, in the slide's order. */
export const BODY_SITES = [
  { key: 'teeth', label: 'teeth' },
  { key: 'gut', label: 'gut' },
  { key: 'tube', label: 'tube' },
  { key: 'skin', label: 'skin' },
];

// -- Layout ----------------------------------------------------------------------

/**
 * A stream cross-section: air at the top, a waterline, water, then the stone
 * the colony is settled on. The stone is drawn wider than the water, so the
 * bench reads as a rock in a stream rather than a rectangle.
 */
export const TANK = { x: 24, y: 64, w: 372, h: 210 };
export const WATERLINE = TANK.y + 26;        // the top of the water
export const SLAB_TOP = TANK.y + TANK.h;     // the stone's top edge
export const SLAB_BOTTOM = SLAB_TOP + 60;
export const SIDE = { x: 412, w: 248 };
export const LOG = { x: 24, y: 372, w: 372, h: 128 };
export const READ = { x: SIDE.x, y: 64, w: SIDE.w, h: 244, rowY: 98, rowH: 38 };
export const SIDE_LOW = { x: SIDE.x, y: 320, w: SIDE.w, h: 180 };

/** Signal at the surface -> height of the haze band above the stone, in px. */
export function hazeH(signal) {
  return 6 + 78 * Math.sqrt(Math.max(0, Math.min(1.3, signal / 120)));
}

// -- The model -------------------------------------------------------------------

/**
 * The bench: a colony on a slab, a signal that builds or is washed away, and
 * a switch that flips past the threshold. `stuck` is Kabir's world - the signal
 * cannot leave the surface, so the flow does nothing to it.
 */
export class Colony {
  constructor(flow = 'none') { this.reset(flow); }

  reset(flow = 'none', stuck = false) {
    this.flow = FLOW[flow] ? flow : 'none';
    this.stuck = !!stuck;
    this.hour = 0;
    this.signal = 0;
    this.peak = 0;
    this.crossed = false;
    this.crossHour = -1;
    this.slime = 0;              // 0..1 of SLIME_UM
    this.running = false;
    this.done = false;
    this.log = [];               // one finished row per flow
    return this;
  }

  /** Washout per hour: zero in Kabir's world, whatever the flow is doing. */
  get k() { return this.stuck ? 0 : FLOW[this.flow].k; }
  /** Leak per cell per hour. */
  get leak() { return this.stuck ? LEAK_STUCK : LEAK; }
  /** The on-screen flow speed. The water really is moving even in Kabir's
   *  world - what stops there is the washout, not the current. */
  get arrowPx() { return FLOW[this.flow].px; }
  get cells() { return Math.min(CELLS_MAX, CELLS_0 * 2 ** (this.hour / DOUBLING_H)); }
  /** Sim hours per second of screen time. */
  get rate() { return HOURS / RUN_S; }
  get slimeUm() { return Math.round(this.slime * SLIME_UM / 10) * 10; }
  get crossedLabel() {
    if (this.crossed && this.crossHour >= 0) return `crossed at ${this.crossHour.toFixed(1)} h`;
    return 'never crossed';
  }

  start() {
    this.hour = 0;
    this.signal = 0;
    this.peak = 0;
    this.crossed = false;
    this.crossHour = -1;
    this.slime = 0;
    this.running = true;
    this.done = false;
    return this;
  }

  /** Advance one frame; returns 'crossed' or 'done' on the frame a phase ends. */
  step(d) {
    if (!this.running) return '';
    const dh = (d * this.rate) / 4;              // four sub-steps: stable at any dt
    let ev = '';
    for (let i = 0; i < 4; i++) {
      this.signal += (this.leak * this.cells - this.k * this.signal) * dh;
      if (!this.crossed && this.signal >= THRESH) {
        this.crossed = true;
        this.crossHour = this.hour;
        ev = 'crossed';
      }
      this.peak = Math.max(this.peak, this.signal);
    }
    this.hour = Math.min(HOURS, this.hour + d * this.rate);
    if (this.crossed) {
      this.slime = Math.max(0, Math.min(1, (this.hour - this.crossHour) / SLIME_H));
    }
    if (this.hour >= HOURS) {
      this.running = false;
      this.done = true;
      this._logRun();
      return ev || 'done';
    }
    return ev;
  }

  /** The finished row this run adds to the bench record. */
  _logRun() {
    this.log = this.log.filter((r) => r.flow !== this.flow);
    this.log.push({
      flow: this.flow,
      stuck: this.stuck,
      peak: Math.round(this.peak),
      crossed: this.crossed,
      crossHour: this.crossHour,
      slimeUm: this.slimeUm,
    });
    this.log.sort((a, b) => FLOW_KEYS.indexOf(a.flow) - FLOW_KEYS.indexOf(b.flow));
  }

  rowFor(flow) { return this.log.find((r) => r.flow === flow) || null; }
  get logged() { return this.log.length; }
}

// -- Drawing: the bench ------------------------------------------------------------

/**
 * The bench: a stone in a stream, seen in cross-section. Air and a waterline
 * at the top, water below it, and the stone the colony is settled on - drawn
 * wider than the water, with a wobbly top edge, so it reads as a rock rather
 * than a rectangle.
 */
export function drawBench(ctx, c, o = {}) {
  const box = o.box || TANK;
  const top = box.y + box.h;
  const wl = box.y + 26;
  // water, with a cushion under it
  rr(ctx, box.x, box.y + 5, box.w, box.h, 12);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.fillStyle = mix(c.bgDeep, c.water, 0.42);
  ctx.fill();
  // the band of air above the waterline
  rr(ctx, box.x, box.y, box.w, 26, 12);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.75);
  ctx.fill();
  // the waterline itself: a bright meniscus with two ripples, as strokes so
  // they never become a chip's container
  ctx.save();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = box.x + 8; x <= box.x + box.w - 8; x += 6) {
    const y = wl + Math.sin(x * 0.05) * 2.2;
    if (x === box.x + 8) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = alpha(c.glass, 0.28);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = box.x + 8; x <= box.x + box.w - 8; x += 6) {
    const y = wl + 9 + Math.sin(x * 0.04 + 1.4) * 2.6;
    if (x === box.x + 8) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
  // a glass tank edge, so the water sits in something
  ctx.save();
  ctx.strokeStyle = alpha(c.glass, 0.28);
  ctx.lineWidth = 3;
  rr(ctx, box.x + 1.5, box.y + 1.5, box.w - 3, box.h - 3, 11);
  ctx.stroke();
  ctx.restore();
  // the stone: a smooth river boulder, wider than the water, with a wet crest
  const sx = box.x - 18;
  const sw = box.w + 36;
  const stone = mix(c.bgSurface, c.waste, 0.70);
  const crest = (dy) => {
    ctx.moveTo(sx, top + dy + 9);
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const x = sx + u * sw;
      ctx.quadraticCurveTo(x - sw / 20, top + dy - 4 + 2.5 * Math.sin(i * 1.1), x, top + dy);
    }
  };
  const boulder = (dy, bottom) => {
    ctx.beginPath();
    crest(dy);
    ctx.lineTo(sx + sw, top + bottom);
    ctx.lineTo(sx, top + bottom);
    ctx.closePath();
  };
  boulder(6, 66);
  ctx.fillStyle = darken(stone, 0.42);
  ctx.fill();
  boulder(1, 60);
  ctx.fillStyle = stone;
  ctx.fill();
  // the wet crest: a lighter line where the water meets the rock
  ctx.save();
  ctx.strokeStyle = lighten(stone, 0.36);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  crest(1);
  ctx.stroke();
  ctx.restore();
  // grit, drawn as strokes so they never become a chip's container
  ctx.save();
  ctx.strokeStyle = darken(stone, 0.18);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const gx = sx + 26 + i * ((sw - 52) / 6);
    const gy = top + 20 + (i % 3) * 10;
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 12, gy);
  }
  ctx.stroke();
  ctx.restore();
  // two pebbles bedded in the stone, for depth
  [[sx + 52, top + 44, 9], [sx + sw - 68, top + 38, 7]].forEach(([px, py, pr]) => {
    ellipse(ctx, px, py + 2, pr, pr * 0.8);
    ctx.fillStyle = darken(stone, 0.3);
    ctx.fill();
    ellipse(ctx, px, py, pr, pr * 0.8);
    ctx.fillStyle = lighten(stone, 0.2);
    ctx.fill();
  });
}

/**
 * Flow arrows: chevrons drifting across the water, in three lanes. px is the
 * on-screen speed (0 in still water, so nothing moves and the absence of
 * arrows is itself the reading).
 */
export function drawFlow(ctx, c, box, px, t) {
  if (px <= 0) return;
  const rows = [box.y + 62, box.y + 106, box.y + 150];
  ctx.save();
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let r = 0; r < rows.length; r++) {
    ctx.strokeStyle = alpha(c.glass, 0.5 + 0.12 * r);
    const gap = box.w / 4.5;
    for (let i = 0; i < 5; i++) {
      const x = box.x + 14 + ((i * gap + t * px + r * gap * 0.45) % (box.w + gap)) - gap * 0.5;
      if (x < box.x - 4 || x > box.x + box.w + 4) continue;
      const y = rows[r] + Math.sin(t * 1.5 + r * 1.3) * 2.5;
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 9);
      ctx.lineTo(x + 5, y);
      ctx.lineTo(x - 8, y + 9);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * The signal haze: a band lying on the stone whose height and density are the
 * concentration at the surface, with motes drifting at the flow's own speed.
 */
export function drawHaze(ctx, c, box, signal, px, t, seed = 3) {
  const h = hazeH(signal);
  if (signal <= 0.05) return;
  const k = Math.max(0, Math.min(1, signal / 70));
  const base = box.y + box.h;
  const top = base - h;
  const band = (depth, col) => {
    ctx.beginPath();
    ctx.moveTo(box.x + 2, base);
    ctx.lineTo(box.x + 2, base - depth + 4);
    ctx.quadraticCurveTo(box.x + box.w * 0.5, base - depth - 5, box.x + box.w - 2, base - depth + 4);
    ctx.lineTo(box.x + box.w - 2, base);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  ctx.save();
  band(h, alpha(c.s5, 0.14 + 0.26 * k));
  band(Math.min(h * 0.5, 6 + 24 * k), alpha(c.s5, 0.16 + 0.30 * k));
  // motes: the signal itself, carried away at the flow's speed
  const rnd = mulberry32(seed);
  ctx.fillStyle = alpha(lighten(c.s5, 0.5), 0.5 + 0.4 * k);
  for (let i = 0; i < 24; i++) {
    const ph = rnd() * box.w;
    const py = rnd();
    const sp = 0.7 + rnd() * 0.6;
    const drift = px > 0 ? (t * px * sp) : Math.sin(t * 0.5 + i) * 5;
    const x = box.x + 12 + ((ph + drift) % (box.w + 24)) - 12;
    const y = base - 7 - py * Math.max(6, h - 12);
    if (y < top - 3) continue;
    ctx.beginPath();
    ctx.arc(x, y, 2 + rnd() * 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The dashed rule where the switch flips. */
export function drawThreshold(ctx, c, box) {
  const y = box.y + box.h - hazeH(THRESH);
  ctx.save();
  ctx.strokeStyle = alpha(c.accent, 0.95);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(box.x + 6, y);
  ctx.lineTo(box.x + box.w - 6, y);
  ctx.stroke();
  ctx.restore();
  return y;
}

/** The slime mat: a translucent layer over the cells once the switch is on. */
export function drawSlime(ctx, c, box, frac, t) {
  if (frac <= 0.01) return;
  const top = box.y + box.h;
  const h = 4 + 30 * frac;
  const x0 = box.x + 2;
  const x1 = box.x + box.w - 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0, top + 4);
  for (let i = 0; i <= 10; i++) {
    const x = x0 + (i / 10) * (x1 - x0);
    ctx.quadraticCurveTo(x - (x1 - x0) / 20, top - h - 3 - 2.5 * Math.sin(t * 1.6 + i), x, top - h);
  }
  ctx.lineTo(x1, top + 4);
  ctx.closePath();
  ctx.fillStyle = alpha(c.broth, 0.40 + 0.26 * frac);
  ctx.fill();
  ctx.strokeStyle = alpha(lighten(c.broth, 0.45), 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/**
 * One bacterium on the slab. col picks the species; mood picks the face:
 * 'flat' a loner in fast flow, 'smile' past the threshold. `coat` draws the
 * sticky coat it is secreting.
 */
export function drawCell(ctx, c, x, y, r, o = {}) {
  const col = o.col || c.mold;
  const t = o.t ?? 0;
  const ph = o.ph ?? 0;
  const wob = 0.09 + 0.04 * Math.sin(t * 2.4 + ph);
  if (o.coat) {
    blob(ctx, x, y + r * 0.1, r * 1.42, r * 1.3, 7, wob * 1.3, ph + t);
    ctx.fillStyle = alpha(c.broth, 0.55);
    ctx.fill();
  }
  blob(ctx, x, y + r * 0.22, r, r * 0.92, 6, wob, ph + t * 1.6);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.92, 6, wob, ph + t * 1.6);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.33, y - r * 0.4, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.62);
  ctx.fill();
  if (r < 5) return;
  const er = Math.max(1.3, r * 0.19);
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.3, y - r * 0.06, er, er * 1.15);
    ctx.fillStyle = lighten(col, 0.92);
    ctx.fill();
    ellipse(ctx, x + s * r * 0.3 + er * 0.3, y - r * 0.02, er * 0.55, er * 0.62);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  if (o.mood === 'flat') {
    ctx.moveTo(x - r * 0.18, y + r * 0.3);
    ctx.lineTo(x + r * 0.18, y + r * 0.3);
  } else {
    ctx.arc(x, y + r * 0.2, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** One bacterium drawn large, for the magnified view inside the Lens. */
export function drawCellBig(ctx, c, x, y, r, t) {
  const col = c.mold;
  const wob = 0.07 + 0.03 * Math.sin(t * 1.8);
  // the sticky coat it is now secreting, drawn behind the cell
  blob(ctx, x, y + r * 0.1, r * 1.3, r * 1.2, 8, wob * 1.4, t * 0.6);
  ctx.fillStyle = alpha(c.broth, 0.42);
  ctx.fill();
  blob(ctx, x, y + r * 0.2, r, r * 0.94, 7, wob, t);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.94, 7, wob, t * 0.8);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  const er = Math.max(2, r * 0.11);
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.3, y - r * 0.08, er, er * 1.2);
    ctx.fillStyle = lighten(col, 0.92);
    ctx.fill();
    ellipse(ctx, x + s * r * 0.3 + er * 0.3, y - r * 0.05, er * 0.55, er * 0.62);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.2, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * Lays the colony out along the stone in two staggered rows and draws it.
 * Cells bob gently; past the threshold they smile and wear a coat.
 */
export function drawColony(ctx, c, box, o = {}) {
  const n = Math.max(1, Math.round(o.cells ?? CELLS_0));
  const t = o.t ?? 0;
  const crossed = !!o.crossed;
  const perRow = 14;
  const pad = 22;
  const dx = (box.w - pad * 2) / (perRow - 1);
  const rnd = mulberry32(11);
  for (let i = 0; i < n; i++) {
    const row = i % 2;
    const col = Math.floor(i / 2);
    const jx = (rnd() - 0.5) * 5;
    const jy = (rnd() - 0.5) * 2.5;
    const bob = Math.sin(t * 1.7 + i * 1.3) * 1.1;
    const x = box.x + pad + col * dx + jx;
    const y = box.y + box.h - 8 - row * 10 + jy + bob - (crossed ? 2 : 0);
    const big = i % 6 === 0;
    drawCell(ctx, c, x, y, big ? 6.6 : 4.7, {
      col: o.colOf ? o.colOf(i) : c.mold,
      t, ph: i * 1.7, mood: crossed ? 'smile' : 'flat', coat: crossed && o.slimy !== false,
    });
  }
}

// -- Drawing: the brass Lens magnifier ------------------------------------------------

/** The magnifier: a brass rim and handle, drawn as filled shapes. */
export function drawLens(ctx, c, x, y, r) {
  ctx.save();
  rr(ctx, x + r * 0.66, y + r * 0.66, r * 0.95, 17, 8);
  ctx.fillStyle = darken(c.wood, 0.45);
  ctx.fill();
  rr(ctx, x + r * 0.64, y + r * 0.64, r * 0.95, 17, 8);
  ctx.fillStyle = darken(c.wood, 0.12);
  ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r + 10, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.wood, 0.42);
  ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r + 6, 0, Math.PI * 2);
  ctx.fillStyle = c.wood;
  ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.30);
  ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2);
  ctx.strokeStyle = lighten(c.wood, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, x - r * 0.4, y - r * 0.45, r * 0.26, r * 0.13, -0.6);
  ctx.fillStyle = alpha(lighten(c.glass, 0.5), 0.5);
  ctx.fill();
  ctx.restore();
  return { x, y, r };
}

/** The switch inside the magnified cell: a plate that is on or off. */
export function drawSwitch(ctx, c, x, y, on) {
  const w = 54, h = 26;
  rr(ctx, x, y + 4, w, h, 7);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 7);
  ctx.fillStyle = mix(c.bgSurface, on ? c.good : c.waste, 0.30);
  ctx.fill();
  stadium(ctx, x + (on ? w / 2 : 3), y + 3, w / 2 - 3, h - 6);
  ctx.fillStyle = on ? c.good : c.labelMuted;
  ctx.fill();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(on ? 'ON' : 'off', x + w / 2, y + h / 2 + 1);
}

// -- Drawing: furniture ---------------------------------------------------------------

/** A title chip that sits on a card's top edge. */
export function cardTitle(ctx, c, x, y, text, bg) {
  return pill(ctx, c, text, x, y, { bg: bg || c.labelMuted, size: 14, align: 'left' });
}

/**
 * A round badge carrying a drawn tick (`ok`) or cross, drawn as a stroke and
 * never as the U+2713 / U+2717 characters. Those code points live in the
 * dingbats block, and a font stack with no glyph for them renders an empty box,
 * so the verdict would ride on colour alone. `o` takes { r, alpha, scale }.
 */
export function markBadge(ctx, c, x, y, ok, bg, o = {}) {
  const r = o.r ?? 11;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.scale != null && o.scale !== 1) {
    ctx.translate(x, y);
    ctx.scale(o.scale, o.scale);
    ctx.translate(-x, -y);
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2.2, r * 0.34);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.44, y);
    ctx.lineTo(x - r * 0.13, y + r * 0.34);
    ctx.lineTo(x + r * 0.46, y - r * 0.34);
  } else {
    ctx.moveTo(x - r * 0.34, y - r * 0.34);
    ctx.lineTo(x + r * 0.34, y + r * 0.34);
    ctx.moveTo(x + r * 0.34, y - r * 0.34);
    ctx.lineTo(x - r * 0.34, y + r * 0.34);
  }
  ctx.stroke();
  ctx.restore();
}

// -- The explain scene's own props ---------------------------------------------------

/** The timed reveal each explain beat plays on arrival. */
export class Replay {
  constructor() { this.reset(); }
  reset(dur = 3.6) { this.t = 0; this.dur = dur; }
  play(dur) { this.reset(dur ?? this.dur); }
  /** 0..1 progress of the reveal. */
  get u() { return Math.max(0, Math.min(1, this.t / this.dur)); }
  /** Progress of the first `frac` of the reveal, eased. */
  part(frac) { return Math.max(0, Math.min(1, this.u / frac)); }
  step(d) { if (this.t < this.dur) this.t = Math.min(this.dur, this.t + d); }
  busy() { return this.t < this.dur; }
}

/**
 * Antibiotic dots drifting down through the water and working their way into
 * the mat: from III.5, diffusion through the matrix is slow, so a few get
 * through and the cells deep inside grow slowly and are hard to kill. Returns
 * the y of the front, for the caller to place the cells it has reached.
 */
export function drawAntibiotics(ctx, c, box, u, t) {
  const base = box.y + box.h;
  // the front starts at the waterline and creeps down; by the end of the
  // reveal it has just reached the upper row of cells in the mat
  const start = box.y + 14;
  const k = Math.max(0, Math.min(1, u));
  const stop = start + (base - 16 - start) * k;
  const rnd = mulberry32(29);
  const dot = (px, yy) => {
    ctx.beginPath();
    ctx.arc(px, yy, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = c.bad;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - 1, yy - 1, 1.2, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.bad, 0.6);
    ctx.fill();
  };
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const px = box.x + 20 + rnd() * (box.w - 40);
    const yy = start + ((stop - start) * (0.25 + 0.7 * rnd()) + Math.sin(t * 1.3 + i) * 3);
    if (yy > stop) continue;
    dot(px, yy);
  }
  // the matrix slows the antibiotic down, it does not stop it: a few molecules
  // keep working their way past the front, and the deeper ones arrive last
  if (k > 0.5) {
    const past = (k - 0.5) / 0.5;
    for (let i = 0; i < 3; i++) {
      const px = box.x + 40 + i * ((box.w - 80) / 2) + Math.sin(t * 0.8 + i * 2) * 6;
      dot(px, stop + (3 + i * 4) * past);
    }
  }
  ctx.restore();
  return stop;
}

/** A cell drawn with a face that has given up: cross eyes. */
export function drawCellX(ctx, c, x, y, r, t, ph = 0) {
  const col = mix(c.mold, c.bgSurface, 0.45);      // washed out: the antibiotic got it
  drawCell(ctx, c, x, y, r, { t, ph, mood: 'flat', col });
  ctx.save();
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = Math.max(2.5, r * 0.3);
  ctx.lineCap = 'round';
  const e = r * 0.3;
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.3;
    const ey = y - r * 0.06;
    ctx.beginPath();
    ctx.moveTo(ex - e, ey - e); ctx.lineTo(ex + e, ey + e);
    ctx.moveTo(ex + e, ey - e); ctx.lineTo(ex - e, ey + e);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A small named surface, for the three kinds the explain slide names: a tooth
 * (plaque), a stone in a stream, and the film inside a hospital tube.
 */
export function drawSurfaceTile(ctx, c, x, y, w, h, kind, o = {}) {
  drawCard(ctx, c, x, y, w, h, o.alpha ?? 1);
  const cx = x + w / 2;
  const cy = y + 30;
  const slime = alpha(c.broth, 0.6);
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  if (kind === 'tooth') {
    rr(ctx, cx - 13, cy - 16, 26, 30, 10);
    ctx.fillStyle = darken(c.label, 0.12);
    ctx.fill();
    rr(ctx, cx - 13, cy - 16, 26, 30, 10);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.82);
    ctx.fill();
    rr(ctx, cx - 8, cy + 12, 7, 12, 3);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.7);
    ctx.fill();
    rr(ctx, cx + 1, cy + 12, 7, 12, 3);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.7);
    ctx.fill();
    blob(ctx, cx, cy - 12, 15, 7, 7, 0.2, 0);
    ctx.fillStyle = slime;
    ctx.fill();
  } else if (kind === 'stone') {
    ellipse(ctx, cx, cy + 6, 22, 12);
    ctx.fillStyle = darken(mix(c.bgSurface, c.waste, 0.7), 0.3);
    ctx.fill();
    ellipse(ctx, cx, cy + 3, 22, 12);
    ctx.fillStyle = mix(c.bgSurface, c.waste, 0.7);
    ctx.fill();
    blob(ctx, cx, cy - 3, 20, 7, 7, 0.22, 0);
    ctx.fillStyle = slime;
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = alpha(c.glass, 0.8);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const px = cx - 24 + i * 3;
      const py = cy - 14 + Math.sin(i * 0.7) * 2.5;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  } else {
    rr(ctx, cx - 11, cy - 20, 22, 42, 10);
    ctx.fillStyle = darken(c.glass, 0.35);
    ctx.fill();
    rr(ctx, cx - 11, cy - 20, 22, 42, 10);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.55);
    ctx.fill();
    rr(ctx, cx - 8, cy + 4, 16, 15, 7);
    ctx.fillStyle = slime;
    ctx.fill();
    rr(ctx, cx - 13, cy - 24, 26, 8, 4);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.7);
    ctx.fill();
  }
  ctx.restore();
  if (o.label) pill(ctx, c, o.label, cx, y + h - 18, { bg: o.bg || c.labelMuted, size: 14, ...(o.pop ?? {}) });
}
