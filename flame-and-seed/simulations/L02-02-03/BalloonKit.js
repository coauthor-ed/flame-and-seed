/**
 * BalloonKit - the BalloonBuilder model's shared model and drawing, for the
 * lone-pair scenes of 02-02-03. Not a scene: nothing here extends a simulation.
 *
 * THE MODEL. Every group of electron clouds around a central atom is a point on a
 * sphere with a push. A shared pair pushes 1; a lone pair pushes Q_LONE, because
 * nothing is pulling it outward to another atom, so it is fatter and presses
 * harder. Every frame each group steps off the weighted mean of the others and is
 * put back on the sphere (a normalised repulsion descent, annealed so it comes to
 * rest). That one number is the whole of the lesson's chemistry:
 *
 *   Q_LONE = 1.17  ->  ammonia 106.7  (measured 106.7)
 *                       water   104.5  (measured 104.5)
 *                       methane 109.5  (exact tetrahedron, no lone pairs)
 *   lone pairs removed -> water 180 straight, ammonia 120 flat
 *
 * The groups start tied in a bunch (held) and spread apart when released, which is
 * the balloon picture this course has been building since 02-02-01. The spread is
 * time-lapsed: about 1.5 s on screen for something that is instant in life, which
 * the Lens card says out loud.
 */
import {
  mix, alpha, lighten, darken, font, rr, ellipse, pill, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import { atomCol } from '../shared/TugKit.js';

/** How much harder a lone pair pushes than a shared pair. One number, tuned once:
 *  it is a calibration, not a derivation, and it is set so that the two measured
 *  angles come out where they are measured. */
export const Q_LONE = 1.17;

/** The ideal tetrahedral angle. */
export const TETRA_DEG = 109.47;

/** Seconds the clouds take to spread, on screen. The Lens card says this is time-lapsed. */
export const SPREAD_S = 1.25;

const WOBBLE_AX = { x: 0.31, y: 0.87, z: 0.37 };

/** The three molecules this lesson builds (methane arrives on the last beat). */
export const MOLES = {
  ammonia: {
    id: 'ammonia', name: 'ammonia', formula: 'NH3', central: 'N', shape: 'pyramidal',
    groups: [{ k: 'shared', a: 'H' }, { k: 'shared', a: 'H' }, { k: 'shared', a: 'H' }, { k: 'lone' }],
    truth: '106.7', note: '3 shared, 1 lone',
  },
  water: {
    id: 'water', name: 'water', formula: 'H2O', central: 'O', shape: 'bent',
    groups: [{ k: 'shared', a: 'H' }, { k: 'shared', a: 'H' }, { k: 'lone' }, { k: 'lone' }],
    truth: '104.5', note: '2 shared, 2 lone',
  },
  methane: {
    id: 'methane', name: 'methane', formula: 'CH4', central: 'C', shape: 'tetrahedral',
    groups: [{ k: 'shared', a: 'H' }, { k: 'shared', a: 'H' }, { k: 'shared', a: 'H' }, { k: 'shared', a: 'H' }],
    truth: '109.5', note: '4 shared, no lone',
  },
};
export const MOLE_KEYS = ['ammonia', 'water', 'methane'];
export const MOLE_OPTS = MOLE_KEYS.map((k) => ({ value: k, label: MOLES[k].name }));

/** Outer electrons of the three central atoms this lesson counts. */
export const OUTER = { N: 5, O: 6, C: 4 };

// -- Vector helpers (plain objects; the model never touches the DOM) ---------

function norm(v) {
  const l = Math.hypot(v.x, v.y, v.z) || 1e-9;
  v.x /= l; v.y /= l; v.z /= l; return v;
}
function cross(a, b) {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}
function dot3(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
function deg(a, b) { return Math.acos(Math.max(-1, Math.min(1, dot3(a, b)))) * 180 / Math.PI; }

/** The post the tied groups lean towards: down, and a little towards you. */
const TIE_AXIS = norm({ x: 0.26, y: -0.86, z: 0.44 });
/** How far the tied groups lean: 0 is their own direction, 1 is all on the post. */
const TIE_LEAN = 0.40;

/**
 * Every group while it is still tied to the post. Each one leans most of the way
 * towards the post, so the four of them read as a countable bunch of balloons
 * rather than as a shape; releasing lets them spread to their own directions.
 */
function tied(rest) { return rest.map((v) => slerp(v, TIE_AXIS, TIE_LEAN)); }

/** A spread start for the descent: a tight bunch is a bad place to begin from. */
function spread(n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = i * 2.399963;
    out.push(norm({ x: r * Math.cos(a), y, z: r * Math.sin(a) }));
  }
  return out;
}

/** Slide a direction along the sphere from a to b, t in 0..1. */
function slerp(a, b, t) {
  const d = Math.max(-1, Math.min(1, dot3(a, b)));
  const th = Math.acos(d);
  if (th < 0.02) {                       // nearly the same point (or nearly opposite)
    return norm({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
  }
  const s = Math.sin(th);
  return norm({
    x: (Math.sin((1 - t) * th) / s) * a.x + (Math.sin(t * th) / s) * b.x,
    y: (Math.sin((1 - t) * th) / s) * a.y + (Math.sin(t * th) / s) * b.y,
    z: (Math.sin((1 - t) * th) / s) * a.z + (Math.sin(t * th) / s) * b.z,
  });
}

/** Turn a direction by ang radians about the axis at right angles to it. */
function turn(u, ax, ang) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const dp = u.x * ax.x + u.y * ax.y + u.z * ax.z;
  const cxv = cross(u, ax);
  return norm({
    x: u.x * c + cxv.x * s + ax.x * dp * (1 - c),
    y: u.y * c + cxv.y * s + ax.y * dp * (1 - c),
    z: u.z * c + cxv.z * s + ax.z * dp * (1 - c),
  });
}

/** One normalised repulsion step: every group moves off the weighted mean of the rest. */
function push(u, q, iters, eps) {
  const n = u.length;
  for (let it = 0; it < iters; it++) {
    const d = u.map(() => ({ x: 0, y: 0, z: 0 }));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let dx = u[i].x - u[j].x, dy = u[i].y - u[j].y, dz = u[i].z - u[j].z;
        const l = Math.hypot(dx, dy, dz) || 1e-9;
        const w = q[i] * q[j];
        dx /= l; dy /= l; dz /= l;
        d[i].x += w * dx; d[i].y += w * dy; d[i].z += w * dz;
        d[j].x -= w * dx; d[j].y -= w * dy; d[j].z -= w * dz;
      }
    }
    for (let i = 0; i < n; i++) {
      const l = Math.hypot(d[i].x, d[i].y, d[i].z) || 1;
      const s = eps / l;
      u[i].x += d[i].x * s; u[i].y += d[i].y * s; u[i].z += d[i].z * s;
      norm(u[i]);
    }
    // A fixed small step, many iterations: the descent converges on the shape and
    // stops, rather than being frozen half way by an annealed step.
  }
}

