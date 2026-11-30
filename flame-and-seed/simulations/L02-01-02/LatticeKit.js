/**
 * LatticeKit - the rock-salt lattice of lesson II.1: the ion pair (sodium and
 * chloride), the board the learner grows a layer on, the block five layers make,
 * the shift of one whole plane, and the lesson's props (a saucer of salt cubes,
 * a hammer, a shift lever, a copper sheet). Not a scene: nothing here extends
 * StoryScene. Reuses StoryKit for the look, TugKit for the atom colours (so
 * sodium is the same violet and chlorine the same emerald as in the Tug-of-War)
 * and HillKit for the log card and the thermometer.
 *
 * Model: a cubic checkerboard of two ions. Every site takes one sign, and the
 * signs alternate on all three axes, so each ion has six neighbours of the
 * opposite kind. Ions are drawn as small characters, so "a sodium next to a
 * sodium" can wince and "a sodium next to a chloride" can grin.
 */
import {
  mix, alpha, lighten, darken, font, rr, ellipse, pill, outBack,
} from '../shared/StoryKit.js';
import { atomCol } from '../shared/TugKit.js';
import { drawRunLog, drawThermo } from '../shared/HillKit.js';

const TAU = Math.PI * 2;

// -- The two ions -------------------------------------------------------------

/**
 * The two ions of rock salt. Radii follow the real ionic radii, sodium about
 * 0.6x the size of chloride, and the colours are TugKit's Na violet and Cl
 * emerald so the same two characters turn up wherever the course meets them.
 */
export const IONS = {
  na: { sym: 'Na', sign: 1, name: 'sodium', r: 12, atom: 'Na' },
  cl: { sym: 'Cl', sign: -1, name: 'chloride', r: 17, atom: 'Cl' },
};
export const ION_LIST = ['na', 'cl'];

export function ionCol(c, kind) { return atomCol(c, IONS[kind].atom); }
export function ionR(kind) { return IONS[kind].r; }
/** The text of a charge, for chips. */
export function chargeText(kind) { return IONS[kind].sign > 0 ? 'Na+' : 'Cl\u2212'; }

// -- The board's geometry -----------------------------------------------------

/** Sockets each way in one layer: 25, the square the slide names. */
export const GRID = 5;
/** Layers in the finished cube. */
export const LAYERS = 5;
export const SP = 37;        // px between neighbouring ion centres
export const TILT = 0.6;     // how far a row back is drawn up the screen
export const LIFT = 32;      // px one layer up
export const STEP_X = 11;    // px one layer shifts right, so the layers stair-step out
export const ORIGIN = { x: 300, y: 370 };
/** The six neighbours of a cell. */
export const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
/** The two signs, as a word each, for the shift scene. */
export const SIGN_WORD = { 1: 'sodium', '-1': 'chloride' };

function smooth(u) { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); }

// -- The block: a cubic checkerboard -------------------------------------------

/**
 * A block of the NaCl checkerboard nx x ny x nz, drawn in an oblique projection
 * that can be yawed so the learner can turn it. o: { ox, oy, sp, tilt, lift,
 * stepX, parity, filled }.
 */
export class Block {
  constructor(nx, ny, nz, o = {}) {
    this.nx = nx; this.ny = ny; this.nz = nz;
    this.ox = o.ox ?? ORIGIN.x; this.oy = o.oy ?? ORIGIN.y;
    this.sp = o.sp ?? SP; this.tilt = o.tilt ?? TILT;
    this.lift = o.lift ?? LIFT; this.stepX = o.stepX ?? STEP_X;
    this.parity = o.parity ?? 0;
    this.cells = new Int8Array(nx * ny * nz);
    this.focus = null;            // the cell the scene is talking about
    if (o.filled) this.fillAll();
  }

  key(x, y, z) { return (z * this.ny + y) * this.nx + x; }
  at(x, y, z) { return x < 0 || y < 0 || z < 0 || x >= this.nx || y >= this.ny || z >= this.nz ? 0 : this.cells[this.key(x, y, z)]; }
  put(x, y, z, s) { this.cells[this.key(x, y, z)] = s; }
  inside(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.nx && y < this.ny && z < this.nz; }
  /** The only sign this site can take in a checkerboard. */
  signAt(x, y, z) { return (x + y + z) % 2 === this.parity ? 1 : -1; }
  fillAll() { for (let z = 0; z < this.nz; z++) for (let y = 0; y < this.ny; y++) for (let x = 0; x < this.nx; x++) this.put(x, y, z, this.signAt(x, y, z)); }

