/**
 * OxideKit - the oxide sorter of L03-07-04, shared by all three scenes: the nine
 * elements the lesson turns into oxides, the two shapes their oxides really take (an ionic
 * lattice or a covalent molecule, plus sand for silicon), what cabbage
 * indicator does with each one, and the apparatus they are tested in: a burn
 * jar over a tile, a beaker of indicator water, Ajji's pH meter, the Book I
 * periodic table recoloured by result, and the props of the all-acid world
 * (diya, soil pot, chuna, seashell, paan).
 *
 * Model numbers (the scene's own). pH is a beaker of water at room temperature
 * with a spoon-tip of the oxide in it:
 *   Na -> Na2O    basic    pH 13.4   sodium hydroxide
 *   Mg -> MgO     basic    pH 10.5   magnesium hydroxide is sparingly soluble
 *   Ca -> CaO     basic    pH 12.4   chuna water, the limewater of the well
 *   Al -> Al2O3   nothing  pH 7.0    alumina will not react with plain water
 *   C  -> CO2     acidic   pH 4.0    carbonic acid, the fizz in soda
 *   S  -> SO2     acidic   pH 2.0    sulphurous acid, the sting of a match
 *   P  -> P4O10   acidic   pH 1.6    phosphoric acid
 *   N  -> NO2     acidic   pH 2.7    nitric acid; lightning, not a burn
 *   Si -> SiO2    nothing  pH 7.0    sand
 *
 * The one honest simplification: nitrogen does not burn at all. Nitrogen and
 * oxygen only meet at lightning temperatures, and they give nitric oxide, which
 * the air then oxidises to nitrogen dioxide. The scene says so on screen rather
 * than implying a hotter flame is all it takes.
 *
 * Colours come from the theme only (closed palette). Not a scene: no class
 * export, so the check runner can see each scene's own CONTINUOUS rule.
 */
import {
  W, H, alpha, mix, lighten, darken, font, rr, ellipse, pill, sparkle, drawFlame, drawCard, outBack, mulberry32,
} from '../shared/StoryKit.js';
import { ATOMS, atomCol, tileRect, TABLE_SYMS } from '../shared/TugKit.js';
import { drawTile } from '../shared/LabKit.js';

// -- The nine elements ---------------------------------------------------------

/** A fixed scatter for the oxygen dots in the burn jar (same every mount). */
const O2_SPOTS = (() => {
  const rnd = mulberry32(7);
  return Array.from({ length: 14 }, () => [(rnd() * 2 - 1), (rnd() * 2 - 1)]);
})();

export const ELEMENTS = [
  {
    sym: 'Na', name: 'sodium', oxide: 'Na2O', form: 'lattice', water: 'base', ph: 13.4,
    side: 'left', mol: null, note: null,
  },
  {
    sym: 'Mg', name: 'magnesium', oxide: 'MgO', form: 'lattice', water: 'base', ph: 10.5,
    side: 'left', ratio: 1, mol: null, note: null,
  },
  {
    sym: 'Ca', name: 'calcium', oxide: 'CaO', form: 'lattice', water: 'base', ph: 12.4,
    side: 'left', mol: null, note: 'chuna',
  },
  {
    sym: 'Al', name: 'aluminium', oxide: 'Al2O3', form: 'lattice', water: 'none', ph: 7.0,
    side: 'left', ratio: 2, mol: null, note: 'near the staircase',
  },
  {
    sym: 'C', name: 'carbon', oxide: 'CO2', form: 'molecule', water: 'acid', ph: 4.0,
    side: 'right', mol: { syms: ['C', 'O', 'O'], pos: [[0, 0], [-1, 0.02], [1, 0.02]] }, note: 'the fizz in soda',
  },
  {
    sym: 'S', name: 'sulphur', oxide: 'SO2', form: 'molecule', water: 'acid', ph: 2.0,
    side: 'right', mol: { syms: ['S', 'O', 'O'], pos: [[0, 0.2], [-0.85, 0.6], [0.85, 0.6]] }, note: 'the sting of a match',
  },
  {
    sym: 'P', name: 'phosphorus', oxide: 'P4O10', form: 'molecule', water: 'acid', ph: 1.6,
    side: 'right', mol: { syms: ['P', 'O', 'O', 'O', 'O'], pos: [[0, 0], [-0.95, 0], [0.95, 0], [0, -0.95], [0, 0.95]] }, note: null,
  },
  {
    sym: 'N', name: 'nitrogen', oxide: 'NO2', form: 'molecule', water: 'acid', ph: 2.7,
    side: 'right', hot: true, mol: { syms: ['N', 'O', 'O'], pos: [[0, 0.2], [-0.85, 0.6], [0.85, 0.6]] }, note: 'not made by burning',
  },
  {
    sym: 'Si', name: 'silicon', oxide: 'SiO2', form: 'sand', water: 'none', ph: 7.0,
    side: 'line', mol: null, note: 'sand',
  },
];

