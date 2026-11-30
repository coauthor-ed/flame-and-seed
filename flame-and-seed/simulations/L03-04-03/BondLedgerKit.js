/**
 * BondLedgerKit - the bond ledger bench for Book IV.3 (L03-04-03): average bond
 * energies in kJ/mol, the small molecules the lesson burns, ball-and-stick bonds
 * that can carry a price tag, the pay / earn ledger cards, and the Hill the two
 * totals plot on. Shared by BondLedgerScene, -labelled and -free-breaking.
 * Not a scene: no class export, and no intermediate base class.
 *
 * Bond energies are standard average values (kJ/mol): C-H 413, O=O 498, C=O 799,
 * O-H 463, H-H 436. Methane burning therefore pays 4x413 + 2x498 = 2648 and earns
 * 2x799 + 4x463 = 3450, a net 802 out - the slide's "about 2650 / about 3450 /
 * about 800". Hydrogen burning is a net 482 out, water splitting a net 482 in.
 */
import { rr, pill, font, darken, lighten, mix, alpha, ellipse, mulberry32 } from '../shared/StoryKit.js';
import { atomCol } from '../shared/TugKit.js';

/** Average bond energies, kJ per mole. */
export const BOND_E = { 'C-H': 413, 'O=O': 498, 'C=O': 799, 'O-H': 463, 'H-H': 436 };
/** Atom radius on the bench, design px at scale 1. */
export const ATOM_R = { H: 11, C: 17, O: 15 };
/** Order the ledger lists bond kinds in, so the columns read the same each time. */
const KIND_ORDER = ['C-H', 'O=O', 'C=O', 'O-H', 'H-H'];

/**
 * The molecules, laid out flat. atoms [{ s, x, y }], bonds [{ a, b, n, key }],
 * where n is the number of shared pairs (2 = a double bond).
 */
export const MOLS = {
  ch4: {
    name: 'CH4', key: 'CH4', y0: -49, y1: 49,
    atoms: [{ s: 'C', x: 0, y: 0 }, { s: 'H', x: 0, y: -34 }, { s: 'H', x: 34, y: 0 }, { s: 'H', x: 0, y: 34 }, { s: 'H', x: -34, y: 0 }],
    bonds: [
      { a: 0, b: 1, n: 1, key: 'C-H' },
      { a: 0, b: 2, n: 1, key: 'C-H' },
      { a: 0, b: 3, n: 1, key: 'C-H' },
      { a: 0, b: 4, n: 1, key: 'C-H' },
    ],
  },
  o2: {
    name: 'O2', key: 'O=O', y0: -15, y1: 15,
    atoms: [{ s: 'O', x: -30, y: 0 }, { s: 'O', x: 30, y: 0 }],
    bonds: [{ a: 0, b: 1, n: 2, key: 'O=O' }],
  },
  co2: {
    name: 'CO2', key: 'C=O', y0: -15, y1: 15,
    atoms: [{ s: 'O', x: -52, y: 0 }, { s: 'C', x: 0, y: 0 }, { s: 'O', x: 52, y: 0 }],
    bonds: [
      { a: 0, b: 1, n: 2, key: 'C=O' },
      { a: 1, b: 2, n: 2, key: 'C=O' },
    ],
  },
  h2o: {
    name: 'H2O', key: 'O-H', y0: -21, y1: 31,
    atoms: [{ s: 'O', x: 0, y: -6 }, { s: 'H', x: -38, y: 20 }, { s: 'H', x: 38, y: 20 }],
    bonds: [
      { a: 0, b: 1, n: 1, key: 'O-H' },
      { a: 0, b: 2, n: 1, key: 'O-H' },
    ],
  },
  h2: {
    name: 'H2', key: 'H-H', y0: -11, y1: 11,
    atoms: [{ s: 'H', x: -26, y: 0 }, { s: 'H', x: 26, y: 0 }],
    bonds: [{ a: 0, b: 1, n: 1, key: 'H-H' }],
  },
};

