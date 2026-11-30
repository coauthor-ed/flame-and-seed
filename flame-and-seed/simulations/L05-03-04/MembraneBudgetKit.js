/**
 * MembraneBudgetKit - L05-03-04 (Book V.3, "Block the exit"): the model and the
 * drawings for the two MembraneBudgetScene presets. Not a scene: no scene class
 * here, and nothing exported is one.
 *
 * The one idea the family turns on. The wall's traffic is a loop with two legs.
 * The in-leg goes on by itself: a piece of the wall dips in, its two lips meet,
 * and a bubble of wall pinches off inside and goes to the lysosome - so the
 * surface gets smaller and never gets that bit back on its own. The out-leg is
 * the only road back: a vesicle carrying goods comes out of the workshop floor,
 * runs to the wall, and has to FUSE with it to get out. Fuse, and the wall is
 * handed back and the products are delivered. Cut the fusion - which is what a
 * protein-cutting toxin does - and the goods have no road at all: they pile up
 * inside, the delivery rate falls to zero, and the cell keeps losing wall.
 *
 * Numbers, all from the course's own scale (the same 16 px per um the macrophage
 * lesson used, so the cell really is the cell the learner has just met): the cell
 * 20 um across, one swallowed bubble 2.2 um and 15.2 square um of wall, and
 * eighteen of them swallowed in the half hour the slide names. That is 274 square
 * um, 22 per cent of the 1257 the cell started with, and the cell goes from 20.0
 * um across to 17.7 - the number the size readout holds on screen. Every out
 * vesicle carries one product; with the exit open the out-leg gives back exactly
 * what the in-leg took, so the size holds, which is the whole contrast the
 * what-if dial turns on.
 *
 * Colours from theme tokens only, via c.<key> and mix/darken/lighten on those.
 * The wall, the cell's face and the tissue backdrop are the macrophage lesson's,
 * imported rather than copied, because the slide says "the cell as before".
 */
import {
  W, H, font, mix, alpha, darken, lighten, rr, ellipse, blob, pill, drawCard, mulberry32,
} from '../shared/StoryKit.js';
import {
  drawBilayer, ringPts, cytoCol, cytoHi, protCol, spentCol, outsideCol,
  drawCellFace, drawTissue,
  CELL_UM, CELL_R, VES_UM, VES_R, VES_AREA, CELL_AREA, PX_UM,
} from '../L05-03-01/MacrophageKit.js';

const TAU = Math.PI * 2;

// -- Glyphs as escapes, so this file stays pure ASCII ----------------------------------

export const TIMES = String.fromCharCode(215);    // multiplication sign
export const ARROW = String.fromCharCode(8594);   // right arrow
export const DOT = String.fromCharCode(183);      // middle dot
export const UP = String.fromCharCode(8593);      // up arrow
export const TICK = String.fromCharCode(10003);   // check mark
export const CROSS = String.fromCharCode(10007);  // ballot x
export const MU = String.fromCharCode(181);       // micro sign

// -- Numbers --------------------------------------------------------------------------------

/** The half hour the slide names, and how long it takes on screen. */
export const RUN_MIN = 30;
export const RUN_S = 18;                    // 30 min in 18 s: 100x faster than life
export const SPEED = RUN_MIN * 60 / RUN_S;  // 100
export const SWALLOWS = 18;                 // one bubble of wall every second
export const EVERY = RUN_S / SWALLOWS;      // 1.0 s
export const RUN_MAX_MIN = 0.22 * 60;       // minutes of wall used when the run ends
export const OUT_DELAY = 1.25;              // s: the matching out vesicle follows its in vesicle
export const OUT_TRAVEL = 1.5;              // s: workshop to the wall
export const OUT_WAIT = 0.45;               // s: held at the wall while the padlock refuses it
export const OUT_BACK = 1.1;                // s: refused, and back to the pile
export const DRIP_N = 3;                    // the deliveries the cell makes before it is touched
export const DRIP_GAP = 1.7;
export const DRIP_TRAVEL = 1.3;
export const DRAIN_S = 1.2;                 // s: the delivery bar falling to zero
export const FLOW_OPEN = 3;                 // products per minute through an open out-leg

/** The cell and where it sits in the two layouts. */
export const CELL = { x: 236, y: 306, r: CELL_R };
export const CELL_NERVE = { x: 176, y: 308 };
export const COL = { x: 412, y: 40, w: 254, h: 136, gap: 16 };
export const PANEL = { x: 346, y: 36, w: 322, h: 464 };

/** The wall angles the two legs use, in radians. */
export const IN_A = Math.PI * 0.82;
export const OUT_A = -Math.PI * 0.20;

/** The three things the workshop makes, in the order they come out. */
export const CARGO = [
  { id: 'cutters', label: 'cutters', key: 's4' },
  { id: 'hormones', label: 'hormones', key: 's7' },
  { id: 'fence', label: 'fence', key: 's2' },
];

export function cargoCol(c, id) {
  const k = (CARGO.find((g) => g.id === id) || CARGO[0]).key;
  return c[k];
}
/** How many of each of the three products are in the pile after n of them. */
export function cargoCounts(n) {
  return CARGO.map((g, i) => Math.max(0, Math.floor((n - i + 2) / 3)));
}

export function cargoIndex(id) {
  const i = CARGO.findIndex((g) => g.id === id);
  return i < 0 ? 0 : i;
}

// -- Small maths --------------------------------------------------------------------------------

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const easeInOut = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/** A soft bump of width w radians, so a dent or a fusion never has a corner in it. */
function bumpAt(a, centre, w) {
  const d = ((a - centre + Math.PI * 3) % TAU) - Math.PI;
  return Math.exp(-(d * d) / (2 * w * w));
}

// -- The wall -----------------------------------------------------------------------------------

/**
 * The wall's centre line: the cell's wobbled radius, less the in-leg's dent, plus
 * the out-leg's fusion bump. A shrunk cell is a smaller cell, not a scaled-up
 * drawing of one, so the molecules keep their real size.
 */
export function wallR(m, a) {
  let r = m.R * (1 + 0.017 * Math.sin(3 * a + 1.2) + 0.013 * Math.sin(2 * a - 0.6));
  if (m.dent) r -= m.dent.d * bumpAt(a, m.dent.a, 0.24);
  if (m.bump) r += m.bump.d * bumpAt(a, m.bump.a, 0.22);
  return r;
}

export function wallPath(m, n = 108) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const r = wallR(m, a);
    out.push({ x: m.cx + Math.cos(a) * r, y: m.cy + Math.sin(a) * r });
  }
  return out;
}

function tracePath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