  /** Where a cell lands on the 680x520 design space. */
  project(x, y, z, yaw = 0) {
    const X = (x - (this.nx - 1) / 2) * this.sp + z * this.stepX;
    const Z = (y - (this.ny - 1) / 2) * this.sp;
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const xr = X * cs + Z * sn;
    const zr = -X * sn + Z * cs;
    return { x: this.ox + xr, y: this.oy - z * this.lift - zr * this.tilt, zr };
  }

  /** Filled cells with their screen points, deepest first, so the block paints correctly. */
  order(yaw = 0, o = {}) {
    const out = [];
    for (let z = 0; z < this.nz; z++) {
      if (o.onlyZ != null && z !== o.onlyZ) continue;
      for (let y = 0; y < this.ny; y++) {
        for (let x = 0; x < this.nx; x++) {
          const s = this.at(x, y, z);
          if (!s) continue;
          const p = this.project(x, y, z, yaw);
          if (o.dx || o.dy) { p.x += o.dx || 0; p.y += o.dy || 0; }
          out.push({ x, y, z, sign: s, sx: p.x, sy: p.y, zr: p.zr });
        }
      }
    }
    return out.sort((a, b) => b.zr - a.zr);
  }

  /** The neighbours of a cell that the block actually holds, as 3D directions. */
  links(x, y, z) {
    const out = [];
    for (const [dx, dy, dz] of DIRS) {
      const nx = x + dx, ny = y + dy, nz = z + dz;
      if (!this.inside(nx, ny, nz) || !this.at(nx, ny, nz)) continue;
      out.push({ x: nx, y: ny, z: nz, sign: this.at(nx, ny, nz), dx, dy, dz });
    }
    return out;
  }

  /** Nearest empty site on layer z to a point in design space, or null. */
  hit(p, z, yaw = 0, rad = 34) {
    let best = null, bd = rad * rad;
    for (let y = 0; y < this.ny; y++) {
      for (let x = 0; x < this.nx; x++) {
        if (this.at(x, y, z)) continue;
        const q = this.project(x, y, z, yaw);
        const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
        if (d < bd) { bd = d; best = { x, y, z }; }
      }
    }
    return best;
  }

  /** Cells of layer z, empty ones only, centre first (the order a layer grows in). */
  openSites(z) {
    const out = [];
    const mx = (this.nx - 1) / 2, my = (this.ny - 1) / 2;
    for (let y = 0; y < this.ny; y++) {
      for (let x = 0; x < this.nx; x++) {
        if (this.at(x, y, z)) continue;
        out.push({ x, y, z });
      }
    }
    return out.sort((a, b) => ((a.x - mx) ** 2 + (a.y - my) ** 2) - ((b.x - mx) ** 2 + (b.y - my) ** 2) || a.y - b.y || a.x - b.x);
  }

  counts() {
    let na = 0, cl = 0;
    for (const v of this.cells) { if (v > 0) na++; else if (v < 0) cl++; }
    return { na, cl };
  }

  /** Height of the block on screen, for placing cards under it. */
  span() {
    return {
      w: (this.nx - 1) * this.sp + (this.nz - 1) * this.stepX,
      h: (this.ny - 1) * this.sp * this.tilt + (this.nz - 1) * this.lift,
    };
  }
}

// -- Drawing one ion -----------------------------------------------------------

/**
 * An ion as a character: cushion, body, highlight, the charge sign struck into
 * the top of the ball, and (when it is big enough) a face that can wince.
 * o: { alpha, ring, ringCol, face, mood, flash }
 */