/** Run the model to its rest shape (the target the animation spreads towards). */
function solve(n, q) {
  const u = spread(n);
  push(u, q, 3000, 0.05);
  return u;
}

/**
 * The four ideal tetrahedron corners, turned to sit as close as they can to this
 * molecule's real four groups, so the guide frame reads as "these are the corners
 * of a tetrahedron" whatever the shape. Tried over all 24 ways of matching the
 * corners, the best of which wins.
 */
export function tetraGuide(u) {
  if (u.length < 4) return [];
  const raw = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(([x, y, z]) => norm({ x, y, z }));
  // The raw tetrahedron in its own orthonormal basis: a candidate turn is then
  // just "send this basis to that basis".
  const r1 = raw[0];
  const r2 = norm({
    x: raw[1].x - r1.x * dot3(r1, raw[1]),
    y: raw[1].y - r1.y * dot3(r1, raw[1]),
    z: raw[1].z - r1.z * dot3(r1, raw[1]),
  });
  const r3 = cross(r1, r2);
  const local = raw.map((v) => ({ x: dot3(v, r1), y: dot3(v, r2), z: dot3(v, r3) }));
  const perp = (e1, v) => norm({
    x: v.x - e1.x * dot3(e1, v),
    y: v.y - e1.y * dot3(e1, v),
    z: v.z - e1.z * dot3(e1, v),
  });
  // Six ways of standing the tetrahedron on three of the four real groups; the
  // best fit wins. Group 0 anchors the turn, group b fixes the second axis.
  let best = raw, bestCost = Infinity;
  for (let b = 1; b < 4; b++) {
    for (let c = 1; c < 4; c++) {
      if (c === b) continue;
      const rest2 = [1, 2, 3].filter((i) => i !== b && i !== c);
      for (const d of rest2) {
        const e1 = u[0];
        const e2 = perp(e1, u[b]);
        const e3 = cross(e1, e2);
        const cand = [null, null, null, null];
        cand[0] = e1;
        cand[b] = u[b];
        const idx = [0, 1, 2, 3].filter((i) => i !== 0 && i !== b);
        [c, d].forEach((src, k) => {
          const v = local[src];
          cand[idx[k]] = norm({
            x: e1.x * v.x + e2.x * v.y + e3.x * v.z,
            y: e1.y * v.x + e2.y * v.y + e3.y * v.z,
            z: e1.z * v.x + e2.z * v.y + e3.z * v.z,
          });
        });
        const cost = cand.reduce((s, v, i) => s + Math.hypot(v.x - u[i].x, v.y - u[i].y, v.z - u[i].z), 0);
        if (cost < bestCost) { bestCost = cost; best = cand; }
      }
    }
  }
  return best;
}