/** Cytoplasm and the few organelles that float in it. Fixed, so the cell looks the same at rest. */
export function drawCytoplasm(ctx, c, m) {
  const pts = wallPath(m);
  tracePath(ctx, pts);
  ctx.fillStyle = cytoCol(c);
  ctx.fill();
  ctx.save();
  tracePath(ctx, pts);
  ctx.clip();
  ellipse(ctx, m.cx + m.R * 0.22, m.cy + m.R * 0.3, m.R * 0.66, m.R * 0.56, 0.4);
  ctx.fillStyle = alpha(cytoHi(c), 0.28);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(m.cx, m.cy, m.R - 16, 2.5, 4.6);
  ctx.strokeStyle = alpha(lighten(cytoHi(c), 0.35), 0.3);
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(m.cx, m.cy, m.R - 29, 2.8, 4.2);
  ctx.strokeStyle = alpha(lighten(cytoHi(c), 0.3), 0.16);
  ctx.lineWidth = 5;
  ctx.stroke();
  const rnd = mulberry32(5);
  for (let i = 0; i < 20; i++) {
    const a = rnd() * TAU, d = 0.12 + rnd() * 0.66;
    ctx.beginPath();
    ctx.arc(m.cx + Math.cos(a) * d * m.R, m.cy + Math.sin(a) * d * m.R, 2 + rnd() * 2.2, 0, TAU);
    ctx.fillStyle = alpha(rnd() < 0.5 ? c.s2 : c.labelMuted, 0.4);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWall(ctx, c, m) {
  drawBilayer(ctx, c, wallPath(m), { closed: true, band: 21, pitch: 16, bead: 4 });
}

/** The lysosome: the room the in-leg delivers to. Dim on purpose - it is not the story. */
export function drawLysosome(ctx, c, x, y, r, t, flash) {
  const col = mix(c.bgDeep, c.s6, 0.22);
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = alpha(darken(c.s6, 0.2), 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.36, r * 0.2, -0.5);
  ctx.fillStyle = alpha(lighten(c.s6, 0.4), 0.22 + 0.3 * flash);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const a = 0.9 + i * 1.4 + t * 0.25;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, 2.6, 0, TAU);
    ctx.fillStyle = alpha(c.s6, 0.5);
    ctx.fill();
  }
}

/** The workshop floor: the stacked sacs that build every product the cell sends. */
export function drawWorkshop(ctx, c, x, y, s, t, busyU) {
  const col = mix(c.bgSurface, c.s5, 0.5);
  for (let i = 0; i < 4; i++) {
    const w = (46 - i * 6) * s, h = 11 * s;
    const yy = y + (i - 1.5) * 13 * s;
    const squash = 1 + 0.06 * Math.sin(t * 2.2 - i * 0.7) + 0.1 * busyU;
    rr(ctx, x - w / 2, yy + 3, w * squash, h, h / 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    rr(ctx, x - w / 2, yy, w * squash, h, h / 2);
    ctx.fillStyle = i % 2 ? darken(col, 0.12) : col;
    ctx.fill();
    rr(ctx, x - w / 2 + 4 * s, yy + 2.5, Math.max(4, w * squash - 8 * s), 3 * s, 2);
    ctx.fillStyle = alpha(lighten(col, 0.6), 0.6);
    ctx.fill();
  }
}

/** A product inside its vesicle: three marks the learner can tell apart at a glance. */
function cargoGlyph(ctx, c, id, x, y, r) {
  const col = cargoCol(c, id);
  if (id === 'cutters') {
    // a cutting edge: three teeth on a bar, which reads at 14 px
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const sx = x - r * 0.8 + (i / 3) * r * 1.6;
      ctx.moveTo(sx, y - r * 0.5);
      ctx.lineTo(sx + r * 0.27, y + r * 0.15);
      ctx.lineTo(sx + r * 0.53, y - r * 0.5);
    }
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
    rr(ctx, x - r * 0.8, y + r * 0.32, r * 1.6, r * 0.34, 2);
    ctx.fillStyle = darken(col, 0.22);
    ctx.fill();
  } else if (id === 'hormones') {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.42, 0, TAU);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.42);
    ctx.lineTo(x, y + r * 0.8);
    ctx.moveTo(x, y + r * 0.8);
    ctx.lineTo(x + r * 0.45, y + r * 0.8);
    ctx.stroke();
  } else {
    for (let i = 0; i < 2; i++) {
      rr(ctx, x - r * 0.75, y - r * 0.55 + i * r * 0.7, r * 1.5, r * 0.5, 2);
      ctx.fillStyle = i ? darken(col, 0.18) : col;
      ctx.fill();
    }
  }
}

/** A cargo vesicle: a bubble of membrane with one product inside. */
export function drawCargo(ctx, c, x, y, r, id, t, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, TAU);
  ctx.fillStyle = darken(outsideCol(c), 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = outsideCol(c);
  ctx.fill();
  ctx.strokeStyle = mix(protCol(c), c.bgDeep, 0.18);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = alpha(lighten(c.glass, 0.5), 0.3);
  ctx.fill();
  cargoGlyph(ctx, c, id, x, y, r * 0.5);
  ctx.restore();
}

/** A swallowed bubble: a piece of the cell's own wall, spent, going to the lysosome. */
export function drawSpent(ctx, c, x, y, r, t, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, TAU);
  ctx.fillStyle = darken(outsideCol(c), 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = outsideCol(c);
  ctx.fill();
  ctx.strokeStyle = spentCol(c);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** Where the waiting pile sits: two packed rings, with the middle left for the face. */
export function pileSlot(m, k) {
  const rings = [{ n: 6, d: 0.32 }, { n: 12, d: 0.60 }, { n: 18, d: 0.86 }];
  let kk = k;
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i];
    if (kk < r.n) {
      const a = -Math.PI / 2 + (kk / r.n) * TAU + (i % 2 ? Math.PI / r.n : 0);
      return { x: m.cx + Math.cos(a) * r.d * m.R, y: m.cy + Math.sin(a) * r.d * m.R };
    }
    kk -= r.n;
  }
  return { x: m.cx, y: m.cy };
}

// -- The padlock, and what cuts it ------------------------------------------------------------

/**
 * The padlock the slide asks for, drawn on the fusion step. Open: the shackle
 * stands up off the body. Shut: it drops into the body and the shackle's gap
 * shows a cut through it, which is what the toxin does.
 */
export function drawPadlock(ctx, c, x, y, s, closed, t) {
  const col = closed ? c.bad : mix(c.bgSurface, c.labelMuted, 0.5);
  const lift = closed ? 0 : -0.42;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -9 + lift * 10, 8.5, closed ? Math.PI : Math.PI * 0.92, TAU);
  ctx.stroke();
  rr(ctx, -13, -3, 26, 21, 6);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, -13, -7, 26, 21, 6);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, -9, -4, 11, 3, 2);
  ctx.fillStyle = alpha(lighten(col, 0.55), 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 3, 2.6, 0, TAU);
  ctx.fillStyle = darken(col, 0.62);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.lineTo(0, 8);
  ctx.strokeStyle = darken(col, 0.62);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (closed) drawCutMark(ctx, c, 0, -10 + lift * 10, 0.9, t);
  ctx.restore();
}

/** The cut: a snip through the fusion protein, with the two halves pulled apart. */
export function drawCutMark(ctx, c, x, y, s, t) {
  const col = c.bad;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.scale(s, s);
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sgn * 5, -8);
    ctx.lineTo(sgn * 9, 8);
    ctx.stroke();
  }
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(-3, 0);
  ctx.lineTo(3, 0);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** A pair of blades that snips shut, for the explain scene's toxin beat. */
export function drawSnips(ctx, c, x, y, s, close) {
  const a = 0.62 - close * 0.5;          // the blades: open at 0.62, shut at 0.12
  const h = 0.72 - close * 0.6;          // and the handles swing the other way
  const steel = mix(c.labelMuted, c.bgSurface, 0.1);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const sg of [-1, 1]) {
    ctx.save();
    ctx.rotate(sg * a);
    ctx.beginPath();
    ctx.moveTo(-2, -4.5);
    ctx.lineTo(38, -2.5);
    ctx.lineTo(38, 2.5);
    ctx.lineTo(-2, 4.5);
    ctx.closePath();
    ctx.fillStyle = steel;
    ctx.fill();
    ctx.strokeStyle = darken(steel, 0.4);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.rotate(Math.PI + sg * h);
    ctx.beginPath();
    ctx.ellipse(15, 0, 11, 7.5, 0, 0, TAU);
    ctx.strokeStyle = sg < 0 ? c.s4 : darken(c.s4, 0.18);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, TAU);
  ctx.fillStyle = darken(steel, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-1.5, -1.5, 2, 0, TAU);
  ctx.fillStyle = alpha(lighten(steel, 0.6), 0.7);
  ctx.fill();
  ctx.restore();
}

