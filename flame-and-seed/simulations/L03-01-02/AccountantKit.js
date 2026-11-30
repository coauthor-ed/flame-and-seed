/**
 * AccountantKit - the atom accountant's bench (Book III.1-2): molecules as tiles
 * of atom balls, a beam balance whose pans weigh atoms BY COUNT (not by mass),
 * the element tally under the pans, the written equation with its two kinds of
 * number, and the sealed-bottle world for the unbalanced what-if. Not a scene:
 * no class export, no intermediate base class. Colours from StoryKit and
 * TugKit's closed atom key.
 *
 * Atom balls take their colour and their relative size from TugKit's ATOMS
 * table (bigger down a column, smaller across a row), so H, C, O, Na and Fe look
 * the same here as they do in TugOfWarScene and CarbonWorkshopScene.
 */
import { alpha, mix, darken, lighten, font, rr, ellipse, pill, outBack } from '../shared/StoryKit.js';
import { atomCol, atomR } from '../shared/TugKit.js';

// -- Molecules as tiles ---------------------------------------------------------------
// `atoms` is the tile's own atom list, heavy atoms first; the tile draws them
// as a hex-packed cluster of balls, because the count is what the learner reads
// (the counts live on the tally card, not in the cluster).
export const MOL = {
  H2: { sym: 'H2', name: 'hydrogen', atoms: ['H', 'H'] },
  O2: { sym: 'O2', name: 'oxygen', atoms: ['O', 'O'] },
  H2O: { sym: 'H2O', name: 'water', atoms: ['O', 'H', 'H'] },
  C: { sym: 'C', name: 'carbon', atoms: ['C'] },
  CO2: { sym: 'CO2', name: 'carbon dioxide', atoms: ['O', 'C', 'O'] },
  CH4: { sym: 'CH4', name: 'methane', atoms: ['C', 'H', 'H', 'H', 'H'] },
  Fe: { sym: 'Fe', name: 'iron', atoms: ['Fe'] },
  Fe2O3: { sym: 'Fe2O3', name: 'iron oxide', atoms: ['Fe', 'O', 'O', 'O', 'Fe'] },
  C6H8O7: { sym: 'C6H8O7', name: 'nimbu acid', atoms: ['C', 'C', 'C', 'C', 'C', 'C', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'H', 'H', 'H', 'H', 'H', 'H', 'H', 'H'] },
  NaHCO3: { sym: 'NaHCO3', name: 'baking soda', atoms: ['Na', 'H', 'C', 'O', 'O', 'O'] },
  Na3C6H5O7: { sym: 'Na3C6H5O7', name: 'salt', atoms: ['Na', 'Na', 'Na', 'C', 'C', 'C', 'C', 'C', 'C', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'H', 'H', 'H', 'H', 'H'] },
};