// -- Camera -----------------------------------------------------------------

const PITCH = 0.44;                       // looking a little down onto the sphere
const YAW_STEPS = 72;

/** 3D direction -> screen offset from the nucleus, plus depth (larger = nearer). */
export function project(v, yaw) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const X = v.x * cy + v.z * sy;
  const Z = -v.x * sy + v.z * cy;
  return { x: X, y: -(v.y * Math.cos(PITCH) - Z * Math.sin(PITCH)), d: Z };
}

/**
 * The yaw that draws this molecule best. A flat drawing cannot show every 3D
 * angle, so the view is chosen to keep the one the lesson measures looking like
 * what it measures (within a couple of degrees on screen), with the four clouds
 * kept far enough apart on screen that none of them overlap. The spin control
 * lets the learner look from another side.
 */
function bestYaw(u, rs) {
  const flat = (a, b) => Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y))) * 180 / Math.PI;
  const want = deg(u[0], u[1]);
  let best = 0.6, bestCost = Infinity;
  for (let i = 0; i < YAW_STEPS; i++) {
    const yaw = (i / YAW_STEPS) * Math.PI * 2;
    const p = u.map((v, k) => {
      const q = project(v, yaw);
      return { x: q.x * rs[k], y: q.y * rs[k] };
    });
    let minSep = Infinity;
    for (let a = 0; a < p.length; a++) {
      for (let b = a + 1; b < p.length; b++) minSep = Math.min(minSep, Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y));
    }
    const cost = Math.abs(flat(p[0], p[1]) - want) + 4 / Math.max(0.2, minSep);
    if (cost < bestCost) { bestCost = cost; best = yaw; }
  }
  return best;
}

// -- The model ----------------------------------------------------------------

/**
 * One molecule: its groups, its current directions, and its rest shape.
 * o: { lone: false } drops the lone pairs entirely: Kabir's switched-off world.
 * Reading:  cloud.angle    the measured angle in degrees, or -1 until it is settled
 *           cloud.done     true once the groups have stopped moving
 *           cloud.settledAt  the scene clock at that moment, or -1
 */
export class Cloud {
  constructor(key, o = {}) {
    const def = MOLES[key];
    this.def = def;
    this.key = key;
    this.lone = o.lone !== false;
    this.groups = def.groups.filter((g) => this.lone || g.k === 'shared');
    this.q = this.groups.map((g) => (g.k === 'lone' ? Q_LONE : 1));
    this.rest = solve(this.groups.length, this.q);
    this.guide = tetraGuide(this.rest);
    // How far out each group is drawn, so the view keeps the atoms off each other.
    this.reach = this.groups.map((g) => (g.k === 'lone' ? 1.0 : 1.1));
    this.yaw = bestYaw(this.rest, this.reach);
    this.held = true;
    this.done = false;
    this.settledAt = -1;
    this.spun = 0;
    this._u = tied(this.rest);
    this._from = this._u.map((v) => ({ ...v }));
    this._spreadT = 0;
    this._spinFrom = this.yaw;
    this._spinTo = this.yaw;
    this._spinT = 1;
    this.angleNow = deg(this._u[0], this._u[1]);
    this.angleRest = deg(this.rest[0], this.rest[1]);
  }

