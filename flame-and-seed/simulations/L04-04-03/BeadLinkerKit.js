/**
 * BeadLinkerKit - the glucose-bead linker model for L04-04-03 (Same bead,
 * different link). One glucose ring, the two ways the bridging oxygen can
 * point off it, and the chain shapes those links make: a coil (starch), a flat
 * ribbon of flipped rings (cellulose), a bushy branched tree (glycogen), and
 * several flat ribbons stacked with hydrogen bonds between them (fibre).
 *
 * Not a scene: no class here extends StoryScene, so the check runner sees
 * through it. Colours are the theme's only (c.broth is the course's glucose
 * colour, the same one WaterKit's hexokinase uses), plus mix/lighten/darken.
 *
 * The link is drawn in world space, the ring's own turn is drawn on its body:
 * alpha leaves the bridging oxygen below every ring (rings all alike), beta
 * leaves it above, and because every other beta ring is turned over, the
 * oxygens end up alternating above and below a chain that lies dead flat.
 */
import { W, H, mix, lighten, darken, alpha, rr, ellipse, pill, outBack } from '../shared/StoryKit.js';

export const N_BEADS = 100;        // the Lens says a hundred are shown
export const BEADS_PER_TURN = 28;  // amylose is 6; 28 keeps a hundred rings on screen
export const BEAD_DT = 0.022;     // seconds between beads on a plain chain (100 in 2.2 s)
export const ROW_GAP_S = 0.45;    // seconds between one stacked chain and the next

// -- one bead ----------------------------------------------------------------

function hexPath(ctx, x, y, r, ox = 0, oy = 0) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r + ox, py = y + Math.sin(a) * r + oy;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

/**
 * A glucose ring: flat hexagon, one darker cushion, one lighter core and a
 * highlight. o: { rot, turn (0..1, the beta flip), detail, face, dim, arm }
 * The small white stub on top is the part that makes the ring lopsided, so a
 * turned-over ring is visible as a turned-over ring.
 */
export function drawBead(ctx, c, x, y, r, o = {}) {
  const turn = o.turn ?? 0;
  const rot = (o.rot ?? 0) + turn * Math.PI;
  const dim = o.dim ?? 0;
  const body = dim > 0 ? mix(c.bgDeep, c.broth, 1 - 0.5 * dim) : c.broth;
  const detail = o.detail !== false && r >= 7;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  hexPath(ctx, 0, 0, r, 2.5, 3.5);
  ctx.fillStyle = darken(body, 0.38);
  ctx.fill();
  hexPath(ctx, 0, 0, r);
  ctx.fillStyle = body;
  ctx.fill();
  if (detail) {
    hexPath(ctx, 0, 0, r * 0.6);
    ctx.fillStyle = lighten(body, 0.32);
    ctx.fill();
    ellipse(ctx, -r * 0.34, -r * 0.4, r * 0.26, r * 0.14, -0.5);
    ctx.fillStyle = lighten(body, 0.62);
    ctx.fill();
    // the lopsided part: a white knob on the upper-right shoulder, so a ring
    // that has been turned over is a ring you can see has been turned over
    const kx = Math.cos(-0.95) * r, ky = Math.sin(-0.95) * r;
    ctx.beginPath();
    ctx.arc(kx, ky + 1.5, r * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.label, 0.42);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(kx, ky, r * 0.27, 0, Math.PI * 2);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  if (o.face) drawBeadFace(ctx, c, r, body);
  ctx.restore();
}

/** Eyes and a mouth on a big ring, so the bead reads as a character. */
function drawBeadFace(ctx, c, r, body) {
  const ink = darken(body, 0.75);
  for (const s of [-1, 1]) {
    ellipse(ctx, s * r * 0.26, -r * 0.06, r * 0.11, r * 0.15);
    ctx.fillStyle = ink;
    ctx.fill();
    ellipse(ctx, s * r * 0.26 - r * 0.04, -r * 0.12, r * 0.05, r * 0.06);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, r * 0.14, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const s of [-1, 1]) {
    ellipse(ctx, s * r * 0.44, r * 0.2, r * 0.14, r * 0.09);
    ctx.fillStyle = alpha(darken(c.s4, 0.1), 0.5);
    ctx.fill();
  }
}

/** The glycosidic bridge: two stubs off the rings and the oxygen between them. */
function linkGeom(a, b, side, r, off) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L;
  const reach = Math.min(r * 0.9, L * 0.4);
  // the bridging oxygen sits off the chain line, half way along the bridge, so
  // the bridge is a clean elbow: ring, oxygen, ring. Never a line over a ring.
  return {
    ax: a.x + ux * reach, ay: a.y + uy * reach,
    bx: b.x - ux * reach, by: b.y - uy * reach,
    ox: (a.x + b.x) / 2 - uy * side * off * r,
    oy: (a.y + b.y) / 2 + ux * side * off * r,
  };
}