// -- The fusion channel: the protein the toxin cuts ------------------------------------------------

/** A fusion channel set into the wall, with the vesicle's lip lined up on it. */
export function drawFusePort(ctx, c, m, a, o = {}) {
  const k = o.glow ?? 0;
  const r = wallR(m, a) + 21 * 0.44;
  const x = m.cx + Math.cos(a) * r, y = m.cy + Math.sin(a) * r;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a + Math.PI / 2);
  for (const sg of [-1, 1]) {
    rr(ctx, sg * 9 - 3.5, -7, 7, 14, 3);
    ctx.fillStyle = darken(protCol(c), 0.35);
    ctx.fill();
    rr(ctx, sg * 9 - 3.5, -9, 7, 14, 3);
    ctx.fillStyle = sg < 0 ? darken(protCol(c), 0.1) : protCol(c);
    ctx.fill();
  }
  if (k > 0.01) {
    rr(ctx, -3.5, -7, 7, 14, 3);
    ctx.fillStyle = alpha(lighten(c.warning, 0.3), 0.5 * k);
    ctx.fill();
  }
  ctx.restore();
  return { x, y, a };
}

// -- The model -----------------------------------------------------------------------------------

/**
 * The whole lesson in one model: the wall, the in-leg that keeps swallowing, the
 * out-leg that can be cut, the pile that builds when it is, the size and the two
 * readouts. step() pushes names into this.events when something the scene should
 * react to has just happened, so a scene can log, pop a chip and fire confetti at
 * the right moment.
 *
 * o.cx / o.cy / o.r0 place the cell. o.swallow, o.every and o.runS shrink the run
 * for the loop diagram, which wants nine steps and not eighteen.
 */
export class MembraneBudget {
  constructor(o = {}) {
    this.ox = o.cx ?? CELL.x;
    this.oy = o.cy ?? CELL.y;
    this.r0 = o.r0 ?? CELL_R;
    this.nSwallow = o.swallow ?? SWALLOWS;
    this.every = o.every ?? EVERY;
    this.runS = o.runS ?? RUN_S;
    this.reset();
  }

  reset() {
    this.state = 'open';            // open | blocked | running | done
    this.R = this.r0;
    this.eaten = 0;
    this.spawned = 0;
    this.returned = 0;
    this.waiting = 0;
    this.delivered = 0;
    this.minNow = 0;
    this.runT = 0;
    this.nextSwallow = this.every;
    this.dent = null;
    this.bump = null;
    this.bumpAge = 99;
    this.refuseAge = 99;
    this.fuseAge = 99;
    this.ins = [];
    this.outs = [];
    this.puffs = [];
    this.events = [];
    this.flow = FLOW_OPEN;
    this.flowTarget = FLOW_OPEN;
    this.drainT = 0;
    this.cx = this.ox;
    this.cy = this.oy;
    this.mood = 'work';
    return this;
  }

  // -- where the parts sit, all as fractions of the cell's own radius ----------------
  get lysosome() { return { x: this.cx - 0.70 * this.R * 0.72, y: this.cy + 0.70 * this.R * 0.70, r: 0.15 * this.R }; }
  get workshop() { return { x: this.cx + 0.40 * this.R, y: this.cy + 0.32 * this.R, s: this.R / 160 }; }
  get inPort() {
    const a = IN_A, r = wallR(this, a);
    return { a, x: this.cx + Math.cos(a) * r, y: this.cy + Math.sin(a) * r };
  }
  get outPort() {
    const a = OUT_A, r = wallR(this, a);
    return { x: this.cx + Math.cos(a) * r, y: this.cy + Math.sin(a) * r, a };
  }
  get wallUsed() { return (this.eaten * VES_AREA) / CELL_AREA; }
  get sizeUm() { return (2 * this.R) / PX_UM; }
  /** What is getting out, per minute, in whole steps, so the number on the card holds still. */
  get flowRate() {
    if (this.state === 'open') return FLOW_OPEN;
    if (this.drainT >= DRAIN_S) return 0;
    return FLOW_OPEN - Math.min(FLOW_OPEN - 1, Math.floor((this.drainT / DRAIN_S) * FLOW_OPEN));
  }
  get busy() { return this.state === 'running' || this.ins.length > 0 || this.outs.length > 0; }
  get moving() { return this.busy; }
  get blocked() { return this.state !== 'open'; }
  get pileN() { return this.waiting; }
  get timeLeft() { return Math.max(0, this.runS - this.runT); }

  /** Tap the padlock, or press the control that does the same thing. */
  block() {
    if (this.state !== 'open') return false;
    this.state = this.state === 'running' ? 'running' : 'blocked';
    this.flowTarget = 0;
    this.drainT = 0;
    this.events.push('blocked');
    return true;
  }

  /** The what-if dial's other position: the wall fuses again and the out-leg runs. */
  unblock() {
    if (this.state === 'open') return false;
    if (this.state !== 'done') this.state = 'running';
    this.flowTarget = FLOW_OPEN;
    this.events.push('unblocked');
    return true;
  }

  /** Start (or restart) the half hour. */
  run() {
    if (this.state === 'running') return false;
    this.state = 'running';
    this.runT = 0;
    this.minNow = 0;
    this.nextSwallow = 0.35;
    this.events.push('run');
    return true;
  }

  /** Put every remaining swallow and delivery in at once, for a beat reached directly. */
  fastForward() {
    this.spawned = this.nSwallow;
    while (this.eaten < this.nSwallow) this._pinch();
    this.outs.length = 0;
    this.puffs.length = 0;
    // Every out vesicle that had nowhere to go is now one of the waiting ones.
    this.waiting = this.state === 'open' ? 0 : this.eaten;
    this.dent = null;
    this.bump = null;
    this.R = this.targetR();
    this.minNow = (this.runS / 60) * RUN_MIN;
    this.state = 'done';
    this.flow = 0;
    this.flowTarget = 0;
    this.mood = 'stuffed';
    return this;
  }

  targetR() {
    const net = Math.max(0, this.eaten - this.returned);
    return this.r0 * Math.sqrt(Math.max(0.3, 1 - (net * VES_AREA) / CELL_AREA));
  }

  _pinch() {
    this.eaten += 1;
    this.outs.push({
      kind: CARGO[this.eaten % CARGO.length].id,
      t: -OUT_DELAY, phase: 'waitHome', x: this.cx, y: this.cy,
    });
    this.events.push('pinch');
  }

  step(d) {
    if (this.drainT < DRAIN_S && this.flowTarget === 0) this.drainT += d;
    this.flow += (this.flowTarget - this.flow) * Math.min(1, d * 2.6);
    // The three flash clocks are capped: a field that crept for ever would keep
    // the model "moving" with nothing on screen moving.
    if (this.bumpAge < 9) this.bumpAge += d;
    if (this.refuseAge < 9) this.refuseAge += d;
    if (this.fuseAge < 9) this.fuseAge += d;
    if (this.bump) {
      if (this.bumpAge > 0.45) this.bump = null;
      else this.bump.d = 14 * (1 - this.bumpAge / 0.45);
    }
    for (const p of this.puffs) p.t += d;
    this.puffs = this.puffs.filter((p) => p.t < 0.9);

    if (this.state === 'running') {
      this.runT += d;
      this.minNow = (this.runT / this.runS) * RUN_MIN;
      // spawned is the clock, eaten is the count of walls actually pinched off:
      // the bubble takes about a second to come away, so the two are not the
      // same number until the last one has pinched.
      while (this.spawned < this.nSwallow && this.runT >= this.nextSwallow) {
        this.nextSwallow += this.every;
        this.spawned += 1;
        this._beginSwallow();
      }
      const stragglers = this.ins.length + this.outs.length;
      if (this.spawned >= this.nSwallow && this.eaten >= this.nSwallow && !stragglers && this.runT >= this.runS) {
        this.state = 'done';
        this.events.push('done');
      }
    }

    for (const v of this.ins) this._stepIn(v, d);
    this.ins = this.ins.filter((v) => !v.gone);
    for (const v of this.outs) this._stepOut(v, d);
    this.outs = this.outs.filter((v) => !v.gone);

    const tgt = this.targetR();
    this.R += (tgt - this.R) * Math.min(1, d * 2.4);
    if (Math.abs(tgt - this.R) < 0.06) this.R = tgt;
    if (this.dent) {
      this.dent.t += d;
      if (this.dent.t > 0.5) this.dent = null;
    }
    this.mood = this.state === 'open' || this.state === 'blocked'
      ? (this.eaten > 6 ? 'worry' : 'work')
      : (this.eaten >= this.nSwallow ? 'stuffed' : 'worry');
  }

