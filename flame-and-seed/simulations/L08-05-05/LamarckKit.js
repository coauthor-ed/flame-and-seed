/**
 * LamarckKit - models and drawings for L08-05-05 "Lamarck's mice".
 * Not a scene: no class export. Holds the three worlds the lesson runs, the
 * animals drawn from primitives, and the little models the two scenes drive.
 *
 * Numbers (the scene's own, and the real record):
 *   GENS_OBSERVE 20        the observe slide's "twenty generations"
 *   GENS_REAL    5         Weismann's record (901 young over five generations), and the what-if slide's run
 *   PUPS         901       young mice in Weismann's experiment, all with tails
 *   TAIL_START   100       percent of the first mouse's tail
 *   TAIL_CUT     10        percent lost per generation under use and disuse
 *   TAIL_ZERO    10        the generation the tail is gone in Lamarck's world
 *   HARDEN       8         the drought generation that hardened the seeds
 *   TRACK        20        the finch track, generations 0..20
 *   POP          12        finches on the island
 *   DEATH_GEN    1         small and medium finches starve per generation
 *   DRY_GENS     3         generations the climate shift is shown over
 *   NECK_GAIN    0.12      neck units one stretch adds in a lifetime
 *
 * Every model is bounded: reset() -> run() -> step(d) returns the name of the
 * phase that just ended and never leaves `busy` true for ever (S7).
 */
import {
  rr, stadium, ellipse, blob, pill, mix, alpha, lighten, darken, font, mulberry32, outBack,
} from '../shared/StoryKit.js';

export const GENS_OBSERVE = 20;
export const GENS_REAL = 5;
export const PUPS = 901;
export const TAIL_START = 100;
export const TAIL_CUT = 10;
export const TAIL_ZERO = 10;
export const HARDEN = 8;
export const TRACK = 20;
export const POP = 12;
export const DEATH_GEN = 1;
export const DRY_GENS = 3;
export const NECK_GAIN = 0.12;
export const NECK0 = 120;
export const SEED = 20250905;

// ---------------------------------------------------------------- held text ---

/**
 * A number the learner reads, refreshed about once a second instead of every
 * frame: the headless draw check flags two different strings drawn at one
 * anchor inside a beat as an overlap (S12.3). Scenes keep this in `this._hold`,
 * whose name the freeze probe already ignores.
 */
export class Held {
  constructor() { this._at = {}; this.v = {}; }
  get(key, value, clock, gap = 0.9) {
    if (!(key in this.v) || clock - (this._at[key] ?? -9) >= gap) {
      this.v[key] = value;
      this._at[key] = clock;
    }
    return this.v[key];
  }
  /** A value that must be right the moment a run ends. */
  flush(key, value) { this.v[key] = value; this._at[key] = 0; }
}

// ------------------------------------------------------------------ chips -----

/** An off / not-yet chip: dimmed, but still above the 4.5:1 floor for chip ink. */
export function chipOff(c) { return mix(c.bgSurface, c.labelMuted, 0.75); }
/** A softer version of a real chip, for the un-picked half of a pair. */
export function chipTint(c, col) { return mix(c.bgSurface, col, 0.8); }

/** A panel with a lift; `tag` puts a title chip in its top-left. */
export function panel(ctx, c, x, y, w, h, tag, accent, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = o.focus ? (accent || c.accent) : alpha(c.stroke, 0.7);
  ctx.lineWidth = o.focus ? 3 : 2;
  ctx.stroke();
  ctx.restore();
  if (tag) pill(ctx, c, tag, x + 16, y + 2, { bg: accent || c.s5, size: 14, align: 'left' });
}

// ------------------------------------------------------------------ animals ---

function capsule(ctx, x0, y0, x1, y1, w) {
  ctx.lineCap = 'round';
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/** Eyes: a normal pair, or a cross pair for anything the run has lost. */
function eyes(ctx, c, x, y, r, mood, s) {
  const ink = darken(c.bgDeep, 0.1);
  for (const sx of [-1, 1]) {
    if (mood === 'x') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + sx * r - r * 0.5, y - r * 0.5);
      ctx.lineTo(x + sx * r + r * 0.5, y + r * 0.5);
      ctx.moveTo(x + sx * r + r * 0.5, y - r * 0.5);
      ctx.lineTo(x + sx * r - r * 0.5, y + r * 0.5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x + sx * r, y, r * 0.92, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.label, 0.15);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + sx * r + r * 0.28, y - r * 0.3, r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.bgDeep, 0.05);
      ctx.fill();
    }
  }
}