export function sideFor(kind, i) {
  if (kind === 'beta') return i % 2 === 0 ? -1 : 1;   // up, down, up, down
  return 1;                                            // alpha: the oxygen always hangs below
}

export function drawLink(ctx, c, a, b, side, r, o = {}) {
  const detail = o.detail !== false && r >= 7;
  const off = detail ? 1.2 : 0.85;
  const g = linkGeom(a, b, side, r, off);
  ctx.save();
  ctx.strokeStyle = o.col ?? c.accent;
  ctx.lineWidth = detail ? 3 : 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  linkPath(ctx, g, detail);
  ctx.stroke();
  if (detail) oxygenDot(ctx, g.ox, g.oy, r * 0.4, o.col ?? c.accent);
  ctx.restore();
}

function linkPath(ctx, g, detail) {
  ctx.moveTo(g.ax, g.ay);
  ctx.lineTo(g.ox, g.oy);
  ctx.lineTo(g.bx, g.by);
}

/** The bridging oxygen: a dark cushion under a lighter ball. */
function oxygenDot(ctx, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y + 1.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.35);
  ctx.fill();
}

/** A whole chain's bridges in one path, so four hundred links cost one stroke. */
export function drawLinks(ctx, c, beads, first, r, sideAt, o = {}) {
  if (beads.length < 2) return;
  const detail = o.detail !== false && r >= 7;
  ctx.save();
  ctx.strokeStyle = o.col ?? c.accent;
  ctx.lineWidth = detail ? 3 : 2.5;
  ctx.lineCap = 'round';
  const off = detail ? 1.2 : 0.85;
  ctx.beginPath();
  for (let i = 1; i < beads.length; i++) {
    if (beads[i].ci !== beads[i - 1].ci) continue;
    linkPath(ctx, linkGeom(beads[i - 1], beads[i], sideAt(first + i - 1), r, off), detail);
  }
  ctx.stroke();
  if (detail) {
    for (let i = 1; i < beads.length; i++) {
      if (beads[i].ci !== beads[i - 1].ci) continue;
      const g = linkGeom(beads[i - 1], beads[i], sideAt(first + i - 1), r, off);
      oxygenDot(ctx, g.ox, g.oy, r * 0.4, o.col ?? c.accent);
    }
  }
  ctx.restore();
}

// -- chain layouts -----------------------------------------------------------

function coilLayout(n, box, o) {
  const per = o.perTurn ?? BEADS_PER_TURN;
  const dx = n > 1 ? box.w / (n - 1) : 0;
  const amp = Math.min(o.amp ?? box.h * 0.3, box.h / 2 - 8, (per * dx) * 0.42);
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / per) * Math.PI * 2;
    out.push({
      x: box.x + i * dx,
      y: box.y + box.h / 2 + amp * Math.sin(a),
      rot: (i / per) * Math.PI * 0.34,
      turn: 0,
      ci: 0,
      dim: Math.max(0, -Math.cos(a)) * 0.9,
      scale: 1 - 0.15 * Math.max(0, -Math.cos(a)),
    });
  }
  return { beads: out, r: o.r ?? 5.5, chains: 1 };
}

function flatLayout(n, box, o) {
  const dx = n > 1 ? box.w / (n - 1) : 0;
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({ x: box.x + i * dx, y: box.y + box.h / 2, rot: 0, turn: i % 2, ci: 0, dim: 0, scale: 1 });
  }
  return { beads: out, r: o.r ?? (o.rows > 1 ? 5 : 6.5), chains: 1 };
}

