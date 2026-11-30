/**
 * ZigzagKit - the Carbon Zigzag bench (L02-02-04, the preview of Book IV): a real
 * tetrahedral carbon model in three dimensions, projected and turned by hand; the
 * bond-angle readout; the chain that zigzags; and the flat three-bond world for
 * the what-if. Not a scene: no scene class here.
 *
 * The numbers are real. The tetrahedral angle is 109.47 degrees (the course
 * prints 109, its rounding, everywhere); C-C is 1.54 A and C-H 1.09 A, and the
 * drawing honours that ratio. Bonds are drawn at 0.74 of their true length so a
 * five-carbon chain fits the bench; the Lens card says so.
 */
import {
  W, H, mix, darken, lighten, font, ellipse, pill, outBack, mulberry32,
  drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';

export const TET_DEG = 109.47;      // the tetrahedral angle, degrees
export const TET_TEXT = '109';      // what the readout prints (the course's rounding)
export const CC_A = 1.54, CH_A = 1.09;   // real bond lengths, angstrom
export const LEN_K = 0.74;          // bonds drawn at 0.74 of true length

// -- 3D vector helpers ------------------------------------------------------------

const vadd = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const vsub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const vmul = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const vdot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const vcross = (a, b) => ({
  x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x,
});
const vlen = (a) => Math.hypot(a.x, a.y, a.z);
const vunit = (a) => { const L = vlen(a) || 1; return { x: a.x / L, y: a.y / L, z: a.z / L }; };
const vlerp = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u });
const RAD = Math.PI / 180;

