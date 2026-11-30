/**
 * RearrangeKit - the RearrangeScene family's shared data, model and drawing
 * (L03-01-03, "Four kinds of rearranging"): the six equations on the board,
 * molecule tiles, the two-pan balance with its per-element counts, the four
 * family bins, and the metals ladder, nail beakers and Tug-of-War readout the
 * what-if needs. Not a scene: nothing here extends a scene base class, and no
 * scene is exported. Colours are StoryKit's closed palette (c.<key>) only.
 */
import {
  alpha, mix, lighten, darken, font, rr, ellipse, pill, popAt, stadium, mulberry32, drawCard,
} from '../shared/StoryKit.js';
import { drawRope, drawAtomCharCol } from '../shared/TugKit.js';

// -- Elements --------------------------------------------------------------------
/**
 * The ten elements the six equations need. The key is a series slot chosen so
 * that no two elements in the same molecule share a colour: Ca and S never meet,
 * S and C never meet, Cl and S never meet, Mg and Ca never meet.
 */
export const ELS = {
  H:  { name: 'hydrogen',  key: 'h'  },
  C:  { name: 'carbon',    key: 'c'  },
  O:  { name: 'oxygen',    key: 's6' },
  Mg: { name: 'magnesium', key: 's7' },
  Ca: { name: 'calcium',   key: 's2' },
  Fe: { name: 'iron',      key: 's8' },
  Cu: { name: 'copper',    key: 's4' },
  Zn: { name: 'zinc',      key: 's5' },
  S:  { name: 'sulphur',   key: 's1' },
  Cl: { name: 'chlorine',  key: 's3' },
};

/** Canvas fill for an element symbol. */
export function elCol(c, sym) {
  const k = (ELS[sym] ?? {}).key ?? 's4';
  if (k === 'h') return lighten(c.labelMuted, 0.7);
  if (k === 'c') return mix(c.waste, c.labelMuted, 0.2);
  return c[k] ?? c.s4;
}

/** The same table as CSS tokens, for the DOM scene (which uses var(--sim-*)). */
export const EL_VAR = {
  H: '--sim-label-muted', C: '--sim-waste', O: '--sim-series-6', Mg: '--sim-series-7',
  Ca: '--sim-series-2', Fe: '--sim-series-8', Cu: '--sim-series-4', Zn: '--sim-series-5',
  S: '--sim-series-1', Cl: '--sim-series-3',
};

// -- Formulas ---------------------------------------------------------------------
/** 'H2O' -> [['H',2],['O',1]]; 'CaCO3' -> [['Ca',1],['C',1],['O',3]] */
export function parseF(f) {
  const out = [];
  const re = /([A-Z][a-z]?)(\d*)/g;
  let m;
  while ((m = re.exec(f))) out.push([m[1], m[2] ? Number(m[2]) : 1]);
  return out;
}
/** Every atom in a molecule, in order: atomsOf('H2O') -> ['H','H','O']. */
export function atomsOf(f) {
  const out = [];
  for (const [s, n] of parseF(f)) for (let i = 0; i < n; i++) out.push(s);
  return out;
}
/** Atom totals for a side of an equation: [{f,n}] -> {H:4, O:2}. */
export function countOf(list) {
  const o = {};
  for (const it of list) for (const [s, k] of parseF(it.f)) o[s] = (o[s] ?? 0) + k * it.n;
  return o;
}
/** Elements in first-seen order, reactants first. */
export function elementsOf(react, prod = []) {
  const seen = [];
  for (const list of [react, prod]) {
    for (const it of list) for (const [s] of parseF(it.f)) if (!seen.includes(s)) seen.push(s);
  }
  return seen;
}
/** One side of a written equation: '2 Mg + O2'. */
export function sideText(list) {
  return list.map((it) => (it.n > 1 ? `${it.n} ${it.f}` : it.f)).join(' + ');
}