export function drawIon(ctx, c, kind, x, y, r, t, o = {}) {
  const col = ionCol(c, kind);
  const face = o.face ?? r >= 11;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.ring) {
    ctx.beginPath();
    ctx.arc(x, y, r + 6, 0, TAU);
    ctx.strokeStyle = o.ringCol ?? c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(x, y + r * 0.12, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.44, r * 0.28, r * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  // The charge: a plus for sodium, a bar for chloride, struck into the ball.
  const s = (face ? r * 0.3 : r * 0.42);
  const sy = face ? y - r * 0.36 : y;
  ctx.strokeStyle = darken(col, 0.82);
  ctx.lineWidth = Math.max(2, r * 0.17);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s, sy); ctx.lineTo(x + s, sy);
  if (IONS[kind].sign > 0) { ctx.moveTo(x, sy - s); ctx.lineTo(x, sy + s); }
  ctx.stroke();
  if (face) {
    const ink = darken(col, 0.8);
    const mood = o.mood ?? 'calm';
    for (const sg of [-1, 1]) {
      if (mood === 'wince') {
        ctx.beginPath();
        ctx.moveTo(x + sg * r * 0.4, y + r * 0.02);
        ctx.lineTo(x + sg * r * 0.2, y + r * 0.14);
        ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.stroke();
      } else {
        ellipse(ctx, x + sg * r * 0.3, y + r * 0.14, r * 0.1, r * 0.13);
        ctx.fillStyle = ink; ctx.fill();
        ellipse(ctx, x + sg * r * 0.3 + r * 0.035, y + r * 0.17, r * 0.04, r * 0.05);
        ctx.fillStyle = lighten(col, 0.9); ctx.fill();
      }
    }
    ctx.beginPath();
    if (mood === 'happy') ctx.arc(x, y + r * 0.36, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (mood === 'wince') ctx.arc(x, y + r * 0.62, r * 0.2, 1.15 * Math.PI, 1.85 * Math.PI);
    else ctx.ellipse(x, y + r * 0.44, r * 0.15, r * 0.1, 0, 0, TAU);
    if (mood === 'calm') ctx.fillStyle = ink; else ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    if (mood === 'calm') ctx.fill(); else ctx.stroke();
    for (const sg of [-1, 1]) {
      ellipse(ctx, x + sg * r * 0.52, y + r * 0.4, r * 0.15, r * 0.09);
      ctx.fillStyle = alpha(lighten(col, 0.3), 0.5); ctx.fill();
    }
  }
  if (o.flash) {
    ctx.beginPath(); ctx.arc(x, y, r + 3, 0, TAU);
    ctx.strokeStyle = o.flash; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
}

/** An empty socket: a dashed ring, so an open site still reads as a site. */
export function drawSocket(ctx, c, x, y, r, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath(); ctx.arc(x, y, r + 5, 0, TAU);
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = o.hot ? c.accent : alpha(c.labelMuted, o.hot ? 1 : 0.6);
  ctx.lineWidth = o.hot ? 3 : 2;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(x, y, 2.5, 0, TAU);
  ctx.fillStyle = alpha(c.labelMuted, 0.5); ctx.fill();
  ctx.restore();
}

/**
 * A whole block, deepest cell first. o: { yaw, focus, bonds (how many links to
 * light), plane: { z, dx, dy, alpha }, socketsZ, hot: {x,y,z}, plain (no faces),
 * fade (extra depth fade) }
 */
export function drawBlock(ctx, c, b, t, o = {}) {
  const yaw = o.yaw ?? 0;
  const cells = b.order(yaw, {});
  const zr = cells.map((p) => p.zr);
  const lo = Math.min(...zr), hi = Math.max(...zr), rng = Math.max(1, hi - lo);
  for (const p of cells) {
    const onPlane = o.plane && p.z === o.plane.z;
    if (onPlane) {
      if (o.plane.alpha <= 0) continue;
      p.sx += o.plane.dx; p.sy += o.plane.dy;
    }
    const depth = (p.zr - lo) / rng;
    const a = (onPlane ? o.plane.alpha : 1) * (1 - (o.fade ?? 0.42) * depth);
    const r = IONS[p.sign > 0 ? 'na' : 'cl'].r * (o.scale ?? 1);
    const isFocus = o.focus && p.x === o.focus.x && p.y === o.focus.y && p.z === o.focus.z;
    const wince = o.winceZ && o.winceZ.includes(p.z);
    drawIon(ctx, c, p.sign > 0 ? 'na' : 'cl', p.sx, p.sy, isFocus ? r * 1.3 : r, t, {
      alpha: a, face: !o.plain, mood: isFocus ? 'happy' : wince ? 'wince' : 'calm',
      ring: isFocus, ringCol: c.warning,
    });
  }
  // The web of bonds and the six links of the focused ion, drawn over the ions
  // so they can be counted: the slide's "held by all its neighbours".
  if (o.web) {
    const done = new Set();
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let z = 0; z < b.nz; z++) {
      for (let y = 0; y < b.ny; y++) {
        for (let x = 0; x < b.nx; x++) {
          if (!b.at(x, y, z)) continue;
          const p = b.project(x, y, z, yaw);
          for (const [dx, dy, dz] of DIRS) {
            const k = `${x + dx},${y + dy},${z + dz}`;
            if (done.has(k) || !b.at(x + dx, y + dy, z + dz)) continue;
            done.add(k);
            const q = b.project(x + dx, y + dy, z + dz, yaw);
            ctx.moveTo(p.x + (q.x - p.x) * 0.32, p.y + (q.y - p.y) * 0.32);
            ctx.lineTo(q.x - (q.x - p.x) * 0.32, q.y - (q.y - p.y) * 0.32);
          }
        }
      }
    }
    ctx.stroke();
    ctx.restore();
  }
  if (o.focus && o.bonds) {
    const f = b.project(o.focus.x, o.focus.y, o.focus.z, yaw);
    const links = b.links(o.focus.x, o.focus.y, o.focus.z);
    links.forEach((lk, i) => {
      const lit = i < o.bonds;
      const q = b.project(lk.x, lk.y, lk.z, yaw);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = lit ? c.warning : alpha(c.labelMuted, 0.4);
      ctx.lineWidth = lit ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(f.x + (q.x - f.x) * 0.32, f.y + (q.y - f.y) * 0.32);
      ctx.lineTo(f.x + (q.x - f.x) * 0.68, f.y + (q.y - f.y) * 0.68);
      ctx.stroke();
      if (lit) {
        ctx.beginPath();
        ctx.arc(f.x + (q.x - f.x) * 0.5, f.y + (q.y - f.y) * 0.5, 3.5, 0, TAU);
        ctx.fillStyle = c.warning; ctx.fill();
      }
      ctx.restore();
    });
  }
  // The sockets of the layer still being built, so an open site reads as a site.
  if (o.socketsZ != null) {
    for (const site of b.openSites(o.socketsZ)) {
      const p = b.project(site.x, site.y, site.z, yaw);
      const hot = o.hot && o.hot.x === site.x && o.hot.y === site.y;
      drawSocket(ctx, c, p.x, p.y, IONS[b.signAt(site.x, site.y, site.z) > 0 ? 'na' : 'cl'].r, { hot });
    }
  }
}

/**
 * The cage of the finished cube, drawn dashed behind the block so the empty
 * space above a part-built lattice is the room the rest of the crystal will
 * take, not a hole in the picture.
 */
export function drawCage(ctx, c, b, t, o = {}) {
  const yaw = o.yaw ?? 0;
  const X = b.nx - 1, Y = b.ny - 1, Z = b.nz - 1;
  const pts = [];
  for (const z of [0, Z]) for (const y of [0, Y]) for (const x of [0, X]) pts.push(b.project(x, y, z, yaw));
  const edges = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.42);
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 7]);
  ctx.beginPath();
  for (const [i, j] of edges) { ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[j].x, pts[j].y); }
  ctx.stroke();
  ctx.setLineDash([]);
  for (const p of pts) {
    ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, TAU);
    ctx.fillStyle = alpha(c.labelMuted, 0.4); ctx.fill();
  }
  ctx.restore();
}

