/**
 * PolarityKit - the Polarity Checker's bench (Book II.3): a molecule at the
 * shape II.2 gave it, one dipole arrow per bond, and the sum drawn tip to
 * tail. Arrow length comes from the real Pauling pull differences in
 * TugKit's ATOMS, and the net arrow is the arithmetic sum of the arrows that
 * are actually drawn, so the picture cannot disagree with the sum.
 *
 * Not a scene: nothing here extends a simulation. Reuses the Tug-of-War atoms
 * (same colours, same pull scores) and the oil bead / pan for the ghee beat.
 */
import {
  alpha, mix, darken, lighten, font, rr, ellipse, pill, leader,
} from '../shared/StoryKit.js';
import { ATOMS, atomCol } from '../shared/TugKit.js';

const RAD = Math.PI / 180;

// -- Numbers (Pauling pull differences, from TugKit's ATOMS) --------------------

/** The pull difference on a bond, the thing an arrow's length stands for. */
export const pull = (a, b) => Math.abs(ATOMS[a].en - ATOMS[b].en);
export const REF_PULL = pull('O', 'H');          // 1.24, the longest arrow on the bench
export const ARROW_MIN = 13;                     // px for a bond at pull 0
export const ARROW_SPAN = 39;                    // extra px at the reference pull
/** Arrow length in px for a pull difference. */
export const arrowLen = (d, k = 1) => (ARROW_MIN + ARROW_SPAN * (d / REF_PULL)) * k;

/** Below this the sum is nothing at all. */
export const NET_MIN = 1;

// -- Molecules -----------------------------------------------------------------

const ARM_R = { H: 20, O: 26, N: 26, C: 25, Cl: 28 };
const HUB_R = { C: 29, O: 30, N: 29, Cl: 30 };

/** Two arms symmetric about straight-down, `ang` degrees apart (the real shape). */
function pairArms(ang, sym) {
  return [90 + ang / 2, 90 - ang / 2].map((a) => ({ sym, ang: a }));
}

export const SPECS = {
  co2: {
    id: 'co2', name: 'carbon dioxide', tag: 'CO2', kind: 'pair', hub: 'C', R: 112,
    angle: 180, note: 'straight 180', lone: [],
    arms: (a) => pairArms(a, 'O'),
  },
  water: {
    id: 'water', name: 'water', tag: 'H2O', kind: 'pair', hub: 'O', R: 100, hubY: -42,
    angle: 104.5, note: 'bent 104.5', lone: [225, 315],
    arms: (a) => pairArms(a, 'H'),
  },
  ammonia: {
    id: 'ammonia', name: 'ammonia', tag: 'NH3', kind: 'pyramid', hub: 'N', R: 96, hubY: -42,
    note: 'pyramid 107', lone: [270],
    arms: () => [30, 90, 150].map((a) => ({ sym: 'H', ang: a })),
  },
  methane: {
    id: 'methane', name: 'methane', tag: 'CH4', kind: 'cross', hub: 'C', R: 104,
    note: 'tetrahedral 109.5', lone: [],
    arms: () => [0, 90, 180, 270].map((a) => ({ sym: 'H', ang: a })),
  },
  hcl: {
    id: 'hcl', name: 'hydrogen chloride', tag: 'HCl', kind: 'pair', hub: 'Cl', R: 108,
    angle: 180, note: 'straight', lone: [0, 60, 300],
    arms: () => [{ sym: 'H', ang: 180 }],
  },
  chcl3: {
    id: 'chcl3', name: 'chloroform', tag: 'CHCl3', kind: 'cross', hub: 'C', R: 104,
    note: 'tetrahedral', lone: [],
    arms: () => [30, 90, 150].map((a) => ({ sym: 'Cl', ang: a })).concat([{ sym: 'H', ang: 270 }]),
  },
  // Bent carbon dioxide: not a real molecule, the what-if world's shape.
  bentco2: {
    id: 'bentco2', name: 'bent carbon dioxide', tag: 'CO2', kind: 'pair', hub: 'C', R: 108,
    angle: 104, note: 'bent 104', lone: [],
    arms: (a) => pairArms(a, 'O'),
  },
};