// -- The six equations on the board ------------------------------------------------
/**
 * The lesson's six, in the order the slide lists them. Every equation here is
 * already balanced (checkCounts() below proves it at load).
 */
export const REACTIONS = [
  {
    id: 'mgo', name: 'magnesium ribbon in air', short: 'magnesium',
    react: [{ f: 'Mg', n: 2 }, { f: 'O2', n: 1 }], prod: [{ f: 'MgO', n: 2 }],
    fam: 'join', tag: 'joined', say: 'one white solid',
  },
  {
    id: 'chuna', name: 'chuna-stone, heated', short: 'chuna-stone',
    react: [{ f: 'CaCO3', n: 1 }], prod: [{ f: 'CaO', n: 1 }, { f: 'CO2', n: 1 }],
    fam: 'split', tag: 'split', say: 'a gas and a white solid',
  },
  {
    id: 'nail', name: 'iron nail in copper sulphate', short: 'the nail',
    react: [{ f: 'Fe', n: 1 }, { f: 'CuSO4', n: 1 }], prod: [{ f: 'FeSO4', n: 1 }, { f: 'Cu', n: 1 }],
    fam: 'swap', tag: 'swapped', say: 'the nail turns pink',
  },
  {
    id: 'methane', name: 'methane burning', short: 'methane',
    react: [{ f: 'CH4', n: 1 }, { f: 'O2', n: 2 }], prod: [{ f: 'CO2', n: 1 }, { f: 'H2O', n: 2 }],
    fam: 'burn', tag: 'burned', say: 'heat and light',
  },
  {
    id: 'water', name: 'water, a current through', short: 'water',
    react: [{ f: 'H2O', n: 2 }], prod: [{ f: 'H2', n: 2 }, { f: 'O2', n: 1 }],
    fam: 'split', tag: 'split', say: 'two gases',
  },
  {
    id: 'zinc', name: 'zinc in nimbu acid', short: 'zinc in acid',
    react: [{ f: 'Zn', n: 1 }, { f: 'HCl', n: 2 }], prod: [{ f: 'ZnCl2', n: 1 }, { f: 'H2', n: 1 }],
    fam: 'swap', tag: 'swapped', say: 'a gas fizzes off',
  },
];
REACTIONS.forEach((r) => {
  r.left = sideText(r.react);
  r.right = sideText(r.prod);
  r.eq = `${r.left} \u2192 ${r.right}`;
  r.nAtoms = Object.values(countOf(r.react)).reduce((a, b) => a + b, 0);
  r.els = elementsOf(r.react, r.prod);
});

/** Every equation balances: same count of every element on both sides. */
export function checkCounts() {
  return REACTIONS.every((r) => {
    const a = countOf(r.react), b = countOf(r.prod);
    return r.els.every((e) => (a[e] ?? 0) === (b[e] ?? 0)) && Object.keys(b).length === r.els.length;
  });
}

/** The product tile tray: the nine products the six reactions make. */
export const PRODUCTS = ['MgO', 'H2O', 'CaO', 'CO2', 'FeSO4', 'Cu', 'H2', 'O2', 'ZnCl2'];

/** The four families, and the one word each is tagged and sorted by. */
export const FAMILIES = [
  { id: 'join', word: 'joined', name: 'combination', take: '2 things become 1', key: 's3' },
  { id: 'split', word: 'split', name: 'decomposition', take: '1 thing becomes 2', key: 's1',
    push: 'needs a push: heat, light, current' },
  { id: 'swap', word: 'swapped', name: 'displacement', take: 'one steps in, one steps out', key: 's4' },
  { id: 'burn', word: 'burned', name: 'combustion', take: 'fast, with heat and light', key: 's8',
    push: 'the seed: same equation, other process' },
];
export const famById = (id) => FAMILIES.find((f) => f.id === id) ?? FAMILIES[0];
export const rxById = (id) => REACTIONS.find((r) => r.id === id) ?? REACTIONS[0];