// -- The grower: the board the learner drops ions onto --------------------------

/** Where an ion comes in from when the layer grows itself. */
export const FROM_ABOVE = { x: ORIGIN.x, y: 52 };

/**
 * The grower's own state: the block, the ions in flight, the wave that fills a
 * layer, the yaw, and the counts shown on the card (held still while a wave
 * runs, so a number never changes under the reader's eye).
 */
export class Grower {
  constructor(n = GRID, layers = LAYERS) {
    this.n = n; this.layers_max = layers;
    this.block = new Block(n, n, layers, { ox: ORIGIN.x, oy: ORIGIN.y });
    this.reset();
  }

  reset() {
    this.block = new Block(this.n, this.n, this.layers_max, { ox: ORIGIN.x, oy: ORIGIN.y });
    this.flyers = [];
    this.wave = null;
    this.snapped = 0;
    this.rejected = 0;
    this.layers = 0;
    this.yaw = 0; this.yawFrom = 0; this.yawTo = 0; this.yawT = 0.9; this.yawDur = 0.9;
    this.shown = { na: 0, cl: 0, layers: 0 };
    this.finished = false;
  }

  /** The layer the learner is filling: the topmost that is not full. */
  get buildZ() { return Math.max(0, Math.min(this.layers_max - 1, this.layers)); }