/** The molecules the bench can build, in the order the lesson meets them. */
export const BUILDABLE = ['co2', 'water', 'methane', 'ammonia', 'hcl', 'chcl3'];

/** Atoms and bonds of a spec in a local frame (the hub atom at the origin). */
export function buildSpec(id, o = {}) {
  const spec = SPECS[id];
  const ang = o.angle ?? spec.angle ?? 180;
  const atoms = [{ sym: spec.hub, r: HUB_R[spec.hub] ?? 28, hub: true, x: 0, y: spec.hubY ?? 0 }];
  for (const a of spec.arms(ang)) {
    atoms.push({
      sym: a.sym, r: ARM_R[a.sym] ?? 22, x: Math.cos(a.ang * RAD) * spec.R, y: Math.sin(a.ang * RAD) * spec.R,
    });
  }
  const bonds = atoms.slice(1).map((_, i) => [0, i + 1]);
  return { spec, atoms, bonds, angle: ang };
}

/** Scale and centre a built molecule inside a box (bw x bh) on (cx, cy). */
export function fit(m, cx, cy, box, o = {}) {
  const xs = m.atoms.map((a) => a.x), ys = m.atoms.map((a) => a.y);
  const w = Math.max(...xs) - Math.min(...xs) + 2 * 30;
  const h = Math.max(...ys) - Math.min(...ys) + 2 * 30;
  const lo = o.minK ?? 0.28;
  const k = Math.max(lo, Math.min(1.6, Math.min(box.w / w, box.h / h)));
  const mx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const my = (Math.max(...ys) + Math.min(...ys)) / 2;
  m.atoms = m.atoms.map((a) => ({ ...a, x: cx + (a.x - mx) * k, y: cy + (a.y - my) * k, r: a.r * Math.max(0.6, Math.min(1.1, k)) }));
  m.k = k;
  m.box = { x: cx - (w * k) / 2, y: cy - (h * k) / 2, w: w * k, h: h * k };
  return m;
}

/** buildSpec + fit in one go. box = { w, h }. */
export function molecule(id, cx, cy, box, o = {}) {
  return fit(buildSpec(id, { angle: o.angle }), cx, cy, box, { minK: o.minK });
}

// -- The dipole arrows and their sum --------------------------------------------

/** Which end of a bond is negative: +1 if b is the negative end, -1 if a is. */
export function dipoleEnd(sa, sb) {
  const ea = ATOMS[sa].en, eb = ATOMS[sb].en;
  if (Math.abs(ea - eb) < 0.05) return 0;                 // not polar: no arrow
  return eb > ea ? 1 : -1;
}

/**
 * Every bond's dipole arrow, in bench pixels: { x0, y0, x1, y1, d, from, to, off }.
 * The arrow runs from the positive end to the negative end, offset sideways so
 * the bond stick stays visible; its length is the pull difference.
 */
export function dipoles(m) {
  const out = [];
  for (const [a, b] of m.bonds) {
    const A = m.atoms[a], B = m.atoms[b];
    const e = dipoleEnd(A.sym, B.sym);
    if (!e) continue;
    const from = e > 0 ? A : B, to = e > 0 ? B : A;
    const dx = to.x - from.x, dy = to.y - from.y;
    const L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L;
    const d = pull(A.sym, B.sym);
    const len = arrowLen(d, m.k);
    const off = 13 * Math.max(0.6, Math.min(1.1, m.k));
    const sx = from.x + ux * from.r * 0.82 + uy * off;
    const sy = from.y + uy * from.r * 0.82 - ux * off;
    out.push({ x0: sx, y0: sy, x1: sx + ux * len, y1: sy + uy * len, d, from, to, ux, uy, len });
  }
  return out;
}

/** Sum of the bond dipoles, tip to tail: the net arrow. { x, y, len, ang }. */
export function netOf(vecs) {
  const x = vecs.reduce((s, v) => s + (v.x1 - v.x0), 0);
  const y = vecs.reduce((s, v) => s + (v.y1 - v.y0), 0);
  const len = Math.hypot(x, y);
  return { x, y, len, ang: Math.atan2(y, x), cancels: len < NET_MIN };
}

/** The net arrow of a laid-out molecule, from the arrows actually drawn. */
export function netOfMol(m) { return netOf(dipoles(m)); }

