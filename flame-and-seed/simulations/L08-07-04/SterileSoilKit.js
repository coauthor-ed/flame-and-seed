/**
 * SterileSoilKit - the family kit for L08-07-04, "The bacteria inside you"
 * (Book VIII.7 L04, endosymbiosis). One file holds all three scenes: the
 * examine-and-compare bench, the labelled replay of the deal, and the two
 * sterile organisms the what-if runs side by side. Not a scene: no class
 * extends a simulation here.
 *
 * THE MODEL. A mitochondrion and a chloroplast are drawn as what they are: a
 * bacterium that was swallowed and kept. Each has two membranes (the inner one
 * the bacterium brought, the outer one the host's wall), its own small loop of
 * DNA, ribosomes, and it splits in two like a bacterium. A free-living
 * bacterium is drawn beside them from MacrophageKit (L05-03-01), the same
 * character the macrophage lesson used, so the world is one world.
 *
 * NUMBERS (the slides give two of them; the rest are the scene's own):
 *   mitochondria drawn 100000x life, as the Lens card of s03 promises
 *   a real mitochondrion about 1 um long, a bacterium about 1.4 um, so the
 *      bacterium beside it is drawn the SAME size, not smaller
 *   a real chloroplast about 5 um across
 *   37 genes left on a person's mitochondrial loop, the "few dozen" of s04
 *   30 coins a glucose with oxygen, 2 without (the course's own figures,
 *      L05-08-03), so the deepest cut costs 28 coins a glucose
 *   Margulis argued it in 1967 (s04)
 *   the tree of bacterial families: two of them are named, by what you can SEE
 *      (purple bacteria, blue-green bacteria) because the lesson has not yet
 *      introduced the taxonomic names
 * Colours are theme tokens only. No scene class export.
 */
import {
  W, H, font, mix, alpha, darken, lighten, rr, ellipse, blob, pill, leader, popAt, outBack,
  drawCard, drawWall, drawShelf, drawSunbeam, mulberry32, sparkle, stadium, drawFlame,
} from '../shared/StoryKit.js';
import { drawCoin, drawGlucose, drawATP } from '../shared/WaterKit.js';
import { drawBacterium, bactCol, cytoCol, cytoHi, drawCellFace } from '../L05-03-01/MacrophageKit.js';
import { drawField, drawBench } from '../L08-01-03/MitosisKit.js';

const TAU = Math.PI * 2;

// Glyphs as escapes, never as raw characters.
export const TIMES = String.fromCharCode(215);    // multiplication sign

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, u) => a + (b - a) * u;

// -- Numbers --------------------------------------------------------------------

/** The genes a person's mitochondrion kept on its own loop (s04's "few dozen"). */
export const GENES_KEPT = 37;
export const GENES_TOTAL = 1100;                 // what the free bacterium brought

/** Coins a glucose, the course's own figures from L05-08-03. */
export const COINS_AIR = 30;
export const COINS_NO_AIR = 2;

export const MARGULIS_YEAR = 1967;
export const BIL_YEARS = 2;                      // billion, as the slides say

// -- Palette on theme tokens -----------------------------------------------------

export const guestCol = (c) => c.s3;                                   // the bacterium's own colour
export const hostCol = (c) => mix(c.bgSurface, c.s5, 0.52);             // the host cell
export const hostHi = (c) => lighten(hostCol(c), 0.34);
export const hostWallCol = (c) => c.s5;                                // the host's wall, the outer membrane
export const dnaCol = (c) => c.s2;
export const riboCol = (c) => c.s4;
export const chloroCol = (c) => c.mold;

// -- The four testable features ---------------------------------------------------

/**
 * The features s01 and s02 list, in the order the slides give them. `pin` is
 * where the numbered pin sits, OUTSIDE the mitochondrion, as fractions of its
 * radius, so a pin never covers the part it names; `at` is the part itself.
 * `bact` is the matching spot on the free bacterium beside it.
 */
export const FEATURES = [
  {
    id: 'mem', name: 'two membranes', short: 'two membranes', pin: [-1.22, -0.86], at: [-0.72, -0.52],
    bact: [-0.92, -0.30],
  },
  {
    id: 'dna', name: 'its own DNA loop', short: 'own DNA loop', pin: [-0.18, 1.24], at: [0.02, 0.16],
    bact: [-0.44, 0.40],
  },
  {
    id: 'ribo', name: 'ribosomes like a bacterium\'s', short: 'bacterial ribosomes', pin: [1.24, 0.74], at: [0.70, 0.30],
    bact: [0.86, 0.26],
  },
  {
    id: 'split', name: 'splits in two, alone', short: 'splits in two', pin: [0.74, -1.22], at: [0.86, -0.14],
    bact: [0.30, -0.62],
  },
];
export const featureById = (id) => FEATURES.find((f) => f.id === id) || FEATURES[0];

