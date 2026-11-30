/**
 * GroupKit - the L04-03-01 "group spotter" bench, shared by the three
 * GroupSpotterScene presets: six molecules drawn as skeletons with letters, the
 * three tests Ajji's Lens offers (a drop in water, a drop of indicator, a
 * polarity arrow), what each molecule really does, the record grid, the tumbler
 * and vial rigs, a chemist who gives up, and the random-group what-if world.
 * Not a scene: no scene class here.
 *
 * The chemistry is real, not the slide's shorthand:
 *   - the spirit (ethanol, C2H6O) and glycerol (C3H8O3) are miscible in water;
 *   - kerosene does not mix at all - it is drawn as C8H18, the short end of the
 *     real C8-C16 mixture, so it carries no polar spot at all;
 *   - vinegar's acid (acetic, C2H4O2) is miscible and turns the indicator;
 *   - the long-chain alcohol (C8H17OH) and long-chain acid (C8H15COOH) keep a
 *     polar spot and the acid still turns the indicator, faintly, but their
 *     oily tails outweigh it: roughly 0.5 g and 0.7 g per litre of water.
 * Only the acid is sour. A hydroxyl gives no hydrogen ion, so the long-chain
 * alcohol's indicator does not move at all (longalc.ind is 'none'), and the
 * scene reads that word off the molecule's own row rather than a shared list.
 */
import {
  W, H, alpha, mix, lighten, darken, font, rr, ellipse, blob, pill, sparkle,
  mulberry32, outBack,
} from '../shared/StoryKit.js';

export * from '../shared/StoryKit.js';

// -- The shelf of molecules ------------------------------------------------------------------

export const MOL_IDS = ['spirit', 'kerosene', 'vinegar', 'longalc', 'longacid', 'glycerol'];

/**
 * name    the full name, on the specimen card
 * row     the short name, on the record's left column
 * formula what the skeleton counts up to
 * groups  functional groups hung on the chain: { kind, at: carbon index }
 * water / ind / pol   the honest result of each of the three tests
 * sol     how much of a litre of water it actually dissolves into
 */
export const MOLS = {
  spirit: {
    name: 'spirit', row: 'spirit', formula: 'C2H6O', carbons: 2,
    groups: [{ kind: 'hydroxyl', at: 1 }],
    water: 'mixes', ind: 'none', pol: 'polar', sol: 'all of it',
  },
  kerosene: {
    name: 'kerosene', row: 'kerosene', formula: 'C8H18', carbons: 8, groups: [],
    water: 'floats', ind: 'none', pol: 'none', sol: '0 g',
  },
  vinegar: {
    name: "vinegar's acid", row: 'vinegar', formula: 'C2H4O2', carbons: 2,
    groups: [{ kind: 'carboxyl', at: 1 }],
    water: 'mixes', ind: 'sour', pol: 'polar', sol: 'all of it',
  },
  longalc: {
    name: 'long-chain alcohol', row: 'long alcohol', formula: 'C8H18O', carbons: 8,
    groups: [{ kind: 'hydroxyl', at: 0 }],
    water: 'floats', ind: 'none', pol: 'polar', sol: '0.5 g',
  },
  longacid: {
    name: 'long-chain acid', row: 'long acid', formula: 'C8H16O2', carbons: 8,
    groups: [{ kind: 'carboxyl', at: 0 }],
    water: 'floats', ind: 'faint', pol: 'polar', sol: '0.7 g',
  },
  glycerol: {
    name: 'glycerol', row: 'glycerol', formula: 'C3H8O3', carbons: 3,
    groups: [{ kind: 'hydroxyl', at: 0 }, { kind: 'hydroxyl', at: 1 }, { kind: 'hydroxyl', at: 2 }],
    water: 'mixes', ind: 'none', pol: 'polar', sol: 'all of it',
  },
};

