/**
 * MoleKit - the model and the drawing shared by every scene in L03-02-03
 * (the molar-mass lesson). One number runs the lesson: the relative atomic
 * mass of an atom, and a molecule's molar mass is just their sum.
 *
 * The masses are the ones the lesson already gave in L03-02-01 (hydrogen 1,
 * carbon 12, nitrogen 14, oxygen 16, sodium 23, chlorine 35.5). Nothing here
 * invents one. A mole weighs its molar mass in grams, which is the lesson:
 *
 *   water H2O              1 + 1 + 16              = 18
 *   carbon dioxide CO2     12 + 16 + 16            = 44
 *   the seed's sugar        6 x 12 + 12 x 1 + 6 x 16 = 180
 *   salt NaCl              23 + 35.5               = 58.5
 *   methane CH4            12 + 4                  = 16
 *   urea CH4N2O            12 + 16 + 2 x 14 + 4    = 60
 *
 * Kabir's equal-atom world (the what-if) sets every mass to 1, so a molar mass
 * there is only the number of atoms in the molecule, and the same methane
 * recipe weighs 5 + 4 -> 3 + 6 instead of 16 + 64 -> 44 + 36. Both sides
 * still agree, because both worlds hold the same atoms; only the grams move.
 *
 * Also here: the atom tile (a token with a face, its symbol, and its mass on
 * a badge), the bonded small molecule, the element stacks for a 24-atom
 * molecule, the running sum strip, the three bench cards, the load standing on
 * Ajji's balance, tick and cross drawn as strokes (a tick glyph is tofu
 * without the course font), and MolarRig, the phase machine every scene drives.
 *
 * Not a scene: nothing here extends StoryScene.
 */
import {
  rr, pill, font, ellipse, mix, alpha, darken, lighten, drawWall, drawShelf, drawCard, outBack,
} from '../shared/StoryKit.js';
import { drawBalance, grams, jarBox, drawJar } from '../shared/LabKit.js';

/** Re-exported so a scene needs only this kit: grams(18) reads "18.0 g". */
export { grams };

// -- The bench layout, shared by all three scenes --------------------------------

/** Fixed points on the 680 x 520 bench. */
export const L = {
  stateY: 30,
  cardX: 20, cardY: 50, cardW: 310, cardH: 200,   // the molecule's wall card
  molX: 175, molY: 132,                            // where a small molecule is centred
  footY: 232,                                      // the card's foot: the molecule in words
  stackX: 92, stackY: 168,                         // where element stacks start
  sumX: 175, sumY: 280,                            // the running sum strip
  balX: 168, balY: 372, balS: 0.95,                // Ajji's balance, pan top
  shelfY: 446,
  rx: 348, rw: 312,                                // the right-hand column
  aY: 50, aH: 88,                                   // card A: the molar mass
  bY: 150, bH: 140,                                // card B: the count readout
  cY: 302, cH: 154,                                // card C: the log / the note
};

// -- Relative atomic masses ------------------------------------------------------

/** The lesson's own table (L03-02-01). Masses are comparisons: no unit. */
export const MASS = { H: 1, C: 12, N: 14, O: 16, Na: 23, Cl: 35.5, S: 32, Fe: 56 };

/** A tile's own colour, from the closed palette (no new tokens). */
export function tileCol(c, sym) {
  if (sym === 'H') return lighten(c.labelMuted, 0.72);
  if (sym === 'C') return mix(c.waste, c.labelMuted, 0.25);
  if (sym === 'O') return c.s1;
  if (sym === 'N') return c.s5;
  if (sym === 'Cl') return c.s3;
  if (sym === 'Na') return c.s6;
  if (sym === 'S') return c.s2;
  return c.s4;
}

