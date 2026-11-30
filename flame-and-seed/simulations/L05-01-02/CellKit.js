/**
 * CellKit - the Flame and Seed's L05-01-02 helper. The two microscopes drawn as
 * they were (Hooke's tube of lenses, Leeuwenhoek's single bead of glass), the
 * cork Hooke sliced, pond water and tooth scrapings, the brass Lens on a moong
 * root, a drop of Kabir's blood, the cell itself (a bubble, a bilayer, a
 * cellulose fence, rooms inside) and Kabir's jelly-plant with the damage model
 * the no-cells what-if runs.
 *
 * Not a scene: nothing exported here is a scene class. The course look (chips,
 * wall, confetti, colour maths) comes from ../shared/StoryKit.js and is
 * re-exported here, so a scene only imports from this file.
 */
import { smooth, clamp01 } from 'simulations/base/SimMotion.js';
import {
  W, H, alpha, mix, lighten, darken, rr, ellipse, font, pill, mulberry32,
} from '../shared/StoryKit.js';

export * from '../shared/StoryKit.js';

// Glyphs as code points, so every file in this folder stays pure ASCII while
// the canvas still gets the real characters (a write tool turns \u escapes into
// the glyph itself, which the folder's ASCII check then rejects).
export const G = {
  times: String.fromCharCode(215),    // multiplication sign
  tick: String.fromCharCode(10003),   // check mark
  cross: String.fromCharCode(10007),  // ballot x
  arrow: String.fromCharCode(8594),   // right arrow
  dot: String.fromCharCode(183),      // middle dot
  degree: String.fromCharCode(176),   // degree sign
};

// -- The honest sizes (millimetres) and the powers -----------------------------
// Hooke's compound scope resolved about 0.02 mm; Leeuwenhoek's best beads
// about 0.001 mm (he drew bacteria); a good modern light lens 0.0001 mm.

export const INSTRUMENTS = {
  hooke:       { name: "Hooke's tube",      short: 'hooke',       mag: 50,  res: 0.02,   col: 's5' },
  leeuwenhoek: { name: "Leeuwenhoek's bead", short: 'bead',        mag: 270, res: 0.001,  col: 's2' },
  lens:        { name: 'the brass Lens',     short: 'lens',        mag: 400, res: 0.0001, col: 's1' },
};

export const SAMPLES = {
  cork:  { name: 'cork',            short: 'cork',  size: 0.05,  sizeLabel: '0.05 mm',  kind: 'cork',  watch: 1.4 },
  pond:  { name: 'pond water',      short: 'pond',  size: 0.002, sizeLabel: '0.002 mm', kind: 'pond',  watch: 7.0 },
  teeth: { name: 'tooth scrapings', short: 'teeth', size: 0.002, sizeLabel: '0.002 mm', kind: 'teeth', watch: 6.0 },
  root:  { name: 'moong root tip',  short: 'root',  size: 0.03,  sizeLabel: '0.03 mm',  kind: 'root',  watch: 4.0 },
  blood: { name: "Kabir's blood",   short: 'blood', size: 0.008, sizeLabel: '0.008 mm', kind: 'blood', watch: 5.0 },
};

export const ORDER = ['cork', 'pond', 'teeth', 'root', 'blood'];

/** Can this lens show this sample at all? */
export function resolves(instId, sampleId) {
  return INSTRUMENTS[instId].res <= SAMPLES[sampleId].size;
}

function local(ctx, x, y, s, fn) {
  ctx.save();
  ctx.translate(x, y);
  if (s !== 1) ctx.scale(s, s);
  fn();
  ctx.restore();
}

// -- Backdrop ----------------------------------------------------------------

/** The wall and the bench the two old microscopes stand on. */
export function drawBench(ctx, c, y = 400) {
  const wall = mix(c.bgSurface, c.bgDeep, 0.35);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = alpha(c.s2, 0.06);
  for (let row = 0; row * 34 < H; row++) {
    for (let col = 0; col * 34 < W + 34; col++) {
      const x = col * 34 + (row % 2) * 17, y2 = row * 34 + 10;
      ctx.beginPath();
      ctx.moveTo(x, y2 - 5); ctx.lineTo(x + 5, y2); ctx.lineTo(x, y2 + 5); ctx.lineTo(x - 5, y2);
      ctx.closePath();
      ctx.fill();
    }
  }
  // the bench: a cushion slab, seams as strokes (a thin fillRect reads as a panel)
  const wood = darken(c.wood, 0.42);
  rr(ctx, 16, y + 5, 316, 16, 8);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fill();
  rr(ctx, 16, y, 316, 16, 8);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.fillStyle = lighten(wood, 0.3);
  ctx.fillRect(24, y + 2, 300, 3);
  ctx.strokeStyle = alpha(darken(wood, 0.5), 0.7);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const sx of [96, 188, 276]) { ctx.moveTo(sx, y + 1); ctx.lineTo(sx, y + 15); }
  ctx.stroke();
}

// -- The three instruments -----------------------------------------------------

/** Hooke's 1665 compound microscope: a long tube of lenses over a lit stage. */
export function drawHookeScope(ctx, c, x, base, t) {
  const brass = c.s2;
  const wood = darken(c.wood, 0.5);
  local(ctx, x, base, 1, () => {
    // the foot
    rr(ctx, -66, -16, 132, 20, 9);
    ctx.fillStyle = darken(wood, 0.4);
    ctx.fill();
    rr(ctx, -66, -22, 132, 20, 9);
    ctx.fillStyle = wood;
    ctx.fill();
    rr(ctx, -56, -30, 44, 10, 4);
    ctx.fillStyle = lighten(wood, 0.3);
    ctx.fill();
    // the pillar
    rr(ctx, -13, -142, 26, 124, 10);
    ctx.fillStyle = darken(brass, 0.4);
    ctx.fill();
    rr(ctx, -13, -148, 26, 124, 10);
    ctx.fillStyle = brass;
    ctx.fill();
    rr(ctx, -8, -142, 7, 108, 4);
    ctx.fillStyle = lighten(brass, 0.4);
    ctx.fill();
    // the stage: a plate on two brackets, the cork slice lying on it
    rr(ctx, -18, -84, 108, 13, 6);
    ctx.fillStyle = darken(wood, 0.35);
    ctx.fill();
    rr(ctx, -18, -90, 108, 13, 6);
    ctx.fillStyle = mix(wood, c.labelMuted, 0.3);
    ctx.fill();
    rr(ctx, 14, -90, 66, 9, 4);
    ctx.fillStyle = mix(c.wood, c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, 14, -90, 66, 4, 2);
    ctx.fillStyle = lighten(c.wood, 0.3);
    ctx.fill();
    // the body tube, leaning back over the stage
    ctx.save();
    ctx.translate(-4, -96);
    ctx.rotate(-0.3);
    rr(ctx, -14, -128, 28, 116, 9);
    ctx.fillStyle = darken(brass, 0.4);
    ctx.fill();
    rr(ctx, -14, -134, 28, 116, 9);
    ctx.fillStyle = brass;
    ctx.fill();
    rr(ctx, -9, -128, 8, 100, 4);
    ctx.fillStyle = lighten(brass, 0.45);
    ctx.fill();
    ctx.strokeStyle = darken(brass, 0.55);
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const yy of [-100, -66, -32]) { ctx.moveTo(-14, yy); ctx.lineTo(14, yy); }
    ctx.stroke();
    // the eyepiece cup
    rr(ctx, -21, -154, 42, 22, 8);
    ctx.fillStyle = darken(brass, 0.35);
    ctx.fill();
    rr(ctx, -21, -160, 42, 22, 8);
    ctx.fillStyle = lighten(brass, 0.2);
    ctx.fill();
    rr(ctx, -13, -156, 26, 8, 4);
    ctx.fillStyle = darken(brass, 0.5);
    ctx.fill();
    ctx.restore();
    // the objective, a small cone over the cork
    ctx.beginPath();
    ctx.moveTo(6, -86); ctx.lineTo(34, -86); ctx.lineTo(28, -70); ctx.lineTo(12, -70);
    ctx.closePath();
    ctx.fillStyle = darken(brass, 0.3);
    ctx.fill();
    // the mirror under the stage, and the candle lamp beside it
    ellipse(ctx, 24, -40, 19, 7, -0.22);
    ctx.fillStyle = lighten(c.glass, 0.3);
    ctx.fill();
    ellipse(ctx, 24, -42, 19, 7, -0.22);
    ctx.fillStyle = mix(c.glass, c.bgSurface, 0.2);
    ctx.fill();
    rr(ctx, 70, -44, 17, 28, 5);
    ctx.fillStyle = darken(c.warning, 0.45);
    ctx.fill();
    rr(ctx, 70, -48, 17, 28, 5);
    ctx.fillStyle = mix(c.warning, c.bgSurface, 0.2);
    ctx.fill();
    const fl = 1 + 0.12 * Math.sin(t * 9);
    ctx.beginPath();
    ctx.arc(78, -50, 18 * fl, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.flame, 0.14);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(78, -48);
    ctx.quadraticCurveTo(88, -60, 78, -68);
    ctx.quadraticCurveTo(68, -58, 78, -48);
    ctx.closePath();
    ctx.fillStyle = c.flame;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(78, -50);
    ctx.quadraticCurveTo(83, -57, 78, -61);
    ctx.quadraticCurveTo(73, -56, 78, -50);
    ctx.closePath();
    ctx.fillStyle = c.warning;
    ctx.fill();
  });
}