/** Where a pin sits for the mitochondrion, in design coordinates. */
export function pinPoint(x, y, r, id) {
  const f = featureById(id);
  return { x: x + f.pin[0] * r, y: y + f.pin[1] * r * 0.62 };
}
/** The part a pin names, on the mitochondrion, in design coordinates. */
export function partPoint(x, y, r, id) {
  const f = featureById(id);
  return { x: x + f.at[0] * r, y: y + f.at[1] * r * 0.62 };
}
/** The pin's point for the free bacterium, in design coordinates. */
export function bactPinPoint(x, y, r, id) {
  const f = featureById(id);
  return { x: x + f.bact[0] * r, y: y + f.bact[1] * r };
}

/** A numbered pin: a plate, then its number. The ink is re-set after the fill.
 *  The cushion is an ellipse, not a roundRect, so it never becomes the plate
 *  the legibility check pairs the number against. */
export function drawPin(ctx, c, x, y, n, on, t) {
  const s = 32 * (on ? 1 + 0.05 * Math.sin(t * 6) : 1);
  ellipse(ctx, x, y + 4, s * 0.56, s * 0.56);
  ctx.fillStyle = darken(c.bgDeep, 0.5);
  ctx.fill();
  rr(ctx, x - s / 2, y - s / 2, s, s, 8);
  ctx.fillStyle = on ? c.accent : mix(c.bgSurface, c.label, 0.62);
  ctx.fill();
  if (on) {
    ctx.beginPath();
    ctx.arc(x, y, s * 0.72, 0, TAU);
    ctx.strokeStyle = alpha(c.accent, 0.55);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, 16, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(n), x, y + 1);
}

/** A tick, a cross, or an empty ring: a state mark, never a word. */
export function drawMark(ctx, c, x, y, kind, r = 11) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, TAU);
  ctx.fillStyle = darken(c.bgDeep, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = kind === 'tick' ? c.good : kind === 'cross' ? c.bad : mix(c.bgSurface, c.labelMuted, 0.3);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = kind === 'todo' ? c.labelMuted : c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'tick') {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.42, y + r * 0.04);
    ctx.lineTo(x - r * 0.1, y + r * 0.36);
    ctx.lineTo(x + r * 0.46, y - r * 0.34);
    ctx.stroke();
  } else if (kind === 'cross') {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.34, y - r * 0.34);
    ctx.lineTo(x + r * 0.34, y + r * 0.34);
    ctx.moveTo(x + r * 0.34, y - r * 0.34);
    ctx.lineTo(x - r * 0.34, y + r * 0.34);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.52, 0, TAU);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

// -- The mitochondrion -----------------------------------------------------------

/**
 * A mitochondrion, drawn from the outside in. o:
 *   ang      tilt, radians
 *   split    0 whole .. 1 pulled into two
 *   hi       a feature id to light up (membranes, dna, ribo, split)
 *   dna      false hides the loop; ribo false hides the dots
 *   alpha    0..1 whole-body fade
 */
