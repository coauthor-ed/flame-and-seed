/**
 * StickSignalSwitchKit - the colony, its cells, its two tests and the readout
 * strip, shared by the three scenes of L07-05-01. Not a scene: nothing here
 * extends StoryScene and no scene class is exported.
 *
 * The model is a clump of the moong's own cells on a soil bed. Three dials -
 * stick, signal, switches - decide what it is:
 *   stick off  : one cell, and it drifts apart when it divides (still 0.05 mm)
 *   stick on   : a clump. Every cell does every job, so the core is starved by
 *                the surface rule and the clump stops at 1.0 mm.
 *   + switches : surface cells make a coat, inner cells store, base cells grip.
 *                The body keeps growing in a shape and reaches 12 mm.
 *
 * Drawn sizes (BALL_R, BODY_W, BODY_H) are NOT to scale: a 1 mm ball and a 12 mm
 * body cannot both be drawn usefully in one frame. Every scene says the true
 * millimetres in a chip, and drawScalePair() puts the two silhouettes side by
 * side at one honest scale so the real 12 times is visible.
 *
 * The cells inside are drawn far bigger than life so the jobs can be seen; a
 * real cell of this tissue is CELL_UM across. Randomness is seeded (mulberry32),
 * so two colonies differ only in what the dials say.
 */
import {
  W, rr, ellipse, pill, alpha, mix, lighten, darken, font,
  drawWall, sparkle, mulberry32, outBack,
} from '../shared/StoryKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';

export { drawSeed };

// -- Numbers (the scene's own) ------------------------------------------------

export const CELL_UM = 50;              // a young plant cell, across
export const CELL_MM = 0.05;            // one cell of the moong, 50 um. CELL_UM and
                                        // CELL_MM are the same cell: keep them in step,
                                        // so the count and the size chip cannot disagree.
export const CLUMP_MM = 1.0;            // an all-alike clump stops here
export const BODY_MM = 12.0;            // cells with different jobs keep going
export const GROW_S = 6.5;              // one growth run
export const WAVE_S = 2.0;              // the warning crosses the body in this long
export const PAIR_PX_MM = 9;            // the honest side-by-side scale strip

// -- Where things sit on the 680 x 520 stage ----------------------------------

export const COL_X = 230;               // the colony stands here
export const GROUND = 424;              // the soil line
export const BALL_R = 42;               // drawn radius of the 1 mm clump
export const BODY_W = 78;               // drawn width of the 12 mm body
export const BODY_H = 216;              // drawn height
export const PANEL = { x: 452, w: 212, y: 56, h: 414 };
export const SOIL = { y: GROUND, h: 64 };
export const SCALE_PAIR = { x: 36, base: 416, chipX: 68 };
export const MOONG = { x: 400, s: 1.25 };

// -- The three dials ------------------------------------------------------------

export const ABIL = ['stick', 'signal', 'switches'];
export const ABIL_LABEL = { stick: 'stick', signal: 'signal', switches: 'switches' };

/** What the colony can do, per dial. Short, so they fit one readout row. */
export const CAN = {
  yes: { stick: 'harder to eat', signal: 'far side warned', switches: 'one job each' },
  no: { stick: 'one cell, drifts', signal: 'no warning', switches: 'all of them' },
};


/** The exact dial combination, e.g. '110' for stick + signal. The log keys on it. */
export function powerKey(p) {
  return `${p.stick ? 1 : 0}${p.signal ? 1 : 0}${p.switches ? 1 : 0}`;
}

// short enough that a log row and its millimetres never collide
const LADDER = {
  '000': 'none', '100': 'stick', '110': 'stick+signal', '111': 'all three',
  '010': 'signal', '001': 'switches', '101': 'stick+switch', '011': 'sig+switches',
};
export const POWER_LABEL = LADDER;

/** The three worlds the slide names, in the order the dials are turned on. */
export const LADDER_KEYS = ['100', '110', '111'];

/** Only the dials that are on, so the chip always matches the cards. */
export function powerText(p) {
  const on = [];
  if (p.stick) on.push('stick');
  if (p.signal) on.push('signal');
  if (p.switches) on.push('switches');
  return on.length ? on.join(' \u00b7 ') : 'nothing on';
}

/** The size the colony reaches, as a string the learner can read. */
export function mmText(p) {
  if (!p.stick) return `${CELL_MM.toFixed(2)} mm`;
  return p.switches ? `${BODY_MM} mm` : `${CLUMP_MM.toFixed(1)} mm`;
}

