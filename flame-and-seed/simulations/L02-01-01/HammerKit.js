/**
 * HammerKit - the model and the drawing shared by the L02-01-01 hammer family
 * (HammerScene, -labelled, -no-octet). Not a scene: no class here extends a
 * simulation. It holds
 *   - the magnified lattice panel: a block of atoms in neat rows, one row
 *     slipping sideways past its neighbours (LATTICE, drawLattice, clashMarks);
 *   - the strike model (Strike): eight frames, a force of 1 to 5, a peak slide
 *     of force/5 of one spacing, and the two results - the salt crystal splits
 *     at force 3, the copper sheet dents and holds at every force;
 *   - the hammer, the block on the chopping board, the record card;
 *   - the octet atom (drawOctet), the Hill with its low place (drawHill), and
 *     Ajji's pickle jar of crystals turning to sand-coloured nothing.
 *
 * Colours are theme tokens only. Ions keep the element colour they have in the
 * Tug-of-War scenes (TugKit.atomCol) and carry the charge on a badge, so one
 * world reads the same across Books I and II.
 */
import {
  alpha, mix, darken, lighten, font, rr, ellipse, pill, mulberry32,
} from '../shared/StoryKit.js';
import { atomCol } from '../shared/TugKit.js';
import { arrow, drawCardBox } from '../shared/HillKit.js';
import { drawJar, jarBox } from '../shared/LabKit.js';

export const PLUS = '+';
export const MINUS = '\u2212';

// -- The magnified panel and the lattice -------------------------------------------------

export const PANEL = { x: 84, y: 68, w: 512, h: 320 };
export const LATTICE = { cx: 340, cy: 234, dx: 58, dy: 48, cols: 7, rows: 5, r: 18 };
/** The slip line runs between row 1 and row 2, which is the panel's own centre. */
export const SLIP_Y = LATTICE.cy;
export const CLASH_COLS = [2, 3, 4];

export function cellX(i, dx = LATTICE.dx) {
  return LATTICE.cx + (i - (LATTICE.cols - 1) / 2) * dx;
}
export function cellY(j, dy = LATTICE.dy) {
  return LATTICE.cy + (j - (LATTICE.rows - 1) / 2) * dy;
}
/** Rock salt alternates: the two top-left ions are sodium. */
export function ionAt(i, j) {
  return (i + j) % 2 === 0 ? 'na' : 'cl';
}
export function ionColour(c, kind) {
  return kind === 'na' ? atomCol(c, 'Na') : kind === 'cl' ? atomCol(c, 'Cl') : c.s8;
}
/** The badge colour of a charge: red for positive, blue for negative. */
export function chargeColour(c, sign) {
  return sign === PLUS ? c.s6 : c.s1;
}

/** How strongly like charges are face to face, 0..1, for a slide of `sh` spacings. */
export function clashAt(sh) {
  return Math.max(0, Math.min(1, (sh - 0.22) / 0.55));
}

const easeOut = (u) => 1 - (1 - Math.max(0, Math.min(1, u))) ** 2;
export { easeOut };

// -- The strike model ---------------------------------------------------------------------

export const FORCE_MAX = 5;
export const SALT_NEED = 3;        // the smallest force that slides a whole spacing
export const FRAMES = 8;
export const T_FRAME = 0.2;        // seconds per frame when the strike is played
export const T_SWING = 0.42;       // fraction of the strike spent coming down

/**
 * One hammer strike on one block.
 *   mode 'rest' | 'play' | 'paused' | 'done'; the learner can watch all eight
 *   frames run (Strike) or tap Next frame eight times (step1).
 */
export class Strike {
  constructor() {
    this.mat = 'salt';
    this.force = SALT_NEED;
    this.mode = 'rest';
    this.p = 1;              // 0..1 through the strike
    this.frames = 0;         // frames the learner has stepped through
    this.split = false;      // the result of the last strike
    this.dent = 0;           // the copper sheet's permanent dent, px
    this.log = [];           // [{ mat, force, out }]
    this.seen = [];          // salt forces the learner has actually tried
    this.best = null;        // smallest force found to split salt
    this.cuMax = 0;          // hardest force tried on copper
  }

  reset() {
    this.mode = 'rest';
    this.p = 1;
    this.frames = 0;
    this.split = false;
    this.log = [];
    this.seen = [];
    this.best = null;
    this.cuMax = 0;
  }