/** How many oxygen letters each skeleton carries: the difference the learner has to find. */
export function countO(id) {
  return MOLS[id].groups.reduce((s, g) => s + (g.kind === 'carboxyl' ? 2 : 1), 0);
}

export const TESTS = {
  water: { name: 'in water', long: 'a drop in water' },
  ind: { name: 'indicator', long: 'a drop of indicator' },
  pol: { name: 'polarity', long: 'polarity arrow' },
};
export const TEST_IDS = ['water', 'ind', 'pol'];

/** word: the terse mark in the record. ok: did the group do its job. */
export const RESULT = {
  mixes: { word: 'mixes', ok: true },
  floats: { word: 'floats', ok: false },
  sour: { word: 'sour', ok: true },
  faint: { word: 'faint', ok: true },
  none: { word: 'none', ok: false },
  polar: { word: 'polar', ok: true },
};
/** The full reading, which depends on which test asked: "no change" is not "no polar spot". */
const LONG = {
  water: { mixes: 'mixes with water', floats: 'floats on water' },
  ind: { sour: 'turns the indicator', faint: 'faintly sour', none: 'no change' },
  pol: { polar: 'polar at the O-H', none: 'no polar spot' },
};
export const resultWord = (test, id) => (id ? RESULT[id].word : '-');
export const resultLong = (test, id) => (id ? LONG[test][id] : 'not tested yet');
export const resultOk = (id) => !!id && RESULT[id].ok;

/** The honest result of one test on one molecule. */
export const outcome = (id, test) => (test === 'pol' ? MOLS[id].pol : MOLS[id][test]);

/** Which molecules the lesson has put on the bench by each observe beat (stage 0 is the Lens). */
export const STAGE_MOLS = {
  1: ['spirit', 'kerosene'],
  2: ['spirit', 'kerosene', 'vinegar'],
  3: ['spirit', 'kerosene', 'vinegar', 'longalc', 'longacid'],
  4: ['spirit', 'kerosene', 'vinegar', 'longalc', 'longacid', 'glycerol'],
};
/** The molecule each beat introduces, so it is the one on the bench when the beat opens. */
export const STAGE_NEW = { 1: 'spirit', 2: 'vinegar', 3: 'longalc', 4: 'glycerol' };

// -- Skeleton geometry -----------------------------------------------------------------------

export const BOND = 42;

/**
 * Angles for `count` new bonds on an atom whose existing bonds point along
 * `used` (radians). They are spread through the widest gaps first, so a chain
 * end continues straight and a middle carbon puts its odd bond overhead.
 */
function gapAngles(used, count) {
  if (!count) return [];
  if (!used.length) {
    return Array.from({ length: count }, (_, i) => -Math.PI / 2 + (i - (count - 1) / 2) * ((Math.PI * 2) / count));
  }
  const s = used.slice().sort((a, b) => a - b);
  const slots = s.map((a, i) => ({ from: a, size: (i + 1 < s.length ? s[i + 1] : s[0] + Math.PI * 2) - a, k: 0 }));
  slots.sort((x, y) => y.size - x.size);
  for (let h = 0; h < count; h++) {
    slots.sort((x, y) => (y.size / (y.k + 1) + 0.3 * y.size) - (x.size / (x.k + 1) + 0.3 * x.size));
    slots[0].k += 1;
  }
  const out = [];
  for (const sl of slots) for (let i = 1; i <= sl.k; i++) out.push(sl.from + (sl.size * i) / (sl.k + 1));
  return out;
}

function bondOrder(g, i) {
  return g.bonds.reduce((s, b) => s + (b.a === i || b.b === i ? b.n : 0), 0);
}

/**
 * One molecule laid out in canvas coordinates (never in a scaled transform, so
 * the letters stay where the check thinks they are).
 * o: { hidH   drop the skeleton's own hydrogens (the cut-away view)
 *      groupAt  move a group to another carbon, e.g. { 1: 0 } for "hung elsewhere" }
 */