/** How many cells of CELL_UM fill that volume. The clump is a ball, the body a column. */
export function cellCount(p, split = 0) {
  if (!p.stick) return split > 0.5 ? 2 : 1;
  const r = (CLUMP_MM * 1000) / 2;
  const v = p.switches
    ? Math.PI * 1000 ** 2 * (BODY_MM * 1000) + (4 / 3) * Math.PI * 1000 ** 3
    : (4 / 3) * Math.PI * r ** 3;
  return Math.round(v / ((4 / 3) * Math.PI * (CELL_UM / 2) ** 3));
}

export function countText(n) {
  if (n < 1000) return `${n}`;
  if (n < 1e6) return `${Math.round(n / 1000)} thousand`;
  return `${(n / 1e6).toFixed(1)} million`;
}

export function jobCol(c, job) {
  if (job === 'coat') return c.s3;
  if (job === 'store') return c.s2;
  if (job === 'grip') return c.s5;
  if (job === 'starved' || job === 'dead') return mix(c.bgDeep, c.stroke, 0.5);
  return c.mold;
}

// -- Backdrop -------------------------------------------------------------------

/** The verandah: the warm kitchen wall, a sunlit corner, the soil bed on the floor. */
export function drawVerandah(ctx, c, t, o = {}) {
  drawWall(ctx, c);
  const sun = o.sun || 0;
  if (sun > 0.01) {
    drawSun(ctx, c, 58, 46, 18, t, sun);
    const g = ctx.createLinearGradient(0, 40, 0, GROUND);   // real light, so a soft beam
    g.addColorStop(0, alpha(c.warning, 0.2 * sun));
    g.addColorStop(1, alpha(c.warning, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(30, 40); ctx.lineTo(88, 40); ctx.lineTo(300, GROUND); ctx.lineTo(20, GROUND);
    ctx.closePath();
    ctx.fill();
  }
  drawSoil(ctx, c, 0, W, SOIL.y, t);
}

/** The sun coming out for a dry day. */
export function drawSun(ctx, c, x, y, r, t, k = 1) {
  ctx.save();
  ctx.globalAlpha *= k;
  const pulse = 1 + 0.04 * Math.sin(t * 2.2);
  ctx.beginPath();
  ctx.arc(x, y + 3, r * pulse, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.22, r * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.warning, 0.55);
  ctx.fill();
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + t * 0.25;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 1.28, y + Math.sin(a) * r * 1.28);
    ctx.lineTo(x + Math.cos(a) * r * 1.62, y + Math.sin(a) * r * 1.62);
    ctx.stroke();
  }
  ctx.restore();
}

/** The soil bed: a flat band, a darker cushion, a lighter crust and a few stones. */
export function drawSoil(ctx, c, x0, x1, y, t) {
  const h = SOIL.h;
  const top = darken(mix(c.waste, c.wood, 0.42), 0.24);
  rr(ctx, x0, y + 4, x1 - x0, h, 10);
  ctx.fillStyle = darken(top, 0.4);
  ctx.fill();
  rr(ctx, x0, y, x1 - x0, h, 10);
  ctx.fillStyle = top;
  ctx.fill();
  rr(ctx, x0 + 4, y + 2, x1 - x0 - 8, 9, 5);
  ctx.fillStyle = lighten(top, 0.24);
  ctx.fill();
  for (let i = 0; i < 11; i += 1) {
    const px = x0 + 26 + ((i * 97) % (x1 - x0 - 60));
    const py = y + 22 + ((i * 53) % (h - 34));
    ctx.beginPath();
    ctx.ellipse(px, py, 5 + (i % 3), 3.4 + (i % 2), 0, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? darken(top, 0.3) : lighten(top, 0.16);
    ctx.fill();
  }
  for (let i = 0; i < 5; i += 1) {
    const gx = x0 + 18 + ((i * 149) % (x1 - x0 - 40));
    const sway = Math.sin(t * 1.6 + i) * 2.5;
    ctx.strokeStyle = lighten(c.mold, 0.25);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(gx, y + 6);
      ctx.quadraticCurveTo(gx + s * 6 + sway, y - 8, gx + s * 13 + sway, y - 15);
      ctx.stroke();
    }
  }
}

/** The real moong on the soil, for scale and for the story. */
export function drawMoong(ctx, c, x, y, s, t) {
  drawSeed(ctx, c, x, y, s, t, { root: 0.85, shoot: 0.55, glow: false, crack: 0.8, ang: 0.1 });
}