export function drawMito(ctx, c, x, y, r, t, o = {}) {
  const ang = o.ang ?? -0.18;
  const split = clamp01(o.split ?? 0);
  const ry = r * 0.62;
  const band = Math.max(7, r * 0.10);
  const gapB = Math.max(4, r * 0.055);
  const irx = r - band - gapB;
  const iry = ry - (band + gapB) * 0.72;
  const mrx = irx - band;
  const mry = iry - band * 0.72;
  const hi = o.hi ?? null;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y);
  ctx.rotate(ang);
  const lobes = [
    { dx: -split * r * 0.42, k: 1 - split * 0.30, ph: 0 },
    { dx: split * r * 0.42, k: 1 - split * 0.30, ph: 1.9 },
  ];
  for (const L of lobes) {
    const rx = r * L.k, sry = ry * L.k, ir = irx * L.k, isy = iry * L.k;
    // 1. the cushion under the whole body
    ellipse(ctx, L.dx + 2, 6, rx + 4, sry + 4);
    ctx.fillStyle = darken(hostWallCol(c), 0.55);
    ctx.fill();
    // 2. the outer membrane as a solid band
    ellipse(ctx, L.dx, 0, rx, sry);
    ctx.fillStyle = hi === 'mem' ? lighten(hostWallCol(c), 0.3) : hostWallCol(c);
    ctx.fill();
    // 3. the gap between the two membranes
    ellipse(ctx, L.dx, 0, ir, isy);
    ctx.fillStyle = mix(c.bgDeep, hostWallCol(c), 0.3);
    ctx.fill();
    // 4. the matrix
    ellipse(ctx, L.dx, 0, mrx * L.k, mry * L.k);
    ctx.fillStyle = mix(c.bgSurface, c.warning, 0.27);
    ctx.fill();
    // 5. the cristae: folds of the inner membrane reaching into the matrix
    const foldCol = hi === 'mem' ? lighten(c.warning, 0.4) : mix(c.warning, c.bgDeep, 0.22);
    for (let i = 0; i < 6; i++) {
      const a = -0.5 + i * 0.44 + Math.sin(t * 0.6 + i + L.ph) * 0.025;
      const ca = Math.cos(a), sa = Math.sin(a);
      const bx = ca * ir, by = sa * isy;
      const tipx = ca * (ir - band * 1.5), tipy = sa * (isy - band * 1.2);
      const tx = -sa, ty = ca;
      const w = band * 0.62;
      ctx.beginPath();
      ctx.moveTo(L.dx + bx + tx * w, by + ty * w);
      ctx.quadraticCurveTo(L.dx + (bx + tipx) / 2 + tx * w * 1.25, (by + tipy) / 2 + ty * w * 1.25,
        L.dx + tipx, tipy);
      ctx.quadraticCurveTo(L.dx + (bx + tipx) / 2 - tx * w * 1.25, (by + tipy) / 2 - ty * w * 1.25,
        L.dx + bx - tx * w, by - ty * w);
      ctx.quadraticCurveTo(L.dx + ca * (ir - band * 0.4), sa * (isy - band * 0.4),
        L.dx + bx + tx * w, by + ty * w);
      ctx.closePath();
      ctx.fillStyle = darken(foldCol, 0.3);
      ctx.fill();
      ctx.fillStyle = foldCol;
      ctx.fill();
    }
    // 6. the inner membrane, the bacterium's own
    ellipse(ctx, L.dx, 0, ir, isy);
    ctx.strokeStyle = hi === 'mem' ? lighten(guestCol(c), 0.6) : guestCol(c);
    ctx.lineWidth = Math.max(5, band * 0.7);
    ctx.stroke();
    // 7. the outer membrane, the host's
    ellipse(ctx, L.dx, 0, rx, sry);
    ctx.strokeStyle = hi === 'mem' ? lighten(hostWallCol(c), 0.55) : darken(hostWallCol(c), 0.1);
    ctx.lineWidth = band;
    ctx.stroke();
    // 8. one lighter highlight, a crescent on the lit edge
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(L.dx, 0, rx - band * 0.35, sry - band * 0.35, 0, Math.PI * 1.06, Math.PI * 1.62);
    ctx.strokeStyle = alpha(lighten(hostWallCol(c), 0.55), 0.6);
    ctx.lineWidth = Math.max(2.5, band * 0.34);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
    if (o.ribo !== false) {
      const dots = hi === 'ribo' ? 1 : 0.7;
      const dr = Math.max(1.8, ir * 0.045);
      for (let i = 0; i < 9; i++) {
        const a = -2.6 + i * 0.62;
        const px = L.dx + Math.cos(a) * ir, py = Math.sin(a) * isy;
        ctx.beginPath();
        ctx.arc(px, py + dr * 0.5, dr, 0, TAU);
        ctx.fillStyle = darken(riboCol(c), 0.45);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, dr, 0, TAU);
        ctx.fillStyle = alpha(riboCol(c), dots);
        ctx.fill();
      }
    }
  }
  // its own small loop of DNA
  if (o.dna !== false) {
    const where = split < 0.3 ? [{ dx: 0 }] : lobes;
    for (const L of where) {
      const lx = L.dx || 0;
      const lr = Math.max(7, r * 0.15);
      ctx.beginPath();
      ellipse(ctx, lx + 2, 3, lr, lr * 0.8);
      ctx.fillStyle = darken(dnaCol(c), 0.4);
      ctx.fill();
      ctx.beginPath();
      ellipse(ctx, lx, 0, lr, lr * 0.8);
      ctx.strokeStyle = hi === 'dna' ? lighten(dnaCol(c), 0.5) : dnaCol(c);
      ctx.lineWidth = hi === 'dna' ? 4 : 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(lx - lr * 0.6, 0);
      ctx.quadraticCurveTo(lx, -lr * 0.55, lx + lr * 0.6, 0);
      ctx.quadraticCurveTo(lx, lr * 0.55, lx - lr * 0.6, 0);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// -- The chloroplast ---------------------------------------------------------------

/**
 * A chloroplast: the same two membranes, stacks of flat discs instead of folds,
 * and its own small loop. o: { ang, hi, alpha }.
 */
export function drawChloro(ctx, c, x, y, r, t, o = {}) {
  const ang = o.ang ?? 0.14;
  const ry = r * 0.78;
  const band = Math.max(7, r * 0.09);
  const gapB = Math.max(4, r * 0.05);
  const irx = r - band - gapB;
  const iry = ry - (band + gapB) * 0.8;
  const hi = o.hi ?? null;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y);
  ctx.rotate(ang);
  ellipse(ctx, 2, 5, r + 3, ry + 3);
  ctx.fillStyle = darken(hostWallCol(c), 0.45);
  ctx.fill();
  ellipse(ctx, 0, 0, r, ry);
  ctx.fillStyle = hostWallCol(c);
  ctx.fill();
  ellipse(ctx, 0, 0, irx, iry);
  ctx.fillStyle = mix(c.bgSurface, chloroCol(c), 0.34);
  ctx.fill();
  // grana: stacks of flat discs
  for (const [sx, sy, n] of [[-0.42, -0.24, 4], [0.06, 0.12, 5], [0.48, -0.30, 3], [0.34, 0.40, 4]]) {
    const gx = sx * irx, gy = sy * iry;
    const gw = irx * 0.2, gh = Math.max(2.6, iry * 0.09);
    for (let i = 0; i < n; i++) {
      const yy = gy + (i - (n - 1) / 2) * (gh * 2.4);
      ellipse(ctx, gx, yy + 2, gw, gh);
      ctx.fillStyle = darken(chloroCol(c), 0.45);
      ctx.fill();
      ellipse(ctx, gx, yy, gw, gh);
      ctx.fillStyle = hi === 'mem' ? lighten(chloroCol(c), 0.45) : chloroCol(c);
      ctx.fill();
    }
  }
  ellipse(ctx, 0, 0, irx, iry);
  ctx.strokeStyle = guestCol(c);
  ctx.lineWidth = Math.max(5, band * 0.7);
  ctx.stroke();
  ellipse(ctx, 0, 0, r, ry);
  ctx.strokeStyle = hi === 'mem' ? lighten(hostWallCol(c), 0.5) : darken(hostWallCol(c), 0.12);
  ctx.lineWidth = band;
  ctx.stroke();
  ellipse(ctx, -r * 0.34, -ry * 0.44, r * 0.3, ry * 0.16, -0.5);
  ctx.fillStyle = alpha(lighten(chloroCol(c), 0.55), 0.4);
  ctx.fill();
  // its own loop
  const lr = Math.max(6, r * 0.12);
  ctx.beginPath();
  ellipse(ctx, -irx * 0.5, iry * 0.52, lr, lr * 0.8);
  ctx.fillStyle = darken(dnaCol(c), 0.4);
  ctx.fill();
  ctx.beginPath();
  ellipse(ctx, -irx * 0.5, iry * 0.52, lr, lr * 0.8);
  ctx.strokeStyle = hi === 'dna' ? lighten(dnaCol(c), 0.5) : dnaCol(c);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  void t;
}

// -- The free bacterium, for comparison ---------------------------------------------

/**
 * The free-living bacterium beside it, with the comparison marks laid on it:
 * one wall, its own loop, dots of its own. Reuses the V.3 character so the two
 * lessons share one bacterium. o: { hi, face, ang }.
 */
export function drawGuestBacterium(ctx, c, x, y, r, t, o = {}) {
  const hi = o.hi ?? null;
  drawBacterium(ctx, c, x, y, r, t, { face: o.face ?? 'calm', ang: o.ang ?? 0.5, ph: o.ph ?? 0.4 });
  // its own loop, low and left, clear of the face
  const lx = x - r * 0.42, ly = y + r * 0.34, lr = Math.max(5, r * 0.28);
  ctx.beginPath();
  ellipse(ctx, lx, ly, lr, lr * 0.72);
  ctx.strokeStyle = hi === 'dna' ? lighten(dnaCol(c), 0.5) : dnaCol(c);
  ctx.lineWidth = hi === 'dna' ? 3.5 : 2.5;
  ctx.stroke();
  // its own dots
  for (let i = 0; i < 5; i++) {
    const a = -2.3 + i * 0.66;
    const px = x + Math.cos(a) * r * 0.9, py = y + Math.sin(a) * r * 0.62;
    ctx.beginPath();
    ctx.arc(px, py, 2.6, 0, TAU);
    ctx.fillStyle = alpha(riboCol(c), hi === 'ribo' ? 0.95 : 0.62);
    ctx.fill();
  }
  if (hi === 'mem') {
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.24, r * 0.92, 0.5, 0, TAU);
    ctx.strokeStyle = alpha(c.accent, 0.85);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

// -- Host cell, nucleus, plant cell ---------------------------------------------------

/** The large cell that swallowed the bacterium. o: { alpha, face, faceAt, bits } */
export function drawHost(ctx, c, x, y, rx, ry, t, o = {}) {
  const wob = 0.03 + 0.012 * Math.sin(t * 1.5);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  blob(ctx, x + 2, y + 6, rx, ry, 9, wob, t * 0.35);
  ctx.fillStyle = darken(hostCol(c), 0.4);
  ctx.fill();
  blob(ctx, x, y, rx, ry, 9, wob, t * 0.35);
  ctx.fillStyle = hostCol(c);
  ctx.fill();
  blob(ctx, x, y, rx - 7, ry - 7, 9, wob, t * 0.35);
  ctx.fillStyle = mix(hostCol(c), hostHi(c), 0.5);
  ctx.fill();
  if (o.bits !== false) {
    // a few free ribosomes and one spare bubble, so the inside is not flat
    for (const [bx, by, br] of [[-0.5, 0.3, 9], [0.62, 0.1, 7], [-0.1, 0.66, 8], [0.36, 0.56, 6]]) {
      ellipse(ctx, x + bx * rx, y + by * ry, br, br * 0.62, 0.6);
      ctx.fillStyle = alpha(riboCol(c), 0.6);
      ctx.fill();
    }
    ellipse(ctx, x - 0.34 * rx, y + 0.3 * ry, 20, 17);
    ctx.fillStyle = alpha(mix(c.bgDeep, c.glass, 0.35), 0.7);
    ctx.fill();
    ctx.beginPath();
    ellipse(ctx, x - 0.34 * rx, y + 0.3 * ry, 20, 17);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.3), 0.5);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
  ellipse(ctx, x - rx * 0.36, y - ry * 0.46, rx * 0.3, ry * 0.16, -0.5);
  ctx.fillStyle = alpha(hostHi(c), 0.45);
  ctx.fill();
  if (o.face) {
    const fa = o.faceAt ?? { x: x - rx * 0.34, y: y - ry * 0.5 };
    drawCellFace(ctx, c, fa.x, fa.y, o.faceScale ?? Math.min(rx, ry) * 0.4, o.face, t);
  }
}

/** The nucleus, with pores on its envelope. */
export function drawNucleus(ctx, c, x, y, r, t, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x + 2, y + 4, r, 0, TAU);
  ctx.fillStyle = darken(c.s5, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.62);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r - 6, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.34);
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = alpha(lighten(c.s5, 0.6), 0.4);
  ctx.fill();
  ctx.strokeStyle = alpha(darken(c.s5, 0.2), 0.8);
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + t * 0.06;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3), 2.4, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