/** The molecules the lesson builds, with their atom counts. */
export const MOLS = {
  water: { name: 'water', tag: 'water', formula: 'H2O', atoms: { H: 2, O: 1 }, small: true },
  co2: { name: 'carbon dioxide', tag: 'CO2', formula: 'CO2', atoms: { C: 1, O: 2 }, small: true },
  sugar: { name: "the seed's sugar", tag: 'sugar', formula: 'C6H12O6', atoms: { C: 6, H: 12, O: 6 } },
  salt: { name: 'salt', tag: 'salt', formula: 'NaCl', atoms: { Na: 1, Cl: 1 }, small: true },
  methane: { name: 'methane', tag: 'CH4', formula: 'CH4', atoms: { C: 1, H: 4 }, small: true },
  urea: { name: 'urea', tag: 'urea', formula: 'CH4N2O', atoms: { C: 1, O: 1, N: 2, H: 4 } },
  // The two elemental gases: weighed out by the recipe, never built on the bench.
  h2: { name: 'hydrogen', tag: 'H2', formula: 'H2', atoms: { H: 2 }, small: true, gas: true },
  o2: { name: 'oxygen', tag: 'O2', formula: 'O2', atoms: { O: 2 }, small: true, gas: true },
};

/** The six molecules in a stable order: the slide's order first. */
export const MOL_KEYS = ['water', 'co2', 'sugar', 'salt', 'methane', 'urea'];

/** Molar mass in the real world, or the atom count in Kabir's equal world. */
export function molarMass(key, equal = false) {
  let m = 0;
  for (const [sym, n] of Object.entries(MOLS[key].atoms)) m += n * (equal ? 1 : MASS[sym]);
  return m;
}

/** How many atoms in the molecule: the molar mass of the equal-atom world. */
export function atomCount(key) {
  return Object.values(MOLS[key].atoms).reduce((s, n) => s + n, 0);
}

/** The sum written as the slide writes it: "1 + 1 + 16". */
export function sumLine(key, equal = false) {
  const out = [];
  for (const [sym, n] of Object.entries(MOLS[key].atoms)) {
    for (let i = 0; i < n; i++) out.push(equal ? '1' : String(MASS[sym]));
  }
  return out.join(' + ');
}

/** The sum with the counts kept: "6 x 12 + 12 x 1 + 6 x 16". */
export function sumLineCounted(key, equal = false) {
  return Object.entries(MOLS[key].atoms)
    .map(([sym, n]) => `${n} x ${equal ? 1 : MASS[sym]}`)
    .join(' + ');
}

/** Methane burning, in grams, in either world. Both sides always agree. */
export function methaneBurn(equal = false) {
  const m = (k) => molarMass(k, equal);
  const lh = m('methane'), lo = 2 * m('o2');
  const rc = m('co2'), rw = 2 * m('water');
  return { lh, lo, rc, rw, sumL: lh + lo, sumR: rc + rw };
}

// -- The bench backdrop ---------------------------------------------------------

/** Warm kitchen wall and the bench top the balance stands on. */
export function drawBench(ctx, c) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 14, 340, L.shelfY);
}

// -- The atom tile ---------------------------------------------------------------

/**
 * An atom tile: a rounded square with a cushion, a highlight, a face, the
 * element's symbol, and its mass on a badge below. A tile is a counting token,
 * so the mass is the loudest thing on it.
 * o: { r, mass, showMass, mood, alpha: k }
 */