// -- Molecule tiles -----------------------------------------------------------------
export const TILE = { w: 68, h: 66, mol: 26, text: 55 };

/** Atom positions inside a tile, relative to the tile's molecule centre. */
export function molLayout(n) {
  if (n === 1) return { r: 14, pos: [[0, 0]] };
  if (n === 2) return { r: 13, pos: [[-15, 0], [15, 0]] };
  if (n === 3) return { r: 11, pos: [[0, -13], [-14, 9], [14, 9]] };
  if (n === 4) return { r: 10, pos: [[-22, -10], [22, -10], [-22, 10], [22, 10]] };
  const r = 9, pos = [];
  const top = Math.ceil(n / 2), bot = n - top;
  for (let i = 0; i < top; i++) pos.push([(i - (top - 1) / 2) * 21, -11]);
  for (let i = 0; i < bot; i++) pos.push([(i - (bot - 1) / 2) * 21, 11]);
  return { r, pos };
}

/** An atom as a ball: cushion, body, highlight, and its symbol when it fits. */
export function drawAtomBall(ctx, c, sym, x, y, r, o = {}) {
  const col = o.col ?? elCol(c, sym);
  ctx.beginPath();
  ctx.arc(x, y + Math.max(1.5, r * 0.18), r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (r >= 8) {
    ellipse(ctx, x - r * 0.33, y - r * 0.38, r * 0.3, r * 0.18, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  }
  if (o.sym !== false && r >= 11) {
    rr(ctx, x - 10, y - 10, 20, 20, 10);        // a plate of its own colour behind the symbol
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = darken(col, 0.88);
    ctx.font = font(c, 800, 14, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sym, x, y + 1);
  }
}

/** One molecule tile: a card with the atoms and the formula under them. */
export function drawMolTile(ctx, c, f, x, y, o = {}) {
  const { w, h } = TILE;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const bg = o.bg ?? c.bgSurface;
  rr(ctx, x, y + 4, w, h, 10);
  ctx.fillStyle = darken(bg, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = o.sel ? c.accent : alpha(c.stroke, 0.75);
  ctx.lineWidth = o.sel ? 3 : 2;
  ctx.stroke();
  const at = atomsOf(f);
  const { r, pos } = molLayout(at.length);
  const cx = x + w / 2, cy = y + TILE.mol;
  at.forEach((s, i) => drawAtomBall(ctx, c, s, cx + pos[i][0], cy + pos[i][1], r));
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(f, cx, y + TILE.text);
  ctx.restore();
}

// -- Layout -------------------------------------------------------------------------
export const LAY = {
  beam: { x0: 140, x1: 540, hang: 90 },
  pan: { w: 220, h: 12, y: 184 },
  eq: 240,
  counts: { x: 24, y: 240, w: 632, h: 88, rowY: 282, rowDy: 32, cellX: [24, 332] },
  tray: { x: 20, y: 360, dx: 74, dy: 72, cols: 5 },
  notes: { x: 396, y: 360, w: 264, h: 150 },
  phrase: { y: 440, x: 20, head: 390 },
  cards: { x: 20, y: 54, w: 200, h: 62, dx: 220, dy: 70, cols: 3 },
  bins: { x: 18, y: 206, w: 152, h: 222, dx: 164, slot: { x: 8, y: 30, w: 136, h: 56, dy: 62 } },
  ladder: { x: 16, y: 372, w: 300, h: 140, top: 414, dy: 25 },
  tug: { x: 328, y: 372, w: 336, h: 140, row: 52 },
  beaker: { w: 150, h: 155, y: 272, xs: [150, 430] },
};

/** How far the left pan sinks for these atom totals (the right rises the same). */
export function panTilt(nL, nR) {
  const s = Math.max(-8, Math.min(8, (nL - nR) * 1.2));
  return [LAY.pan.y + s, LAY.pan.y - s];
}

/** Where the k-th tile of n sits on a pan, top-left. */
export function panSlot(side, k, n) {
  const cx = side === 0 ? LAY.beam.x0 : LAY.beam.x1;
  return { x: cx - (n * TILE.w + (n - 1) * 6) / 2 + k * (TILE.w + 6) };
}

/** The product tray, nine tiles in two rows. */
export function traySlot(i) {
  return { x: LAY.tray.x + (i % LAY.tray.cols) * LAY.tray.dx,
    y: LAY.tray.y + Math.floor(i / LAY.tray.cols) * LAY.tray.dy };
}
export function trayHit(p) {
  for (let i = 0; i < PRODUCTS.length; i++) {
    const s = traySlot(i);
    if (tileHit(p, s.x, s.y)) return PRODUCTS[i];
  }
  return null;
}
export function tileHit(p, x, y) {
  return p.x >= x && p.x <= x + TILE.w && p.y >= y && p.y <= y + TILE.h;
}
export function cardRect(i) {
  return { x: LAY.cards.x + (i % LAY.cards.cols) * LAY.cards.dx,
    y: LAY.cards.y + Math.floor(i / LAY.cards.cols) * LAY.cards.dy,
    w: LAY.cards.w, h: LAY.cards.h };
}
export function binRect(i) {
  return { x: LAY.bins.x + i * LAY.bins.dx, y: LAY.bins.y, w: LAY.bins.w, h: LAY.bins.h };
}
export function binSlot(b, k) {
  const r = binRect(b), s = LAY.bins.slot;
  return { x: r.x + s.x, y: r.y + s.y + k * s.dy, w: s.w, h: s.h };
}
export function cardHit(p) {
  for (let i = 0; i < REACTIONS.length; i++) {
    const r = cardRect(i);
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return i;
  }
  return -1;
}
export function binHit(p) {
  for (let i = 0; i < FAMILIES.length; i++) {
    const r = binRect(i);
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return i;
  }
  return -1;
}
export function phraseHit(p) {
  if (p.y < LAY.phrase.y - 24 || p.y > LAY.phrase.y + 24) return -1;
  for (let i = 0; i < FAMILIES.length; i++) {
    if (p.x >= PHRASE_X[i] - PHRASE_HW[i] && p.x <= PHRASE_X[i] + PHRASE_HW[i]) return i;
  }
  return -1;
}
/** Chip centres and half-widths for the four words, clear of each other and of the notes card. */
export const PHRASE_X = [60, 140, 222, 312];
export const PHRASE_HW = [40, 36, 44, 40];

// -- The balance rig -----------------------------------------------------------------
/** The pillar, the beam, the hangers and the two pans. The caller draws the tiles. */
export function drawRig(ctx, c, panY, o = {}) {
  const wood = mix(c.wood, c.bgSurface, 0.35);
  const steel = mix(c.labelMuted, c.bgSurface, 0.2);
  const byL = panY[0] - LAY.beam.hang, byR = panY[1] - LAY.beam.hang;
  ctx.beginPath();                                   // pillar, cushion then body
  ctx.moveTo(340 - 16, LAY.beam.hang - 6);
  ctx.lineTo(340 + 16, LAY.beam.hang - 6);
  ctx.lineTo(340 + 32, 200);
  ctx.lineTo(340 - 32, 200);
  ctx.closePath();
  ctx.fillStyle = darken(steel, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(340 - 13, LAY.beam.hang - 6);
  ctx.lineTo(340 + 13, LAY.beam.hang - 6);
  ctx.lineTo(340 + 27, 200);
  ctx.lineTo(340 - 27, 200);
  ctx.closePath();
  ctx.fillStyle = steel;
  ctx.fill();
  rr(ctx, 290, 200, 100, 14, 7);
  ctx.fillStyle = darken(wood, 0.35);
  ctx.fill();
  rr(ctx, 290, 196, 100, 14, 7);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.strokeStyle = darken(steel, 0.2);              // beam
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(LAY.beam.x0, byL);
  ctx.lineTo(LAY.beam.x1, byR);
  ctx.stroke();
  const my = (byL + byR) / 2;
  ctx.beginPath();
  ctx.arc(340, my, 9, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.accent, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(340, my, 6, 0, Math.PI * 2);
  ctx.fillStyle = o.level ? c.good : c.accent;
  ctx.fill();
  for (const [i, bx, by] of [[0, LAY.beam.x0, byL], [1, LAY.beam.x1, byR]]) {
    const py = panY[i];
    const x0 = bx - LAY.pan.w / 2, xa = bx + LAY.pan.w / 2;
    ctx.strokeStyle = mix(c.labelMuted, c.bgSurface, 0.3);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx, py - 5);                       // three strings: a real pan hangs from a point
    ctx.moveTo(bx, by);
    ctx.lineTo(x0 + 14, py - 5);
    ctx.moveTo(bx, by);
    ctx.lineTo(xa - 14, py - 5);
    ctx.stroke();
    stadium(ctx, x0, py, LAY.pan.w, LAY.pan.h);
    ctx.fillStyle = darken(wood, 0.35);
    ctx.fill();
    stadium(ctx, x0, py - 3, LAY.pan.w, LAY.pan.h - 3);
    ctx.fillStyle = wood;
    ctx.fill();
    ctx.fillStyle = lighten(wood, 0.3);
    ctx.fillRect(x0 + 14, py - 1, LAY.pan.w - 28, 3);
  }
}

/** A dashed drop zone on a pan that has nothing on it yet. */
export function drawDropZone(ctx, c, cx, y) {
  ctx.save();
  ctx.strokeStyle = alpha(c.accent, 0.5);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 6]);
  rr(ctx, cx - 108, y - TILE.h - 4, 216, TILE.h, 10);
  ctx.stroke();
  ctx.restore();
}

/** A disc with a tick or a cross drawn as strokes (the font has neither glyph). */
export function drawMark(ctx, c, ok, x, y, r = 13) {
  const col = ok ? c.good : c.bad;
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x - 2, y + 5);
    ctx.lineTo(x + 7, y - 5);
  } else {
    ctx.moveTo(x - 5, y - 5);
    ctx.lineTo(x + 5, y + 5);
    ctx.moveTo(x + 5, y - 5);
    ctx.lineTo(x - 5, y + 5);
  }
  ctx.stroke();
  ctx.restore();
}

