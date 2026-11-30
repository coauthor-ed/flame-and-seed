/**
 * DropletKit - drops on a one-rupee coin, and the molecular cut-away beside it
 * (Book II.3, "The forces between molecules"). The four liquids of the lesson,
 * the four molecules they are made of, the tug lines between those molecules,
 * the coin, the dome of liquid standing on it, the dropper, the polarity dial
 * and the little hand-drawn molecules of the three pulls.
 *
 * Not a scene: nothing here extends a simulation, and no colour is invented -
 * every fill is a theme token or a mix of two of them. Atoms reuse shared/TugKit
 * atomCol(), so an oxygen is the same red here as it was in Book I.3.
 *
 * The liquids and their drop counts are the lesson's own: water 31 (blk-s01 and
 * blk-s04), mustard oil 14 (blk-s01), nail-polish remover 9 (blk-s01). Alcohol is
 * the scene's own 12, which the s05 question quotes. The order follows surface
 * tension (water about 72, oil about 32, acetone about 23 mN/m), so water holds
 * the most drops and the remover the fewest (PM decision Q-03a, 2026-11-09).
 */
import {
  W, H, mulberry32, mix, alpha, lighten, darken, rr, ellipse, pill, font, blob, sparkle,
} from '../shared/StoryKit.js';
import { atomCol } from '../shared/TugKit.js';

// -- The liquids -------------------------------------------------------------------

/**
 * The three pulls, strongest first, between ONE pair of small molecules. `rank`
 * is the course's order, not a measurement. `wide` is the pull of one pair, as a
 * share of a hydrogen bond; a whole liquid's hold (pullOf) is read off its drops
 * instead, and long oil molecules feel many weak tugs at once, so the two orders
 * differ for oil.
 */
export const FORCES = {
  hbond: { name: 'hydrogen bond', short: 'bond', rank: 1, wide: 1.00 },
  dipole: { name: 'dipole force', short: 'dipole', rank: 2, wide: 0.29 },
  disp: { name: 'dispersion force', short: 'dispersion', rank: 3, wide: 0.13 },
};

/**
 * The four liquids, in the order slide blk-l02-03-03-s03 tests them.
 * drops: how many real-sized drops stand on the coin (blk-s01 gives water 31,
 * oil 14 and remover 9; alcohol is the scene's own 12).
 * links: tugs drawn from each molecule. Water donates two hydrogens and accepts
 * at two lone pairs, so four; alcohol donates its one O-H and accepts at two
 * lone pairs, so three; acetone is polar but has no hydrogen to lend, so one;
 * oil has no charged sides at all, so none. The count the lesson gives water,
 * donors plus acceptors, is the count every polar liquid is measured by.
 * tall / spread: how high and how wide the dome stands. A water drop is pulled
 * into a tall narrow bead; a drop of oil has nothing to pull it up, so it lies
 * flat and runs out to the rim. That difference is the whole of the lesson.
 */
export const LIQUIDS = {
  water: {
    key: 'water', name: 'water', chip: 'water', drops: 31, force: 'hbond', links: 4,
    shape: 'water', col: 'water', pos: 2, neg: 1, tall: 1.0, spread: 0.86,
  },
  oil: {
    key: 'oil', name: 'mustard oil', chip: 'mustard oil', drops: 14, force: 'disp', links: 0,
    shape: 'oil', col: 's2', pos: 0, neg: 0, tall: 0.3, spread: 1.0,
  },
  alcohol: {
    key: 'alcohol', name: 'alcohol', chip: 'alcohol', drops: 12, force: 'hbond', links: 3,
    shape: 'alcohol', col: 's3', pos: 1, neg: 1, tall: 0.8, spread: 0.9,
  },
  remover: {
    key: 'remover', name: 'remover', chip: 'remover', drops: 9, force: 'dipole', links: 1,
    shape: 'remover', col: 's5', pos: 1, neg: 1, tall: 0.62, spread: 0.94,
  },
};
export const LIQ_ORDER = ['water', 'oil', 'alcohol', 'remover'];
/** The three-forces slide names three liquids; the fourth is only in the cut-away. */
export const THREE = ['water', 'remover', 'oil'];

export function liqCol(c, key) { return c[LIQUIDS[key].col] ?? c.water; }
export function forceName(key) { return FORCES[LIQUIDS[key].force].name; }
/** How hard this liquid's molecules hold on, as a share of water's. Reads off drops. */
export function pullOf(key) { return LIQUIDS[key].drops / LIQUIDS.water.drops; }

/** The pull between one pair of molecules, as a share of a hydrogen bond. */
export function pairPullOf(key) { return FORCES[LIQUIDS[key].force].wide; }

/**
 * Drops water holds with no partial charges: a small molecule with only the
 * weakest tug holds far less than the long oil molecules. Matches the 4 of the
 * straight-water dial in L02-03-04 (WaterAngleKit coinDrops at 180).
 */
export const ZERO_POLARITY_DROPS = 4;

/** Drops water holds at polarity p (0..1): 31 at full, 4 at zero, fewer than the oil. */
export function dropsForPolarity(p) {
  return Math.round(ZERO_POLARITY_DROPS + (LIQUIDS.water.drops - ZERO_POLARITY_DROPS) * p);
}