export function drawTile(ctx, c, sym, x, y, o = {}) {
  const r = o.r ?? 17;
  const col = o.col ?? tileCol(c, sym);
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  rr(ctx, x - r - 1, y - r + 3, r * 2 + 2, r * 2 + 2, 10);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x - r, y - r, r * 2, r * 2, 9);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.5, r * 0.28, r * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // The symbol sits in the top third; the face owns the rest. Both stay well
  // inside the tile, which is what the legibility check measures.
  ctx.fillStyle = darken(col, 0.8);
  ctx.font = font(c, 800, Math.round(r * 0.82));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sym, x, y - r * 0.34);
  const ink = darken(col, 0.72);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ellipse(ctx, x + s * r * 0.3, y + r * 0.12, r * 0.11, r * 0.15);
    ctx.stroke();
  }
  ctx.beginPath();
  if (o.mood === 'sad') ctx.arc(x, y + r * 0.55, r * 0.16, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(x, y + r * 0.42, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
  if (o.showMass !== false) {
    pill(ctx, c, String(o.mass ?? MASS[sym]), x, y + r + 15, {
      bg: mix(c.bgDeep, col, 0.25), ink: c.label, size: 14,
    });
  }
}

/**
 * The empty slots a molecule will land in: dashed outlines, no symbols. The
 * Lens beat draws these instead of the built molecule, so the honesty card has
 * a clear bench behind it and nothing competes with its badge.
 */
export function drawSlots(ctx, c, key, cx, cy, o = {}) {
  const a = MOLS[key].atoms;
  const n = atomCount(key);
  const r = 17;
  const cols = n <= 6 ? n : 3;
  const rows = Math.ceil(n / cols);
  const gx = r * 2 + 10, gy = r * 2 + 20;
  const x0 = cx - ((cols - 1) * gx) / 2;
  const y0 = cy - ((rows - 1) * gy) / 2;
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.65);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 5]);
  for (let i = 0; i < n; i++) {
    const x = x0 + (i % cols) * gx;
    const y = y0 + ((i / cols) | 0) * gy;
    rr(ctx, x - r, y - r, r * 2, r * 2, 9);
    ctx.stroke();
  }
  ctx.restore();
  if (a && Object.keys(a).length) {
    const syms = Object.keys(a).join(' + ');
    pill(ctx, c, `${syms} tiles`, cx, y0 + ((rows - 1) * gy) / 2 + r + 20, { bg: c.labelMuted, size: 14 });
  }
}

/** "2 hydrogen + 1 oxygen": the molecule written as element counts. */
export function atomPhrase(key) {
  const a = MOLS[key].atoms;
  const names = { H: 'hydrogen', C: 'carbon', N: 'nitrogen', O: 'oxygen', Na: 'sodium', Cl: 'chlorine', S: 'sulphur' };
  return Object.entries(a).map(([sym, n]) => `${n} ${sym === 'H' && n === 1 ? 'hydrogen' : names[sym]}`).join(' + ');
}

/** A bond drawn behind the tiles, so a rope never crosses a face. */
function bond(ctx, c, a, b, n) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  for (let p = 0; p < n; p++) {
    const off = (p - (n - 1) / 2) * 8;
    ctx.strokeStyle = darken(c.wood, 0.28);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x + ux * 24 + nx * off, a.y + uy * 24 + ny * off);
    ctx.lineTo(b.x - ux * 24 + nx * off, b.y - uy * 24 + ny * off);
    ctx.stroke();
  }
}

/** A small molecule as bonded tiles, centred on (cx, cy). */
export function drawMol(ctx, c, key, cx, cy, o = {}) {
  const R = 36;   // far enough apart that no two mass badges touch
  const bob = Math.sin((o.t ?? 0) * 1.6) * 1.4;
  const pos = [];
  if (key === 'co2') {
    pos.push({ sym: 'O', x: cx - R, y: cy }, { sym: 'C', x: cx, y: cy }, { sym: 'O', x: cx + R, y: cy });
    bond(ctx, c, pos[1], pos[0], 2);
    bond(ctx, c, pos[1], pos[2], 2);
  } else if (key === 'salt') {
    pos.push({ sym: 'Na', x: cx - R, y: cy }, { sym: 'Cl', x: cx + R, y: cy });
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.85);
    ctx.lineWidth = 3;
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.moveTo(pos[0].x + 22, pos[0].y);
    ctx.lineTo(pos[1].x - 22, pos[1].y);
    ctx.stroke();
    ctx.restore();
  } else if (key === 'methane') {
    pos.push({ sym: 'C', x: cx, y: cy - 4 });
    for (let i = 0; i < 4; i++) {
      const th = -Math.PI / 2 + (i * Math.PI) / 2 + 0.5;
      pos.push({ sym: 'H', x: cx + Math.cos(th) * (R + 4), y: cy - 4 + Math.sin(th) * (R + 4) });
    }
    for (let i = 1; i < 5; i++) bond(ctx, c, pos[0], pos[i], 1);
  } else {
    // Bent, 104 degrees, and spread far enough that no mass badge lands on a tile.
    pos.push({ sym: 'O', x: cx, y: cy - 34 });
    pos.push({ sym: 'H', x: cx - 36, y: cy + 30 });
    pos.push({ sym: 'H', x: cx + 36, y: cy + 30 });
    bond(ctx, c, pos[0], pos[1], 1);
    bond(ctx, c, pos[0], pos[2], 1);
  }
  for (const at of pos) {
    drawTile(ctx, c, at.sym, at.x, at.y + bob, {
      r: 17, mass: o.equal ? 1 : MASS[at.sym], alpha: o.alpha ?? 1,
    });
  }
}