/** Where to start the tip-to-tail chain so the whole chain sits on (cx, cy). */
export function chainAt(vecs, cx, cy) {
  const pts = [{ x: 0, y: 0 }];
  vecs.forEach((v) => pts.push({ x: pts[pts.length - 1].x + (v.x1 - v.x0), y: pts[pts.length - 1].y + (v.y1 - v.y0) }));
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  return {
    x: cx - (Math.max(...xs) + Math.min(...xs)) / 2,
    y: cy - (Math.max(...ys) + Math.min(...ys)) / 2,
    pts,
  };
}

/** 'cancels' or a net arrow: the one-word verdict a molecule gets. */
export function verdictOf(m) { return netOfMol(m).cancels ? 'cancels' : 'net arrow'; }

// -- Drawing ---------------------------------------------------------------------

/** A fat arrow from (x0,y0) to (x1,y1). */
export function drawArrow(ctx, x0, y0, x1, y1, col, o = {}) {
  const w = o.w ?? 4, head = o.head ?? 12;
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
  if (L < 1) return;
  const ux = dx / L, uy = dy / L;
  const hx = x1 - ux * head, hy = y1 - uy * head;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(hx - uy * head * 0.6, hy + ux * head * 0.6);
  ctx.lineTo(hx + uy * head * 0.6, hy - ux * head * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Dashed path through points, with a dot at each end: the way the arrows add up. */
export function drawLoop(ctx, c, pts, col, o = {}) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
  if (o.close) ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  for (const p of [pts[0], pts[pts.length - 1]]) {
    if (!o.dots) break;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

/** An atom character: cushion, flat body, highlight, eyes, mouth, name chip. */
export function drawAtom(ctx, c, sym, x, y, r, o = {}) {
  // Carbon is the darkest fill in the palette; lift it a little so it reads.
  const col = sym === 'C' ? lighten(atomCol(c, sym), 0.16) : atomCol(c, sym);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.dim) ctx.globalAlpha *= 0.5;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.12, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.42, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  if (o.plain) { ctx.restore(); return; }        // a shelf thumbnail: a ball, no face
  if (o.face !== false) {
    const ink = darken(col, 0.75);
    const ex = r * 0.3, er = Math.max(2.6, r * 0.1);
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * ex, y - r * 0.04, er, er * 1.25);
      ctx.fillStyle = ink;
      ctx.fill();
      ellipse(ctx, x + s * ex + er * 0.3, y - r * 0.04 - er * 0.4, er * 0.4, er * 0.4);
      ctx.fillStyle = lighten(col, 0.85);
      ctx.fill();
    }
    ctx.beginPath();
    if (o.mood === 'happy') ctx.arc(x, y + r * 0.3, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
    else ctx.arc(x, y + r * 0.22, r * 0.18, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    // No face: the symbol on a plate of the atom's own colour.
    rr(ctx, x - 12, y - 11, 24, 22, 9);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = darken(col, 0.85);
    ctx.font = font(c, 800, 14, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sym, x, y);
  }
  if (o.lp) {
    for (const ang of o.lp) {
      for (const s of [-1, 1]) {
        const a = (ang + s * 11) * RAD;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8), 4, 0, Math.PI * 2);
        ctx.fillStyle = mix(col, c.label, 0.5);
        ctx.fill();
      }
    }
  }
  if (o.label !== false) pill(ctx, c, sym, x, y + r + 20, { bg: col, size: 14 });
  ctx.restore();
}

/** The bond sticks of a molecule (double bonds drawn as two sticks). */
function drawSticks(ctx, c, m, o) {
  m.bonds.forEach(([a, b]) => {
    const A = m.atoms[a], B = m.atoms[b];
    // A C=O pair is a double bond: two sticks. Everything else here is single.
    const dbl = A.sym === 'C' && B.sym === 'O';
    const reps = dbl ? 2 : 1;
    const ux = (B.x - A.x), uy = (B.y - A.y);
    const L = Math.hypot(ux, uy) || 1;
    const nx = -uy / L, ny = ux / L;
    const trimA = A.r * (a === 0 ? 1.35 : 0.9), trimB = B.r * (b === 0 ? 1.35 : 0.9);
    const ax = A.x + (ux / L) * trimA, ay = A.y + (uy / L) * trimA;
    const bx = B.x - (ux / L) * trimB, by = B.y - (uy / L) * trimB;
    ctx.save();
    ctx.globalAlpha *= o.dim ? 0.4 : 1;
    ctx.strokeStyle = darken(c.label, 0.25);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let j = 0; j < reps; j++) {
      const off = (j - (reps - 1) / 2) * 9;
      ctx.beginPath();
      ctx.moveTo(ax + nx * off, ay + ny * off);
      ctx.lineTo(bx + nx * off, by + ny * off);
      ctx.stroke();
    }
    ctx.restore();
  });
}