  _beginSwallow() {
    // the in-leg walks round the cell, so the wall is eaten everywhere and not in one place
    const a = IN_A + (this.eaten * 2.399);
    this.dent = { a, d: 0, t: 0 };
    this.ins.push({ a, phase: 'dip', t: 0, x: this.cx, y: this.cy, gone: false });
  }

  _stepIn(v, d) {
    v.t += d;
    if (this.dent && Math.abs(v.a - this.dent.a) < 0.001 && v.phase === 'dip') {
      this.dent.d = 34 * easeInOut(Math.min(1, v.t / 0.34));
    }
    const r = wallR(this, v.a);
    if (v.phase === 'dip') {
      v.x = this.cx + Math.cos(v.a) * (r - 8);
      v.y = this.cy + Math.sin(v.a) * (r - 8);
      if (v.t >= 0.34) {
        v.phase = 'pinch';
        v.t = 0;
        this._pinch();          // the wall is really off the cell now
        this.events.push('snap');
      }
      return;
    }
    if (v.phase === 'pinch') {
      if (this.dent) this.dent.d *= Math.max(0, 1 - d * 7);
      if (v.t >= 0.2) { v.phase = 'go'; v.t = 0; }
      return;
    }
    const L = this.lysosome;
    const u = Math.min(1, v.t / 0.55);
    v.x = v.x + (L.x - v.x) * Math.min(1, d * 7);
    v.y = v.y + (L.y - v.y) * Math.min(1, d * 7);
    if (u >= 1) { v.gone = true; this.events.push('lysosome'); }
  }

  _stepOut(v, d) {
    v.t += d;
    const p = this.outPort;
    if (v.phase === 'waitHome') {
      if (v.t < 0) return;
      v.phase = 'out';
      v.t = 0;
      const w = this.workshop;
      v.x = w.x;
      v.y = w.y - 8;
    }
    if (v.phase === 'out') {
      const u = Math.min(1, v.t / OUT_TRAVEL);
      v.x = v.x + (p.x - v.x) * Math.min(1, d * 5);
      v.y = v.y + (p.y - v.y) * Math.min(1, d * 5);
      if (u >= 1) {
        v.phase = this.state === 'open' ? 'fusing' : 'held';
        v.t = 0;
        if (this.state !== 'open') this.events.push('refused');
        else this.events.push('docked');
      }
      return;
    }
    if (v.phase === 'held') {
      const ux = Math.cos(p.a), uy = Math.sin(p.a);
      v.x = p.x - ux * VES_R - uy * 2;
      v.y = p.y - uy * VES_R + ux * 2;
      if (v.t >= OUT_WAIT) { v.phase = 'turning'; v.t = 0; }
      return;
    }
    if (v.phase === 'turning') {
      const ux = Math.cos(p.a), uy = Math.sin(p.a);
      const k = Math.min(1, v.t / 0.3);
      v.x = p.x - ux * (VES_R + 16 * k) - uy * 2;
      v.y = p.y - uy * (VES_R + 16 * k) + ux * 2;
      if (k >= 1) { v.phase = 'back'; v.t = 0; v.slot = this.waiting; }
      return;
    }
    if (v.phase === 'fusing') {
      if (v.t <= d) {
        this.returned += 1;
        this.delivered += 1;
        this.bump = { a: p.a, d: 0 };
        this.bumpAge = 0;
        this.fuseAge = 0;
        this.events.push('delivered');
        for (let i = 0; i < 4; i++) {
          const a = p.a + (i - 1.5) * 0.34;
          this.puffs.push({ x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a) * 20, vx: Math.cos(a) * 52, vy: Math.sin(a) * 52, t: 0, kind: v.kind });
        }
      }
      v.gone = true;
      return;
    }
    if (v.phase === 'back') {
      const s = pileSlot(this, v.slot);
      v.x = v.x + (s.x - v.x) * Math.min(1, d * 4.5);
      v.y = v.y + (s.y - v.y) * Math.min(1, d * 4.5);
      if (v.t >= OUT_BACK) { v.gone = true; this.waiting += 1; this.events.push('piled'); }
    }
  }

  // -- drawing ------------------------------------------------------------------------

  drawInside(ctx, c, t) {
    const L = this.lysosome;
    drawLysosome(ctx, c, L.x, L.y, L.r, t, this.fuseAge < 0.4 ? 1 - this.fuseAge / 0.4 : 0);
    const w = this.workshop;
    drawWorkshop(ctx, c, w.x, w.y, w.s, t, this.bumpAge < 0.5 ? 0.5 : 0);
  }

  drawPile(ctx, c, t) {
    for (let i = 0; i < this.waiting; i++) {
      const s = pileSlot(this, i);
      drawCargo(ctx, c, s.x, s.y, VES_R, CARGO[i % CARGO.length].id, t);
    }
  }

  drawInFlight(ctx, c, t) {
    for (const v of this.ins) {
      if (v.phase === 'pinch') continue;
      const a = 0.35 + 0.65 * Math.min(1, v.t / 0.5);
      drawSpent(ctx, c, v.x, v.y, VES_R, t, { alpha: a });
    }
  }

  drawOutFlight(ctx, c, t) {
    for (const v of this.outs) {
      if (v.phase === 'waitHome') continue;
      drawCargo(ctx, c, v.x, v.y, VES_R, v.kind, t);
    }
  }

  drawPuffs(ctx, c) {
    for (const p of this.puffs) {
      const k = 1 - p.t / 0.9;
      ctx.beginPath();
      ctx.arc(p.x + p.vx * p.t, p.y + p.vy * p.t, 2 + 3 * (1 - k), 0, TAU);
      ctx.fillStyle = alpha(cargoCol(c, p.kind), 0.85 * k);
      ctx.fill();
    }
  }

  drawCell(ctx, c, t, o = {}) {
    drawCytoplasm(ctx, c, this);
    this.drawInside(ctx, c, t);
    this.drawPile(ctx, c, t);
    this.drawInFlight(ctx, c, t);
    drawWall(ctx, c, this);
    this.drawOutFlight(ctx, c, t);
    this.drawPuffs(ctx, c);
    const mood = this.mood === 'stuffed' ? 'full' : this.mood === 'worry' ? 'grip' : 'hunt';
    if (o.face !== false) {
      const fx = this.cx + this.R * 0.34;
      // a patch of clear cytoplasm under the face: once the cell is full of
      // vesicles the face would otherwise be read off the top of them
      blob(ctx, fx, this.cy, 46, 36, 7, 0.05, 0.4);
      ctx.fillStyle = alpha(cytoHi(c), 0.62);
      ctx.fill();
      drawCellFace(ctx, c, fx, this.cy, 34, mood, t);
    }
  }
}