/**
 * A big molecule as one stack of tiles per element, with a count chip: 24
 * tiles at readable size is a smear, so the count is the drawing.
 * o.cols: how many columns to spread over. Returns the width used.
 */
export function drawStacks(ctx, c, key, x, y, o = {}) {
  const rows = Object.entries(MOLS[key].atoms);
  const colW = o.colW ?? 80;
  const rise = o.rise ?? 1;
  rows.forEach(([sym, count], i) => {
    const rx = x + i * colW;
    const jitter = Math.sin((o.t ?? 0) * 2 + i * 1.7) * 1.2;
    for (let k = 0; k < Math.min(count, 6); k++) {
      const col = k % 2, row = (k / 2) | 0;
      const tx = rx - 20 + col * 30;
      const ty = y - 14 - row * 30 * rise + jitter;
      drawTile(ctx, c, sym, tx, ty, {
        r: 12, showMass: false, alpha: (o.alpha ?? 1) * Math.min(1, (o.pop ?? 1)),
      });
    }
    pill(ctx, c, `x ${count}`, rx, y + 30, {
      bg: mix(c.bgDeep, tileCol(c, sym), 0.28), ink: c.label, size: 14,
    });
  });
  return rows.length * colW;
}

// -- The running sum strip --------------------------------------------------------

/**
 * The addends of one molecule, as chips. Four atoms or fewer are listed one by
 * one, exactly as the slide writes them ("1 + 1 + 16"); anything bigger is
 * counted ("6 x 12"), because 24 chips cannot be read across a bench.
 * Returns the list and whether the counted form was used.
 */
export function addendsOf(key, equal = false) {
  const atoms = Object.entries(MOLS[key].atoms);
  const total = atoms.reduce((s, [, n]) => s + n, 0);
  if (total <= 4) {
    const out = [];
    for (const [sym, n] of atoms) for (let i = 0; i < n; i++) out.push({ sym, label: String(equal ? 1 : MASS[sym]) });
    return { list: out, counted: false };
  }
  return {
    list: atoms.map(([sym, n]) => ({ sym, label: `${n} x ${equal ? 1 : MASS[sym]}` })),
    counted: true,
  };
}

/**
 * The addition being read out, one chip per addend chained by measured width so
 * nothing can overlap. Returns the width used, so a caller can centre it.
 * o.shown limits how many addends have landed (0..total).
 */