// -- The counts card --------------------------------------------------------------------
/** rows: [{sym, left, right, ok}] - the per-element counts under the two pans. */
export function drawCounts(ctx, c, rows, balanced, r, right) {
  const L = LAY.counts;
  drawCard(ctx, c, L.x, L.y, L.w, L.h);
  pill(ctx, c, `${r.left} \u2192 ${right}`, L.x + 14, L.y,
    { bg: balanced ? c.good : c.labelMuted, size: 15, align: 'left' });
  pill(ctx, c, balanced ? 'every element matches' : 'not yet', L.x + L.w - 14, L.y,
    { bg: balanced ? c.good : c.warning, size: 14, align: 'right' });
  rows.forEach((rw, i) => {
    const x0 = L.cellX[i % 2], y = L.rowY + Math.floor(i / 2) * L.rowDy;
    pill(ctx, c, rw.sym, x0 + 26, y, { bg: elCol(c, rw.sym), size: 14 });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 16, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(rw.left), x0 + 92, y + 1);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 16);
    ctx.fillText('vs', x0 + 128, y + 1);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 16, true);
    ctx.fillText(String(rw.right), x0 + 168, y + 1);
    drawMark(ctx, c, rw.ok, x0 + 206, y, 12);
  });
}

/** The board-notes panel: three tallies, then a verdict or one pulsing hint. */
export function drawNotes(ctx, c, rows, o = {}) {
  const N = LAY.notes;
  drawCard(ctx, c, N.x, N.y, N.w, N.h);
  pill(ctx, c, 'the board', N.x + 14, N.y, { bg: c.labelMuted, size: 14, align: 'left' });
  rows.forEach((r, i) => {
    const y = N.y + 40 + i * 28;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.label, N.x + 16, y);
    const w = pill(ctx, c, r.value, N.x + 120, y,
      { bg: r.ok ? c.good : c.labelMuted, size: 14 }).w;
    if (r.note) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.fillText(r.note, N.x + 120 + w / 2 + 10, y + 1);
    }
  });
  if (o.verdict) {
    const p = o.pop != null ? popAt(o.pop, 0) : null;
    if (p) pill(ctx, c, o.verdict, N.x + N.w / 2, N.y + 132, { bg: o.verdictBg ?? c.good, size: 15, ...p });
  } else if (o.hint) {
    pill(ctx, c, o.hint, N.x + N.w / 2, N.y + 132,
      { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(o.t * 5) });
  }
}