/** Any unit vector perpendicular to a. */
function perp(a) {
  const ax = Math.abs(a.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  return vunit(vcross(a, ax));
}

/** The four bond directions of a perfect tetrahedron, in world axes. */
export const TET4 = [vunit({ x: 1, y: 1, z: 1 }), vunit({ x: 1, y: -1, z: -1 }),
  vunit({ x: -1, y: 1, z: -1 }), vunit({ x: -1, y: -1, z: 1 })];

/** The three directions that sit TET_DEG from a, spaced 120 degrees around it. */
export function otherThree(a) {
  const b = perp(a), c = vcross(a, b);
  const co = Math.cos(TET_DEG * RAD), si = Math.sin(TET_DEG * RAD);
  return [0, 1, 2].map((k) => {
    const th = (k * 2 * Math.PI) / 3, cs = Math.cos(th), sn = Math.sin(th);
    return vunit({
      x: a.x * co + (b.x * cs + c.x * sn) * si,
      y: a.y * co + (b.y * cs + c.y * sn) * si,
      z: a.z * co + (b.z * cs + c.z * sn) * si,
    });
  });
}

/** The two directions that complete a perfect tetrahedron with a1 and a2. */
export function otherTwo(a1, a2) {
  const m = vunit(vadd(a1, a2)), n = vunit(vcross(a1, a2));
  const p = -1 / Math.sqrt(3), q = Math.sqrt(2 / 3);
  return [
    vunit({ x: m.x * p + n.x * q, y: m.y * p + n.y * q, z: m.z * p + n.z * q }),
    vunit({ x: m.x * p - n.x * q, y: m.y * p - n.y * q, z: m.z * p - n.z * q }),
  ];
}

/** The bond angle between two directions, degrees (0 when they are the same). */
export function angleBetween(a, b) {
  const d = Math.max(-1, Math.min(1, vdot(a, b)));
  return Math.acos(d) / RAD;
}

/** The spin the view needs so that the plane of d shows flat on the screen. */
/**
 * The spin the view needs so that the plane of two bond directions lies flat on
 * the screen, so a drawn arc really is the angle the readout prints. The view
 * looks along ez = (sin yaw cos pitch, sin pitch, cos yaw cos pitch), so this
 * only works when the plane's normal can reach that shape: pitch is set from
 * the normal's height and the spin from the rest. The normal is turned to
 * whichever side is the more level view.
 */
export function faceView(a, b) {
  const n = vunit(vcross(a, b));
  const u = Math.abs(n.y) <= 0.5 ? n : { x: -n.x, y: -n.y, z: -n.z };
  return {
    yaw: Math.atan2(u.x, u.z),
    pitch: Math.asin(Math.max(-1, Math.min(1, u.y))),
  };
}

/** Turn a model point by the view (yaw about y, then pitch about x). */
export function rot(p, yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const x1 = p.x * cy - p.z * sy, z1 = p.x * sy + p.z * cy;
  return { x: x1, y: p.y * cp - z1 * sp, z: p.y * sp + z1 * cp };
}

// -- The carbon model --------------------------------------------------------------

const NAMES = { 1: 'methane', 2: 'ethane', 3: 'propane', 4: 'butane', 5: 'pentane', 6: 'hexane' };
export const CHAIN_NAMES = NAMES;

const ease = (born, now, dur) => {
  const u = Math.max(0, Math.min(1, (now - born) / dur));
  return outBack(u);
};

/**
 * A chain of carbons, each keeping its four tetrahedral directions.
 * c[i] = { p, nb: [{ d, c, h }], basis4, born, from }
 * h[j] = { p, c, d, born, from, dead }  (dead hydrogens stay for stable indices)
 * sel = { kind: 'c' | 'h', i }
 */
export class ZMol {
  constructor() { this.reset(); }

  reset() {
    this.c = [{ p: { x: 0, y: 0, z: 0 }, nb: [], born: 0, from: { x: 0, y: 0, z: 0 } }];
    this.h = [];
    this.sel = { kind: 'c', i: 0 };
    this.steps = 0;
  }

  /** The four bond directions of carbon i, fixed for its whole life. */
  basis(i) {
    const C = this.c[i];
    if (C.basis4) return C.basis4;
    const occ = C.nb.map((e) => e.d);
    let four;
    if (!occ.length) four = TET4.slice();
    else if (occ.length === 1) four = [occ[0], ...otherThree(occ[0])];
    else four = [occ[0], occ[1], ...otherTwo(occ[0], occ[1])];
    C.basis4 = four;
    return four;
  }

  /** The bond directions of carbon i that nothing is on yet. */
  free(i) {
    const occ = this.c[i].nb.map((e) => e.d);
    return this.basis(i).filter((d) => !occ.some((o) => vdot(o, d) > 0.999));
  }

  live() { return this.h.filter((q) => !q.dead); }

  /** Add a hydrogen to carbon i (the first free corner). Returns its index. */
  addH(i, now = 0) {
    const f = this.free(i);
    if (!f.length) return -1;
    const d = f[0];
    const h = { p: vadd(this.c[i].p, vmul(d, CH_A * LEN_K)), c: i, d, born: now, from: { ...this.c[i].p }, dead: false };
    this.h.push(h);
    this.c[i].nb.push({ d, c: -1, h: this.h.length - 1 });
    this.sel = { kind: 'h', i: this.h.length - 1 };
    this.steps++;
    return this.h.length - 1;
  }

  /** Put a carbon where hydrogen j was. It sits on the same corner, but a
   *  carbon-carbon bond is longer than a carbon-hydrogen one, so the new ball
   *  stands a little further out. Its three free corners are ordered so that
   *  the one that carries the chain on comes first. */
  swapC(j, now = 0) {
    const H = this.h[j];
    if (!H || H.dead) return -1;
    const parent = H.c, dir = H.d;
    const C = this.c[parent];
    const k = C.nb.findIndex((q) => q.h === j);
    if (k < 0) return -1;
    const idx = this.c.length;
    C.nb[k] = { d: dir, c: idx, h: -1 };
    H.dead = true;
    const p = vadd(C.p, vmul(dir, CC_A * LEN_K));
    // The three free corners are in a flat 120 degree fan. The one that carries
    // the chain on is the one lying in the plane of the last two bonds, on the
    // far side: the all-trans (anti) shape, which is the extended zigzag.
    const back = vmul(dir, -1);
    const free = otherThree(back);
    const pp = C.nb.find((e) => e.c >= 0 && e.c !== idx);
    if (pp) {
      const g = vunit({ x: C.p.x - this.c[pp.c].p.x, y: C.p.y - this.c[pp.c].p.y, z: C.p.z - this.c[pp.c].p.z });
      const n = vcross(g, dir);
      if (vlen(n) > 1e-6) free.sort((a, b) => Math.abs(vdot(a, n)) - Math.abs(vdot(b, n)));
    }
    const nc = {
      p, nb: [{ d: back, c: parent, h: -1 }],
      born: now, from: { ...C.p },
      basis4: [back, ...free],
    };
    this.c.push(nc);
    this.sel = { kind: 'c', i: idx };
    this.steps++;
    return idx;
  }

  /** The last carbon of the chain (the one with room to grow). */
  tip() { return this.c.length - 1; }

  /** One end hydrogen becomes a carbon, and the new carbon's three free
   *  corners fill themselves a beat apart. Returns the new carbon's index. */
  grow(now = 0) {
    const tip = this.tip();
    const onTip = this.c[tip].nb.map((e) => e.h).filter((j) => j >= 0 && !this.h[j].dead);
    const j = onTip.length ? onTip[0] : this.live().pop()?.i;
    if (j == null) return -1;
    const idx = this.swapC(j, now);
    if (idx < 0) return -1;
    for (let k = 0; k < 3; k++) {
      const nj = this.h.length;
      const f = this.free(idx);
      if (!f.length) break;
      const d = f[0];
      this.h.push({ p: vadd(this.c[idx].p, vmul(d, CH_A * LEN_K)), c: idx, d, born: now + 0.16 + k * 0.16, from: { ...this.c[idx].p }, dead: false });
      this.c[idx].nb.push({ d, c: -1, h: nj });
    }
    this.sel = { kind: 'c', i: idx };
    return idx;
  }

  /** Every bond angle in the model: { n, min, max }. */
  measure() {
    let n = 0, lo = 999, hi = 0;
    for (const C of this.c) {
      for (let a = 0; a < C.nb.length; a++) {
        for (let b = a + 1; b < C.nb.length; b++) {
          const deg = angleBetween(C.nb[a].d, C.nb[b].d);
          n++; lo = Math.min(lo, deg); hi = Math.max(hi, deg);
        }
      }
    }
    return { n, min: n ? lo : 0, max: n ? hi : 0 };
  }

  /** The two carbon directions at carbon i, for the angle the bench measures. */
  ccDirs(i) {
    return this.c[i].nb.filter((e) => e.c >= 0).map((e) => e.d);
  }

  counts() { return { c: this.c.length, h: this.live().length }; }
  formula() { const { c, h } = this.counts(); return `C${c}H${h}`; }
  name() { return NAMES[this.c.length] ?? 'a chain'; }

  /** Is everything on this beat built? (all free corners of the tip filled) */
  settled() {
    return this.c.every((C) => C.nb.length === 4);
  }

  /**
   * A flat zigzag of n carbons whose corners are thetaDeg. The real chain is
   * never quite this tidy, but the corner is the point, and a flat chain draws
   * its corner exactly as it is. Hydrogens are left out: a skeleton.
   */
  chainFlat(n, thetaDeg) {
    this.reset();
    this.c = [];
    const L = CC_A * LEN_K;
    const turn = (180 - thetaDeg) * RAD;
    let p = { x: 0, y: 0, z: 0 }, ang = turn / 2;
    for (let i = 0; i < n; i++) {
      this.c.push({ p: { ...p }, nb: [], born: 0, from: { ...p } });
      const dir = { x: Math.cos(ang), y: Math.sin(ang), z: 0 };
      if (i) {
        this.c[i].nb.push({ d: { x: -dir.x, y: -dir.y, z: 0 }, c: i - 1, h: -1 });
        this.c[i - 1].nb.push({ d: dir, c: i, h: -1 });
      }
      p = { x: p.x + dir.x * L, y: p.y + dir.y * L, z: 0 };
      // A true zigzag: the chain steps up, then down, as it goes along.
      ang += i % 2 === 0 ? -turn : turn;
    }
    this.sel = { kind: 'c', i: Math.floor(n / 2) };
    this.flat = true;
    return this;
  }

  /** A flat skeleton for the explain beats: 'chain', 'branch' or 'ring'. */
  skeleton(kind) {
    const L = CC_A * LEN_K;
    this.reset();
    this.c = [];
    this.flat = true;
    const add = (x, y) => { this.c.push({ p: { x, y, z: 0 }, nb: [], born: 0, from: { x, y, z: 0 } }); return this.c.length - 1; };
    const join = (a, b) => {
      const d = vunit({ x: this.c[b].p.x - this.c[a].p.x, y: this.c[b].p.y - this.c[a].p.y, z: 0 });
      this.c[a].nb.push({ d, c: b, h: -1 });
      this.c[b].nb.push({ d: { x: -d.x, y: -d.y, z: 0 }, c: a, h: -1 });
    };
    if (kind === 'chain') return this.chainFlat(5, 109.47);
    if (kind === 'ring') {
      // A five-ring, not a six. The gallery sits beside a 109 chain, and a flat
      // hexagon has 120 corners, so a six-ring would be a second, wrong angle on
      // the same wall. A flat pentagon is 108, within a degree and a half of the
      // tetrahedral one. A real six-ring puckers instead, and that is later.
      for (let k = 0; k < 5; k++) {
        const a = (-90 + k * 72) * RAD;
        add(Math.cos(a) * L, Math.sin(a) * L);
      }
      for (let k = 0; k < 5; k++) join(k, (k + 1) % 5);
    } else {
      // A branch: three arms off one carbon, one of them carrying a fifth.
      const c0 = add(0, 0);
      const arms = [90, 210, 330].map((deg) => {
        const a = deg * RAD;
        return add(Math.cos(a) * L, Math.sin(a) * L);
      });
      arms.forEach((a) => join(c0, a));
      const a = 90 * RAD;
      const tip = add(Math.cos(a) * 2 * L, Math.sin(a) * 2 * L);
      join(arms[0], tip);
    }
    this.sel = { kind: 'c', i: 0 };
    return this;
  }
}

/**
 * Where n spare corners sit around an atom, in the plane of the screen: the
 * biggest gaps between the bonds are shared out between them.
 */
export function spareAngles(nb, n) {
  const used = nb.map((e) => Math.atan2(e.d.y, e.d.x)).sort((a, b) => a - b);
  if (!used.length) return [0, Math.PI / 2, Math.PI, -Math.PI / 2].slice(0, n);
  const slots = used.map((u, k) => {
    const nx = k + 1 < used.length ? used[k + 1] : used[0] + 2 * Math.PI;
    return { from: u, size: nx - u, k: 0 };
  }).sort((a, b) => b.size - a.size);
  for (let h = 0; h < n; h++) {
    let best = 0, bv = -1;
    slots.forEach((s, k) => { const v = s.size / (s.k + 1); if (v > bv) { bv = v; best = k; } });
    slots[best].k++;
  }
  const out = [];
  for (const s of slots) {
    for (let k = 1; k <= s.k; k++) out.push(s.from + (s.size * k) / (s.k + 1));
  }
  return out;
}

/** The spare corners of a skeleton, drawn as the free corners they are. */
export function drawSpare(ctx, c, v, m, col) {
  for (let i = 0; i < m.c.length; i++) {
    const C = m.c[i];
    const p = v.carbonAt(i);
    if (!p) continue;
    const n = 4 - C.nb.length;
    if (n < 1) continue;
    for (const a of spareAngles(C.nb, n)) {
      drawSlot(ctx, c, p.x + Math.cos(a) * v.rH * 1.5, p.y + Math.sin(a) * v.rH * 1.5, 7, col);
    }
  }
}

// -- Drawing the model -----------------------------------------------------------------

/** Carbon dark grey, hydrogen pale, both from the closed palette. */
export function atomCol(c, sym) {
  return sym === 'C' ? mix(c.waste, c.labelMuted, 0.2) : lighten(c.labelMuted, 0.72);
}

/**
 * Project the model into a box and return everything the scene needs to draw on
 * top of it (angle arcs, the chain line, chips). o: { yaw, pitch, box, now }
 */
export function viewMol(m, o) {
  const { yaw, pitch, box, now = 0 } = o;
  const items = [];
  m.c.forEach((C, i) => {
    const k = C.born ? ease(C.born, now, 0.42) : 1;
    items.push({ sym: 'C', i, p: vlerp(C.from, C.p, k), k, src: C });
  });
  m.live().forEach((H) => {
    const k = ease(H.born, now, 0.38);
    items.push({ sym: 'H', i: H.c, p: vlerp(H.from, H.p, k), k, hi: m.h.indexOf(H), src: H });
  });
  const R = items.map((it) => rot(it.p, yaw, pitch));
  // The frame has to be big enough for the corners that are still free, or the
  // model would jump about as hydrogens arrive.
  const free = [];
  m.c.forEach((C, i) => {
    for (const d of m.free(i)) {
      free.push(rot({ x: C.p.x + d.x * CH_A * LEN_K, y: C.p.y + d.y * CH_A * LEN_K, z: C.p.z + d.z * CH_A * LEN_K }, yaw, pitch));
    }
  });
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const p of R.concat(free)) {
    x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x);
    y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z);
  }
  const pad = 30;
  const S = Math.max(12, Math.min((2 * box.hw - 2 * pad) / Math.max(0.3, x1 - x0), (2 * box.hh - 2 * pad) / Math.max(0.3, y1 - y0)));
  const ox = box.cx - (S * (x0 + x1)) / 2, oy = box.cy + (S * (y0 + y1)) / 2;
  const scr = (p) => ({ x: ox + S * p.x, y: oy - S * p.y, z: p.z });
  const scrItems = items.map((it, k) => ({ ...it, ...scr(R[k]) }));
  const zSpan = Math.max(1e-6, z1 - z0);
  const rC = Math.max(14, Math.min(25, S * 0.3));
  const byCarbon = new Map();
  for (const it of scrItems) if (it.sym === 'C') byCarbon.set(it.i, it);
  return {
    S, ox, oy, rC, rH: rC * 0.66,
    items: scrItems,
    c: scrItems.filter((q) => q.sym === 'C'),
    h: scrItems.filter((q) => q.sym === 'H'),
    /** Screen point of carbon i, or null while it is still arriving. */
    carbonAt(i) { return byCarbon.get(i) ?? null; },
    /** Screen point of a model point (for arcs and lines). */
    at(p) { return scr(rot(p, yaw, pitch)); },
    /** 0 (far) .. 1 (near) for depth shading. */
    depth(z) { return (z - z0) / zSpan; },
  };
}