/** A plant cell: a thick wall, a big vacuole, and a chloroplast inside. */
export function drawPlantCell(ctx, c, x, y, w, h, t, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x + 4, y + 6, w + 8, h + 8, 30);
  ctx.fillStyle = darken(c.s3, 0.6);
  ctx.fill();
  rr(ctx, x, y, w, h, 30);
  ctx.fillStyle = mix(c.s3, c.bgDeep, 0.3);
  ctx.fill();                                        // the thick wall
  rr(ctx, x + 12, y + 12, w - 24, h - 24, 22);
  ctx.fillStyle = mix(c.bgSurface, c.s7, 0.3);
  ctx.fill();                                        // the cytoplasm
  ctx.restore();
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 26);
  ctx.strokeStyle = alpha(lighten(c.s3, 0.4), 0.45);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // the big round vacuole, pressed to one side
  ellipse(ctx, x + w * 0.27 + 3, y + h * 0.54 + 4, w * 0.21, h * 0.32);
  ctx.fillStyle = darken(c.s7, 0.55);
  ctx.fill();
  ellipse(ctx, x + w * 0.27, y + h * 0.54, w * 0.21, h * 0.32);
  ctx.fillStyle = mix(c.bgSurface, c.s7, 0.55);
  ctx.fill();
  ellipse(ctx, x + w * 0.24, y + h * 0.48, w * 0.09, h * 0.1, -0.5);
  ctx.fillStyle = alpha(lighten(c.s7, 0.6), 0.45);
  ctx.fill();
  // a couple of free ribosomes
  for (const [bx, by] of [[0.1, 0.16], [0.46, 0.86], [0.62, 0.62]]) {
    ellipse(ctx, x + w * bx, y + h * by, 7, 4.5, 0.5);
    ctx.fillStyle = alpha(riboCol(c), 0.6);
    ctx.fill();
  }
  void t;
}