  get busy() { return this.mode === 'play'; }
  get splits() { return this.mat === 'salt' && this.force >= SALT_NEED; }
  /** Peak slide of this strike, in spacings: force 5 shifts a full spacing. */
  get peak() { return this.force / FORCE_MAX; }

  swing() {
    if (this.busy) return false;
    this.mode = 'play';
    this.p = 0;
    this.frames = 0;
    this.split = this.splits;
    return true;
  }

  /** One frame forward; pauses so the learner can look. */
  step1() {
    if (this.busy) return false;
    this.frames = Math.min(FRAMES, this.frames + 1);
    this.p = this.frames / FRAMES;
    this.split = this.splits;
    this.mode = this.p >= 1 ? 'done' : 'paused';
    if (this.p >= 1) this._land();
    return true;
  }

  step(d) {
    if (this.mode !== 'play') return null;
    this.p = Math.min(1, this.p + d / (T_FRAME * FRAMES));
    this.frames = Math.min(FRAMES, Math.round(this.p * FRAMES));
    if (this.p >= 1) {
      this.mode = 'done';
      this._land();
      return 'settled';
    }
    return null;
  }

  _land() {
    this.split = this.splits;
    if (this.mat === 'copper') {
      this.cuMax = Math.max(this.cuMax, this.force);
      this.dent = Math.max(this.dent, DENT_K * this.force);
    }
    if (this.mat === 'salt' && !this.seen.includes(this.force)) this.seen.push(this.force);
    if (this.split && this.force < (this.best ?? FORCE_MAX + 1)) this.best = this.force;
    const out = this.outcome;
    this.log.push({ mat: this.mat, force: this.force, out });
    if (this.log.length > 3) this.log.shift();
  }

  /** The hunt is done: salt's smallest splitting force is known, and the
   *  hardest blow in the drawer still leaves copper in one piece. */
  get found() {
    return this.best === SALT_NEED && this.cuMax === FORCE_MAX
      && this.seen.includes(1) && this.seen.includes(2);
  }

  /** How far the top half has slid, in spacings. */
  get shift() {
    if (this.mode === 'rest') return 0;
    const pk = this.peak;
    if (this.p < T_SWING) return pk * easeOut(this.p / T_SWING);
    if (this.p < 0.58) return pk;
    if (this.split) return pk + 0.05;                            // the crack lets go further
    if (this.mat === 'copper') return pk;                        // the dent stays
    return pk * (1 - easeOut((this.p - 0.58) / 0.42));          // springs back
  }

  /** How far the two halves have pulled apart along the slip line, px. */
  get gap() {
    if (!this.split) return 0;
    return Math.max(0, (this.p - 0.5) / 0.5);
  }

  get clash() { return this.split || this.mat !== 'salt' ? 0 : clashAt(this.shift); }

  get outcome() {
    if (this.mode === 'rest') return null;
    if (this.split) return 'splits';
    if (this.mat === 'copper') return 'dents, holds';
    return 'springs back';
  }

  /** The dent the board shows. It belongs to a landed strike, not to the
   *  force dial: at rest, and while the hammer is still coming down, the
   *  sheet is flat, and the dent only grows past the halfway frame. */
  get dentNow() {
    if (this.mat !== 'copper') return 0;
    if (this.mode !== 'play' && this.mode !== 'paused') return this.dent;
    if (this.p < 0.5) return this.dent;
    return Math.max(this.dent, DENT_K * this.force * ((this.p - 0.5) / 0.5));
  }
}
const DENT_K = 2.2;   // px of dent at force 5, on the block on the board

/** The same slide as a one-shot demonstration (the explain scene's replay). */
export class PushRun {
  constructor() { this.p = 1; this.done = true; this.to = 0; this.gapTo = 0; this.ionic = true; }
  reset() { this.p = 1; this.done = true; this.to = 0; this.gapTo = 0; this.ionic = true; }
  start(to, gapTo, ionic = true) { this.p = 0; this.done = false; this.to = to; this.gapTo = gapTo; this.ionic = ionic; }
  step(d) {
    if (this.done) return null;
    this.p = Math.min(1, this.p + d / 1.7);
    if (this.p >= 1) { this.p = 1; this.done = true; return 'end'; }
    return null;
  }
  get shift() { return this.to * easeOut(this.p / 0.45); }
  get gap() { return this.gapTo * Math.max(0, (this.p - 0.45) / 0.55); }
  get clash() { return this.gapTo || !this.ionic ? 0 : clashAt(this.shift); }
}