export function molGeom(id, cx, cy, k = 1, o = {}) {
  const m = MOLS[id];
  const n = m.carbons;
  const L = BOND * k;
  const atoms = [];
  const bonds = [];
  const usedAt = new Map();
  const x0 = cx - ((n - 1) * L * 0.866) / 2;
  for (let i = 0; i < n; i++) {
    atoms.push({ el: 'C', ch: 'C', x: x0 + i * L * 0.866, y: cy + (i % 2 ? -0.25 : 0.25) * L, ci: i, g: -1 });
    if (i) bonds.push({ a: i - 1, b: i, n: 1, kind: 'cc' });
  }
  const dirTo = (from, to) => Math.atan2(atoms[to].y - atoms[from].y, atoms[to].x - atoms[from].x);
  m.groups.forEach((grp, gi) => {
    const ci = o.groupAt?.[grp.at] ?? grp.at;
    const used = [];
    if (ci > 0) used.push(dirTo(ci, ci - 1));
    if (ci < n - 1) used.push(dirTo(ci, ci + 1));
    const phi = gapAngles(used, 1)[0];
    atoms[ci].g = gi;
    const put = (el, ang, len, gi2) => {
      const j = atoms.length;
      atoms.push({ el, ch: el, x: atoms[ci].x + Math.cos(ang) * len, y: atoms[ci].y + Math.sin(ang) * len, ci, g: gi2 });
      return j;
    };
    if (grp.kind === 'hydroxyl') {
      const oi = put('O', phi, L, gi);
      bonds.push({ a: ci, b: oi, n: 1, kind: 'co' });
      bonds.push({ a: oi, b: put('H', phi + 0.7, L, gi), n: 1, kind: 'oh' });
      usedAt.set(ci, [...used, phi]);
    } else {
      const a1 = put('O', phi - 0.62, L, gi);
      bonds.push({ a: ci, b: a1, n: 2, kind: 'co' });
      const a2 = put('O', phi + 0.62, L, gi);
      bonds.push({ a: ci, b: a2, n: 1, kind: 'co' });
      bonds.push({ a: a2, b: put('H', phi + 0.62 + 0.9, L * 0.95, gi), n: 1, kind: 'oh' });
      usedAt.set(ci, [...used, phi - 0.62, phi + 0.62]);
    }
  });
  const g = { id, k, atoms, bonds, n };
  if (!o.hidH) {
    for (let i = 0; i < n; i++) {
      const nH = 4 - bondOrder(g, i);
      if (nH <= 0) continue;
      for (const ang of gapAngles(usedAt.get(i) ?? [], nH)) {
        const j = atoms.length;
        atoms.push({ el: 'H', ch: 'H', x: atoms[i].x + Math.cos(ang) * L * 0.86, y: atoms[i].y + Math.sin(ang) * L * 0.86, ci: i, g: atoms[i].g });
        bonds.push({ a: i, b: j, n: 1, kind: 'ch' });
      }
    }
  }
  if (o.fit) {
    // Centre the whole molecule on (cx, cy) whatever its length, so a two-carbon
    // spirit and an eight-carbon tail both sit in the middle of the card.
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    for (const a of atoms) {
      const r = atomR(a.el, 1) * k;
      bx0 = Math.min(bx0, a.x - r); by0 = Math.min(by0, a.y - r);
      bx1 = Math.max(bx1, a.x + r); by1 = Math.max(by1, a.y + r);
    }
    const dx = cx - (bx0 + bx1) / 2, dy = cy - (by0 + by1) / 2;
    for (const a of atoms) { a.x += dx; a.y += dy; }
  }
  g.os = atoms.map((a, i) => (a.el === 'O' ? i : -1)).filter((i) => i >= 0);
  g.centres = g.os.map((i) => ({ x: atoms[i].x, y: atoms[i].y }));
  g.oh = (() => {
    const b = g.bonds.find((x) => x.kind === 'oh');
    if (!b) return null;
    const h = b.b === 0 ? g.atoms[b.a] : g.atoms[b.b];
    const ox = b.b === 0 ? g.atoms[b.b] : g.atoms[b.a];
    return { h, o: ox, mx: (h.x + ox.x) / 2, my: (h.y + ox.y) / 2 };
  })();
  return g;
}