/** The six reactions the observe slide asks for, plus the water one it opens with. */
export const EQUATIONS = [
  {
    id: 'water', short: 'water', name: 'hydrogen + oxygen',
    left: ['H2', 'O2'], right: ['H2O'],
    startL: { H2: 1, O2: 1 }, startR: { H2O: 1 },
    recipe: { L: { H2: 2, O2: 1 }, R: { H2O: 2 }, words: '2 H2 : 1 O2' },
  },
  {
    id: 'carbon', short: 'carbon', name: 'carbon burning',
    left: ['C', 'O2'], right: ['CO2'],
    startL: { C: 2, O2: 1 }, startR: { CO2: 1 },
    recipe: { L: { C: 1, O2: 1 }, R: { CO2: 1 }, words: '1 C : 1 O2' },
  },
  {
    id: 'methane', short: 'methane', name: 'methane burning',
    left: ['CH4', 'O2'], right: ['CO2', 'H2O'],
    startL: { CH4: 1, O2: 1 }, startR: { CO2: 1, H2O: 1 },
    recipe: { L: { CH4: 1, O2: 2 }, R: { CO2: 1, H2O: 2 }, words: '1 CH4 : 2 O2' },
  },
  {
    id: 'fizz', short: 'fizz', name: 'the fizz from last night',
    left: ['C6H8O7', 'NaHCO3'], right: ['H2O', 'CO2', 'Na3C6H5O7'],
    startL: { 'C6H8O7': 1, NaHCO3: 1 }, startR: { H2O: 1, CO2: 1 },
    recipe: { L: { 'C6H8O7': 1, NaHCO3: 3 }, R: { CO2: 3, H2O: 3, Na3C6H5O7: 1 }, words: '1 acid : 3 soda' },
    // the ratios the slide names are the reactant ones; see this entry's `words`
  },
  {
    id: 'rust', short: 'rust', name: 'iron rusting',
    left: ['Fe', 'O2'], right: ['Fe2O3'],
    startL: { Fe: 1, O2: 1 }, startR: { Fe2O3: 1 },
    recipe: { L: { Fe: 4, O2: 3 }, R: { Fe2O3: 2 }, words: '4 Fe : 3 O2' },
  },
  {
    id: 'current', short: 'current', name: 'water split by the wires',
    left: ['H2O'], right: ['H2', 'O2'],
    startL: { H2O: 1 }, startR: { H2: 1, O2: 1 },
    recipe: { L: { H2O: 2 }, R: { H2: 2, O2: 1 }, words: '2 H2O : 1 O2' },
  },
];

export const EQ = Object.fromEntries(EQUATIONS.map((e) => [e.id, e]));

/** Element symbols, in the order the tally lists them. */
const EL_ORDER = ['H', 'C', 'O', 'N', 'S', 'Na', 'Fe'];

/** The elements an equation uses, in tally order. */
export function elementsOf(eq) {
  const set = new Set();
  for (const side of [eq.left, eq.right]) {
    for (const id of side) for (const a of MOL[id].atoms) set.add(a);
  }
  return EL_ORDER.filter((e) => set.has(e));
}

/** Atom totals per element for a pan holding { moleculeId: n }. */
export function countsOf(map) {
  const out = {};
  for (const id in map) {
    for (const a of MOL[id].atoms) out[a] = (out[a] || 0) + (map[id] || 0);
  }
  return out;
}

/** How many elements disagree between the two pans (0 means balanced). */
export function mismatch(l, r, els) {
  return els.filter((e) => (l[e] || 0) !== (r[e] || 0)).length;
}

export function atomTotal(map) {
  let n = 0;
  for (const id in map) n += MOL[id].atoms.length * (map[id] || 0);
  return n;
}

// -- The bench layout ---------------------------------------------------------------------

export const RIG = {
  pivotX: 344, pivotY: 100, half: 180, maxTilt: 0.06, string: 124,
  panW: 290, rowPitch: 54, tileH: 52, tileGap: 8, padX: 10, lipH: 12,
  tallyY: 260, spareY: 398,
};

/** Left edge of a pan's tray. */
export const panXOf = (side) =>
  RIG.pivotX + (side === 'left' ? -RIG.half : RIG.half) - RIG.panW / 2;

/** Tile width from its own formula, so a nine-character formula still fits. */
export function tileW(ctx, c, id) {
  ctx.save();
  ctx.font = font(c, 800, 16);
  const w = Math.round(ctx.measureText(MOL[id].sym).width);
  ctx.restore();
  return Math.max(58, w + 26);
}

/** Where each tile sits on a pan, in design coordinates. Two rows at most. */
export function layoutPan(ctx, c, panX, panTop, panW, map, order) {
  const out = [];
  const limit = panX + panW - RIG.padX;
  let x = panX + RIG.padX;
  let row = 0;
  for (const id of order) {
    const n = map[id] || 0;
    if (!n) continue;
    const w = tileW(ctx, c, id);
    for (let k = 0; k < n; k++) {
      if (x + w > limit && row < 1) { row += 1; x = panX + RIG.padX; }
      out.push({ id, x, y: panTop - RIG.tileH - row * RIG.rowPitch, w, h: RIG.tileH });
      x += w + RIG.tileGap;
    }
  }
  return out;
}

// -- Atoms and tiles -----------------------------------------------------------------------