/** The three reactions the lesson runs through its ledger. */
export const REACTIONS = [
  { id: 'methane', name: 'methane burning', formula: 'CH4 + 2 O2 \u2192 CO2 + 2 H2O', left: ['ch4', 'o2', 'o2'], right: ['co2', 'h2o', 'h2o'] },
  { id: 'hydrogen', name: 'hydrogen burning', formula: '2 H2 + O2 \u2192 2 H2O', left: ['h2', 'h2', 'o2'], right: ['h2o', 'h2o'] },
  { id: 'water', name: 'water splitting', formula: '2 H2O \u2192 2 H2 + O2', left: ['h2o', 'h2o'], right: ['h2', 'h2', 'o2'] },
];

export function reaction(id) { return REACTIONS.find((r) => r.id === id) || REACTIONS[0]; }

/**
 * The bond kinds on one side of a reaction, in KIND_ORDER:
 * [{ key, n, each, total }] - n is how many bonds of that kind the side has.
 */
export function sideRows(rx, side) {
  const ids = side === 'break' ? rx.left : rx.right;
  const map = new Map();
  for (const id of ids) {
    for (const b of MOLS[id].bonds) {
      const e = map.get(b.key) || { key: b.key, n: 0, each: BOND_E[b.key] };
      e.n += 1;
      map.set(b.key, e);
    }
  }
  return [...map.values()]
    .sort((a, b) => KIND_ORDER.indexOf(a.key) - KIND_ORDER.indexOf(b.key))
    .map((r) => ({ ...r, total: r.n * r.each }));
}

/** What the whole ledger comes to: { pay, earn, net } in kJ per mole. net > 0 = heat out. */
export function totals(rx) {
  const pay = sideRows(rx, 'break').reduce((s, r) => s + r.total, 0);
  const earn = sideRows(rx, 'make').reduce((s, r) => s + r.total, 0);
  return { pay, earn, net: earn - pay };
}

/**
 * The middle of the first bond of one kind on a placed stack (see stackMols), which
 * is what a price tag points at. Returns { x, y }, or null if the side has none.
 */
export function bondMid(placed, key) {
  for (const p of placed) {
    const m = MOLS[p.id];
    for (const b of m.bonds) {
      if (b.key !== key) continue;
      const A = m.atoms[b.a], B = m.atoms[b.b];
      return { x: p.cx + ((A.x + B.x) / 2) * p.k, y: p.cy + ((A.y + B.y) / 2) * p.k };
    }
  }
  return null;
}

/** Lay a side's molecules out as one vertical stack, centred on (cx, cy). */
export function stackMols(ids, cx, cy, k, gap) {
  const hs = ids.map((id) => (MOLS[id].y1 - MOLS[id].y0) * k);
  const total = hs.reduce((s, h) => s + h, 0) + gap * (ids.length - 1);
  let y = cy - total / 2;
  return ids.map((id, i) => {
    const mid = y + hs[i] / 2;
    y += hs[i] + gap;
    return { id, cx, cy: mid, k };
  });
}

/** Every atom of every molecule on a side, with the bond each pair of atoms shares. */
export function sideAtoms(ids) {
  const out = [];
  ids.forEach((id, mi) => {
    MOLS[id].atoms.forEach((a, ai) => out.push({ mi, ai, id, sym: a.s, ax: a.x, ay: a.y }));
  });
  return out;
}