/**
 * A molecule on the bench. o: {
 *   arrows  0..1 how far the bond arrows have grown in place
 *   chain   0..1 how far they have flown to the tip-to-tail chain
 *   net     0..1 how far the net arrow has drawn
 *   origin  [x, y] where the tip-to-tail chain starts
 *   face    false for a plain structural drawing (pickers, thumbnails)
 *   label   false to hide the atom name chips
 *   dim     true to push the molecule back
 * }
 * Returns { vecs, net, loop } so the caller can label the result.
 */
export function drawMolecule(ctx, c, m, o = {}) {
  const vecs = dipoles(m);
  const net = netOf(vecs);
  const t = o.t ?? 0;
  const lone = o.face === false ? null : m.spec.lone;

  drawSticks(ctx, c, m, o);
  m.atoms.forEach((a, i) => drawAtom(ctx, c, a.sym, a.x, a.y, a.r, {
    face: o.face !== false, label: o.label !== false, lp: i === 0 ? lone : null, dim: o.dim, plain: o.plain,
  }));

  // Bond arrows: in place on the bonds, and a copy flying to the chain.
  const ox = o.origin?.[0] ?? m.box.x, oy = o.origin?.[1] ?? m.box.y;
  const pts = [{ x: ox, y: oy }];
  vecs.forEach((v) => pts.push({ x: pts[pts.length - 1].x + (v.x1 - v.x0), y: pts[pts.length - 1].y + (v.y1 - v.y0) }));
  const grow = Math.max(0, Math.min(1, o.arrows ?? 0));
  const fly = Math.max(0, Math.min(1, o.chain ?? 0));
  const col = o.arrowCol ?? c.warning;
  if (grow > 0) {
    vecs.forEach((v, i) => {
      const g = Math.max(0, Math.min(1, grow * vecs.length - i));
      if (g <= 0) return;
      ctx.save();
      ctx.globalAlpha *= 1 - 0.45 * fly;      // the pulls stay on the bonds
      drawArrow(ctx, v.x0, v.y0, v.x0 + (v.x1 - v.x0) * g, v.y0 + (v.y1 - v.y0) * g, col, { w: 4, head: 12 });
      ctx.restore();
    });
  }
  if (grow > 0 && fly > 0) {
    vecs.forEach((v, i) => {
      const g = Math.max(0, Math.min(1, grow * vecs.length - i));
      const f = Math.max(0, Math.min(1, fly * (vecs.length + 1) - i));
      if (f <= 0) return;
      const ax = pts[i].x, ay = pts[i].y;
      const bx = ax + (v.x1 - v.x0), by = ay + (v.y1 - v.y0);
      const x0 = v.x0 + (ax - v.x0) * f, y0 = v.y0 + (ay - v.y0) * f;
      if (f < 0.98) {
        ctx.save();
        ctx.globalAlpha *= 0.5;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(v.x0, v.y0);
        ctx.lineTo(x0, y0);
        ctx.stroke();
        ctx.restore();
      }
      drawArrow(ctx, x0, y0, x0 + (bx - ax) * g, y0 + (by - ay) * g, col, { w: 4, head: 12 });
    });
  }
  if (fly > 0.02) drawLoop(ctx, c, pts, mix(c.warning, c.bgDeep, 0.35), { alpha: fly, dots: true, close: net.cancels });

  // The net arrow: what is left after the sum.
  const ng = Math.max(0, Math.min(1, (o.net ?? 0) * 1.4 - 0.4));
  if (ng > 0) {
    if (net.cancels) {
      const p = pts[pts.length - 1];
      ctx.save();
      ctx.globalAlpha *= ng;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgSurface, c.good, 0.35);
      ctx.fill();
      ctx.restore();
    } else {
      const x0 = ox, y0 = oy;
      drawArrow(ctx, x0, y0, x0 + net.x * ng, y0 + net.y * ng, o.netCol ?? c.accent, { w: 4, head: 17 });
    }
  }
  return { vecs, net, loop: pts };
}