export function el(sym) {
  return ELEMENTS.find((e) => e.sym === sym) || ELEMENTS[0];
}

/** Indicator colour: blue-green for base, red for acid, nothing for neither. */
export function waterCol(c, water) {
  return water === 'base' ? c.s7 : water === 'acid' ? c.s6 : c.labelMuted;
}
/** The liquid itself: the indicator colour pulled into the surface, opaque. */
export function liquidCol(c, water, k = 0.6) {
  return mix(c.bgSurface, waterCol(c, water), k);
}
export const WATER_CHIP = { base: 'basic', acid: 'acidic', none: 'nothing' };
export const FORM_CHIP = { lattice: 'lattice', molecule: 'molecule', sand: 'a heap of sand' };

// -- The oxide itself: a lattice, a molecule, or a heap of sand -----------------

/** Sand colour, derived from the palette rather than invented. */
export function sandCol(c) {
  return mix(c.s8, c.labelMuted, 0.42);
}

/**
 * An ionic lattice: cations and oxide ions in a grid, each with a cushion and a
 * highlight. o: { col, ratio: 2 for Al2O3, breathe }.
 */
export function drawLattice(ctx, c, x, y, s, t, o = {}) {
  const col = o.col ?? c.s1;
  const ox = o.oxCol ?? mix(c.bgDeep, c.glass, 0.78);
  const cols = 5, rows = 4;
  const step = s / (cols - 1);
  const two = o.ratio === 2;
  const ion = (px, py, r, fill) => {
    ctx.beginPath();
    ctx.arc(px, py + 2.5, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(fill, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ellipse(ctx, px - r * 0.32, py - r * 0.36, r * 0.34, r * 0.2, -0.6);
    ctx.fillStyle = lighten(fill, 0.55);
    ctx.fill();
  };
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const wob = o.breathe === false ? 0 : Math.sin(t * 1.4 + i * 1.7 + j * 2.3) * 1.1;
      const px = x - s / 2 + i * step, py = y - s / 2 + j * step + wob;
      const isMetal = two ? (i + 2 * j) % 3 !== 0 : (i + j) % 2 === 0;
      if (isMetal) ion(px, py, s * 0.082, col);
      else ion(px, py, s * 0.058, ox);
    }
  }
}

/** A covalent molecule: bonds as thick rounded ropes, atoms as flat discs. */
export function drawMolecule(ctx, c, e, x, y, s, t, o = {}) {
  const m = e.mol || el('C').mol;
  const u = s * 0.34;
  const rHub = s * 0.15, rEnd = s * 0.105;
  const drift = o.breathe === false ? 0 : Math.sin(t * 1.1) * 1.4;
  const at = (i) => ({ x: x + m.pos[i][0] * u, y: y + m.pos[i][1] * u + drift });
  ctx.lineCap = 'round';
  for (let i = 1; i < m.syms.length; i++) {
    const a = at(0), b = at(i);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + 3);
    ctx.lineTo(b.x, b.y + 3);
    ctx.strokeStyle = darken(c.raised, 0.25);
    ctx.lineWidth = rHub * 0.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = lighten(c.glass, 0.15);
    ctx.lineWidth = rHub * 0.62;
    ctx.stroke();
  }
  m.syms.forEach((sym, i) => {
    const p = at(i);
    const r = i === 0 ? rHub : rEnd;
    const col = atomCol(c, sym);
    ctx.beginPath();
    ctx.arc(p.x, p.y + 3, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, p.x - r * 0.32, p.y - r * 0.38, r * 0.34, r * 0.2, -0.6);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
    if (o.syms && r >= 11) {
      ctx.fillStyle = darken(col, 0.72);
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sym, p.x, p.y + 1);
    }
  });
}