/** Relative luminance of a resolved colour, WCAG weights. */
function lum(col) {
  const s = String(col);
  let m = /^#([0-9a-f]{6})/i.exec(s);
  let r, g, b;
  if (m) {
    r = parseInt(m[1].slice(0, 2), 16) / 255;
    g = parseInt(m[1].slice(2, 4), 16) / 255;
    b = parseInt(m[1].slice(4, 6), 16) / 255;
  } else {
    m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
    if (!m) return 0.5;
    r = +m[1] / 255; g = +m[2] / 255; b = +m[3] / 255;
  }
  const f = (v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/** WCAG contrast ratio between two resolved colours. */
function contrast(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * The fill an atom's ball wears, checked against the wall behind it. Hydrogen is
 * the palest colour in the kit (label-muted lightened well past white), which is
 * right on the dark wall and 1.35:1 on the light one, where a ball that size all
 * but disappears. So walk it down its own hue until it clears the wall by the
 * 3:1 a graphic element needs. Carbon and oxygen clear it unaltered in both
 * themes, and so does every atom in the dark one, so this only ever moves the
 * ball that was failing. The bench uses the same fill, and its key swatch, so a
 * hydrogen is one colour wherever the learner meets it in this lesson.
 */
export function atomBodyCol(c, sym) {
  const base = atomCol(c, sym);
  const wall = c.bgDeep;
  if (contrast(base, wall) >= 3) return base;
  let col = base;
  for (let t = 0.1; t <= 0.7; t += 0.1) {
    col = darken(base, t);
    if (contrast(col, wall) >= 3) break;
  }
  return col;
}

/**
 * A molecule as flat balls and sticks. o: { lit: Set of bond keys whose price is
 * paid, hotKey: the key the learner is on, t }.
 */
export function drawMoleculeAt(ctx, c, id, cx, cy, k, o = {}) {
  const m = MOLS[id];
  const P = m.atoms.map((a) => ({ x: cx + a.x * k, y: cy + a.y * k, s: a.s, r: (ATOM_R[a.s] || 12) * k }));
  m.bonds.forEach((b) => {
    const A = P[b.a], B = P[b.b];
    const len = Math.hypot(B.x - A.x, B.y - A.y) || 1;
    const nx = -(B.y - A.y) / len, ny = (B.x - A.x) / len;
    const on = o.lit?.has(b.key);
    const hot = o.hotKey === b.key;
    for (let p = 0; p < b.n; p++) {
      const off = (p - (b.n - 1) / 2) * 8 * k;
      ctx.beginPath();
      ctx.moveTo(A.x + nx * off, A.y + ny * off);
      ctx.lineTo(B.x + nx * off, B.y + ny * off);
      ctx.lineCap = 'round';
      ctx.strokeStyle = hot ? c.accent : on ? c.wood : mix(c.bgDeep, c.label, 0.34);
      ctx.lineWidth = Math.max(2, 4 * k);
      ctx.stroke();
    }
    if (on && o.glow !== false) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.12 * Math.sin((o.t || 0) * 3);
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.lineCap = 'round';
      ctx.strokeStyle = c.wood;
      ctx.lineWidth = Math.max(3, 8 * k);
      ctx.stroke();
      ctx.restore();
    }
  });
  P.forEach((p) => {
    const col = atomBodyCol(c, p.s);
    ctx.beginPath();
    ctx.arc(p.x, p.y + 3 * k, p.r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, p.x - p.r * 0.34, p.y - p.r * 0.38, p.r * 0.3, p.r * 0.18, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  });
  return P;
}

/** One loose atom (the free-breaking world): same ball, with a face. */
export function drawLooseAtom(ctx, c, sym, x, y, r, t, o = {}) {
  const col = atomBodyCol(c, sym);
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.38, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.face === false || r < 7) return;
  const er = r * 0.22, ex = r * 0.32, ey = -r * 0.05;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * ex, y + ey, er, er * 1.15);
    ctx.fillStyle = lighten(col, 0.92);
    ctx.fill();
    ellipse(ctx, x + s * ex + er * 0.3, y + ey + er * 0.2, er * 0.55, er * 0.62);
    ctx.fillStyle = darken(col, 0.82);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.3, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * A ledger column card: title, the side's running total, and one tappable row per
 * bond kind. shown is a Set of keys already priced. Returns the row rectangles so
 * the scene can hit-test in design coordinates.
 */
export function drawLedgerCard(ctx, c, box, o) {
  const { x, y, w, h } = box;
  const accent = o.side === 'pay' ? c.s6 : c.s3;
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = o.dim ? mix(c.bgSurface, c.bgDeep, 0.4) : c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = o.hot ? c.accent : alpha(c.stroke, 0.8);
  ctx.lineWidth = o.hot ? 3 : 2;
  ctx.stroke();

  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.title, x + 14, y + 20);

  ctx.fillStyle = o.sum > 0 ? c.label : alpha(c.label, 0.45);
  ctx.font = font(c, 800, 22, true);
  ctx.textAlign = 'right';
  ctx.fillText(String(o.sum), x + w - 14, y + 21);

  const rects = [];
  o.rows.forEach((r, i) => {
    const ry = y + 36 + i * 23;
    const rect = { x: x + 8, y: ry, w: w - 16, h: 21, key: r.key };
    rects.push(rect);
    if (o.hot && !r.shown) {
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 6);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.2);
      ctx.fill();
    }
    ctx.fillStyle = o.dim ? c.labelMuted : c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.fillText(`${r.key} \u00d7 ${r.n}`, x + 16, ry + 11);
    if (r.shown) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'right';
      ctx.fillText(String(r.each), x + w - 74, ry + 11);
      ctx.fillStyle = accent;
      ctx.font = font(c, 800, 15, true);
      ctx.fillText(String(r.total), x + w - 16, ry + 11);
    } else {
      pill(ctx, c, '?', x + w - 30, ry + 11, { bg: o.hot ? c.accent : alpha(c.labelMuted, 0.55), size: 14 });
    }
  });
  return rects;
}