// -- The sorting beat: equation cards and the four family bins ---------------------------
/** A card holding one written equation. */
export function drawEqCard(ctx, c, r, box, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const bg = o.sel ? mix(c.bgSurface, c.accent, 0.18) : c.bgSurface;
  rr(ctx, box.x, box.y + 4, box.w, box.h, 10);
  ctx.fillStyle = darken(bg, 0.32);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 10);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = o.sel ? c.accent : alpha(c.stroke, 0.75);
  ctx.lineWidth = o.sel ? 3 : 2;
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(r.left, box.x + 14, box.y + 21);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 15);
  ctx.fillText(`\u2192 ${r.right}`, box.x + 14, box.y + 45);
  ctx.restore();
}

/** One of the four family bins, with whatever has been dropped into it. */
export function drawBin(ctx, c, f, i, items, o = {}) {
  const b = binRect(i);
  const col = c[f.key];
  rr(ctx, b.x, b.y + 4, b.w, b.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 11);
  ctx.fillStyle = o.live ? mix(c.bgSurface, col, 0.16) : c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = o.live ? col : alpha(c.stroke, 0.8);
  ctx.lineWidth = 3;
  ctx.stroke();
  pill(ctx, c, f.word, b.x + b.w / 2, b.y, { bg: col, size: 15 });
  if (!items.length) {
    const s = LAY.bins.slot;
    rr(ctx, b.x + s.x, b.y + s.y, s.w, s.h, 9);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.5);
    ctx.fill();
    pill(ctx, c, '?', b.x + b.w / 2, b.y + s.y + s.h / 2, { bg: c.labelMuted, size: 16 });
  }
  items.forEach((r, k) => drawEqCard(ctx, c, r, binSlot(i, k), { sel: o.selId === r.id }));
}