/**
 * A mouse, drawn from primitives: cushion shade, flat body, one highlight, two
 * big ears, a face. `tail` is 0..1 and shortens as generations are cut.
 */
export function drawMouse(ctx, c, o = {}) {
  const s = o.s ?? 1;
  const tail = Math.max(0, Math.min(1, o.tail ?? 1));
  const t = o.t ?? 0;
  const col = o.col ?? c.waste;
  const mood = o.mood ?? 'ok';
  const dir = o.dir ?? 1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(o.x ?? 0, o.y ?? 0);
  ctx.scale(dir, 1);
  if (tail > 0.03) {
    const L = 46 * s * tail;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-28 * s, 4 * s);
    ctx.quadraticCurveTo(-28 * s - L * 0.55, 4 * s + L * 0.28, -28 * s - L, 4 * s - L * 0.5);
    ctx.strokeStyle = darken(col, 0.12);
    ctx.lineWidth = 6.5 * s;
    ctx.stroke();
    ctx.strokeStyle = lighten(col, 0.32);
    ctx.lineWidth = 3 * s;
    ctx.stroke();
  }
  // legs
  ctx.strokeStyle = darken(col, 0.3);
  capsule(ctx, -14 * s, 12 * s, -14 * s, 20 * s, 7 * s);
  capsule(ctx, 8 * s, 12 * s, 8 * s, 20 * s, 7 * s);
  // body: cushion, then the flat fill
  ellipse(ctx, -3 * s, 7 * s, 28 * s, 17 * s, 0);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ellipse(ctx, -3 * s, 0, 28 * s, 17 * s, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -12 * s, -6 * s, 12 * s, 5.5 * s, -0.3);
  ctx.fillStyle = lighten(col, 0.34);
  ctx.fill();
  // ears
  for (const [ex, ey, er] of [[14 * s, -24 * s, 10 * s], [27 * s, -25 * s, 8.6 * s]]) {
    ctx.beginPath();
    ctx.arc(ex, ey + 1.6 * s, er, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.16);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex, ey, er * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.14);
    ctx.fill();
  }
  // head
  ctx.beginPath();
  ctx.arc(23 * s, -7 * s, 14 * s, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, 19 * s, -12 * s, 7 * s, 4 * s, -0.5);
  ctx.fillStyle = lighten(col, 0.34);
  ctx.fill();
  eyes(ctx, c, 26 * s, -9 * s, 4.4 * s, mood, s);
  ctx.beginPath();
  ctx.arc(35 * s, -3 * s, 2.2 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s4, 0.15);
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.28);
  ctx.lineWidth = 1.6 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(35 * s, -2 * s);
  ctx.lineTo(41 * s, -6 * s);
  ctx.moveTo(35 * s, -1 * s);
  ctx.lineTo(41 * s, 1 * s);
  ctx.stroke();
  ctx.restore();
}