// -- Skeleton drawing ------------------------------------------------------------------------

const bondCol = (c) => mix(c.labelMuted, c.waste, 0.3);
export function atomCol(c, el) {
  if (el === 'O') return c.s6;
  if (el === 'H') return mix(c.labelMuted, c.glass, 0.5);
  return mix(c.waste, c.labelMuted, 0.15);
}
const atomR = (el, k) => (el === 'C' ? 15 : el === 'O' ? 16 : 11) * k;

function drawAtom(ctx, c, a, k, o) {
  const col = atomCol(c, a.el);
  const r = atomR(a.el, k);
  ctx.globalAlpha *= o.dim ? 0.45 : 1;
  ctx.beginPath(); ctx.arc(a.x, a.y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, a.x - r * 0.34, a.y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  if (o.letters && a.el !== 'H') {
    // A plate the colour of the ball under the letter, so the letter never sits
    // on the card behind it (S12.3).
    rr(ctx, a.x - 6, a.y - 8, 12, 18, 4);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(a.ch, a.x, a.y + 1);
  }
  ctx.globalAlpha /= o.dim ? 0.45 : 1;
}

/**
 * The skeleton, letters and all. o: { t, hidH, letters (default true), wob,
 * markO: [atom indices] ringed in accent (the learner has spotted them),
 * dim: only the carbon chain, for "the rest of the molecule" }
 * Returns the geometry, so the scene can hit-test the oxygens.
 */
export function drawSkeleton(ctx, c, id, o = {}) {
  const g = o.geom ?? molGeom(id, o.cx ?? W / 2, o.cy ?? 200, o.k ?? 1, o);
  const k = g.k;
  const t = o.t ?? 0;
  const wob = o.wob ?? 0;
  const P = g.atoms.map((a, i) => (wob ? { ...a, x: a.x + Math.sin(t * 3 + i) * wob, y: a.y + Math.cos(t * 2.6 + i * 1.7) * wob } : a));
  g.bonds.forEach((b) => {
    const A = P[b.a], B = P[b.b];
    const len = Math.hypot(B.x - A.x, B.y - A.y) || 1;
    const nx = -(B.y - A.y) / len, ny = (B.x - A.x) / len;
    for (let i = 0; i < b.n; i++) {
      const off = (i - (b.n - 1) / 2) * 8 * k;
      ctx.beginPath();
      ctx.moveTo(A.x + nx * off, A.y + ny * off);
      ctx.lineTo(B.x + nx * off, B.y + ny * off);
      ctx.lineCap = 'round';
      ctx.lineWidth = 5 * k;
      ctx.strokeStyle = bondCol(c);
      ctx.stroke();
    }
  });
  g.atoms.forEach((a, i) => {
    const p = P[i];
    if (a.el === 'C' && o.dim) { drawAtom(ctx, c, p, k, { letters: false, dim: true }); return; }
    drawAtom(ctx, c, p, k, { letters: o.letters !== false });
  });
  const rings = o.markAll ? g.os : o.markO;
  if (rings) for (const i of rings) {
    const p = P[i];
    const rr = atomR('O', k) + 6 + (o.pulse ? 2.5 * Math.sin(t * 4) : 0);
    ctx.beginPath();
    ctx.arc(p.x, p.y, rr, 0, Math.PI * 2);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    sparkle(ctx, p.x + atomR('O', k) + 12, p.y - atomR('O', k) - 4, 6, c.accent);
  }
  g.px = P;
  return g;
}

/** A tumbler of water. x, yb is the bottom centre. o: { level 0..1, tint } */
export function drawGlass(ctx, c, x, yb, w, h, o = {}) {
  const level = o.level ?? 0.62;
  const tw = w * 0.4, bw = w * 0.5;
  const yt = yb - h;
  const path = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x - tw, yt + dy);
    ctx.lineTo(x + tw, yt + dy);
    ctx.quadraticCurveTo(x + bw, yt + h * 0.55 + dy, x + bw - 4, yb - 5 + dy);
    ctx.quadraticCurveTo(x + bw - 4, yb + dy, x + bw - 11, yb + dy);
    ctx.lineTo(x - bw + 11, yb + dy);
    ctx.quadraticCurveTo(x - bw + 4, yb + dy, x - bw + 4, yb - 5 + dy);
    ctx.quadraticCurveTo(x - bw, yt + h * 0.55 + dy, x - tw, yt + dy);
    ctx.closePath();
  };
  path(4);
  ctx.fillStyle = darken(c.glass, 0.5);
  ctx.fill();
  path(0);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.5);
  ctx.fill();
  // The water, opaque, so it reads through the glass.
  const ys = yb - h * level;
  const inset = 5;
  const wx = (yy) => tw + (bw - 5 - tw) * ((yy - yt) / h);
  const wave = (yy) => Math.sin((o.t ?? 0) * 1.2 + yy * 0.05) * 1.2;
  ctx.beginPath();
  ctx.moveTo(x - wx(ys) + inset, ys + wave(ys));
  ctx.quadraticCurveTo(x, ys - 3 + wave(ys + 8), x + wx(ys) - inset, ys + wave(ys));
  ctx.lineTo(x + wx(yb - 7) - inset, yb - 7);
  ctx.lineTo(x - wx(yb - 7) + inset, yb - 7);
  ctx.closePath();
  ctx.fillStyle = o.tint ?? mix(c.bgSurface, c.water, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - wx(ys) + inset, ys + wave(ys));
  ctx.quadraticCurveTo(x, ys - 3 + wave(ys + 8), x + wx(ys) - inset, ys + wave(ys));
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = lighten(c.water, 0.4);
  ctx.stroke();
  // Rim and one highlight streak, so it is glass and not a blue box.
  path(0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = alpha(lighten(c.glass, 0.35), 0.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - tw + 8, yt + 13);
  ctx.quadraticCurveTo(x - bw + 9, yt + h * 0.5, x - bw + 8, yb - 11);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = alpha(lighten(c.glass, 0.55), 0.6);
  ctx.stroke();
  return { top: yt, ySurf: ys, w, h };
}