/** Where the free corners of carbon i sit on screen, at hydrogen's reach. */
export function freeSlots(m, v, i) {
  const p = m.c[i].p;
  return m.free(i).map((d) => v.at({ x: p.x + d.x * CH_A * LEN_K, y: p.y + d.y * CH_A * LEN_K, z: p.z + d.z * CH_A * LEN_K }));
}

/** Draw the sticks and the balls, far to near. o: { isSel(item), faces } */
export function drawMol(ctx, c, v, o = {}) {
  // Sticks first: they sit behind the balls.
  for (const it of v.items) {
    const w = 5 * Math.max(0.5, it.k);
    if (it.sym === 'C') {
      for (const e of it.src.nb) {
        if (e.c < 0) continue;
        const p = v.carbonAt(e.c);
        if (!p) continue;
        drawStick(ctx, c, it.x, it.y, p.x, p.y, mix(c.label, c.bgDeep, 0.25), w);
      }
    } else {
      const p = v.carbonAt(it.src.c);
      if (p) drawStick(ctx, c, p.x, p.y, it.x, it.y, mix(c.label, c.bgDeep, 0.25), w);
    }
  }
  // Balls, far to near.
  const order = v.items.slice().sort((a, b) => a.z - b.z);
  for (const it of order) {
    const r = (it.sym === 'C' ? v.rC : v.rH) * Math.max(0.2, it.k);
    const sel = o.isSel ? o.isSel(it) : false;
    drawBall(ctx, c, it.sym, it.x, it.y, r, {
      face: it.sym === 'C' || (sel && o.faces !== false),
      hot: sel, near: v.depth(it.z),
    });
  }
}