/** 0..1 brightness of a resolved token, so a fill can be chosen for the theme. */
function lum(col) {
  const m = /rgba?\(([^)]+)\)/.exec(lighten(col, 0));   // lighten normalises any token to rgba()
  if (!m) return 0;
  const [r, g, b] = m[1].split(',').map(Number);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/**
 * The fill a ball is drawn in. Hydrogen's own key is a very near white, which
 * all but vanishes on the pale cards and the pale glass of the light theme, so on
 * a pale theme every hydrogen ball is drawn a shade darker. The jar used to do
 * this by hand for its own hydrogens; this puts it where all the balls are drawn.
 */
function ballCol(c, sym) {
  const col = atomCol(c, sym);
  return sym === 'H' && lum(c.bgSurface) > 0.5 ? darken(col, 0.3) : col;
}

/** One atom: cushion shade, flat fill, highlight. Letter only when there is room. */
export function drawBall(ctx, c, sym, x, y, r, t, o = {}) {
  const col = o.col ?? ballCol(c, sym);
  ctx.save();
  if (o.ghost) ctx.globalAlpha *= 0.4;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.12, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (r >= 9) {
    ellipse(ctx, x - r * 0.32, y - r * 0.38, r * 0.3, r * 0.18, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  ctx.restore();
}

/** The tile's own atom cluster: a hex pack chosen to fill the box it is given. */
export function drawCluster(ctx, c, atoms, x, y, w, h, t, o = {}) {
  const n = atoms.length;
  let pitch = 0;
  let cols = n;
  for (let k = 1; k <= n; k++) {
    const rows = Math.ceil(n / k);
    const p = Math.min(w / k, h / rows);
    if (p > pitch) { pitch = p; cols = k; }
  }
  const r = pitch * 0.42;
  for (let i = 0; i < n; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const bx = x + pitch * (col + 0.5) + (row % 2 ? pitch * 0.5 : 0);
    const by = y + pitch * (row + 0.5);
    drawBall(ctx, c, atoms[i], bx, by, r, t, o);
  }
}

/** A molecule tile: card, formula, cluster. o: { pop, hot, dim, rise } */
export function drawTile(ctx, c, id, x, y, w, t, o = {}) {
  const h = o.h ?? RIG.tileH;
  const pop = o.pop ?? 1;
  ctx.save();
  ctx.globalAlpha *= o.dim ?? 1;
  const card = o.hot ? mix(c.bgSurface, c.good, 0.18) : c.raised;
  const cx = x + w / 2, cy = y + h / 2;
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);
  ctx.translate(-cx, -cy);
  rr(ctx, x, y + 3, w, h, 9);
  ctx.fillStyle = darken(card, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = card;
  ctx.fill();
  ctx.strokeStyle = o.hot ? c.good : alpha(c.stroke, 0.75);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = lighten(card, 0.22);
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 1.5);
  ctx.lineTo(x + w - 8, y + 1.5);
  ctx.strokeStyle = lighten(card, 0.25);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(MOL[id].sym, cx, y + 15);
  drawCluster(ctx, c, MOL[id].atoms, x + 6, y + 21, w - 12, h - 25, t, o);
  ctx.restore();
}

// -- The beam balance -----------------------------------------------------------------------

/** Beam ends and the tilt, from the two pans' atom totals and how many elements differ. */
export function tiltFor(l, r, els) {
  const lt = atomTotal(l), rt = atomTotal(r);
  const m = Math.min(1, mismatch(l, r, els) / 2);
  if (m <= 0) return 0;
  return (lt > rt ? 1 : -1) * RIG.maxTilt * m;
}

export function panTopAt(tilt, side, pivotY = RIG.pivotY) {
  const dy = RIG.half * Math.sin(tilt);
  return pivotY + RIG.string + (side === 'left' ? dy : -dy);
}

/** Draw a pan: the plate the tiles stand on, drawn after them. */
export function drawPlate(ctx, c, panX, panTop, panW = RIG.panW) {
  const steel = mix(c.labelMuted, c.bgSurface, 0.1);
  rr(ctx, panX - 5, panTop - 4, panW + 10, RIG.lipH + 6, 8);
  ctx.fillStyle = darken(steel, 0.4);
  ctx.fill();
  rr(ctx, panX - 5, panTop - 6, panW + 10, RIG.lipH + 6, 8);
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.strokeStyle = lighten(steel, 0.3);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(panX + 4, panTop - 4);
  ctx.lineTo(panX + panW - 4, panTop - 4);
  ctx.stroke();
}

/** Beam, pivot stand and both hanging trays. */
export function drawRig(ctx, c, tilt, t, pivotY = RIG.pivotY) {
  const { pivotX: px, half, panW, string } = RIG;
  const py = pivotY;
  const lx = px - half * Math.cos(tilt), ly = py + half * Math.sin(tilt);
  const rx = px + half * Math.cos(tilt), ry = py - half * Math.sin(tilt);
  const steel = mix(c.labelMuted, c.bgSurface, 0.18);
  // stand
  ctx.beginPath();
  ctx.moveTo(px - 26, py + 62);
  ctx.lineTo(px - 7, py - 6);
  ctx.lineTo(px + 7, py - 6);
  ctx.lineTo(px + 26, py + 62);
  ctx.closePath();
  ctx.fillStyle = darken(steel, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(px - 24, py + 60);
  ctx.lineTo(px - 6, py - 8);
  ctx.lineTo(px + 6, py - 8);
  ctx.lineTo(px + 24, py + 60);
  ctx.closePath();
  ctx.fillStyle = steel;
  ctx.fill();
  // beam
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(steel, 0.4);
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(lx, ly + 3);
  ctx.lineTo(rx, ry + 3);
  ctx.stroke();
  ctx.strokeStyle = steel;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.lineTo(rx, ry);
  ctx.stroke();
  ctx.strokeStyle = lighten(steel, 0.35);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lx + 10, ly - 4);
  ctx.lineTo(rx - 10, ry - 4);
  ctx.stroke();
  // pivot
  ctx.beginPath();
  ctx.arc(px, py + 2, 12, 0, Math.PI * 2);
  ctx.fillStyle = darken(steel, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, py, 12, 0, Math.PI * 2);
  ctx.fillStyle = c.accent;
  ctx.fill();
  // hanging chains, from each beam end down to the far corners of that pan
  ctx.strokeStyle = alpha(c.labelMuted, 0.75);
  ctx.lineWidth = 2.5;
  for (const [ex, ey, panX] of [[lx, ly, lx - panW / 2], [rx, ry, rx - panW / 2]]) {
    const panTop = ey + string;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(panX + 24, panTop - 4);
    ctx.moveTo(ex, ey);
    ctx.lineTo(panX + panW - 24, panTop - 4);
    ctx.stroke();
  }
  return { lx, ly, rx, ry };
}

/** A tick or a cross drawn as strokes on a plate, never as glyph text. */
export function markTick(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2, r * 0.28);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.4, y + r * 0.04);
  ctx.lineTo(x - r * 0.1, y + r * 0.34);
  ctx.lineTo(x + r * 0.44, y - r * 0.32);
  ctx.stroke();
}