/** A heap of sand: grains with cushion and highlight, plus a couple of sparkles. */
export function drawSand(ctx, c, x, y, s, t, o = {}) {
  const col = sandCol(c);
  const base = y + s * 0.3;
  const grains = [
    [-0.3, 0.26, 0.15], [0, 0.3, 0.17], [0.29, 0.25, 0.14], [-0.14, 0.16, 0.12],
    [0.15, 0.14, 0.13], [0, 0.06, 0.11], [-0.02, 0.0, 0.1],
  ];
  for (const [gx, gy, gr] of grains) {
    const px = x + gx * s + (o.breathe === false ? 0 : Math.sin(t * 0.8 + gx * 4) * 0.6);
    const py = base - gy * s;
    ellipse(ctx, px, py + 3, gr * s, gr * s * 0.8);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ellipse(ctx, px, py, gr * s, gr * s * 0.8);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, px - gr * s * 0.3, py - gr * s * 0.34, gr * s * 0.34, gr * s * 0.2, -0.6);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
  }
  return { top: base - s * 0.42, bottom: base + s * 0.14 };
}

/** Whatever the oxide really looks like: dispatches on its form. */
export function drawOxideArt(ctx, c, e, x, y, s, t, o = {}) {
  if (e.form === 'lattice') drawLattice(ctx, c, x, y, s, t, { col: o.col ?? atomCol(c, e.sym), ratio: e.ratio, breathe: o.breathe });
  else if (e.form === 'molecule') drawMolecule(ctx, c, e, x, y, s, t, o);
  else drawSand(ctx, c, x, y, s, t, o);
}

// -- The periodic table, recoloured by result ----------------------------------

/** Border element of the staircase (B in row 2, Si in row 3). */
export function isBorderTile(sym) {
  const a = ATOMS[sym];
  return a.col === (a.row <= 2 ? 13 : 14);
}
/** The two tiles the staircase runs through: where alumina and sand belong. */
const BORDER_TILES = TABLE_SYMS.filter(isBorderTile);
/** Which side of the staircase a tile sits on. */
export function sideOf(sym) {
  const a = ATOMS[sym];
  return a.col <= (a.row <= 2 ? 2 : 13) ? 'left' : 'right';
}
/** x of the dashed staircase for one row. */
export function stepX(row, x, s) {
  return x + (row <= 2 ? 2 : 3) * (s + 4) - 2;
}
export function tableSize(s) {
  return { w: 6 * (s + 4) + s, h: 3 * (s + 4) + s };
}

/**
 * A tick drawn as a stroke, never as the U+2713 character. That code point lives
 * in the dingbats block, and a font stack with no glyph for it renders an empty
 * box: a verdict that should read as a tick then rides on colour alone.
 */
export function tickMark(ctx, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(2.2, r * 0.42);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x - r * 0.25, y + r * 0.72);
  ctx.lineTo(x + r, y - r * 0.7);
  ctx.stroke();
  ctx.restore();
}

/** A cross drawn as a stroke, on the same terms as `tickMark` (not U+2717). */
export function crossMark(ctx, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(2.2, r * 0.42);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.72, y - r * 0.72);
  ctx.lineTo(x + r * 0.72, y + r * 0.72);
  ctx.moveTo(x + r * 0.72, y - r * 0.72);
  ctx.lineTo(x - r * 0.72, y + r * 0.72);
  ctx.stroke();
  ctx.restore();
}

/**
 * The Book I table, its tiles tinted by what each oxide did.
 * o: { result: {sym: water}, placed: {sym: tileSym}, sel, border: 0..1, dim }
 */