/** Several flat chains stacked, with room between them for the hydrogen bonds. */
function rowLayout(n, box, o) {
  const rows = o.rows ?? 4;
  const gap = box.h / (rows + 1);
  const beads = [], owner = [];
  for (let s = 0; s < rows; s++) {
    const lay = flatLayout(n, { x: box.x, y: box.y + gap * (s + 1), w: box.w, h: 0 }, o);
    lay.beads.forEach((b, i) => { b.ci = s; beads.push(b); owner.push(s); });
  }
  return {
    beads, owner, rows, gap, chains: rows, r: o.r ?? 5,
    bondEvery: 5, bondsPerGap: Math.floor(n / 5),
  };
}

/**
 * Glycogen: a small core with arms radiating out of it, the way glycogen
 * granules are drawn. Every 20 beads gives five arms, every 10 gives ten, so
 * the arm count - the thing the slide is about - is countable at a glance.
 */
function treeLayout(n, box, o) {
  const every = o.branchEvery ?? 10;
  const coreLen = o.coreLen ?? 10;
  const nBranch = o.nBranch ?? (every === 20 ? 5 : 10);
  const branchLen = Math.round((n - coreLen) / nBranch);
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  const coreR = coreLen * 0.62;
  const stepX = (box.w / 2 - 12) / branchLen;
  const stepY = (box.h / 2 - 12) / branchLen;
  const step = Math.min(stepX, stepY);
  const beads = [];
  for (let i = 0; i < coreLen; i++) {
    const a = (i / coreLen) * Math.PI * 2;
    beads.push({
      x: cx + Math.cos(a) * coreR * 0.6, y: cy + Math.sin(a) * coreR * 0.6,
      rot: 0, turn: 0, ci: 0, dim: 0, scale: 1,
    });
  }
  for (let k = 0; k < nBranch; k++) {
    const a0 = (k / nBranch) * Math.PI * 2 - Math.PI / 2;
    const bend = (k % 2 === 0 ? 1 : -1) * 0.45;
    let x = cx + Math.cos(a0) * coreR * 0.7, y = cy + Math.sin(a0) * coreR * 0.7;
    for (let i = 0; i < branchLen; i++) {
      const a = a0 + bend * (i / branchLen);
      beads.push({
        x, y, rot: (a + Math.PI / 2) * 0.3, turn: 0, ci: k + 1, dim: 0, scale: 1,
      });
      x += Math.cos(a) * stepX;
      y += Math.sin(a) * stepY;
    }
  }
  return {
    beads, coreLen, nBranch, branchLen, chains: nBranch + 1,
    r: o.r ?? Math.max(3.4, step * 0.64),
  };
}

/** One chain of n beads laid out in box. kind: 'alpha' | 'beta'. */
export function layoutFor(kind, box, o = {}) {
  if (o.rows > 1) return rowLayout(o.n ?? N_BEADS, box, o);
  if (kind === 'beta') return flatLayout(o.n ?? N_BEADS, box, o);
  if (o.branchEvery) return treeLayout(o.n ?? N_BEADS, box, o);
  return coilLayout(o.n ?? N_BEADS, box, o);
}


export function lerpLayout(a, b, t) {  const out = new Array(a.length);
  for (let i = 0; i < a.length; i++) {
    const p = a[i], q = b[i];
    out[i] = {
      x: p.x + (q.x - p.x) * t,
      y: p.y + (q.y - p.y) * t,
      rot: p.rot + (q.rot - p.rot) * t,
      turn: p.turn + (q.turn - p.turn) * t,
      dim: p.dim + (q.dim - p.dim) * t,
      scale: p.scale + (q.scale - p.scale) * t,
    };
  }
  return out;
}

// -- the polymer model -------------------------------------------------------

/**
 * A chain of glucose rings that builds bead by bead and then settles.
 * set({ kind, branchEvery, rows }) rebuilds. morphTo(other) cross-fades the
 * layout into another one (the flip-every-link dial).
 */
export class Polymer {
  constructor(box, o = {}) {
    this.box = box;
    this.kind = o.kind ?? 'alpha';
    this.n = o.n ?? N_BEADS;
    this.branchEvery = o.branchEvery ?? 0;
    this.rows = o.rows ?? 1;
    this.morphRate = o.morphRate ?? 1.6;
    this.extra = o.extra ?? {};
    this.t = 0;
    this.bondsT = -1;
    this.bonds = 0;
    this.rebuild();
  }