export function drawSumStrip(ctx, c, key, o = {}) {
  const { list, counted } = addendsOf(key, o.equal);
  const shown = Math.max(0, Math.min(list.length, o.shown ?? list.length));
  const size = 14;
  const w = sumStripWidth(ctx, c, key, shown, o);
  let px = (o.x ?? L.sumX) - w / 2;
  const y = o.y ?? L.sumY;
  for (let i = 0; i < shown; i++) {
    const ad = list[i];
    const pop = o.slotPop ? o.slotPop(i) : null;
    px += pill(ctx, c, ad.label, px, y, {
      bg: mix(c.bgDeep, tileCol(c, ad.sym), 0.3), ink: c.label, size, align: 'left', ...(pop ?? {}),
    }).w + 5;
    if (i < shown - 1) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, size);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', px + 7, y + 1);
      px += 16;
    }
  }
  if (shown < list.length) return w;
  const cx = o.x ?? L.sumX;
  if (counted) {
    // The counted form is too wide for one line: the total goes underneath,
    // centred, with its own equals sign.
    const ry = y + 34;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 17);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('=', cx - 60, ry + 1);
    pill(ctx, c, grams(molarMass(key, o.equal)), cx + 12, ry, {
      bg: c.good, size: 17, display: true, ...(o.resultPop ?? {}),
    });
    return w;
  }
  // The plain form runs left to right, and the total lands at the end of the
  // chain - not back at the centre, where it would sit on the addends.
  px += 10;
  pill(ctx, c, grams(molarMass(key, o.equal)), px, y, {
    bg: c.good, size: 17, display: true, align: 'left', ...(o.resultPop ?? {}),
  });
  return w;
}

/** The width drawSumStrip will use, measured the same way (for centring). */
export function sumStripWidth(ctx, c, key, shown, o = {}) {
  const { list, counted } = addendsOf(key, o.equal);
  const k = Math.max(0, Math.min(list.length, shown));
  const size = 14;
  ctx.save();
  ctx.font = font(c, 800, size);
  let w = 0;
  for (let i = 0; i < k; i++) {
    w += ctx.measureText(list[i].label).width + 24 + 5;
    if (i < k - 1) w += 16;
  }
  // The counted form puts its total on the line BELOW, so the total is not part
  // of the addends' width; adding it in pushed the strip off the card.
  if (k >= list.length && !counted) {
    ctx.font = font(c, 800, 17, true);
    w += 18 + ctx.measureText(grams(molarMass(key, o.equal))).width + 24;
  }
  ctx.restore();
  return w;
}

// -- Cards ------------------------------------------------------------------------

/** The wall card the molecule is drawn on: the same panel, at L's size. */
export function drawWallCard(ctx, c, o = {}) {
  drawCard(ctx, c, o.x ?? L.cardX, o.y ?? L.cardY, o.w ?? L.cardW, o.h ?? L.cardH, o.alpha ?? 1);
}

/** A bench card with a chip title at its top-left. */
export function drawBenchCard(ctx, c, x, y, w, h, title, o = {}) {
  drawCard(ctx, c, x, y, w, h, o.alpha ?? 1);
  if (title) pill(ctx, c, title, x + 16, y + 2, { bg: o.titleBg ?? c.accent, size: 14, align: 'left' });
  return { x, y, w, h };
}

/**
 * Card A: the molar mass, big. The number pops by font size (never by a
 * transform, so the check can still read it), and a number that changes only
 * on an event, never every frame.
 */
export function drawMassCard(ctx, c, key, o = {}) {
  const { rx, rw, aY, aH } = L;
  drawBenchCard(ctx, c, rx, aY, rw, aH, o.equal ? 'molar mass, his world' : 'molar mass');
  const m = molarMass(key, o.equal);
  const pop = o.pop ?? 0;
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, Math.round(42 * (1 + pop * 0.1)), true);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(m), rx + 20, aY + aH / 2 + 10);
  const wNum = ctx.measureText(String(m)).width;
  pill(ctx, c, 'g per mole', rx + 32 + wNum, aY + aH / 2 + 10, { bg: c.labelMuted, size: 14, align: 'left' });
  return m;
}

/**
 * Ajji's balance, standing on the bench with whatever is on its pan. The load
 * is drawn BEFORE the balance so the pan and its LCD sit in front of it, the
 * way a real jar on a real pan is half hidden by the scale's own body.
 */