/** Two small dots on a stick: the shared pair a bond really is. */
export function drawPair(ctx, c, x0, y0, x1, y1, col) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const dx = x1 - x0, dy = y1 - y0;
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(mx + nx * s * 6, my + ny * s * 6, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

function drawStick(ctx, c, x0, y0, x1, y1, col, w) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = darken(col, 0.2);
  ctx.lineWidth = w + 2.5;
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.restore();
}

/** An atom as a ball: flat fill, one darker cushion, one lighter highlight. */
export function drawBall(ctx, c, sym, x, y, r, o = {}) {
  const base = atomCol(c, sym);
  const col = mix(mix(base, c.bgDeep, 0.34), base, Math.max(0, Math.min(1, o.near ?? 1)));
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  if (o.face && r >= 12) {
    const ink = darken(col, 0.8);
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.3, y - r * 0.04, r * 0.1, r * 0.15);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.24, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  if (o.hot) {
    ctx.beginPath();
    ctx.arc(x, y, r + 6, 0, Math.PI * 2);
    ctx.strokeStyle = o.ring || c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

/** The arc that shows a bond angle, with its readout chip. */export function drawAngleArc(ctx, c, x, y, r, a0, a1, col, label) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, Math.min(a0, a1), Math.max(a0, a1));
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  const mid = (a0 + a1) / 2;
  if (label) pill(ctx, c, label, x + Math.cos(mid) * (r + 26), y + Math.sin(mid) * (r + 26), { bg: col, size: 15 });
  ctx.restore();
}