  /**
   * Drop an ion. 'ok' it snaps in, 'like' the board throws it off (two charges
   * of the same sign), 'taken' the site is full.
   */
  drop(x, y, kind, from = FROM_ABOVE) {
    const b = this.block, sign = IONS[kind].sign;
    if (b.at(x, y, this.buildZ)) return 'taken';
    const ok = b.signAt(x, y, this.buildZ) === sign;
    if (!ok) this.rejected++;
    else { b.put(x, y, this.buildZ, sign); this.snapped++; }
    this.flyers.push({ x, y, z: this.buildZ, kind, u: 0, phase: 'in', dur: 0.42, from, off: !ok });
    if (ok) {
      if (!this.block.openSites(this.buildZ).length) this.layers = this.buildZ + 1;
      this._sync();
    }
    return ok ? 'ok' : 'like';
  }

  /** Start a wave that fills the layer, centre outwards. */
  grow(z) {
    const sites = this.block.openSites(z);
    if (!sites.length) return false;
    this.wave = { z, sites, i: 0, t: 0, step: 0.075 };
    return true;
  }

  /** Add the next whole layer, if the cube is not finished. */
  raiseLayer() {
    if (this.layers >= this.layers_max) return false;
    return this.grow(this.layers);
  }

  turn(quarter = Math.PI / 2) {
    this.yawFrom = this.yaw;
    this.yawTo = this.yaw + quarter;
    this.yawT = 0;
    return true;
  }

  get busy() {
    return this.flyers.length > 0 || !!this.wave || this.yawT < this.yawDur;
  }

  /** Screen point of an ion in flight. */
  flyerPoint(f) {
    const p = this.block.project(f.x, f.y, f.z, this.yaw);
    const k = Math.min(1, f.u / f.dur);
    if (f.phase === 'in') {
      const e = outBack(k);
      return {
        x: p.x + (f.from.x - p.x) * (1 - e),
        y: p.y + (f.from.y - p.y) * (1 - e) - Math.sin(k * Math.PI) * 40,
        a: 1, k, wince: false,
      };
    }
    if (f.phase === 'hold') {
      return { x: p.x + Math.sin(f.u * 46) * 3, y: p.y, a: 1, k: 1, wince: true };
    }
    const kk = Math.min(1, f.u / 0.8);
    return {
      x: p.x - 150 * kk, y: p.y - 130 * kk - 30 * Math.sin(kk * Math.PI),
      a: 1 - kk, k: 1, wince: false,
    };
  }

  step(d) {
    const keep = [];
    for (const f of this.flyers) {
      f.u += d;
      if (f.phase === 'in' && f.u >= f.dur) {
        if (f.off) { f.phase = 'hold'; f.u = 0; }
        else continue;                       // it has snapped into the board
      } else if (f.phase === 'hold' && f.u >= 0.45) { f.phase = 'out'; f.u = 0; }
      else if (f.phase === 'out' && f.u >= 0.8) continue;
      keep.push(f);
    }
    this.flyers = keep;
    if (this.wave) {
      const w = this.wave;
      w.t += d;
      while (w.t >= w.step && w.i < w.sites.length) {
        const s = w.sites[w.i++];
        w.t -= w.step;
        const sign = this.block.signAt(s.x, s.y, s.z);
        this.block.put(s.x, s.y, s.z, sign);
        this.snapped++;
        this.flyers.push({
          x: s.x, y: s.y, z: s.z, kind: sign > 0 ? 'na' : 'cl',
          u: 0, phase: 'in', dur: 0.3, from: FROM_ABOVE, off: false,
        });
      }
      if (w.i >= w.sites.length) {
        this.wave = null;
        this.layers = Math.max(this.layers, w.z + 1);
        this._sync();
      }
    }
    if (this.yawT < this.yawDur) {
      this.yawT = Math.min(this.yawDur, this.yawT + d);
      this.yaw = this.yawFrom + (this.yawTo - this.yawFrom) * smooth(this.yawT / this.yawDur);
    }
  }