export function drawScale(ctx, c, o = {}) {
  const { balX, balY, balS } = L;
  if (o.key) drawLoad(ctx, c, o.key, balX, balY - 2, { fill: o.fill ?? 1, t: o.t });
  return drawBalance(ctx, c, balX, balY, o.grams ?? 0, { s: balS, pop: o.pop ?? 0 });
}

/**
 * Card B: the count readout. The number is held (never redrawn every frame)
 * and the full Avogadro figure sits under it, because that is the thing the
 * Lens calls imaginary.
 */
export function drawCountCard(ctx, c, o = {}) {
  const { rx, rw, bY, bH } = L;
  drawBenchCard(ctx, c, rx, bY, rw, bH, o.title ?? 'the count (imaginary)');
  const pop = o.pop ?? 0;
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, Math.round(40 * (1 + pop * 0.1)), true);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.count ?? '0.00', rx + 20, bY + 44);
  const wNum = ctx.measureText(o.count ?? '0.00').width;
  pill(ctx, c, 'mol', rx + 32 + wNum, bY + 44, { bg: o.countBg ?? c.warning, size: 15, align: 'left' });
  if (o.sub) pill(ctx, c, o.sub, rx + rw / 2, bY + 82, { bg: o.subBg ?? c.labelMuted, size: 15 });
  if (o.big !== false) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('602 200 000 000 000 000 000 000', rx + rw / 2, bY + 116);
  }
  return { w: rw };
}

/** Card C: a log of what has been weighed, one row per run. */
export function drawLogCard(ctx, c, o = {}) {
  const { rx, rw, cY, cH } = L;
  drawBenchCard(ctx, c, rx, cY, rw, cH, o.title ?? 'your weighings');
  const rows = o.rows ?? [];
  if (!rows.length) {
    pill(ctx, c, o.empty ?? 'nothing weighed yet', rx + rw / 2, cY + cH - 30, { bg: c.labelMuted, size: 14 });
    return;
  }
  let y = cY + 40;
  for (const r of rows.slice(-4)) {
    if (r.dot) {
      ctx.beginPath();
      ctx.arc(rx + 26, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = r.dot;
      ctx.fill();
    }
    ctx.fillStyle = c.label;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.formula ?? r.name, rx + 40, y);
    pill(ctx, c, r.reading, rx + rw - 18, y, { bg: r.bg ?? c.s1, size: 14, align: 'right' });
    y += 32;
  }
}

/** Greedy word wrap, for the one place a short line of prose is allowed. */
export function wrapText(ctx, text, x, y, maxW, lh) {
  const words = String(text).split(' ');
  let line = '', yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

// -- The balance and its load ------------------------------------------------------

/** A glass of water, a jar of gas, or a heap of a solid, standing on the pan. */
export function drawLoad(ctx, c, key, x, panY, o = {}) {
  const fill = Math.max(0.08, Math.min(1, o.fill ?? 1));
  if (key === 'water' || key === 'co2' || key === 'methane') {
    const box = jarBox(x, panY, 66, 78);
    if (key === 'water') {
      const top = box.y1 - 6 - (box.y1 - box.y0 - 14) * fill;
      rr(ctx, box.x0 + 5, top, box.x1 - box.x0 - 10, box.y1 - top - 5, 6);
      ctx.fillStyle = mix(c.bgSurface, c.water, 0.55);
      ctx.fill();
      ellipse(ctx, x, top, 28, 5);
      ctx.fillStyle = lighten(c.water, 0.25);
      ctx.fill();
    } else {
      const col = key === 'co2' ? c.s5 : c.flame;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + (o.t ?? 0) * 0.5;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 15, box.y0 + 26 + Math.sin(a * 1.4) * 14, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
      }
    }
    drawJar(ctx, c, box, 0, {});
    return;
  }
  // A solid: a dish of grains, heaped, with the substance's own name on it.
  const col = key === 'salt' ? lighten(c.glass, 0.4) : key === 'urea' ? c.s5 : c.s2;
  const dish = mix(c.labelMuted, c.bgSurface, 0.45);
  ellipse(ctx, x, panY - 1, 38, 8);
  ctx.fillStyle = darken(dish, 0.35);
  ctx.fill();
  ellipse(ctx, x, panY - 5, 38, 8);
  ctx.fillStyle = dish;
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const gx = x + Math.cos(a) * 20;
    const gy = panY - 18 - Math.sin(a) * 8 + (i % 2) * 3;
    ctx.beginPath();
    ctx.arc(gx, gy + 2.5, 5, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gx, gy, 5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, gx - 1.6, gy - 1.8, 1.8, 1.1, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
}

/** A right-pointing arrow drawn as strokes (an arrow glyph is not in the font). */
export function drawArrow(ctx, c, x0, x1, y, col, w = 4) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1 - 11, y);
  ctx.moveTo(x1 - 20, y - 8);
  ctx.lineTo(x1 - 10, y);
  ctx.lineTo(x1 - 20, y + 8);
  ctx.stroke();
  ctx.restore();
}