/** Sunlight on the plant cell: a warm beam and a sun. Literal light, so the
 *  one place in this kit a gradient is allowed. */
export function drawSunOn(ctx, c, x, y, t) {
  // a soft pool of light rather than a hard-edged beam
  for (let i = 4; i >= 1; i--) {
    ctx.beginPath();
    ellipse(ctx, x - 20, y + 120, 40 + i * 52, 60 + i * 74);
    ctx.fillStyle = alpha(c.warning, 0.045 * i);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, 21, 0, TAU);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 6, y - 7, 7, 0, TAU);
  ctx.fillStyle = lighten(c.warning, 0.5);
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + t * 0.35;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 25, y + Math.sin(a) * 25);
    ctx.lineTo(x + Math.cos(a) * 36, y + Math.sin(a) * 36);
    ctx.strokeStyle = alpha(c.warning, 0.75);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

// -- The tree of bacterial families --------------------------------------------------------

/**
 * Four tips, called by what you can see, because the lesson has not introduced
 * the taxonomic names. The mitochondrial tape lands in the purple line, the
 * chloroplast's in the blue-green line; the rod and spiral lines get nothing.
 * `fy` is the tip's height as a fraction of the box, so one set serves both
 * the wide tree of the observe beat and the narrow one of the explain beat.
 */
export const TIPS = [
  { id: 'purple', label: 'purple line', fy: 0.10, col: 's4' },
  { id: 'bluegreen', label: 'blue-green line', fy: 0.36, col: 's7' },
  { id: 'rod', label: 'rod line', fy: 0.64, col: 's2' },
  { id: 'spiral', label: 'spiral line', fy: 0.90, col: 's5' },
];
export const tipById = (id) => TIPS.find((tp) => tp.id === id) || TIPS[0];
/** Which family each organelle's DNA lands in. */
export const LANDS = { mito: 'purple', chloro: 'bluegreen' };