/** A small unpiloted molecule for a picker card. */
export function drawThumb(ctx, c, id, cx, cy, box, o = {}) {
  const m = molecule(id, cx, cy, box, { minK: 0.1, ...o });
  const rMax = (box.h ?? 60) * 0.28;                    // small balls, so a thumbnail reads
  m.atoms.forEach((at) => { at.r = Math.min(at.r, rMax); });
  ctx.save();
  ctx.globalAlpha *= 0.95;
  drawMolecule(ctx, c, m, { face: false, label: false, plain: true, ...o });
  ctx.restore();
  return m;
}

// -- The ghee beat: a long chain, and why it has no sides ------------------------

/**
 * The oil chain: a magnified length of the chain with its four barely-polar
 * arrows (two each way, so they cancel) and a pan of ghee below. o: { arrows, net }
 */
export function drawOilChain(ctx, c, x0, y0, len, o = {}) {
  const g = Math.max(0, Math.min(1, o.arrows ?? 0));
  const col = mix(c.warning, c.bgDeep, 0.42);
  // The chain itself: a long wavy noodle, thicker than anything else here.
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = darken(c.wood, 0.28);
  ctx.lineWidth = 5;
  ctx.beginPath();
  const pts = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const px = x0 + u * len;
    const py = y0 + Math.sin(u * Math.PI * 3) * 9;
    pts.push({ x: px, y: py });
    if (!i) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.strokeStyle = mix(c.wood, c.label, 0.35);
  ctx.lineWidth = 3;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y - 1) : ctx.moveTo(p.x, p.y - 1)));
  ctx.stroke();
  ctx.restore();
  // Hydrogens hanging off it, so it reads as a chain of C and H.
  ctx.save();
  for (let i = 1; i < n; i += 1) {
    const p = pts[i];
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + s * 3, p.y + 15);
      ctx.strokeStyle = darken(c.label, 0.2);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x + s * 3, p.y + 19, 6, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.labelMuted, 0.7);
      ctx.fill();
    }
  }
  ctx.restore();
  // Four arrows: two each way along the chain, all the same length.
  if (g > 0) {
    const al = 34 * g;
    const rows = [[0.22, 1], [0.42, 1], [0.58, -1], [0.78, -1]];
    for (const [u, s] of rows) {
      const i = Math.min(n, Math.round(u * n));
      const p = pts[i];
      const cx = p.x, cy = p.y - 30;
      drawArrow(ctx, s > 0 ? cx - al : cx + al, cy, s > 0 ? cx + al : cx - al, cy, col, { w: 4, head: 12 });
    }
    if (o.net) pill(ctx, c, '0', pts[0].x + 30, pts[0].y - 46, { bg: c.good, size: 15 });
  }
  return pts;
}