export function drawOxideTable(ctx, c, x, y, s, o = {}) {
  const res = o.result || {};
  const put = o.placed || {};
  for (const sym of TABLE_SYMS) {
    const r = tileRect(sym, x, y, s);
    const home = put[sym];
    const water = res[sym] || (home ? res[home] : null);
    const base = water ? mix(c.raised, waterCol(c, water), 0.5) : c.raised;
    ctx.save();
    if (o.dim) ctx.globalAlpha *= 0.45;
    rr(ctx, r.x, r.y + 3, r.w, r.h, 8);
    ctx.fillStyle = darken(base, 0.32);
    ctx.fill();
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fillStyle = base;
    ctx.fill();
    if ((o.sel ?? []).includes(sym)) {
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (home && o.border) {
      // A mark only where the oxide was actually tested and the tile is its own.
      const ok = res[home] ? agrees(el(home), sym) : null;
      ctx.strokeStyle = ok === true ? c.good : ok === false ? c.warning : c.labelMuted;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (isBorderTile(sym) && o.border) {
      ctx.strokeStyle = alpha(c.labelMuted, 0.9);
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, s >= 30 ? 16 : 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sym, r.x + r.w / 2, r.y + r.h / 2 - (home && o.border ? 8 : 0));
    if (home && o.border) {
      const ok = res[home] ? agrees(el(home), sym) : null;
      if (ok === true) {
        tickMark(ctx, r.x + r.w / 2, r.y + r.h / 2 + 11, 6, c.good);
      } else {
        ctx.fillStyle = c.labelMuted;
        ctx.font = font(c, 700, 14);
        ctx.fillText('?', r.x + r.w / 2, r.y + r.h / 2 + 11);
      }
    }
    ctx.restore();
  }
  if (o.border) {
    const { h } = tableSize(s);
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(stepX(1, x, s), y);
    ctx.lineTo(stepX(2, x, s), y + (s + 4) * 2);
    ctx.lineTo(stepX(3, x, s), y + h);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

/**
 * Does this tile put the oxide where it belongs? true earns the tick, false the
 * cross, and null neither: the two odd oxides are right only on their own tile
 * or on the staircase itself, so anywhere else the table asks a question instead
 * of claiming they fit.
 */
export function agrees(e, tileSym) {
  if (e.water === 'none') return tileSym === e.sym || BORDER_TILES.includes(tileSym) ? true : null;
  return sideOf(tileSym) === e.side;
}

/** The table symbol under a design-space point, or null. */
export function tableHit(p, x, y, s) {
  for (const sym of TABLE_SYMS) {
    const r = tileRect(sym, x, y, s);
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return sym;
  }
  return null;
}

// -- The apparatus -------------------------------------------------------------

/** A cabbage leaf wedge floating on the liquid, in the indicator's own colour. */
export function drawLeaf(ctx, c, x, y, s, col, rot, mood) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(-s, 0);
  ctx.quadraticCurveTo(0, -s * 0.72, s, 0);
  ctx.quadraticCurveTo(0, s * 0.72, -s, 0);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.translate(0, -3);
  ctx.beginPath();
  ctx.moveTo(-s, 0);
  ctx.quadraticCurveTo(0, -s * 0.72, s, 0);
  ctx.quadraticCurveTo(0, s * 0.72, -s, 0);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.85, 0);
  ctx.quadraticCurveTo(0, s * 0.5, s * 0.85, 0);
  ctx.strokeStyle = darken(col, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (mood) {
    ctx.fillStyle = darken(col, 0.7);
    for (const sg of [-1, 1]) {
      ellipse(ctx, sg * s * 0.22, -s * 0.08, s * 0.09, s * 0.12);
      ctx.fill();
    }
    ctx.beginPath();
    if (mood === 'happy') ctx.arc(0, s * 0.1, s * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (mood === 'ouch') ctx.arc(0, s * 0.24, s * 0.16, 1.15 * Math.PI, 1.85 * Math.PI);
    else { ctx.moveTo(-s * 0.14, s * 0.18); ctx.lineTo(s * 0.14, s * 0.18); }
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A beaker of water with the cabbage leaf in it. o: { water, level 0..1, h,
 * leaf: mood, foam: 0..1 } - the liquid colour is the indicator's colour.
 */
export function drawBeaker(ctx, c, x, yBase, w, h, o = {}) {
  const water = o.water || 'none';
  const col = o.col ?? waterCol(c, water);
  const liq = o.liq ?? liquidCol(c, water, 0.62);
  const wall = mix(c.glass, c.bgSurface, 0.25);
  rr(ctx, x - w / 2, yBase - h, w, h, 9);
  ctx.fillStyle = darken(wall, 0.35);
  ctx.fill();
  rr(ctx, x - w / 2 + 4, yBase - h + 4, w - 8, h - 4, 7);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.12);
  ctx.fill();
  const level = o.level ?? 0.62;
  const top = yBase - h + (h - 12) * (1 - level) + 8;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - w / 2 + 7, top, w - 14, yBase - top - 9);
  ctx.clip();
  ctx.fillStyle = liq;
  ctx.fillRect(x - w / 2 + 7, top, w - 14, yBase - top - 9);
  ellipse(ctx, x, top + 3, w / 2 - 7, 7);
  ctx.fillStyle = lighten(liq, 0.28);
  ctx.fill();
  if (o.foam) {
    for (let i = 0; i < 9; i++) {
      const fx = x - w / 2 + 12 + ((i * 29) % (w - 24));
      const fy = top + 12 + ((i * 17) % 34);
      ctx.beginPath();
      ctx.arc(fx, fy, 3 + (i % 3), 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.35);
      ctx.fill();
    }
  }
  ctx.restore();
  rr(ctx, x - w / 2, yBase - h, w, h, 9);
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 13, yBase - h + 18);
  ctx.lineTo(x - w / 2 + 13, yBase - 22);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.75);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ellipse(ctx, x, yBase - h, w / 2 - 3, 6);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  if (o.leaf !== false) {
    const mood = water === 'base' ? 'happy' : water === 'acid' ? 'ouch' : 'flat';
    drawLeaf(ctx, c, x + (o.leafX ?? 12), top - 4, 15, col, o.leafRot ?? -0.12, mood);
  }
  return { top, cx: x, cy: (top + yBase) / 2, w, h };
}

/**
 * The burn rig: a glass jar of oxygen over the element on a ceramic tile, with
 * the flame on top. o: { sym, flame 0..1, dots, oxide, t }.
 */
export function drawBurnRig(ctx, c, x, yBase, t, o = {}) {
  const w = 118, h = 150;
  const glassCol = mix(c.glass, c.bgSurface, 0.3);
  drawTile(ctx, c, x, yBase, w + 24);
  if (o.flame > 0) drawFlame(ctx, c, x, yBase - h - 4, 0.9 + o.flame * 0.9, t);
  // The jar behind the contents.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, yBase);
  ctx.lineTo(x - w / 2, yBase - h + w / 2);
  ctx.arc(x, yBase - h + w / 2, w / 2, Math.PI, 0);
  ctx.lineTo(x + w / 2, yBase);
  ctx.closePath();
  ctx.fillStyle = alpha(c.bgDeep, 0.35);
  ctx.fill();
  // Oxygen dots: the ones left in the jar, on a fixed scatter.
  for (let i = 0; i < (o.dots ?? 0); i++) {
    const p = O2_SPOTS[i % O2_SPOTS.length];
    const dx = x + p[0] * w * 0.34, dy = yBase - h * 0.5 + p[1] * h * 0.34 + Math.sin(t * 1.2 + i) * 2;
    ctx.beginPath();
    ctx.arc(dx, dy + 2, 5, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.water, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx, dy, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.water;
    ctx.fill();
    ellipse(ctx, dx - 1.6, dy - 1.8, 1.8, 1.2, -0.6);
    ctx.fillStyle = lighten(c.water, 0.55);
    ctx.fill();
  }
  // The element, a little lump with a face.
  if (o.sym) {
    const col = atomCol(c, o.sym);
    const ey = yBase - 22;
    const sq = 0.6 + (o.flame ?? 0) * 0.4;
    ctx.beginPath();
    ctx.ellipse(x, ey + 4, 22, 15 * sq, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, ey, 22, 15 * sq, 0, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x - 8, ey - 5, 7, 4, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
    const ink = darken(col, 0.75);
    for (const sg of [-1, 1]) {
      if (sq > 0.75) {
        ctx.beginPath();
        ctx.moveTo(x + sg * 9, ey - 2);
        ctx.lineTo(x + sg * 3, ey + 1);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else {
        ellipse(ctx, x + sg * 7, ey, 3, 4);
        ctx.fillStyle = ink;
        ctx.fill();
      }
    }
  }
  // The oxide left behind.
  if (o.oxide) drawOxideArt(ctx, c, o.oxide, x + 34, yBase - 14, 34, t, { breathe: false });
  // Glass over the top, with a rim and a highlight.
  ctx.beginPath();
  ctx.moveTo(x - w / 2, yBase);
  ctx.lineTo(x - w / 2, yBase - h + w / 2);
  ctx.arc(x, yBase - h + w / 2, w / 2, Math.PI, 0);
  ctx.lineTo(x + w / 2, yBase);
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, yBase - h + w / 2, w / 2 - 14, Math.PI * 1.08, Math.PI * 1.42);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.55), 0.75);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  return { w, h, top: yBase - h };
}

/** Ajji's pH meter: a pen with a metal tip and a big reading on its screen. */
export function drawPhMeter(ctx, c, x, y, reading, o = {}) {
  const body = mix(c.raised, c.labelMuted, 0.12);
  const w = o.w ?? 132, h = 46;
  rr(ctx, x - w / 2, y + 4, w, h, 10);
  ctx.fillStyle = darken(body, 0.35);
  ctx.fill();
  rr(ctx, x - w / 2, y, w, h, 10);
  ctx.fillStyle = body;
  ctx.fill();
  rr(ctx, x - w / 2 + 6, y + 3, w - 12, h - 8, 6);
  ctx.fillStyle = mix(c.bgDeep, c.good, 0.16);
  ctx.fill();
  const col = o.col ?? c.good;
  ctx.fillStyle = col;
  ctx.font = font(c, 800, 26, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(reading, x + 6, y + h / 2);
  pill(ctx, c, 'pH', x - w / 2 + 22, y + h / 2, { bg: c.accent, size: 15 });
  // The pen and its tip, in the metal.
  const steel = mix(c.labelMuted, c.bgSurface, 0.1);
  rr(ctx, x - 7, y + h, 14, 44, 6);
  ctx.fillStyle = darken(steel, 0.3);
  ctx.fill();
  rr(ctx, x - 5, y + h + 2, 11, 42, 5);
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 5, y + h + 44);
  ctx.lineTo(x + 5, y + h + 44);
  ctx.lineTo(x, y + h + 60);
  ctx.closePath();
  ctx.fillStyle = lighten(steel, 0.35);
  ctx.fill();
  return { w, h };
}

/** A row of progress dots: filled as the work is done. Never a changing number. */
export function progressDots(ctx, c, x, y, n, done, col, r = 6) {
  for (let i = 0; i < n; i++) {
    const px = x + i * (r * 2 + 5) + r;
    ctx.beginPath();
    ctx.arc(px, y + 2.5, r, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, y, r, 0, Math.PI * 2);
    ctx.fillStyle = i < done ? col : mix(c.bgSurface, c.labelMuted, 0.35);
    ctx.fill();
  }
  return n * (r * 2 + 5) - 5;
}

// -- Props of the all-acid world ----------------------------------------------

/** Ajji's diya: a clay lamp with a wick and a live flame. */
export function drawDiya(ctx, c, x, y, t, o = {}) {
  const clay = mix(c.wood, c.waste, 0.42);
  const s = o.s ?? 1;
  if (o.lit !== false) drawFlame(ctx, c, x, y - 34 * s, 0.8 * s, t);
  ctx.beginPath();
  ctx.ellipse(x, y + 4 * s, 30 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(clay, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, 30 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = clay;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 20 * s, y);
  ctx.quadraticCurveTo(x - 14 * s, y - 22 * s, x, y - 24 * s);
  ctx.quadraticCurveTo(x + 14 * s, y - 22 * s, x + 20 * s, y);
  ctx.closePath();
  ctx.fillStyle = clay;
  ctx.fill();
  ellipse(ctx, x, y - 2 * s, 21 * s, 7 * s);
  ctx.fillStyle = darken(clay, 0.28);
  ctx.fill();
  ellipse(ctx, x, y - 3 * s, 17 * s, 5 * s);
  ctx.fillStyle = mix(c.wood, c.s2, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 3 * s, y - 22 * s);
  ctx.lineTo(x + 2 * s, y - 22 * s);
  ctx.lineTo(x + 1 * s, y - 8 * s);
  ctx.lineTo(x - 4 * s, y - 8 * s);
  ctx.closePath();
  ctx.fillStyle = darken(c.waste, 0.35);
  ctx.fill();
  return { top: y - 30 * s };
}

/** A mound of chuna (calcium oxide): grains piled like a heap of lime. */
export function drawChuna(ctx, c, x, y, s, t, o = {}) {
  const col = lighten(mix(c.glass, c.bgSurface, 0.4), 0.3);
  const colIn = o.sour ? mix(c.s6, c.bgSurface, 0.35) : col;
  const rows = [[0, 0, 0.09], [-0.23, -0.06, 0.078], [0.23, -0.06, 0.078],
    [-0.42, -0.11, 0.066], [-0.11, -0.13, 0.07], [0.21, -0.13, 0.068], [0.44, -0.11, 0.06],
    [-0.3, -0.19, 0.057], [0.05, -0.2, 0.06], [0.32, -0.2, 0.053], [-0.12, -0.25, 0.048],
    [0.16, -0.26, 0.046]];
  for (const [rx, ry, rr2] of rows) {
    const gx = x + rx * s, gy = y + ry * s, r = rr2 * s;
    ellipse(ctx, gx, gy + 2, r, r * 0.8);
    ctx.fillStyle = darken(colIn, 0.4);
    ctx.fill();
    ellipse(ctx, gx, gy, r, r * 0.8);
    ctx.fillStyle = colIn;
    ctx.fill();
    ellipse(ctx, gx - r * 0.28, gy - r * 0.3, r * 0.3, r * 0.16, -0.6);
    ctx.fillStyle = lighten(colIn, 0.3);
    ctx.fill();
  }
}

/** A pot of soil. acid 0..1 sours the colour; sown 0..1 greys it. */
export function drawSoilPot(ctx, c, x, y, o = {}) {
  const clay = mix(c.wood, c.waste, 0.5);
  const acid = o.acid ?? 0;
  const k = o.s ?? 1;
  const soil = mix(mix(mix(c.waste, c.wood, 0.28), c.raised, 0.3), c.s6, 0.75 * acid);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-x, -y);
  ctx.beginPath();
  ctx.moveTo(x - 46, y - 46);
  ctx.lineTo(x + 46, y - 46);
  ctx.lineTo(x + 34, y);
  ctx.lineTo(x - 34, y);
  ctx.closePath();
  ctx.fillStyle = darken(clay, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 42, y - 49);
  ctx.lineTo(x + 42, y - 49);
  ctx.lineTo(x + 30, y - 3);
  ctx.lineTo(x - 30, y - 3);
  ctx.closePath();
  ctx.fillStyle = clay;
  ctx.fill();
  ellipse(ctx, x, y - 49, 42, 11);
  ctx.fillStyle = darken(clay, 0.28);
  ctx.fill();
  ellipse(ctx, x, y - 50, 37, 9);
  ctx.fillStyle = soil;
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ellipse(ctx, x + Math.cos(a) * 22, y - 50 + Math.sin(a) * 5, 5, 3);
    ctx.fillStyle = lighten(soil, 0.25);
    ctx.fill();
  }
  ctx.restore();
  return { top: y - 58 * k };
}

/** A seashell with a face. eaten 0..1 eats holes through it, then it goes. */
export function drawShell(ctx, c, x, y, t, o = {}) {
  const col = lighten(mix(c.s2, c.bgSurface, 0.35), 0.28);
  const eaten = o.eaten ?? 0;
  if (eaten >= 1) return;
  const s = o.s ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (1 - eaten * 0.25), s * (1 - eaten * 0.25));
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.quadraticCurveTo(-34, 12, -22, -12);
  ctx.quadraticCurveTo(-8, -30, 0, -26);
  ctx.quadraticCurveTo(8, -30, 22, -12);
  ctx.quadraticCurveTo(34, 12, 0, 26);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.quadraticCurveTo(-30, 10, -19, -12);
  ctx.quadraticCurveTo(-7, -27, 0, -23);
  ctx.quadraticCurveTo(7, -27, 19, -12);
  ctx.quadraticCurveTo(30, 10, 0, 22);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.32);
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.quadraticCurveTo(i * 7, 0, i * 9, -20);
    ctx.stroke();
  }
  const ink = darken(col, 0.68);
  for (const sg of [-1, 1]) {
    ellipse(ctx, sg * 7, -4, 3, 4);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (eaten > 0.4) ctx.arc(0, 8, 5, 0.1 * Math.PI, 0.9 * Math.PI);
  else ctx.arc(0, 4, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (eaten > 0.05) {
    for (let i = 0; i < Math.round(eaten * 6); i++) {
      const a = 0.6 + i * 1.05;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 16, 2 + Math.sin(a) * 14, 2 + eaten * 4, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.s6, 0.5);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Ajji's paan on a betel leaf: sour turns the face over. */
export function drawPaan(ctx, c, x, y, o = {}) {
  const leaf = mix(c.mold, c.bgDeep, 0.25);
  const sour = o.sour ?? 0;
  const col = sour > 0.5 ? mix(c.s6, c.wood, 0.35) : mix(c.mold, c.s6, 0.25);
  ctx.beginPath();
  ctx.moveTo(x - 40, y + 8);
  ctx.quadraticCurveTo(x, y - 26, x + 40, y + 8);
  ctx.quadraticCurveTo(x, y + 30, x - 40, y + 8);
  ctx.closePath();
  ctx.fillStyle = darken(leaf, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 36, y + 6);
  ctx.quadraticCurveTo(x, y - 22, x + 36, y + 6);
  ctx.quadraticCurveTo(x, y + 26, x - 36, y + 6);
  ctx.closePath();
  ctx.fillStyle = leaf;
  ctx.fill();
  rr(ctx, x - 15, y - 4, 30, 16, 8);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  rr(ctx, x - 15, y - 7, 30, 16, 8);
  ctx.fillStyle = col;
  ctx.fill();
  const ink = darken(col, 0.7);
  for (const sg of [-1, 1]) {
    if (sour > 0.5) {
      ctx.beginPath();
      ctx.moveTo(x + sg * 4, y - 1);
      ctx.lineTo(x + sg * 10, y + 1);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, x + sg * 6, y, 2.5, 3.5);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (sour > 0.5) ctx.arc(x, y + 11, 5, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(x, y + 1, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  return { top: y - 8 };
}

/** A cut-away of water: molecules with faces, ready for an oxide to arrive.
 *  o.h: how many hydrogens are still attached (2 normal, 1 after a grab). */
export function drawWaterMol(ctx, c, x, y, s, o = {}) {
  const oCol = atomCol(c, 'O'), hCol = lighten(atomCol(c, 'H'), 0.2);
  const ink = darken(oCol, 0.7);
  const sides = o.h === 1 ? [1] : [-1, 1];
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(hCol, 0.55);
  ctx.lineWidth = s * 0.12;
  for (const sg of sides) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + sg * s * 0.62, y - s * 0.34);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y + 3, s * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = darken(oCol, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, s * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = oCol;
  ctx.fill();
  for (const sg of sides) {
    const hx = x + sg * s * 0.62, hy = y - s * 0.34;
    ctx.beginPath();
    ctx.arc(hx, hy + 2, s * 0.17, 0, Math.PI * 2);
    ctx.fillStyle = darken(hCol, 0.6);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx, hy, s * 0.15, 0, Math.PI * 2);
    ctx.fillStyle = hCol;
    ctx.fill();
    ellipse(ctx, hx - s * 0.05, hy - s * 0.05, s * 0.05, s * 0.07);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  if (o.mood) {
    for (const sg of [-1, 1]) {
      ellipse(ctx, x + sg * s * 0.1, y - s * 0.02, s * 0.05, s * 0.07);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    if (o.mood === 'happy') ctx.arc(x, y + s * 0.12, s * 0.1, 0.15 * Math.PI, 0.85 * Math.PI);
    else ctx.moveTo(x - s * 0.1, y + s * 0.16), ctx.lineTo(x + s * 0.1, y + s * 0.16);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** A bare hydrogen ion, drawn as the bright ball the course uses for it. */
export function drawHPlus(ctx, c, x, y, s, t) {
  ctx.beginPath();
  ctx.arc(x, y + 3, s, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, s, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  sparkle(ctx, x - s * 0.3, y - s * 0.3, s * 0.5, lighten(c.warning, 0.6));
  ctx.fillStyle = darken(c.warning, 0.7);
  ctx.font = font(c, 800, 12);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+', x, y + 1);
}

/** An oxide ion with a grumpy face: the one that grabs a hydrogen. */
export function drawOxideIon(ctx, c, x, y, s, o = {}) {
  const col = mix(c.bgDeep, c.glass, 0.42);
  ctx.beginPath();
  ctx.arc(x, y + 3, s, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, s, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - s * 0.3, y - s * 0.36, s * 0.3, s * 0.18, -0.6);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  const ink = lighten(col, 0.55);
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + sg * s * 0.16, y - s * 0.2);
    ctx.lineTo(x + sg * s * 0.42, y - s * 0.1);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  if (o.happy) ctx.arc(x, y + s * 0.36, s * 0.26, 0.15 * Math.PI, 0.85 * Math.PI);
  else ctx.arc(x, y + s * 0.5, s * 0.26, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.font = font(c, 800, 12);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('2-', x, y + 1);
}