/** The dashed line the carbons make, and the straight line it is not. */
export function drawChainLine(ctx, c, pts, col) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 7]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.restore();
}

/** A drawn free corner: where a hydrogen could go. */
export function drawSlot(ctx, c, x, y, r, col) {
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** A big cross, for what a model gets wrong. */
export function drawCross(ctx, c, x, y, s = 22) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const [col, dy, w] of [[darken(c.bad, 0.35), 3, 4], [c.bad, 0, 4]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x - s, y - s + dy);
    ctx.lineTo(x + s, y + s + dy);
    ctx.moveTo(x + s, y - s + dy);
    ctx.lineTo(x - s, y + s + dy);
    ctx.stroke();
  }
  ctx.restore();
}

// -- The bench ----------------------------------------------------------------------

/** Warm kitchen wall, a wooden table, and the bench card frame. */
export function drawBench(ctx, c, tableY = 452) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 10, 670, tableY);
}

/** The angle readout card: a big number, how many angles, and the range. */
export function drawAngleCard(ctx, c, x, y, w, m) {
  const h = 152;
  drawCard(ctx, c, x, y, w, h);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.fillText('every angle reads', x + 14, y + 18);
  ctx.fillStyle = m.n ? c.good : c.labelMuted;
  ctx.font = font(c, 800, 32, true);
  ctx.fillText(m.n ? `${TET_TEXT}\u00b0` : '?', x + 14, y + 52);
  const rows = [
    ['angles', m.n ? String(m.n) : '-'],
    ['smallest', m.n ? `${Math.round(m.min)}\u00b0` : '-'],
    ['largest', m.n ? `${Math.round(m.max)}\u00b0` : '-'],
  ];
  let yy = y + 92;
  for (const [label, text] of rows) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 14, yy);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 14, yy);
    yy += 24;
  }
  return h;
}