/** A cross struck over a thing already drawn: strokes only, no disc. */
export function markStrike(ctx, c, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y - r);
  ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r);
  ctx.lineTo(x - r, y + r);
  ctx.stroke();
  ctx.restore();
}

export function markCross(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2, r * 0.28);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.34, y - r * 0.3);
  ctx.lineTo(x + r * 0.34, y + r * 0.3);
  ctx.moveTo(x + r * 0.34, y - r * 0.3);
  ctx.lineTo(x - r * 0.34, y + r * 0.3);
  ctx.stroke();
}

// -- The element tally under the pans -----------------------------------------------------------

/**
 * The count card: one row per element, left count, right count, tick or cross.
 * o: { hot } highlights the rows that disagree. Returns the card's height.
 */
export function drawTally(ctx, c, x, y, w, l, r, els, o = {}) {
  const rowH = 24;
  const h = 26 + els.length * rowH + 4;
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.fillText('left pan', x + 290, y + 15);
  ctx.fillText('right pan', x + 390, y + 15);
  if (o.verdict) {
    pill(ctx, c, o.verdict.text, x + w - 16, y + 15, { bg: o.verdict.col, size: 14, align: 'right' });
  }
  els.forEach((e, i) => {
    const ry = y + 26 + rowH * (i + 0.5);
    const same = (l[e] || 0) === (r[e] || 0);
    if (!same) {
      rr(ctx, x + 8, ry - 11, w - 16, 22, 6);
      ctx.fillStyle = mix(c.bgSurface, c.bad, 0.2);
      ctx.fill();
    }
    drawBall(ctx, c, e, x + 30, ry, 8, o.t ?? 0);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(e, x + 46, ry);
    ctx.textAlign = 'right';
    ctx.font = font(c, 800, 17, true);
    ctx.fillStyle = same ? c.label : c.bad;
    ctx.fillText(String(l[e] || 0), x + 290, ry);
    ctx.fillText(String(r[e] || 0), x + 390, ry);
    if (same) markTick(ctx, c, x + 424, ry, 10, c.good);
    else markCross(ctx, c, x + 424, ry, 10, c.bad);
  });
  return h;
}