/** A shallow pan of ghee, with oil chains lying on it. */
export function drawOilPan(ctx, c, cx, cy, w, t) {
  ctx.save();
  ellipse(ctx, cx, cy + 12, w / 2 + 10, 21);
  ctx.fillStyle = darken(c.wood, 0.34);
  ctx.fill();
  ellipse(ctx, cx, cy + 6, w / 2, 18);
  ctx.fillStyle = mix(c.wood, c.labelMuted, 0.3);
  ctx.fill();
  const pool = mix(c.warning, c.wood, 0.4);
  ellipse(ctx, cx, cy + 4, w / 2 - 11, 13);
  ctx.fillStyle = pool;
  ctx.fill();
  // A brighter meniscus at the front of the pool.
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, w / 2 - 18, 6, 0, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = lighten(pool, 0.25);
  ctx.lineWidth = 3;
  ctx.stroke();
  // Oil chains lying on it.
  for (let i = 0; i < 3; i++) {
    const y = cy - 1 + i * 6;
    const x = cx - w / 2 + 22 + i * 26;
    ctx.strokeStyle = darken(pool, 0.3);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let j = 1; j <= 5; j++) ctx.lineTo(x + j * 30, y + Math.sin(j * 1.1 + t * 1.2 + i * 2) * 3);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The salt test of the what-if: a shallow dish of liquid with a grain of salt in
 * it. k = 0 the grain sits on the bottom, k = 1 it has gone into the liquid.
 */
export function drawSaltTest(ctx, c, cx, cy, w, k, o = {}) {
  const kk = Math.max(0, Math.min(1, k));
  ctx.save();
  // The dish: a cushion, a rim and the liquid.
  ellipse(ctx, cx, cy + 12, w / 2 + 8, 19);
  ctx.fillStyle = darken(c.wood, 0.34);
  ctx.fill();
  ellipse(ctx, cx, cy + 6, w / 2, 16);
  ctx.fillStyle = mix(c.wood, c.labelMuted, 0.3);
  ctx.fill();
  ellipse(ctx, cx, cy + 4, w / 2 - 10, 11);
  ctx.fillStyle = mix(c.water, c.bgSurface, 0.35);
  ctx.fill();
  // The salt: a grain that shrinks, then dots spread through the liquid.
  const g = 1 - kk;
  if (g > 0.02) {
    ctx.save();
    ctx.globalAlpha *= 0.35 + 0.65 * g;
    const s = 13 * (0.55 + 0.45 * g);
    rr(ctx, cx - s / 2, cy - 1 - s / 2 + 4 * kk, s, s, 3);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 7; i++) {
    const u = Math.max(0, Math.min(1, kk * 1.4 - i * 0.09));
    if (u <= 0) continue;
    const a = (i / 7) * Math.PI * 2 + (o.t ?? 0) * 0.4;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * u * (w / 2 - 26), cy + Math.sin(a) * u * 5, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.raised, c.water, 0.3);
    ctx.fill();
  }
  ctx.restore();
}

/** A dashed ghost of a shape the learner has not built yet, with a question mark. */
export function drawGhost(ctx, c, m, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 0.75;
  ctx.strokeStyle = o.col ?? c.labelMuted;
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  const hub = m.atoms[0];
  for (const a of m.atoms.slice(1)) {
    ctx.moveTo(hub.x + ((a.x - hub.x) * 0.22), hub.y + ((a.y - hub.y) * 0.22));
    ctx.lineTo(a.x - (a.x - hub.x) * 0.14, a.y - (a.y - hub.y) * 0.14);
  }
  ctx.stroke();
  ctx.setLineDash([4, 5]);
  for (const a of m.atoms) {
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r * 0.92, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// -- Layout -----------------------------------------------------------------------

export const BENCH = { x: 20, y: 48, w: 400, h: 332, cx: 120, cy: 214, chain: [300, 214], shelf: 350, target: { w: 196, h: 206 } };
export const THUMB = { w: 88, h: 52 };
export const REC = { x: 436, y: 48, w: 224, h: 240 };

/** The bench card the molecule stands on: a wooden shelf against the wall. */
export function drawBench(ctx, c, o = {}) {
  const b = o.box ?? BENCH;
  rr(ctx, b.x, b.y + 4, b.w, b.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  // A dashed seam: the build side on the left, the sum on the right.
  ctx.save();
  ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.5);
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 7]);
  ctx.beginPath();
  ctx.moveTo(b.cx + 100, b.y + 44);
  ctx.lineTo(b.cx + 100, b.y + b.h - 44);
  ctx.stroke();
  ctx.restore();
  const wood = darken(c.wood, 0.32);
  rr(ctx, b.x + 14, b.shelf, b.w - 28, 12, 6);
  ctx.fillStyle = darken(wood, 0.35);
  ctx.fill();
  rr(ctx, b.x + 14, b.shelf - 4, b.w - 28, 12, 6);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.fillStyle = lighten(wood, 0.25);
  ctx.fillRect(b.x + 22, b.shelf - 2, b.w - 44, 3);
  if (o.title) pill(ctx, c, o.title, b.x + 16, b.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
}

/**
 * The negative end and the positive ones: a chip on each atom, flipped to the
 * other shoulder when it would hang off the bench.
 */
export function drawEnds(ctx, c, m, net, o = {}) {
  const n = Math.hypot(net.x, net.y) || 1;
  const ux = net.x / n, uy = net.y / n;
  const proj = m.atoms.map((a) => a.x * ux + a.y * uy);
  const lo = Math.min(...proj), span = Math.max(1, Math.max(...proj) - lo);
  const box = o.box;
  m.atoms.forEach((a, i) => {
    const p = (proj[i] - lo) / span;
    if (p >= 0.28 && p <= 0.72) return;
    const neg = p > 0.72;
    const bx = a.x + ux * a.r * 0.25, by = a.y + uy * a.r * 0.25;
    let s = 1;
    if (box) {
      for (const t of [1, -1]) {
        if (bx + uy * a.r * 1.45 * t > box.x + 22 && bx + uy * a.r * 1.45 * t < box.x + box.w - 22
          && by - ux * a.r * 1.45 * t > box.y + 22 && by - ux * a.r * 1.45 * t < box.y + box.h - 22) { s = t; break; }
      }
    }
    pill(ctx, c, neg ? '\u2212' : '+', bx + uy * a.r * 1.45 * s, by - ux * a.r * 1.45 * s,
      { bg: neg ? c.s1 : c.s6, size: 14 });
  });
}

/** A tick or a cross in a coloured disc, drawn as strokes (never a glyph). */
export function drawMark(ctx, c, x, y, r, ok) {
  const col = ok ? c.good : c.bad;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.44, y + r * 0.02);
    ctx.lineTo(x - r * 0.12, y + r * 0.36);
    ctx.lineTo(x + r * 0.46, y - r * 0.34);
  } else {
    ctx.moveTo(x - r * 0.36, y - r * 0.36);
    ctx.lineTo(x + r * 0.36, y + r * 0.36);
    ctx.moveTo(x + r * 0.36, y - r * 0.36);
    ctx.lineTo(x - r * 0.36, y + r * 0.36);
  }
  ctx.stroke();
  ctx.restore();
}