/** Leeuwenhoek's bead: one bead of glass in a brass holder, held to the eye. */
export function drawBeadScope(ctx, c, x, base, t) {
  const brass = c.s2;
  local(ctx, x, base, 1, () => {
    rr(ctx, -46, -14, 92, 18, 8);
    ctx.fillStyle = darken(brass, 0.45);
    ctx.fill();
    rr(ctx, -46, -20, 92, 18, 8);
    ctx.fillStyle = mix(brass, c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, -8, -118, 16, 100, 6);
    ctx.fillStyle = darken(brass, 0.35);
    ctx.fill();
    rr(ctx, -8, -122, 16, 100, 6);
    ctx.fillStyle = brass;
    ctx.fill();
    rr(ctx, -34, -140, 68, 16, 7);
    ctx.fillStyle = darken(brass, 0.4);
    ctx.fill();
    rr(ctx, -34, -146, 68, 16, 7);
    ctx.fillStyle = lighten(brass, 0.15);
    ctx.fill();
    // the holder jaws
    rr(ctx, -9, -168, 7, 26, 3);
    ctx.fillStyle = brass;
    ctx.fill();
    rr(ctx, 2, -168, 7, 26, 3);
    ctx.fillStyle = darken(brass, 0.2);
    ctx.fill();
    // the bead of glass itself
    ctx.beginPath();
    ctx.arc(0, -180, 20, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.glass, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -184, 20, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.glass, c.bgSurface, 0.18);
    ctx.fill();
    ellipse(ctx, -7, -191, 7, 4.5, -0.5);
    ctx.fillStyle = lighten(c.glass, 0.55);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -184, 20, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.4), 0.7);
    ctx.lineWidth = 3;
    ctx.stroke();
    // the eye that looks through the bead
    ctx.beginPath();
    ctx.moveTo(24, -168);
    ctx.quadraticCurveTo(44, -194, 64, -168);
    ctx.quadraticCurveTo(44, -148, 24, -168);
    ctx.closePath();
    ctx.fillStyle = paleColor(c);
    ctx.fill();
    ctx.strokeStyle = inkColor(c);
    ctx.lineWidth = 3;
    ctx.stroke();
    const look = Math.sin(t * 1.1) * 2.5;
    ctx.beginPath();
    ctx.arc(41 + look, -168, 8, 0, Math.PI * 2);
    ctx.fillStyle = inkColor(c);
    ctx.fill();
    ellipse(ctx, 38 + look, -171, 2.6, 2.6, 0);
    ctx.fillStyle = paleColor(c);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(26, -183);
    ctx.quadraticCurveTo(44, -198, 62, -181);
    ctx.strokeStyle = inkColor(c);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  });
}

/** Ajji's brass Lens on its little stand, tilted over the specimen. */
export function drawBrassLens(ctx, c, x, base, t) {
  const brass = c.s2;
  local(ctx, x, base, 1, () => {
    rr(ctx, -40, -12, 80, 16, 7);
    ctx.fillStyle = darken(brass, 0.45);
    ctx.fill();
    rr(ctx, -40, -18, 80, 16, 7);
    ctx.fillStyle = mix(brass, c.bgSurface, 0.25);
    ctx.fill();
    rr(ctx, -6, -78, 12, 62, 5);
    ctx.fillStyle = darken(brass, 0.3);
    ctx.fill();
    rr(ctx, -6, -82, 12, 62, 5);
    ctx.fillStyle = brass;
    ctx.fill();
    const tilt = 0.12 * Math.sin(t * 0.9);
    ctx.save();
    ctx.translate(0, -86);
    ctx.rotate(tilt);
    // the ring: a filled annulus, so no hairline strokes
    ctx.beginPath();
    ctx.arc(0, 5, 40, 0, Math.PI * 2);
    ctx.fillStyle = darken(brass, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fillStyle = brass;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.glass, c.bgSurface, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.glass, 0.3), 0.28);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-9, -9, 9, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.glass, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(darken(brass, 0.4), 0.8);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    // the chain it hangs on
    ctx.strokeStyle = alpha(lighten(brass, 0.3), 0.7);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -122);
    ctx.quadraticCurveTo(14, -150, 4, -176);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(3, -180, 5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(brass, 0.35);
    ctx.fill();
  });
}

export function drawInstrument(ctx, c, id, x, base, t) {
  if (id === 'hooke') drawHookeScope(ctx, c, x, base, t);
  else if (id === 'leeuwenhoek') drawBeadScope(ctx, c, x, base, t);
  else drawBrassLens(ctx, c, x, base, t);
}

/** A small, readable microscope glyph for the Lens honesty card. */
export function iconScope(ctx, c, x, y) {
  const brass = c.s2;
  rr(ctx, x - 15, y + 10, 30, 6, 3);
  ctx.fillStyle = mix(c.wood, c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x - 3, y - 6, 6, 18, 3);
  ctx.fillStyle = brass;
  ctx.fill();
  ctx.save();
  ctx.translate(x, y - 4);
  ctx.rotate(-0.3);
  rr(ctx, -5, -20, 10, 22, 4);
  ctx.fillStyle = brass;
  ctx.fill();
  rr(ctx, -8, -25, 16, 7, 3);
  ctx.fillStyle = lighten(brass, 0.2);
  ctx.fill();
  ctx.restore();
  rr(ctx, x - 10, y + 4, 22, 4, 2);
  ctx.fillStyle = mix(c.wood, c.bgSurface, 0.35);
  ctx.fill();
}

// -- Samples on the bench -----------------------------------------------------

/** Ink that stays dark in BOTH themes (bgDeep flips polarity: near-black dark,
 *  near-white light), and a near-white that stays pale in both. */
export function inkColor(c) { return darken(c.stroke, 0.4); }
export function paleColor(c) { return lighten(c.s1, 0.62); }