// -- The readout column -----------------------------------------------------------------------

export const CARDS = { a: { y: 34, h: 124 }, b: { y: 170, h: 156 }, c: { y: 338, h: 132 } };

/** A level bar: a track, a fill, and a knob, all from theme tokens. */
export function levelBar(ctx, c, x, y, w, h, u, col) {
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgDeep, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.raised, c.stroke, 0.45);
  ctx.fill();
  const f = Math.max(0, Math.min(1, u));
  if (f > 0.004) {
    const fw = Math.max(h, w * f);
    rr(ctx, x, y, fw, h, h / 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + fw - h / 2, y + h / 2, h * 0.32, 0, TAU);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
}

function caption(ctx, c, txt, x, y, size = 14) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, size);
  ctx.fillText(txt, x, y);
}

/** A big reading, in a card, with its unit set beside it rather than guessed at. */
function bigReading(ctx, c, x, y, value, unit, col, size = 40) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col;
  ctx.font = font(c, 800, size, true);
  const w = ctx.measureText(value).width;
  ctx.fillText(value, x, y);
  if (unit) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.fillText(unit, x + w + 8, y + 4);
  }
}

/**
 * The three cards the slide names: the size, the pile of vesicles waiting, and
 * what is being delivered outside. Every number in here is one the model holds
 * still, so nothing on the canvas changes text twice inside a beat.
 */
