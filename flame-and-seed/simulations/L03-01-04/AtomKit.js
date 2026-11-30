/**
 * AtomKit - the Atom Accountant's bench (Book I.1.4): molecular tiles, the two
 * pans that count atoms element by element, the board's ten equations, and the
 * tally card under the beam. Not a scene: no class extends a simulation here.
 * Re-exports HillKit (and through it StoryKit and TugKit's atom colours).
 *
 * A tile is one MOLECULES entry, drawn at a chosen scale. An equation is a pair
 * of sides; each side is a list of { n, f } terms. countSide() adds the atoms
 * up exactly as the pans do, so the scene never keeps a second answer.
 */
import {
  W, H, alpha, mix, darken, lighten, font, rr, ellipse, pill, popAt, leader, outBack,
  drawWall, drawCard, mulberry32,
} from '../shared/HillKit.js';

export * from '../shared/HillKit.js';

// -- Elements -----------------------------------------------------------------

/** Element fill, from the closed palette. Iron is not in TugKit's ATOMS key. */
const EXTRA_EL = { Fe: 's8', N: 's1', Ca: 's7', Mg: 's3', Na: 's5', Cl: 's3' };

export function elCol(c, sym) {
  const k = EXTRA_EL[sym];
  if (k) return c[k];
  if (sym === 'H') return lighten(c.labelMuted, 0.55);
  if (sym === 'C') return mix(c.waste, c.labelMuted, 0.2);
  if (sym === 'O') return c.s6;
  return c.s4;
}

/** Screen radius: the big common atoms, the small ones. */
export function elR(sym) {
  if (sym === 'H') return 10;
  if (sym === 'Fe' || sym === 'Ca' || sym === 'Mg' || sym === 'Na' || sym === 'Cl') return 16;
  return 13;
}

/**
 * One atom as a flat ball: cushion shade, fill, highlight, and the symbol on a
 * plate of its own colour (the plate is what the draw check reads as the text's
 * container). o: { face, mood, hot, alpha, scale }
 */
