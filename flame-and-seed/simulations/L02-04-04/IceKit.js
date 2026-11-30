/**
 * IceKit - the open-lattice model for L02-04-04 "Ice floats": one jar of water
 * that cools, locks into a cage of hydrogen bonds with holes in it, and the pond
 * that the ice either seals or leaves open. Not a scene: no class export.
 *
 * The model the whole folder shares:
 *   - one bent water molecule (H-O-H = 104.5 degrees) drawn as an oxygen with two
 *     hydrogens; covalent bonds solid, hydrogen bonds dotted;
 *   - the jar: a glass cylinder seen from a little above, holding a marked volume
 *     (the dashed circle). That mark is the "box" the slide counts in;
 *   - liquid: 48 molecules jostling inside the mark. Ice: the same 48 snap on to
 *     a wide open cage, 44 of them still inside the mark and 4 pushed out past it.
 *     44/48 = 0.917, the real ratio (ice 0.917 g/cm3, water 1.000);
 *   - the cage is drawn wider open than life (spacing 36 px liquid, 40 px ice,
 *     real growth about 3%) so the holes read at all. The Lens card says so;
 *   - a Pond, for the fish beats: a tank cross-section with an ice lid that
 *     floats (reality) or an ice floor that grows (Kabir's rule).
 *
 * Colours: theme tokens only, plus mix/lighten/darken/alpha on those.
 */
import {
  mix, alpha, lighten, darken, rr, ellipse, stadium, mulberry32, font, leader,
} from '../shared/StoryKit.js';

// -- Numbers (the scene's own model) ------------------------------------------

/** Molecules drawn inside the marked box, liquid and frozen.
 *  43/47 = 0.915, the real ice/water ratio (0.917) to within 0.2%. The two counts
 *  have to land on whole rings of the hexagonal packing, and 43 then 47 is the
 *  pair nearest the real ratio. */
export const N_LIQ = 47;
export const N_ICE = 43;
/** The real counts in one cubic centimetre, quoted on the Lens card. */
export const REAL_LIQ = 100;
export const REAL_ICE = 92;
/** H-O-H angle, degrees. */
export const BEND = 104.5;
/** Hydrogen bonds per molecule once frozen. */
export const BONDS = 4;
/** Where the four that will not fit are parked, as an angle on the mark. */
export const OUT_A0 = 0.30;
export const OUT_SPREAD = 0.72;
/** Melting point, and the temperature of densest water, in degrees C. */
export const T_MELT = 0;
export const T_DEEP = 4;
/** Ice and water, in grams per cubic centimetre. */
export const RHO_ICE = 0.917;
export const RHO_WATER = 1.0;
/** Fraction of a floating ice block that stays out of the water: 1 - 0.917. */
export const SHOWS = 0.083;

/** The jar, in the 680x520 design space. */
export const JAR = { cx: 258, cy: 246, r: 190 };
/** Centre-to-centre spacing, liquid and frozen. */
export const SP_LIQ = 36;
export const SP_ICE = 40;
/** Drawn scale of one molecule, liquid and frozen (the cage is drawn wide open). */
export const S_LIQ = 1.05;
export const S_ICE = 0.85;

// -- Colours ------------------------------------------------------------------

export const oCol = (c) => c.s6;                                  // oxygen
export const hCol = (c) => lighten(c.glass, 0.25);                // hydrogen
export const bondCol = (c) => mix(c.bgDeep, c.label, 0.5);        // the O-H grip
export const hbCol = (c) => c.s5;                                 // hydrogen bonds
export const waterCol = (c) => mix(c.bgSurface, c.water, 0.34);
export const iceCol = (c) => mix(c.glass, c.bgDeep, 0.26);
export const iceTopCol = (c) => mix(c.glass, c.bgDeep, 0.06);
export const glassCol = (c) => c.glass;

/** Thermal jitter speed at a temperature in C: slow and small near freezing. */
export function jiggleAt(tC) {
  return 8 + 26 * Math.min(1, Math.max(0, tC) / 20);
}


// -- The molecule -------------------------------------------------------------

const D_H = 12.2;      // oxygen-to-hydrogen centre distance at s = 1
const R_O = 7.4;       // oxygen radius at s = 1
const R_H = 4.2;       // hydrogen radius at s = 1
const HALF_BEND = (BEND / 2) * Math.PI / 180;

/** The two hydrogen positions relative to the oxygen, at s = 1. */
export function hOffsets() {
  return [
    [Math.cos(-Math.PI / 2 + HALF_BEND) * D_H, Math.sin(-Math.PI / 2 + HALF_BEND) * D_H],
    [Math.cos(-Math.PI / 2 - HALF_BEND) * D_H, Math.sin(-Math.PI / 2 - HALF_BEND) * D_H],
  ];
}

function atomDot(ctx, cx, cy, r, col) {
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.26, r * 1.04, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, cx - r * 0.33, cy - r * 0.36, r * 0.31, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}

/**
 * One bent water molecule: oxygen, two hydrogens, two solid covalent bonds.
 * o: { alpha, face (eyes and a mouth on the oxygen), dim }
 */