/** The tree's box: x0 the root, x1 the tips, yTop and yBase its height. */
export const TREE_BOX = { x0: 76, x1: 384, yTop: 118, yBase: 470 };

const cubic = (p0, p1, p2, p3, n) => {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, v = 1 - u;
    out.push({
      x: v * v * v * p0.x + 3 * v * v * u * p1.x + 3 * v * u * u * p2.x + u * u * u * p3.x,
      y: v * v * v * p0.y + 3 * v * v * u * p1.y + 3 * v * u * u * p2.y + u * u * u * p3.y,
    });
  }
  return out;
};

const tipY = (tp, box) => box.yTop + (box.yBase - box.yTop) * tp.fy;

/** The branch to one tip, sampled, so the tape bead rides the drawn line. */
export function branchPath(tipId, box = TREE_BOX) {
  const tp = tipById(tipId);
  const base = { x: box.x0, y: box.yBase };
  const split = { x: box.x0, y: box.yTop + (box.yBase - box.yTop) * 0.5 };
  const upper = tp.fy < 0.5;
  const node = {
    x: box.x0 + (box.x1 - box.x0) * 0.34,
    y: box.yTop + (box.yBase - box.yTop) * (upper ? 0.26 : 0.74),
  };
  const end = { x: box.x1, y: tipY(tp, box) };
  const trunk = cubic(base, { x: box.x0, y: box.yBase - 70 }, { x: box.x0, y: split.y + 50 }, split, 8);
  const limb = cubic(split, { x: box.x0 + 30, y: upper ? split.y - 40 : split.y + 40 },
    { x: node.x - 34, y: node.y }, node, 10);
  const twig = cubic(node, { x: node.x + 70, y: node.y }, { x: end.x - 70, y: end.y }, end, 12);
  return trunk.concat(limb.slice(1), twig.slice(1));
}

/** A point at fraction u along a sampled path. */
export function pathPoint(pts, u) {
  const n = pts.length - 1;
  const f = Math.max(0, Math.min(0.9999, u)) * n;
  const i = Math.floor(f);
  const k = f - i;
  const a = pts[i], b = pts[i + 1] || a;
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) };
}

/**
 * The tree, with a tape bead riding one branch. o:
 *   box, t, landed { tipId: 'mito' | 'chloro' }, running tip id, u 0..1,
 *   tipX how far right the tip discs sit past the branch end.
 */
export function drawTree(ctx, c, o = {}) {
  const box = o.box ?? TREE_BOX;
  const landed = o.landed ?? {};
  const tipX = o.tipX ?? 30;
  for (const tp of TIPS) {
    const path = branchPath(tp.id, box);
    const who = landed[tp.id];
    const hot = !!who;
    ctx.beginPath();
    path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.strokeStyle = hot ? c[tp.col] : alpha(c.labelMuted, 0.4);
    ctx.lineWidth = hot ? 4 : 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    const end = path[path.length - 1];
    const dx = end.x + tipX, dy = end.y;
    ctx.beginPath();
    ctx.arc(dx + 2, dy + 5, 24, 0, TAU);
    ctx.fillStyle = darken(c.bgDeep, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx, dy, 24, 0, TAU);
    ctx.fillStyle = hot ? c[tp.col] : mix(c.bgSurface, c.labelMuted, 0.38);
    ctx.fill();
    ellipse(ctx, dx - 8, dy - 9, 8, 4.5, -0.5);
    ctx.fillStyle = alpha(hot ? lighten(c[tp.col], 0.6) : c.labelMuted, 0.5);
    ctx.fill();
    drawBacterium(ctx, c, dx, dy, 11, o.t ?? 0, { face: hot ? 'happy' : 'calm', ang: 0.6, ph: dy * 0.01 });
    if (hot) drawMark(ctx, c, dx + 26, dy - 26, 'tick', 10);
    if (o.running === tp.id) {
      const p = pathPoint(path, o.u ?? 0);
      drawTapeBead(ctx, c, p.x, p.y, c.accent, o.t ?? 0);
    }
  }
}

/** The tape bead that rides a branch down. */
export function drawTapeBead(ctx, c, x, y, col, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  rr(ctx, -13, -9, 26, 18, 5);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, -13, -11, 26, 18, 5);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.5);
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-9 + i * 9, -11);
    ctx.lineTo(-9 + i * 9, 7);
    ctx.stroke();
  }
  ctx.restore();
  sparkle(ctx, x, y - 16 + Math.sin(t * 7) * 2, 6, alpha(c.warning, 0.8));
}

// -- The coin meter -------------------------------------------------------------------

/**
 * Coins a glucose, as a row of pips under a label. The caller holds the value
 * and changes it on an event, never per frame.
 */