export function drawAtomBall(ctx, c, sym, x, y, r, t, o = {}) {
  const col = o.col ?? elCol(c, sym);
  const rr0 = r * (o.scale ?? 1);
  if (o.hot) {
    ctx.beginPath();
    ctx.arc(x, y, rr0 + 6 + 1.5 * Math.sin(t * 5), 0, Math.PI * 2);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + rr0 * 0.12, rr0, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, rr0, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - rr0 * 0.35, y - rr0 * 0.42, rr0 * 0.3, rr0 * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  if (o.face) {
    const ink = darken(col, 0.72);
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * rr0 * 0.3, y - rr0 * 0.05, rr0 * 0.1, rr0 * 0.13);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    if (o.mood === 'sad') ctx.arc(x, y + rr0 * 0.36, rr0 * 0.18, 1.15 * Math.PI, 1.85 * Math.PI);
    else ctx.arc(x, y + rr0 * 0.24, rr0 * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // Symbol plate + glyph. The plate is never smaller than the 14 px the symbol
  // is drawn at, or the glyph would sit outside its own background.
  const pw = Math.max(21, Math.min(30, rr0 * 1.6));
  rr(ctx, x - pw / 2, y - pw / 2, pw, pw, pw / 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.fillStyle = darken(col, 0.86);
  ctx.font = font(c, 800, Math.max(14, Math.round(rr0 * 0.9)), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sym, x, y + 1);
  ctx.restore();
}

// -- Molecules ----------------------------------------------------------------

/**
 * Ball-and-stick layouts in local units (a 1 is about one bond length). `n` is
 * the number of shared pairs, so a double bond is drawn as two ropes.
 */
/** Three concentric rings for the glucose cluster: 6 C, then 6 O and 6 H, then 6 H. */
function clusterAtoms() {
  const out = [];
  const at = (r, deg) => ({ x: r * Math.cos((deg * Math.PI) / 180), y: r * Math.sin((deg * Math.PI) / 180) });
  for (let i = 0; i < 6; i++) out.push({ s: 'C', ...at(34, i * 60) });
  for (let i = 0; i < 6; i++) out.push({ s: 'O', ...at(70, i * 60) });
  for (let i = 0; i < 6; i++) out.push({ s: 'H', ...at(70, i * 60 + 30) });
  for (let i = 0; i < 6; i++) out.push({ s: 'H', ...at(100, i * 60 + 30) });
  return out;
}

export const MOLECULES = {
  H2: { name: 'hydrogen', atoms: [{ s: 'H', x: -13, y: 0 }, { s: 'H', x: 13, y: 0 }], bonds: [{ a: 0, b: 1, n: 1 }] },
  O2: { name: 'oxygen', atoms: [{ s: 'O', x: -17, y: 0 }, { s: 'O', x: 17, y: 0 }], bonds: [{ a: 0, b: 1, n: 2 }] },
  H2O: { name: 'water', atoms: [{ s: 'O', x: 0, y: -9 }, { s: 'H', x: -21, y: 15 }, { s: 'H', x: 21, y: 15 }], bonds: [{ a: 0, b: 1, n: 1 }, { a: 0, b: 2, n: 1 }] },
  CO2: { name: 'carbon dioxide', atoms: [{ s: 'C', x: 0, y: 0 }, { s: 'O', x: -17, y: 0 }, { s: 'O', x: 17, y: 0 }], bonds: [{ a: 0, b: 1, n: 2 }, { a: 0, b: 2, n: 2 }] },
  CO: { name: 'carbon monoxide', atoms: [{ s: 'C', x: -17, y: 0 }, { s: 'O', x: 17, y: 0 }], bonds: [{ a: 0, b: 1, n: 3 }] },
  C: { name: 'carbon', atoms: [{ s: 'C', x: 0, y: 0 }], bonds: [] },
  Fe: { name: 'iron', atoms: [{ s: 'Fe', x: 0, y: 0 }], bonds: [] },
  Mg: { name: 'magnesium', atoms: [{ s: 'Mg', x: 0, y: 0 }], bonds: [] },
  MgO: { name: 'magnesium oxide', atoms: [{ s: 'Mg', x: -19, y: 0 }, { s: 'O', x: 19, y: 0 }], bonds: [{ a: 0, b: 1, n: 1 }] },
  // A lone oxygen atom. The board writes it; the sim shows that it is not a
  // molecule, so it is drawn as one sad atom with a question mark.
  O: { name: 'a lone oxygen', lone: true, atoms: [{ s: 'O', x: 0, y: 0 }], bonds: [] },
  N2: { name: 'nitrogen', atoms: [{ s: 'N', x: -17, y: 0 }, { s: 'N', x: 17, y: 0 }], bonds: [{ a: 0, b: 1, n: 3 }] },
  NH3: { name: 'ammonia', atoms: [{ s: 'N', x: 0, y: -6 }, { s: 'H', x: -25, y: 12 }, { s: 'H', x: 25, y: 12 }, { s: 'H', x: 0, y: 26 }], bonds: [{ a: 0, b: 1, n: 1 }, { a: 0, b: 2, n: 1 }, { a: 0, b: 3, n: 1 }] },
  C2H6: { name: 'ethane', atoms: [
    { s: 'C', x: 0, y: 0 }, { s: 'C', x: 36, y: 0 },
    { s: 'H', x: -18, y: -28 }, { s: 'H', x: 10, y: -30 }, { s: 'H', x: 18, y: 24 },
    { s: 'H', x: 54, y: -28 }, { s: 'H', x: 70, y: 0 }, { s: 'H', x: 54, y: 28 },
  ], bonds: [{ a: 0, b: 1, n: 1 }, { a: 0, b: 2, n: 1 }, { a: 0, b: 3, n: 1 }, { a: 0, b: 4, n: 1 }, { a: 1, b: 5, n: 1 }, { a: 1, b: 6, n: 1 }, { a: 1, b: 7, n: 1 }] },
  CH4: { name: 'methane', atoms: [
    { s: 'C', x: 0, y: 0 }, { s: 'H', x: -28, y: 13 }, { s: 'H', x: 28, y: 13 }, { s: 'H', x: 0, y: -30 }, { s: 'H', x: 0, y: 32 },
  ], bonds: [{ a: 0, b: 1, n: 1 }, { a: 0, b: 2, n: 1 }, { a: 0, b: 3, n: 1 }, { a: 0, b: 4, n: 1 }] },
  Fe2O3: { name: 'iron oxide', atoms: [
    { s: 'Fe', x: 0, y: -3 }, { s: 'O', x: -34, y: 13 }, { s: 'O', x: 34, y: 13 }, { s: 'O', x: 0, y: 36 },
  ], bonds: [{ a: 0, b: 1, n: 1 }, { a: 0, b: 2, n: 1 }, { a: 0, b: 3, n: 1 }] },
  H2O2: { name: 'hydrogen peroxide', atoms: [
    { s: 'O', x: -18, y: 0 }, { s: 'O', x: 18, y: 0 }, { s: 'H', x: -32, y: 28 }, { s: 'H', x: 32, y: 28 },
  ], bonds: [{ a: 0, b: 1, n: 1 }, { a: 0, b: 2, n: 1 }, { a: 1, b: 3, n: 1 }] },
  CaCO3: { name: 'limestone', atoms: [
    { s: 'C', x: 0, y: 0 }, { s: 'O', x: 0, y: -36 }, { s: 'O', x: 33, y: 12 }, { s: 'O', x: -27, y: 23 }, { s: 'Ca', x: 0, y: 46 },
  ], bonds: [{ a: 0, b: 1, n: 2 }, { a: 0, b: 2, n: 1 }, { a: 0, b: 3, n: 1 }, { a: 4, b: 0, n: 1 }] },
  CaO: { name: 'calcium oxide', atoms: [{ s: 'Ca', x: -19, y: 0 }, { s: 'O', x: 19, y: 0 }], bonds: [{ a: 0, b: 1, n: 1 }] },
  NaCl: { name: 'sodium chloride', atoms: [{ s: 'Na', x: -19, y: 0 }, { s: 'Cl', x: 19, y: 0 }], bonds: [{ a: 0, b: 1, n: 1 }] },
  // Glucose: 24 atoms as a packed cluster, not a stick drawing. The real
  // molecule is a 3-D thing and the learner is here to count, so the seed scene
  // says so on its Lens card. Three concentric rings, computed below.
  C6H12O6: { name: 'glucose', cluster: true, atoms: [], bonds: [] },
};
MOLECULES.C6H12O6.atoms = clusterAtoms();


/** Formula text for a tile key: the little numbers stay inside, the front one does not. */
export function formula(f) {
  return f.replace(/(\D)(\d+)/g, '$1$2');
}

// -- Equations ----------------------------------------------------------------

/** Atoms in one molecule, { H: 2, O: 1 } for H2O. */
export function parseFormula(f) {
  const out = {};
  const re = /([A-Z][a-z]?)(\d*)/g;
  let m;
  while ((m = re.exec(f))) {
    if (!m[1]) break;
    out[m[1]] = (out[m[1]] || 0) + (m[2] ? +m[2] : 1);
  }
  return out;
}

/** Atoms on one side of an equation, with the front numbers already multiplied in. */
export function countSide(side) {
  const out = {};
  for (const term of side) {
    const per = parseFormula(term.f);
    for (const [el, n] of Object.entries(per)) out[el] = (out[el] || 0) + n * term.n;
  }
  return out;
}

/** Elements present on either side, in a fixed readable order. */
export function elementsOf(eq) {
  const set = new Set([
    ...Object.keys(countSide(eq.L)),
    ...Object.keys(countSide(eq.R)),
  ]);
  return [...set].sort();
}

/** Per-element comparison: rows of { el, l, r, ok }. */
export function tallyOf(eq) {
  const l = countSide(eq.L);
  const r = countSide(eq.R);
  return elementsOf(eq).map((el) => ({ el, l: l[el] || 0, r: r[el] || 0, ok: (l[el] || 0) === (r[el] || 0) }));
}

/** "2 H2 + O2 = 2 H2O", as the board writes it. */
export function sideText(side) {
  return side.map((t) => (t.n > 1 ? `${t.n} ${t.f}` : t.f)).join(' + ');
}

export function eqText(eq) {
  return `${sideText(eq.L)} = ${sideText(eq.R)}`;
}

/** The elements that do not match, with the size of the gap. */
export function gapsOf(rows) {
  return rows.filter((x) => !x.ok).map((x) => ({ el: x.el, n: Math.abs(x.l - x.r) }));
}

export const EQ_LIST = [
  { id: 1, name: 'water', eq: { L: [{ n: 2, f: 'H2' }, { n: 1, f: 'O2' }], R: [{ n: 2, f: 'H2O' }] } },
  { id: 2, name: 'methane', eq: { L: [{ n: 1, f: 'CH4' }, { n: 2, f: 'O2' }], R: [{ n: 1, f: 'CO2' }, { n: 2, f: 'H2O' }] } },
  { id: 3, name: 'rust', eq: { L: [{ n: 4, f: 'Fe' }, { n: 3, f: 'O2' }], R: [{ n: 2, f: 'Fe2O3' }] } },
  { id: 4, name: 'chuna-stone', eq: { L: [{ n: 1, f: 'CaCO3' }], R: [{ n: 1, f: 'CaO' }, { n: 1, f: 'CO2' }] } },
  { id: 5, name: 'a plausible lie', eq: { L: [{ n: 1, f: 'Fe' }, { n: 1, f: 'O2' }], R: [{ n: 1, f: 'Fe2O3' }] } },
  { id: 6, name: 'magnesium', eq: { L: [{ n: 1, f: 'Mg' }, { n: 1, f: 'O2' }], R: [{ n: 1, f: 'MgO' }] } },
  { id: 7, name: 'ammonia', eq: { L: [{ n: 1, f: 'N2' }, { n: 1, f: 'H2' }], R: [{ n: 1, f: 'NH3' }] } },
  { id: 8, name: 'a bad one', eq: { L: [{ n: 1, f: 'C2H6' }, { n: 1, f: 'O2' }], R: [{ n: 1, f: 'CO2' }, { n: 1, f: 'H2O' }] } },
  { id: 9, name: 'a quiet lie', eq: { L: [{ n: 1, f: 'C' }, { n: 1, f: 'O2' }], R: [{ n: 1, f: 'CO' }, { n: 1, f: 'O' }] } },
  { id: 10, name: 'peroxide', eq: { L: [{ n: 1, f: 'H2' }, { n: 1, f: 'O2' }], R: [{ n: 1, f: 'H2O2' }] } },
];

/**
 * The answer key. eq 1-4 are true, 5-8 do not balance, 9-10 level the pans but are
 * not the reaction the learner meant. eq 9 puts a lone O on the pan, which no fire
 * gives out; eq 10 is hydrogen peroxide, a real and stable molecule, only not the
 * water the equation was reaching for. So the third verdict is not "wrong molecule":
 * that name fits eq 9 and is false of eq 10.
 */
export const TRUTH = { 1: 'true', 2: 'true', 3: 'true', 4: 'true', 5: 'unbal', 6: 'unbal', 7: 'unbal', 8: 'unbal', 9: 'wrong', 10: 'wrong' };

export const VERDICT_NAME = { true: 'true', unbal: 'unbalanced', wrong: 'balanced, but not this reaction' };
export const SHORT_VERDICT = { true: 'true', unbal: 'unbalanced', wrong: 'wrong' };
export const PICK_COL = { true: 's3', unbal: 'warning', wrong: 's5' };
/** A tick or a cross drawn as strokes inside a filled tile: never a missing glyph. */
export function drawMark(ctx, c, x, y, r, ok, col) {
  rr(ctx, x - r, y - r, r * 2, r * 2, r * 0.4);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2, r * 0.32);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok === null) {
    ctx.moveTo(x - r * 0.42, y);
    ctx.lineTo(x + r * 0.42, y);            // not yet known
  } else if (ok) {
    ctx.moveTo(x - r * 0.45, y + r * 0.04);
    ctx.lineTo(x - r * 0.1, y + r * 0.4);
    ctx.lineTo(x + r * 0.5, y - r * 0.4);
  } else {
    ctx.moveTo(x - r * 0.4, y - r * 0.4);
    ctx.lineTo(x + r * 0.4, y + r * 0.4);
    ctx.moveTo(x + r * 0.4, y - r * 0.4);
    ctx.lineTo(x - r * 0.4, y + r * 0.4);
  }
  ctx.stroke();
  ctx.restore();
}

export const TICK = '\u2713';
export const CROSS = '\u2717';

/** Definitions of the examples the explain scene works through. */
export const EXAMPLES = {
  ironLie: { eq: { L: [{ n: 1, f: 'Fe' }, { n: 1, f: 'O2' }], R: [{ n: 1, f: 'Fe2O3' }] }, tag: 'kind 1' },
  ironReal: { eq: { L: [{ n: 4, f: 'Fe' }, { n: 3, f: 'O2' }], R: [{ n: 2, f: 'Fe2O3' }] }, tag: 'kind 1' },
  coTrue: { eq: { L: [{ n: 1, f: 'C' }, { n: 1, f: 'O2' }], R: [{ n: 1, f: 'CO2' }] }, tag: 'kind 2' },
  coLie: { eq: { L: [{ n: 1, f: 'C' }, { n: 1, f: 'O2' }], R: [{ n: 1, f: 'CO' }, { n: 1, f: 'O' }] }, tag: 'kind 2' },
  peroxLie: { eq: { L: [{ n: 1, f: 'H2' }, { n: 1, f: 'O2' }], R: [{ n: 1, f: 'H2O2' }] }, tag: 'kind 2' },
  peroxReal: { eq: { L: [{ n: 2, f: 'H2' }, { n: 1, f: 'O2' }], R: [{ n: 2, f: 'H2O' }] }, tag: 'kind 2' },
};

/**
 * The three pairs the explain scene works through, and which one each beat
 * opens on. a is the version the slide quotes first, b is the other one.
 */
export const GROUPS = {
  iron: { a: 'ironLie', b: 'ironReal', name: 'iron and oxygen', quote: 'Fe + O2 = Fe2O3' },
  carbon: { a: 'coTrue', b: 'coLie', name: 'carbon and fire', quote: 'C + O2 = CO2' },
  peroxide: { a: 'peroxLie', b: 'peroxReal', name: 'hydrogen and oxygen', quote: 'H2 + O2 = H2O2' },
};
export const STAGE_GROUP = { 1: 'iron', 2: 'carbon', 3: 'peroxide', 4: 'peroxide' };

// The seed's own slow burn, both ways round.
export const SEED_BURN = { L: [{ n: 1, f: 'C6H12O6' }, { n: 6, f: 'O2' }], R: [{ n: 6, f: 'CO2' }, { n: 6, f: 'H2O' }] };
export const SEED_BUILD = { L: [{ n: 6, f: 'CO2' }, { n: 6, f: 'H2O' }], R: [{ n: 1, f: 'C6H12O6' }, { n: 6, f: 'O2' }] };

// -- The board: equation card, pans, tally ---------------------------------------------------------

/** Where the liar scene puts each part of the bench, in the 680 x 520 design space. */
export const LAYOUT = {
  boardY: 24,
  eqCard: { x: 16, y: 52, w: 648, h: 44 },
  pans: { x: 16, y: 128, w: 648, h: 152, chipY: 110 },
  tally: { x: 16, y: 320, w: 648, h: 64 },
  verdictY: 424,
  hintY: 462,
};

/** How wide and tall a molecule is at a given scale, in local units. */
function molSize(mol, s) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const a of mol.atoms) {
    const r = elR(a.s) * 1.15 * s;
    x0 = Math.min(x0, a.x * s - r); x1 = Math.max(x1, a.x * s + r);
    y0 = Math.min(y0, a.y * s - r); y1 = Math.max(y1, a.y * s + r);
  }
  return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