/**
 * The Hill the two totals plot on: reactants high on the left, products on the
 * right, the drop the net. o: { x0, x1, yBase, bottom, dropPx, net, t }.
 */
export function drawLedgerHill(ctx, c, o) {
  const { x0, x1, yBase, bottom } = o;
  const yL = yBase, yR = yBase + o.dropPx;
  const col = o.net >= 0 ? c.s3 : c.s1;
  const xa = x0 + (x1 - x0) * 0.36, xb = x0 + (x1 - x0) * 0.64;
  const yAt = (x) => {
    if (x <= xa) return yL;
    if (x >= xb) return yR;
    const u = (x - xa) / (xb - xa);
    return yL + (yR - yL) * (0.5 - 0.5 * Math.cos(Math.PI * u));
  };
  ctx.beginPath();
  ctx.moveTo(x0, yAt(x0));
  for (let x = x0; x <= x1; x += 4) ctx.lineTo(x, yAt(x));
  ctx.lineTo(x1, bottom);
  ctx.lineTo(x0, bottom);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, col, 0.26);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0, yAt(x0));
  for (let x = x0; x <= x1; x += 4) ctx.lineTo(x, yAt(x));
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  pill(ctx, c, 'reactants', x0 + 74, yL - 22, { bg: c.s1, size: 14 });
  pill(ctx, c, 'products', x1 - 74, yR - 22, { bg: col, size: 14 });

  // The drop: a dashed line between the two levels, and the number beside it.
  const xm = (x0 + x1) / 2;
  ctx.save();
  ctx.strokeStyle = alpha(c.label, 0.55);
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(xm, yL);
  ctx.lineTo(xm, yR);
  ctx.stroke();
  ctx.restore();
  if (o.net > 1) {
    // heat coming off the drop: three short rays
    ctx.save();
    ctx.strokeStyle = c.flame;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const x = xm + i * 16;
      ctx.beginPath();
      ctx.moveTo(x, yL + 8);
      ctx.lineTo(x + i * 4, yL + 22);
      ctx.stroke();
    }
    ctx.restore();
  }
  return { yL, yR, xm, col };
}

/** The Hill's drop, in px, for a net in kJ/mol. Downhill (heat out) is the big drop. */
export function dropPx(net) {
  return net >= 0 ? Math.min(70, (net / 802) * 70) : Math.max(-34, (net / 482) * 34);
}

// -- the free-breaking kitchen: a gas stove, a pan of water, a wall pipe ---------------

/**
 * A gas stove with a pan on it, standing on a counter whose top line is y.
 * k = 1 with the water in it, 0 empty. lit fades the flame.
 */