/** The record card: a title and up to six rows of results. */
export function drawRecord(ctx, c, rows, o = {}) {
  const r = o.box ?? REC;
  rr(ctx, r.x, r.y + 4, r.w, r.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, r.x, r.y, r.w, r.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, o.title ?? 'your record', r.x + 14, r.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
  if (o.badge) pill(ctx, c, o.badge, r.x + r.w - 14, r.y + 22, { bg: c.labelMuted, size: 14, align: 'right' });
  const top = r.y + 48, rh = (r.h - 60) / 6;
  rows.forEach((row, i) => {
    const y = top + i * rh + rh / 2;
    ctx.save();
    if (i > 0) {
      ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.6);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r.x + 14, y - rh / 2);
      ctx.lineTo(r.x + r.w - 14, y - rh / 2);
      ctx.stroke();
    }
    ctx.restore();
    if (!row) return;
    ctx.fillStyle = row.done ? c.label : mix(c.bgSurface, c.labelMuted, 0.75);
    ctx.font = font(c, 800, 16, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(row.tag, r.x + 16, y);
    if (row.done) {
      const p = pill(ctx, c, row.verdict, r.x + r.w - 16, y, {
        bg: row.verdict === 'cancels' ? c.labelMuted : c.accent, size: 14, align: 'right',
      });
      if (row.mark) drawMark(ctx, c, p.x0 - 16, y, 10, row.markOk);
    } else {
      pill(ctx, c, '?', r.x + r.w - 16, y, { bg: mix(c.labelMuted, c.bgSurface, 0.25), size: 14, align: 'right' });
    }
  });
  return { top, rh };
}

/** A chip with a leader line to the thing it names (its left end goes to (tx, ty)). */
export function labelThing(ctx, c, text, x, y, tx, ty, col, o = {}) {
  const p = pill(ctx, c, text, x, y, { bg: col, size: o.size ?? 15, ...(o.pop ? { ...o.pop } : {}) });
  const from = o.align === 'left' ? { x: p.x0, y: y } : { x: p.x0 + p.w, y };
  leader(ctx, from.x, from.y, tx, ty, col, 0.7);
  return p;
}