/**
 * Lay out one side's tiles inside (x, y, w, h), biggest scale that fits.
 * Returns [{ key, n, x, y, s, mol }] with x, y the tile's centre.
 */
export function layoutSide(side, x, y, w, h, o = {}) {
  const tiles = side.map((t) => ({ key: t.f, n: t.n, mol: MOLECULES[t.f] }));
  const wide = tiles.some((t) => t.n > 1);
  for (const s of [1.05, 0.95, 0.85, 0.75, 0.65, 0.55, 0.45, 0.36, 0.28, 0.22, 0.17, 0.13]) {
    const box = tiles.map((t) => ({ t, ...molSize(t.mol, s) }));
    // A front number repeats the tile: cost = count, not length.
    const cost = o.group ? tiles.length : box.reduce((a, b) => a + b.t.n, 0);
    // A front number repeats the tile, so it costs its width again.
    const sumW = box.reduce((a, b) => a + b.w * (o.group ? 1 : b.t.n), 0) + (cost - 1) * 8 + 6;
    const maxH = box.reduce((a, b) => Math.max(a, b.h), 0);
    if (sumW <= w && maxH <= h) {
      let px = x + (w - sumW) / 2;
      const out = [];
      for (const b of box) {
        const cy = y + h / 2;
        const reps = o.group ? 1 : b.t.n;
        for (let i = 0; i < reps; i++) {
          out.push({ key: b.t.key, n: b.t.n, rep: o.group ? b.t.n : 1, mol: b.t.mol, s, x: px + b.w / 2, y: cy - b.cy, w: b.w, h: b.h });
          px += b.w + 8;
        }
      }
      return out;
    }
  }
  const s = 0.13;
  const out = [];
  let px = x + 10;
  for (const t of tiles) {
    const b = molSize(t.mol, s);
    out.push({ key: t.key, n: t.n, rep: 1, mol: t.mol, s, x: px + b.w / 2, y: y + h / 2 - b.cy, w: b.w, h: b.h });
    px += b.w + 8;
  }
  return out;
}

