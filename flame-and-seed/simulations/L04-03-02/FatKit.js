/**
 * FatKit - the fat builder's bench (Book IV.3): glycerol with three hydroxyls, a
 * fatty acid as a long hydrocarbon tail with a carboxyl on the end, the ester link
 * that joins them, the water squeezed out, and the triglyceride left behind.
 * Not a scene: nothing here extends a simulation.
 *
 * The numbers are the real formulas. Glycerol is C3H8O3, a fatty acid is CnH2nO2,
 * and a fat of three of them is C(3 + 3n)H(8 + 6n - 6)O6: three palmitic acids
 * give C51H98O6, tripalmitin, the solid in the ghee tin. Every hydroxyl loses its
 * hydrogen and every carboxyl loses its whole O-H; those three pieces are the
 * three waters. Nine oxygens go in, three leave with the waters, six stay.
 *
 * Reuses CarbonKit's atom colours and bench card, LabKit's glass jar, and
 * StoryKit's shapes, chips, wall and shelf. No colour is invented here.
 */
import {
  alpha, mix, darken, lighten, font, rr, ellipse, pill, outBack, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import { drawJar, jarBox } from '../shared/LabKit.js';
import { elCol, drawBenchCard } from '../shared/CarbonKit.js';

export const CR = 14;          // a ball of backbone carbon
export const CHR = 9;          // a ball inside the long tail
export const OR = 13;          // an oxygen
export const HR = 8;           // a hydrogen that is named on screen
export const TAIL_LEN = 300;   // px the hydrocarbon tail is drawn over
export const GLY_STEP = 68;    // px between the three glycerol carbons

/** The fatty acids the bench offers. n carbons, so CnH2nO2. */
export const ACIDS = [
  { id: 'lauric', n: 12, db: 0, kinked: false, name: 'lauric acid', tag: '12 C' },
  { id: 'palmitic', n: 16, db: 0, kinked: false, name: 'palmitic acid', tag: '16 C' },
  { id: 'stearic', n: 18, db: 0, kinked: false, name: 'stearic acid', tag: '18 C' },
  { id: 'oleic', n: 18, db: 1, kinked: true, name: 'oleic acid', tag: '18 C, one kink' },
];

export function acidOf(id) {
  return ACIDS.find((a) => a.id === id) || ACIDS[1];
}

/** The chain index of the carbon C9: where a cis double bond sits (oleic acid). */
export const KINK_AT = 7;

/**
 * Formula of k fatty acids joined to one glycerol. k = 0..3. `acid` is an entry
 * of ACIDS (or a plain carbon count for a saturated one): a fatty acid is
 * CnH(2n - 2db)O2, so the double bond in oleic costs two hydrogens.
 */
export function formulaOf(acid, k) {
  const n = typeof acid === 'number' ? acid : acid.n;
  const db = typeof acid === 'number' ? 0 : (acid.db ?? 0);
  const C = 3 + k * n, H = 8 + k * (2 * n - 2 * db) - 2 * k, O = 3 + k;
  const s = (v) => (v === 1 ? '' : String(v));
  return `C${s(C)}H${s(H)}O${s(O)}`;
}

// -- Atoms, bonds, the little graph ---------------------------------------------

function builder() {
  const g = { atoms: [], bonds: [] };
  return {
    g,
    add(el, x, y, r, o) {
      g.atoms.push(Object.assign({ el, x, y, r }, o));
      return g.atoms.length - 1;
    },
    bond(a, b, n, style) {
      g.bonds.push([a, b, n, style]);
    },
  };
}

/** Glycerol C3H8O3: three carbons, each carrying one hydroxyl. `hide` drops hydroxyl hydrogens. */
export function glycerolGraph(x, y, o = {}) {
  const B = builder();
  const hide = new Set(o.hide ?? []);
  const ys = [y - GLY_STEP, y, y + GLY_STEP];
  const cs = ys.map((cy) => B.add('C', x, cy, CR));
  B.bond(cs[0], cs[1]);
  B.bond(cs[1], cs[2]);
  const sites = ys.map((cy, i) => {
    const oi = B.add('O', x + 36, cy, OR);
    B.bond(cs[i], oi);
    let hi = -1;
    if (!hide.has(i)) {
      hi = B.add('H', x + 68, cy + 22, HR);
      B.bond(oi, hi);
    }
    return { y: cy, c: cs[i], o: oi, h: hi };
  });
  [[cs[0], y - 86], [cs[0], y - 38], [cs[1], y], [cs[2], y + 38], [cs[2], y + 86]].forEach(([c, hy]) => {
    const hi = B.add('H', x - 32, hy, HR);
    B.bond(c, hi);
  });
  return Object.assign(B.g, { sites });
}

/** How far a chain carbon is pushed off the straight line by a cis kink. */
export function kinkAt(acid, i) {
  if (!acid.kinked) return 0;
  return i === KINK_AT + 1 || i === KINK_AT + 2 ? 26 : 0;
}

/**
 * A fatty acid with its carboxyl carbon at (x, y) and its chain running right.
 * o.ester drops the carboxyl's O-H (the link is already an ester), o.tailLen
 * overrides the drawn length, o.grow 0..1 unrolls the chain from the carboxyl.
 */
export function acidGraph(x, y, acid, o = {}) {
  const B = builder();
  const n = acid.n;
  const len = o.tailLen ?? TAIL_LEN;
  const cc = B.add('C', x, y, CR);
  const oc = B.add('O', x, y - 34, OR);
  B.bond(cc, oc, 2);
  let oh = -1, hh = -1;
  if (!o.ester) {
    oh = B.add('O', x + 30, y + 30, OR);
    hh = B.add('H', x + 54, y + 50, HR);
    B.bond(cc, oh);
    B.bond(oh, hh);
  }
  const sp = len / (n - 2);
  const chr = Math.min(CHR, sp * 0.46);   // dense tails get smaller beads, never a pile
  const grow = Math.max(0, Math.min(1, o.grow ?? 1));
  const chain = [];
  for (let i = 0; i < n - 1; i++) {
    const px = x + 50 + i * sp;
    const py = y + kinkAt(acid, i);
    const at = { x: px, y: py, i: -1, live: i / (n - 1) < grow - 1e-9 };
    at.i = B.add('C', px, py, chr, at.live ? {} : { gone: true });
    const from = i ? chain[i - 1] : { x, y };
    const dbl = acid.kinked && i === KINK_AT;
    B.bond(i ? chain[i - 1].i : cc, at.i, dbl ? 2 : 1);
    // Hydrogens: two off to the sides, and a third on the tail tip.
    const dx = px - from.x, dy = py - from.y, L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const arms = at.live ? (i === n - 2 ? [1, -1, 0] : [1, -1]) : [];
    for (const sgn of arms) {
      const hx = px + (sgn === 0 ? ux : nx * sgn) * 12;
      const hy = py + (sgn === 0 ? uy : ny * sgn) * 12;
      const hi = B.add('H', hx, hy, 5, { hair: true, from: at.i });
      B.bond(at.i, hi);
    }
    chain.push(at);
  }
  return Object.assign(B.g, { cc, oc, oh, hh, chain });
}

/**
 * One fat under construction: glycerol, and the first `links` fatty acids joined
 * to it through ester links. o.hide drops the hydroxyl hydrogen of a site whose
 * acid has not landed yet; o.loose is Kabir's world, where the pieces only touch.
 */
export function fatGraph(x, y, o = {}) {
  const acid = o.acid ?? ACIDS[1];
  const links = Math.max(0, Math.min(3, o.links ?? 0));   // glycerol has three sites, no more
  const use = o.use ?? [0, 1, 2];
  const split = Math.max(0, Math.min(1, o.split ?? 0));
  const g = glycerolGraph(x, y, { hide: split > 0.01 ? [] : (o.hide ?? []) });
  g.esterBonds = [];
  const slotSplit = o.splitSlots ?? null;
  const slotDX = o.splitDX ?? null;
  const slotDY = o.splitDY ?? null;
  const dx0 = o.splitX ?? 96;
  const dy0 = o.splitY ?? 0;
  for (let k = 0; k < links; k++) {
    const s = g.sites[use[k]];
    const u = use[k];
    // Each link can open by its own amount, so three tails can land staggered.
    const sp = slotSplit ? slotSplit[u] : split;
    const dx = slotDX ? slotDX[u] : dx0;
    const dy = slotDY ? slotDY[u] : dy0;
    const a = acidGraph(x + 82, s.y, acid, { ester: sp < 0.99, tailLen: o.tailLen, grow: o.grow });
    const off = g.atoms.length;
    // A tail hair points back at its own bead, so that index moves too.
    for (const at of a.atoms) g.atoms.push(at.from == null ? at : { ...at, from: at.from + off });
    for (const bd of a.bonds) g.bonds.push([bd[0] + off, bd[1] + off, bd[2], bd[3]]);
    if (sp < 0.99) g.esterBonds.push(g.bonds.push([s.o, a.cc + off, 1, o.loose ? 'wob' : null]) - 1);
    // As the link opens, the whole acid group slides off and drops away. This
    // moves the merged atoms, not the acid's own: a tail hair is a copy.
    if (sp > 0) {
      for (let i = off; i < g.atoms.length; i++) {
        g.atoms[i].x += dx * sp;
        g.atoms[i].y += dy * sp;
      }
    }
    s.cc = a.cc + off;
    s.chain = a.chain.map((ch) => ({ ...ch, i: ch.i + off }));
  }
  return g;
}

/** Move or scale a whole graph (about ox, oy). Always used on a fresh graph. */
export function placeGraph(g, dx, dy, k = 1, ox = 0, oy = 0) {
  for (const a of g.atoms) {
    a.x = ox + (a.x - ox) * k + dx;
    a.y = oy + (a.y - oy) * k + dy;
    a.r *= k;
  }
  return g;
}

// -- Drawing ---------------------------------------------------------------------

/** One stick. n = 2 draws a double bond; 'wob' draws Kabir's loose, dashed join. */
export function drawBond(ctx, c, A, B, n = 1, style = null) {
  const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const ax = A.x + ux * A.r * 0.86, ay = A.y + uy * A.r * 0.86;
  const bx = B.x - ux * B.r * 0.86, by = B.y - uy * B.r * 0.86;
  ctx.save();
  ctx.lineCap = 'round';
  if (style === 'wob') {
    ctx.strokeStyle = darken(c.labelMuted, 0.1);
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    const seg = 6;
    for (let s = 0; s < seg; s++) {
      const u0 = s / seg, u1 = (s + 0.5) / seg, u2 = (s + 1) / seg;
      const wob = (u) => 3.2 * Math.sin(u * Math.PI * 3);
      ctx.beginPath();
      ctx.moveTo(ax + dx * u0 + nx * wob(u0), ay + dy * u0 + ny * wob(u0));
      ctx.lineTo(ax + dx * u1 + nx * wob(u1), ay + dy * u1 + ny * wob(u1));
      ctx.lineTo(ax + dx * u2 + nx * wob(u2), ay + dy * u2 + ny * wob(u2));
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }
  ctx.strokeStyle = darken(c.label, 0.28);
  ctx.lineWidth = 4;
  for (let j = 0; j < n; j++) {
    const off = (j - (n - 1) / 2) * 8;
    ctx.beginPath();
    ctx.moveTo(ax + nx * off, ay + ny * off);
    ctx.lineTo(bx + nx * off, by + ny * off);
    ctx.stroke();
  }
  ctx.restore();
}

/** A ball: cushion, flat fill, highlight; oxygens carry the letter O. */
export function drawBall(ctx, c, el, x, y, r, o = {}) {
  const col = o.col ?? elCol(c, el);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.14, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.ring) {
    ctx.beginPath();
    ctx.arc(x, y, r + 7, 0, Math.PI * 2);
    ctx.strokeStyle = o.ring;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (el === 'O' && o.letter !== false) {
    // A same-colour plate under the letter, so it reads as a badge on the ball.
    rr(ctx, x - 11, y - 10, 22, 20, 8);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = darken(col, 0.8);
    ctx.font = font(c, 800, 14, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('O', x, y + 1);
  }
  ctx.restore();
}

/** Bonds first, then the balls, hydrogens under the carbons. */
export function drawGraph(ctx, c, g, o = {}) {
  const live = (a) => a && !a.gone;
  for (const bd of g.bonds) {
    if (bd.gone) continue;
    const A = g.atoms[bd[0]], B = g.atoms[bd[1]];
    if (!live(A) || !live(B)) continue;
    if (A.hair || B.hair) continue;              // the tail's hydrogens are drawn below
    drawBond(ctx, c, A, B, bd[2] ?? 1, bd[3] ?? null);
  }
  g.atoms.forEach((a) => {
    if (a.gone || a.hair) return;
    drawBall(ctx, c, a.el, a.x, a.y, a.r, { ...o, ...(a.o || {}) });
  });
  // Tail hydrogens: short pale hairs off each bead, so a 16-carbon tail reads as
  // one tail and not as a wall of balls.
  ctx.save();
  ctx.strokeStyle = mix(c.labelMuted, c.label, 0.4);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const a of g.atoms) {
    if (a.gone || !a.hair) continue;
    const other = g.atoms[a.from];
    const dx = a.x - other.x, dy = a.y - other.y, L = Math.hypot(dx, dy) || 1;
    ctx.beginPath();
    ctx.moveTo(other.x + (dx / L) * (other.r + 1), other.y + (dy / L) * (other.r + 1));
    ctx.lineTo(a.x, a.y);
    ctx.stroke();
  }
  ctx.restore();
  return g;
}

/**
 * One ester link, close up: glycerol's hydroxyl on the left, an acid's carboxyl
 * on the right, and the points where the three spare pieces start from. The stub
 * of chain is a list of points the caller draws as a noodle.
 */
export function linkGraph(x, y) {
  const B = builder();
  const c1 = B.add('C', x, y, CR);
  const o1 = B.add('O', x + 36, y, OR);
  const h1 = B.add('H', x + 68, y + 24, HR);
  const cc = B.add('C', x + 82, y, CR);
  const oc = B.add('O', x + 82, y - 34, OR);
  const oh = B.add('O', x + 110, y + 34, OR);
  const hh = B.add('H', x + 130, y + 54, HR);
  B.bond(c1, o1);
  B.bond(o1, h1);
  B.bond(o1, cc);            // the ester link: joined through one oxygen
  B.bond(cc, oc, 2);
  B.bond(cc, oh);
  B.bond(oh, hh);
  let prev = cc;
  for (let i = 0; i < 4; i++) {
    const px = x + 132 + i * 22;
    const ci = B.add('C', px, y, 9, { hair: false });
    B.bond(prev, ci);
    for (const sgn of i === 3 ? [1, -1, 0] : [1, -1]) {
      const a = sgn * 12;
      B.add('H', px + (sgn === 0 ? 12 : 0), y + a, 5, { hair: true, from: ci });
    }
    prev = ci;
  }
  return Object.assign(B.g, { c1, o1, h1, cc, oc, oh, hh });
}

// -- The water molecule ------------------------------------------------------------

/** A water molecule: an oxygen with two hydrogens at 104.5 degrees. s scales it. */
export function drawWater(ctx, c, x, y, s = 1, o = {}) {
  const R = 11 * s, HRr = 6.5 * s;
  const hs = [[-1, 38], [1, 38]].map(([sx, up]) => ({
    x: x + sx * 15 * s, y: y - 12 * s, r: HRr,
  }));
  ctx.save();
  ctx.strokeStyle = darken(c.water, 0.3);
  ctx.lineWidth = 3.5 * s;
  ctx.lineCap = 'round';
  for (const h of hs) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(h.x, h.y);
    ctx.stroke();
  }
  ctx.restore();
  for (const h of hs) drawBall(ctx, c, 'H', h.x, h.y, h.r, { letter: false });
  drawBall(ctx, c, 'O', x, y, R, { col: o.col ?? mix(c.water, c.s1, 0.35), letter: o.letter !== false });
  if (o.face) {
    const ink = darken(mix(c.water, c.s1, 0.35), 0.75);
    for (const sx of [-1, 1]) {
      ellipse(ctx, x + sx * 4 * s, y - 1.5 * s, 2.1 * s, 2.6 * s);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + 3.6 * s, 4 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2 * s;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

// -- The catch jar -------------------------------------------------------------------

export const JAR = jarBox(112, 456, 140, 132);
/** Where each caught water comes to rest inside the jar. */
export const JAR_SLOTS = [[86, 430], [112, 444], [138, 426]];

/** The glass the waters are caught in, with the ones already caught inside. */
export function drawCatchJar(ctx, c, n, t = 0, o = {}) {
  drawJar(ctx, c, JAR, 0.05);
  for (let i = 0; i < Math.min(n, 3); i++) {
    const [sx, sy] = JAR_SLOTS[i];
    drawWater(ctx, c, sx, sy + Math.sin(t * 2.2 + i) * 2, 0.92, { face: true });
  }
  pill(ctx, c, o.label ?? 'what fell out', 112, 300, { bg: o.labelBg ?? c.labelMuted, size: 15 });
  if (o.pop) pill(ctx, c, `${n} caught`, 112, 260, { bg: o.pop.bg ?? c.good, size: 15, ...o.pop });
}

// -- Where the pieces go --------------------------------------------------------------

/** The point the two spare O-H pieces meet to become a water. */
export function meetPoint(x, y) {
  return { x: x - 64, y: y - 4 };
}

/** A quadratic-ish path from a to b, bulging up over the glycerol. */
export function arcPoint(a, b, u, lift = 0) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - lift;
  const v = 1 - u;
  return {
    x: v * v * a.x + 2 * v * u * mx + u * u * b.x,
    y: v * v * a.y + 2 * v * u * my + u * u * b.y,
  };
}

// -- The run: one ester link, start to finish -----------------------------------------

export const SNAP_S = 2.5;         // seconds for one link to form and the water to land
const A_END = 0.42, B_END = 0.68;  // the three phases of SNAP_S

/**
 * The bench's own model: which acid is on the bench, how many ester links are
 * made, and the water each one threw off. step() returns 'land' on the frame a
 * water reaches the jar.
 */
export class FatBuild {
  constructor() {
    this.reset('palmitic');
  }

  reset(id) {
    this.acid = acidOf(id);
    this.links = 0;
    this.busy = false;
    this.p = 0;        // 0..1 through the link being made; 1 and idle when nothing runs
    this.waters = 0;   // how many waters have reached the jar
  }

  /** Start the next link. False when a run is going or all three are made. */
  snap() {
    if (this.busy || this.links >= 3) return false;
    this.busy = true;
    this.p = 0;
    return true;
  }

  /**
   * Jump straight to the finished fat, the way a learner who lands on the
   * reading beat must see it. Any run still in flight is cancelled first: it
   * would otherwise land on top of this and hand out a fourth link.
   */
  finishAll() {
    this.busy = false;
    this.p = 1;
    this.links = 3;
    this.waters = 3;
  }

  step(d) {
    if (!this.busy) return null;
    this.p = Math.min(1, this.p + d / SNAP_S);
    if (this.p < 1) return null;
    this.busy = false;
    this.links += 1;
    this.waters += 1;
    return 'land';
  }

  get done() { return this.links >= 3; }
  get oxyIn() { return 9; }               // three on the glycerol, two on each acid
  get oxyFat() { return 3 + this.links; }  // the glycerol's three, plus one per link
  get formula() { return formulaOf(this.acid, this.links); }
  /** The slot (0, 1 or 2) a run is working on. */
  get slot() { return Math.min(this.links, 2); }
}

// -- Shared pieces of the bench --------------------------------------------------------

/** The warm kitchen wall and a shelf at y: every scene in this family stands on one. */
export function drawBench(ctx, c, y) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 12, 668, y);
}

export { drawBenchCard, drawJar, jarBox };