export function drawReadouts(ctx, c, o) {
  const { x, w } = COL;
  const hi = o.highlight ?? -1;
  const bx = x + 16, bw = w - 32;

  // A: the size, and the honest share of the wall it has lost.
  const A = CARDS.a;
  drawCard(ctx, c, x, A.y, w, A.h);
  if (hi === 0) pulseRing(ctx, c, x + w / 2, A.y + A.h / 2, w, A.h + 14, tPulse(o.t));
  pill(ctx, c, 'cell size', bx, A.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
  bigReading(ctx, c, bx, A.y + 62, o.size, MU + 'm', hi === 0 ? c.warning : c.label);
  levelBar(ctx, c, bx, A.y + 86, bw, 16, o.wall, spentCol(c));
  caption(ctx, c, 'wall used  ' + Math.round(o.wall * 100) + '%', bx, A.y + 116);

  // B: the pile. Three products, counted separately, because the slide names them.
  const B = CARDS.b;
  drawCard(ctx, c, x, B.y, w, B.h);
  if (hi === 1) pulseRing(ctx, c, x + w / 2, B.y + B.h / 2, w, B.h + 14, tPulse(o.t));
  pill(ctx, c, 'waiting inside', bx, B.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
  bigReading(ctx, c, bx, B.y + 62, String(o.waiting), 'vesicles', hi === 1 ? c.warning : c.label);
  CARGO.forEach((g, i) => {
    const ry = B.y + 96 + i * 22;
    ctx.beginPath();
    ctx.arc(bx + 6, ry, 6, 0, TAU);
    ctx.fillStyle = cargoCol(c, g.id);
    ctx.fill();
    ctx.strokeStyle = darken(cargoCol(c, g.id), 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
    caption(ctx, c, g.label, bx + 20, ry, 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = o.waiting ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText(String(o.cargo[i] ?? 0), x + w - 16, ry);
  });

  // C: the out-leg. The bar is the share of the out-leg still open; it is the
  // thing that falls to zero, so it is the biggest mark on the card.
  const C = CARDS.c;
  drawCard(ctx, c, x, C.y, w, C.h);
  if (hi === 2) pulseRing(ctx, c, x + w / 2, C.y + C.h / 2, w, C.h + 14, tPulse(o.t));
  pill(ctx, c, 'delivered outside', bx, C.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
  const col = o.flow < 0.5 ? c.bad : c.good;
  levelBar(ctx, c, bx, C.y + 46, bw, 20, o.flow, col);
  bigReading(ctx, c, bx, C.y + 96, String(o.rate), 'per min', col, 34);
}

function tPulse(t) { return 0.5 + 0.5 * Math.sin((t ?? 0) * 3.4); }

function pulseRing(ctx, c, x, y, w, h, k) {
  ctx.save();
  ctx.strokeStyle = alpha(c.warning, 0.25 + 0.5 * k);
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  rr(ctx, x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12, 13);
  ctx.stroke();
  ctx.restore();
}

// -- The nerve ending and the muscle beside it --------------------------------------------------

export const CUT_FLASH = 1.4;      // s: the ring round the cut fades and then stops
/** The nerve panel's layout. A scene that draws the bulb somewhere else sets its own geo. */
export const NERVE = {
  axX: 507, axTop: 48, axBot: 174, bulbY: 222, bulbR: 58,
  cleftY: 300,
  musX0: 366, musX1: 648, musY0: 322, musY1: 464,
};

/**
 * The nerve ending and the muscle beside it, as the block scene's panel: the same
 * wall as the cell, drawn once more as a bulb on an axon, and a muscle fibre that
 * only moves when a message actually arrives. The toxin dial turns the fusion
 * port off, so the learner can watch the muscle twitch and then watch it not.
 */
export class Nerve {
  constructor(o = {}) {
    this.x = o.x ?? NERVE.axX;
    this.y = o.y ?? NERVE.bulbY;
    this.r = o.r ?? NERVE.bulbR;
    this.reset();
  }

  reset() {
    this.geo = { ...NERVE };
    this.toxin = false;
    this.sent = 0;
    this.arrived = 0;
    this.refused = 0;
    this.held = 0;
    this.phase = 'idle';
    this.t = 0;
    this.bubble = null;
    this.contract = 0;
    this.wave = -1;
    this.flash = 0;
    this.cutAge = CUT_FLASH;
    this.spark = -1;
    this.events = [];
    return this;
  }

  get busy() { return this.phase !== 'idle'; }
  get port() { return { x: this.x, y: this.y + this.r - 6 }; }

  send() {
    if (this.busy) return false;
    this.sent += 1;
    this.phase = 'make';
    this.t = 0;
    this.events.push('sent');
    return true;
  }

  step(d) {
    if (this.phase !== 'idle') this.t += d;
    this.flash = Math.max(0, this.flash - d * 3.4);
    this.cutAge = Math.min(CUT_FLASH, this.cutAge + d);
    this.contract = Math.max(0, this.contract - d * 1.15);
    if (this.spark >= 0) {
      this.spark += d;
      if (this.spark > 0.5) this.spark = -1;
    }
    if (this.wave >= 0) {
      this.wave += d;
      if (this.wave > 1.1) this.wave = -1;
    }
    if (this.phase === 'idle') return;
    const p = this.port;
    if (!this.bubble) {
      this.bubble = { x: this.x - 8, y: this.y - 18, kind: CARGO[this.sent % CARGO.length].id };
    }
    const b = this.bubble;
    if (this.phase === 'make') {
      if (this.t >= 0.4) { this.phase = 'toWall'; this.t = 0; }
    } else if (this.phase === 'toWall') {
      b.x += (p.x - b.x) * Math.min(1, d * 5);
      b.y += (p.y - 30 - b.y) * Math.min(1, d * 5);
      if (this.t >= 0.55) {
        this.phase = this.toxin ? 'refuse' : 'fuse';
        this.t = 0;
        this.flash = 1;
        if (this.toxin) { this.cutAge = 0; this.refused += 1; this.events.push('refused'); }
      }
    } else if (this.phase === 'fuse') {
      if (this.t <= d) {
        this.arrived += 1;
        this.contract = 1;
        this.wave = 0;
        this.spark = 0;
        this.bubble = null;
        this.events.push('arrived');
      }
      if (this.t >= 0.45) { this.phase = 'idle'; this.t = 0; }
    } else if (this.phase === 'refuse') {
      const k = Math.min(1, this.t / 0.45);
      b.x = p.x + Math.sin(k * 7) * 5 * (1 - k);
      b.y = p.y - 30 - 15 * k;
      if (this.t >= 0.5) { this.phase = 'back'; this.t = 0; }
    } else if (this.phase === 'back') {
      b.x += (this.x - 30 - b.x) * Math.min(1, d * 4);
      b.y += (this.y - 22 - b.y) * Math.min(1, d * 4);
      if (this.t >= 0.75) {
        this.phase = 'idle';
        this.t = 0;
        this.bubble = null;
        this.held += 1;
        this.events.push('held');
      }
    }
  }

  /** The muscle's state, in words a scene can turn into a chip. */
  get muscleMood() {
    if (this.contract > 0.3) return 'work';
    if (this.arrived > 0) return 'tired';
    return this.sent > 0 ? 'slack' : 'ready';
  }

  /** o.muscle false draws only the nerve, for a beat that puts the muscle elsewhere. */
  draw(ctx, c, t, o = {}) {
    drawAxon(ctx, c, this, t);
    drawBulb(ctx, c, this, t);
    drawCleft(ctx, c, this, t);
    if (o.muscle !== false) drawMuscle(ctx, c, this.geo, this, t);
  }

  /** The bubbles stuck inside the bulb: one per message that never got out. */
  heldCount() { return Math.min(5, this.held + (this.phase === 'back' ? 1 : 0)); }
}

/** The axon above the bulb: three sheathed segments, so it is not one cut-off bar. */
function drawAxon(ctx, c, n, t) {
  const G = n.geo;
  const x = n.x;
  const w = 46;
  const span = G.axBot - G.axTop;
  const segs = [[G.axTop - 10, G.axTop + span * 0.34], [G.axTop + span * 0.38, G.axTop + span * 0.7], [G.axTop + span * 0.74, G.axBot + 8]];
  for (let i = 0; i < segs.length; i++) {
    const [y0, y1] = segs[i];
    const h = y1 - y0;
    rr(ctx, x - w / 2 - 3, y0 + 3, w + 6, h, 11);
    ctx.fillStyle = darken(cytoCol(c), 0.34);
    ctx.fill();
    rr(ctx, x - w / 2, y0, w, h, 11);
    ctx.fillStyle = mix(cytoCol(c), c.raised, i % 2 ? 0.34 : 0.24);
    ctx.fill();
    rr(ctx, x - w / 2 + 5, y0 + 5, 10, h - 10, 5);
    ctx.fillStyle = alpha(lighten(cytoHi(c), 0.4), 0.24);
    ctx.fill();
    const yy = (y0 + y1) / 2;
    ctx.beginPath();
    ctx.arc(x + (i % 2 ? 9 : -9), yy, 3.6, 0, TAU);
    ctx.fillStyle = alpha(c.labelMuted, 0.42);
    ctx.fill();
  }
}

function drawBulb(ctx, c, n, t) {
  const { x, y, r } = n;
  ctx.beginPath();
  ctx.arc(x, y + 5, r, 0, TAU);
  ctx.fillStyle = darken(cytoCol(c), 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = cytoCol(c);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r - 2, 0, TAU);
  ctx.clip();
  ellipse(ctx, x + r * 0.34, y - r * 0.42, r * 0.46, r * 0.24, -0.5);
  ctx.fillStyle = alpha(cytoHi(c), 0.32);
  ctx.fill();
  ctx.restore();
  // the goods that could not leave, stacked along the bottom of the bulb
  for (let i = 0; i < n.heldCount(); i++) {
    const a = 0.34 + i * 0.52;
    const rr2 = r * (0.62 - (i % 3) * 0.14);
    drawCargo(ctx, c, x + Math.cos(a) * rr2, y + Math.sin(a) * rr2, 14, CARGO[i % CARGO.length].id, t);
  }
  if (n.bubble && n.phase !== 'fuse') {
    drawCargo(ctx, c, n.bubble.x, n.bubble.y, 15, n.bubble.kind, t);
  }
  drawBilayer(ctx, c, ringPts(x, y, r), { closed: true, band: 12, pitch: 10, bead: 2.8 });
  // the nerve's own small face: it is trying, or it is stuck
  const s = 30, fy = y - r * 0.22;
  const ink = darken(cytoCol(c), 0.72);
  const worry = n.toxin || n.muscleMood === 'slack';
  for (const sg of [-1, 1]) {
    ellipse(ctx, x + sg * s * 0.44, fy - s * 0.18, s * 0.2, s * 0.24);
    ctx.fillStyle = lighten(cytoCol(c), 0.88);
    ctx.fill();
    ellipse(ctx, x + sg * s * 0.44, fy - s * 0.18, s * 0.11, s * 0.14);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (n.phase !== 'idle') ctx.arc(x, fy + s * 0.28, s * 0.15, 0, TAU);
  else if (worry) { ctx.moveTo(x - s * 0.24, fy + s * 0.38); ctx.lineTo(x + s * 0.24, fy + s * 0.34); }
  else ctx.arc(x, fy + s * 0.18, s * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  if (worry) {
    for (const sg of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + sg * s * 0.2, fy - s * 0.66);
      ctx.lineTo(x + sg * s * 0.54, fy - s * 0.54);
      ctx.stroke();
    }
  }
}

function drawCleft(ctx, c, n, t) {
  // the fusion port, and the padlock on it
  const py = n.y + n.r - 6;
  for (const sg of [-1, 1]) {
    rr(ctx, n.x + sg * 10 - 3.5, py - 10, 7, 16, 3);
    ctx.fillStyle = darken(protCol(c), 0.35);
    ctx.fill();
    rr(ctx, n.x + sg * 10 - 3.5, py - 12, 7, 16, 3);
    ctx.fillStyle = sg < 0 ? darken(protCol(c), 0.1) : protCol(c);
    ctx.fill();
  }
  if (n.toxin) {
    const k = n.cutAge < CUT_FLASH * 0.85 ? 1 - n.cutAge / (CUT_FLASH * 0.85) : 0;
    drawPadlock(ctx, c, n.x, py + 30, 0.9, true, t);
    if (k > 0.02) {
      ctx.beginPath();
      ctx.arc(n.x, py, 20 + 26 * (1 - k), 0, TAU);
      ctx.strokeStyle = alpha(c.bad, k);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  } else if (n.flash > 0.02) {
    ctx.beginPath();
    ctx.arc(n.x, py, 12 + 30 * (1 - n.flash), 0, TAU);
    ctx.strokeStyle = alpha(c.warning, n.flash);
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  // the gap, with the signal crossing it when one gets through
  const gap = Math.max(24, n.geo.cleftY - py);
  for (let i = 0; i < 4; i++) {
    const yy = py + gap * (0.24 + i * 0.19);
    ctx.beginPath();
    ctx.arc(n.x - 44 + (i % 3) * 44, yy, 2.2, 0, TAU);
    ctx.fillStyle = alpha(c.labelMuted, 0.3);
    ctx.fill();
  }
  if (n.spark >= 0) {
    const u = n.spark / 0.5;
    for (let i = 0; i < 4; i++) {
      const yy = py + gap * (0.2 + ((i * 0.21 + u * 0.6) % 0.62));
      ctx.beginPath();
      ctx.arc(n.x, yy, 3.4 * (1 - u) + 1, 0, TAU);
      ctx.fillStyle = alpha(c.warning, 1 - u);
      ctx.fill();
    }
  }
}

/** A muscle fibre: two bands, striated, with a face. It only moves when one lands. */
export function drawMuscle(ctx, c, G, nerve, t) {
  const k = nerve.contract;
  const lit = nerve.arrived > 0;
  const col = lit ? mix(c.s4, c.bgSurface, 0.18) : mix(c.s4, c.bgSurface, 0.5);
  const w = (G.musX1 - G.musX0) * (1 - 0.05 * k);
  const x0 = nerve.x - w / 2;
  const gap = 15;
  const bh = ((G.musY1 - G.musY0) - gap) / 2 * (1 + 0.07 * k);
  const jig = k > 0.02 ? Math.sin(t * 24) * 2.2 * k : 0;
  for (let b = 0; b < 2; b++) {
    const y0 = G.musY0 + b * (bh + gap) + (b ? bh * 0.07 * k : 0);
    rr(ctx, x0, y0 + 4, w, bh, 10);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    rr(ctx, x0 + jig, y0, w, bh, 10);
    ctx.fillStyle = b ? darken(col, 0.1) : col;
    ctx.fill();
    ctx.save();
    rr(ctx, x0, y0, w, bh, 10);
    ctx.clip();
    for (let i = 0; i < 10; i++) {
      const sx = x0 + 14 + (i / 9) * (w - 28);
      ctx.beginPath();
      ctx.moveTo(sx, y0);
      ctx.lineTo(sx + 4, y0 + bh);
      ctx.strokeStyle = alpha(darken(col, 0.34), lit ? 0.6 : 0.45);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    rr(ctx, x0 + 12, y0 + 5, w - 24, bh * 0.24, 7);
    ctx.fillStyle = alpha(lighten(col, 0.55), 0.2 + 0.35 * k);
    ctx.fill();
    if (nerve.wave >= 0) {
      const u = nerve.wave / 1.1;
      const sx = x0 + w * u;
      ctx.beginPath();
      ctx.moveTo(sx - 30, y0);
      ctx.lineTo(sx, y0 + bh);
      ctx.strokeStyle = alpha(c.warning, 0.55 * (1 - u));
      ctx.lineWidth = 16;
      ctx.stroke();
    }
    ctx.restore();
  }
  // the face, so the muscle says what it is doing
  const fx = x0 + w * 0.2, fy = G.musY0 + (G.musY1 - G.musY0) / 2, fs = 26;
  const ink = darken(col, 0.72);
  const mood = nerve.muscleMood;
  for (const sg of [-1, 1]) {
    ellipse(ctx, fx + sg * fs * 0.5, fy - fs * 0.16, fs * 0.22, fs * 0.26);
    ctx.fillStyle = lighten(col, 0.72);
    ctx.fill();
    ellipse(ctx, fx + sg * fs * 0.5, fy - fs * 0.16, fs * 0.11, fs * 0.15);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'work') ctx.arc(fx, fy + fs * 0.42, fs * 0.3, 0.08 * Math.PI, 0.92 * Math.PI);
  else if (mood === 'slack') { ctx.moveTo(fx - fs * 0.32, fy + fs * 0.5); ctx.quadraticCurveTo(fx, fy + fs * 0.26, fx + fs * 0.32, fy + fs * 0.5); }
  else { ctx.moveTo(fx - fs * 0.24, fy + fs * 0.44); ctx.lineTo(fx + fs * 0.24, fy + fs * 0.44); }
  ctx.stroke();
  if (mood === 'slack' || mood === 'tired') {
    for (const sg of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(fx + sg * fs * 0.24, fy - fs * 0.62);
      ctx.lineTo(fx + sg * fs * 0.62, fy - fs * 0.48);
      ctx.stroke();
    }
  }
}

// -- The traffic loop, drawn as a circuit ---------------------------------------------------------

/**
 * The wall's traffic as one closed track: in through the left port to the
 * lysosome, across to the workshop, out through the right port, and back round
 * the outside. Whole, a bead runs the loop for ever. Cut at the out-leg, the
 * track greys, the bead stalls on the cut, and the cell starts losing wall.
 */
export const LOOP = {
  cx: 300, cy: 292, r: 126,
  outsideX: 66, rightX: 614, botY: 448,
  lysX: 250, lysY: 350, lysR: 25,
  shopX: 356, shopY: 368, shopS: 0.8,
  cutA: 0.72, cutB: 0.92,        // u along the leg from the workshop to the out port
  inLegA: IN_A, outLegA: OUT_A,
};

/** The two ports sit where the model's own legs already are, so the two pictures agree. */
export const IN_LEG = { x: LOOP.cx + Math.cos(IN_A) * LOOP.r, y: LOOP.cy + Math.sin(IN_A) * LOOP.r };
export const OUT_LEG = { x: LOOP.cx + Math.cos(OUT_A) * LOOP.r, y: LOOP.cy + Math.sin(OUT_A) * LOOP.r };

export const LOOP_LEG_IN = 'in';
export const LOOP_LEG_MID = 'mid';
export const LOOP_LEG_OUT = 'out';

export function loopTrack() {
  const L = LOOP;
  return [
    { x: L.outsideX, y: L.cy },
    { x: Math.round(IN_LEG.x), y: Math.round(IN_LEG.y) },
    { x: L.lysX, y: L.lysY },
    { x: L.shopX, y: L.shopY },
    { x: Math.round(OUT_LEG.x), y: Math.round(OUT_LEG.y) },
    { x: L.rightX, y: L.cy },
    { x: L.rightX, y: L.botY },
    { x: L.outsideX, y: L.botY },
  ];
}

/** The same track, cut open between the workshop and the out port. */
export function loopTrackCut() {
  const L = LOOP;
  const ax = L.shopX, ay = L.shopY, bx = OUT_LEG.x, by = OUT_LEG.y;
  const at = (u) => ({ x: ax + (bx - ax) * u, y: ay + (by - ay) * u });
  return [
    { x: L.outsideX, y: L.cy },
    { x: Math.round(IN_LEG.x), y: Math.round(IN_LEG.y) },
    { x: L.lysX, y: L.lysY },
    { x: at(L.cutA).x, y: at(L.cutA).y },
    { x: at(L.cutB).x, y: at(L.cutB).y },
    { x: bx, y: by },
    { x: L.rightX, y: L.cy },
    { x: L.rightX, y: L.botY },
    { x: L.outsideX, y: L.botY },
  ];
}

function polyLen(pts) {
  let n = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    n += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return n;
}

/** A point on the closed track, u from 0 to 1. */
/** The middle of the snip: the fusion step, the one place the toxin works. */
export function cutPoint() {
  const L = LOOP;
  const u = (L.cutA + L.cutB) / 2;
  return {
    x: L.shopX + (OUT_LEG.x - L.shopX) * u,
    y: L.shopY + (OUT_LEG.y - L.shopY) * u,
  };
}

export function loopPoint(pts, u) {
  const total = polyLen(pts);
  let want = ((u % 1) + 1) % 1 * total;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    if (want <= L) return { x: a.x + (b.x - a.x) * (want / L), y: a.y + (b.y - a.y) * (want / L) };
    want -= L;
  }
  return pts[0];
}

/** Which of the three legs a point on the track is on, for the chip it gets. */
export function loopLeg(pts, u) {
  const p = loopPoint(pts, u);
  if (p.x <= IN_LEG.x - 4) return LOOP_LEG_IN;
  if (p.x >= OUT_LEG.x - 4) return LOOP_LEG_OUT;
  return LOOP_LEG_MID;
}

/**
 * The loop on screen. o: { u, cut, t, cell, inVes, outVes, delivered }
 * u is the bead's position along the track; cut is true when the out-leg is the
 * one that has been snipped.
 */
/** Two quiet cells in the tissue behind, so the field has depth and not one hero. */
export function drawGhostCells(ctx, c, t, o = {}) {
  const s = o.s ?? 1;
  for (const g of [{ x: 92, y: 452, r: 36, ph: 0.4 }, { x: 612, y: 92, r: 30, ph: 1.9 }]) {
    const r = g.r * s;
    const bob = Math.sin(t * 0.7 + g.ph) * 4;
    ctx.beginPath();
    ctx.arc(g.x, g.y + bob + 3, r, 0, TAU);
    ctx.fillStyle = alpha(cytoCol(c), 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(g.x, g.y + bob, r, 0, TAU);
    ctx.fillStyle = alpha(cytoCol(c), 0.6);
    ctx.fill();
    drawBilayer(ctx, c, ringPts(g.x, g.y + bob, r), {
      closed: true, band: 9, pitch: 12, bead: 2.2, head: mix(c.s1, c.bgDeep, 0.35),
    });
    drawCellFace(ctx, c, g.x - r * 0.12, g.y + bob + r * 0.2, r * 0.34, 'full', t + g.ph);
  }
}

// -- The traffic loop, as a model ------------------------------------------------------------------

export const LOOP_STEPS = 9;        // the loop diagram runs nine steps, not the lesson's eighteen
export const LOOP_EVERY = 0.55;

/**
 * The wall's traffic as one closed circuit, for the explain scene's first beat.
 * Whole, a bead runs round it and the cell holds its size. Cut at the out-leg,
 * the track greys, the traffic stops, and the cell goes on losing wall with the
 * goods piling up inside. The traffic while the loop is whole is drawn from the
 * scene clock, not from here: a circuit that is only on screen at rest should
 * read as a diagram, and the model should not keep the loop awake for ever.
 */
export class TrafficLoop {
  constructor(o = {}) {
    this.cx = o.cx ?? LOOP.cx;
    this.cy = o.cy ?? LOOP.cy;
    this.r0 = o.r0 ?? LOOP.r;
    this.reset();
  }

  reset() {
    this.cut = false;
    this.n = 0;
    this.steps = LOOP_STEPS;
    this.phase = 'idle';
    this.phaseT = 0;
    this.ring = 0;
    this.bleed = 0;
    this.events = [];
    return this;
  }

  get R() { return this.r0 * Math.sqrt(Math.max(0.4, 1 - (this.n * VES_AREA) / CELL_AREA)); }
  get busy() { return this.phase !== 'idle'; }
  get wallUsed() { return (this.n * VES_AREA) / CELL_AREA; }
  get sizeUm() { return (2 * this.R) / PX_UM; }

  cutNow() {
    this.cut = true;
    this.phaseT = 0;
    this.events.push('cut');
  }

  wholeNow() {
    this.cut = false;
  }

  step(d) {
    if (!this.cut) return;
    this.bleed = Math.min(1, this.bleed + d * 2);
    // past its last step the diagram is at rest, and its clock stops with it
    if (this.n >= this.steps) { this.phase = 'idle'; this.phaseT = 0; return; }
    this.phaseT += d;
    if (this.phase === 'idle') {
      const wait = this.n === 0 ? 0.8 : Math.max(0.08, LOOP_EVERY - 0.44);
      if (this.n < this.steps && this.phaseT > wait) {
        this.phase = 'dip';
        this.phaseT = 0;
        this.n += 1;
        this.events.push('pinch');
      }
      return;
    }
    if (this.phaseT >= 0.44) { this.phase = 'idle'; this.phaseT = 0; }
  }

  /** Where the blocked goods queue up: three abreast, three deep, inside the out port. */
  pileSlot(k) {
    const L = LOOP;
    const a = L.outLegA;
    const d = this.R - 28 - Math.floor(k / 3) * 28;
    const across = (k % 3 - 1) * 0.27;
    return {
      x: L.cx + Math.cos(a + across) * d,
      y: L.cy + Math.sin(a + across) * d,
    };
  }

  draw(ctx, c, t, o = {}) {
    const L = LOOP;
    const pts = this.cut ? loopTrackCut() : loopTrack();
    const live = alpha(c.s5, 0.95);
    const dead = alpha(mix(c.stroke, c.bgDeep, 0.42), 0.95);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = this.cut ? dead : live;
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 9]);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // direction chevrons, so a still picture still reads as a circuit
    for (const u of [0.06, 0.3, 0.56, 0.82]) {
      const p = loopPoint(pts, u);
      const q = loopPoint(pts, u + 0.012);
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(a);
      ctx.strokeStyle = this.cut ? dead : live;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5, -6);
      ctx.lineTo(3, 0);
      ctx.lineTo(-5, 6);
      ctx.stroke();
      ctx.restore();
    }

    // the cell in the middle of its own loop
    const stub = {
      cx: L.cx, cy: L.cy, R: this.R,
      dent: this.phase === 'dip' ? { a: L.inLegA, d: 30 * easeInOut(Math.min(1, this.phaseT / 0.4)) } : null,
      bump: null,
    };
    drawCytoplasm(ctx, c, stub);
    drawLysosome(ctx, c, L.lysX, L.lysY, L.lysR, t, 0);
    drawWorkshop(ctx, c, L.shopX, L.shopY, L.shopS, t, 0);
    for (let k = 0; k < this.n; k++) {
      const s = this.pileSlot(k);
      drawCargo(ctx, c, s.x, s.y, 15, CARGO[k % CARGO.length].id, t);
    }
    drawCellFace(ctx, c, L.cx + 4, L.cy - this.R * 0.48, 30, this.n > 4 ? 'full' : 'hunt', t);
    drawBilayer(ctx, c, wallPath(stub), { closed: true, band: 16, pitch: 12.5, bead: 3.2 });

    // the cut, right where the slide says the toxin works
    const ca = cutPoint();
    const ang = Math.atan2(OUT_LEG.y - LOOP.shopY, OUT_LEG.x - LOOP.shopX);
    ctx.save();
    ctx.translate(ca.x, ca.y);
    ctx.rotate(ang);
    ctx.strokeStyle = this.cut ? c.bad : mix(c.stroke, c.bgDeep, 0.3);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(-4, 0);
    ctx.moveTo(4, 0);
    ctx.lineTo(15, 0);
    ctx.stroke();
    ctx.restore();
    if (this.cut) {
      const nx = -Math.sin(ang) * 26, ny = Math.cos(ang) * 26;
      drawSnips(ctx, c, ca.x + nx * 1.4, ca.y + ny * 1.4, 0.78, 1);
    }

    // the traffic, drawn from the clock while the loop is whole
    if (!this.cut) {
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.11 + i / 3) % 1;
        const p = loopPoint(pts, u);
        const back = p.x > L.cx + L.r * 0.5 || (p.x < L.cx - L.r * 0.5 && p.y > L.cy + L.r * 0.3);
        ctx.beginPath();
        ctx.arc(p.x, p.y + 2, 9, 0, TAU);
        ctx.fillStyle = darken(back ? protCol(c) : spentCol(c), 0.4);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, TAU);
        ctx.fillStyle = back ? protCol(c) : spentCol(c);
        ctx.fill();
        ellipse(ctx, p.x - 3, p.y - 3, 3.4, 2, -0.5);
        ctx.fillStyle = alpha(lighten(c.glass, 0.5), 0.4);
        ctx.fill();
      }
    } else {
      // with the loop stopped, the same beads sit still on the dead track
      for (let i = 0; i < 3; i++) {
        const p = loopPoint(pts, (i / 3 + 0.06) % 1);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 7, 0, TAU);
        ctx.fillStyle = alpha(mix(c.stroke, c.bgDeep, 0.4), 0.75);
        ctx.fill();
      }
    }
  }
}