/** Scissors, for the snip at the start of every generation. */
export function drawScissors(ctx, c, x, y, s = 1, t = 0) {
  const open = 0.12 * Math.sin(t * 8);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.strokeStyle = c.label;
  ctx.lineWidth = 4 * s;
  ctx.lineCap = 'round';
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(24 * s, (sgn * 7 + open * 40) * s);
    ctx.stroke();
  }
  ctx.strokeStyle = darken(c.waste, 0.2);
  ctx.lineWidth = 4 * s;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(-6 * s, sgn * 6 * s, 5.5 * s, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** A giraffe: `neck` is the neck length in px at s = 1, measured from the body. */
export function drawGiraffe(ctx, c, o = {}) {
  const s = o.s ?? 1;
  const neck = o.neck ?? NECK0;
  const t = o.t ?? 0;
  const col = o.col ?? c.s2;
  const mood = o.mood ?? 'ok';
  const reach = o.reach ?? 0;
  const bx = 0, by = -50 * s;                     // the body centre
  const nx = bx + 20 * s, ny = by - 4 * s;        // the base of the neck
  const hx = nx + reach * 10 * s, hy = ny - neck; // the head, lifted by `neck`
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(o.x ?? 0, o.y ?? 0);
  ctx.scale(s, s);
  // legs: two near, two far, with dark hooves
  ctx.strokeStyle = darken(col, 0.22);
  for (const lx of [-14, 6]) capsule(ctx, lx, by + 4, lx - 1, -6, 9);
  ctx.strokeStyle = darken(col, 0.42);
  for (const lx of [16, 22]) capsule(ctx, lx, by + 2, lx - 1, -6, 9);
  ctx.strokeStyle = darken(c.bgDeep, 0.05);
  for (const lx of [-14, 6, 16, 22]) capsule(ctx, lx - 1, -4, lx - 1, -1, 8);
  // body: cushion, flat fill, one highlight
  ellipse(ctx, bx, by + 6, 32, 21, 0);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ellipse(ctx, bx, by, 32, 21, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, bx - 12, by - 9, 13, 6, -0.32);
  ctx.fillStyle = lighten(col, 0.35);
  ctx.fill();
  // neck: a tapering stroke, so it reads as a neck and not a post
  ctx.strokeStyle = darken(col, 0.12);
  capsule(ctx, nx, ny, hx, hy, 20);
  ctx.strokeStyle = col;
  capsule(ctx, nx, ny, hx, hy, 15);
  ctx.strokeStyle = lighten(col, 0.3);
  capsule(ctx, nx - 1.5, ny + 3, hx - 1.5, hy + 3, 4);
  // tail with a tuft
  ctx.strokeStyle = darken(col, 0.2);
  capsule(ctx, bx - 30, by + 2, bx - 40, by + 20, 4);
  ctx.beginPath();
  ctx.ellipse(bx - 41, by + 24, 5, 7, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.05);
  ctx.fill();
  // head
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.05 + reach * 0.12);
  ctx.beginPath();
  ctx.ellipse(0, 4, 17, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-6, -4, 8, 4, -0.3, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.35);
  ctx.fill();
  // muzzle
  ctx.beginPath();
  ctx.ellipse(16, 2, 10, 8, 0.08, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.24);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(23, 3, 3.4, 2.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.05);
  ctx.fill();
  // ear
  ctx.beginPath();
  ctx.ellipse(-10, -7, 7, 4, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.18);
  ctx.fill();
  // ossicones
  ctx.strokeStyle = darken(col, 0.3);
  capsule(ctx, -6, -9, -7, -20, 4);
  capsule(ctx, 3, -9, 4, -20, 4);
  ctx.fillStyle = darken(c.bgDeep, 0.12);
  for (const ox of [-7, 4]) {
    ctx.beginPath();
    ctx.arc(ox, -21, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  eyes(ctx, c, 4, -4, 3.4, mood, 1);
  ctx.beginPath();
  ctx.arc(9, 0, 2.6, 0.15 * Math.PI, 0.7 * Math.PI);
  ctx.strokeStyle = darken(c.bgDeep, 0.1);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  // spots: patches on the body and up the neck
  ctx.fillStyle = darken(col, 0.3);
  for (const [sx, sy, sr] of [[-18, -7, 6], [-2, 6, 7], [15, -8, 5.5], [25, 4, 5], [-24, 7, 5]]) {
    ctx.beginPath();
    ctx.ellipse(sx, by + sy, sr, sr * 0.78, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 5; i++) {
    const u = 0.12 + i * 0.18;
    ctx.beginPath();
    ctx.ellipse(nx + (hx - nx) * u, ny + (hy - ny) * u, 4, 5, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The high leaves a giraffe stretches for. */
export function drawHighTree(ctx, c, o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, s = o.s ?? 1, t = o.t ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = darken(c.wood, 0.42);
  capsule(ctx, 0, 0, -6, -96, 12);
  ctx.strokeStyle = darken(c.wood, 0.2);
  capsule(ctx, -5, -2, -11, -92, 7);
  for (const [bx, by, r] of [[-24, -104, 22], [8, -110, 20], [-6, -128, 17]]) {
    blob(ctx, bx, by + 3, r, r * 0.8, 6, 0.1, t * 0.6 + bx);
    ctx.fillStyle = darken(c.s3, 0.4);
    ctx.fill();
    blob(ctx, bx, by, r, r * 0.8, 6, 0.1, t * 0.6 + bx);
    ctx.fillStyle = c.s3;
    ctx.fill();
  }
  ctx.restore();
}

/** A seed: soft and round, or hard and faceted. */
export function drawSeed(ctx, c, x, y, r, hard) {
  ctx.save();
  ctx.beginPath();
  if (hard) {
    ctx.moveTo(x - r, y);
    ctx.lineTo(x - r * 0.5, y - r * 0.9);
    ctx.lineTo(x + r * 0.6, y - r * 0.8);
    ctx.lineTo(x + r, y + r * 0.2);
    ctx.lineTo(x, y + r);
    ctx.closePath();
  } else {
    ctx.ellipse(x, y, r, r * 0.8, 0.4, 0, Math.PI * 2);
  }
  ctx.fillStyle = darken(hard ? c.warning : c.s2, 0.35);
  ctx.fill();
  ctx.beginPath();
  if (hard) {
    ctx.moveTo(x - r, y - 2);
    ctx.lineTo(x - r * 0.5, y - r * 0.9 - 2);
    ctx.lineTo(x + r * 0.6, y - r * 0.8 - 2);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r - 2);
    ctx.closePath();
  } else {
    ctx.ellipse(x, y - 2, r, r * 0.8, 0.4, 0, Math.PI * 2);
  }
  ctx.fillStyle = hard ? c.warning : c.s2;
  ctx.fill();
  ctx.restore();
}

/** A little pile of seeds that hardens as the drought lands. */
export function drawSeedPile(ctx, c, o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, hard = o.hard ?? 0, t = o.t ?? 0;
  const rnd = mulberry32(11);
  // the mound it sits on
  ellipse(ctx, x, y + 4, 42, 11, 0);
  ctx.fillStyle = darken(c.wood, 0.5);
  ctx.fill();
  ellipse(ctx, x, y, 42, 10, 0);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  for (let i = 0; i < 11; i++) {
    const px = x + (rnd() - 0.5) * 64;
    const py = y - 4 - rnd() * 20;
    drawSeed(ctx, c, px, py, 6 + rnd() * 3.5, hard > 0.5);
  }
}

/** A soil strip with a grass lip, for the island. */
export function drawGround(ctx, c, x0, x1, y, o = {}) {
  ctx.save();
  ctx.strokeStyle = darken(c.wood, 0.42);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.stroke();
  ctx.strokeStyle = o.dry ? darken(c.warning, 0.3) : c.s3;
  ctx.lineWidth = 2.5;
  for (let x = x0 + 8; x < x1; x += 17) {
    const h = o.dry ? 6 : 11;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 2, y - h * 0.6, x + 5, y - h);
    ctx.stroke();
  }
  ctx.restore();
}

/** The tape: two spools and a ribbon, with `marks` bands on the ribbon. */
export function drawTape(ctx, c, o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, s = o.s ?? 1, marks = o.marks ?? 6;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  rr(ctx, -20, -7, 40, 14, 4);
  ctx.fillStyle = darken(c.s5, 0.3);
  ctx.fill();
  rr(ctx, -20, -10, 40, 14, 4);
  ctx.fillStyle = c.s5;
  ctx.fill();
  ctx.strokeStyle = darken(c.bgDeep, 0.15);
  ctx.lineWidth = 2;
  for (let i = 0; i < marks; i++) {
    const mx = -15 + (i * 30) / Math.max(1, marks - 1);
    ctx.beginPath();
    ctx.moveTo(mx, -8);
    ctx.lineTo(mx, 2);
    ctx.stroke();
  }
  for (const sx of [-34, 34]) {
    ctx.beginPath();
    ctx.arc(sx, -3, 17, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.raised, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, -3, 15, 0, Math.PI * 2);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, -3, 5, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.stroke, 0.2);
    ctx.fill();
  }
  ctx.restore();
}

/** A cell with a nucleus; the gamete line is drawn out of these. */
export function drawCell(ctx, c, o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, r = o.r ?? 17, col = o.col ?? c.s4, t = o.t ?? 0;
  const w = 1 + 0.05 * Math.sin(t * 1.6 + (o.ph ?? 0));
  ctx.save();
  ctx.translate(x, y);
  blob(ctx, 0, 3, r, r * 0.9 * w, 6, 0.06, t * 0.8 + (o.ph ?? 0));
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  blob(ctx, 0, 0, r, r * 0.9 * w, 6, 0.06, t * 0.8 + (o.ph ?? 0));
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -r * 0.34, -r * 0.34, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.12, r * 0.05, r * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.25);
  ctx.fill();
  ctx.restore();
}

/** A sieve: variation in, the ones that fit the gap kept. */
export function drawSieve(ctx, c, o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, w = o.w ?? 240, h = o.h ?? 70, col = o.col ?? c.stroke;
  ctx.save();
  ctx.translate(x, y);
  // legs
  ctx.strokeStyle = darken(col, 0.2);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 26, h - 2);
  ctx.lineTo(-w / 2 + 20, h + 22);
  ctx.moveTo(w / 2 - 26, h - 2);
  ctx.lineTo(w / 2 - 20, h + 22);
  ctx.stroke();
  // bowl: cushion, then the flat fill
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.quadraticCurveTo(-w / 2 + 20, h + 4, 0, h + 4);
  ctx.quadraticCurveTo(w / 2 - 20, h + 4, w / 2, 0);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-w / 2, -4);
  ctx.quadraticCurveTo(-w / 2 + 20, h, 0, h);
  ctx.quadraticCurveTo(w / 2 - 20, h, w / 2, -4);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, col, 0.5);
  ctx.fill();
  // the mesh: five bands of holes, sized so a small beak will not fit through
  ctx.fillStyle = darken(c.bgDeep, 0.05);
  for (let i = 1; i <= 5; i++) {
    const u = i / 6;
    const px = -w / 2 + u * w;
    const py = -4 + h * 0.62 * Math.sin(u * Math.PI);
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.arc(px + k * 9, py + 5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // rim
  ctx.strokeStyle = lighten(col, 0.3);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 7, -4);
  ctx.lineTo(w / 2 + 7, -4);
  ctx.stroke();
  ctx.restore();
}