  get sharedCount() { return this.groups.filter((g) => g.k === 'shared').length; }
  get loneCount() { return this.groups.length - this.sharedCount; }
  get groupCount() { return this.groups.length; }
  get angle() { return this.done && !this.held ? this.angleNow : -1; }

  release() {
    if (this.held) {
      this.held = false;
      this.done = false;
      this.settledAt = -1;
      this._from = this._u.map((v) => ({ ...v }));
      this._spreadT = 0;
    }
  }

  retie() {
    this.held = true;
    this.done = false;
    this.settledAt = -1;
    this._spreadT = 0;
    this._u = tied(this.rest);
  }

  /** Spin the molecule to the next of two fixed views, so nothing ever jitters. */
  spin() {
    this._spinFrom = this._nowYaw();
    this._spinTo = this._spinFrom + (Math.PI / 2) * (this.spun % 2 === 0 ? 1 : -1);
    this._spinT = 0;
    this.spun++;
  }

  _nowYaw() {
    if (this._spinT >= 1) return this._spinTo;
    const e = this._spinT * this._spinT * (3 - 2 * this._spinT);
    return this._spinFrom + (this._spinTo - this._spinFrom) * e;
  }

  /**
   * Advance the model by d seconds. True while anything that matters still moves.
   * Held: the groups hang on the post. Released: they spread to the shape the
   * repulsion settles on, time-lapsed over SPREAD_S with a wobble that dies away.
   */
  advance(d, clock) {
    if (this._spinT < 1) {
      this._spinT = Math.min(1, this._spinT + d / 0.7);
      this.done = false;
    }
    if (this.done) return false;
    const n = this._u.length;
    if (this.held) {
      const k = Math.min(1, d * 7);
      const bunch = tied(this.rest);
      let near = 0;
      for (let i = 0; i < n; i++) {
        const want = bunch[i];
        this._u[i].x += (want.x - this._u[i].x) * k;
        this._u[i].y += (want.y - this._u[i].y) * k;
        this._u[i].z += (want.z - this._u[i].z) * k;
        norm(this._u[i]);
        near = Math.max(near, Math.hypot(this._u[i].x - want.x, this._u[i].y - want.y, this._u[i].z - want.z));
      }
      this.angleNow = deg(this._u[0], this._u[1]);
      if (near < 0.004) { this.done = true; this.settledAt = clock; return false; }
      return true;
    }
    this._spreadT = Math.min(1, this._spreadT + d / SPREAD_S);
    const e = this._spreadT * this._spreadT * (3 - 2 * this._spreadT);
    const amp = 0.05 * Math.exp(-(this._spreadT * SPREAD_S) / 0.3);
    for (let i = 0; i < n; i++) {
      this._u[i] = slerp(this._from[i], this.rest[i], e);
      if (amp > 0.0015) {
        const ax = cross(this._u[i], WOBBLE_AX);
        const l = Math.hypot(ax.x, ax.y, ax.z);
        if (l > 1e-6) this._u[i] = turn(this._u[i], { x: ax.x / l, y: ax.y / l, z: ax.z / l }, amp * Math.sin(clock * 15 + i * 2.1));
      }
    }
    this.angleNow = deg(this._u[0], this._u[1]);
    if (this._spreadT >= 1 && amp <= 0.0015) {
      this._u = this.rest.map((v) => ({ ...v }));
      this.angleNow = this.angleRest;
      this.done = true;
      this.settledAt = clock;
      return false;
    }
    return true;
  }

  /** Every group on screen, back to front. */
  layout(cx, cy, R) {
    const yaw = this._nowYaw();
    return this._u.map((v, i) => {
      const p = project(v, yaw);
      return {
        i, v, yaw,
        x: cx + p.x * R, y: cy + p.y * R,
        z: p.d,
        near: 0.5 + p.d * 0.28,
        g: this.groups[i],
      };
    }).sort((a, b) => a.z - b.z);
  }