/** The path of a teardrop of liquid, point up. */
export function dropPath(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.moveTo(x, y - ry * 1.4);
  ctx.bezierCurveTo(x + rx * 0.92, y - ry * 0.5, x + rx, y + ry * 0.55, x, y + ry);
  ctx.bezierCurveTo(x - rx, y + ry * 0.55, x - rx * 0.92, y - ry * 0.5, x, y - ry * 1.4);
  ctx.closePath();
}

/** A slab of cork, seen from slightly above: a top face and a front face. */
export function drawCorkSlice(ctx, c, x, y, w, h) {
  const tan = mix(c.wood, c.bgSurface, 0.28);
  const top = lighten(tan, 0.12);
  const d = 12;
  // front face
  rr(ctx, x - w / 2, y - h / 2 + d, w, h, 7);
  ctx.fillStyle = darken(tan, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2 + d - 3, w, h, 7);
  ctx.fillStyle = darken(tan, 0.15);
  ctx.fill();
  // top face
  rr(ctx, x - w / 2, y - h / 2 - d, w, h, 8);
  ctx.fillStyle = tan;
  ctx.fill();
  rr(ctx, x - w / 2 + 4, y - h / 2 - d + 3, w - 8, h - 8, 6);
  ctx.fillStyle = top;
  ctx.fill();
  // the grain: a few faint seams as strokes, never fillRects
  ctx.strokeStyle = alpha(darken(tan, 0.45), 0.6);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 1; i < 3; i++) {
    const yy = y - h / 2 - d + (i * h) / 3;
    ctx.moveTo(x - w / 2 + 6, yy);
    ctx.lineTo(x + w / 2 - 6, yy);
  }
  ctx.stroke();
  ellipse(ctx, x - w * 0.24, y - h / 2 - d + 8, w * 0.16, 4, -0.25);
  ctx.fillStyle = lighten(tan, 0.4);
  ctx.fill();
}

/** Hooke's empty boxes: irregular rooms in rows, nothing inside them. */
export function drawCorkBoxes(ctx, c, x, y, w, h, o = {}) {
  const rnd = mulberry32(o.seed ?? 7);
  const rows = 4;
  const rh = h / rows;
  const wall = darken(c.wood, 0.55);
  for (let r = 0; r < rows; r++) {
    const cols = 3 + (r % 2);
    const off = (r % 2) * 14;
    for (let i = -1; i <= cols; i++) {
      const bx = x + off + (i + (r % 2) * 0.5) * ((w + 28) / cols) - 10;
      const bw = (w + 28) / cols - 8;
      const by = y + r * rh + 3;
      const bh = rh - 7;
      if (bx + bw < x - 16 || bx > x + w + 16) continue;
      if (o.pencil) {
        wobblyRect(ctx, c, bx, by, bw, bh, rnd);
        continue;
      }
      rr(ctx, bx, by, bw, bh, 5);
      ctx.fillStyle = wall;
      ctx.fill();
      rr(ctx, bx + 3, by + 3, bw - 6, bh - 6, 4);
      ctx.fillStyle = mix(c.wood, c.bgDeep, 0.42);
      ctx.fill();
      rr(ctx, bx + 3, by + 3, bw - 6, 3, 2);
      ctx.fillStyle = alpha(darken(c.wood, 0.7), 0.6);
      ctx.fill();
    }
  }
}

/** A hand-drawn rectangle: four sides with a little tremor, as a pencil makes. */
export function wobblyRect(ctx, c, x, y, w, h, rnd) {
  const j = () => (rnd() - 0.5) * 2.2;
  const pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  ctx.strokeStyle = darken(c.stroke, 0.25);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let k = 0; k < 4; k++) {
    const a = pts[k], b2 = pts[(k + 1) % 4];
    ctx.moveTo(a[0] + j(), a[1] + j());
    ctx.lineTo(b2[0] + j(), b2[1] + j());
  }
  ctx.stroke();
}

/** A tick badge and a cross badge, drawn rather than typed (the font has no
 *  U+2713), for a verdict that sits beside its chip. */
export function tickMark(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.good, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.good;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y);
  ctx.lineTo(x - r * 0.1, y + r * 0.38);
  ctx.lineTo(x + r * 0.5, y - r * 0.38);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

export function crossMark(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bad, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.bad;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.4, y - r * 0.4);
  ctx.lineTo(x + r * 0.4, y + r * 0.4);
  ctx.moveTo(x + r * 0.4, y - r * 0.4);
  ctx.lineTo(x - r * 0.4, y + r * 0.4);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** Blood: a deep red in both themes (darken, never mix toward bgDeep). */
export function bloodColor(c) {
  return darken(c.s6, 0.28);
}

/** The moong root's boxes: brick-stacked cells, a wall and stuff inside. */
export function drawPlantCells(ctx, c, x, y, w, h, o = {}) {
  const wall = mix(c.mold, c.bgDeep, 0.35);
  const inside = mix(c.mold, c.warning, 0.35);
  const rows = 4;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * 9;
    for (let i = -1; i <= 4; i++) {
      const bw = 30, bh = rh - 6;
      const bx = x + off + i * 34 - 6;
      const by = y + r * rh + 3;
      if (o.pencil) {
        wobblyRect(ctx, c, bx, by, bw, bh, mulberry32(1000 + r * 7 + i * 13));
        continue;
      }
      rr(ctx, bx + 3, by + 4, bw, bh, 6);
      ctx.fillStyle = darken(wall, 0.3);
      ctx.fill();
      rr(ctx, bx, by, bw, bh, 6);
      ctx.fillStyle = wall;
      ctx.fill();
      rr(ctx, bx + 3, by + 3, bw - 6, bh - 6, 5);
      ctx.fillStyle = inside;
      ctx.fill();
      ellipse(ctx, bx + 9, by + 7, bw * 0.22, 3.2, -0.4);
      ctx.fillStyle = lighten(inside, 0.4);
      ctx.fill();
      if (o.stuff !== false) {
        ctx.beginPath();
        ctx.arc(bx + bw * 0.42, by + bh * 0.5, 5, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.s4, c.bgDeep, 0.15);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx + bw * 0.36, by + bh * 0.42, 2, 0, Math.PI * 2);
        ctx.fillStyle = lighten(c.s4, 0.5);
        ctx.fill();
      }
    }
  }
}