export function drawWaterMol(ctx, c, x, y, s, rot = 0, o = {}) {
  const oc = oCol(c);
  const hc = o.dim ? mix(hCol(c), c.bgDeep, 0.25) : hCol(c);
  const hs = hOffsets();
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.strokeStyle = o.dim ? mix(bondCol(c), c.bgDeep, 0.3) : bondCol(c);
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (const [hx, hy] of hs) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(hx, hy);
    ctx.stroke();
  }
  for (const [hx, hy] of hs) atomDot(ctx, hx, hy, R_H, hc);
  atomDot(ctx, 0, 0, R_O, oc);
  if (o.face) {
    for (const sg of [-1, 1]) {
      ellipse(ctx, sg * 3.1, -1.7, 2.0, 2.4);
      ctx.fillStyle = lighten(oc, 0.9);
      ctx.fill();
      ellipse(ctx, sg * 3.1 + 0.7, -1.3, 1.1, 1.3);
      ctx.fillStyle = darken(oc, 0.78);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 2.3, 2.5, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.strokeStyle = darken(oc, 0.72);
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/** A hydrogen bond: a dotted pull between two molecules, with a bead at each end. */
export function drawHB(ctx, c, x1, y1, x2, y2, o = {}) {
  const col = o.col ?? hbCol(c);
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.strokeStyle = col;
  ctx.lineWidth = o.w ?? 2;
  ctx.setLineDash([3, 5]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (o.dots !== false) {
    ctx.fillStyle = col;
    for (const [x, y] of [[x1, y1], [x2, y2]]) {
      ctx.beginPath();
      ctx.arc(x, y, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Four faint stubs showing where a molecule's four hydrogen bonds go. */
export function drawBondSites(ctx, c, x, y, s, rot = 0, o = {}) {
  const dirs = o.dirs ?? [-1.05, -0.35, 0.35, 1.05];
  const len = o.len ?? 30;
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.scale(s, s);
  for (const a of dirs) {
    drawHB(ctx, c, 0, 0, Math.sin(a) * len, -Math.cos(a) * len, { alpha: o.alpha ?? 0.95, w: 2.4 });
  }
  ctx.restore();
}

/** One big molecule for the close-up moments: bent shape, a face, four bond sites. */
export function drawMolCloseup(ctx, c, x, y, s, rot, o = {}) {
  drawBondSites(ctx, c, x, y, s, rot, { len: 34, alpha: o.bondAlpha ?? 1 });
  drawWaterMol(ctx, c, x, y, s, rot, { face: o.face !== false, alpha: o.alpha });
}

/**
 * The hexagonal ring: six molecules round one hole, each with two bonds along the
 * ring and two going off to the neighbouring rings - four bonds each, as the slide
 * says. The hole in the middle is the point of the drawing.
 */
export function drawHexRing(ctx, c, cx, cy, R, o = {}) {
  const s = o.s ?? 0.95;
  const a0 = o.a0 ?? -Math.PI / 2;
  const n = 6;
  const pt = (i) => [cx + Math.cos(a0 + (i * Math.PI * 2) / n) * R, cy + Math.sin(a0 + (i * Math.PI * 2) / n) * R];
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pt(i);
    const [bx, by] = pt((i + 1) % n);
    drawHB(ctx, c, ax, ay, bx, by, { alpha: o.alpha ?? 0.95, w: 2.4 });
  }
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pt(i);
    const [bx, by] = pt((i + 2) % n);
    drawHB(ctx, c, ax, ay, bx, by, { alpha: (o.alpha ?? 0.95) * 0.5, w: 2 });
    drawWaterMol(ctx, c, ax, ay, s, Math.atan2(ay - cy, ax - cx) + Math.PI / 2, { alpha: o.alpha });
  }
  return { pt };
}

/**
 * A hole in the cage: empty space, not an object. Drawn as a soft depression so
 * it can never be read as an air bubble caught in the ice.
 */
export function drawHole(ctx, c, x, y, r, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  if (o.found) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.bgDeep, 0.38);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r + 3, 0, Math.PI * 2);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // Unfound: a ring in the annotation colour, so it reads as a mark on the
    // picture and not as a bubble of air caught in the ice.
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.accent, 0.7);
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/** A short dashed bracket round the molecules that were pushed out past the mark. */
export function drawExcess(ctx, c, jar, o = {}) {
  const out = jar.ice.slice(N_ICE);
  const a0 = Math.atan2(out[0][1], out[0][0]);
  const a1 = Math.atan2(out[out.length - 1][1], out[out.length - 1][0]);
  const r = Math.hypot(out[0][0], out[0][1]) + 17;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.beginPath();
  ctx.arc(JAR.cx, JAR.cy, r, a0 - 0.16, a1 + 0.16);
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// -- Sites --------------------------------------------------------------------

/**
 * The frozen cage: a hexagonal packing of N_LIQ sites taken whole, and the marked
 * volume drawn between the 44th and 45th of them, so exactly N_ICE fit inside it
 * and the other four are the ones that did not fit. All jar-local, about (0, 0).
 */
function buildSites() {
  const R = JAR.r - 12, sp = SP_ICE, rowH = (sp * Math.sqrt(3)) / 2;
  const grid = [];
  const ni = Math.ceil(R / sp) + 2, nj = Math.ceil(R / rowH) + 2;
  for (let j = -nj; j <= nj; j++) {
    for (let i = -ni; i <= ni; i++) {
      const x = (i + (j & 1 ? 0.5 : 0)) * sp;
      const y = j * rowH;
      if (Math.hypot(x, y) <= R) grid.push([x, y]);
    }
  }
  grid.sort((a, b) => (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]));
  if (grid.length < N_ICE) throw new Error('IceKit: not enough cage sites for ' + N_ICE);
  const inner = grid.slice(0, N_ICE);
  const mark = Math.hypot(inner[N_ICE - 1][0], inner[N_ICE - 1][1]);
  // The four that will not fit: parked in a short arc just outside the marked box.
  const outer = [];
  for (let k = 0; k < N_LIQ - N_ICE; k++) {
    const a = OUT_A0 + (k * OUT_SPREAD) / (N_LIQ - N_ICE - 1);
    outer.push([Math.cos(a) * (mark + 26), Math.sin(a) * (mark + 26)]);
  }
  return { sites: [...inner, ...outer], mark };
}

/** The four nearest neighbours of every cage site, preferring the four diagonals. */
function cageNeighbours(pos) {
  const out = [];
  for (let i = 0; i < pos.length; i++) {
    if (i >= N_ICE) { out.push([]); continue; }   // the four outside carry no bonds
    const near = [];
    for (let j = 0; j < N_ICE; j++) {
      if (i === j) continue;
      const dx = pos[j][0] - pos[i][0], dy = pos[j][1] - pos[i][1];
      const d = Math.hypot(dx, dy);
      if (d > SP_ICE * 1.3) continue;
      near.push([j, d, Math.abs(dy) / Math.max(0.001, d)]);
    }
    near.sort((a, b) => (b[2] - a[2]) || (a[1] - b[1]) || (a[0] - b[0]));
    out.push(near.slice(0, BONDS).map((n) => n[0]));
  }
  return out;
}

/** Empty cells of the cage: the points furthest from every molecule, thinned out. */
function findHoles(pos, mark) {
  const cand = [];
  const step = SP_ICE * 0.28;
  for (let x = -mark; x <= mark; x += step) {
    for (let y = -mark; y <= mark; y += step) {
      if (x * x + y * y > mark * mark) continue;
      let best = 1e9;
      for (const p of pos) best = Math.min(best, Math.hypot(p[0] - x, p[1] - y));
      cand.push([x, y, best]);
    }
  }
  cand.sort((a, b) => b[2] - a[2]);
  const kept = [];
  for (const [x, y, d] of cand) {
    if (d < SP_ICE * 0.58) break;
    if (kept.some((k) => Math.hypot(k[0] - x, k[1] - y) < SP_ICE * 1.1)) continue;
    kept.push([x, y, d]);
    if (kept.length >= 6) break;
  }
  return kept.map(([x, y, d]) => ({ x, y, r: Math.max(9, Math.min(15, d * 0.62)) }));
}

export const COOL_S = 2.4;      // the scripted cooling, 20 C down to 0 C
export const FREEZE_S = 2.0;    // the snap into the cage
export const MELT_S = 1.5;      // the cage letting go
export const REWARM_S = 1.8;    // 0 C back to 20 C

// -- The jar ------------------------------------------------------------------

/**
 * One jar of water: 48 molecules that jostle when warm and lock into an open cage
 * of hydrogen bonds when they freeze, 44 of them still inside the marked volume.
 * Positions are jar-local; the drawn position rotates them by `spin`.
 */
export class WaterJar {
  constructor(seed = 11) { this.reset(seed); }

  reset(seed = 11) {
    const { sites, mark } = buildSites();
    const rnd = mulberry32(seed);
    this.seed = seed;
    this.mark = mark;
    this.ice = sites;
    this.liq = this.ice.map(([x, y], i) => {
      if (i < N_ICE) return [x * (SP_LIQ / SP_ICE), y * (SP_LIQ / SP_ICE)];
      const a = Math.atan2(y, x);
      return [Math.cos(a) * mark * 0.8, Math.sin(a) * mark * 0.8];
    });
    this.neigh = cageNeighbours(this.ice);
    this.holes = findHoles(this.ice, mark);
    this.found = new Set();
    this.tempC = 20;
    this.freeze = 0;
    this.mode = 'liquid';           // liquid | cooling | freezing | ice | melting | warming
    this.spin = 0;
    this.spinGoal = 0;
    this.spun = 0;
    this.phaseT = 0;
    this.zoom = -1;
    this.rnd = mulberry32(seed * 7 + 3);
    this.mols = this.liq.map((p, i) => ({
      lx: p[0], ly: p[1], vx: 0, vy: 0,
      rot: rnd() * Math.PI * 2, vr: (rnd() - 0.5) * 3,
      wob: rnd() * 6.3,
    }));
    this.bonds = new Array(N_LIQ).fill(0);
    this.bondT = 0;
  }

  get frozen() { return this.freeze >= 1; }
  get busy() {
    return this.mode !== 'liquid' && this.mode !== 'ice' || Math.abs(this.spin - this.spinGoal) > 0.002;
  }
  /** How many molecules sit inside the marked volume (48 when liquid, 44 when frozen). */
  get inMark() {
    const cs = Math.cos(this.spin), sn = Math.sin(this.spin);
    let n = 0;
    for (const m of this.mols) {
      const lx = m.lx * cs - m.ly * sn, ly = m.lx * sn + m.ly * cs;
      if (Math.hypot(lx, ly) <= this.mark) n++;
    }
    return n;
  }
  /** Screen position of a jar-local point. */
  place(x, y) {
    const cs = Math.cos(this.spin), sn = Math.sin(this.spin);
    return [JAR.cx + x * cs - y * sn, JAR.cy + x * sn + y * cs];
  }

  /** Jump straight to the frozen cage, for a beat that must read frozen when reached. */
  freezeNow() {
    this.freeze = 1;
    this.tempC = T_MELT;
    this.mode = 'ice';
    this.phaseT = 0;
    for (let i = 0; i < N_LIQ; i++) { this.mols[i].lx = this.ice[i][0]; this.mols[i].ly = this.ice[i][1]; }
  }

  cool() { if (this.mode === 'liquid' || this.mode === 'warming') { this.mode = 'cooling'; this.phaseT = 0; } }
  melt() { if (this.mode === 'ice' || this.mode === 'freezing') { this.mode = 'melting'; this.phaseT = 0; } }
  setSpin(rad) { this.spinGoal = rad; }
  spinBy(delta) { this.spinGoal += delta; }

  /** Freeze a tapped hole, or pick a tapped molecule. Returns what was hit. */
  tap(p) {
    const q = this.toLocal(p);
    if (Math.hypot(q.x, q.y) > JAR.r) return null;
    for (const m of this.mols) {
      if (Math.hypot(m.lx - q.x, m.ly - q.y) < 16) { this.zoom = -1; return { kind: 'mol' }; }
    }
    if (this.frozen) {
      for (let i = 0; i < this.holes.length; i++) {
        const h = this.holes[i];
        if (Math.hypot(h.x - q.x, h.y - q.y) < h.r + 13) {
          this.found.add(i);
          return { kind: 'hole', i, all: this.found.size >= Math.min(3, this.holes.length) };
        }
      }
    }
    this.zoom = -1;
    return null;
  }

  toLocal(p) {
    const dx = p.x - JAR.cx, dy = p.y - JAR.cy;
    const cs = Math.cos(-this.spin), sn = Math.sin(-this.spin);
    return { x: dx * cs - dy * sn, y: dx * sn + dy * cs };
  }

  step(d) {
    this.spun += Math.abs(this.spinGoal - this.spin);
    this.spin += (this.spinGoal - this.spin) * Math.min(1, d * 6);
    this.phaseT += d;
    if (this.mode === 'cooling') {
      this.tempC = Math.max(T_MELT, 20 - (20 * this.phaseT) / COOL_S);
      if (this.tempC <= T_MELT) { this.mode = 'freezing'; this.phaseT = 0; }
    } else if (this.mode === 'freezing') {
      this.freeze = Math.min(1, this.phaseT / FREEZE_S);
      if (this.freeze >= 1) this.mode = 'ice';
    } else if (this.mode === 'melting') {
      this.freeze = Math.max(0, 1 - this.phaseT / MELT_S);
      if (this.freeze <= 0) { this.mode = 'warming'; this.phaseT = 0; }
    } else if (this.mode === 'warming') {
      this.tempC = Math.min(20, this.tempC + (20 * d) / REWARM_S);
      if (this.tempC >= 20) { this.mode = 'liquid'; this.phaseT = 0; }
    }
    // Hydrogen bonds in a liquid: made and broken, and lasting longer as it cools.
    this.bondT -= d;
    if (this.bondT <= 0) {
      this.bondT = 0.2;
      const p = 0.22 + 0.5 * (1 - Math.min(1, Math.max(0, this.tempC) / 20));
      for (let i = 0; i < N_LIQ; i++) this.bonds[i] = this.rnd() < p ? 1 : 0;
    }
    // Molecules: tumbling when liquid, easing out to their cage sites as they freeze.
    const frozen = this.freeze >= 1;
    const heat = jiggleAt(this.tempC) * (frozen ? 0.1 : 1);
    for (let i = 0; i < N_LIQ; i++) {
      const m = this.mols[i];
      if (frozen) {
        m.lx += (this.ice[i][0] - m.lx) * Math.min(1, d * 3);
        m.ly += (this.ice[i][1] - m.ly) * Math.min(1, d * 3);
        m.rot += Math.sin(m.wob + this.spun * 0.4) * d * 0.3;
        continue;
      }
      m.vx += (this.rnd() - 0.5) * heat * d * 9;
      m.vy += (this.rnd() - 0.5) * heat * d * 9;
      m.vx *= 0.9; m.vy *= 0.9;
      const pull = 2.6 * this.freeze * this.freeze;
      const tx = this.liq[i][0] + (this.ice[i][0] - this.liq[i][0]) * this.freeze;
      const ty = this.liq[i][1] + (this.ice[i][1] - this.liq[i][1]) * this.freeze;
      m.vx += (tx - m.lx) * pull * d;
      m.vy += (ty - m.ly) * pull * d;
      m.lx += m.vx * d; m.ly += m.vy * d;
      const lim = this.mark - 10;
      const r = Math.hypot(m.lx, m.ly);
      if (r > lim) { m.lx *= lim / r; m.ly *= lim / r; m.vx *= -0.4; m.vy *= -0.4; }
      m.rot += m.vr * d * (0.4 + Math.max(0, this.tempC) / 20);
    }
  }
}

/** The glass jar: a cushion, a water body, a thick glass rim and one highlight arc. */
export function drawVessel(ctx, c, o = {}) {
  const { cx, cy, r } = JAR;
  ctx.save();
  ellipse(ctx, cx, cy + r * 0.94, r * 0.92, r * 0.16);
  ctx.fillStyle = alpha(c.bgDeep, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.glass, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = o.fill ?? waterCol(c);
  ctx.fill();
  if (o.ice) {
    // A few pale facets, so a frozen jar does not read as a flat grey disc.
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 7; i++) {
      const a = (i * 2.399) + 0.4;
      const d = r * (0.24 + 0.1 * ((i * 7) % 5));
      const fx = cx + Math.cos(a) * d, fy = cy + Math.sin(a) * d;
      const s2 = r * (0.15 + 0.05 * ((i * 3) % 4));
      ctx.beginPath();
      ctx.moveTo(fx, fy - s2);
      ctx.lineTo(fx + s2 * 0.9, fy + s2 * 0.6);
      ctx.lineTo(fx - s2 * 0.8, fy + s2 * 0.7);
      ctx.closePath();
      ctx.fillStyle = alpha(lighten(c.glass, 0.5), 0.1);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

/** The glass rim and its highlight, drawn over the contents. */
export function drawVesselRim(ctx, c) {
  const { cx, cy, r } = JAR;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.bgDeep, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 2, Math.PI * 0.78, Math.PI * 1.24);
  ctx.strokeStyle = lighten(c.glass, 0.55);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The marked volume: the dashed circle the slide counts molecules in. */
export function drawMark(ctx, c, jar, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.beginPath();
  ctx.arc(JAR.cx, JAR.cy, jar.mark, 0, Math.PI * 2);
  ctx.strokeStyle = o.col ?? c.accent;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 7]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/**
 * Everything inside the jar: the mark, the cage or the tumbling bonds, the
 * molecules, and the holes once frozen. o: { mark, bonds, holes, found, scale }.
 */
export function drawJarContents(ctx, c, jar, t, o = {}) {
  const { cx, cy, r } = JAR;
  const frozen = jar.freeze >= 1;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
  ctx.clip();
  if (o.mark) drawMark(ctx, c, jar);
  if (frozen && o.holes) {
    for (let i = 0; i < jar.holes.length; i++) {
      const h = jar.holes[i];
      const [hx, hy] = jar.place(h.x, h.y);
      if (Math.hypot(hx - cx, hy - cy) > r - 8) continue;
      const seen = jar.found.has(i);
      drawHole(ctx, c, hx, hy, h.r, { alpha: seen ? 1 : 0.7, found: seen });
    }
  }
  if (frozen && o.excess) drawExcess(ctx, c, jar, { alpha: 0.85 });
  const sc = o.scale ?? (frozen ? S_ICE : S_LIQ);
  // Hydrogen bonds: four permanent ones per molecule in the cage; in a liquid,
  // one short-lived pull per molecule, made and broken constantly.
  if (o.bonds !== false) {
    if (frozen) {
      ctx.globalAlpha = 0.62;
      for (let i = 0; i < N_LIQ; i++) {
        const [ax, ay] = jar.place(jar.mols[i].lx, jar.mols[i].ly);
        for (const j of jar.neigh[i]) {
          if (j < i) continue;
          const [bx, by] = jar.place(jar.mols[j].lx, jar.mols[j].ly);
          if (Math.abs(ax - bx) > r || Math.abs(ay - by) > r) continue;
          drawHB(ctx, c, ax, ay, bx, by, { alpha: 0.62, w: 2 });
        }
      }
      ctx.globalAlpha = 1;
    } else {
      const k = Math.min(1, jar.freeze);
      for (let i = 0; i < N_LIQ; i++) {
        if (!jar.bonds[i]) continue;
        const j = (i + 1 + (i % 3)) % N_LIQ;
        const [ax, ay] = jar.place(jar.mols[i].lx, jar.mols[i].ly);
        const [bx, by] = jar.place(jar.mols[j].lx, jar.mols[j].ly);
        drawHB(ctx, c, ax, ay, bx, by, { alpha: 0.5 + 0.35 * k, w: 2 });
      }
    }
  }
  for (let i = 0; i < N_LIQ; i++) {
    const m = jar.mols[i];
    const [x, y] = jar.place(m.lx, m.ly);
    drawWaterMol(ctx, c, x, y, sc, m.rot, { dim: false });
  }
  ctx.restore();
}

// -- The pond -----------------------------------------------------------------

export const POND = { x0: 84, y0: 140, x1: 596, y1: 392 };
export const POND_S = 18;          // four months on screen in 18 s, so about 585000x (the Lens says so)
export const LID_PX = 26;          // how thick the floating lid gets
export const FISH_N = 3;

/** A fish with a face: happy in liquid water, x-eyed and pale once frozen in. */
export function drawFish(ctx, c, x, y, s, mood, t, o = {}) {
  const dir = o.dir ?? 1;
  const col = mood === 'frozen' ? mix(c.s8, c.glass, 0.66) : c.s8;
  const ph = o.ph ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  ctx.beginPath();
  ctx.moveTo(-8, 0); ctx.lineTo(-19, -9); ctx.lineTo(-16, 0); ctx.lineTo(-19, 9);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-2, -6); ctx.lineTo(3, -14); ctx.lineTo(8, -5);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.22);
  ctx.fill();
  ellipse(ctx, 0, 2, 12, 7.6);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  ellipse(ctx, 0, 0, 12, 7.6);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -2, -3.2, 6.4, 2.2, -0.22);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  for (const sg of [-1, 1]) {
    if (mood === 'frozen') {
      ctx.strokeStyle = darken(col, 0.65);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(2 + sg * 2.6, -3.4); ctx.lineTo(2 + sg * 6.2, 0.6);
      ctx.moveTo(2 + sg * 6.2, -3.4); ctx.lineTo(2 + sg * 2.6, 0.6);
      ctx.stroke();
    } else {
      const blink = Math.sin(t * 1.25 + ph * 3) > 0.965 ? 0.2 : 1;
      ellipse(ctx, 2.6 + sg * 3, -2.4, 2.4, 2.6 * blink);
      ctx.fillStyle = lighten(col, 0.9);
      ctx.fill();
      ellipse(ctx, 3.2 + sg * 3, -2.2, 1.3, 1.5 * blink);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === 'frozen') {
    ctx.moveTo(8, 3);
    ctx.quadraticCurveTo(10, 1.4, 12, 3);
    ctx.quadraticCurveTo(14, 4.6, 16, 3);
  } else {
    ctx.arc(9, 2.2, 2.4, 0.1 * Math.PI, 0.7 * Math.PI);
  }
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/**
 * The pond in cross-section. rule 'open' is reality: the surface freezes into a
 * lid that floats and the water below holds at 4 C. rule 'tight' is Kabir's: the
 * first ice sinks, the pond fills from the bottom, and the fish are frozen in.
 */
export class Pond {
  constructor(rule = 'open') { this.reset(rule); }

  reset(rule = 'open') {
    this.rule = rule;
    this.u = 0;
    this.running = false;
    this.lid = 0;
    this.floor = 0;
    this.slabT = 0;
    this.nextSlab = 0;
    this.slabs = [];
    this.frost = 0;
    this.snow = 0;
    this.dead = false;             // latched once the pond is solid: the fish do not come back
    this.log = [];
    this.marked = new Set();
    this.rnd = mulberry32(29);
    this.fishPh = [0, 1.7, 3.4];
    this.t = 0;
  }

  get busy() { return this.running; }
  get depth() { return POND.y1 - POND.y0; }
  get waterTop() { return POND.y0 + this.lid; }
  get waterBot() { return POND.y1 - this.floor; }
  /** Temperature of the liquid water, degrees C. */
  get deepT() { return this.rule === 'open' ? T_DEEP : T_MELT; }
  /** The chip that names what the arc has just shown. */
  get last() { return this.log.length ? this.log[this.log.length - 1] : null; }

  start() { this.running = true; }

  /** The events each rule reaches, as fractions of the arc. */
  marks() {
    return this.rule === 'open'
      ? [[0.12, 'a lid forms on top'], [0.32, 'below it: 4 \u00b0C'], [0.68, 'spring: the lid goes'], [0.95, 'open water again']]
      : [[0.10, 'the first ice sinks'], [0.30, 'ice from the bottom up'], [0.52, 'solid to the top'], [0.72, 'spring: the floor goes'], [0.96, 'and next winter it kills again']];
  }

  step(d) {
    this.t += d;
    if (!this.running) return;
    this.u = Math.min(1, this.u + d / POND_S);
    const u = this.u, dep = this.depth;
    if (this.rule === 'open') {
      this.lid = u < 0.10 ? 0 : u < 0.26 ? LID_PX * ((u - 0.10) / 0.16) : u < 0.60 ? LID_PX : LID_PX * Math.max(0, 1 - (u - 0.60) / 0.20);
      this.floor = 0;
      this.frost = 0;
      this.snow = u > 0.08 && u < 0.64 ? Math.min(1, (u - 0.08) / 0.10) * Math.min(1, (0.64 - u) / 0.12) : 0;
    } else {
      // Kabir's world has no lid, so the floor ice is never insulated by trapped
      // air: it freezes the pond from the bottom and kills the fish, then the warm
      // surface water goes through all of it in spring and the next winter starts
      // over. Nothing is carried over from one year to the next.
      const build = Math.max(0, Math.min(1, (u - 0.08) / 0.36));
      const melt = u < 0.62 ? 0 : Math.min(1, (u - 0.62) / 0.18);
      const again = u < 0.84 ? 0 : Math.min(1, (u - 0.84) / 0.16);
      const p = Math.min(1, build * (1 - melt) + again);
      this.floor = dep * p;
      this.lid = 0;
      this.frost = Math.max(0, Math.min(1, (p - 0.55) / 0.22));
      if (p >= 1) this.dead = true;
      const snowAt = (a, b) => (u > a && u < b ? Math.max(0, Math.min(1, (u - a) / 0.1, (b - u) / 0.12)) : 0);
      this.snow = Math.max(snowAt(0.05, 0.72), snowAt(0.86, 1.0));
      if (u < 0.45) {
        this.slabT += d;
        const want = Math.floor(p * 26);
        if (this.slabT > 0.42 && want > this.nextSlab) {
          this.slabT = 0;
          this.nextSlab = want;
          this.slabs.push({ x: POND.x0 + 30 + this.rnd() * (dep > 0 ? POND.x1 - POND.x0 - 60 : 0), y: POND.y0 + 4, vy: 0, r: 13 + this.rnd() * 5 });
        }
      }
    }
    for (const s of this.slabs) s.vy += 300 * d;
    for (const s of this.slabs) s.y += s.vy * d;
    this.slabs = this.slabs.filter((s) => s.y < POND.y1 - this.floor - 4);
    for (const [at, text] of this.marks()) {
      if (u >= at && !this.marked.has(text)) { this.marked.add(text); this.log.push({ at: u, text }); }
    }
    if (this.u >= 1) this.running = false;
  }

  /** Where fish i is right now, and whether it is frozen. */
  fishPos(i, out = {}) {
    const top = POND.y0 + this.lid + 24;
    const bot = Math.max(top + 30, POND.y1 - this.floor - 24);
    const ph = this.fishPh[i];
    const w = POND.x1 - POND.x0 - 90;
    const u = ((this.t * (13 + i * 4) + ph * 60) % (w * 2)) / w;
    const band = bot - top;
    out.x = POND.x0 + 45 + (u < 1 ? u : 2 - u) * w;
    out.dir = u < 1 ? 1 : -1;
    // Spread the three down the water column, so a shrinking pond squeezes them
    // together without stacking them on the same pixel.
    out.y = top + band * (0.18 + 0.32 * i) + Math.sin(this.t * 0.7 + ph) * Math.min(6, band * 0.1);
    out.mood = this.dead || this.frost > 0.6 ? 'frozen' : this.frost > 0.2 ? 'worried' : 'happy';
    return out;
  }

  draw(ctx, c, t) {
    const { x0, y0, x1, y1 } = POND;
    const w = x1 - x0, h = y1 - y0;
    const wt = this.waterTop, wb = this.waterBot;
    const earth = mix(c.bgSurface, c.wood, 0.34);
    ctx.save();
    // The ground the pond is dug into: soil across the top, mud on the floor.
    rr(ctx, x0 - 14, y0 - 34, w + 28, h + 34, 10);
    ctx.fillStyle = earth;
    ctx.fill();
    rr(ctx, x0 - 14, y0 - 34, w + 28, 34, 10);
    ctx.fillStyle = mix(c.bgSurface, c.mold, 0.22);
    ctx.fill();
    rr(ctx, x0 - 14, y1 - 4, w + 28, 32, 10);
    ctx.fillStyle = darken(c.wood, 0.45);
    ctx.fill();
    // Grass along the top of the bank, snow on it in winter.
    for (let i = 0; i < 26; i++) {
      const gx = x0 - 8 + i * ((w + 16) / 25);
      ctx.beginPath();
      ctx.moveTo(gx, y0 - 30);
      ctx.quadraticCurveTo(gx + 3, y0 - 40, gx - 2, y0 - 46 - (i % 3) * 3);
      ctx.strokeStyle = darken(c.mold, 0.3);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    if (this.snow > 0.02) {
      ctx.globalAlpha = this.snow;
      rr(ctx, x0 - 14, y0 - 40, w + 28, 12, 6);
      ctx.fillStyle = mix(c.bgSurface, c.label, 0.74);
      ctx.fill();
      ctx.globalAlpha = 1;
      for (let i = 0; i < 10; i++) {
        const fx = x0 + 6 + i * ((w - 12) / 9);
        const fy = y0 - 44 - ((i * 41) % 16);
        ctx.beginPath();
        ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.bgSurface, c.label, 0.72);
        ctx.fill();
      }
    }
    // The liquid.
    rr(ctx, x0, wt, w, Math.max(0, wb - wt), 8);
    ctx.fillStyle = waterCol(c);
    ctx.fill();
    if (this.rule === 'tight') {
      for (const s of this.slabs) {
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.r, s.r * 0.6, 0, 0, Math.PI * 2);
        ctx.fillStyle = iceCol(c);
        ctx.fill();
        ctx.strokeStyle = alpha(lighten(c.glass, 0.3), 0.6);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    // Ice: a lid from the top in reality, a floor from the bottom in Kabir's world.
    if (this.lid > 1) {
      rr(ctx, x0, y0, w, this.lid, 8);
      ctx.fillStyle = iceCol(c);
      ctx.fill();
      rr(ctx, x0 + 3, y0 + 2, w - 6, 5, 2);
      ctx.fillStyle = iceTopCol(c);
      ctx.fill();
    }
    if (this.floor > 1) {
      rr(ctx, x0, y1 - this.floor, w, this.floor, 8);
      ctx.fillStyle = iceCol(c);
      ctx.fill();
      rr(ctx, x0 + 3, y1 - this.floor - 5, w - 6, 5, 2);
      ctx.fillStyle = iceTopCol(c);
      ctx.fill();
    }
    // A few drifting molecules, so the water is never an empty blue box.
    if (wb - wt > 46) {
      for (let i = 0; i < 20; i++) {
        const ph = i * 2.39;
        const mx = x0 + 20 + ((i * 97 + t * (7 + (i % 5))) % (w - 40));
        const my = wt + 18 + ((i * 53) % Math.max(1, wb - wt - 32)) + Math.sin(t * 0.8 + ph) * 5;
        drawWaterMol(ctx, c, mx, my, 0.52, ph + t * 0.3, { alpha: 0.8 });
      }
    }
    // The fish.
    const fp = {};
    for (let i = 0; i < FISH_N; i++) {
      this.fishPos(i, fp);
      drawFish(ctx, c, fp.x, fp.y, 0.9, fp.mood, t, { dir: fp.dir, ph: this.fishPh[i] });
    }
    // Glass: two walls, a waterline and one highlight.
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(x0, y1);
    ctx.moveTo(x1, y0); ctx.lineTo(x1, y1);
    ctx.strokeStyle = c.glass;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x0 + 7, y0 + 8); ctx.lineTo(x0 + 7, y1 - 8);
    ctx.strokeStyle = lighten(c.glass, 0.5);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x0, wt); ctx.lineTo(x1, wt);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.3), 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

// -- Small demonstrations used by the explain and what-if scenes ----------------

/** A block of ice in a beaker: `show` is the fraction of it that stays above water. */
export function drawFloatBlock(ctx, c, box, show, o = {}) {
  const { x0, y0, x1, y1 } = box;
  const w = x1 - x0, h = y1 - y0;
  const waterH = h * (o.fill ?? 0.74);
  const line = y1 - waterH;
  ctx.save();
  rr(ctx, x0, y0, w, h, 10);
  ctx.fillStyle = alpha(c.bgSurface, 0.9);
  ctx.fill();
  rr(ctx, x0, line, w, waterH, 10);
  ctx.fillStyle = waterCol(c);
  ctx.fill();
  const bw = w * 0.56, bh = h * 0.3;
  const bx = x0 + (w - bw) / 2, by = line - bh * show;
  rr(ctx, bx + 3, by + 4, bw, bh, 7);
  ctx.fillStyle = darken(iceCol(c), 0.35);
  ctx.fill();
  rr(ctx, bx, by, bw, bh, 7);
  ctx.fillStyle = iceCol(c);
  ctx.fill();
  rr(ctx, bx + 4, by + 3, bw - 8, bh * 0.34, 5);
  ctx.fillStyle = iceTopCol(c);
  ctx.fill();
  if (o.face !== false) {
    for (const sg of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(bx + bw / 2 + sg * bw * 0.13, by + bh * 0.58, bw * 0.045, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.label, 0.2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(bx + bw / 2, by + bh * 0.72, bw * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = mix(c.bgDeep, c.label, 0.2);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x0 + 2, line);
  ctx.lineTo(x1 - 2, line);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.35), 0.75);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  rr(ctx, x0, y0, w, h, 10);
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + 8, y0 + 10);
  ctx.lineTo(x0 + 8, y1 - 10);
  ctx.strokeStyle = lighten(c.glass, 0.5);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  return { line, bx, by, bw, bh };
}

/**
 * A beaker with one solid in it. `show` is how much of the solid stands above the
 * liquid: 0 has sunk, 0.6 is a lid riding on top.
 */
export function drawSinkBeaker(ctx, c, box, col, show, o = {}) {
  const { x0, y0, x1, y1 } = box;
  const w = x1 - x0, h = y1 - y0;
  const line = y0 + h * 0.34;
  ctx.save();
  rr(ctx, x0, y0, w, h, 9);
  ctx.fillStyle = alpha(c.bgSurface, 0.9);
  ctx.fill();
  rr(ctx, x0, line, w, y1 - line, 9);
  ctx.fillStyle = o.liquid ?? waterCol(c);
  ctx.fill();
  const s = Math.min(w, h) * 0.34;
  const bx = x0 + (w - s) / 2;
  const by = Math.min(line - s * show, y1 - s - 6);
  rr(ctx, bx + 3, by + 4, s, s, 7);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, bx, by, s, s, 7);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, bx + 4, by + 3, s - 8, s * 0.3, 4);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  const ink = darken(col, 0.7);
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    if (show > 0.3) ctx.arc(bx + s / 2 + sg * s * 0.17, by + s * 0.56, s * 0.05, 0, Math.PI * 2);
    else { ctx.moveTo(bx + s / 2 + sg * s * 0.11, by + s * 0.52); ctx.lineTo(bx + s / 2 + sg * s * 0.23, by + s * 0.62); }
    ctx.fillStyle = show > 0.3 ? ink : 'transparent';
    if (show > 0.3) ctx.fill(); else { ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.stroke(); }
  }
  ctx.beginPath();
  if (show > 0.3) ctx.arc(bx + s / 2, by + s * 0.7, s * 0.08, 0.15 * Math.PI, 0.85 * Math.PI);
  else ctx.moveTo(bx + s / 2 - s * 0.12, by + s * 0.72);
  if (show <= 0.3) ctx.lineTo(bx + s / 2 + s * 0.12, by + s * 0.72);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + 2, line);
  ctx.lineTo(x1 - 2, line);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.35), 0.7);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  rr(ctx, x0, y0, w, h, 9);
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  return { line };
}

/** Six molecules in a dashed circle: clustered (liquid) or spread into a ring (ice). */
export function drawSpaceCompare(ctx, c, box, spread, t, o = {}) {
  const { cx, cy, r } = box;
  const n = 6;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 7]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.46, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.accent, 0.55);
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / n + (o.turn ?? 0);
    const rr2 = r * (0.46 + 0.5 * spread);
    const x = cx + Math.cos(a) * rr2, y = cy + Math.sin(a) * rr2;
    const ang = spread > 0.5 ? a + Math.PI / 2 : t * 0.5 + i;
    if (spread > 0.3) {
      const b = -Math.PI / 2 + ((i + 1) * Math.PI * 2) / n + (o.turn ?? 0);
      const brr = r * (0.46 + 0.5 * spread);
      drawHB(ctx, c, x, y, cx + Math.cos(b) * brr, cy + Math.sin(b) * brr, { alpha: 0.8, w: 2 });
    }
    drawWaterMol(ctx, c, x, y, 0.95, ang, { face: o.face !== false });
  }
  ctx.restore();
}