// -- Molecules ---------------------------------------------------------------------
// Each shape is a list of atoms in local units (one bond about 16), and each has
// a list of tuggable sites: the point on the molecule that a neighbour grabs.
// charge is +1 (partial positive) or -1 (partial negative) at that site, or 0 for
// a molecule with no charged sides at all.

const WATER_A = (104.5 - 180) / -2;          // half the H-O-H angle off straight up
const ATOMS = {
  water: {
    a: [
      { el: 'O', x: 0, y: 0, r: 12 },
      { el: 'H', x: Math.cos((WATER_A - 90) * Math.PI / 180) * 16, y: Math.sin((WATER_A - 90) * Math.PI / 180) * 16, r: 7 },
      { el: 'H', x: Math.cos((90 - WATER_A) * Math.PI / 180) * 16, y: Math.sin((90 - WATER_A) * Math.PI / 180) * 16, r: 7 },
    ],
    bonds: [[0, 1], [0, 2]],
    sites: [{ ax: 1, dx: -5, dy: -5, ch: 1 }, { ax: 2, dx: 5, dy: -5, ch: 1 }, { ax: 0, dx: 0, dy: 11, ch: -1 }],
  },
  oil: {
    a: [
      { el: 'C', x: -21, y: 0, r: 8 }, { el: 'C', x: -7, y: 10, r: 8 },
      { el: 'C', x: 7, y: 0, r: 8 }, { el: 'C', x: 21, y: 10, r: 8 },
    ],
    bonds: [[0, 1], [1, 2], [2, 3]],
    sites: [{ ax: 0, dx: 0, dy: 0, ch: 0 }, { ax: 3, dx: 0, dy: 0, ch: 0 }],
  },
  alcohol: {
    a: [
      { el: 'C', x: -20, y: 6, r: 8 }, { el: 'C', x: -6, y: -6, r: 8 },
      { el: 'O', x: 9, y: 1, r: 11 }, { el: 'H', x: 22, y: -6, r: 7 },
    ],
    bonds: [[0, 1], [1, 2], [2, 3]],
    sites: [{ ax: 2, dx: 0, dy: -10, ch: -1 }, { ax: 3, dx: 6, dy: -5, ch: 1 }],
  },
  remover: {
    a: [
      { el: 'C', x: -22, y: 3, r: 8 }, { el: 'C', x: -6, y: 0, r: 8 }, { el: 'C', x: 10, y: 3, r: 8 },
      { el: 'O', x: -6, y: -16, r: 11 },
    ],
    bonds: [[0, 1], [1, 2]],
    doubles: [[1, 3]],
    sites: [{ ax: 3, dx: 0, dy: -10, ch: -1 }, { ax: 0, dx: -2, dy: 12, ch: 1 }],
  },
};
export const SHAPE_W = 44, SHAPE_H = 40;      // the box a molecule is drawn in, at s = 1

/** A tiny + or - mark on a molecule's charged corner, on its own opaque plate. */
export function drawChargeMark(ctx, c, x, y, ch, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r + 1.6, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.45);
  ctx.fill();
  ctx.strokeStyle = ch > 0 ? c.s2 : c.s1;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
  if (ch > 0) { ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); }
  ctx.stroke();
  ctx.restore();
}

/**
 * One molecule, centred on (x, y), scaled by s and turned by rot.
 * o: { charges (default true), lock 0..1 (fades the tuggable marks), t, hi }
 */