/** A bar that fills left to right, with the value chip above it. */
export function drawMeter(ctx, c, o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, w = o.w ?? 200, h = o.h ?? 16, u = o.u ?? 0;
  const col = o.col ?? c.accent;
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgDeep, 0.1);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.5);
  ctx.fill();
  if (u > 0.01) {
    rr(ctx, x, y, Math.max(h, w * Math.min(1, u)), h, h / 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  if (o.ticks) {
    ctx.strokeStyle = alpha(c.label, 0.45);
    ctx.lineWidth = 2;
    for (const tk of o.ticks) {
      const tx = x + w * tk;
      ctx.beginPath();
      ctx.moveTo(tx, y - 5);
      ctx.lineTo(tx, y + h + 5);
      ctx.stroke();
    }
  }
}

/** A generation track: `n` + 1 notches, with named markers on it. */
export function trackX(x0, x1, gen, gens = TRACK) { return x0 + ((x1 - x0) * gen) / gens; }

export function drawTrack(ctx, c, o = {}) {
  const x0 = o.x0 ?? 60, x1 = o.x1 ?? 620, y = o.y ?? 0, gens = o.gens ?? TRACK;
  const col = o.col ?? c.stroke;
  ctx.save();
  ctx.strokeStyle = alpha(col, 0.8);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0 - 10, y);
  ctx.lineTo(x1 + 10, y);
  ctx.stroke();
  for (let g = 0; g <= gens; g++) {
    const px = trackX(x0, x1, g, gens);
    const on = o.upto != null && g <= o.upto;
    ctx.beginPath();
    ctx.arc(px, y, on ? 5.5 : 3.6, 0, Math.PI * 2);
    ctx.fillStyle = on ? (o.hot ?? c.accent) : mix(c.bgDeep, col, 0.7);
    ctx.fill();
  }
  if (o.marks) {
    for (const m of o.marks) {
      const px = trackX(x0, x1, m.gen, gens);
      ctx.strokeStyle = m.col;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px, y - 26);
      ctx.lineTo(px, y + 12);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
}

/** A pin for the learner's own guess on a track. */
export function drawPin(ctx, c, x, y, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - 16);
  ctx.lineTo(x, y - 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - 22, 7, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 24, 7, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}

/** A tick or a cross, drawn flat and big enough to read. */
export function drawMark(ctx, c, x, y, ok, r = 11) {
  ctx.save();
  ctx.strokeStyle = ok ? c.good : c.bad;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.6, y);
    ctx.lineTo(x - r * 0.15, y + r * 0.5);
    ctx.lineTo(x + r * 0.65, y - r * 0.5);
  } else {
    ctx.moveTo(x - r * 0.5, y - r * 0.5);
    ctx.lineTo(x + r * 0.5, y + r * 0.5);
    ctx.moveTo(x + r * 0.5, y - r * 0.5);
    ctx.lineTo(x - r * 0.5, y + r * 0.5);
  }
  ctx.stroke();
  ctx.restore();
}