/** A small bottle of indicator. o: { sour 0..1 (0 pale, 1 full acid colour), t } */
export function drawVial(ctx, c, x, yb, w, h, o = {}) {
  const bw = w, nh = h * 0.28;
  const col = o.sour > 0.5 ? c.s6 : o.sour > 0.02 ? mix(c.bgSurface, c.s6, 0.45) : mix(c.bgSurface, c.s5, 0.42);
  const body = (dy, fill) => {
    rr(ctx, x - bw / 2, yb - h + dy, bw, h, 7);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  body(4, darken(c.glass, 0.5));
  body(0, mix(c.bgSurface, c.glass, 0.3));
  const liq = yb - h * 0.52;
  ctx.beginPath();
  ctx.moveTo(x - bw / 2 + 4, liq + Math.sin((o.t ?? 0) * 1.6) * 1.5);
  ctx.quadraticCurveTo(x, liq - 3, x + bw / 2 - 4, liq);
  ctx.lineTo(x + bw / 2 - 4, yb - 6);
  ctx.lineTo(x - bw / 2 + 4, yb - 6);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - nh * 0.32, yb - h - 7 + 4, nh * 0.64, 10, 3);
  ctx.fillStyle = darken(c.glass, 0.5);
  ctx.fill();
  rr(ctx, x - nh * 0.32, yb - h - 7, nh * 0.64, 10, 3);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - bw / 2 + 6, yb - h * 0.6);
  ctx.lineTo(x - bw / 2 + 8, yb - 12);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.7);
  ctx.stroke();
  return { top: yb - h - 7, w, h: h + 7 };
}