export function drawMol(ctx, c, kind, x, y, s, rot, o = {}) {
  const m = ATOMS[kind];
  if (!m) return;
  const t = o.t ?? 0;
  const lock = o.lock ?? 1;
  const wob = o.wob ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  if (wob) { ctx.translate(Math.sin(t * 5.1) * wob, Math.cos(t * 4.3) * wob); }
  // Bonds as thick rounded sticks, one dark shade under each.
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass ? mix(c.waste, c.labelMuted, 0.2) : darken(mix(c.waste, c.labelMuted, 0.2), 0.4);
    ctx.lineWidth = pass ? 5 : 3;
    ctx.lineCap = 'round';
    for (const [i, j] of m.bonds) {
      ctx.beginPath();
      ctx.moveTo(m.a[i].x, m.a[i].y);
      ctx.lineTo(m.a[j].x, m.a[j].y);
      ctx.stroke();
    }
    for (const [i, j] of m.doubles ?? []) {
      const A = m.a[i], B = m.a[j];
      const len = Math.hypot(B.x - A.x, B.y - A.y) || 1;
      const nx = -(B.y - A.y) / len * 4, ny = (B.x - A.x) / len * 4;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(A.x + nx * s, A.y + ny * s);
        ctx.lineTo(B.x + nx * s, B.y + ny * s);
        ctx.stroke();
      }
    }
  }
  // Atoms: cushion shade, flat fill, one highlight.
  for (const at of m.a) {
    const col = atomCol(c, at.el);
    ctx.beginPath(); ctx.arc(at.x, at.y + 1.5, at.r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(at.x, at.y, at.r, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, at.x - at.r * 0.34, at.y - at.r * 0.4, at.r * 0.3, at.r * 0.18, -0.5);
    ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  }
  if (o.charges !== false && lock > 0.15) {
    ctx.globalAlpha = Math.max(0, Math.min(1, (lock - 0.15) / 0.5));
    for (const st of m.sites) {
      if (!st.ch) continue;
      drawChargeMark(ctx, c, m.a[st.ax].x + st.dx, m.a[st.ax].y + st.dy, st.ch, 4.2);
    }
    ctx.globalAlpha = 1;
  }
  if (o.hi) {
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** The world position of a molecule's tuggable site, given where the molecule is drawn. */
function siteWorld(mol, r, s, st) {
  const a = ATOMS[mol.kind].a[st.ax];
  const lx = (a.x + st.dx) * 0.82, ly = (a.y + st.dy) * 0.82;
  const cs = Math.cos(r), sn = Math.sin(r);
  return { x: mol.x + (lx * cs - ly * sn) * s, y: mol.y + (lx * sn + ly * cs) * s };
}

/**
 * One pair of molecules, close up: the two facing corners carry opposite partial
 * charges and one thick tug runs between them. Returns the two charge positions
 * so the caller can label them, or null for a molecule with no charged sides.
 * o: { s, t, lock }
 */
export function drawClosePair(ctx, c, kind, cx, cy, t, o = {}) {
  const m = ATOMS[kind];
  const s = o.s ?? 1.5;
  const A = { x: cx - 58, y: cy - 20, kind };
  const B = { x: cx + 58, y: cy + 20, kind };
  const rA = 0.2, rB = 0.2 + Math.PI;
  const sA = m.sites.map((st) => ({ p: siteWorld(A, rA, s, st), ch: st.ch }));
  const sB = m.sites.map((st) => ({ p: siteWorld(B, rB, s, st), ch: st.ch }));
  let best = null, bd = 1e9;
  for (const a of sA) {
    for (const b of sB) {
      if (!a.ch || !b.ch || a.ch === b.ch) continue;
      const d = Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y);
      if (d < bd) { bd = d; best = [a, b]; }
    }
  }
  if (!best) {
    // No charged sides (oil): the pair still sits together, with a faint tug
    // between whichever two atoms happen to be nearest.
    let pa = 0, pb = 0, bd = 1e9;
    m.a.forEach((u, i) => m.a.forEach((v, j) => {
      const d = Math.hypot(B.x + v.x * s - (A.x + u.x * s), B.y + v.y * s - (A.y + u.y * s));
      if (d < bd) { bd = d; pa = i; pb = j; }
    }));
    best = [
      { p: { x: A.x + m.a[pa].x * s, y: A.y + m.a[pa].y * s }, ch: 0 },
      { p: { x: B.x + m.a[pb].x * s, y: B.y + m.a[pb].y * s }, ch: 0 },
    ];
  }
  drawTug(ctx, c, best[0].p.x, best[0].p.y, best[1].p.x, best[1].p.y, {
    k: o.lock ?? 1, t, disp: !best[0].ch, ph: 0.8, fade: 1,
  });
  drawMol(ctx, c, kind, A.x, A.y, s, rA, { t, lock: o.lock ?? 1 });
  drawMol(ctx, c, kind, B.x, B.y, s, rB, { t, lock: o.lock ?? 1 });
  if (!best[0].ch) return null;
  return { plus: best[0].ch > 0 ? best[0].p : best[1].p, minus: best[0].ch > 0 ? best[1].p : best[0].p };
}

/** A tug between two molecules: the strongest is a solid bright line, the weakest a faint flicker. */export function drawTug(ctx, c, x1, y1, x2, y2, o = {}) {
  const k = o.k ?? 1;
  const t = o.t ?? 0;
  const disp = o.disp;
  ctx.save();
  ctx.lineCap = 'round';
  if (disp) {
    ctx.setLineDash([5, 6]);
    ctx.globalAlpha = (0.3 + 0.35 * Math.abs(Math.sin(t * 1.7 + (o.ph ?? 0)))) * k;
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2.5;
  } else {
    ctx.globalAlpha = (0.5 + 0.5 * k) * (o.fade ?? 1);
    ctx.strokeStyle = k > 0.6 ? c.accent : mix(c.s5, c.accent, 0.35);
    ctx.lineWidth = k > 0.6 ? 3.5 : 3;
  }
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

/**
 * A field of molecules in a box, each with tugs to its neighbours.
 * set(kind, lock) swaps the liquid; lock 0 lets every molecule slide free.
 * o.cols/rows/box set the grid; the field keeps the homes so a dial turning back
 * up eases the molecules home rather than teleporting them.
 */
export class MoleculeField {
  constructor(o = {}) {
    this.box = o.box ?? { x: 16, y: 52, w: 300, h: 248 };
    this.cols = o.cols ?? 4;
    this.rows = o.rows ?? 3;
    this.pad = o.pad ?? 34;
    this.scale = o.scale ?? 0.78;
    this.stagger = o.stagger ?? 0;   // odd rows shift sideways, the way a liquid packs
    this.reach = o.reach ?? 0;       // 0: one step of the grid, so a web not a mesh
    this.kind = 'water';
    this.lock = 1;
    this.mols = [];
    this.ripple = -1;             // seconds since a drop landed, -1 for none
    this.rippleAt = { x: 0, y: 0 };
    this._rnd = mulberry32(11);    // the same walk every time, so two runs compare
    this._turn = 0;
    this._place();
  }

  _place() {
    // Reseeded every time: the packing, and so every molecule's heading, is the
    // same whatever the field did before. Otherwise the same beat reached by a
    // different route lands the molecules facing different ways.
    this._rnd = mulberry32(11);
    const { x, y, w, h } = this.box;
    const pad = this.pad;
    // A staggered row is shifted half a step to the right, so the step has to be
    // solved against the shifted width or the last molecule of that row is
    // placed outside the box. A molecule whose home is outside the wall sits on
    // the wall being pushed at it every frame, and its heading flips as many
    // times as the frames happen to run - so the same beat looks different
    // depending on how the learner got to it.
    const dx = (w - pad * 2) / Math.max(1, this.cols - 1 + this.stagger * 0.5);
    const dy = (h - pad * 2) / Math.max(1, this.rows - 1);
    this.mols = [];
    for (let r = 0; r < this.rows; r++) {
      for (let k = 0; k < this.cols; k++) {
        const off = r % 2 ? this.stagger * dx * 0.5 : 0;
        const hx = x + pad + (this.cols === 1 ? 0 : k * dx) + off;
        const hy = y + pad + (this.rows === 1 ? 0 : r * dy);
        this.mols.push({
          hx, hy, x: hx, y: hy, vx: 0, vy: 0,
          ph: this.mols.length * 1.7, turn: this._rnd() * 6.28,
        });
      }
    }
  }

  set(kind, lock) {
    if (kind && kind !== this.kind) {
      this.kind = kind;
      this._place();               // a new liquid gets its own packing
    }
    if (lock != null) this.lock = lock;
  }

  /** A drop landed on the dome: run a ripple out through the cut-away from the far side. */
  ping() { this.ripple = 0; this.rippleAt = { x: this.box.x + this.box.w, y: this.box.y + this.box.h / 2 }; }

  /** True only while a ripple is running: the slow jostle is idle decoration. */
  get moving() { return this.ripple >= 0; }

  step(d) {
    const free = 1 - this.lock;
    // Only a field that has lost its hold walks at all; a locked one stands still.
    if (free > 0.02) {
      this._turn += d;
      if (this._turn > 0.9) {       // a new heading for every molecule, about once a second
        this._turn = 0;
        for (const m of this.mols) m.turn += (this._rnd() - 0.5) * 1.5;
      }
    }
    // The bounce margin must stay inside the placement margin, or a molecule
    // sitting at home reads as outside and the reflection never settles.
    const pad = Math.max(4, this.pad * 0.5);
    for (const m of this.mols) {
      // Free molecules walk; locked ones are pulled home. Both are bounded.
      m.x += Math.cos(m.turn) * 15 * free * d + (m.hx - m.x) * Math.min(1, d * (0.9 + 7 * this.lock));
      m.y += Math.sin(m.turn) * 15 * free * d + (m.hy - m.y) * Math.min(1, d * (0.9 + 7 * this.lock));
      if (m.x < this.box.x + pad) { m.x = this.box.x + pad; m.turn = Math.PI - m.turn; }
      if (m.x > this.box.x + this.box.w - pad) { m.x = this.box.x + this.box.w - pad; m.turn = Math.PI - m.turn; }
      if (m.y < this.box.y + pad) { m.y = this.box.y + pad; m.turn = -m.turn; }
      if (m.y > this.box.y + this.box.h - pad) { m.y = this.box.y + this.box.h - pad; m.turn = -m.turn; }
    }
    if (this.ripple >= 0) {
      this.ripple += d;
      if (this.ripple > 1.1) this.ripple = -1;
    }
  }

  /** World position of a tuggable site on molecule i. */
  siteAt(i, k) {
    const m = ATOMS[this.kind];
    const st = m.sites[k % m.sites.length];
    const a = this.mols[i];
    const b = m.a[st.ax];
    return { x: a.x + (b.x + st.dx) * 0.82, y: a.y + (b.y + st.dy) * 0.82 };
  }

  /**
   * Tugs: one line per neighbouring pair. Every tug runs from a partially
   * positive corner to a partially negative one, never like to like, which is
   * what slide blk-l02-03-03-s04 describes.
   */
  _tugs() {
    const liq = LIQUIDS[this.kind];
    const n = this.mols.length;
    const out = [];
    if (!liq.links) {
      // Oil: no charged sides, so the tugs are just neighbours, faint and flickering.
      for (let i = 0; i < n; i++) {
        let best = -1, bd = 1e9;
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const d = Math.hypot(this.mols[j].x - this.mols[i].x, this.mols[j].y - this.mols[i].y);
          if (d < bd) { bd = d; best = j; }
        }
        if (best >= 0) out.push({ i, j: best, si: 0, sj: 0, disp: true, ph: this.mols[i].ph });
      }
      return out;
    }
    const sites = ATOMS[this.kind].sites;
    const pos = sites.filter((st) => st.ch > 0).map((st) => sites.indexOf(st));
    const neg = sites.filter((st) => st.ch < 0).map((st) => sites.indexOf(st));
    if (!pos.length || !neg.length) return out;
    const reach = this.reach || (Math.min(
      (this.box.w - this.pad * 2) / Math.max(1, this.cols - 1),
      (this.box.h - this.pad * 2) / Math.max(1, this.rows - 1)) * 1.2);
    for (let i = 0; i < n; i++) {
      const near = [];
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const d = Math.hypot(this.mols[j].x - this.mols[i].x, this.mols[j].y - this.mols[i].y);
        if (d < reach) near.push({ j, d });
      }
      near.sort((p, q) => p.d - q.d);
      for (let k = 0; k < Math.min(liq.links, near.length); k++) {
        out.push({ i, j: near[k].j, si: pos[k % pos.length], sj: neg[k % neg.length], ph: this.mols[i].ph });
      }
    }
    return out;
  }

  draw(ctx, c, t) {
    const liq = LIQUIDS[this.kind];
    const rot = this.kind === 'water' ? 0.15 : 0;
    // One line per pair: a pair already drawn from either end is skipped.
    const seen = new Set();
    if (this.lock > 0.04) {
      for (const tg of this._tugs()) {
        const key = tg.i < tg.j ? `${tg.i}-${tg.j}` : `${tg.j}-${tg.i}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const A = this.siteAt(tg.i, tg.si);
        const B = this.siteAt(tg.j, tg.sj);
        drawTug(ctx, c, A.x, A.y, B.x, B.y, {
          k: this.lock * (liq.force === 'dipole' ? 0.55 : 1), t,
          disp: tg.disp, ph: tg.ph, fade: 0.12 + 0.88 * this.lock,
        });
      }
    }
    this.mols.forEach((m, i) => {
      const wob = (1 - this.lock) * 1.2;
      drawMol(ctx, c, this.kind, m.x, m.y, this.scale, rot + Math.sin(t * 0.6 + m.ph) * 0.05, { t, lock: this.lock, wob });
    });
    if (this.ripple >= 0) {
      const u = this.ripple / 1.1;
      ctx.save();
      ctx.globalAlpha = (1 - u) * 0.5;
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.5;
      for (const m of this.mols) {
        const d = Math.hypot(m.x - this.rippleAt.x, m.y - this.rippleAt.y);
        if (d < u * 320) {
          ctx.beginPath();
          ctx.arc(m.x, m.y, 20 + u * 10, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
}

// -- The coin and the dome ----------------------------------------------------------

export const COIN_R = 56;

/** The one-rupee coin, seen from above, with its raised rim and a soft shadow. */
export function drawCoin(ctx, c, x, y, r = COIN_R) {
  const steel = mix(c.labelMuted, c.bgSurface, 0.18);
  ellipse(ctx, x, y + 5, r + 4, r + 2);
  ctx.fillStyle = alpha(c.bgDeep, 0.45);
  ctx.fill();
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(steel, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = steel; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r - 7, 0, Math.PI * 2);
  ctx.strokeStyle = darken(steel, 0.25);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r - 13, 0, Math.PI * 2);
  ctx.strokeStyle = lighten(steel, 0.28);
  ctx.lineWidth = 2;
  ctx.stroke();
  // The numeral, embossed: a stem with its flag and foot, cut in strokes.
  const cut = darken(steel, 0.4);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = cut;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 9); ctx.lineTo(x - 3, y - 13); ctx.lineTo(x - 3, y + 12);
  ctx.moveTo(x - 10, y + 12); ctx.lineTo(x + 4, y + 12);
  ctx.stroke();
  ctx.strokeStyle = lighten(steel, 0.4);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 1, y - 12); ctx.lineTo(x - 1, y + 10);
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, x - r * 0.42, y - r * 0.46, r * 0.3, r * 0.16, -0.6);
  ctx.fillStyle = lighten(steel, 0.45);
  ctx.fill();
}

/**
 * The dome of liquid standing on the coin. First it spreads out to its own rim,
 * then it climbs: the first 45% of the drops widen the puddle, the rest raise
 * it. tall and spread belong to the liquid, so water ends up a proud dome and
 * oil a flat lens that has run out to the edge of the coin.
 */
export function capFor(n, cap, r = COIN_R, tall = 1, spread = 0.86) {
  const f = Math.max(0, Math.min(1, n / cap));
  if (f <= 0) return { a: 0, h: 0 };
  const wide = 0.45;
  const a = r * spread * Math.min(1, 0.26 + 0.74 * Math.pow(Math.min(1, f / wide), 0.55));
  const climb = Math.max(0, (f - wide) / (1 - wide));
  const h = a * 0.85 * tall * (f <= wide ? 0.14 : Math.pow(climb, 0.7));
  return { a, h };
}

/** The dome's outline: a rounded shoulder each side, a shallow top, and a base
 *  bowed down so the puddle reads as a lens lying on the coin. */
function domePath(ctx, x, yBase, h, a) {
  const sh = h * 0.6, tw = a * 0.3;
  ctx.beginPath();
  ctx.moveTo(x - a, yBase);
  ctx.quadraticCurveTo(x - a, yBase - sh, x - tw, yBase - h);
  ctx.quadraticCurveTo(x, yBase - h - h * 0.08, x + tw, yBase - h);
  ctx.quadraticCurveTo(x + a, yBase - sh, x + a, yBase);
  ctx.quadraticCurveTo(x, yBase + a * 0.62, x - a, yBase);
  ctx.closePath();
}

/** The dome's rim, stroked without the flat base chord. */
function domeRim(ctx, x, yBase, h, a) {
  const sh = h * 0.6, tw = a * 0.3;
  ctx.beginPath();
  ctx.moveTo(x - a, yBase);
  ctx.quadraticCurveTo(x - a, yBase - sh, x - tw, yBase - h);
  ctx.quadraticCurveTo(x, yBase - h - h * 0.08, x + tw, yBase - h);
  ctx.quadraticCurveTo(x + a, yBase - sh, x + a, yBase);
}

/**
 * The dome itself, clipped to the coin so the liquid never runs off the metal:
 * a cushion shade underneath, the flat body, a lit rim and one highlight.
 * o: { x, yBase, a, h, col, rCoin, ripple (0..1 or null) }
 */
export function drawDome(ctx, c, o) {
  const { x, yBase, a, h, col, rCoin } = o;
  ctx.save();
  if (rCoin) {
    ctx.beginPath();
    ctx.arc(x, yBase, rCoin - 1, 0, Math.PI * 2);
    ctx.clip();
  }
  if (h <= 1.2) {
    ellipse(ctx, x, yBase + 1, a, Math.max(2, a * 0.09));
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    ellipse(ctx, x, yBase - 1, a, Math.max(2, a * 0.09));
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
    return;
  }
  domePath(ctx, x, yBase + 4, h, a);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  domePath(ctx, x, yBase, h, a);
  ctx.fillStyle = col;
  ctx.fill();
  // The meniscus: the rim of the dome catches the light all the way round.
  ctx.save();
  ctx.strokeStyle = lighten(col, 0.42);
  ctx.lineWidth = 2.5;
  domeRim(ctx, x, yBase, h, a);
  ctx.stroke();
  ctx.restore();
  // One highlight arc on the upper-left shoulder.
  ctx.save();
  ctx.strokeStyle = alpha(lighten(col, 0.8), 0.8);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - a * 0.64, yBase - h * 0.3);
  ctx.quadraticCurveTo(x - a * 0.52, yBase - h * 0.78, x - a * 0.16, yBase - h * 0.92);
  ctx.stroke();
  ctx.restore();
  if (o.ripple != null) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - o.ripple) * 0.75;
    ctx.strokeStyle = lighten(col, 0.6);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(x, yBase, a + o.ripple * 40, (a + o.ripple * 40) * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** The dropper hanging into frame. Its tip is where every falling bead starts. */
export function drawDropper(ctx, c, x, yTip, o = {}) {
  const t = o.t ?? 0;
  const glass = mix(c.glass, c.bgSurface, 0.12);
  ctx.save();
  // Barrel.
  ctx.beginPath();
  ctx.moveTo(x - 13, -20);
  ctx.lineTo(x + 13, -20);
  ctx.lineTo(x + 5, yTip - 16);
  ctx.lineTo(x - 5, yTip - 16);
  ctx.closePath();
  ctx.fillStyle = darken(glass, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 11, -22);
  ctx.lineTo(x + 11, -22);
  ctx.lineTo(x + 4, yTip - 18);
  ctx.lineTo(x - 4, yTip - 18);
  ctx.closePath();
  ctx.fillStyle = glass;
  ctx.fill();
  // The liquid inside, sloshing a little.
  const lvl = yTip - 18 - (o.fill ?? 0.45) * 30;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 11, lvl, 22, yTip - 18 - lvl + 2);
  ctx.clip();
  ctx.fillStyle = o.col ?? c.water;
  ctx.fillRect(x - 12, lvl + Math.sin(t * 3) * 1.2, 24, 40);
  ctx.restore();
  // Nipple and the bead waiting on it.
  ctx.beginPath();
  ctx.moveTo(x - 4, yTip - 18);
  ctx.lineTo(x + 4, yTip - 18);
  ctx.lineTo(x + 1.5, yTip);
  ctx.lineTo(x - 1.5, yTip);
  ctx.closePath();
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = darken(glass, 0.3);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (o.bead) {
    const by = yTip + 7 + (o.beadDrop ?? 0);
    ellipse(ctx, x, by, 6, 7.5);
    ctx.fillStyle = darken(o.col ?? c.water, 0.3);
    ctx.fill();
    ellipse(ctx, x, by - 1, 5, 6.2);
    ctx.fillStyle = o.col ?? c.water;
    ctx.fill();
  }
  ctx.restore();
}

// -- The polarity dial -------------------------------------------------------------

/**
 * Kabir's dial: a knob whose needle points at p (0..1) on a marked track, zero
 * at the left of the sweep and full at the right. o: { locked, col, t }
 */
export function drawDial(ctx, c, x, y, r, p, o = {}) {
  const col = o.col ?? c.accent;
  const t = o.t ?? 0;
  const face = mix(c.bgSurface, c.raised, 0.5);
  const a0 = Math.PI * 0.78, a1 = Math.PI * 2.22;      // the sweep, left round to right
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(face, 0.35);
  ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r - 3, 0, Math.PI * 2);
  ctx.fillStyle = face;
  ctx.fill();
  // Track.
  ctx.save();
  ctx.strokeStyle = darken(face, 0.5);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, r - 9, a0, a1);
  ctx.stroke();
  // How much polarity is left: the arc fills from the zero end.
  ctx.strokeStyle = o.locked ? mix(col, c.bgSurface, 0.6) : col;
  ctx.beginPath();
  ctx.arc(x, y, r - 9, a0, a0 + (a1 - a0) * p);
  ctx.stroke();
  ctx.restore();
  // Ticks at each end and in the middle.
  ctx.save();
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 2;
  for (const f of [0, 0.5, 1]) {
    const a = a0 + (a1 - a0) * f;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 14), y + Math.sin(a) * (r - 14));
    ctx.lineTo(x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5));
    ctx.stroke();
  }
  ctx.restore();
  // Needle.
  const ang = a0 + (a1 - a0) * p;
  ctx.save();
  ctx.strokeStyle = o.locked ? mix(c.labelMuted, c.bgSurface, 0.4) : col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(ang) * (r - 12), y + Math.sin(ang) * (r - 12));
  ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fillStyle = o.locked ? mix(c.labelMuted, c.bgSurface, 0.4) : col;
  ctx.fill();
  ctx.restore();
  if (o.locked) drawPadlock(ctx, c, x + r * 0.72, y - r * 0.72, 11);  if (o.t != null) {
    ctx.save();
    ctx.strokeStyle = lighten(col, 0.5);
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r + 5 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/** A small padlock, for the dial the lesson has not unlocked yet. */
export function drawPadlock(ctx, c, x, y, s) {
  ctx.save();
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.45, s * 0.45, Math.PI, 0);
  ctx.stroke();
  rr(ctx, x - s * 0.6, y - s * 0.45, s * 1.2, s * 0.95, 3);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.restore();
}

/** A tick or a cross drawn as strokes, never as a glyph the font may not have. */
export function drawMark(ctx, c, x, y, r, ok) {
  ctx.save();
  ctx.strokeStyle = ok ? c.good : c.bad;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y);
    ctx.lineTo(x - r * 0.1, y + r * 0.38);
    ctx.lineTo(x + r * 0.5, y - r * 0.36);
  } else {
    ctx.moveTo(x - r * 0.38, y - r * 0.38); ctx.lineTo(x + r * 0.38, y + r * 0.38);
    ctx.moveTo(x + r * 0.38, y - r * 0.38); ctx.lineTo(x - r * 0.38, y + r * 0.38);
  }
  ctx.stroke();
  ctx.restore();
}

/** Four little squares, filled to n: how many tugs each molecule shows. */
export function drawLinkSquares(ctx, c, x, y, n, col, size = 12, gap = 6) {
  for (let i = 0; i < 4; i++) {
    const on = i < n;
    rr(ctx, x + i * (size + gap), y, size, size, 3);
    ctx.fillStyle = on ? col : mix(c.bgSurface, c.stroke, 0.4);
    ctx.fill();
    if (on) {
      ctx.fillStyle = alpha(c.bgDeep, 0.55);
      ctx.fillRect(x + i * (size + gap) + 4, y + 4, size - 8, 2.5);
    }
  }
}

/** A horizontal pull bar, filled to f of its width. */
export function drawPullBar(ctx, c, x, y, w, h, f, col) {
  rr(ctx, x, y + 2, w, h, h / 2);
  ctx.fillStyle = darken(mix(c.bgSurface, c.raised, 0.5), 0.3);
  ctx.fill();
  const fw = Math.max(h, w * Math.max(0, Math.min(1, f)));
  rr(ctx, x, y, fw, h, h / 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fillRect(x + 3, y + 2, Math.max(2, fw - 6), 2);
}

// -- Props ---------------------------------------------------------------------------

/** A steel tumbler of water, for the what-if's reference reading. */
export function drawTumbler(ctx, c, x, y, w, h, col) {
  const glass = mix(c.glass, c.bgSurface, 0.1);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h);
  ctx.lineTo(x + w / 2, y - h);
  ctx.lineTo(x + w / 2 - 4, y);
  ctx.lineTo(x - w / 2 + 4, y);
  ctx.closePath();
  ctx.fillStyle = darken(glass, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 2, y - h + 2);
  ctx.lineTo(x + w / 2 - 2, y - h + 2);
  ctx.lineTo(x + w / 2 - 5, y - 2);
  ctx.lineTo(x - w / 2 + 5, y - 2);
  ctx.closePath();
  ctx.fillStyle = glass;
  ctx.fill();
  const lvl = y - h * 0.66;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - w / 2 + 3, lvl, w - 6, h);
  ctx.clip();
  ctx.fillStyle = col;
  ctx.fillRect(x - w, lvl, w * 2, h);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fillRect(x - w, lvl, w * 2, 3);
  ctx.restore();
  ctx.strokeStyle = darken(glass, 0.35);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h);
  ctx.lineTo(x - w / 2 + 4, y);
  ctx.moveTo(x + w / 2, y - h);
  ctx.lineTo(x + w / 2 - 4, y);
  ctx.stroke();
  ctx.restore();
}

/**
 * A pot of dal with a bead of ghee riding on top, and the water molecules
 * crowding in underneath it. u 0..1 is how far the ghee has been pushed up
 * from a flat film into a proud bead, and the water closes in as it rises.
 */
export function drawDalPot(ctx, c, x, y, w, h, t, u) {
  const pot = mix(c.s5, c.bgSurface, 0.2);
  const dal = mix(c.waste, c.s2, 0.3);        // thick brown lentils
  const ghee = lighten(c.warning, 0.25);      // bright yellow fat, so it reads on top
  const lvl = y - h * 0.34;
  ctx.save();
  // Pot: a wide aluminium kadhai, seen from just above the rim.
  const body = (inset, colr) => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + inset, y - h);
    ctx.lineTo(x + w / 2 - inset, y - h);
    ctx.lineTo(x + w / 2 - 15 - inset, y);
    ctx.lineTo(x - w / 2 + 15 + inset, y);
    ctx.closePath();
    ctx.fillStyle = colr;
    ctx.fill();
  };
  body(4, darken(pot, 0.35));
  body(0, pot);
  ctx.fillStyle = lighten(pot, 0.38);
  ctx.fillRect(x - w / 2 + 12, y - h + 9, 8, h - 22);
  // The rim, and the dal inside it a little below.
  ctx.beginPath();
  ctx.ellipse(x, y - h, w / 2, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = lighten(pot, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - h, w / 2 - 7, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(pot, c.bgDeep, 0.35);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 8, y - h);
  ctx.lineTo(x + w / 2 - 8, y - h);
  ctx.lineTo(x + w / 2 - 21, y);
  ctx.lineTo(x - w / 2 + 21, y);
  ctx.closePath();
  ctx.clip();
  // The body of the dal, then its surface seen from just above the rim.
  ctx.beginPath();
  ctx.moveTo(x - w, lvl);
  ctx.lineTo(x + w, lvl);
  ctx.lineTo(x + w, y + 8);
  ctx.lineTo(x - w, y + 8);
  ctx.closePath();
  ctx.fillStyle = dal;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, lvl, w / 2 - 16, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = lighten(dal, 0.22);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, lvl + 5, w / 2 - 16, 17, 0, 0, Math.PI);
  ctx.fillStyle = darken(dal, 0.22);
  ctx.fill();
  ctx.restore();
  // The water crowding in under the ghee: a tightening row, each molecule
  // holding its neighbours, and no gap anywhere near the bead.
  const n = 5;
  const step = 52 - 14 * u;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 10, y - h);
  ctx.lineTo(x + w / 2 - 10, y - h);
  ctx.lineTo(x + w / 2 - 22, y);
  ctx.lineTo(x - w / 2 + 22, y);
  ctx.closePath();
  ctx.clip();
  for (let i = 0; i < n; i++) {
    const mx = x + (i - (n - 1) / 2) * step;
    const my = lvl + 4 + Math.abs(i - (n - 1) / 2) * 1.5;
    if (i < n - 1) drawTug(ctx, c, mx + 15, my, mx + step - 15, my, { k: 0.9, t });
    drawMol(ctx, c, 'water', mx, my, 0.66, 0.2, { t, lock: 1 });
  }
  ctx.restore();
  // The ghee, squeezed out of the dal into a proud bead, with a face on it.
  const br = 15 + 8 * u;
  const by = lvl - 6 - u * 30;
  const wob = 0.03 + 0.04 * u;
  blob(ctx, x, by + 3, br, br * 0.88, 7, wob, t * 1.4);
  ctx.fillStyle = darken(ghee, 0.35);
  ctx.fill();
  blob(ctx, x, by, br, br * 0.88, 7, wob, t * 1.4);
  ctx.fillStyle = ghee;
  ctx.fill();
  ctx.strokeStyle = darken(ghee, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, x - br * 0.32, by - br * 0.42, br * 0.3, br * 0.16, -0.5);
  ctx.fillStyle = lighten(ghee, 0.5);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, x + sgn * br * 0.3, by - br * 0.08, 2.6, 3.2);
    ctx.fillStyle = darken(ghee, 0.75);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, by + br * 0.26, br * 0.28, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(ghee, 0.62);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  return { ghee: { x, y: by, r: br }, dal: lvl };
}

// -- Layout shared by the observe scene and the what-if ------------------------------

export const LAY = {
  cut: { x: 16, y: 52, w: 300, h: 264 },
  coin: { x: 332, y: 52, w: 332, h: 264 },
  force: { x: 16, y: 332, w: 300, h: 84 },
  rec: { x: 332, y: 332, w: 332, h: 168 },
  dropper: { x: 498, tip: 48 },
  coinC: { x: 498, y: 224, r: 54 },
  recRows: { x: 332, y0: 378, dy: 32, h: 32 },
};