/** One molecular tile: the bonds, then the atoms. hot: Set of element symbols. */
export function drawTile(ctx, c, tile, x, y, t, o = {}) {
  const s = tile.s;
  const P = tile.mol.atoms.map((a) => ({ x: x + a.x * s, y: y + a.y * s, s: a.s }));
  tile.mol.bonds.forEach((b) => {
    const A = P[b.a], B = P[b.b];
    const len = Math.hypot(B.x - A.x, B.y - A.y) || 1;
    const nx = -(B.y - A.y) / len, ny = (B.x - A.x) / len;
    for (let k = 0; k < b.n; k++) {
      const off = (k - (b.n - 1) / 2) * Math.max(3, 3.5 * s);
      ctx.beginPath();
      ctx.moveTo(A.x + nx * off, A.y + ny * off);
      ctx.lineTo(B.x + nx * off, B.y + ny * off);
      ctx.strokeStyle = mix(c.bgSurface, c.label, 0.72);
      ctx.lineWidth = Math.max(2.5, 3.2 * s);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  });
  P.forEach((p) => {
    drawAtomBall(ctx, c, p.s, p.x, p.y, elR(p.s) * s, t, {
      hot: o.hot?.has(p.s), face: o.face || tile.mol.lone, mood: tile.mol.lone ? 'sad' : o.mood,
    });
  });
  const ly = o.labelY ?? (y + tile.h + 14);
  if (tile.mol.lone) pill(ctx, c, 'O alone', x, ly, { bg: c.warning, size: 14 });
  else if (o.label !== false) {
    // A grouped pan names the whole stack: "6 CO2" is one tile, six of them.
    pill(ctx, c, tile.rep > 1 ? `${tile.rep} ${tile.key}` : tile.key, x, ly, {
      bg: tile.rep > 1 ? c.accent : (o.labelBg ?? c.labelMuted), size: 14,
    });
  }
  return P;
}

/** The shallow pan: a tray the tiles sit in. */
export function drawPan(ctx, c, x, y, w, h, o = {}) {
  const lip = mix(c.labelMuted, c.bgSurface, 0.72);
  const lift = 5;
  rr(ctx, x, y + lift, w, h, 9);
  ctx.fillStyle = darken(lip, 0.45);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = lip;
  ctx.fill();
  // Recessed floor, so it reads as a tray and not a slab.
  rr(ctx, x + 8, y + 12, w - 16, h - 22, 7);
  ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.1);
  ctx.fill();
  rr(ctx, x + 5, y + 3, w - 10, 5, 3);
  ctx.fillStyle = lighten(lip, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + 10, y + h + 7);
  ctx.lineTo(x + w - 10, y + h + 7);
  ctx.lineTo(x + w, y + h);
  ctx.strokeStyle = darken(lip, 0.2);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (o.hot) {
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 2);
    ctx.lineTo(x + w - 4, y - 2);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

/**
 * The two pans with a beam between them: left side on one, right side on the
 * other, the tally of every element underneath. o: { hot, level }
 */
export function drawPans(ctx, c, eq, box, t, o = {}) {
  const y = box.y;
  const pw = (box.w - 34) / 2;
  const L = layoutSide(eq.L, box.x, y, pw, box.h - 30, o);
  const R = layoutSide(eq.R, box.x + pw + 34, y, pw, box.h - 30, o);
  drawPan(ctx, c, box.x, y, pw, box.h, { hot: o.hotLeft });
  drawPan(ctx, c, box.x + pw + 34, y, pw, box.h, { hot: o.hotRight });
  const midY = y + box.h / 2;
  // Only the first tile of each formula carries its name, so 2 H2 reads once.
  const seen = new Set();
  const tileO = { ...o, labelY: y + box.h - 15 };
  for (const tile of [...L, ...R]) {
    const first = !seen.has(tile.key);
    seen.add(tile.key);
    drawTile(ctx, c, tile, tile.x, tile.y, t, { ...tileO, label: first });
  }
  // The arrow between the pans.
  const mx = box.x + pw + 17;
  const bob = 1.5 * Math.sin(t * 3);
  ctx.save();
  ctx.strokeStyle = o.level ? c.good : c.warning;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(mx - 8, midY - 14 + bob);
  ctx.lineTo(mx + 8, midY + bob);
  ctx.lineTo(mx - 8, midY + 14 + bob);
  ctx.stroke();
  ctx.restore();
  const chipY = o.chipY ?? (y - 16);
  pill(ctx, c, o.level ? 'level' : 'not level', mx, chipY, { bg: o.level ? c.good : c.warning, size: 15 });
  if (o.panNames) {
    pill(ctx, c, o.panNames[0], box.x + pw / 2, y + box.h + 18, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, o.panNames[1], box.x + pw * 1.5 + 34, y + box.h + 18, { bg: c.labelMuted, size: 14 });
  }
  return { L, R, mid: { x: mx, y: midY } };
}

/**
 * The element-by-element tally, laid out along a strip: the pans' whole
 * evidence in one glance. o: { hot, level }
 */
export function drawTally(ctx, c, rows, x, y, w, t, o = {}) {
  const h = o.h ?? 64;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, o.title ?? 'the pans say', x + 12, y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
  if (!rows.length) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 16);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.empty ?? 'not counted yet', x + 140, y + h / 2);
    return h;
  }
  const bw = (w - 150) / Math.max(1, rows.length);
  rows.forEach((r, i) => {
    if (o.pop && !o.pop(i)) return;
    const bx = x + 140 + i * bw;
    if (o.hot === r.el) {
      rr(ctx, bx - 4, y + 10, bw - 8, h - 20, 8);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.22);
      ctx.fill();
    }
    const my = y + h / 2;
    const p = o.pop ? o.pop(i) : null;
    if (p) { ctx.save(); ctx.globalAlpha *= p.alpha; }
    pill(ctx, c, r.el, bx + 24, my, { bg: elCol(c, r.el), size: 15 });
    ctx.beginPath();
    ctx.moveTo(bx + 58, my);
    ctx.lineTo(bx + bw - 70, my);
    ctx.strokeStyle = alpha(c.labelMuted, 0.3);
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 20, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${r.l}`, bx + bw - 58, my);
    ctx.fillStyle = r.ok ? c.good : c.bad;
    ctx.fillText(r.ok ? '=' : '\u2260', bx + bw - 34, my);
    ctx.fillStyle = c.label;
    ctx.fillText(`${r.r}`, bx + bw - 10, my);
    if (p) ctx.restore();
  });
  return h;
}

/** The board's equation, chalk style: the single biggest thing on the scene. */
export function drawEquationCard(ctx, c, eq, box, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h, o.alpha ?? 1);
  const text = eqText(eq);
  const name = o.name ? pill(ctx, c, o.name, box.x + 12, box.y + box.h / 2, { bg: c.s5, size: 14, align: 'left' }) : null;
  const left = box.x + (name ? name.w + 26 : 14);
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, text.length > 22 ? 21 : 25, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, (left + box.x + box.w) / 2, box.y + box.h / 2 + 1);
  return text;
}

/**
 * The ten equations as numbered tiles the learner taps. Each tile shows the
 * verdict it has been given (a coloured dot) and, after the commit, a tick or a
 * cross. o: { picks, revealed, on, t } returns the hit test.
 */
export function drawBoardTiles(ctx, c, x, y, o = {}) {
  const n = EQ_LIST.length;
  const size = 26, pitch = 34;
  EQ_LIST.forEach((e, i) => {
    const bx = x + i * pitch, by = y - size / 2;
    const on = o.on === e.id;
    const bg = on ? c.accent : o.picks?.[e.id] ? mix(c.bgSurface, c[PICK_COL[o.picks[e.id]]], 0.45) : c.raised;
    rr(ctx, bx, by + 4, size, size, 7);
    ctx.fillStyle = darken(bg, 0.35);
    ctx.fill();
    rr(ctx, bx, by, size, size, 7);
    ctx.fillStyle = bg;
    ctx.fill();
    if (on) {
      rr(ctx, bx + 3, by + 3, size - 6, 4, 2);
      ctx.fillStyle = lighten(c.accent, 0.4);
      ctx.fill();
    }
    ctx.fillStyle = on ? c.bgDeep : c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${e.id}`, bx + size / 2, by + size / 2 + 1);
    if (o.revealed) drawMark(ctx, c, bx + size - 1, by + 1, 9, o.picks?.[e.id] === TRUTH[e.id], o.picks?.[e.id] === TRUTH[e.id] ? c.good : c.bad);
  });
  return {
    hit: (p) => {
      if (Math.abs(p.y - y) > size) return null;
      const i = Math.floor((p.x - x) / pitch);
      return i >= 0 && i < n && p.x >= x + i * pitch ? EQ_LIST[i].id : null;
    },
  };
}