export function drawStove(ctx, c, x, y, o = {}) {
  const k = o.water ?? 1;
  const lit = o.lit ?? 1;
  const body = mix(c.waste, c.labelMuted, 0.22);
  rr(ctx, x - 60, y - 40, 120, 42, 9);
  ctx.fillStyle = darken(body, 0.35);
  ctx.fill();
  rr(ctx, x - 60, y - 42, 120, 42, 9);
  ctx.fillStyle = body;
  ctx.fill();
  ellipse(ctx, x, y - 44, 42, 10);
  ctx.fillStyle = darken(body, 0.3);
  ctx.fill();
  ellipse(ctx, x, y - 46, 40, 9);
  ctx.fillStyle = lighten(body, 0.3);
  ctx.fill();
  // The gas flame licks out from under the pan; the pan is drawn over its foot.
  if (lit > 0.02) {
    ctx.save();
    ctx.globalAlpha *= lit;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * 50, y - 44);
      ctx.quadraticCurveTo(x + s * 62, y - 58, x + s * 52, y - 70);
      ctx.quadraticCurveTo(x + s * 44, y - 58, x + s * 50, y - 44);
      ctx.closePath();
      ctx.fillStyle = c.flame;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + s * 50, y - 46);
      ctx.quadraticCurveTo(x + s * 57, y - 56, x + s * 51, y - 63);
      ctx.quadraticCurveTo(x + s * 46, y - 55, x + s * 50, y - 46);
      ctx.closePath();
      ctx.fillStyle = c.warning;
      ctx.fill();
    }
    ctx.restore();
  }
  // The pan: a shallow bowl, a rim and a handle.
  ctx.beginPath();
  ctx.moveTo(x - 54, y - 52);
  ctx.quadraticCurveTo(x - 42, y - 28, x, y - 28);
  ctx.quadraticCurveTo(x + 42, y - 28, x + 54, y - 52);
  ctx.closePath();
  ctx.fillStyle = darken(body, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 54, y - 56);
  ctx.quadraticCurveTo(x - 42, y - 32, x, y - 32);
  ctx.quadraticCurveTo(x + 42, y - 32, x + 54, y - 56);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(body, 0.25);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 52, y - 50);
  ctx.lineTo(x + 96, y - 60);
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, x, y - 56, 54, 12);
  ctx.fillStyle = lighten(body, 0.22);
  ctx.fill();
  if (k > 0.02) {
    ctx.save();
    ctx.globalAlpha *= k;
    ellipse(ctx, x, y - 56, 44, 8);
    ctx.fillStyle = mix(c.bgDeep, c.water, 0.75);
    ctx.fill();
    ellipse(ctx, x - 6, y - 58, 26, 4);
    ctx.fillStyle = alpha(c.water, 0.6);
    ctx.fill();
    ctx.restore();
  }
  return { x, y, water: k, lit };
}

/** A gas pipe up the wall, with the valve. */
export function drawGasPipe(ctx, c, x, yTop, yBot) {
  const col = mix(c.stroke, c.labelMuted, 0.35);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(x, yTop);
  ctx.lineTo(x, yBot);
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x, yTop);
  ctx.lineTo(x, yBot);
  ctx.stroke();
  rr(ctx, x - 9, yTop - 6, 18, 14, 4);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  rr(ctx, x - 9, yTop - 8, 18, 14, 4);
  ctx.fillStyle = lighten(col, 0.35);
  ctx.fill();
  ctx.restore();
}

/** One molecule as its atoms, with a bond between each pair: [{ s, x, y, a, b, n }]. */
export function flatAtoms(id) {
  const m = MOLS[id];
  return m.atoms.map((a, i) => {
    const bond = m.bonds.find((b) => b.a === i || b.b === i);
    return {
      s: a.s, x: a.x, y: a.y,
      to: bond ? (bond.a === i ? bond.b : bond.a) : -1,
      n: bond ? bond.n : 0,
    };
  });
}