  /** The card's numbers move on events only, never under a wave. */
  _sync() {
    const k = this.block.counts();
    this.shown = { na: k.na, cl: k.cl, layers: this.layers };
    this.finished = this.layers >= this.layers_max;
  }
}

// -- Props of the lesson --------------------------------------------------------

/** A dish with a big ion in it: the two things the learner can drop. */
export function drawTray(ctx, c, x, y, kind, o = {}) {
  const col = ionCol(c, kind);
  const rx = 50, ry = 15, r = IONS[kind].r + 5;
  ellipse(ctx, x, y + 4, rx, ry);
  ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  ellipse(ctx, x, y, rx, ry);
  ctx.fillStyle = mix(c.bgSurface, col, o.on ? 0.28 : 0.1); ctx.fill();
  ellipse(ctx, x, y - 2, rx * 0.86, ry * 0.7);
  ctx.strokeStyle = o.on ? col : alpha(c.labelMuted, 0.5);
  ctx.lineWidth = 3; ctx.stroke();
  drawIon(ctx, c, kind, x, y - r * 0.5, r, o.t ?? 0, { mood: o.on ? 'happy' : 'calm' });
}

/** A little grain of salt, drawn as a cube so the shape of the pattern is visible. */
export function drawGrain(ctx, c, x, y, s, o = {}) {
  const col = o.col ?? lighten(c.labelMuted, 0.72);
  const h = s * 0.55;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // top face, then the two sides
  ctx.beginPath();
  ctx.moveTo(x, y - s - h); ctx.lineTo(x + s, y - s); ctx.lineTo(x, y - s + h); ctx.lineTo(x - s, y - s);
  ctx.closePath();
  ctx.fillStyle = lighten(col, 0.35); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - s, y - s); ctx.lineTo(x, y - s + h); ctx.lineTo(x, y + h * 0.6); ctx.lineTo(x - s, y - s + h * 0.6);
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + s, y - s); ctx.lineTo(x, y - s + h); ctx.lineTo(x, y + h * 0.6); ctx.lineTo(x + s, y - s + h * 0.6);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.28); ctx.fill();
  ctx.restore();
}

/**
 * Ajji's saucer on the windowsill (slide s01): a plate with a ring of stain and
 * a scatter of tiny salt cubes. o: { n, s, alpha, seed }
 */
export function drawSaucer(ctx, c, x, y, s, o = {}) {
  const n = o.n ?? 9, g = o.s ?? 7;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const rx = 92 * s, ry = 26 * s;
  ellipse(ctx, x, y + 5, rx, ry);
  ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  ellipse(ctx, x, y, rx, ry);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.3); ctx.fill();
  ellipse(ctx, x, y - 2, rx * 0.82, ry * 0.72);
  ctx.strokeStyle = alpha(c.glass, 0.7); ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.4;
    const rr2 = (0.3 + 0.42 * ((i * 7) % 5) / 5);
    drawGrain(ctx, c, x + Math.cos(a) * rx * rr2, y + Math.sin(a) * ry * rr2, g, { alpha: o.alpha });
  }
  ctx.restore();
}