// -- The three-bond world (the what-if) -------------------------------------------------

/** An atta-coloured ball with a face: the lump the sim builds. */
export function drawAtta(ctx, c, x, y, r, o = {}) {
  const base = mix(c.wood, c.waste, 0.32);
  const col = mix(mix(base, c.bgDeep, 0.3), base, Math.max(0, Math.min(1, o.near ?? 1)));
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  if (o.face !== false && r >= 11) {
    const ink = darken(col, 0.8);
    for (const s of [-1, 1]) {
      if (o.flat) {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 0.4, y - r * 0.12);
        ctx.lineTo(x + s * r * 0.2, y - r * 0.02);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else {
        ellipse(ctx, x + s * r * 0.3, y - r * 0.04, r * 0.1, r * 0.14);
        ctx.fillStyle = ink;
        ctx.fill();
      }
    }
    ctx.beginPath();
    if (o.flat) ctx.arc(x, y + r * 0.42, r * 0.2, 1.15 * Math.PI, 1.85 * Math.PI);
    else ctx.arc(x, y + r * 0.24, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  if (o.hot) {
    ctx.beginPath();
    ctx.arc(x, y, r + 6, 0, Math.PI * 2);
    ctx.strokeStyle = o.ring || c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

/**
 * A lump of atta: one ball in the middle, four around it, each joined to the
 * middle and to its two ring neighbours, each with a fourth stick to a small
 * ball. That is four bonds everywhere, and the middle ball is completely
 * enclosed. Under the three-bond dial the fourth sticks go, one spoke goes, and
 * every ball drops into one plane.
 */
export class FlatWorld {
  constructor() { this.reset(); }

  reset() {
    const rnd = mulberry32(41);
    this.flat = false;
    this.u = 0;                 // 0 = the four-bond lump, 1 = the flat sheet
    this.p = [{ x: 0, y: 0, z: 0 }];
    const R = 1.05;
    for (const d of TET4) {
      const k = 0.9 + 0.18 * rnd();
      this.p.push({ x: d.x * R * k, y: d.y * R * k, z: d.z * R * k });
    }
    // Ring cycle 1-2, 2-4, 4-3, 3-1: the four edges of the outer square.
    this.bonds4 = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [2, 4], [4, 3], [3, 1]];
    // The fourth stick of each outer ball: a small ball on its spare corner.
    this.stubs = [];
    for (let i = 1; i <= 4; i++) {
      const nb = this.bonds4.filter(([a, b]) => a === i || b === i).map(([a, b]) => vunit(vsub(this.p[a], this.p[i])));
      const d = vunit(vmul(vadd(vadd(nb[0], nb[1]), nb[2]), -1));
      const at = vadd(this.p[i], vmul(d, 0.5));
      this.p.push(at);
      this.stubs.push({ i, j: this.p.length - 1, d, born: 0 });
    }
    // In the flat world the spoke from the middle ball to ball 4 cannot lie in
    // the plane with the other two, so ball 4 keeps only its two ring bonds and
    // spends its third on its own hydrogen - which is what the edge of a real
    // flat sheet looks like. Its stub therefore stays drawn while the other three
    // fade, so every ball on the sheet still carries exactly three bonds.
    this.bonds3 = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 4], [4, 3], [3, 1]];
    this.keepStub = 3;                    // the hydrogen on ball 4
    this.settled = -1;
  }

  /** Turn the dial: ease the world between the lump and the sheet. */
  set(flat, now) {
    if (this.flat === flat) return;
    this.flat = flat;
    this.settled = -1;
    this.fromU = this.u;
    this.t0 = now;
  }

  step(d) {
    if (this.flat && this.u < 1) {
      this.u = Math.min(1, this.u + d / 1.5);
      if (this.u >= 1 && this.settled < 0) this.settled = d;
    } else if (!this.flat && this.u > 0) {
      this.u = Math.max(0, this.u - d / 1.2);
    }
  }

  /** Where each ball is now: eased out of its old place, dropped into the plane. */
  positions() {
    const e = outBack(Math.max(0, Math.min(1, this.u)));
    return this.p.map((p, i) => {
      const home = { x: p.x, y: p.y, z: p.z };
      const flatP = { x: p.x * (1 + 0.06 * this.u), y: p.y * (1 + 0.06 * this.u), z: 0 };
      const v = vlerp(home, flatP, e);
      return v;
    });
  }

  /** Bonds at the current state; the stubs fade away in the flat world. */
  bonds() { return this.u > 0.5 ? this.bonds3 : this.bonds4; }

  stubAlpha() { return 1 - Math.min(1, this.u * 1.6); }

  /** Is the middle ball enclosed? Four bonds cage it in; three cannot. */
  enclosed() { return this.u < 0.5; }
}

/** Project a lump of atta into a box, the same way as the molecules. */
export function viewLump(world, o) {
  const { yaw, pitch, box } = o;
  const pos = world.positions();
  const all = pos.map((p) => rot(p, yaw, pitch));
  const main = all.slice(0, 5);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const p of main) {
    x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x);
    y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z);
  }
  // The scale has to clear the fourth sticks too, or they run off the canvas.
  let ax0 = x0, ax1 = x1, ay0 = y0, ay1 = y1;
  for (const p of all) {
    ax0 = Math.min(ax0, p.x); ax1 = Math.max(ax1, p.x);
    ay0 = Math.min(ay0, p.y); ay1 = Math.max(ay1, p.y);
  }
  const pad = 18;
  const S = Math.max(10, Math.min((2 * box.hw - 2 * pad) / Math.max(0.3, ax1 - ax0), (2 * box.hh - 2 * pad) / Math.max(0.3, ay1 - ay0)));
  const ox = box.cx - (S * (x0 + x1)) / 2, oy = box.cy + (S * (y0 + y1)) / 2;
  const scr = (p) => ({ x: ox + S * p.x, y: oy - S * p.y, z: p.z });
  const zSpan = Math.max(1e-6, z1 - z0);
  return {
    r: Math.max(16, Math.min(34, S * 0.3)), S, ox, oy,
    nodes: all.map((p, i) => ({ i, ...scr(p), near: (p.z - z0) / zSpan })),
    bonds: world.bonds(),
    stubs: world.stubs,
    keepStub: world.keepStub,
    stubA: world.stubAlpha(),
    flat: world.u > 0.5,
    at(p) { return scr(rot(p, yaw, pitch)); },
  };
}