export function drawCoinMeter(ctx, c, x, y, w, coins, o = {}) {
  const max = o.max ?? COINS_AIR;
  const trackY = y;
  rr(ctx, x - 4, trackY - 12, w + 8, 24, 12);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.55);
  ctx.fill();
  const n = Math.max(0, Math.min(max, Math.round(coins)));
  const pitch = (w - 12) / Math.max(1, max - 1);
  for (let i = 0; i < n; i++) {
    const px = x + 6 + i * pitch;
    ctx.beginPath();
    ctx.arc(px, trackY + 1.5, 7, 0, TAU);
    ctx.fillStyle = darken(c.warning, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, trackY, 7, 0, TAU);
    ctx.fillStyle = i % 2 ? lighten(c.warning, 0.22) : c.warning;
    ctx.fill();
  }
  return trackY;
}

// -- The two sterile organisms (VIII.7 L01 and L02) ---------------------------------------

/**
 * A moong seedling on its soil. o: { pale, cross, pods } - pale is the
 * sterile-soil moong of L01 (no rhizobia, so no nitrogen and pale leaves).
 */
export function drawMoong(ctx, c, x, y, s, t, o = {}) {
  const green = o.pale ? c.warning : c.s3;
  const podCol = o.pale ? mix(c.warning, c.bgSurface, 0.5) : c.s2;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the soil
  ellipse(ctx, x, y + 4 * s, 30 * s, 8 * s);
  ctx.fillStyle = darken(mix(c.waste, c.bgDeep, 0.5), 0.35);
  ctx.fill();
  ellipse(ctx, x, y + 2 * s, 30 * s, 8 * s);
  ctx.fillStyle = mix(c.waste, c.bgDeep, 0.5);
  ctx.fill();
  // roots
  ctx.save();
  ctx.strokeStyle = mix(green, c.bgDeep, 0.45);
  ctx.lineWidth = 2.5 * s;
  ctx.lineCap = 'round';
  for (const dx of [-7, 0, 7]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dx * 1.6, y + 10 * s, x + dx * 2, y + 17 * s);
    ctx.stroke();
  }
  ctx.restore();
  // the stem
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 2 * s, y - 22 * s, x, y - 44 * s);
  ctx.strokeStyle = mix(green, c.bgDeep, 0.2);
  ctx.lineWidth = 5.5 * s;
  ctx.stroke();
  // three leaflets a leaf
  const triptych = (bx, by, size, dir) => {
    for (let i = 0; i < 3; i++) {
      const ox = bx + dir * i * size * 0.7;
      ellipse(ctx, ox, by + Math.abs(i - 1) * size * 0.4, size * 0.55, size * 0.34, dir * 0.5);
      ctx.fillStyle = darken(green, 0.35);
      ctx.fill();
      ellipse(ctx, ox, by - 1.4 + Math.abs(i - 1) * size * 0.4, size * 0.55, size * 0.34, dir * 0.5);
      ctx.fillStyle = green;
      ctx.fill();
    }
  };
  triptych(x - 9 * s, y - 24 * s, 13 * s, -1);
  triptych(x + 9 * s, y - 36 * s, 12 * s, 1);
  // pods
  const pods = o.pods ?? (o.pale ? 1 : 3);
  for (let i = 0; i < Math.min(3, pods); i++) {
    const px = x + (i - 1) * 9 * s, py = y - 12 * s + (i % 2) * 4 * s;
    ellipse(ctx, px, py + 1.6, 3.4 * s, 8 * s, (i % 2 ? 1 : -1) * 0.16);
    ctx.fillStyle = darken(podCol, 0.4);
    ctx.fill();
    ellipse(ctx, px, py, 3.4 * s, 8 * s, (i % 2 ? 1 : -1) * 0.16);
    ctx.fillStyle = podCol;
    ctx.fill();
  }
  // the top leaf, with a face
  ellipse(ctx, x, y - 54 * s, 14 * s, 12.5 * s);
  ctx.fillStyle = darken(green, 0.35);
  ctx.fill();
  ellipse(ctx, x, y - 56 * s, 14 * s, 12.5 * s);
  ctx.fillStyle = green;
  ctx.fill();
  ellipse(ctx, x - 4.4 * s, y - 61 * s, 5 * s, 2.6 * s, -0.5);
  ctx.fillStyle = alpha(lighten(green, 0.6), 0.7);
  ctx.fill();
  const ink = darken(green, 0.72);
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = 2 * s;
  ctx.lineCap = 'round';
  if (o.cross) {
    for (const sg of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + sg * 5 * s - 3 * s, y - 58 * s - 3 * s);
      ctx.lineTo(x + sg * 5 * s + 3 * s, y - 58 * s + 3 * s);
      ctx.moveTo(x + sg * 5 * s + 3 * s, y - 58 * s - 3 * s);
      ctx.lineTo(x + sg * 5 * s - 3 * s, y - 58 * s + 3 * s);
      ctx.stroke();
    }
  } else {
    for (const sg of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + sg * 5 * s, y - 57 * s, 2.6 * s, 0, TAU);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (o.cross) ctx.arc(x, y - 50 * s, 3.4 * s, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(x, y - 49 * s, 3.8 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  void t;
}

/**
 * A person, for the sterile-gut case of L02. o: { cross, shield, faint } -
 * shield is the trained defence of L02 (a ring of the body's own defenders),
 * cross is the x-eyed face of an organism that cannot run at all.
 */
export function drawPerson(ctx, c, x, y, s, t, o = {}) {
  const skin = o.faint ? mix(c.s8, c.bgSurface, 0.45) : c.s8;
  const cloth = o.faint ? mix(c.s5, c.bgSurface, 0.55) : c.s5;
  const ink = darken(c.bgDeep, 0.15);
  const bob = Math.sin(t * 1.6) * (o.cross ? 0 : 1.2);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // legs
  ctx.strokeStyle = darken(cloth, 0.3);
  ctx.lineWidth = 6 * s;
  ctx.lineCap = 'round';
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + sg * 5 * s, y - 26 * s);
    ctx.lineTo(x + sg * 6.5 * s, y);
    ctx.stroke();
  }
  // body
  rr(ctx, x - 12 * s, y - 48 * s + bob, 24 * s, 26 * s, 10 * s);
  ctx.fillStyle = darken(cloth, 0.35);
  ctx.fill();
  rr(ctx, x - 12 * s, y - 50 * s + bob, 24 * s, 26 * s, 10 * s);
  ctx.fillStyle = cloth;
  ctx.fill();
  // arms
  ctx.strokeStyle = cloth;
  ctx.lineWidth = 5.5 * s;
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + sg * 11 * s, y - 44 * s + bob);
    ctx.quadraticCurveTo(x + sg * 19 * s, y - 34 * s, x + sg * 17 * s, y - 24 * s);
    ctx.stroke();
  }
  // head
  ctx.beginPath();
  ctx.arc(x + 1, y - 62 * s + bob + 2, 15 * s, 0, TAU);
  ctx.fillStyle = darken(skin, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 62 * s + bob, 15 * s, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();
  // hair
  ctx.beginPath();
  ctx.arc(x, y - 66 * s + bob, 15 * s, Math.PI * 1.06, Math.PI * 1.94);
  ctx.fillStyle = darken(skin, 0.62);
  ctx.fill();
  // face
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = 2.2 * s;
  ctx.lineCap = 'round';
  for (const sg of [-1, 1]) {
    const ex = x + sg * 5.4 * s, ey = y - 62 * s + bob;
    if (o.cross) {
      ctx.beginPath();
      ctx.moveTo(ex - 2.6 * s, ey - 2.6 * s);
      ctx.lineTo(ex + 2.6 * s, ey + 2.6 * s);
      ctx.moveTo(ex + 2.6 * s, ey - 2.6 * s);
      ctx.lineTo(ex - 2.6 * s, ey + 2.6 * s);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(ex, ey, 2.5 * s, 0, TAU);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (o.cross) ctx.arc(x, y - 55 * s + bob, 3.4 * s, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(x, y - 54 * s + bob, 3.6 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, x - 9 * s, y - 56 * s + bob, 3.4 * s, 2 * s, -0.3);
  ctx.fillStyle = alpha(c.s4, 0.45);
  ctx.fill();
  // the trained defence: a ring of the body's own defenders
  if (o.shield) {
    for (let i = 0; i < 9; i++) {
      const a = -2.5 + (i / 8) * 4.4;
      const px = x + Math.cos(a) * 30 * s, py = y - 34 * s + Math.sin(a) * 40 * s;
      ctx.beginPath();
      ctx.arc(px, py, 3.4 * s, 0, TAU);
      ctx.fillStyle = alpha(c.s7, 0.85);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px - 1 * s, py - 1.2 * s, 1.1 * s, 0, TAU);
      ctx.fillStyle = alpha(lighten(c.s7, 0.6), 0.9);
      ctx.fill();
    }
  }
  ctx.restore();
}

// -- The eyepiece bench, reused from the mitosis lesson ----------------------------------

export { drawField, drawBench, drawCoin, drawGlucose, drawATP, drawGlucose as glucose, drawCoin as coin };

// -- Small helpers -----------------------------------------------------------------------

/** A soft field of drifting specks, so a cell's inside is not one flat colour. */
export function drawSpecks(ctx, c, x, y, rx, ry, n, t, seed = 3) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, d = rnd();
    const px = x + Math.cos(a + t * 0.12 * (i % 2 ? 1 : -1)) * rx * d;
    const py = y + Math.sin(a + t * 0.1) * ry * d;
    ctx.beginPath();
    ctx.arc(px, py, 1.6 + rnd() * 2.2, 0, TAU);
    ctx.fillStyle = alpha(rnd() < 0.5 ? c.warning : c.labelMuted, 0.28);
    ctx.fill();
  }
}

export { clamp01, lerp };