/** A kid with arms of a given thickness: the blacksmith's children. */
export function drawKid(ctx, c, o = {}) {
  const s = o.s ?? 1, arm = o.arm ?? 5, t = o.t ?? 0;
  const col = o.col ?? c.s1;
  const x = o.x ?? 0, y = o.y ?? 0;
  const skin = o.skin ?? lighten(col, 0.5);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // cushion and legs
  ellipse(ctx, 0, 4, 22, 6, 0);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.1);
  capsule(ctx, -8, -14, -9, 2, 7);
  capsule(ctx, 8, -14, 9, 2, 7);
  // arms, drawn first and a shade darker so they read off the body: `arm` is
  // the one measured thing about this figure.
  ctx.strokeStyle = darken(col, 0.22);
  capsule(ctx, -10, -20, -21, -3, arm);
  capsule(ctx, 10, -20, 21, -3, arm);
  ctx.beginPath();
  ctx.arc(-21, -1, arm * 0.6, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.22);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(21, -1, arm * 0.6, 0, Math.PI * 2);
  ctx.fill();
  // body
  rr(ctx, -12, -24, 24, 28, 9);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, -12, -27, 24, 28, 9);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -6, -20, 6, 3.4, -0.5);
  ctx.fillStyle = lighten(col, 0.35);
  ctx.fill();
  // head
  ctx.beginPath();
  ctx.arc(0, -38, 14, 0, Math.PI * 2);
  ctx.fillStyle = darken(skin, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -40, 14, 0, Math.PI * 2);
  ctx.fillStyle = skin;
  ctx.fill();
  ellipse(ctx, -6, -46, 6, 3.4, -0.5);
  ctx.fillStyle = lighten(skin, 0.4);
  ctx.fill();
  eyes(ctx, c, 0, -40, 3.4, o.mood ?? 'ok', 1);
  ctx.beginPath();
  ctx.arc(0, -34, 4, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.strokeStyle = darken(skin, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------------ models ----

/**
 * Weismann's tail experiment. `world` is the dialled rule: 'lamarck' loses TAIL_CUT
 * percent of the tail every generation, 'real' loses none of it.
 */
export class MouseRun {
  constructor(world = 'lamarck', gens = GENS_OBSERVE, genS = 0.32) {
    this.genS = genS;
    this.reset(world, gens);
  }
  reset(world, gens) {
    this.world = world === 'lamarck' ? 'lamarck' : 'real';
    this.gens = gens || GENS_OBSERVE;
    this.gen = 0;
    this.t = 0;
    this.cut = 0;
    this.moving = false;
    this.pups = 0;
  }
  get busy() { return this.moving; }
  get total() { return Math.round((PUPS * this.gens) / GENS_REAL); }
  run() { this.reset(this.world, this.gens); this.moving = true; }
  /** The pup's tail, in percent of the first mouse's. */
  tailAt(gen) { return this.world === 'lamarck' ? Math.max(0, TAIL_START - TAIL_CUT * gen) : TAIL_START; }
  get tail() { return this.tailAt(this.gen); }
  step(d) {
    if (!this.moving) return null;
    this.t += d;
    this.cut = Math.max(0, 1 - this.t / 0.18);
    if (this.t >= this.genS) {
      this.t -= this.genS;
      this.gen += 1;
      this.pups = Math.round((PUPS * this.gen) / GENS_REAL);
      if (this.gen >= this.gens) { this.gen = this.gens; this.moving = false; return 'done'; }
    }
    return null;
  }
}

/** The giraffe's stretch: an adult's neck in its own life, and what a calf gets. */
export class GiraffeReach {
  constructor(world = 'lamarck') { this.reset(world); }
  reset(world) {
    this.world = world === 'lamarck' ? 'lamarck' : 'real';
    this.stretches = 0;
    this.t = 0;
    this.moving = false;
  }
  get busy() { return this.moving; }
  get animT() { return Math.min(1, this.t / 0.9); }
  /** The adult's neck right now, in neck units, mid-stretch eased out. */
  get adult() { return 1 + NECK_GAIN * (this.stretches - 1 + (this.moving ? outBack(this.animT) : 1)); }
  /** What the calf is born with, in neck units. */
  get calf() { return this.world === 'lamarck' ? 1 + NECK_GAIN * this.stretches : 1; }
  get gain() { return NECK_GAIN * this.stretches; }
  stretch() {
    if (this.moving) return false;
    this.stretches += 1;
    this.t = 0;
    this.moving = true;
    return true;
  }
  step(d) {
    if (!this.moving) return null;
    this.t += d;
    if (this.t >= 0.9) { this.t = 0.9; this.moving = false; return 'stretch'; }
    return null;
  }
}

/**
 * Finches on a hard-seed island. `world` is 'foresight' (the big-beak slip lands
 * the moment the seeds harden, and nothing starves for want of one) or 'real'
 * (the deep beaks are already in the population, so the drought only sorts:
 * eight of the small and medium finches go and the four big-beaked ones are left).
 */
export class FinchIsland {
  constructor(world = 'real', seed = SEED) {
    this.seed = seed;
    this.genS = 0.3;
    this.reset(world);
  }
  reset(world) {
    this.world = world === 'foresight' ? 'foresight' : 'real';
    this.rnd = mulberry32(this.seed);
    // The real island's deep beaks predate the drought, so there is no generation
    // at which they arrive: 0 means "already there", and the scene labels them so.
    this.beakGen = this.world === 'foresight' ? HARDEN : 0;
    this.gens = TRACK;
    this.gen = 0;
    this.t = 0;
    this.moving = false;
    this.order = -1;
    this.slipAt = -1;
    /** Beak depth of each of the POP finches: 4 small, 4 medium, 4 big. */
    this.beaks = [];
    for (let i = 0; i < POP; i++) this.beaks.push(i < 4 ? 6 : i < 8 ? 9 : 12);
  }
  get busy() { return this.moving; }
  /**
   * How many have starved by generation g. In the foresight world the big-beak
   * slip lands with the hard seeds, so nothing starves. In the real world the
   * drought does the sorting, and the small and medium beaks go first.
   */
  diedBy(gen) {
    if (this.world === 'foresight' || gen <= HARDEN) return 0;
    return Math.min(8, (gen - HARDEN) * DEATH_GEN);
  }
  get died() { return this.diedBy(this.gen); }
  get left() { return POP - this.died; }
  /**
   * Big-beaked finches by generation g. In the real world the four deep beaks
   * were standing before the drought and the drought only makes them the whole
   * population; in the foresight world the slip is what makes them.
   */
  bigBy(gen) {
    if (this.world !== 'foresight') return 4;
    return gen < this.beakGen ? 4 : 9;
  }
  get big() { return this.bigBy(this.gen); }
  /** The generations at which some slip turned up, for the track. */
  slips() {
    const out = [];
    for (let g = 1; g <= this.gens; g += 3) {
      if (g !== this.beakGen) out.push({ gen: g, big: false, col: 's1' });
    }
    out.push({ gen: this.beakGen, big: true, col: 's2' });
    return out.sort((a, b) => a.gen - b.gen);
  }
  /** A re-run keeps the learner's own pre-order on the track. */
  run() {
    const order = this.order;
    this.reset(this.world);
    this.order = order;
    this.moving = true;
  }
  step(d) {
    if (!this.moving) return null;
    this.t += d;
    if (this.t >= this.genS) {
      this.t -= this.genS;
      this.gen += 1;
      if (this.gen >= this.gens) { this.gen = this.gens; this.moving = false; return 'done'; }
    }
    return null;
  }
}

/** A climate shift over DRY_GENS generations. `variation` is 'none' or 'some'. */
export class ClimateRun {
  constructor(variation = 'none') { this.reset(variation); }
  reset(variation) {
    this.variation = variation === 'some' ? 'some' : 'none';
    this.gens = DRY_GENS;
    this.t = 0;
    this.hard = 0;
    this.dry = 0;
    this.died = 0;
    this.moving = false;
    this.done = false;
    this.seconds = 4.2;
  }
  get busy() { return this.moving; }
  get left() { return POP - this.died; }
  get totalDied() { return this.variation === 'some' ? 4 : POP; }
  run() { this.reset(this.variation); this.moving = true; }
  step(d) {
    if (!this.moving) return null;
    this.t += d;
    this.hard = Math.min(1, this.t / this.seconds);
    this.dry = this.hard * DRY_GENS;
    const u = Math.max(0, (this.t - (this.seconds - 1.3)) / 1.3);
    this.died = Math.round(this.totalDied * u);
    if (this.t >= this.seconds) { this.moving = false; this.done = true; this.died = this.totalDied; return 'done'; }
    return null;
  }
}

/**
 * The explain scene's slip run: the generation a big-beak slip turns up, drawn
 * from a seed so "run it again" really lands somewhere else. `identical` is the
 * zero-variation population: nothing to keep, so nothing is ever kept.
 */
export class SlipRun {
  constructor(seed = SEED) { this.reset(seed, false); }
  reset(seed, identical) {
    this.seed = seed;
    this.identical = !!identical;
    this.rnd = mulberry32(seed);
    this.big = this.identical ? -1 : 3 + Math.floor(this.rnd() * (TRACK - 5));
    this.gens = TRACK;
    this.gen = 0;
    this.t = 0;
    this.moving = false;
    this.genS = 0.2;
  }
  get busy() { return this.moving; }
  /** The generations at which some slip turned up along the track. */
  slips() {
    if (this.identical) return [];
    const out = [];
    for (let g = 1; g <= this.gens; g += 3) {
      if (g !== this.big) out.push({ gen: g, col: 's1' });
    }
    out.push({ gen: this.big, col: 's2' });
    return out.sort((a, b) => a.gen - b.gen);
  }
  /** Finches still alive at generation g. */
  alive(g) {
    if (this.identical) return g < HARDEN ? POP : 0;
    const starved = g <= HARDEN ? 0 : Math.min(6, (g - HARDEN) * DEATH_GEN);
    return POP - starved;
  }
  get aliveNow() { return this.alive(this.gen); }
  run() { this.gen = 0; this.t = 0; this.moving = true; }
  step(d) {
    if (!this.moving) return null;
    this.t += d;
    if (this.t >= this.genS) {
      this.t -= this.genS;
      this.gen += 1;
      if (this.gen >= this.gens) { this.gen = this.gens; this.moving = false; return 'done'; }
    }
    return null;
  }
}

/** A short scripted nudge: the wheel the mouse runs on, and the mark on the tape. */export class Nudge {
  constructor(secs = 1.2) { this.secs = secs; this.reset(); }
  reset() { this.t = 0; this.moving = false; }
  get busy() { return this.moving; }
  get u() { return Math.min(1, this.t / this.secs); }
  /** A value that eases out to 1 and then holds. */
  get v() { return 1 - Math.pow(1 - this.u, 3); }
  go() { this.t = 0; this.moving = true; }
  step(d) {
    if (!this.moving) return null;
    this.t += d;
    if (this.t >= this.secs) { this.t = this.secs; this.moving = false; return 'done'; }
    return null;
  }
}

// ------------------------------------------------------------------ record ----

/**
 * The four readings the two scenes compare, and the real record beside them.
 * `under` names the dialled world that produces `say`.
 */
export const RECORD = [
  {
    key: 'tails', tag: 'mouse tails', under: 'lamarck', beat: 1,
    say: 'no tails by gen 10', real: '901 of 901 tailed', realSub: '5 generations',
  },
  {
    key: 'neck', tag: 'giraffe neck', under: 'lamarck', beat: 1,
    say: 'calves get the stretch', real: 'stretch goes nowhere',
  },
  {
    key: 'beak', tag: 'finch beak', under: 'foresight', beat: 2,
    say: 'with the hard seeds', real: 'beak depth tracked the seeds',
  },
  {
    key: 'var', tag: 'no variation', under: 'none', beat: 3,
    say: 'all 12 gone by gen 3', real: 'no variation, no change',
  },
];

/** The three what-if predictions, in the order the setup board lists them. */
export const PREDICTIONS = [
  { key: 'tails', q: 'the fifth generation of mice', opts: [
    { v: 'gone', label: 'tails half as long' },
    { v: 'same', label: 'tails as long as ever' },
  ] },
  { key: 'beak', q: 'the useful slip arrives', opts: [
    { v: 'now', label: 'the moment seeds harden' },
    { v: 'wait', label: 'only after a wait' },
  ] },
  { key: 'var', q: 'no variation, then a climate change', opts: [
    { v: 'die', label: 'they all die' },
    { v: 'some', label: 'some survive' },
  ] },
];

export const RIGHT_ANSWER = { tails: 'gone', beak: 'now', var: 'die' };

/** Text for a record row under the dialled world. */
export function recordSay(row, world) {
  if (row.key === 'tails') return world === 'lamarck' ? row.say : 'tails as long as ever';
  if (row.key === 'neck') return world === 'lamarck' ? row.say : row.real;
  if (row.key === 'beak') return world === 'foresight' ? row.say : 'the deep beaks fed';
  return row.say;
}

/** A human summary of a run, held to a short callout (S1.6). */
export function tailCallout(run) {
  if (run.world === 'real') return 'tails: 100%';
  return `tails: ${run.tail}%`;
}

export const DEG = '\u00b0';
export const DOT = '\u00b7';
export const ARROW = '\u2192';
export const TICK = '\u2713';
export const CROSS = '\u2717';
export const TIMES = '\u00d7';
export const UP = '\u2191';