/** A molecule token: a soft blob with a highlight, the thing the drop is made of. */
export function drawToken(ctx, c, x, y, r, col, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  blob(ctx, x, y + r * 0.2, r, r * 0.9, 6, 0.1, x * 0.05);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.9, 6, 0.1, x * 0.05);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.35, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  ctx.restore();
}

/** The token colour for a molecule: a solid, oily tone per row of the shelf. */
export function tokenCol(c, id) {
  return [c.s1, c.s8, c.s4, c.s2, c.s6, c.s5][MOL_IDS.indexOf(id)] ?? c.s1;
}

/** A bottle for the shelf and the record rows: body, neck, label band, highlight. */
export function drawBottle(ctx, c, x, yb, w, h, col) {
  const nw = w * 0.44, nh = h * 0.26, bh = h - nh;
  rr(ctx, x - w / 2 + 2, yb - bh + 3, w, bh, 6);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, yb - bh, w, bh, 6);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - nw / 2 + 1, yb - h + 3, nw, nh + 2, 3);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - nw / 2, yb - h, nw, nh, 3);
  ctx.fillStyle = mix(col, c.glass, 0.3);
  ctx.fill();
  rr(ctx, x - w / 2 + 4, yb - bh + 7, 4, bh - 16, 2);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  rr(ctx, x - w / 2 + 2, yb - bh * 0.5, w - 4, bh * 0.26, 3);
  ctx.fillStyle = mix(col, c.bgSurface, 0.5);
  ctx.fill();
}