/** Ajji's hammer from lesson one: a wooden handle and a steel head. */
export function drawHammer(ctx, c, x, y, s, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.rot ?? -0.5);
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const steel = mix(c.labelMuted, c.s5, 0.35);
  rr(ctx, -6, -6, 8, 74 * s, 4);
  ctx.fillStyle = darken(c.wood, 0.4); ctx.fill();
  rr(ctx, -7, -8, 8, 74 * s, 4);
  ctx.fillStyle = c.wood; ctx.fill();
  rr(ctx, -30, -30 * s, 60, 30 * s, 7);
  ctx.fillStyle = darken(steel, 0.35); ctx.fill();
  rr(ctx, -30, -33 * s, 60, 30 * s, 7);
  ctx.fillStyle = steel; ctx.fill();
  rr(ctx, -24, -30 * s, 40, 6, 3);
  ctx.fillStyle = lighten(steel, 0.5); ctx.fill();
  ctx.restore();
}

/** A copper sheet that dents instead of cracking: the other half of lesson one. */
export function drawCopperSheet(ctx, c, x, y, w, h, dent = 0) {
  const col = mix(c.s8, c.labelMuted, 0.25);
  const d = dent * h * 0.5;
  const top = (yy) => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yy);
    ctx.quadraticCurveTo(x, yy + d, x + w / 2, yy);
  };
  top(y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.lineTo(x - w / 2, y + h);
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  top(y - 3);
  ctx.lineWidth = 4; ctx.strokeStyle = lighten(col, 0.45); ctx.stroke();
  rr(ctx, x - w / 2, y + h - 5, w, 8, 4);
  ctx.fillStyle = darken(col, 0.3); ctx.fill();
}

/** Ajji's wooden chopping board, the one the hammer lands on in lesson one. */
export function drawBoard(ctx, c, x, y, w, h) {
  const wood = darken(c.wood, 0.25);
  rr(ctx, x - w / 2, y + 5, w, h, 8);
  ctx.fillStyle = darken(wood, 0.4); ctx.fill();
  rr(ctx, x - w / 2, y, w, h, 8);
  ctx.fillStyle = wood; ctx.fill();
  rr(ctx, x - w / 2 + 8, y + 4, w - 16, 5, 3);
  ctx.fillStyle = lighten(wood, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w / 2 - 18, y + h / 2, 5, 0, TAU);
  ctx.fillStyle = darken(wood, 0.45); ctx.fill();
}

/**
 * The shift lever: OFF on the left, ON on the right, the knob easing between.
 * The host's OFF/ON buttons carry the same state through scene.mode.
 */
export function drawShiftLever(ctx, c, x, y, on, k, t, o = {}) {
  const w = 168;
  rr(ctx, x - w / 2, y + 4, w, 20, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  rr(ctx, x - w / 2, y, w, 20, 10);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.2); ctx.fill();
  const kx = x + (k * 2 - 1) * (w / 2 - 20);
  ctx.beginPath(); ctx.arc(kx, y + 10, 17, 0, TAU);
  ctx.fillStyle = darken(on ? c.warning : c.good, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(kx, y + 7, 17, 0, TAU);
  ctx.fillStyle = on ? c.warning : c.good; ctx.fill();
  ellipse(ctx, kx - 6, y + 1, 6, 3.5, -0.5);
  ctx.fillStyle = lighten(on ? c.warning : c.good, 0.6); ctx.fill();
  pill(ctx, c, o.name ?? 'shift one place', x, y - 34, { bg: c.labelMuted, size: 14 });
  pill(ctx, c, 'OFF', x - w / 2 + 20, y + 40, { bg: on ? c.labelMuted : c.good, size: 14 });
  pill(ctx, c, 'ON', x + w / 2 - 20, y + 40, { bg: on ? c.warning : c.labelMuted, size: 14 });
  if (o.hint) pill(ctx, c, 'turn the dial', x + 6, y + 78, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
}

/** Sparks where two like charges end up face to face. */
export function drawClash(ctx, c, x, y, t, k) {
  ctx.save();
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const n = 3;
  ctx.lineWidth = 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + t * 2;
    const r0 = 14 + 3 * Math.sin(t * 12 + i);
    ctx.globalAlpha = k * (0.6 + 0.4 * Math.sin(t * 12 + i * 2));
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    ctx.lineTo(x + Math.cos(a + 0.55) * (r0 + 11), y + Math.sin(a + 0.55) * (r0 + 11));
    ctx.stroke();
  }
  ctx.restore();
}

export { drawRunLog, drawThermo };