  get total() { return this._lay.b ? this._lay.b.length : this._lay.beads.length; }
  get shape() {
    if (this.rows > 1) return 'fibre';
    if (this.branchEvery) return 'branches';
    return this.kind === 'beta' ? 'flat' : 'coil';
  }
  get shapeName() {
    return { coil: 'helix', flat: 'flat', branches: 'branches', fibre: 'fibre' }[this.shape];
  }
  get built() { return this._built; }
  get target() { return this._to; }
  get busy() {
    return this._built < this.total || this._morph < 1 || (this.hbonds > 0 && this._bondAge < BOND_S);
  }
  get hbonds() {
    if (!this._lay.bondsPerGap) return 0;
    return this._lay.bondsPerGap * (this._lay.rows - 1);
  }

  rebuild() {
    this._lay = layoutFor(this.kind, this.box, {
      n: this.n, branchEvery: this.branchEvery, rows: this.rows, ...this.extra,
    });
    this._from = this._lay.beads;
    this._to = this._lay.beads;
    this._morph = 1;
    this._built = 0;
    this._bondAge = 0;
    this.bondsT = -1;
    this.bonds = 0;
    this.t = 0;
  }

  set(patch) {
    const before = this.kind + '|' + this.branchEvery + '|' + this.rows + '|' + this.n;
    Object.assign(this, patch);
    if (this.kind + '|' + this.branchEvery + '|' + this.rows + '|' + this.n !== before) this.rebuild();
    this.requestUiUpdate?.();
  }

  /** Cross-fade into another layout (the same n beads, a different shape). */
  morphTo(target) {
    const lay = layoutFor(target.kind ?? this.kind, this.box, {
      n: this.n, branchEvery: target.branchEvery ?? this.branchEvery,
      rows: target.rows ?? 1, ...this.extra,
    });
    this._from = this._at(this._morph);
    this._to = lay.beads;
    this._shapeTo = lay;
    this._morph = 0;
    this.kind = target.kind ?? this.kind;
    this.branchEvery = target.branchEvery ?? this.branchEvery;
    this.rows = target.rows ?? 1;
    this._lay = this._shapeTo;
    this._built = this.total;
    this._bondAge = this.bonds ? BOND_S : 0;
  }

  _at(t) { return t >= 1 ? this._to : lerpLayout(this._from, this._to, t); }

  /** When bead i is due. A plain chain beads up steadily; stacked chains come
   *  in one row at a time, so the bundle grows as a wave. */
  _startOf(i) {
    const rows = this._lay.owner;
    if (!rows) return i * BEAD_DT;
    const per = this.n;
    return rows[i] * ROW_GAP_S + (i % per) * BEAD_DT;
  }

  step(d) {
    this.t += d;
    if (this._morph < 1) this._morph = Math.min(1, this._morph + d * this.morphRate);
    if (this._built < this.total) {
      const n = this.total;
      let k = this._built;
      while (k < n && this.t >= this._startOf(k)) k++;
      this._built = k;
    }
    if (this.bondsT < 0 && this._built >= this.total) this.bondsT = 0;
    if (this.bondsT >= 0 && this.bonds < this.hbonds) {
      this._bondAge += d;
      this.bonds = Math.min(this.hbonds, Math.floor(this._bondAge / BOND_S * this.hbonds));
    }
  }