/** The polarity badge: an O-H pair with the dipole arrow over it, + at the H, - at the O. */
export function drawPolarityBadge(ctx, c, x, y, k = 1) {
  const hx = x - 36 * k, ox = x + 36 * k, by = y + 14 * k, ay = y - 20 * k;
  const hc = mix(c.labelMuted, c.glass, 0.5);
  ctx.beginPath(); ctx.arc(hx, by + 3, 12 * k, 0, Math.PI * 2);
  ctx.fillStyle = darken(hc, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(hx, by, 12 * k, 0, Math.PI * 2);
  ctx.fillStyle = hc; ctx.fill();
  ctx.beginPath(); ctx.arc(ox, by + 3, 16 * k, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s6, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(ox, by, 16 * k, 0, Math.PI * 2);
  ctx.fillStyle = c.s6; ctx.fill();
  rr(ctx, ox - 6, by - 8 * k, 12, 18, 4);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('O', ox, by + 1);
  ctx.beginPath();
  ctx.moveTo(hx - 8 * k, ay); ctx.lineTo(ox + 10 * k, ay);
  ctx.lineWidth = 4 * k;
  ctx.lineCap = 'round';
  ctx.strokeStyle = c.accent;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ox + 12 * k, ay);
  ctx.lineTo(ox + 2 * k, ay - 6 * k);
  ctx.lineTo(ox + 2 * k, ay + 6 * k);
  ctx.closePath();
  ctx.fillStyle = c.accent;
  ctx.fill();
  ctx.fillStyle = c.accent;
  ctx.fillText('+', hx - 22 * k, ay);
  ctx.fillText('\u2212', ox + 26 * k, ay);
  return { hx, ox, by, ay };
}

/** A dashed hydrogen bond from a group's O-H down into a glass of water. */
export function drawHBond(ctx, c, x0, y0, x1, y1, k = 1) {
  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.lineWidth = 2.5 * k;
  ctx.strokeStyle = c.accent;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
  sparkle(ctx, x1, y1, 5 * k, c.accent);
}

// -- The chemist --------------------------------------------------------------------------------

/**
 * The sim's chemist, drawn from primitives: teal coat, goggles, big eyes, and a
 * mouth that gives up. x, y is the bottom centre of the coat.
 */
export function drawChemist(ctx, c, x, y, s, mood, t) {
  const sk = mix(c.s2, c.warning, 0.5);
  const coat = c.s7;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // coat
  rr(ctx, -30 + 3, -74 + 4, 60, 74, 12);
  ctx.fillStyle = darken(coat, 0.4);
  ctx.fill();
  rr(ctx, -30, -74, 60, 74, 12);
  ctx.fillStyle = coat;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -70); ctx.lineTo(0, -50); ctx.lineTo(12, -70);
  ctx.closePath();
  ctx.fillStyle = darken(coat, 0.22);
  ctx.fill();
  // arms
  for (const sd of [-1, 1]) {
    ctx.save();
    ctx.translate(sd * 27, -46);
    ctx.rotate(sd * 0.3);
    rr(ctx, -7, -6, 14, 34, 7);
    ctx.fillStyle = darken(coat, 0.18);
    ctx.fill();
    ctx.restore();
  }
  // clipboard
  ctx.save();
  ctx.translate(34, -30);
  ctx.rotate(-0.2);
  rr(ctx, -12, -16, 26, 32, 4);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, -8); ctx.lineTo(6, -8); ctx.moveTo(-6, 0); ctx.lineTo(6, 0);
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(c.warning, 0.4);
  ctx.stroke();
  ctx.restore();
  // head
  ctx.beginPath();
  ctx.arc(2, -92, 22, 0, Math.PI * 2);
  ctx.fillStyle = darken(sk, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -94, 22, 0, Math.PI * 2);
  ctx.fillStyle = sk;
  ctx.fill();
  ellipse(ctx, -8, -102, 9, 5, -0.5);
  ctx.fillStyle = lighten(sk, 0.5);
  ctx.fill();
  // goggles
  rr(ctx, -20, -104, 42, 15, 7);
  ctx.fillStyle = alpha(c.glass, 0.85);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-9, -97, 5, 0, Math.PI * 2);
  ctx.arc(11, -97, 5, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  const blink = Math.sin(t * 1.4) > 0.97 ? 0.2 : 1;
  for (const sd of [-1, 1]) {
    ellipse(ctx, sd === -1 ? -9 : 11, -97, 3.4, 4.2 * blink);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  // mouth
  ctx.beginPath();
  if (mood === 'giveup') { ctx.moveTo(-6, -84); ctx.lineTo(6, -84); }
  else { ctx.arc(0, -88, 7, 0.2 * Math.PI, 0.8 * Math.PI); }
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(sk, 0.7);
  ctx.stroke();
  ctx.restore();
}

// -- The random-group what-if world ---------------------------------------------------------------

/**
 * Four molecules that all carry the very same hydroxyl on the very same
 * two-carbon chain. In the real world all four answer "mixes"; in Kabir's
 * random-group world the same group gives a patternless answer. One seed for
 * both worlds, so only the world differs.
 */
export function randomRow(seed = 7) {
  const rnd = mulberry32(seed);
  const row = [0, 1, 2, 3].map(() => (rnd() < 0.5 ? 'mixes' : 'floats'));
  if (row.every((r) => r === row[0])) row[3] = row[0] === 'mixes' ? 'floats' : 'mixes';
  return row;
}

/** The seed both worlds share, so only the world differs between them. */
export const SPOT_SEED = 7;

/** Four runs of the water test, one per identical molecule. */
export class Spotter {
  static RUN_S = 5.2;
  constructor(seed = SPOT_SEED) {
    this.seed = seed;
    this.row = randomRow(seed);
    this.world = 'real';
    this.u = 0;
    this.on = false;
    this.landedAt = [0, 0, 0, 0];
    this._was = [false, false, false, false];
  }
  setWorld(w) { this.world = w; }
  go() { this.u = 0; this.on = true; this._was = [false, false, false, false]; }
  /** How far through its own glass the i-th molecule is, 0..1. */
  p(i) { return this.on ? Math.max(0, Math.min(1, (this.u / Spotter.RUN_S) * 4 - i)) : 0; }
  get landed() { return [0, 1, 2, 3].filter((i) => this.p(i) >= 1).length; }
  get busy() { return this.on && this.u < Spotter.RUN_S; }
  /** What the four tests answer: all the same in our world, patternless in Kabir's. */
  results() { return this.row.map((r) => (this.world === 'random' ? r : 'mixes')); }
  step(d) {
    if (!this.on) return null;
    this.u = Math.min(Spotter.RUN_S, this.u + d);
    for (let i = 0; i < 4; i++) {
      // landedAt is seconds into THIS run, not a wall-clock stamp, so a run that
      // is re-entered later pops its pills at the same rate.
      if (!this._was[i] && this.p(i) >= 1) { this._was[i] = true; this.landedAt[i] = this.u; }
    }
    return this.u >= Spotter.RUN_S ? 'done' : null;
  }
}

// -- The observe bench model -------------------------------------------------------------------------

export const RUN_S = 1.6;

/** The model behind GroupSpotterScene: what is on the bench, what has been tested, what is running. */
export class Bench {
  constructor() { this.reset(); }

  reset() {
    this.mol = 'spirit';
    this.test = 'water';
    this.avail = STAGE_MOLS[1].slice();
    this.rec = {};           // 'spirit:water' -> 'mixes'
    this.run = null;         // { test, mol, u }
    this.marked = {};        // mol id -> [oxygen atom indices the learner has spotted]
    this.msg = null;         // { at, text, ok }
    this.doneAt = -1;
  }

  setStage(stage) {
    this.avail = (STAGE_MOLS[stage] ?? STAGE_MOLS[1]).slice();
    this.mol = STAGE_NEW[stage] ?? this.avail[0] ?? 'spirit';
  }

  get busy() { return !!this.run; }
  tested(mol, test) { return this.rec[`${mol}:${test}`] ?? null; }
  oCount(mol) { return countO(mol); }
  markedFor(mol) { return this.marked[mol] ?? []; }

  /** How many of the available molecules have met all three tests. */
  filled() {
    return this.avail.filter((m) => TEST_IDS.every((t) => this.tested(m, t))).length;
  }
  /** How many cells of the record are filled in. */
  testedCount() {
    return this.avail.reduce((s, m) => s + TEST_IDS.filter((t) => this.tested(m, t)).length, 0);
  }
  total() { return this.avail.length * TEST_IDS.length; }

  start(test) {
    if (this.busy) return false;
    this.run = { test, mol: this.mol, u: 0 };
    this.doneAt = -1;
    this.msg = null;
    return true;
  }

  /** Returns 'done' on the frame the run lands. */
  step(d) {
    if (!this.run) return null;
    this.run.u = Math.min(1, this.run.u + d / RUN_S);
    if (this.run.u >= 1) {
      this.rec[`${this.run.mol}:${this.run.test}`] = outcome(this.run.mol, this.run.test);
      this.run = null;
      this.doneAt = 0;
      return 'done';
    }
    return null;
  }

  /** The learner taps a letter on the skeleton: ring that oxygen. */
  spot(mol, atomIdx) {
    if (!MOLS[mol].groups.length) { this.msg = { text: 'no O on this one', ok: false }; return 'none'; }
    const list = (this.marked[mol] ??= []);
    if (list.includes(atomIdx)) return 'again';
    list.push(atomIdx);
    this.msg = { text: `O spotted: ${list.length} of ${countO(mol)}`, ok: true };
    return 'new';
  }
}