/** A big plus sign drawn as strokes, between two weighed amounts. */
export function drawPlus(ctx, c, x, y, col, w = 4) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y);
  ctx.moveTo(x, y - 9); ctx.lineTo(x, y + 9);
  ctx.stroke();
  ctx.restore();
}

/** A one-litre jug of water: 1000 g, which is the last beat's number. */
export function drawJug(ctx, c, x, baseY, h = 150) {
  const w = h * 0.62;
  const top = baseY - h;
  const body = { x0: x - w / 2, x1: x + w / 2, y0: top, y1: baseY };
  ctx.save();
  // handle
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x + w / 2 + 12, top + h * 0.42, h * 0.2, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  // water
  rr(ctx, body.x0 + 6, top + 14, w - 12, h - 20, 10);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.5);
  ctx.fill();
  ellipse(ctx, x, top + 14, (w - 12) / 2, 5);
  ctx.fillStyle = lighten(c.water, 0.25);
  ctx.fill();
  // glass
  rr(ctx, body.x0, body.y0, w, h, 10);
  ctx.fillStyle = alpha(c.glass, 0.12);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(body.x0 + 10, top + 26);
  ctx.lineTo(body.x0 + 10, baseY - 16);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.8);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  return { x, top, w, h };
}

/** Tick and cross inside a disc, drawn as strokes (no glyph font needed). */
export function drawMark(ctx, c, x, y, kind, col, s = 1) {
  ctx.beginPath();
  ctx.arc(x, y, 15 * s, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3.4 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (kind === 'tick') {
    ctx.moveTo(x - 6.5 * s, y + 0.5 * s);
    ctx.lineTo(x - 1.5 * s, y + 5.5 * s);
    ctx.lineTo(x + 7 * s, y - 5.5 * s);
  } else {
    ctx.moveTo(x - 5.5 * s, y - 5.5 * s);
    ctx.lineTo(x + 5.5 * s, y + 5.5 * s);
    ctx.moveTo(x + 5.5 * s, y - 5.5 * s);
    ctx.lineTo(x - 5.5 * s, y + 5.5 * s);
  }
  ctx.stroke();
}

// -- The model every scene drives -----------------------------------------------------

export const BUILD_S = 1.5;    // the tiles landing one by one
export const POUR_S = 1.0;     // the load tipping onto the pan
export const PLACE_S = 0.6;    // the load set down before the balance takes up
export const EASE_S = 1.4;     // the reading climbing to the target
export const COUNT_S = 2.8;    // the imaginary count spinning up

/**
 * MolarRig - the weighing. Phases run idle -> build -> pour -> ease -> count
 * -> idle; a scene only has to name the molecule and, for the "9 g" beat, the
 * mass. The count is the lesson's own joke: a real balance reading beside a
 * count nobody could actually make.
 */
export class MolarRig {
  constructor() {
    this.key = 'water';
    this.equal = false;
    this.phase = 'idle';
    this.t = 0;
    this.addends = 0;
    this.grams = 0;
    this.gramsTo = 0;
    this.moles = 0;
    this.molesTo = 0;
    this.filled = 0;
    this.shown = 0;          // the count, held so its text only changes on a step
    this.log = [];
    this.age = -1;           // seconds since the last count landed, -1 for never
  }

  /** A fresh mount: nothing weighed, nothing on the pan. */
  reset(key = 'water', equal = false) {
    this.key = key;
    this.equal = equal;
    this.phase = 'idle';
    this.t = 0;
    this.addends = 0;
    this.grams = 0;
    this.gramsTo = 0;
    this.moles = 0;
    this.molesTo = 0;
    this.filled = 0;
    this.shown = 0;
    this.log = [];
    this.age = -1;
  }

  /**
   * A stage change. The day's weighings survive it - the log IS the record the
   * learner is building across the beats - but the pan and the running
   * sequence start over.
   */
  restage(key = this.key, equal = this.equal) {
    this.key = key;
    this.equal = equal;
    this.phase = 'idle';
    this.t = 0;
    this.addends = 0;
    this.grams = 0;
    this.gramsTo = 0;
    this.moles = 0;
    this.molesTo = 0;
    this.filled = 0;
    this.shown = 0;
    this.age = -1;
  }

  get busy() { return this.phase !== 'idle'; }
  get mass() { return molarMass(this.key, this.equal); }
  /** How many chips the sum strip shows: one per atom, or one per element. */
  get addendTotal() { return addendsOf(this.key, this.equal).list.length; }

  /** Build the tiles, tip the load on, let the balance climb, then count. */
  run(key = this.key) {
    this.key = key;
    this.phase = 'build';
    this.t = 0;
    this.age = -1;
    this.addends = 0;
    this.grams = 0;
    this.moles = 0;
    this.molesTo = 0;
    this.filled = 0;
    this.shown = 0;
  }

  /** Put a chosen mass straight on the pan (the "9 g of water" beat). */
  weighGrams(g) {
    this.gramsTo = g;
    this.molesTo = g / this.mass;
    this.phase = 'place';
    this.t = 0;
    this.age = -1;
  }

  step(d) {
    this.t += d;
    const n = this.addendTotal;
    if (this.phase === 'build') {
      this.addends = Math.min(n, Math.ceil((this.t / BUILD_S) * n));
      if (this.t >= BUILD_S) { this.addends = n; this.phase = 'pour'; this.t = 0; }
    } else if (this.phase === 'pour') {
      this.filled = Math.min(1, this.t / POUR_S);
      if (this.t >= POUR_S) { this.phase = 'ease'; this.t = 0; this.gramsTo = this.mass; this.molesTo = 1; }
    } else if (this.phase === 'place') {
      this.filled = Math.min(1, this.t / PLACE_S);
      if (this.t >= PLACE_S) { this.filled = 1; this.phase = 'ease'; this.t = 0; }
    } else if (this.phase === 'ease') {
      const u = Math.min(1, this.t / EASE_S);
      this.grams = this.gramsTo * (1 - (1 - u) ** 3);
      this.filled = 1;
      if (u >= 1) { this.grams = this.gramsTo; this.phase = 'count'; this.t = 0; this.age = 0; }
    } else if (this.phase === 'count') {
      const u = Math.min(1, this.t / COUNT_S);
      // The count is imaginary, so it lands in jumps, not smoothly.
      const m = this.molesTo * (u >= 1 ? 1 : Math.floor(u * 8) / 8);
      if (m !== this.shown) { this.shown = m; this.moles = m; }
      if (u >= 1) {
        this.moles = this.molesTo;
        this.shown = this.molesTo;
        this.phase = 'idle';
        this.log.push({ key: this.key, grams: this.grams, moles: this.moles, equal: this.equal });
        this.age = this.t;
      }
    }
    if (this.age >= 0) this.age += d;
  }
}