// -- Drawing: atoms in the lattice --------------------------------------------------------

/**
 * A charge badge: a small disc in the charge colour with the sign struck
 * through it in --sim-bg-deep, so it keeps its contrast in both themes. Drawn,
 * not typed, so it never fights the labels for room.
 */
export function drawSign(ctx, c, x, y, sign) {
  const col = chargeColour(c, sign);
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (sign === PLUS) {
    ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y);
    ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4);
  } else {
    ctx.moveTo(x - 4.5, y); ctx.lineTo(x + 4.5, y);
  }
  ctx.stroke();
}

/**
 * One atom of the lattice as a character: flat fill, cushion shade, highlight,
 * two eyes, a mouth, and a charge badge when it is an ion.
 * o: { sign, mood, t, ph, sway }.
 */
export function drawIon(ctx, c, x, y, r, kind, o = {}) {
  const col = ionColour(c, kind);
  const sway = o.sway ?? 0;
  const px = x + Math.sin(o.t * 2.4 + (o.ph ?? 0)) * sway;
  ctx.beginPath();
  ctx.arc(px, y + r * 0.1, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, px - r * 0.34, y - r * 0.4, r * 0.28, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  const ink = darken(col, 0.8);
  const strained = o.mood === 'strain';
  for (const s of [-1, 1]) {
    if (o.mood === 'jolt') {
      ellipse(ctx, px + s * r * 0.32, y - r * 0.04, r * 0.16, r * 0.2);
      ctx.fillStyle = ink;
      ctx.fill();
    } else if (strained) {
      ctx.beginPath();
      ctx.moveTo(px + s * r * 0.46, y - r * 0.16);
      ctx.lineTo(px + s * r * 0.22, y - r * 0.04);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, px + s * r * 0.3, y - r * 0.02, r * 0.11, r * 0.15);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (o.mood === 'strain') ctx.arc(px, y + r * 0.42, r * 0.18, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (o.mood === 'jolt') ctx.arc(px, y + r * 0.36, r * 0.15, 0, Math.PI * 2);
  else ctx.arc(px, y + r * 0.26, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (o.sign) drawSign(ctx, c, px - r * 0.52, y - r * 0.48, o.sign);
}

/**
 * The body of the block, seen from inside: a flat slab with a cushion under it
 * and one soft sheen across the top. The magnified panel is drawn as one of
 * these, so the lattice always sits in something.
 */
export function drawMatrix(ctx, c, x, y, w, h) {
  const col = mix(c.bgSurface, c.glass, 0.13);
  rr(ctx, x, y + 5, w, h, 13);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  rr(ctx, x, y, w, h, 13);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  rr(ctx, x, y, w, h, 13);
  ctx.clip();
  ctx.fillStyle = alpha(lighten(col, 0.5), 0.18);
  ctx.fillRect(x, y, w, h * 0.16);
  ctx.restore();
}

/** What the block is made of, as two chained chips at (x, y). */
export function drawIonLegend(ctx, c, x, y, mat) {
  if (mat === 'copper') {
    pill(ctx, c, 'loose, shared electrons', x, y, { bg: c.warning, size: 13, align: 'left' });
    return;
  }
  let px = x;
  px += pill(ctx, c, 'sodium: +', px, y, { bg: c.s5, size: 13, align: 'left' }).w + 8;
  pill(ctx, c, 'chlorine: ' + MINUS, px, y, { bg: c.s3, size: 13, align: 'left' });
}

let CLOUD = null;
function cloud() {
  if (!CLOUD) {
    const rnd = mulberry32(7);
    CLOUD = Array.from({ length: 34 }, () => ({ u: rnd(), v: rnd(), s: 0.5 + rnd() * 0.9, a: rnd() * 6.3 }));
  }
  return CLOUD;
}

/** Copper's outer electrons: loose, shared, drifting between the rows. */
export function drawElectronCloud(ctx, c, x0, y0, w, h, t, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  for (const e of cloud()) {
    const x = x0 + (((e.u + t * 0.014 * e.s) % 1) + 1) % 1 * w;
    const y = y0 + e.v * h + Math.sin(t * 1.3 + e.a) * 5;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
  ctx.restore();
}

/** The repulsion where like charges meet: a halo and two arrows pushing apart. */
export function drawClash(ctx, c, x, y, k, t) {
  if (k <= 0.02) return;
  const a = 0.16 + 0.3 * k;
  ctx.beginPath();
  ctx.arc(x, y, 16 + 16 * k, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.s6, a * (0.8 + 0.2 * Math.sin(t * 9)));
  ctx.fill();
  const d = 12 + 12 * k;
  arrow(ctx, x - d - 8, y, x - d, y, c.s6, 4);
  arrow(ctx, x + d + 8, y, x + d, y, c.s6, 4);
}

/**
 * The magnified lattice inside PANEL. o: { mat, shift, gap, clash, t, dimTop }
 * The top two rows slide; when the crystal cracks, the halves pull apart.
 */
export function drawLattice(ctx, c, o) {
  const salt = o.mat === 'salt';
  const sh = o.shift ?? 0;
  const gap = o.gap ?? 0;
  const clash = o.clash ?? 0;
  const t = o.t ?? 0;
  const gx = -sh * LATTICE.dx * 0.5;      // the block is shoved along too
  const up = -gap * 16;
  const down = gap * 6;
  const shear = gap * 18;
  if (gap > 0.01) {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, gap * 1.4);
    const x0 = PANEL.x + 16, x1 = PANEL.x + PANEL.w - 16;
    const zig = (px) => SLIP_Y + 2.2 * Math.sin(px * 0.42);
    ctx.strokeStyle = alpha(c.warning, 0.09);
    ctx.lineWidth = 10 + 10 * gap;
    ctx.beginPath();
    ctx.moveTo(x0, zig(x0));
    for (let px = x0 + 6; px <= x1; px += 6) ctx.lineTo(px, zig(px));
    ctx.stroke();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
  if (!salt) {
    rr(ctx, PANEL.x + 20, PANEL.y + 30, PANEL.w - 40, PANEL.h - 62, 12);
    ctx.fillStyle = alpha(c.warning, 0.09);
    ctx.fill();
  }
  drawElectronCloud(ctx, c, PANEL.x + 24, PANEL.y + 34, PANEL.w - 48, PANEL.h - 74, t, salt ? 0 : 0.75);
  for (let j = 0; j < LATTICE.rows; j++) {
    const top = j <= 1;
    const dxo = gx + (top ? sh * LATTICE.dx + shear : -shear);
    const dyo = top ? up : down;
    for (let i = 0; i < LATTICE.cols; i++) {
      const kind = salt ? ionAt(i, j) : 'cu';
      const strain = top && clash > 0.4 && (i === 2 || i === 3 || i === 4);
      drawIon(ctx, c, cellX(i) + dxo, cellY(j) + dyo, LATTICE.r, kind, {
        sign: salt ? (kind === 'na' ? PLUS : MINUS) : null,
        mood: strain ? 'strain' : gap > 0.2 ? 'jolt' : 'calm',
        sway: 1.4 * sh,
        ph: i * 0.7 + j * 1.3,
        t,
      });
    }
  }
  if (clash > 0.02) {
    for (const i of CLASH_COLS) {
      drawClash(ctx, c, cellX(i) + gx + sh * LATTICE.dx, SLIP_Y, clash, t);
    }
  }
}

// -- The hammer, the board, the block --------------------------------------------------------

/** A claw hammer: steel head on a wooden handle, rotated about the head. */
export function drawHammer(ctx, c, x, y, ang) {
  const steel = mix(c.labelMuted, c.stroke, 0.3);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  // handle
  ctx.beginPath();
  ctx.moveTo(16, -4);
  ctx.quadraticCurveTo(62, -20, 102, -58);
  ctx.strokeStyle = darken(c.wood, 0.4);
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.quadraticCurveTo(62, -22, 102, -60);
  ctx.strokeStyle = c.wood;
  ctx.lineWidth = 9;
  ctx.stroke();
  // head, with a claw on the left
  rr(ctx, -26, -14, 52, 28, 6);
  ctx.fillStyle = darken(steel, 0.4);
  ctx.fill();
  rr(ctx, -28, -16, 52, 28, 6);
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-28, -14);
  ctx.quadraticCurveTo(-46, -8, -42, 6);
  ctx.quadraticCurveTo(-34, 0, -28, 0);
  ctx.closePath();
  ctx.fillStyle = darken(steel, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-28, -16);
  ctx.quadraticCurveTo(-46, -10, -42, 4);
  ctx.quadraticCurveTo(-34, -2, -28, -2);
  ctx.closePath();
  ctx.fillStyle = steel;
  ctx.fill();
  ellipse(ctx, -10, -10, 13, 4, -0.08);
  ctx.fillStyle = lighten(steel, 0.5);
  ctx.fill();
  ctx.restore();
}

const BLOCKS = 7;
let SCATTER = null;
function scatter() {
  if (!SCATTER) {
    const rnd = mulberry32(3);
    SCATTER = Array.from({ length: BLOCKS }, (_, i) => {
      const a = (i / BLOCKS) * Math.PI * 2;
      return { a, d: 20 + rnd() * 15, r: (rnd() - 0.5) * 0.9, s: 0.7 + rnd() * 0.5 };
    });
  }
  return SCATTER;
}

/**
 * What the board looks like from the kitchen side: a lump of rock salt, or a
 * small square of copper sheet. o: { mat, split (0..1), dent (px), t }.
 */
export function drawBlock(ctx, c, x, y, o) {
  const salt = o.mat !== 'copper';
  const split = o.split ?? 0;
  const dent = o.dent ?? 0;
  const s = salt ? 26 : 46;
  if (salt && split > 0.02) {
    for (const b of scatter()) {
      const px = x + Math.cos(b.a) * b.d * split;
      const py = y + Math.sin(b.a) * b.d * 0.5 * split;
      ctx.save();
      ctx.globalAlpha *= Math.min(1, 1.6 * split);
      ctx.translate(px, py);
      ctx.rotate(b.r * split);
      cube(ctx, c, -b.s * s * 0.5, -b.s * s * 0.5, b.s * s, b.s * s);
      ctx.restore();
    }
    return;
  }
  if (salt) {
    const w = 54 * (1 + 0.06 * Math.sin((o.t ?? 0) * 6));
    cube(ctx, c, x - 27, y - 27, w, 54, salt);
    return;
  }
  copperSheet(ctx, c, x - 34, y - 24, 68, 48, dent);
}

function cube(ctx, c, x, y, w, h, salt) {
  const col = salt === false ? c.s8 : c.glass;
  rr(ctx, x + 3, y + 4, w, h, 7);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 7);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x + w * 0.3, y + h * 0.24, w * 0.18, h * 0.09, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = darken(col, 0.28);
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (salt === false) {
    ctx.moveTo(x + w * 0.3, y + h * 0.34);
    ctx.lineTo(x + w - 6, y + h * 0.2);
  } else {
    ctx.moveTo(x + 6, y + h * 0.42);
    ctx.lineTo(x + w * 0.52, y + h * 0.36);
    ctx.lineTo(x + w - 6, y + h * 0.5);
    ctx.moveTo(x + w * 0.52, y + h * 0.36);
    ctx.lineTo(x + w * 0.52, y + h - 6);
  }
  ctx.stroke();
  ctx.restore();
}

function copperSheet(ctx, c, x, y, w, h, dent) {
  const col = c.s8;
  const top = (px) => {
    const u = (px - x) / w;
    return y + dent * 2 * Math.sin(Math.PI * Math.max(0, Math.min(1, u)));
  };
  const path = (oy) => {
    ctx.beginPath();
    ctx.moveTo(x, top(x) + oy);
    for (let px = x; px <= x + w; px += 4) ctx.lineTo(px, top(px) + oy);
    ctx.lineTo(x + w, y + h + oy);
    ctx.lineTo(x, y + h + oy);
    ctx.closePath();
  };
  path(4);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  path(0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x + w * 0.26, y + 9, w * 0.17, 3.5, -0.25);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  if (dent > 0.4) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = darken(col, 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    for (let px = x + 4; px <= x + w; px += 4) ctx.lineTo(px, top(px) - 5);
    ctx.stroke();
    ctx.restore();
  }
}

// -- Small furniture: the force gauge, the frame pips, the record ----------------------------

/**
 * The hammer force: the label and the number on one row, the five pips below.
 * o: { col, w (row width), size }
 */
export function drawForce(ctx, c, x, y, force, o = {}) {
  const w = o.w ?? 184;
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, o.size ?? 13);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('hammer force', x, y);
  pill(ctx, c, `force ${force}`, x + w, y, { bg: o.col ?? c.accent, size: 15, align: 'right' });
  for (let i = 0; i < FORCE_MAX; i++) {
    const px = x + 7 + i * 18;
    ctx.beginPath();
    ctx.arc(px, y + 30, 7, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.labelMuted, 0.15);
    ctx.fill();
    if (i < force) {
      ctx.beginPath();
      ctx.arc(px, y + 28, 7, 0, Math.PI * 2);
      ctx.fillStyle = o.col ?? c.accent;
      ctx.fill();
    }
  }
}

/** Eight pips: how far the strike has been stepped or played. */
export function drawFramePips(ctx, c, x, y, n) {
  for (let i = 0; i < FRAMES; i++) {
    const px = x + i * 13;
    rr(ctx, px, y - 4, 9, 8, 3);
    ctx.fillStyle = i < n ? c.warning : darken(c.labelMuted, 0.25);
    ctx.fill();
  }
}

/** The learner's record: up to three strikes, material, force and what happened. */
export function drawStrikeLog(ctx, c, x, y, w, rows, o = {}) {
  const h = 28 + Math.max(1, rows.length) * 20;
  drawCardBox(ctx, c, x, y, w, h);
  pill(ctx, c, 'your strikes', x + 12, y + 15, { bg: c.labelMuted, size: 13, align: 'left' });
  if (!rows.length) {
    pill(ctx, c, 'no strikes yet', x + w - 12, y + 15, { bg: c.labelMuted, size: 13, align: 'right' });
    return h;
  }
  rows.forEach((r, i) => {
    const ry = y + 36 + i * 20;
    const col = r.out === 'splits' ? c.s6 : r.mat === 'copper' ? c.s8 : c.labelMuted;
    let px = x + 14;
    px += pill(ctx, c, `${r.mat} \u00b7 ${r.force}`, px, ry, { bg: c.labelMuted, size: 14, align: 'left' }).w + 8;
    pill(ctx, c, r.out, px, ry, { bg: col, size: 14, align: 'left' });
  });
  return h;
}

// -- The octet atom, the Hill, the pickle jar -------------------------------------------------

/**
 * One atom with its shells, drawn the way the lesson needs it.
 * o: { shells: [2, 8, 1], r0, dr, e (electron size), t, phase, ring (0..1 glow
 *      when the outer shell is full), lone (highlight the single outer electron) }
 */
export function drawOctet(ctx, c, sym, x, y, o = {}) {
  const shells = o.shells ?? [2, 8, 1];
  const r0 = o.r0 ?? 20;
  const dr = o.dr ?? 30;
  const e = o.e ?? 5;
  const t = o.t ?? 0;
  const col = atomCol(c, sym);
  const outer = shells.length - 1;
  const full = shells[outer] === 8;
  if (o.ring) {
    ctx.beginPath();
    ctx.arc(x, y, r0 + outer * dr + 12, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.good, 0.35 + 0.4 * o.ring);
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  for (let i = 0; i < shells.length; i++) {
    const R = r0 + i * dr;
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.labelMuted, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
    const m = Math.min(shells[i], 8);
    for (let j = 0; j < m; j++) {
      const spin = (i === outer && o.lone) ? 0 : t * (0.32 - i * 0.06);
      const a = (j / m) * Math.PI * 2 + spin + (o.phase ?? 0);
      const ex = x + Math.cos(a) * R;
      const ey = y + Math.sin(a) * R;
      if (i === outer && o.lone && m === 1) {
        ctx.beginPath();
        ctx.arc(ex, ey, e + 4, 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.warning, 0.3);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(ex, ey, i === outer ? e : e - 0.6, 0, Math.PI * 2);
      ctx.fillStyle = i === outer ? c.warning : c.labelMuted;
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(x, y + 3, 13, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 4.5, y - 5, 4, 2.4, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  pill(ctx, c, o.label ?? sym, x, y + r0 + outer * dr + 24, { bg: col, size: 15 });
  if (full && o.eight !== false) pill(ctx, c, 'eight', x + 34, y - r0 - outer * dr + 4, { bg: c.good, size: 14 });
  return { r: r0 + outer * dr };
}

/** The Hill with its low place: dip in px (0 is a flat plain). Returns y(x). */
export function drawHill(ctx, c, box, dip, o = {}) {
  const col = o.col ?? c.s3;
  const x0 = box.x, x1 = box.x + box.w, y0 = box.y, yb = box.y + box.h;
  const y = (x) => y0 + dip * Math.sin((Math.PI * (x - x0)) / (x1 - x0)) ** 2;
  ctx.beginPath();
  ctx.moveTo(x0, y(x0));
  for (let x = x0; x <= x1; x += 5) ctx.lineTo(x, y(x));
  ctx.lineTo(x1, yb);
  ctx.lineTo(x0, yb);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, col, 0.22);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0, y(x0));
  for (let x = x0; x <= x1; x += 5) ctx.lineTo(x, y(x));
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  if (o.plain) {
    ctx.save();
    ctx.setLineDash([8, 7]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0 - 52);
    ctx.lineTo(x1, y0 - 52);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.45);
    for (let x = x0 + 14; x < x1; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x, y0 - 56);
      ctx.lineTo(x, y0 - 48);
      ctx.stroke();
    }
    ctx.restore();
  }
  return y;
}

/** A ball resting on the Hill at x, with a chip label. */
export function drawHillBall(ctx, c, x, y, r, col, label) {
  ctx.beginPath();
  ctx.arc(x, y + r * 0.12, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.38, r * 0.26, r * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (label) pill(ctx, c, label, x, y - r - 14, { bg: col, size: 14 });
}

/**
 * Ajji's pickle jar. k = 1 while the octet holds, 0 once Kabir's rule has
 * taken it away: the crystals fade and only pale sand is left.
 */
export function drawSandJar(ctx, c, x, y, k, o = {}) {
  const w = 128, h = 140;
  const box = jarBox(x, y, w, h);
  const sand = mix(c.wood, c.bgSurface, 0.42);
  const top = y - 54;
  ctx.save();
  rr(ctx, box.x0 + 7, top, w - 14, 54, 6);
  ctx.fillStyle = mix(sand, c.glass, 0.8 * k);
  ctx.fill();
  if (k > 0.02) {
    ctx.globalAlpha *= k;
    for (let i = 0; i < 12; i++) {
      const px = box.x0 + 12 + (i % 5) * 21 + ((i * 7) % 7);
      const py = top + 8 + Math.floor(i / 5) * 12;
      cube(ctx, c, px, py, 9, 9, true);
    }
  }
  ctx.restore();
  drawJar(ctx, c, box, 0, { neck: o.neck !== false });
  if (k < 0.98) {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (1 - k) * 2);
    pill(ctx, c, 'sand-coloured nothing', x, y + 20, { bg: mix(c.wood, c.bgSurface, 0.15), size: 14 });
    ctx.restore();
  }
}

/** A small object on a card for the what-if: water, rust, copper oxide. */
export function drawThingTile(ctx, c, kind, x, y, k) {
  const gone = k;
  if (kind === 'water') {
    const col = gone > 0.5 ? mix(c.water, c.labelMuted, 0.7) : c.water;
    ctx.beginPath();
    ctx.moveTo(x - 15, y - 22);
    ctx.lineTo(x + 15, y - 22);
    ctx.lineTo(x + 11, y + 20);
    ctx.lineTo(x - 11, y + 20);
    ctx.closePath();
    ctx.fillStyle = alpha(col, gone > 0.5 ? 0 : 0.55);
    ctx.fill();
    ctx.strokeStyle = gone > 0.5 ? mix(c.glass, c.labelMuted, 0.6) : c.glass;
    ctx.lineWidth = 3;
    ctx.stroke();
    return;
  }
  if (kind === 'rust') {
    const col = gone > 0.5 ? mix(c.labelMuted, c.waste, 0.4) : c.labelMuted;
    rr(ctx, x - 4, y - 24, 8, 46, 4);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, x - 5, y - 26, 10, 46, 4);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 28, 11, Math.PI, 0);
    ctx.fill();
    if (gone < 0.5) {
      const rc = mix(c.s8, c.waste, 0.4);
      for (const [dx, dy, r] of [[-7, -8, 5], [4, 2, 6], [-2, 14, 4]]) {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        ctx.fillStyle = rc;
        ctx.fill();
      }
    }
    return;
  }
  // copper oxide: a copper square with a dark oxide skin over it
  copperSheet(ctx, c, x - 22, y - 18, 44, 34, 0);
  if (gone < 0.5) {
    rr(ctx, x - 20, y - 16, 40, 30, 6);
    ctx.fillStyle = darken(c.waste, 0.3);
    ctx.fill();
  }
}

/** A drawn cross, for the what-if's missing things. */
export function crossMark(ctx, c, x, y, r, col) {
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