// -- The written equation, with its two kinds of number --------------------------------------------

/**
 * "2 H2 + O2 -> 2 H2O" drawn with the coefficients in front as big plates and
 * the inside numbers as plain digits. o: { size, lock, align } locks the inside
 * ones behind a dashed box. Returns { total, parts } so a scene can point at a
 * part: parts are { kind: 'front'|'formula'|'arrow', id, n, x0, x1 }.
 */
export function drawEquation(ctx, c, x, y, l, r, order, o = {}) {
  const size = o.size ?? 22;
  const fy = o.frontY ?? y;
  const gap = o.gap ?? 14;
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const parts = [];
  const side = (map, ids, kind) => {
    for (const id of ids) {
      const n = map[id] || 0;
      if (n > 0) parts.push({ id, n, kind });
    }
  };
  side(l, order.L, 'left');
  parts.push({ kind: 'arrow' });
  side(r, order.R, 'right');
  const widths = parts.map((p) => {
    if (p.kind === 'arrow') return size * 1.2;
    if (p.n > 1) return Math.round(size * 0.78) + 6 + MOL[p.id].sym.length * size * 0.56;
    return MOL[p.id].sym.length * size * 0.56;
  });
  const total = widths.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
  let px = o.align === 'center' ? x - total / 2 : x;
  const boxes = [];
  parts.forEach((p, i) => {
    const w = widths[i];
    const x0 = px;
    if (p.kind === 'arrow') {
      ctx.fillStyle = c.accent;
      ctx.font = font(c, 800, size, true);
      ctx.textAlign = 'left';
      ctx.fillText('\u2192', px + 2, y);
      boxes.push({ kind: 'arrow', x0, x1: px + w });
      px += w + gap;
      return;
    }
    let tx = px;
    let fx0 = px;
    if (p.n > 1) {
      rr(ctx, px - 4, fy - size * 0.8, Math.round(size * 0.78) + 8, size * 1.6, 6);
      ctx.fillStyle = c.accent;
      ctx.fill();
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, Math.round(size * 0.78), true);
      ctx.textAlign = 'center';
      ctx.fillText(String(p.n), px + Math.round(size * 0.78) / 2, fy + 1);
      tx = px + Math.round(size * 0.78) + 6;
    }
    fx0 = tx;
    const sym = MOL[p.id].sym;
    ctx.textAlign = 'left';
    let fx = tx;
    for (let k = 0; k < sym.length; k++) {
      const ch = sym[k];
      const isDigit = ch >= '0' && ch <= '9';
      ctx.fillStyle = o.lock && isDigit ? c.labelMuted : c.label;
      ctx.font = font(c, 800, isDigit && o.lock ? size - 4 : size, true);
      ctx.fillText(ch, fx, y);
      fx += ctx.measureText(ch).width;
    }
    if (o.lock) {
      ctx.strokeStyle = alpha(c.warning, 0.9);
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(tx - 3, y - size * 0.8, fx - tx + 6, size * 1.6);
      ctx.setLineDash([]);
    }
    boxes.push({ kind: p.n > 1 ? 'front' : 'formula', id: p.id, n: p.n, side: p.kind, x0, x1: px, fx0, fx1: fx });
    px += w + gap;
  });
  ctx.restore();
  return { total, parts: boxes };
}