  /** Where the first lone pair is on screen, for a chip with a leader to it. */
  loneAt(cx, cy, R) {
    return this.layout(cx, cy, R).find((p) => p.g.k === 'lone') ?? null;
  }
}

// -- Drawing -----------------------------------------------------------------

/** A terminal atom: a small round face. Hydrogen has been a little white face since Book I. */
export function drawTipAtom(ctx, c, x, y, r, sym, t, seed) {
  const col = atomCol(c, sym);
  ctx.beginPath();
  ctx.arc(x, y + r * 0.13, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.42);      // an edge, so a white atom reads on a pale wall
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.65);
  ctx.fill();
  const ink = darken(col, 0.72);
  const blink = Math.sin(t * 1.1 + seed) > 0.965 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.33, y - r * 0.04, r * 0.14, r * 0.19 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.34, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The central atom, with its element symbol on a plate of its own colour. */
export function drawCoreAtom(ctx, c, x, y, r, sym) {
  const col = atomCol(c, sym);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + r * 0.1, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.36, y - r * 0.42, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  // A plate of the atom's own colour behind the symbol: the text needs a container.
  const pw = Math.max(24, Math.min(30, r * 0.9));
  rr(ctx, x - pw / 2, y - pw / 2 + 1, pw, pw, pw / 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.fillStyle = darken(col, 0.85);
  ctx.font = font(c, 800, Math.round(r * 0.52), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sym, x, y + 2);
  ctx.restore();
}

/** Dashed wireframe through four directions: the corners of the tetrahedron. */
export function drawGuide(ctx, c, pts, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  for (let a = 0; a < pts.length; a++) {
    for (let b = a + 1; b < pts.length; b++) {
      ctx.moveTo(pts[a].x, pts[a].y);
      ctx.lineTo(pts[b].x, pts[b].y);
    }
  }
  ctx.stroke();
  ctx.setLineDash([]);
  for (const p of pts) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

/** The measured angle: an arc through 3D between the two atoms, drawn on a sphere. */
export function drawAngleArc(ctx, c, a, b, cx, cy, R, col, k = 1) {
  const pts = [];
  for (let i = 0; i <= 22; i++) {
    const u = i / 22;
    const v = norm({
      x: a.v.x + (b.v.x - a.v.x) * u,
      y: a.v.y + (b.v.y - a.v.y) * u,
      z: a.v.z + (b.v.z - a.v.z) * u,
    });
    pts.push(project(v, a.yaw));
  }
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(cx + p.x * R * k, cy + p.y * R * k) : ctx.moveTo(cx + p.x * R * k, cy + p.y * R * k)));
  ctx.stroke();
  // A tick on the bisector, so the arc reads as a measurement.
  const mid = norm({ x: a.v.x + b.v.x, y: a.v.y + b.v.y, z: a.v.z + b.v.z });
  const pm = project(mid, a.yaw);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx + pm.x * R * k * 0.88, cy + pm.y * R * k * 0.88);
  ctx.lineTo(cx + pm.x * R * k * 1.05, cy + pm.y * R * k * 1.05);
  ctx.stroke();
  ctx.restore();
  return { x: cx + pm.x * R * k * 1.12, y: cy + pm.y * R * k * 1.12 };
}

/**
 * One whole molecule. o: {
 *   R        bond length in px            tip   terminal atom radius
 *   showHidden  false hides the lone pairs
 *   fat      0..1, how fat the lone pairs are drawn
 *   arc      colour or null, arcText, arcPop
 *   guide    colour or null               stand  draw the post
 *   core     radius of the central atom
 * }
 */