/** A bacterium: a little rod with a face and a flagellum. */
export function drawBacterium(ctx, c, x, y, r, ang, t, o = {}) {
  const col = o.col ?? c.s3;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  // flagellum
  ctx.strokeStyle = darken(col, 0.25);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.9, 0);
  for (let i = 1; i <= 5; i++) {
    ctx.quadraticCurveTo(-r * 0.9 - i * r * 0.28, Math.sin(t * 9 + i * 1.3) * r * 0.4,
      -r * 0.9 - i * r * 0.55, Math.cos(t * 7 + i) * r * 0.22);
  }
  ctx.stroke();
  // cushion, body, highlight
  ellipse(ctx, 0, 3, r * 1.5, r * 0.95, 0);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ellipse(ctx, 0, 0, r * 1.5, r * 0.95, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -r * 0.45, -r * 0.3, r * 0.55, r * 0.26, -0.35);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  if (o.face !== false) {
    for (const s of [-1, 1]) {
      ellipse(ctx, r * 0.45 * s + r * 0.25, -r * 0.12, r * 0.15, r * 0.2);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(r * 0.2, r * 0.35, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** A molar, scraped. Off-white, two roots, a face. */
export function drawTooth(ctx, c, x, y, s, t) {
  const ivory = lighten(mix(c.warning, c.wood, 0.4), 0.45);
  local(ctx, x, y, s, () => {
    ctx.beginPath();
    ctx.moveTo(-26, 10);
    ctx.quadraticCurveTo(-34, -26, -14, -34);
    ctx.quadraticCurveTo(0, -38, 14, -34);
    ctx.quadraticCurveTo(34, -26, 26, 10);
    ctx.quadraticCurveTo(18, 14, 12, 30);
    ctx.quadraticCurveTo(6, 44, -2, 32);
    ctx.quadraticCurveTo(-10, 46, -18, 30);
    ctx.quadraticCurveTo(-24, 14, -26, 10);
    ctx.closePath();
    ctx.fillStyle = darken(ivory, 0.35);
    ctx.fill();
    ctx.save();
    ctx.translate(0, -4);
    ctx.beginPath();
    ctx.moveTo(-26, 10);
    ctx.quadraticCurveTo(-34, -26, -14, -34);
    ctx.quadraticCurveTo(0, -38, 14, -34);
    ctx.quadraticCurveTo(34, -26, 26, 10);
    ctx.quadraticCurveTo(18, 14, 12, 30);
    ctx.quadraticCurveTo(6, 44, -2, 32);
    ctx.quadraticCurveTo(-10, 46, -18, 30);
    ctx.quadraticCurveTo(-24, 14, -26, 10);
    ctx.closePath();
    ctx.fillStyle = ivory;
    ctx.fill();
    ctx.restore();
    ellipse(ctx, -12, -22, 8, 4, -0.5);
    ctx.fillStyle = lighten(ivory, 0.6);
    ctx.fill();
    const ink = inkColor(c);
    const blink = Math.sin(t * 1.4) > 0.95 ? 0.2 : 1;
    for (const s2 of [-1, 1]) {
      ellipse(ctx, s2 * 9, -12, 4, 5 * blink);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, -2, 9, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (const s2 of [-1, 1]) {
      ellipse(ctx, s2 * 20, -4, 6, 4);
      ctx.fillStyle = alpha(c.s4, 0.45);
      ctx.fill();
    }
  });
}

/** A moong root tip: cream, tapering, with root hairs. */
export function drawRootTip(ctx, c, x, y, s, t, o = {}) {
  const col = mix(c.warning, c.mold, 0.3);
  const dead = o.dead ?? 0;
  const body = mix(col, c.waste, dead * 0.6);
  local(ctx, x, y, s, () => {
    ctx.beginPath();
    ctx.moveTo(-16, -70);
    ctx.quadraticCurveTo(-20, 0, -8, 52);
    ctx.quadraticCurveTo(0, 66, 8, 52);
    ctx.quadraticCurveTo(20, 0, 16, -70);
    ctx.closePath();
    ctx.fillStyle = darken(body, 0.3);
    ctx.fill();
    ctx.save();
    ctx.translate(0, -4);
    ctx.beginPath();
    ctx.moveTo(-16, -70);
    ctx.quadraticCurveTo(-20, 0, -8, 52);
    ctx.quadraticCurveTo(0, 66, 8, 52);
    ctx.quadraticCurveTo(20, 0, 16, -70);
    ctx.closePath();
    ctx.fillStyle = body;
    ctx.fill();
    ctx.restore();
    ellipse(ctx, -7, -30, 4.5, 16, 0.1);
    ctx.fillStyle = lighten(body, 0.5);
    ctx.fill();
    // the root cap and the hairs
    ctx.beginPath();
    ctx.arc(0, 54, 10, 0, Math.PI);
    ctx.fillStyle = darken(c.mold, 0.1);
    ctx.fill();
    const hairs = (o.hairs ?? 1) * (1 - dead);
    ctx.strokeStyle = lighten(body, 0.25);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const yy = -50 + i * 14;
      for (const s2 of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s2 * 15, yy);
        ctx.quadraticCurveTo(s2 * (22 + hairs * 4), yy - 3 + Math.sin(t * 2 + i) * 2,
          s2 * (26 + hairs * 6), yy + 6);
        ctx.stroke();
      }
    }
  });
}

/** A red blood disc, seen flat: a ring with a paler centre. */
export function drawDisc(ctx, c, x, y, r, o = {}) {
  const col = o.dead ? mix(c.waste, c.s6, 0.4) : darken(c.s6, 0.2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.ang ?? 0);
  ellipse(ctx, 0, 2.5, r, r * 0.86);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ellipse(ctx, 0, 0, r, r * 0.86);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, 0, 0, r * 0.46, r * 0.36);
  ctx.fillStyle = lighten(col, 0.34);
  ctx.fill();
  ellipse(ctx, 0, 0, r * 0.46, r * 0.36);
  ctx.strokeStyle = alpha(darken(col, 0.45), 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, -r * 0.34, -r * 0.26, r * 0.22, r * 0.1, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  if (o.face) {
    for (const s of [-1, 1]) {
      ellipse(ctx, s * r * 0.3, r * 0.02, r * 0.1, r * 0.13);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, r * 0.26, r * 0.16, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

// -- The cell itself ----------------------------------------------------------

/**
 * A cell as a self-built bubble. o: {
 *   rooms   how many smaller bubbles inside
 *   fence   draw the cellulose fence (a picket ring outside)
 *   bilayer draw the two rows of membrane heads
 *   face    eyes and a mouth on the outer bubble
 *   dead    0..1 grey it
 *   glow    inner light }
 */
export function drawCell(ctx, c, x, y, r, o = {}) {
  const dead = o.dead ?? 0;
  const body = mix(mix(c.glass, c.bgSurface, 0.2), c.waste, dead * 0.7);
  const wall = mix(c.mold, c.bgDeep, 0.2);
  // cushion
  ctx.beginPath();
  ctx.arc(x, y + 5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(body, 0.4);
  ctx.fill();
  // the bubble
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  // rooms inside: small bubbles, each with a cushion
  const rooms = o.rooms ?? 0;
  const drop = o.face ? 0.26 : 0;   // keep the rooms clear of the eyes
  for (let i = 0; i < rooms; i++) {
    const a = -0.75 + i * (Math.PI * 1.5 / Math.max(1, rooms - 1));
    const rr2 = r * 0.27;
    const cx2 = x + Math.cos(a) * r * 0.4, cy2 = y + Math.sin(a) * r * 0.4 + r * drop;
    ctx.beginPath();
    ctx.arc(cx2, cy2 + 3, rr2, 0, Math.PI * 2);
    ctx.fillStyle = darken(wall, 0.25);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx2, cy2, rr2, 0, Math.PI * 2);
    ctx.fillStyle = mix(wall, c.warning, 0.35);
    ctx.fill();
    ellipse(ctx, cx2 - rr2 * 0.3, cy2 - rr2 * 0.32, rr2 * 0.3, rr2 * 0.17, -0.5);
    ctx.fillStyle = lighten(wall, 0.5);
    ctx.fill();
  }
  if (o.glow) {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.82, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.warning, 0.3), 0.25);
    ctx.fill();
  }
  if (o.bilayer) {
    // two rows of lipid heads, the bilayer; peeled apart they move apart
    const peel = o.peel ?? 0;
    for (let ring = 0; ring < 2; ring++) {
      const rad = r - 4 - ring * (7 + peel * 9);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + ring * 0.19;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * rad, y + Math.sin(a) * rad, 3.1, 0, Math.PI * 2);
        ctx.fillStyle = ring ? mix(c.water, c.bgDeep, 0.15) : mix(c.glass, c.label, 0.25);
        ctx.fill();
      }
    }
  }
  // highlight arc
  ctx.beginPath();
  ctx.arc(x, y, r - 5, Math.PI * 1.05, Math.PI * 1.45);
  ctx.strokeStyle = alpha(lighten(body, 0.65), 0.75);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (o.fence) {
    // the cellulose fence: short pickets standing outside the bubble. Peeled
    // off, the ring slides out and thins: the wall is a separate layer.
    const peel = o.peel ?? 0;
    const n = 14;
    ctx.save();
    if (peel > 0) ctx.globalAlpha *= 1 - peel * 0.45;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr3 = r + 9 + peel * 20;
      const px = x + Math.cos(a) * rr3, py = y + Math.sin(a) * rr3;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);
      rr(ctx, -2.6, -8, 5.2, 16, 2.6);
      ctx.fillStyle = wall;
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(x, y, r + 15 + peel * 20, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(darken(wall, 0.25), 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  if (o.face) {
    const fy = y - r * (rooms ? 0.44 : 0.08);
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.3, fy, r * 0.11, r * 0.15);
      ctx.fillStyle = inkColor(c);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, fy + r * 0.34, r * 0.18, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = inkColor(c);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** A sprouting seedling: a stem, two leaves and a root. For "all living things". */
export function drawSprig(ctx, c, x, y, s, t) {
  const green = mix(c.mold, c.warning, 0.18);
  local(ctx, x, y, s, () => {
    ctx.beginPath();
    ctx.moveTo(-3, 6);
    ctx.quadraticCurveTo(2, -20, 1, -40);
    ctx.strokeStyle = green;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(1, -28);
      ctx.bezierCurveTo(sgn * 10, -44, sgn * 30, -42, sgn * 32, -26);
      ctx.bezierCurveTo(sgn * 22, -20, sgn * 8, -22, 1, -28);
      ctx.closePath();
      ctx.fillStyle = darken(green, 0.3);
      ctx.fill();
      ctx.save();
      ctx.translate(0, -3);
      ctx.beginPath();
      ctx.moveTo(1, -28);
      ctx.bezierCurveTo(sgn * 10, -44, sgn * 30, -42, sgn * 32, -26);
      ctx.bezierCurveTo(sgn * 22, -20, sgn * 8, -22, 1, -28);
      ctx.closePath();
      ctx.fillStyle = green;
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(-1, 6);
    ctx.quadraticCurveTo(-6, 20, -1, 30);
    ctx.quadraticCurveTo(4, 20, -1, 6);
    ctx.closePath();
    ctx.fillStyle = mix(c.warning, c.mold, 0.3);
    ctx.fill();
  });
}

/** Kabir, eight: a big head, a small body, a grin. */
export function drawKid(ctx, c, x, y, s, t) {
  const skin = lighten(mix(c.warning, c.wood, 0.4), 0.5);
  const shirt = c.s7;
  local(ctx, x, y, s, () => {
    rr(ctx, -17, 2, 34, 30, 11);
    ctx.fillStyle = darken(shirt, 0.35);
    ctx.fill();
    rr(ctx, -17, -2, 34, 30, 11);
    ctx.fillStyle = shirt;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -18, 21, 0, Math.PI * 2);
    ctx.fillStyle = darken(skin, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -22, 21, 0, Math.PI * 2);
    ctx.fillStyle = skin;
    ctx.fill();
    ellipse(ctx, -8, -30, 7, 4, -0.5);
    ctx.fillStyle = lighten(skin, 0.5);
    ctx.fill();
    const blink = Math.sin(t * 1.7) > 0.94 ? 0.2 : 1;
    for (const sgn of [-1, 1]) {
      ellipse(ctx, sgn * 7, -23, 3, 4 * blink);
      ctx.fillStyle = inkColor(c);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, -15, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = inkColor(c);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (const sgn of [-1, 1]) {
      ellipse(ctx, sgn * 13, -17, 4, 2.6);
      ctx.fillStyle = alpha(c.s4, 0.5);
      ctx.fill();
    }
  });
}

/** Book I's nucleus: the bright middle of an atom, with its shells. */
export function drawAtom(ctx, c, x, y, r, t) {
  const core = c.s2;
  ctx.strokeStyle = alpha(c.labelMuted, 0.5);
  ctx.lineWidth = 2.5;
  for (let s = 0; s < 2; s++) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(s * 1.1 + 0.3);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = t * (0.8 + s * 0.4) + (i / 3) * Math.PI * 2;
      const ex = Math.cos(a) * r, ey = Math.sin(a) * r * 0.42;
      ctx.beginPath();
      ctx.arc(ex, ey, 5, 0, Math.PI * 2);
      ctx.fillStyle = s ? c.s7 : c.s1;
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(x, y + 4, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = darken(core, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = core;
  ctx.fill();
  ellipse(ctx, x - r * 0.1, y - r * 0.1, r * 0.1, r * 0.06, -0.5);
  ctx.fillStyle = lighten(core, 0.55);
  ctx.fill();
}

// -- The eyepiece field --------------------------------------------------------

/** The brass rim of the field of view, and a clip for what is inside it. */
export function fieldPath(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
}

/**
 * What the learner sees through the instrument. o: {
 *   sample, pencil, zoom, watch  seconds into the watch, live  whether the
 *   instrument can resolve it }
 */
export function drawField(ctx, c, cx, cy, r, sample, o = {}) {
  const wd = o.watch ?? 0;
  const pencil = !!o.pencil;
  fieldPath(ctx, cx, cy, r);
  ctx.save();
  ctx.clip();
  if (pencil) {
    // paper: warm cream in both themes
    ctx.fillStyle = lighten(mix(c.warning, c.wood, 0.4), 0.6);
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.strokeStyle = alpha(darken(c.stroke, 0.2), 0.25);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 1; i < 4; i++) { ctx.moveTo(cx - r, cy - r + i * r / 2); ctx.lineTo(cx + r, cy - r + i * r / 2); }
    ctx.stroke();
  } else {
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  const S = SAMPLES[sample];
  if (S.kind === 'cork') {
    if (!pencil) {
      ctx.fillStyle = mix(c.wood, c.bgDeep, 0.55);
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    drawCorkBoxes(ctx, c, cx - r * 0.72, cy - r * 0.62, r * 1.44, r * 1.24, { pencil });
  } else if (S.kind === 'pond' || S.kind === 'teeth') {
    if (!pencil) {
      ctx.fillStyle = mix(c.water, c.mold, 0.45);
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.strokeStyle = alpha(lighten(c.water, 0.5), 0.3);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (S.kind === 'teeth') drawTooth(ctx, c, cx - r * 0.42, cy - r * 0.36, 0.62, o.clock ?? 0);
    const fish = pondFish(cx, cy, r, wd, o.clock ?? 0);
    for (const f of fish) drawBacterium(ctx, c, f.x, f.y, f.r, f.a, (o.clock ?? 0) * 0.2, { face: f.face });
  } else if (S.kind === 'root') {
    if (o.zoom) {
      drawZoomedCell(ctx, c, cx, cy, r, pencil, o.clock ?? 0);
    } else {
      if (!pencil) {
        ctx.fillStyle = mix(c.mold, c.bgDeep, 0.5);
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      drawPlantCells(ctx, c, cx - r * 0.84, cy - r * 0.7, r * 1.68, r * 1.4, { pencil });
      if (!pencil) {
        // two root hairs reaching in from the edge, so the boxes read as a root
        ctx.strokeStyle = alpha(lighten(mix(c.warning, c.mold, 0.3), 0.3), 0.85);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const yy = cy - r * 0.5 + i * r * 0.34;
          ctx.beginPath();
          ctx.moveTo(cx - r * 0.84, yy);
          ctx.quadraticCurveTo(cx - r * 0.95, yy - 6, cx - r * 1.02, yy - 16);
          ctx.stroke();
        }
      }
    }
  } else {
    if (!pencil) {
      ctx.fillStyle = bloodColor(c);
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = alpha(lighten(c.s6, 0.3), 0.12);
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    const discs = bloodDiscs(cx, cy, r, wd);
    for (const d of discs) drawDisc(ctx, c, d.x, d.y, d.r, { ang: d.a, face: d.face });
  }
  if (o.live === false) {
    // nothing this lens can make out
    ctx.fillStyle = alpha(pencil ? mix(c.warning, c.wood, 0.3) : c.bgDeep, 0.78);
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  ctx.restore();
}

/** The brass rim BEHIND the field of view: two filled discs to sit under it. */
export function drawFieldRim(ctx, c, cx, cy, r, pencil) {
  const brass = c.s2;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
  ctx.fillStyle = pencil ? darken(c.wood, 0.45) : darken(brass, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = pencil ? mix(c.wood, c.bgSurface, 0.3) : brass;
  ctx.fill();
}

/** The ring IN FRONT of the field: its lip and one highlight arc. */
export function drawFieldRing(ctx, c, cx, cy, r, pencil) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = pencil ? darken(c.stroke, 0.2) : alpha(darken(c.s2, 0.5), 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, Math.PI * 1.1, Math.PI * 1.5);
  ctx.strokeStyle = pencil ? alpha(lighten(c.wood, 0.3), 0.8) : alpha(lighten(c.s2, 0.5), 0.75);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** Positions of the pond-water swimmers: a pure function of the watch clock. */
export function pondFish(cx, cy, r, wd, clock) {
  const out = [];
  const live = Math.min(1, wd / 1.2);
  const paths = [
    { ax: -0.7, ay: 0.35, bx: 0.55, by: -0.2, ph: 0.0 },
    { ax: 0.35, ay: 0.62, bx: -0.5, by: 0.15, ph: 2.1 },
    { ax: -0.2, ay: -0.55, bx: 0.6, by: 0.55, ph: 4.0 },
  ];
  for (let i = 0; i < paths.length; i++) {
    const p = paths[i];
    const u = (live * 0.9 + i * 0.13) % 1;
    out.push({
      x: cx + (p.ax + (p.bx - p.ax) * u) * r,
      y: cy + (p.ay + (p.by - p.ay) * u) * r,
      r: 11 - i * 1.5,
      a: Math.atan2((p.by - p.ay) * r, (p.bx - p.ax) * r) + Math.sin(clock * 3 + p.ph) * 0.35,
      face: i === 0,
    });
  }
  // one that spins on the spot
  const spin = smooth(0.6, 1.4, wd);
  out.push({
    x: cx + 0.05 * r, y: cy + 0.05 * r, r: 13,
    a: spin * Math.PI * 6 + Math.sin(clock * 2) * 0.2, face: true,
  });
  // one that divides
  const du = clamp01((wd - 3.2) / 1.6);
  const split = smooth(0.55, 1, du);
  const dx = cx - 0.05 * r, dy = cy + 0.62 * r;
  if (split < 0.99) {
    out.push({ x: dx, y: dy, r: 10 * (1 + du * 0.7), a: 0.2, face: false });
  } else {
    out.push({ x: dx - 17, y: dy, r: 9, a: 0.2, face: false });
    out.push({ x: dx + 17, y: dy, r: 9, a: 0.2, face: true });
  }
  return out;
}

/** The discs in a drop of blood, as a function of the watch clock. */
export function bloodDiscs(cx, cy, r, wd) {
  const live = Math.min(1, wd / 1.6);
  const out = [];
  const spots = [
    [-0.55, -0.45], [-0.05, -0.6], [0.45, -0.3], [-0.6, 0.2],
    [-0.1, 0.05], [0.42, 0.28], [-0.35, 0.62], [0.15, 0.66], [0.62, 0.6],
  ];
  for (let i = 0; i < spots.length; i++) {
    const sx = spots[i][0], sy = spots[i][1];
    const spread = 0.35 + live * 0.65;
    out.push({
      x: cx + sx * r * spread,
      y: cy + sy * r * spread,
      r: 13 - (i % 3) * 1.5,
      a: sx * 1.4 + sy * 0.6 + live * (i % 2 ? 0.5 : -0.4),
      face: i === 3 || i === 5,
    });
  }
  return out;
}

/** The zoomed single plant cell, with a dashed locator on the whole root. */
function drawZoomedCell(ctx, c, cx, cy, r, pencil, clock) {
  if (!pencil) {
    ctx.fillStyle = mix(c.mold, c.bgDeep, 0.5);
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  const lx = cx - r * 0.52, ly = cy - r * 0.24, lw = r * 0.62, lh = r * 0.56;
  const px = cx + r * 0.38, py = cy + r * 0.2, pr = r * 0.3;
  if (pencil) {
    ctx.strokeStyle = darken(c.stroke, 0.2);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(lx, ly, lw, lh);
    ctx.setLineDash([]);
    wobblyRect(ctx, c, px - pr * 0.8, py - pr * 0.7, pr * 1.6, pr * 1.4, mulberry32(63));
    return;
  }
  // where it came from: three root tips, and the dashed box around one cell
  for (let i = 0; i < 3; i++) {
    drawRootTip(ctx, c, lx + 14 + i * (lw - 28) / 2, ly + lh * 0.56, 0.26, clock + i, {});
  }
  ctx.strokeStyle = alpha(c.warning, 0.85);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 6]);
  ctx.strokeRect(lx, ly, lw, lh);
  ctx.beginPath();
  ctx.moveTo(lx + lw, ly + lh * 0.5);
  ctx.lineTo(px - pr - 6, py);
  ctx.stroke();
  ctx.setLineDash([]);
  drawCell(ctx, c, px, py, pr, { rooms: 1, fence: true, bilayer: true });
}

// -- Record tiles (a fixed-size checklist, so nothing ever moves) --------------

/**
 * One square in the "what you saw" record. Same box every time: the label never
 * moves, and the tick appears in the corner.
 */
export function drawRecordTile(ctx, c, x, y, w, h, label, seen) {
  const fill = seen ? mix(c.bgSurface, c.good, 0.28) : mix(c.bgSurface, c.bgDeep, 0.35);
  rr(ctx, x, y + 3, w, h, 8);
  ctx.fillStyle = darken(fill, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = seen ? c.label : c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  if (seen) {
    ctx.beginPath();
    ctx.arc(x + w - 10, y + 9, 7, 0, Math.PI * 2);
    ctx.fillStyle = c.good;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w - 13.5, y + 9);
    ctx.lineTo(x + w - 10.5, y + 12);
    ctx.lineTo(x + w - 6.5, y + 6.5);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

export { smooth, clamp01, local };

// -- Kabir's jelly-plant ------------------------------------------------------
// One chain of segments runs from the shoot's tip down to the root tip. A cell
// is two segments. Boiling water does not respect a wall: heat conducts
// through plant tissue whether or not there is a cell boundary in the way, so
// the boiled end's damage is a gradient in both worlds. What the cells buy is
// a wall for the heat to be slowed by, and that only holds the damage to the
// top of the stem; the smooth jelly has no wall anywhere, so the same boil runs
// the whole length. The gap between the two is drawn far wider than life, so
// that it can be seen at all. One rule, two worlds.

export const PLANT = { x: 250, top: 152, soilTop: 300, soilBot: 346, tip: 440, segs: 16, cell: 2 };

/** How far the damage from the boiled end travels, in segments. */
export const BOIL_REACH = { cells: 4, jelly: PLANT.segs };

export function chainPoint(i) {
  const u = i / PLANT.segs;
  return {
    x: PLANT.x + Math.sin(i * 0.62) * 5,
    y: PLANT.top + (PLANT.tip - PLANT.top) * u,
  };
}

export function stemWidth(i) {
  if (i > 11) return 20 - (i - 11) * 3.5;
  return 20;
}

/** The words each test earns, in both worlds. */
export const RESULTS = {
  boil: { cells: 'a few', jelly: 'all of it' },
  cut: { cells: 'a few', jelly: 'all of it' },
};

/**
 * The no-cells model. step(d) returns 'boil' or 'cut' on the frame a test
 * finishes, and null otherwise; it changes nothing once it is done, so the
 * scene can come to rest.
 */
export class JellyModel {
  constructor(boxed) { this.reset(boxed); }

  reset(boxed) {
    this.boxed = !!boxed;
    this.phase = 'idle';      // idle | boil | cut | done
    this.t = 0;
    this.dead = -1;           // the leading dead segment
    this.reach = boxed ? BOIL_REACH.cells : BOIL_REACH.jelly;
    this.spill = 0;           // 0..1 of the sap gone
    this.cutU = 0;            // 0..1 how far the cut has opened
    this.wave = 0;            // 0..1 the glow at the damage front
  }

  get busy() { return this.phase === 'boil' || this.phase === 'cut'; }
  get cellsDead() { return this.dead < 0 ? 0 : Math.floor(this.dead / PLANT.cell) + 1; }
  /** The front has run as far as it is ever going to run. */
  get spent() { return this.dead >= this.reach - 1; }

  boil() {
    if (this.phase === 'boil' || this.phase === 'cut') return false;
    this.phase = 'boil';
    this.t = 0;
    this.dead = -1;
    this.wave = 1;
    return true;
  }

  cut() {
    if (this.phase === 'boil' || this.phase === 'cut') return false;
    this.phase = 'cut';
    this.t = 0;
    this.cutU = 0;
    return true;
  }

  step(d) {
    if (this.phase === 'boil') {
      this.t += d;
      const spd = 5;
      while (this.dead + 1 < this.reach && this.t * spd > this.dead + 1) this.dead += 1;
      this.wave = this.spent ? Math.max(0, 1 - (this.t - (this.dead + 1) / spd)) : 1;
      if (this.spent && this.t > 1.6) { this.phase = 'done'; this.wave = 0; return 'boil'; }
      return null;
    }
    if (this.phase === 'cut') {
      this.t += d;
      const u = Math.min(1, this.t / 1.3);
      this.cutU = u;
      this.spill = this.boxed ? 0.1 * u : Math.min(1, u * 1.1);
      if (this.t > 2.1) { this.phase = 'done'; return 'cut'; }
      return null;
    }
    return null;
  }

  /** A drop of sap leaving the cut, as a function of the test clock. */
  drop(i) {
    const n = this.boxed ? 4 : 14;
    if (i >= n) return null;
    const u = Math.min(1, this.t * 0.9 - i * 0.05);
    if (u <= 0) return null;
    const a = -0.5 - (i / n) * 2.4;
    const sp = 60 + (i % 5) * 22;
    return {
      x: PLANT.x + 46 + Math.cos(a) * u * sp * 0.95,
      y: 196 + Math.sin(a) * u * sp * 0.5 + u * u * 90,
      r: 3 + (i % 3),
    };
  }
}

function plantGreen(c) { return mix(c.mold, c.warning, 0.22); }
function plantDead(c) { return darken(mix(c.waste, c.mold, 0.3), 0.18); }
function jellyBody(c) { return mix(c.glass, c.mold, 0.28); }

/** The glass tank, the soil, and the cut-away the root shows through. */
export function drawTank(ctx, c, t) {
  const x = 178, y = 252, w = 144, h = 222;
  const soil = darken(mix(c.wood, c.bgDeep, 0.45), 0.15);
  rr(ctx, x, y + 6, w, h, 14);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.72);
  ctx.fill();
  // the soil band
  rr(ctx, x + 5, PLANT.soilTop, w - 10, PLANT.soilBot - PLANT.soilTop, 9);
  ctx.fillStyle = soil;
  ctx.fill();
  ctx.strokeStyle = alpha(darken(soil, 0.4), 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 1; i < 4; i++) {
    const yy = PLANT.soilTop + i * (PLANT.soilBot - PLANT.soilTop) / 4;
    ctx.moveTo(x + 8, yy);
    ctx.quadraticCurveTo(x + w / 2, yy - 5, x + w - 8, yy);
  }
  ctx.stroke();
  // two glass highlight bars
  for (const bx of [x + 12, x + w - 20]) {
    rr(ctx, bx, y + 12, 7, h - 40, 4);
    ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.4);
    ctx.fill();
  }
  rr(ctx, x, y, w, h, 14);
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** The plant itself: a chain of segments, coloured by what has happened. */
export function drawPlant(ctx, c, m, t, o = {}) {
  const boxed = m?.boxed ?? o.boxed ?? true;
  const dead = m?.dead ?? -1;
  const spill = m?.spill ?? 0;
  const upTo = o.upTo ?? PLANT.segs;
  // in the no-cells world the whole plant is one smooth gel, not a green stem
  const green = boxed ? plantGreen(c) : mix(plantGreen(c), jellyBody(c), 0.5);
  const gone = plantDead(c);
  // the body, one segment at a time: every cushion first, then every fill, so
  // the joints do not band like a caterpillar
  const segCol = (i) => (i <= dead ? gone : mix(green, mix(c.warning, c.bgSurface, 0.5), spill * 0.55));
  ctx.lineCap = 'round';
  for (let i = 0; i < upTo; i++) {
    const a = chainPoint(i), b = chainPoint(i + 1);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineWidth = stemWidth(i) + 5;
    ctx.strokeStyle = boxed ? darken(green, 0.42) : darken(segCol(i), 0.4);
    ctx.stroke();
  }
  for (let i = 0; i < upTo; i++) {
    const a = chainPoint(i), b = chainPoint(i + 1);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 1);
    ctx.lineTo(b.x, b.y - 1);
    ctx.lineWidth = stemWidth(i);
    ctx.strokeStyle = boxed ? darken(green, 0.22) : segCol(i);
    ctx.stroke();
  }
  // the gloss down one side, so the stem reads as a round thing
  ctx.beginPath();
  for (let i = 0; i <= upTo; i++) {
    const p = chainPoint(i);
    if (!i) ctx.moveTo(p.x - 4, p.y); else ctx.lineTo(p.x - 4, p.y);
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = alpha(lighten(boxed ? green : jellyBody(c), 0.55), 0.6);
  ctx.stroke();
  // the boxes, cell by cell, in the world that has them
  if (boxed) {
    for (let k = 0; k < upTo / PLANT.cell; k++) {
      const a = chainPoint(k * PLANT.cell), b = chainPoint(k * PLANT.cell + 1);
      const isDead = k * PLANT.cell <= dead;
      const ang = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
      ctx.save();
      ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
      ctx.rotate(ang);
      const hgt = 28;
      rr(ctx, -15, -hgt / 2 + 3, 30, hgt, 8);
      ctx.fillStyle = darken(plantDead(c), 0.45);
      ctx.fill();
      rr(ctx, -15, -hgt / 2, 30, hgt, 8);
      ctx.fillStyle = isDead ? darken(gone, 0.2) : mix(green, c.warning, 0.18);
      ctx.fill();
      rr(ctx, -10, -hgt / 2 + 5, 20, hgt - 10, 5);
      ctx.fillStyle = isDead ? gone : mix(green, c.warning, 0.42);
      ctx.fill();
      rr(ctx, -15, -hgt / 2, 30, hgt, 8);
      ctx.strokeStyle = alpha(darken(green, 0.5), 0.9);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = isDead ? darken(gone, 0.4) : c.s4;
      ctx.fill();
      ctx.restore();
    }
  }
  // the root hairs, on the root end
  ctx.strokeStyle = alpha(lighten(dead >= 9 ? gone : green, 0.3), 0.85);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; 12 + i < upTo; i++) {
    const p = chainPoint(12 + i);
    const len = 6 + i * 1.6;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(p.x + sgn * 7, p.y);
      ctx.quadraticCurveTo(p.x + sgn * (7 + len), p.y + 2, p.x + sgn * (8 + len), p.y + 8);
      ctx.stroke();
    }
  }
  // the head, with a face
  const head = chainPoint(0);
  const headDead = dead >= 0;
  const body = green;   // the head is the same stuff as the stem
  ctx.beginPath();
  ctx.arc(head.x, head.y - 2, 23, 0, Math.PI * 2);
  ctx.fillStyle = darken(headDead ? gone : body, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(head.x, head.y - 6, 23, 0, Math.PI * 2);
  ctx.fillStyle = headDead ? gone : body;
  ctx.fill();
  ellipse(ctx, head.x - 8, head.y - 15, 8, 4.5, -0.5);
  ctx.fillStyle = lighten(headDead ? gone : body, 0.5);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    const ex = head.x + sgn * 8, ey = head.y - 8;
    if (headDead) {
      ctx.beginPath();
      ctx.moveTo(ex - 4, ey - 4); ctx.lineTo(ex + 4, ey + 4);
      ctx.moveTo(ex + 4, ey - 4); ctx.lineTo(ex - 4, ey + 4);
      ctx.strokeStyle = inkColor(c);
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      ellipse(ctx, ex, ey, 3.4, 4.2);
      ctx.fillStyle = inkColor(c);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (headDead) ctx.arc(head.x, head.y + 6, 6, Math.PI * 1.15, Math.PI * 1.85);
  else ctx.arc(head.x, head.y + 1, 7, Math.PI * 0.15, Math.PI * 0.85);
  ctx.strokeStyle = inkColor(c);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the leaf
  const leafAt = chainPoint(4);
  const cutU = m?.cutU ?? 0;
  ctx.save();
  ctx.translate(leafAt.x, leafAt.y);
  ctx.rotate(0.2 + cutU * 0.9);
  const leafDead = dead >= 4;
  const lcol = leafDead ? gone : (boxed ? mix(green, c.mold, 0.3) : mix(jellyBody(c), c.mold, 0.3));
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(14, -30, 52, -30, 58, -6);
  ctx.bezierCurveTo(40, 14, 14, 12, 0, 0);
  ctx.closePath();
  ctx.fillStyle = darken(lcol, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.bezierCurveTo(14, -32, 50, -30, 56, -9);
  ctx.bezierCurveTo(40, 9, 14, 9, 0, -3);
  ctx.closePath();
  ctx.fillStyle = lcol;
  ctx.fill();
  ctx.strokeStyle = alpha(darken(lcol, 0.45), 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, -4);
  ctx.quadraticCurveTo(28, -14, 52, -9);
  ctx.stroke();
  ctx.restore();
  // the sap that leaves the cut
  if (m && m.spill > 0.01) {
    for (let i = 0; i < 14; i++) {
      const d = m.drop(i);
      if (!d) continue;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = alpha(green, 0.95 * (1 - (d.y - 196) / 240));
      ctx.fill();
    }
  }
  // the damage front
  if (m && m.wave > 0.02 && dead >= 0) {
    const p = chainPoint(dead);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 16 + 10 * m.wave, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.flame, 0.75 * m.wave);
    ctx.lineWidth = 4;
    ctx.stroke();
  }
}

/** The kettle, tipping its boiling water over the top of the shoot. */
export function drawKettle(ctx, c, x, y, pour) {
  const steel = mix(c.labelMuted, c.bgSurface, 0.2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pour * 0.5);
  ctx.beginPath();
  ctx.moveTo(-30, 6);
  ctx.quadraticCurveTo(-34, -30, -6, -34);
  ctx.lineTo(20, -34);
  ctx.quadraticCurveTo(36, -30, 30, 6);
  ctx.closePath();
  ctx.fillStyle = darken(steel, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-30, 2);
  ctx.quadraticCurveTo(-32, -32, -6, -36);
  ctx.lineTo(20, -36);
  ctx.quadraticCurveTo(34, -32, 30, 2);
  ctx.closePath();
  ctx.fillStyle = steel;
  ctx.fill();
  rr(ctx, -12, -44, 24, 10, 4);
  ctx.fillStyle = darken(steel, 0.2);
  ctx.fill();
  // the spout
  ctx.beginPath();
  ctx.moveTo(26, -26);
  ctx.lineTo(52, -38);
  ctx.lineTo(56, -28);
  ctx.lineTo(28, -16);
  ctx.closePath();
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-30, -14);
  ctx.quadraticCurveTo(-46, -6, -32, 4);
  ctx.strokeStyle = darken(steel, 0.3);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  if (pour > 0.05) {
    ctx.beginPath();
    ctx.moveTo(x + 62 + pour * 12, y - 44);
    ctx.quadraticCurveTo(x + 84, y + 30, PLANT.x - 2, PLANT.top - 12);
    ctx.strokeStyle = alpha(c.water, 0.75);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const u = (pour * 2 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(x + 62 + pour * 12 + (PLANT.x - x - 62) * u, y - 44 + (PLANT.top - 12 - y + 44) * u, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(c.water, 0.4), 0.8);
      ctx.fill();
    }
    ctx.strokeStyle = alpha(c.labelMuted, 0.6);
    ctx.lineWidth = 3;
    for (let i = 0; i < 2; i++) {
      const u = ((pour * 1.4 + i * 0.5) % 1);
      ctx.beginPath();
      ctx.moveTo(PLANT.x - 4, PLANT.top - 24 - u * 26);
      ctx.quadraticCurveTo(PLANT.x + 4, PLANT.top - 32 - u * 26, PLANT.x - 2, PLANT.top - 40 - u * 26);
      ctx.stroke();
    }
  }
}

/** Scissors, which close on the leaf when the cut test runs. */
export function drawScissors(ctx, c, x, y, close) {
  const a = 0.5 - close * 0.42;
  const steel = mix(c.labelMuted, c.bgSurface, 0.1);
  ctx.save();
  ctx.translate(x, y);
  for (const sgn of [-1, 1]) {
    ctx.save();
    ctx.rotate(sgn * a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(40, -4);
    ctx.lineTo(40, 4);
    ctx.closePath();
    ctx.fillStyle = steel;
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.labelMuted, 0.3);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sgn * 13, sgn * 12, 8, 10, sgn * 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = c.s4;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.restore();
}

/** A fixed box in the log: the same place every time, whatever it says. */
export function drawLogTile(ctx, c, x, y, w, h, text, tone) {
  const fill = tone === 'good' ? mix(c.bgSurface, c.good, 0.3)
    : tone === 'bad' ? mix(c.bgSurface, c.bad, 0.3)
      : mix(c.bgSurface, c.bgDeep, 0.4);
  rr(ctx, x, y + 3, w, h, 8);
  ctx.fillStyle = darken(fill, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = text ? c.label : c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text || '-', x + w / 2, y + h / 2 + 1);
}

/** The dial: a knob with a pointer, OFF to the left, ON to the right. */
export function drawDial(ctx, c, x, y, r, on, t) {
  const target = on ? 0.62 : -0.62;
  const brass = c.s2;
  ctx.beginPath();
  ctx.arc(x, y + 5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.25);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the pointer, with a hint of the turn
  const wob = Math.sin(t * 2.2) * 0.03 * (on ? 0 : 1);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(target + wob);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(r * 0.78, 0);
  ctx.strokeStyle = on ? c.s3 : c.s5;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = brass;
  ctx.fill();
  ctx.restore();
  // the arc scale
  ctx.beginPath();
  ctx.arc(x, y, r - 7, Math.PI * 0.62, Math.PI * 0.38);
  ctx.strokeStyle = alpha(c.labelMuted, 0.5);
  ctx.lineWidth = 3;
  ctx.stroke();
}