/**
 * One row per element, two bars (left pan, right pan) scaled to the largest
 * count, the number at the end of each and a tick or cross at the right.
 */
export function drawBars(ctx, c, x, y, w, l, r, els, o = {}) {
  const rowH = o.rowH ?? 52;
  const track = w - 190;
  const maxN = Math.max(1, ...els.map((e) => Math.max(l[e] || 0, r[e] || 0)));
  els.forEach((e, i) => {
    const ry = y + rowH * i;
    const same = (l[e] || 0) === (r[e] || 0);
    drawBall(ctx, c, e, x + 14, ry + 16, 9, o.t ?? 0);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 16);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(e, x + 32, ry + 16);
    for (const [k, val, col] of [[0, l[e] || 0, c.accent], [1, r[e] || 0, c.s2]]) {
      const by = ry + 6 + k * 20;
      rr(ctx, x + 62, by, track, 14, 7);
      ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.6);
      ctx.fill();
      const bw = Math.max(14, (val / maxN) * (track - 6));
      rr(ctx, x + 65, by + 3, bw, 8, 4);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15, true);
      ctx.textAlign = 'left';
      ctx.fillText(String(val), x + 62 + track + 12, by + 7);
    }
    if (same) markTick(ctx, c, x + w - 22, ry + 16, 11, c.good);
    else markCross(ctx, c, x + w - 22, ry + 16, 11, c.bad);
  });
  return els.length * rowH;
}

/** Width drawEquation would use, without drawing it. */
export function eqWidth(ctx, c, l, r, order, size = 22, gap = 14) {
  ctx.save();
  ctx.font = font(c, 800, size, true);
  let total = 0;
  let n = 0;
  const side = (map, ids) => {
    for (const id of ids) {
      const k = map[id] || 0;
      if (!k) continue;
      total += (k > 1 ? Math.round(size * 0.78) + 6 : 0) + MOL[id].sym.length * size * 0.56;
      n += 1;
    }
  };
  side(l, order.L);
  total += size * 1.2;
  n += 1;
  side(r, order.R);
  ctx.restore();
  return total + gap * Math.max(0, n - 1);
}

// -- The sealed bottle, for the unbalanced what-if ----------------------------------------------------

/**
 * The mass on the balance, in the closed key the course counts in: H 1, O 16,
 * so H2 2 g, O2 32 g, H2O 18 g. The jar holds 12 of each pair, which is the
 * 1:1 mixture the unbalanced equation is written in, so 12 x 2 + 12 x 32 = 408 g.
 * Twelve waters form, 12 x 18 = 216 g of them, and 12 x 16 = 192 g of that is
 * oxygen. The six spare pairs are another 192 g, which is where the 408 goes:
 * 216 of water plus 192 still in the jar. In Kabir's world every water loses its
 * oxygen, so the reading walks 408 down to 216 g, and 192 of 408 is 47 per cent
 * of the bottle gone. The slide's "half empty" is that 47 per cent.
 */
export const BOTTLE = {
  startG: 408.0, lostG: 192.0, oxygenG: 192.0,
  shown: 12, runS: 4.6,
};

/** The slots drawn in the jar: 12 hydrogen pairs, and an oxygen pair under each
 *  of them, so the mixture is 1:1 and every hydrogen has an oxygen to meet, the
 *  ratio the equation on the slide is written in. Twelve waters form. Each takes
 *  one oxygen from the six upper pairs, which are used up; the six lower pairs
 *  are more oxygen than the twelve waters can take, and they sit in the jar
 *  untouched in both worlds. */