export function drawMolecule(ctx, c, cloud, cx, cy, t, o = {}) {
  const R = o.R ?? 64;
  const tr = o.tip ?? 15;
  const pts = cloud.layout(cx, cy, R);
  const def = cloud.def;
  const sharedCol = o.sharedCol ?? c.s2;
  const loneCol = o.loneCol ?? c.s5;
  const cr = (o.core ?? 22) * (0.94 + 0.14 * (pts.length ? pts.reduce((a, p) => a + p.near, 0) / pts.length : 0.5));
  if (o.stand) drawStand(ctx, c, cx, R, { top: cy + R * 1.16 + 10, ...(typeof o.stand === 'object' ? o.stand : {}) });
  if (o.guide) {
    const yaw = pts[0] ? pts[0].yaw : cloud.yaw;
    drawGuide(ctx, c, cloud.guide.map((v) => {
      const p = project(v, yaw);
      return { x: cx + p.x * R, y: cy + p.y * R };
    }), o.guide);
  }
  for (const p of pts) {
    const dx = p.x - cx, dy = p.y - cy;
    const l = Math.hypot(dx, dy) || 1;
    const ux = dx / l, uy = dy / l;
    const lone = p.g.k === 'lone';
    if (lone && o.showHidden === false) continue;
    const scale = 0.88 + 0.24 * p.near;
    // A balloon on a string, from the edge of the middle atom outwards.
    const rIn = 0.46 * R;
    const rOut = R;
    const hw = (lone ? 0.37 * R * (1 + 0.22 * (o.fat ?? 1)) : 0.29 * R) * scale;
    const col = lone ? loneCol : sharedCol;
    const bx = cx + ux * rIn, by = cy + uy * rIn;
    const len = rOut - rIn;
    const bcx = cx + ux * (rIn + len * 0.54), bcy = cy + uy * (rIn + len * 0.54);
    const bl = len * 0.56;
    ctx.save();
    ctx.globalAlpha = 0.86 + 0.14 * p.near;
    ctx.strokeStyle = darken(col, 0.4);                       // the string
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + ux * cr * 0.9, cy + uy * cr * 0.9);
    ctx.lineTo(bcx, bcy);
    ctx.stroke();
    const rot = Math.atan2(uy, ux);
    ellipse(ctx, bcx + 3, bcy + 4, bl, hw, rot);              // cushion
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
    ellipse(ctx, bcx, bcy, bl, hw, rot);                      // the balloon
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();                                          // the knot it is tied by
    ctx.arc(bx, by, Math.max(3, hw * 0.22), 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ellipse(ctx, bcx - uy * hw * 0.4 - ux * bl * 0.2, bcy + ux * hw * 0.4 - uy * bl * 0.2,
      bl * 0.3, hw * 0.34, rot);                             // highlight
    ctx.fillStyle = alpha(lighten(col, 0.6), 0.55);
    ctx.fill();
    for (const s2 of [-1, 1]) {                              // the pair itself
      const ex = bcx - uy * hw * 0.34 * s2;
      const ey = bcy + ux * hw * 0.34 * s2;
      ctx.beginPath();
      ctx.arc(ex, ey, lone ? 4.2 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, lone ? 0.5 : 0.45);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex - 1, ey - 1, 1.3, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.75);
      ctx.fill();
    }
    ctx.restore();
    if (!lone) {
      drawTipAtom(ctx, c, p.x + ux * 0.1 * R, p.y + uy * 0.1 * R, tr * scale, p.g.a, t, p.i * 1.7);
    }
  }
  drawCoreAtom(ctx, c, cx, cy, cr, def.central);
  if (o.arc) {
    const two = pts.filter((p) => p.g.k !== 'lone');
    if (two.length >= 2) {
      // Two radii and an arc outside the balloons: a protractor over the model.
      ctx.save();
      ctx.strokeStyle = o.arc;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 5]);
      for (const p of two) {
        const dx = p.x - cx, dy = p.y - cy;
        const l = Math.hypot(dx, dy) || 1;
        ctx.beginPath();
        ctx.moveTo(cx + (dx / l) * cr * 1.2, cy + (dy / l) * cr * 1.2);
        ctx.lineTo(cx + (dx / l) * (R + tr + 4), cy + (dy / l) * (R + tr + 4));
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
      const at = drawAngleArc(ctx, c, two[0], two[1], cx, cy, R + tr + 4, o.arc, 1);
      if (o.arcText) {
        const pop = o.arcPop != null && o.arcPop >= 0 ? Math.max(0.86, outBackSize(o.arcPop / 0.35)) : 1;
        ctx.save();
        ctx.fillStyle = o.arc;
        ctx.font = font(c, 800, Math.max(15, Math.round(21 * pop)), true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(o.arcText, at.x, at.y);
        ctx.restore();
      }
    }
  }
  return pts;
}