// -- One cell --------------------------------------------------------------------

/**
 * A cell of the colony: cushion shade, flat body, a cell wall, a highlight, a
 * nucleus, and a face on the ones you can see. o: { face, dead, lit, ph, t }.
 */
export function drawCell(ctx, c, x, y, r, col, o = {}) {
  const t = o.t ?? 0;
  const ph = o.ph ?? 0;
  const bob = o.face ? Math.sin(t * 1.4 + ph) * r * 0.045 : 0;
  const cy = y + bob;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, cy + r * 0.14, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (r >= 7) {
    ctx.strokeStyle = lighten(col, 0.55);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, cy, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();
  }
  ellipse(ctx, x - r * 0.34, cy - r * 0.4, r * 0.3, r * 0.17, -0.55);
  ctx.fillStyle = lighten(col, 0.62);
  ctx.fill();
  // nucleus
  ctx.beginPath();
  ctx.arc(x + r * 0.14, cy + r * 0.16, r * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + r * 0.06, cy + r * 0.08, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fill();
  if (o.lit > 0.01) {
    ctx.strokeStyle = alpha(c.accent, Math.min(0.95, o.lit));
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, cy, r * 1.02, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (o.face && r >= 9) {
    const ex = r * 0.33, ey = -r * 0.14, er = r * 0.19;
    if (o.dead) {
      ctx.strokeStyle = darken(col, 0.7);
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + s * ex - er, cy + ey - er);
        ctx.lineTo(x + s * ex + er, cy + ey + er);
        ctx.moveTo(x + s * ex + er, cy + ey - er);
        ctx.lineTo(x + s * ex - er, cy + ey + er);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, cy + r * 0.36, r * 0.18, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    } else {
      for (const s of [-1, 1]) {
        ellipse(ctx, x + s * ex, cy + ey, er, er * 1.1);
        ctx.fillStyle = lighten(col, 0.92);
        ctx.fill();
        ellipse(ctx, x + s * ex + er * 0.28, cy + ey + er * 0.2, er * 0.52, er * 0.6);
        ctx.fillStyle = darken(col, 0.82);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(x, cy + r * 0.22, r * 0.19, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.strokeStyle = darken(col, 0.66);
      ctx.lineWidth = 2.2;
      ctx.stroke();
      for (const s of [-1, 1]) {
        ellipse(ctx, x + s * r * 0.62, cy + r * 0.16, r * 0.13, r * 0.075);
        ctx.fillStyle = alpha(lighten(col, 0.4), 0.45);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// -- The caterpillar -------------------------------------------------------------

/** A caterpillar walking left, head at x, body trailing right. o: { chew, blocked } */
export function drawCaterpillar(ctx, c, x, y, s, t, o = {}) {
  const col = o.dead ? mix(c.bgDeep, c.stroke, 0.5) : c.s3;
  const chew = o.chew ?? 0;
  const leg = Math.sin(t * 9) * 1.6;
  ctx.save();
  for (let i = 4; i >= 1; i -= 1) {
    const r = (8 + (4 - i) * 2.1) * s;
    const px = x + i * 15 * s, py = y + (i % 2 ? leg : -leg) * 0.5;
    ctx.beginPath();
    ctx.arc(px, py + r * 0.2, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? darken(col, 0.12) : col;
    ctx.fill();
    ellipse(ctx, px + r * 0.3, py - r * 0.4, r * 0.32, r * 0.18, 0.5);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
    ctx.strokeStyle = darken(col, 0.5);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(px + sgn * r * 0.5, py + r * 0.7);
      ctx.lineTo(px + sgn * r * 0.8, py + r * 1.25);
      ctx.stroke();
    }
  }
  const hr = 13 * s;
  ctx.beginPath();
  ctx.arc(x, y + hr * 0.2, hr, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, hr, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.12);
  ctx.fill();
  ellipse(ctx, x - hr * 0.34, y - hr * 0.42, hr * 0.3, hr * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // antennae, leaning the way it walks
  ctx.strokeStyle = darken(col, 0.45);
  ctx.lineWidth = 2;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x - hr * 0.7, y + sgn * hr * 0.3);
    ctx.quadraticCurveTo(x - hr * 1.5, y + sgn * hr * 1.1, x - hr * 1.3, y + sgn * hr * 1.7);
    ctx.stroke();
  }
  for (const sgn of [-1, 1]) {
    ellipse(ctx, x - hr * 0.42, y + sgn * hr * 0.32, hr * 0.19, hr * 0.2);
    ctx.fillStyle = lighten(col, 0.9);
    ctx.fill();
    ellipse(ctx, x - hr * 0.5, y + sgn * hr * 0.34, hr * 0.1, hr * 0.11);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  const open = 2 + chew * 6;
  ctx.beginPath();
  ctx.arc(x - hr * 0.62, y, open, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.75);
  ctx.fill();
  if (o.blocked) sparkle(ctx, x - hr * 1.7, y - hr * 1.1, 8, c.warning);
  ctx.restore();
}

// -- The honest size pair ---------------------------------------------------------

/**
 * The 1 mm clump and the 12 mm body at ONE scale, so the real 12 times shows.
 * They stand side by side on one baseline with a clear gap, never one inside
 * the other: at 9 px a millimetre the 1 mm ball is only 9 px across, so drawn
 * inside the 12 mm column it read as a dot at the foot of a post, and the two
 * silhouettes came out nearly the same width.
 */
export function drawScalePair(ctx, c, t) {
  const x = SCALE_PAIR.x, base = SCALE_PAIR.base;
  const px = PAIR_PX_MM;
  const ballR = (CLUMP_MM * px) / 2;
  const bodyH = BODY_MM * px;
  const bodyW = 14;
  const bx = x + 36;                    // the ball's own patch of ground
  const ruleX = x - 16;                 // the bracket, clear of the seedling
  ctx.save();
  // the 12 mm body, drawn as a small seedling
  ctx.beginPath();
  ctx.ellipse(x + 1, base - bodyH * 0.5, bodyW / 2 + 1.5, bodyH / 2 + 1.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s3, 0.3);
  ctx.fill();
  rr(ctx, x - bodyW / 2, base - bodyH, bodyW, bodyH, 5);
  ctx.fillStyle = c.s3;
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + sgn * 7, base - bodyH - 3, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.mold;
    ctx.fill();
  }
  // the 1 mm clump, on the same baseline, beside the body and not inside it
  ctx.beginPath();
  ctx.arc(bx, base - ballR + 1, ballR + 1, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.mold, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx, base - ballR, ballR, 0, Math.PI * 2);
  ctx.fillStyle = c.mold;
  ctx.fill();
  // the ground they both stand on, and the bracket that measures the body
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ruleX - 4, base + 2); ctx.lineTo(bx + 16, base + 2);
  ctx.stroke();
  ctx.strokeStyle = alpha(c.labelMuted, 0.75);
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(ruleX, base); ctx.lineTo(ruleX, base - bodyH - 8);
  ctx.moveTo(ruleX - 3, base); ctx.lineTo(ruleX + 3, base);
  ctx.moveTo(ruleX - 3, base - bodyH - 8); ctx.lineTo(ruleX + 3, base - bodyH - 8);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  // each label sits beside the shape it names, and clear of the other one
  pill(ctx, c, '12 mm', x + bodyW / 2 + 5, base - bodyH / 2 - 4, { bg: c.s3, size: 14, align: 'left' });
  pill(ctx, c, '1 mm', bx + ballR + 7, base - 10, { bg: c.mold, size: 14, align: 'left' });
  pill(ctx, c, 'same scale', x - 20, base - bodyH - 30, { bg: c.labelMuted, size: 14, align: 'left' });
}

// -- The model ---------------------------------------------------------------------

/** Packed cells on a hex lattice. Ball: identical cells. Body: three jobs. */
function buildCells(p) {
  const rnd = mulberry32(11);
  const out = [];
  if (!p.stick) {
    out.push({ x: 0, y: -34, r: 34, job: 'all', face: true, delay: 0, ph: 0.4 });
    return out;
  }
  if (!p.switches) {
    const r = 11, step = r * 1.74;
    for (let row = -3; row <= 3; row += 1) {
      const y = row * step * 0.87;
      const off = row & 1 ? step / 2 : 0;
      for (let x = -4 * step + off; x <= 4 * step + 0.01; x += step) {
        const d = Math.hypot(x, y);
        if (d > BALL_R - r * 0.6) continue;
        out.push({
          x, y, r, ph: rnd() * 6.28,
          job: d < BALL_R * 0.44 ? 'starved' : 'all',
          face: d > BALL_R * 0.52,
          delay: (1 - (y + BALL_R) / (2 * BALL_R)) * 0.34 + rnd() * 0.12,
        });
      }
    }
    return out;
  }
  const r = 10, step = r * 1.74;
  const hw = BODY_W / 2;
  for (let row = 0; row * step * 0.87 <= BODY_H; row += 1) {
    const y = -row * step * 0.87 - r;
    const off = row & 1 ? step / 2 : 0;
    // the body narrows towards the tip, so it reads as a seedling not a post
    const up = Math.max(0, -y - BODY_H * 0.66) / (BODY_H * 0.34);
    const tw = hw * (1 - 0.42 * Math.min(1, up));
    for (let x = -tw + off; x <= tw - 0.01; x += step) {
      if (Math.abs(x) > tw - r * 0.5) continue;
      const base = y > -r * 2.7;
      const edge = Math.abs(x) > tw - r * 1.75 || y < -BODY_H + BODY_H * 0.2;
      out.push({
        x, y, r, ph: rnd() * 6.28,
        job: base ? 'grip' : edge ? 'coat' : 'store',
        face: base || edge,
        delay: (1 - (-y) / BODY_H) * 0.42 + rnd() * 0.14,
      });
    }
  }
  return out;
}

/**
 * The colony. reset() sets the three dials and (re)builds the cells; run()
 * grows it; startTest('dry' | 'cat') runs one of the two tests. step() returns
 * the name of a moment that just happened, so the scene can log it and pop a chip.
 */
export class Colony {
  constructor() { this.reset({ stick: false, signal: false, switches: false }); }

  reset(p, grow = false) {
    this.stick = !!p.stick;
    this.signal = !!p.signal;
    this.switches = !!p.switches;
    this.cells = buildCells(this);
    this.g = grow ? 0 : 1;
    this.growing = !!grow;
    this.split = 0;
    this.clock = 0;
    this.test = null;
    this.dryK = 0;
    this.dead = false;
    this.wave = -1;
    this.waveR = 0;
    this.bite = 0;
    this.blocked = false;
    this.regrow = 0;
    this.cat = null;
    this.dryVerdict = null;
    this.catVerdict = null;
    return this;
  }

  get powers() { return { stick: this.stick, signal: this.signal, switches: this.switches }; }
  get busy() { return this.growing || !!this.test; }
  /**
   * The three jobs only exist on a colony that is held together: s04's rule is
   * "cells that stick, signal and flip different switches". A dial turned on
   * with stick off is two free cells, so it must not earn a coat or a job.
   */
  get jobs() { return this.stick && this.switches; }
  /** Half-width of the drawn colony, for the tests and the chips. */
  get halfW() { return this.jobs ? BODY_W / 2 : BALL_R; }
  get topY() { return this.jobs ? -BODY_H : -2 * BALL_R; }

  run() {
    this.test = null;
    this.dryK = 0;
    this.dead = false;
    this.wave = -1;
    this.bite = 0;
    this.blocked = false;
    this.regrow = 0;
    this.cat = null;
    this.dryVerdict = null;
    this.catVerdict = null;
    this.split = 0;
    this.g = 0;
    this.growing = true;
  }

  startTest(kind) {
    if (this.growing || this.test) return;
    this.dryK = 0;
    this.dead = false;
    this.wave = -1;
    this.bite = 0;
    this.blocked = false;
    this.regrow = 0;
    this.cat = null;
    this.test = { kind, t: 0, end: kind === 'dry' ? 4.9 : 5.0 };
  }

  /** Advance by d seconds; returns 'grown' | 'dry:warn' | ... | null. */
  step(d) {
    this.clock += d;
    if (this.growing) {
      this.g = Math.min(1, this.g + d / GROW_S);
      if (!this.stick) this.split = Math.max(0, (this.g - 0.5) / 0.5);
      if (this.g >= 1) { this.growing = false; return 'grown'; }
    }
    const ev = this._test(d);
    if (this.wave >= 0) {
      this.wave += d;
      this.waveR = (this.wave / WAVE_S) * (this.halfW + 20);
      if (this.wave > WAVE_S + 0.8) this.wave = -1;
    }
    if (this.test && this.test.t > this.test.end) { this.test = null; return 'test:end'; }
    return ev;
  }

  _test(d) {
    const T = this.test;
    if (!T) return null;
    const before = T.t;
    T.t += d;
    if (T.kind === 'dry') {
      this.dryK = Math.min(1, T.t / 4.2);
      if (before < 1.3 && T.t >= 1.3) {
        if (this.signal) { this.wave = 0; this.waveR = 0; }
        return 'dry:warn';
      }
      if (before < 3.6 && T.t >= 3.6) return 'dry:answer';
      if (before < 4.4 && T.t >= 4.4) {
        this.dryVerdict = this.jobs ? 'hold' : 'die';
        if (!this.jobs) this.dead = true;
        return 'dry:end';
      }
      return null;
    }
    // caterpillar: it walks in from the right and stops at the colony's edge
    const stop = COL_X + this.halfW + 22;
    this.cat = {
      x: Math.max(stop, 508 - (T.t / 1.9) * (508 - stop)),
      chew: T.t > 1.9 && T.t < 3.5 ? Math.abs(Math.sin(T.t * 5)) : 0,
      blocked: this.jobs && T.t > 2.6,
      gone: T.t > 5.2,
    };
    if (before < 1.9 && T.t >= 1.9) return 'cat:arrive';
    if (T.t < 3.5 && !this.jobs) {
      this.bite = Math.min(1, Math.max(0, (T.t - 1.9) / 1.4));
    }
    if (before < 3.5 && T.t >= 3.5) {
      this.catVerdict = this.jobs ? 'block' : 'eat';
      this.blocked = true;
      return 'cat:bite';
    }
    if (before < 4.6 && T.t >= 4.6) {
      this.regrow = this.jobs ? 1 : 0;
      return 'cat:end';
    }
    return null;
  }

  /** How lit a cell is when the warning wave passes over it (0..1). */
  _lit(x, y) {
    if (this.wave < 0) return 0;
    const d = Math.hypot(x, y - this.topY * 0.5);
    const k = 1 - Math.abs(d - this.waveR) / 13;
    return k > 0 ? k : 0;
  }

  _cellCol(c, cell) {
    let col = jobCol(c, cell.job);
    if (this.dead) return jobCol(c, 'dead');
    if (this.dryK > 0.01) {
      const sun = cell.x < -this.halfW * 0.15 ? 1 : 0.5;       // the near edge dries first
      if (this.jobs) {
        col = cell.job === 'coat'
          ? darken(col, 0.12 * this.dryK)
          : mix(col, c.wood, 0.42 * this.dryK * sun);
      } else {
        col = mix(col, c.wood, 0.5 * this.dryK * sun);
        if (this.dryK > 0.5) {
          // it browns and then goes grey, but a cell is still a cell
          col = mix(col, mix(c.bgDeep, c.stroke, 0.3), 0.88 * (this.dryK - 0.5) / 0.5);
        }
      }
    }
    if (this.jobs && this.dryVerdict === 'hold' && cell.job === 'coat') {
      col = darken(col, 0.12 * Math.min(1, (this.test?.t ?? 9) / 2));
    }
    return col;
  }

  /** The drawn size in px, 0..1 of the final, so a run can grow into it. */
  get growK() {
    const g = this.g;
    return g * g * (3 - 2 * g);
  }

  draw(ctx, c, t) {
    const k = this.growK;
    if (k <= 0.01) return;
    if (!this.stick) { this._drawLoner(ctx, c, t, k); return; }
    const gw = Math.min(1, k / 0.3);
    const gh = k;
    const order = this.cells.map((cell, i) => i).sort((a, b) => this.cells[b].y - this.cells[a].y);
    for (const i of order) {
      const cell = this.cells[i];
      const u = Math.max(0, Math.min(1, (k * 1.55 - cell.delay) / 0.32));
      if (u <= 0) continue;
      let s = outBack(u);
      const x = cell.x * gw;
      let y = cell.y * gh;
      if (this.dead) y += 2.5;
      if (this.bite > 0.01 && cell.x > this.halfW * (1 - this.bite * 0.55) && !this.blocked) {
        continue;                                            // chewed away
      }
      if (this.regrow > 0 && cell.y < -BODY_H + 16) {
        s *= 1 + 0.22 * this.regrow;
      }
      const r = cell.r * s * (this.dead ? 0.94 : 1);
      drawCell(ctx, c, COL_X + x, GROUND + y, r, this._cellCol(c, cell), {
        t, ph: cell.ph, face: cell.face && r >= 9, dead: this.dead,
        lit: this._lit(x, y),
      });
    }
    if (this.jobs && this.regrow > 0.01) {
      const nb = 1 + 0.4 * Math.sin(t * 4);
      ctx.beginPath();
      ctx.arc(COL_X, GROUND - BODY_H - 6, 5 * nb * this.regrow, 0, Math.PI * 2);
      ctx.fillStyle = c.mold;
      ctx.fill();
    }
    if (this.bite > 0.01 && this.catVerdict === 'eat') {
      // the ragged edge the caterpillar left
      ctx.strokeStyle = mix(c.bgDeep, c.stroke, 0.5);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i += 1) {
        const y = GROUND - 30 - i * 22;
        ctx.beginPath();
        ctx.moveTo(COL_X + this.halfW - 4, y);
        ctx.lineTo(COL_X + this.halfW + 5 + (i % 2) * 4, y + 8);
        ctx.stroke();
      }
    }
    if (this.wave >= 0 && this.waveR > 2) {
      const a = Math.max(0, 1 - this.wave / (WAVE_S + 0.6));
      ctx.save();
      ctx.strokeStyle = alpha(c.accent, a);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(COL_X, GROUND + this.topY * 0.5, this.waveR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(COL_X, GROUND + this.topY * 0.5, this.waveR * 0.66, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (this.catVerdict === 'block' && this.cat) {
      // the coat stops the bite: three short rings at the bite
      const bx = COL_X + this.halfW + 4, by = GROUND - 34;
      ctx.save();
      ctx.strokeStyle = alpha(c.warning, Math.max(0, 1.2 - (this.test?.t ?? 9) / 3.4));
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        const r = 5 + i * 7 + ((this.test?.t ?? 0) * 14) % 7;
        ctx.beginPath();
        ctx.arc(bx, by, r, -1.1, 1.1);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** Stick off: one cell, and it drifts apart when it divides. */
  _drawLoner(ctx, c, t, k) {
    const y = GROUND - 34;
    if (this.split < 0.02) {
      drawCell(ctx, c, COL_X + Math.sin(t * 0.8) * 5, y, 34 * k, c.mold, { t, ph: 0.4, face: true });
      return;
    }
    const s = this.split;
    const dx = 16 + 46 * s;
    for (const sgn of [-1, 1]) {
      drawCell(ctx, c, COL_X + sgn * dx, y - s * 4, 27 * k, c.mold, { t, ph: 0.4 + sgn, face: true });
    }
    if (s < 0.5) {
      ctx.save();
      ctx.strokeStyle = darken(c.mold, 0.45);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(COL_X - 8, y);
      ctx.lineTo(COL_X + 8, y);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Where the caterpillar sits, or null. */
  catAt() {
    if (!this.cat || this.cat.gone) return null;
    return { x: this.cat.x, y: GROUND - 34, chew: this.cat.chew, blocked: this.cat.blocked };
  }
}

// -- Readout furniture -------------------------------------------------------------

/** A panel card with its title chip on the top edge. */
export function drawPanelCard(ctx, c, x, y, w, h, title) {
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (title) pill(ctx, c, title, x + 12, y + 2, { bg: c.s5, size: 15, align: 'left' });
}

/** One readout row: name on the left, the reading on the right. */
export function drawRow(ctx, c, x, y, w, label, value, col, size = 15) {
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = font(c, 700, size);
  ctx.fillStyle = c.labelMuted;
  ctx.fillText(label, x, y);
  ctx.textAlign = 'right';
  ctx.font = font(c, 800, size);
  ctx.fillStyle = col ?? c.label;
  ctx.fillText(value, x + w, y);
}

/** The dial cards across the top of the observe scene. */
export function drawAbilityCard(ctx, c, x, y, w, h, id, on, t) {
  rr(ctx, x, y + 4, w, h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = on ? mix(c.bgSurface, c.accent, 0.18) : c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = on ? c.accent : alpha(c.stroke, 0.8);
  ctx.lineWidth = on ? 3 : 2;
  ctx.stroke();
  const ink = on ? c.accent : mix(c.stroke, c.labelMuted, 0.5);
  drawAbilityIcon(ctx, c, x + 24, y + h / 2, id, on, t, ink);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = font(c, 800, 15);
  ctx.fillStyle = on ? c.label : c.labelMuted;
  ctx.fillText(ABIL_LABEL[id], x + 44, y + 22);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = font(c, 700, 13);
  ctx.fillStyle = on ? c.accent : c.labelMuted;
  ctx.fillText(on ? 'ON' : 'off', x + 44, y + 42);
}

/** A tiny icon for each dial, drawn from primitives. */
export function drawAbilityIcon(ctx, c, x, y, id, on, t, ink) {
  const col = on ? c.accent : ink;
  if (id === 'stick') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * 7, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = on ? mix(c.accent, c.bgDeep, 0.25) : mix(c.stroke, c.bgDeep, 0.25);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x + s * 7, y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    return;
  }
  if (id === 'signal') {
    ctx.beginPath();
    ctx.arc(x - 6, y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = on ? mix(c.accent, c.bgDeep, 0.25) : mix(c.stroke, c.bgDeep, 0.25);
    ctx.fill();
    for (let i = 1; i <= 2; i += 1) {
      const r = 9 + i * 5 + (on ? 1.5 * Math.sin(t * 3 - i) : 0);
      ctx.beginPath();
      ctx.arc(x - 6, y, r, -0.9, 0.9);
      ctx.strokeStyle = alpha(col, on ? 0.95 - i * 0.28 : 0.6);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x + 9, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = on ? c.warning : mix(c.stroke, c.bgDeep, 0.3);
    ctx.fill();
    return;
  }
  // switches: an open book with three pages, the lesson's own word for it
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 7); ctx.lineTo(x - 12, y + 8); ctx.lineTo(x, y + 4);
  ctx.lineTo(x + 12, y + 8); ctx.lineTo(x + 12, y - 7); ctx.lineTo(x, y - 2);
  ctx.closePath();
  ctx.fillStyle = on ? mix(c.accent, c.bgDeep, 0.3) : mix(c.stroke, c.bgDeep, 0.3);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(x - 7 + i * 7, y - 6 - (on ? 0 : 1), 2.4, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 ? c.s3 : i === 1 ? c.s2 : c.s5;
    ctx.fill();
  }
}

// -- Small lineage marks, for the explain scene -------------------------------------

/** plants, animals, fungi, seaweed: each did it on its own. */
export function drawLineageMark(ctx, c, id, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (id === 'plant') {
    ctx.strokeStyle = c.s3;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 12); ctx.lineTo(0, -4);
    ctx.stroke();
    for (const sgn of [-1, 1]) {
      ellipse(ctx, sgn * 7, -7, 7, 4, sgn * 0.5);
      ctx.fillStyle = c.mold;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(-5, 12); ctx.quadraticCurveTo(-8, 20, -2, 20);
    ctx.moveTo(5, 12); ctx.quadraticCurveTo(8, 20, 2, 20);
    ctx.strokeStyle = lighten(c.warning, 0.5);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (id === 'animal') {
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = c.s4;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, 0); ctx.lineTo(-20, -6); ctx.lineTo(-20, 6);
    ctx.closePath();
    ctx.fillStyle = darken(c.s4, 0.2);
    ctx.fill();
    ellipse(ctx, 7, -2, 2.6, 2.6);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(8, 4, 3, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.s4, 0.5);
    ctx.fill();
  } else if (id === 'fungus') {
    rr(ctx, -5, -2, 10, 15, 4);
    ctx.fillStyle = lighten(c.waste, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -3, 13, Math.PI, 0);
    ctx.fillStyle = c.s6;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-4, -6, 2.4, 0, Math.PI * 2);
    ctx.arc(4, -8, 2, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.s6, 0.4);
    ctx.fill();
  } else {
    // seaweed: a wavy frond
    ctx.strokeStyle = c.s7;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 14);
    for (let i = 1; i <= 6; i += 1) {
      ctx.quadraticCurveTo((i % 2 ? 7 : -7), 14 - i * 4.5 - 2, 0, 14 - i * 4.6);
    }
    ctx.stroke();
    ctx.fillStyle = lighten(c.s7, 0.3);
    for (let i = 1; i <= 3; i += 1) {
      ellipse(ctx, (i % 2 ? 6 : -6), 10 - i * 7, 5, 3, (i % 2 ? 0.5 : -0.5));
      ctx.fill();
    }
  }
  ctx.restore();
}

/** A dashed leader from a tag chip to the cell it names. */
export function tagTo(ctx, c, chip, tx, ty, lx, ly, age, delay, col) {
  if (age < delay) return;
  const a = Math.max(0, Math.min(1, (age - delay) / 0.3));
  if (a <= 0) return;
  const sc = outBack(a);
  const r = pill(ctx, c, chip.text, tx, ty, { bg: chip.bg, size: 15, align: 'left', scale: sc, alpha: a });
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(r.x0 + r.w, ty);
  ctx.lineTo(lx, ly);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(lx, ly, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}