// -- The metals ladder (the what-if) --------------------------------------------------------
/**
 * give = how easily the metal hands its electrons up, in volts (-E deg). Higher
 * sits higher on the ladder, which is the order the slide gives: magnesium,
 * zinc, iron, copper. Turning the dial negates every give, so the whole ladder
 * turns over - that is what "displacement runs both ways" would mean.
 */
export const METALS = [
  { sym: 'Mg', name: 'magnesium', give: 2.37 },
  { sym: 'Zn', name: 'zinc', give: 0.76 },
  { sym: 'Fe', name: 'iron', give: 0.44 },
  { sym: 'Cu', name: 'copper', give: -0.34 },
];
const ease = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

/** The four ladder rows at flip progress k (0 as measured, 1 turned over). */
export function ladderRows(k) {
  const e = ease(k);
  const last = METALS.length - 1;
  const rows = METALS.map((m, i) => ({
    m,
    y: LAY.ladder.top + (i + (last - 2 * i) * e) * LAY.ladder.dy,
    give: m.give * (1 - 2 * e),
  }));
  // The bar is scaled to the ladder as it stands now, not to the measured one.
  // Turning the dial negates every give, so fixed constants would leave the
  // turned-over ladder reading as three stubs under a quarter-full top bar.
  // The top row is always the strongest giver, so live min/max keeps it full;
  // half-way through the flip every give is 0 and no bar can be longer.
  const lo = Math.min(...rows.map((r) => r.give));
  const hi = Math.max(...rows.map((r) => r.give));
  rows.forEach((r) => { r.k = hi > lo ? (r.give - lo) / (hi - lo) : 0.5; });
  return rows;
}