  /** Beads drawn now, with the build-in pop. */
  visible() {
    const beads = this._at(this._morph);
    const n = Math.min(beads.length, Math.floor(this._built));
    const p = this._built - n;
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const s = i === n - 1 ? outBack(Math.max(0, p / 0.35)) : 1;
      out[i] = { ...beads[i], s: Math.max(0.15, s) };
    }
    return out;
  }

  draw(ctx, c, t) {
    const beads = this.visible();
    const r = this._lay.r ?? 5.5;
    const detail = r >= 7;
    // the rope behind the rings, so a dense chain reads as one tube. One path
    // per chain: a trunk and its branches must not be joined into one line.
    if (beads.length > 1) {
      ctx.save();
      ctx.strokeStyle = darken(c.broth, 0.42);
      ctx.lineWidth = r * 1.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < beads.length; i++) {
        if (i === 0 || beads[i].ci !== beads[i - 1].ci) ctx.moveTo(beads[i].x, beads[i].y);
        else ctx.lineTo(beads[i].x, beads[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }
    // links: the first link on screen is index (built - shown), so the sides line up
    const first = Math.floor(this._built) - beads.length;
    drawLinks(ctx, c, beads, first, r * 0.8, (i) => this._sideAt(i), { detail });
    // rings, back to front
    const order = beads.map((b, i) => i).sort((i, j) => beads[i].dim - beads[j].dim);
    for (const i of order) {
      const b = beads[i];
      drawBead(ctx, c, b.x, b.y, r * b.s * b.scale, { rot: b.rot, turn: b.turn, dim: b.dim, detail });
    }
    if (this.hbonds) this._drawBonds(ctx, c, beads, r, detail);
  }

  _sideAt(idx, a, b) {
    if (this.kind !== 'beta') return 1;
    const flip = idx % 2 === 0 ? -1 : 1;
    if (this._morph >= 1) return flip;
    // mid-flip the alpha oxygen (below) slides up into the beta position
    return 1 * (1 - this._morph) + flip * this._morph;
  }

  _drawBonds(ctx, c, beads, r, detail) {
    const lay = this._lay;
    if (!lay.owner) return;
    const byRow = new Map();
    for (let i = 0; i < beads.length; i++) {
      const s = lay.owner[i];
      if (s == null) continue;
      if (!byRow.has(s)) byRow.set(s, []);
      byRow.get(s).push(i);
    }
    ctx.save();
    ctx.strokeStyle = c.good;
    ctx.lineWidth = detail ? 3 : 2.5;
    ctx.lineCap = 'round';
    ctx.setLineDash(detail ? [7, 5] : [4, 4]);
    let drawn = 0;
    for (let s = 0; s < lay.rows - 1; s++) {
      const lo = byRow.get(s) || [], hi = byRow.get(s + 1) || [];
      for (let k = 0; k < Math.min(lo.length, hi.length); k += lay.bondEvery) {
        if (drawn >= this.bonds) break;
        ctx.globalAlpha = Math.min(1, this.bonds - drawn);
        ctx.beginPath();
        ctx.moveTo(beads[lo[k]].x, beads[lo[k]].y + r * 0.5);
        ctx.lineTo(beads[hi[k]].x, beads[hi[k]].y - r * 0.5);
        ctx.stroke();
        drawn++;
      }
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}
const BOND_S = 0.9;

// -- the close-up: two ways to point the bridge ------------------------------

/**
 * n rings at close range with their bridges, so "bridge down" and "rings flip"
 * are things you can see. o: { r, t, face }
 */
export function drawCloseUp(ctx, c, kind, x, y, o = {}) {
  const n = o.n ?? 3;
  const r = o.r ?? 30;
  const step = r * 2.4;
  const x0 = x - ((n - 1) * step) / 2;
  const beads = [];
  for (let i = 0; i < n; i++) {
    beads.push({ x: x0 + i * step, y, rot: 0, turn: kind === 'beta' ? i % 2 : 0 });
  }
  for (let i = 1; i < n; i++) {
    drawLink(ctx, c, beads[i - 1], beads[i], sideFor(kind, i - 1), r, { detail: true });
  }
  for (let i = 0; i < n; i++) {
    drawBead(ctx, c, beads[i].x, beads[i].y, r, {
      rot: beads[i].rot, turn: beads[i].turn, detail: true, face: o.face && i === 1,
    });
  }
  return beads;
}

// -- cutters (the enzyme that fits one link and not the other) ----------------

/**
 * A cutter: a two-lobed enzyme with a notch. fits = the link slides through the
 * notch; when it does not fit the bead bounces off the outside and it squints.
 */
export function drawCutter(ctx, c, x, y, r, fits, t, o = {}) {
  const col = o.col ?? c.s4;
  const bob = fits ? 1.5 + 1.5 * Math.sin(t * 2.4) : 0;
  const open = 0.46;                       // half-angle of the mouth, radians
  ctx.save();
  ctx.translate(x, y + bob);
  // a body with a wedge cut out of the top: the cleft the link drops into
  const body = (g, rr2) => {
    g.beginPath();
    g.arc(0, 0, rr2, -Math.PI / 2 + open, -Math.PI / 2 - open + Math.PI * 2);
    g.closePath();
  };
  body(ctx, r * 1.05);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  body(ctx, r);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -r * 0.38, r * 0.34, r * 0.28, r * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  ellipse(ctx, 0, -r * 0.44, r * 0.3, r * 0.1, 0);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  // the lips of the cleft
  for (const sgn of [-1, 1]) {
    const a = -Math.PI / 2 + sgn * open;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, r * 0.17, r * 0.12, a, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
  }
  const ex = r * 0.34, ey = r * 0.5;
  for (const sgn of [-1, 1]) {
    if (fits) {
      ellipse(ctx, sgn * ex, ey, r * 0.11, r * 0.14);
      ctx.fillStyle = c.label;
      ctx.fill();
      ellipse(ctx, sgn * ex + r * 0.03, ey + r * 0.05, r * 0.055, r * 0.065);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(sgn * ex - r * 0.12, ey - r * 0.07);
      ctx.lineTo(sgn * ex + r * 0.1, ey + r * 0.09);
      ctx.moveTo(sgn * ex + r * 0.12, ey - r * 0.07);
      ctx.lineTo(sgn * ex - r * 0.1, ey + r * 0.09);
      ctx.strokeStyle = darken(col, 0.75);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  if (!fits) {
    ctx.beginPath();
    ctx.arc(0, ey + r * 0.36, r * 0.2, Math.PI, 0);
    ctx.strokeStyle = darken(col, 0.75);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else {
    for (const sgn of [-1, 1]) {
      ellipse(ctx, sgn * r * 0.5, ey + r * 0.24, r * 0.15, r * 0.09);
      ctx.fillStyle = alpha(darken(c.s4, 0.1), 0.45);
      ctx.fill();
    }
  }
  ctx.restore();
}

// -- the cast ----------------------------------------------------------------

/**
 * A kid from the course: big head, big eyes with a sparkle, a visible mouth.
 * Kabir is eight and certain, Ajji is sixty and calm, so o.mood picks the face.
 * r is the head radius; the shoulders sit just below it.
 */
export function drawKid(ctx, c, x, y, r, o = {}) {
  // derived so the face reads the same in both themes: a pale head, a dark cap
  const skin = lighten(c.warning, 0.45);
  const hair = darken(c.wood, 0.55);
  const shirt = o.col ?? c.s1;
  ctx.save();
  ctx.translate(x, y + (o.bob ?? 0));
  // shoulders
  ctx.beginPath();
  ctx.ellipse(0, r * 1.5, r * 1.15, r * 0.72, 0, Math.PI, 0);
  ctx.fillStyle = darken(shirt, 0.34);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, r * 1.44, r * 1.05, r * 0.66, 0, Math.PI, 0);
  ctx.fillStyle = shirt;
  ctx.fill();
  // head
  ctx.beginPath();
  ctx.arc(1.5, 2.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(skin, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = skin;
  ctx.fill();
  // hair cap
  ctx.beginPath();
  ctx.arc(0, -r * 0.12, r * 0.99, Math.PI * 1.05, Math.PI * 2 - 0.12);
  ctx.closePath();
  ctx.fillStyle = hair;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-r * 0.72, -r * 0.1, r * 0.24, r * 0.3, 0.3, 0, Math.PI * 2);
  ctx.fillStyle = hair;
  ctx.fill();
  ellipse(ctx, -r * 0.36, -r * 0.58, r * 0.24, r * 0.13, -0.5);
  ctx.fillStyle = lighten(skin, 0.55);
  ctx.fill();
  // eyes
  for (const sg of [-1, 1]) {
    ellipse(ctx, sg * r * 0.34, -r * 0.02, r * 0.19, r * 0.22);
    ctx.fillStyle = lighten(skin, 0.55);
    ctx.fill();
    ellipse(ctx, sg * r * 0.36, r * 0.02, r * 0.1, r * 0.12);
    ctx.fillStyle = darken(hair, 0.35);
    ctx.fill();
    ellipse(ctx, sg * r * 0.31, -r * 0.04, r * 0.045, r * 0.05);
    ctx.fillStyle = lighten(skin, 0.75);
    ctx.fill();
  }
  // mouth
  ctx.beginPath();
  if (o.mood === 'wait') {
    ctx.ellipse(0, r * 0.4, r * 0.14, r * 0.11, 0, 0, Math.PI * 2);
  } else if (o.mood === 'oh') {
    ctx.ellipse(0, r * 0.42, r * 0.12, r * 0.17, 0, 0, Math.PI * 2);
  } else {
    ctx.arc(0, r * 0.3, r * 0.24, 0.16 * Math.PI, 0.84 * Math.PI);
  }
  ctx.fillStyle = darken(hair, 0.25);
  ctx.strokeStyle = darken(hair, 0.25);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  o.mood === 'wait' || o.mood === 'oh' ? ctx.fill() : ctx.stroke();
  for (const sg of [-1, 1]) {
    ellipse(ctx, sg * r * 0.62, r * 0.24, r * 0.15, r * 0.09);
    ctx.fillStyle = alpha(c.s6, 0.4);
    ctx.fill();
  }
  ctx.restore();
}

// -- the bench the apparatus stands on ----------------------------------------

/** A kitchen worktop: flat wood, one darker front edge, plank seams as strokes. */
export function drawBench(ctx, c, y) {
  const top = mix(c.bgDeep, c.wood, 0.62);
  const face = mix(c.bgDeep, c.wood, 0.4);
  ctx.save();
  ctx.fillStyle = top;
  ctx.fillRect(0, y, W, 30);
  ctx.beginPath();
  for (let sx = 34; sx < W; sx += 88) {
    ctx.moveTo(sx, y);
    ctx.lineTo(sx + 6, y + 30);
  }
  ctx.strokeStyle = darken(top, 0.22);
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, 0, y + 26, W, 8, 3);
  ctx.fillStyle = lighten(top, 0.3);
  ctx.fill();
  ctx.fillStyle = face;
  ctx.fillRect(0, y + 32, W, H - y);
  ctx.beginPath();
  for (let sx = 34; sx < W; sx += 88) {
    ctx.moveTo(sx, y + 32);
    ctx.lineTo(sx + 6, H);
  }
  ctx.strokeStyle = darken(face, 0.22);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// -- a grain of rice, for the flip-every-link preview --------------------------

export function drawRiceGrain(ctx, c, x, y, w, h, o = {}) {
  const t = o.t ?? 0;
  const col = o.col ?? lighten(c.wood, 0.35);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.rot ?? -0.22);
  ellipse(ctx, 2.5, 4, w / 2, h / 2);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  ellipse(ctx, 0, 0, w / 2, h / 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -w * 0.14, -h * 0.2, w * 0.2, h * 0.11, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.restore();
  return t;
}

// -- small helpers shared by the three scenes --------------------------------

/**
 * What the three L04-04-03 scenes show on each beat of their slide. Both the
 * observe and the explain slide run through the same five shapes in the same
 * order, so the table lives here rather than twice.
 */
export const STAGES = [
  { key: 'lens', title: 'the bridge', link: 'alpha', branch: 0, rows: 1, hint: 'chain a hundred' },
  { key: 'alpha', title: 'a coil', link: 'alpha', branch: 0, rows: 1, hint: 'chain a hundred: alpha' },
  { key: 'beta', title: 'a flat chain', link: 'beta', branch: 0, rows: 1, hint: 'now the beta link' },
  { key: 'branch', title: 'branches', link: 'alpha', branch: 20, rows: 1, hint: 'a branch every twenty' },
  { key: 'fibre', title: 'fibres', link: 'beta', branch: 0, rows: 4, hint: 'four chains side by side' },
];

export const SHAPE_NAME = { coil: 'helix', flat: 'flat', branches: 'branches', fibre: 'fibre' };

/** A ten-dot build strip: no numbers, so nothing on screen flickers. */
export function buildDots(ctx, c, x, y, frac, on = c.warning) {
  for (let i = 0; i < 10; i++) {
    const lit = (i + 0.5) / 10 <= frac;
    ctx.beginPath();
    ctx.arc(x + i * 15, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = lit ? on : alpha(c.labelMuted, 0.35);
    ctx.fill();
  }
}