/**
 * A world where the price of breaking can be taken away. The molecules each break
 * at their own moment, so the counts read exactly: a molecule is either whole or
 * gone, and its atoms have drifted apart by the time it is.
 */
export class FogWorld {
  /** items: [{ id, cx, cy, k }]; MOVE_S is how long the whole change takes. */
  constructor(items, rnd, moveS = 2) {
    this.items = items;
    this.moveS = moveS;
    this._move = 0;
    this.free = false;
    this.atoms = [];
    this.bonds = 0;
    let i = 0;
    for (const it of items) {
      const a = flatAtoms(it.id);
      // Each molecule gets its own moment, so they come apart one after another.
      const at = 0.18 + (i / items.length) * 0.42;
      const base = this.atoms.length;
      for (let j = 0; j < a.length; j++) {
        const p = a[j];
        const home = { x: it.cx + p.x * it.k, y: it.cy + p.y * it.k, r: (ATOM_R[p.s] || 12) * it.k };
        this.atoms.push({ ...home, s: p.s, mi: i, at, to: p.to >= 0 ? base + p.to : -1, free: this._target(i) });
      }
      this.bonds += a.filter((p) => p.to >= 0).length;
      i += 1;
    }
    this.home = this.atoms.map((p) => ({ x: p.x, y: p.y, r: p.r, s: p.s }));
    this.sizes = [];
    for (const it of items) this.sizes.push(flatAtoms(it.id).length);
    this._whole = items.map((_, i) => i);
  }

  /**
   * Where one atom ends up in the fog: the emptiest cell of a jittered grid over
   * the air, so eighteen atoms spread evenly instead of clumping in one corner.
   */
  _target(i) {
    const rnd = mulberry32(101 + i * 37);
    let best = { x: 340, y: 240 }, bestD = -1;
    for (let gx = 0; gx < 6; gx++) {
      for (let gy = 0; gy < 4; gy++) {
        const q = { x: 62 + gx * 99 + (rnd() - 0.5) * 52, y: 126 + gy * 70 + (rnd() - 0.5) * 32 };
        let d = 1e9;
        // measured against where the atoms already scattered to, not where they started
        for (const p of this.atoms) d = Math.min(d, (p.free.x - q.x) ** 2 + (p.free.y - q.y) ** 2);
        if (d > bestD) { bestD = d; best = q; }
      }
    }
    return best;
  }

  get moving() { return this.free ? this._move < 1 : this._move > 0; }
  /** 0 = every molecule whole, 1 = a fog of single atoms. */
  get u() { return this._move; }
  /** How many molecules are still whole, and how many atoms are loose. */
  get mols() { return this._whole.length; }
  get loose() { return this.atoms.length - this._whole.reduce((s, i) => s + this.sizes[i], 0); }
  get broken() { return this._move >= 1; }
  get whole() { return this._move <= 0; }

  set(free) {
    this.free = free;
  }

  step(d) {
    const rate = d / this.moveS;
    this._move = this.free
      ? Math.min(1, this._move + rate)
      : Math.max(0, this._move - rate * 1.5);
    this.count();
  }

  /** Recompute the set of whole molecules; call once a frame before the getters. */
  count() {
    this._whole = this.items.map((_, i) => i).filter((i) => this._move < this.atoms.find((p) => p.mi === i).at);
    return this;
  }

  /** How far one molecule's atoms have scattered, 0..1. */
  drift(mi) {
    const at = this.atoms.find((p) => p.mi === mi).at;
    if (this._move <= at) return 0;
    return Math.min(1, (this._move - at) / (1 - at));
  }

  /** Where an atom is now: { x, y, r, s, face }. */
  at(i) {
    const h = this.home[i], p = this.atoms[i];
    const k = this.drift(p.mi);
    const e = k * k * (3 - 2 * k);
    return { x: h.x + (p.free.x - h.x) * e, y: h.y + (p.free.y - h.y) * e, r: h.r, s: h.s, face: k > 0.35 };
  }
}