/** The ladder card: four rows that turn over when the dial is on. */
export function drawLadder(ctx, c, k) {
  const L = LAY.ladder;
  drawCard(ctx, c, L.x, L.y, L.w, L.h);
  pill(ctx, c, 'metals ladder', L.x + 14, L.y, { bg: c.labelMuted, size: 14, align: 'left' });
  pill(ctx, c, '\u2191 gives up', L.x + L.w - 14, L.y, { bg: k > 0.5 ? c.warning : c.accent, size: 14, align: 'right' });
  const bx = L.x + 64, bw = L.w - 142;
  ladderRows(k).forEach((row) => {
    const col = elCol(c, row.m.sym);
    pill(ctx, c, row.m.sym, bx - 22, row.y, { bg: col, size: 14 });
    rr(ctx, bx, row.y - 8, bw, 16, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    rr(ctx, bx, row.y - 8, Math.max(16, bw * row.k), 16, 8);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${row.give >= 0 ? '+' : '-'}${Math.abs(row.give).toFixed(2)}`, L.x + L.w - 12, row.y + 1);
  });
}

/** The Tug-of-War readout: iron left, copper right, the knot at the harder puller. */
export function drawTug(ctx, c, k, t) {
  const T = LAY.tug;
  const y = T.y + T.row;
  drawCard(ctx, c, T.x, T.y, T.w, T.h);
  pill(ctx, c, 'who holds electrons harder', T.x + 14, T.y, { bg: c.labelMuted, size: 14, align: 'left' });
  const flip = k > 0.5;
  const knot = 0.8 * (1 - 2 * ease(k));              // +1 copper holds (as measured), -1 iron holds
  const lx = T.x + 62, rx = T.x + T.w - 62;
  drawRope(ctx, c, lx + 30, rx - 30, y, knot, t, { electrons: false });
  drawAtomCharCol(ctx, c, 'Fe', lx, y, 22, t, {
    armTo: [lx + 30, y], armW: flip ? 11 : 8, strain: flip ? 0.6 : 0.2,
    mood: flip ? 'happy' : 'sad',
  }, elCol(c, 'Fe'));
  drawAtomCharCol(ctx, c, 'Cu', rx, y, 22, t, {
    armTo: [rx - 30, y], armW: flip ? 8 : 11, strain: flip ? 0.2 : 0.6,
    mood: flip ? 'sad' : 'happy',
  }, elCol(c, 'Cu'));
  pill(ctx, c, flip ? 'iron holds harder' : 'copper holds harder', T.x + T.w / 2, T.y + 126,
    { bg: flip ? c.warning : c.accent, size: 14 });
}

// -- The two nail beakers (the what-if) ------------------------------------------------------
/** A wide beaker, bottom at y, filled with a liquid of colour col to fraction k. */
export function drawBeakerCol(ctx, c, cx, y, w, h, col, k) {
  const x0 = cx - w / 2, x1r = cx + w / 2, y0 = y - h;
  if (k > 0.01) {
    const lh = (h - 12) * Math.max(0, Math.min(1, k));
    rr(ctx, x0 + 5, y - 6 - lh, w - 10, lh, 7);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = lighten(col, 0.3);
    ctx.fillRect(x0 + 10, y - 6 - lh, w - 20, 3);
  }
  ctx.beginPath();
  ctx.moveTo(x0 - 5, y0);
  ctx.lineTo(x0 + 2, y0 + 9);
  ctx.lineTo(x0 + 7, y - 10);
  ctx.quadraticCurveTo(x0 + 7, y, x0 + 17, y);
  ctx.lineTo(x1r - 17, y);
  ctx.quadraticCurveTo(x1r - 7, y, x1r - 7, y - 10);
  ctx.lineTo(x1r - 2, y0 + 9);
  ctx.lineTo(x1r + 5, y0);
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + 13, y0 + 15);
  ctx.lineTo(x0 + 13, y - 20);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.65);
  ctx.lineWidth = 4;
  ctx.stroke();
}

/** A nail leaning in a beaker: shaft, head with a face, and a growing crust. */
export function drawNail(ctx, c, cx, yTop, col, coat, coatCol, t, o = {}) {
  const len = o.len ?? 104;
  ctx.save();
  ctx.translate(cx, yTop);
  ctx.rotate(o.lean ?? 0.2);
  ctx.beginPath();
  ctx.moveTo(-5, 0);
  ctx.lineTo(5, 0);
  ctx.lineTo(3, len - 18);
  ctx.lineTo(0, len);
  ctx.lineTo(-3, len - 18);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(4, 0);
  ctx.lineTo(2.4, len - 18);
  ctx.lineTo(0, len - 1);
  ctx.lineTo(-2.4, len - 18);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -8, 11, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -10, 11, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -5, -13, 4, 2.4, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 4.5, -9, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, coat > 0.5 ? -6 : -5, 3.2, coat > 0.5 ? 0.15 * Math.PI : 1.15 * Math.PI,
    coat > 0.5 ? 0.85 * Math.PI : 1.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.75);
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (coat > 0.01) {
    const n = Math.max(1, Math.round(6 * coat));
    for (let i = 0; i < n; i++) {
      const f = i / 6;
      ctx.beginPath();
      ctx.arc(Math.sin(f * 7) * 2, 16 + f * (len - 44), 5 + 3 * Math.sin(f * 9 + t * 0.4), 0, Math.PI * 2);
      ctx.fillStyle = coatCol;
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The run in the left beaker: nothing at all, or the solution turning blue. */
export const RUN_S = 3.6;
export class NailRun {
  constructor() { this.reset(); }
  reset() { this.u = -1; this.flipped = false; this.turn = 0; this.coat = 0; }
  get busy() { return this.u >= 0 && this.u < RUN_S; }
  get done() { return this.u >= RUN_S; }
  get ran() { return this.u >= 0; }
  run(flipped) { this.reset(); this.flipped = flipped; this.u = 0; }
  /** Returns 'done' on the frame the run ends. */
  step(d) {
    if (!this.busy) return null;
    this.u = Math.min(RUN_S, this.u + d);
    this.turn = this.flipped ? ease((this.u - 1.1) / 1.5) : 0;
    this.coat = this.flipped ? ease((this.u - 1.5) / 1.6) : 0;
    return this.u >= RUN_S ? 'done' : null;
  }
  /** Bubbles rising out of the nail while the solution is turning. */
  bubbles() {
    if (this.u < 0.9 || this.u > RUN_S - 0.3) return [];
    const out = [];
    const rnd = mulberry32(4);
    for (let i = 0; i < 7; i++) {
      const f = ((this.u - 0.9) * 0.5 + i * 0.14) % 1;
      out.push([0.15 + rnd() * 0.7, 1 - f, f]);
    }
    return out;
  }
}

/** The two real solution colours, and the mix the flipped world ends at. */
export const solIron = (c) => mix(c.bgDeep, c.s3, 0.55);
export const solCopper = (c) => mix(c.bgDeep, c.s1, 0.62);
export const solTurn = (c, turn) => mix(c.bgDeep, mix(c.s3, c.s1, turn), 0.55 + 0.1 * turn);