function jarSlots() {
  const out = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) out.push({ kind: 'h2', col, row });
  }
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) out.push({ kind: 'o2', col, row, spare: row >= 2 });
  }
  return out;
}
const JAR_SLOTS = jarSlots();

/**
 * H2 and O2 in a sealed jar become water. In Kabir's world each water arrives
 * without its oxygen, so the balance reads lighter with the lid still on.
 * step(d) returns the name of the phase that just ended.
 */
export class Vanish {
  constructor() {
    this.mode = 'off';
    this.reset();
  }

  reset() {
    this.t = 0;
    this.phase = 'idle';
    this.pairs = JAR_SLOTS.map((k) => ({ ...k, born: 0, oGone: 0, gone: 0 }));
    this.readG = BOTTLE.startG;
    this.shownG = BOTTLE.startG;
    this.shownAt = 0;
    this.verdictAt = -1;
  }

  setMode(m) {
    if (m === this.mode) return;
    this.mode = m;
    this.reset();
  }

  run() {
    if (this.phase !== 'idle') return;
    this.phase = 'form';
    this.t = 0;
  }

  get running() { return this.phase === 'form'; }
  get forbidden() { return this.mode === 'on'; }

  step(d) {
    if (this.phase !== 'form') return null;
    this.t += d;
    const n = this.pairs.length;
    const span = 2.5;
    const stagger = 0.1;
    this.pairs.forEach((p, i) => {
      const u = (this.t - i * stagger) / span;
      p.born = Math.max(0, Math.min(1, u));
      // an oxygen pair is used up as its water forms, in every world; a spare
      // pair has no water to feed, so it never goes
      p.gone = p.spare ? 0 : p.born;
      p.oGone = this.mode === 'on' ? Math.max(0, Math.min(1, (u - 0.55) / 0.45)) : 0;
    });
    const drop = this.mode === 'on' ? BOTTLE.lostG : 0;
    const u = Math.max(0, Math.min(1, (this.t - 0.3) / (span + n * stagger)));
    this.readG = BOTTLE.startG - drop * (u * u * (3 - 2 * u));
    if (this.t >= span + n * stagger + 0.4) {
      this.phase = 'done';
      this.readG = BOTTLE.startG - drop;
      this.shownG = this.readG;      // the LCD settles on the exact figure
      this.shownAt = this.t;
      this.verdictAt = 0;
      return 'run';
    }
    return null;
  }

  /** The reading, held so the LCD text does not change every frame. */
  shownReading() {
    if (this.t - this.shownAt > 0.3 && Math.floor(this.readG) !== Math.floor(this.shownG)) {
      this.shownG = this.readG;
      this.shownAt = this.t;
    }
    return this.shownG;
  }
}

/** The reaction inside the jar: hydrogen pairs and oxygen pairs becoming water. */
export function drawJarContents(ctx, c, box, v, t) {
  const cx = (box.x0 + box.x1) / 2;
  const top = box.y1 - 164;
  for (const p of v.pairs) {
    const x = cx + (p.col - 1) * 52;
    const y = top + p.row * 42 + (p.kind === 'o2' ? 20 : 0);
    const e = outBack(p.born);
    if (p.kind === 'o2') {
      if (p.gone >= 1) continue;
      const k = 1 - p.gone * 0.9;
      drawBall(ctx, c, 'O', x - 7 * k, y, 6.5 * k, t);
      drawBall(ctx, c, 'O', x + 7 * k, y, 6.5 * k, t);
      continue;
    }
    if (p.born <= 0) {
      drawBall(ctx, c, 'H', x - 8, y, 5, t);
      drawBall(ctx, c, 'H', x + 8, y, 5, t);
      continue;
    }
    const oGone = p.oGone;
    drawBall(ctx, c, 'O', x - 14, y, 7 * e * (1 - oGone), t, { ghost: oGone > 0 });
    drawBall(ctx, c, 'H', x + 4, y - 9, 5 * e, t);
    drawBall(ctx, c, 'H', x + 4, y + 9, 5 * e, t);
  }
}