/** The sheet the lump becomes: the flat patch its five balls now lie in. */
export function drawSheet(ctx, c, v, u) {
  if (u < 0.15) return;
  const pts = v.nodes.slice(0, 5).map((n) => [n.x, n.y]);
  // The hull of the ball centres runs straight along the sticks round the edge,
  // so drawn as it stands the sheet has no visible border at all. Pushed out
  // past the balls, the edge clears them and the sheet reads as a sheet.
  const hull = offsetHull(convexHull(pts), v.r * 1.15);
  if (hull.length < 3) return;
  const ga = ctx.globalAlpha;
  const a = Math.min(1, (u - 0.15) / 0.5);
  ctx.save();
  ctx.beginPath();
  hull.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.globalAlpha = ga * a * 0.9;
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.5);
  ctx.fill();
  ctx.globalAlpha = ga * a;
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 6]);
  ctx.stroke();
  ctx.restore();
}

/**
 * A convex hull grown outward by pad pixels: every edge moves out by pad, so the
 * border clears the balls standing on the corners instead of cutting through
 * them. A vertex-only offset would not do it, since a corner sits further out
 * than its own edges.
 */
function offsetHull(hull, pad) {
  if (!(pad > 0) || hull.length < 3) return hull;
  const area = hull.reduce((s, p, i) => {
    const q = hull[(i + 1) % hull.length];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0);
  const sgn = area >= 0 ? 1 : -1;   // the outward side of the winding it has
  const edges = hull.map((p, i) => {
    const q = hull[(i + 1) % hull.length];
    const dx = q[0] - p[0], dy = q[1] - p[1];
    const L = Math.hypot(dx, dy) || 1;
    return { px: p[0] + (dy / L) * pad * sgn, py: p[1] - (dx / L) * pad * sgn, dx, dy };
  });
  return edges.map((B, i) => {
    const A = edges[(i - 1 + edges.length) % edges.length];
    const den = A.dx * B.dy - A.dy * B.dx;
    if (Math.abs(den) < 1e-9) return hull[i];
    const t = ((B.px - A.px) * B.dy - (B.py - A.py) * B.dx) / den;
    return [A.px + A.dx * t, A.py + A.dy * t];
  });
}

function convexHull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/** The lump: sticks, then the balls far to near. */
export function drawLump(ctx, c, v, o = {}) {
  const stick = mix(c.wood, c.bgDeep, 0.55);
  for (const [i, j] of v.bonds) {
    const a = v.nodes[i], b = v.nodes[j];
    if (a && b) drawStick(ctx, c, a.x, a.y, b.x, b.y, stick, 6);
  }
  for (let k = 0; k < v.stubs.length; k++) {
    const s = v.stubs[k];
    // The one hydrogen the flat sheet cannot do without stays drawn, so ball 4
    // is left with three bonds there like every other ball on the sheet.
    const a0 = k === v.keepStub ? Math.max(v.stubA, 1) : v.stubA;
    if (a0 <= 0.02) continue;
    const a = v.nodes[s.i], b = v.nodes[s.j];
    if (!a || !b) continue;
    ctx.save();
    ctx.globalAlpha *= a0;
    drawStick(ctx, c, a.x, a.y, b.x, b.y, mix(c.wood, c.bgDeep, 0.35), 4);
    drawBall(ctx, c, 'H', b.x, b.y, v.r * 0.42, { face: false, near: b.near });
    ctx.restore();
  }
  // The ball in the middle is drawn last, over the cage that closes round it,
  // so the learner can see that it is the one that is shut in.
  const order = v.nodes.slice(0, v.flat ? 5 : 4).sort((a, b) => a.z - b.z);
  for (const n of order) {
    drawAtta(ctx, c, n.x, n.y, v.r, { face: true, flat: v.flat, near: n.near });
  }
  const mid = v.nodes[0];
  if (mid && !v.flat) drawAtta(ctx, c, mid.x, mid.y, v.r, { face: true, flat: false, near: mid.near, hot: true, ring: c.good });
}


export { W, H, drawCard, drawWall, drawShelf };