/**
 * A tick or a cross on a coloured disc, drawn rather than typed: the display
 * font has no glyph for either, and a drawn one can be big enough to read.
 */
export function drawMark(ctx, c, x, y, r, ok) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(ok ? c.good : c.bad, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2.5, r * 0.28);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.42, y + r * 0.02);
    ctx.lineTo(x - r * 0.1, y + r * 0.36);
    ctx.lineTo(x + r * 0.44, y - r * 0.34);
  } else {
    ctx.moveTo(x - r * 0.34, y - r * 0.34);
    ctx.lineTo(x + r * 0.34, y + r * 0.34);
    ctx.moveTo(x + r * 0.34, y - r * 0.34);
    ctx.lineTo(x - r * 0.34, y + r * 0.34);
  }
  ctx.stroke();
  ctx.restore();
}

/** The post the molecule is mounted on: rod, base plate, all on the bench. */
export function drawStand(ctx, c, cx, R, o = {}) {
  const top = o.top ?? 232 + R * 0.95 + 12;
  const base = o.base ?? 378;
  const rod = mix(c.wood, c.bgSurface, 0.5);
  ctx.strokeStyle = rod;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, top);
  ctx.lineTo(cx, base - 6);
  ctx.stroke();
  ctx.strokeStyle = lighten(rod, 0.35);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - 1.6, top);
  ctx.lineTo(cx - 1.6, base - 6);
  ctx.stroke();
  rr(ctx, cx - 34, base + 3, 68, 15, 7);
  ctx.fillStyle = darken(rod, 0.35);
  ctx.fill();
  rr(ctx, cx - 34, base, 68, 15, 7);
  ctx.fillStyle = rod;
  ctx.fill();
}

/** The warm wall and the bench the stands are bolted to. */
export function drawBench(ctx, c, o = {}) {
  drawWall(ctx, c);
  drawShelf(ctx, c, o.x0 ?? 22, o.x1 ?? 388, o.y ?? 404);
}

/**
 * The reading card. o: {
 *   title, tag (a chip, top right), value (the big number, or null while the
 *   clouds are still tied), popAt (seconds since the number landed),
 *   note (one small muted line), chips: [{ text, bg }] chained along the foot
 * }
 * Every fillText sets its own textAlign: pill() leaves the context centred, and
 * the headless check has no save/restore to undo that.
 */
export function drawAngleCard(ctx, c, x, y, w, h, o) {
  drawCard(ctx, c, x, y, w, h);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.fillText(o.title, x + 16, y + 22);
  if (o.tag) pill(ctx, c, o.tag, x + w - 16, y + 22, { bg: o.tagBg ?? c.accent, size: 14, align: 'right' });
  if (o.value) {
    const pop = o.popAt != null && o.popAt >= 0 ? Math.max(0.84, outBackSize(o.popAt / 0.35)) : 1;
    ctx.textAlign = 'left';
    ctx.fillStyle = o.valueCol ?? c.label;
    ctx.font = font(c, 800, Math.max(20, Math.round(46 * pop)), true);
    ctx.fillText(o.value, x + 16, y + 70);
  } else {
    ctx.textAlign = 'left';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 18);
    ctx.fillText(o.waiting ?? 'not measured yet', x + 16, y + 70);
  }
  if (o.note) {
    ctx.textAlign = 'left';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(o.note, x + 18, y + 108);
  }
  let px = x + 16;
  for (const t of o.chips ?? []) {
    px += pill(ctx, c, t.text, px, y + h - 26, { bg: t.bg, size: 14, align: 'left' }).w + 8;
  }
}

/** Pop-in scale, for a number that has just landed (S18: pop by size, not by transform). */
export function outBackSize(u) {
  const s = 1.70158, v = Math.max(0, Math.min(1, u)) - 1;
  return 1 + (s + 1) * v * v * v + s * v * v;
}

/** A rounded box for text: the tool's contrast check needs an opaque container. */
export function drawPlate(ctx, c, x, y, w, h, col, o = {}) {
  rr(ctx, x, y + 3, w, h, o.r ?? 9);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  rr(ctx, x, y, w, h, o.r ?? 9);
  ctx.fillStyle = col;
  ctx.fill();
  if (o.ring) {
    ctx.strokeStyle = o.ring;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}
