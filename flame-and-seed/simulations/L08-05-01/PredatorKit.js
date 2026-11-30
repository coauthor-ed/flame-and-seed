/**
 * PredatorKit - models and drawings for L08-05-01 "The pigeon loft": a
 * population of beetles whose colour is inherited, a bird that eats what it
 * sees first, and the colour chart the learner watches move.
 * Not a scene: no class export.
 *
 * The model is the real one, not a cartoon of it:
 *   - every beetle carries a GENE (0 pale .. 1 dark) and is born wearing it;
 *   - each generation the bird removes the ones that contrast with the ground
 *     (a bird does not aim, it just takes what it finds first, so the score
 *     carries a little noise), and the rest breed;
 *   - a child copies one surviving parent's gene, plus one small random slip
 *     scaled by the mutation dial - random, and never aimed;
 *   - a run always ends: it counts generations to the number asked for.
 *
 * Numbers (the scene's own; the slide names only "twenty generations"):
 *   POP          40      beetles on the ground
 *   EAT          11      eaten per generation, so 29 breed: more are born
 *                         than survive
 *   GEN_S        1.25    seconds per generation ("about a second", the Lens)
 *   RUN_GENS     20      the slide's "twenty generations"
 *   MINIPOP      12      beetles in the explain scene's small panels
 *   L_RUN        8       generations in the Lamarck preview
 *   SAND 0.17            the shade of pale sand
 *   BARK 0.83            the shade of dark bark
 *   MEAN0 0.50   SD0 0.13   the founding population: a mean shade and how
 *                         spread out it is
 *   MUT   0.35           the default mutation dial
 *   MUT_SD 0.055         one copying slip, times three and times the dial:
 *                         0.058 at the default dial, 0.165 at the top
 *   CHANGE_EVERY 6       generations per background when it is "changing"
 *   DAWN 0.24            Lamarck's rule: a beetle's worn colour, after one
 *                         lifetime on this ground, is 24% of the way to the
 *                         ground's shade. Only the preview scene uses it.
 *
 * Every run is bounded: reset() -> run(gens) -> step(d) returns 'gen' or
 * 'run-done' and never leaves `running` true for ever (S7).
 */
import {
  rr, ellipse, pill, mix, alpha, lighten, darken, font, mulberry32, outBack,
} from '../shared/StoryKit.js';

export const POP = 40;
export const EAT = 11;
export const GEN_S = 1.25;
export const HUNT_S = 0.92;
export const FREE_S = 0.55;
export const RUN_GENS = 20;
export const MINIPOP = 12;
export const L_RUN = 8;
export const SAND = 0.17;
export const BARK = 0.83;
export const MEAN0 = 0.5;
export const SD0 = 0.13;
export const MUT = 0.35;
export const MUT_SD = 0.055;
export const CHANGE_EVERY = 6;
export const DAWN = 0.24;
export const SEED = 80501;

export const DOT = '\u00b7';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const clamp01 = (v) => clamp(v, 0, 1);
export const smooth = (u) => { const x = clamp01(u); return x * x * (3 - 2 * x); };

/** A sampler of normal(0,1) draws from a uniform stream (Box-Muller, cached). */
function gaussOf(rnd) {
  let spare = null;
  return () => {
    if (spare !== null) { const s = spare; spare = null; return s; }
    let u = 0;
    let v = 0;
    while (u === 0) u = rnd();
    while (v === 0) v = rnd();
    const r = Math.sqrt(-2 * Math.log(u));
    const th = 2 * Math.PI * v;
    spare = r * Math.sin(th);
    return r * Math.cos(th);
  };
}

// ------------------------------------------------------------------ colour ---

/**
 * The one colour scale the whole lesson is about: 0 pale, 1 dark. Both ends
 * are token mixes, and the two grounds are the two ends of the same scale, so
 * "this beetle matches this ground" stays true in either theme.
 */
const paleEnd = (c) => c.s2;
const darkEnd = (c) => darken(mix(c.waste, c.bgDeep, 0.4), 0.3);
export function shadeCol(c, v) { return mix(paleEnd(c), darkEnd(c), clamp01(v)); }
/** The ground a bird is hunting over: pale sand, or dark bark. */
export function groundCol(c, kind) {
  if (kind.startsWith('bark')) return mix(darkEnd(c), c.s8, 0.2);
  return mix(lighten(paleEnd(c), 0.34), c.bgSurface, 0.12);
}
export function groundShade(kind) {
  if (kind === 'bark') return BARK;
  if (kind === 'sand') return SAND;
  return 0.5;
}
export function bgLabel(kind) {
  if (kind === 'bark') return 'dark bark';
  if (kind === 'sand') return 'pale sand';
  if (kind === 'bark2') return 'dark bark';
  if (kind === 'sand2') return 'pale sand';
  return 'changing';
}
/** The short name, for the record lines. */
export function shortLabel(kind) {
  if (kind.startsWith('bark')) return 'bark';
  if (kind.startsWith('sand')) return 'sand';
  return 'changing';
}
// ------------------------------------------------------------------ beetle ----

/**
 * A beetle from above, as a bird sees it: three legs a side, two wing cases
 * split down the middle, a head with antennae, and a face. `col` is its gene
 * colour, so a pale beetle on dark bark is a different animal to look at from
 * the same dark one on pale sand. o: { face, dir, walk, gone, pop, mood }.
 */
export function drawBeetle(ctx, c, x, y, s, col, t, o = {}) {
  const gone = clamp01(o.gone ?? 0);
  if (gone >= 1) return;
  const pop = o.pop == null ? 1 : clamp01(o.pop);
  const sc = s * (1 + 0.22 * (outBack(pop) - 1)) * (1 - gone);
  if (sc <= 0.02) return;
  const dir = o.dir ?? 1;
  const walk = o.walk ? Math.sin(t * 5 + (o.phase ?? 0)) * 1.4 : 0;
  ctx.save();
  if (gone > 0) ctx.globalAlpha *= 1 - gone;
  ctx.translate(x, y + walk);
  ctx.scale(sc * dir, sc);
  // legs, behind the body
  ctx.strokeStyle = darken(col, 0.6);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const lx = -5.5 + i * 5.5;
      const k = Math.sin(t * 9 + i * 1.3 + side) * (o.walk ? 1.8 : 0.5);
      ctx.beginPath();
      ctx.moveTo(lx, 3);
      ctx.lineTo(lx + side * 2, 8 + k * 0.4);
      ctx.lineTo(lx + side * 6, 9.5 + k);
      ctx.stroke();
    }
  }
  // cushion shade, then the body
  ellipse(ctx, 0, 1.5, 13, 10, 0);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ellipse(ctx, 0, 0, 13, 10, 0);
  ctx.fillStyle = col;
  ctx.fill();
  // the split between the wing cases
  ctx.strokeStyle = darken(col, 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -8.4);
  ctx.lineTo(0, 8.4);
  ctx.stroke();
  // highlight arc
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 10, 0, Math.PI * 1.05, Math.PI * 1.75);
  ctx.strokeStyle = alpha(lighten(col, 0.65), 0.85);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
  // head and antennae
  ellipse(ctx, 0, -11.5, 6, 5.4, 0);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  ellipse(ctx, 0, -12.6, 6, 5.4, 0);
  ctx.fillStyle = darken(col, 0.05);
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.55);
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 3.4, -16.4);
    ctx.quadraticCurveTo(side * 8, -21, side * 11, -19.5);
    ctx.stroke();
  }
  if (o.face !== false) {
    const ink = darken(col, 0.72);
    const hi = lighten(col, 0.85);
    for (const side of [-1, 1]) {
      ellipse(ctx, side * 2.2, -13.4, 1.9, 2.1, 0);
      ctx.fillStyle = hi;
      ctx.fill();
      ellipse(ctx, side * 2.2 + 0.4, -13.1, 1, 1.15, 0);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (o.mood === 'x') {
      ctx.moveTo(-2.4, -9.4);
      ctx.lineTo(2.4, -9.4);
    } else {
      ctx.arc(0, -11, 2.1, 0.25 * Math.PI, 0.75 * Math.PI);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** A small ring where a beetle was taken: it fades and grows, then is gone. */
export function drawPuff(ctx, c, x, y, u, col) {
  const k = clamp01(u);
  ctx.save();
  ctx.globalAlpha *= 1 - k;
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, 5 + k * 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 2 + k * 5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  ctx.restore();
}

/** The beetle grid inside a ground box: u, v are fractions of the box. */
export function beetlePos(g, b) {
  return { x: g.x + (b.u + b.jx * 0.06) * g.w, y: g.y + (b.v + b.jy * 0.06) * g.h };
}

/** A bare twig, for the bird to sit on while nothing is happening. */
export function drawTwig(ctx, c, x0, y0, x1, y1) {
  ctx.save();
  ctx.strokeStyle = darken(c.waste, 0.35);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0 + 3);
  ctx.quadraticCurveTo((x0 + x1) / 2, y1 - 5, x1, y1);
  ctx.stroke();
  ctx.fillStyle = darken(mix(c.s3, c.waste, 0.45), 0.2);
  for (let i = 0; i < 3; i++) {
    const u = 0.25 + i * 0.26;
    const lx = x0 + (x1 - x0) * u;
    const ly = y0 + (y1 - y0) * u - 4;
    ctx.beginPath();
    ctx.ellipse(lx + (i % 2 ? 7 : -7), ly - 3, 8, 4.5, i % 2 ? -0.5 : 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ ground ----

/** The ground the bird hunts over: a lit panel with a lift, plus its texture. */
export function drawGround(ctx, c, g, kind, t, o = {}) {
  const { x, y, w, h } = g;
  const col = o.col ?? groundCol(c, kind);
  rr(ctx, x, y + 5, w, h, 12);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, 12);
  else ctx.rect(x, y, w, h);
  ctx.clip();
  if (kind.startsWith('bark')) {
    // bark: long vertical grooves, and a little moss in the cracks
    ctx.strokeStyle = alpha(darken(col, 0.4), 0.55);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 7; i++) {
      const gx = x + (w * i) / 7;
      ctx.moveTo(gx, y - 2);
      ctx.lineTo(gx + Math.sin(i * 2.1) * 4, y + h + 2);
    }
    ctx.stroke();
    ctx.fillStyle = alpha(darken(mix(c.s3, c.waste, 0.4), 0.2), 0.5);
    for (let i = 0; i < 9; i++) {
      const px = x + ((i * 149) % 1000) / 1000 * w;
      const py = y + ((i * 83) % 1000) / 1000 * h;
      ctx.beginPath();
      ctx.ellipse(px, py, 4.5, 2.6, i, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // sand: grit and a few pebbles, no lines
    ctx.fillStyle = alpha(darken(col, 0.22), 0.5);
    for (let i = 0; i < 70; i++) {
      const px = x + ((i * 97) % 1000) / 1000 * w;
      const py = y + ((i * 61) % 1000) / 1000 * h;
      ctx.beginPath();
      ctx.arc(px, py, 1.3 + (i % 3) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 4; i++) {
      const px = x + (0.12 + i * 0.24) * w;
      const py = y + (0.16 + (i % 2) * 0.62) * h;
      ellipse(ctx, px, py + 2, 7, 4.4, 0);
      ctx.fillStyle = darken(col, 0.32);
      ctx.fill();
      ellipse(ctx, px, py, 7, 4.4, 0);
      ctx.fillStyle = mix(col, c.bgSurface, 0.3);
      ctx.fill();
    }
  }
  // one lit edge along the top, one shaded edge along the bottom
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = alpha(lighten(col, 0.4), 0.7);
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 3);
  ctx.lineTo(x + w - 14, y + 3);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = alpha(darken(col, 0.35), 0.6);
  ctx.beginPath();
  ctx.moveTo(x + 14, y + h - 3);
  ctx.lineTo(x + w - 14, y + h - 3);
  ctx.stroke();
  ctx.restore();
  rr(ctx, x, y, w, h, 12);
  ctx.strokeStyle = alpha(darken(col, 0.5), 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
}

// ------------------------------------------------------------------- chart ----

/** 7 bins from pale (left) to dark (right); the mean sits between two of them. */
export const BINS = 7;
export function binOf(v) { return clamp(Math.floor(v * BINS), 0, BINS - 1); }
export function binCentre(i) { return (i + 0.5) / BINS; }

/**
 * The colour-spread card. o: { bins, mean, sd, ghost, kind, title, tag }.
 * `ghost` is the distribution at the start of the run, drawn behind the bars as
 * a faint outline, so the slide can see the chart move.
 */
export function drawChart(ctx, c, r, o = {}) {
  const { x, y, w, h } = r;
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (o.title) pill(ctx, c, o.title, x + 14, y + 2, { bg: o.titleBg ?? c.s5, size: 14, align: 'left' });

  const px = x + 18;
  const py = y + (o.title ? 40 : 30);
  const pw = w - 36;
  const ph = h - (o.title ? 108 : 92);
  const bins = o.bins ?? new Array(BINS).fill(0);
  const top = Math.max(1, ...bins, ...(o.ghost ?? [1]));
  const slot = pw / BINS;
  const bw = Math.max(6, slot - 7);
  // the bar the ground would hide
  if (o.kind) {
    const gx = px + groundShade(o.kind) * pw;
    ctx.strokeStyle = alpha(c.warning, 0.75);
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(gx, py - 4);
    ctx.lineTo(gx, py + ph);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (o.ghost) {
    const gt = Math.max(1, ...o.ghost);
    o.ghost.forEach((n, i) => {
      const bh = (n / gt) * ph;
      if (bh < 1) return;
      rr(ctx, px + i * slot + 3, py + ph - bh, bw, bh, 4);
      ctx.strokeStyle = alpha(c.labelMuted, 0.34);
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }
  bins.forEach((n, i) => {
    const bh = (n / top) * ph;
    const bx = px + i * slot + 3.5;
    if (bh > 1) {
      rr(ctx, bx, py + ph - bh, bw, bh, 4);
      ctx.fillStyle = shadeCol(c, binCentre(i));
      ctx.fill();
      rr(ctx, bx, py + ph - bh, bw, Math.min(6, bh), 4);
      ctx.fillStyle = lighten(shadeCol(c, binCentre(i)), 0.45);
      ctx.fill();
    } else {
      rr(ctx, bx, py + ph - 2, bw, 2, 1);
      ctx.fillStyle = alpha(c.labelMuted, 0.4);
      ctx.fill();
    }
  });
  // the mean
  const mx = px + o.mean * pw;
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(mx, py - 8);
  ctx.lineTo(mx, py + ph + 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mx, py - 2);
  ctx.lineTo(mx - 6, py - 12);
  ctx.lineTo(mx + 6, py - 12);
  ctx.closePath();
  ctx.fillStyle = c.accent;
  ctx.fill();
  // the axis words
  pill(ctx, c, 'pale', x + 2, y + h - 44, { bg: shadeCol(c, 0.1), size: 13 });
  pill(ctx, c, 'dark', x + w - 2, y + h - 44, { bg: shadeCol(c, 0.88), ink: c.label, size: 13, align: 'right' });
  if (o.kind) pill(ctx, c, `ground: ${bgLabel(o.kind)}`, x + w / 2, y + h - 14, { bg: c.warning, size: 13 });
}

// -------------------------------------------------------------------- bird ----

/**
 * The bird, side-on, with a face: it hovers over the ground and takes what it
 * sees. o: { t, mood, s, alpha, dir, flap }.
 */
export function drawBird(ctx, c, x, y, s, t, o = {}) {
  const flap = o.flap ?? 0.5 + 0.5 * Math.sin(t * 7);
  const body = mix(c.glass, c.label, 0.35);
  const ink = darken(mix(c.glass, c.bgDeep, 0.55), 0.2);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y);
  ctx.scale(s * (o.dir ?? 1), s);
  // tail
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.lineTo(-25, -5);
  ctx.lineTo(-22, 1);
  ctx.lineTo(-25, 7);
  ctx.closePath();
  ctx.fillStyle = darken(body, 0.25);
  ctx.fill();
  // wing
  ctx.save();
  ctx.translate(-1, -1);
  ctx.rotate(-0.35 - flap * 0.5);
  ellipse(ctx, 0, 0, 13, 7, 0);
  ctx.fillStyle = darken(body, 0.3);
  ctx.fill();
  ellipse(ctx, 0, -1.5, 13, 7, 0);
  ctx.fillStyle = mix(body, c.s5, 0.3);
  ctx.fill();
  ctx.restore();
  // body: cushion, flat fill, highlight
  ellipse(ctx, 0, 2, 15, 11, 0);
  ctx.fillStyle = darken(body, 0.4);
  ctx.fill();
  ellipse(ctx, 0, 0, 15, 11, 0);
  ctx.fillStyle = body;
  ctx.fill();
  ellipse(ctx, -4, -5, 6, 3, -0.35);
  ctx.fillStyle = lighten(body, 0.55);
  ctx.fill();
  // head
  ellipse(ctx, 12, -6, 8.5, 8, 0);
  ctx.fillStyle = darken(body, 0.32);
  ctx.fill();
  ellipse(ctx, 12, -7, 8.5, 8, 0);
  ctx.fillStyle = body;
  ctx.fill();
  // beak
  ctx.beginPath();
  ctx.moveTo(19, -7);
  ctx.lineTo(29, -4.5);
  ctx.lineTo(19, -1.5);
  ctx.closePath();
  ctx.fillStyle = c.warning;
  ctx.fill();
  // eye
  ellipse(ctx, 13, -9, 3.2, 3.2, 0);
  ctx.fillStyle = darken(c.bgDeep, 0.05);
  ctx.fill();
  ellipse(ctx, 14, -10, 1.2, 1.2, 0);
  ctx.fillStyle = c.label;
  ctx.fill();
  if (o.mood === 'eat') {
    ctx.strokeStyle = darken(c.bgDeep, 0.1);
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(22, -5, 4, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  if (o.shadow) {
    ctx.save();
    ctx.globalAlpha *= 0.18;
    ellipse(ctx, x, y + 26 * s, 17 * s, 6 * s, 0);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.restore();
  }
}

// ------------------------------------------------------------------ pigeon ----

/**
 * A rock dove, the breeder's bird: a plump body, a small head, a beak, a tail
 * and a face. Two of them, and something chooses between them.
 */
export function drawPigeon(ctx, c, x, y, s, t, o = {}) {
  const col = o.col ?? mix(c.glass, c.label, 0.5);
  const dir = o.dir ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  // tail
  ctx.beginPath();
  ctx.moveTo(-14, -2);
  ctx.lineTo(-30, -8);
  ctx.lineTo(-26, 1);
  ctx.lineTo(-30, 9);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  // feet
  ctx.strokeStyle = darken(c.warning, 0.35);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const lx of [-6, 4]) {
    ctx.beginPath();
    ctx.moveTo(lx, 8);
    ctx.lineTo(lx - 1, 14);
    ctx.moveTo(lx - 1, 14);
    ctx.lineTo(lx - 6, 16);
    ctx.moveTo(lx - 1, 14);
    ctx.lineTo(lx + 4, 16);
    ctx.stroke();
  }
  // body
  ellipse(ctx, 0, 3, 16, 12, 0);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ellipse(ctx, 0, 1, 16, 12, 0);
  ctx.fillStyle = col;
  ctx.fill();
  // wing
  ctx.beginPath();
  ctx.moveTo(-6, -6);
  ctx.quadraticCurveTo(6, -9, 9, 2);
  ctx.quadraticCurveTo(0, 6, -6, 2);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.22);
  ctx.fill();
  ellipse(ctx, -6, -5, 7, 3, -0.3);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  // head
  ellipse(ctx, 13, -9, 8, 7.5, 0);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ellipse(ctx, 13, -10, 8, 7.5, 0);
  ctx.fillStyle = lighten(col, 0.12);
  ctx.fill();
  // beak and the little knob on top
  ctx.beginPath();
  ctx.moveTo(20, -11);
  ctx.lineTo(28, -8);
  ctx.lineTo(20, -5);
  ctx.closePath();
  ctx.fillStyle = c.warning;
  ctx.fill();
  ellipse(ctx, 14, -18, 3.4, 2.6, 0);
  ctx.fillStyle = c.warning;
  ctx.fill();
  // eye, with an iris ring
  ellipse(ctx, 15, -12, 3, 3, 0);
  ctx.fillStyle = lighten(c.warning, 0.5);
  ctx.fill();
  ellipse(ctx, 15.6, -12, 1.7, 1.7, 0);
  ctx.fillStyle = darken(c.bgDeep, 0.1);
  ctx.fill();
  ellipse(ctx, 16.2, -12.6, 0.7, 0.7, 0);
  ctx.fillStyle = c.label;
  ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------------ strip -----

/** The colour chart in one line, for the small panels of the explain scene. */
export function drawStrip(ctx, c, x, y, w, h, bins, mean, kind) {
  const slot = w / BINS;
  const top = Math.max(1, ...bins);
  bins.forEach((n, i) => {
    const bh = (n / top) * h;
    const bx = x + i * slot + 2;
    if (bh > 1) {
      rr(ctx, bx, y + h - bh, slot - 4, bh, 3);
      ctx.fillStyle = shadeCol(c, binCentre(i));
      ctx.fill();
    } else {
      rr(ctx, bx, y + h - 2, slot - 4, 2, 1);
      ctx.fillStyle = alpha(c.labelMuted, 0.4);
      ctx.fill();
    }
  });
  if (kind) {
    const gx = x + groundShade(kind) * w;
    ctx.strokeStyle = alpha(c.warning, 0.8);
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(gx, y - 5);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const mx = x + mean * w;
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(mx, y - 6);
  ctx.lineTo(mx, y + h);
  ctx.stroke();
}

/** A tick or a cross, for a chip that says whether a thing happened. */
export function drawMark(ctx, c, x, y, r, ok, col) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y);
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

// ------------------------------------------------------------------- model ----

/**
 * A population of beetles and the run that changes it. reset() -> run(n) ->
 * step(d). step returns 'gen' when a generation turned over and 'run-done' on
 * the last one; `busy` is true for exactly as long as the run lasts.
 */
export class Pop {
  constructor(o = {}) { this.reset(o); }

  reset(o = {}) {
    const n = o.n ?? POP;
    this.n = n;
    this.seed = o.seed ?? SEED;
    this.rnd = mulberry32(this.seed);
    this.mut = o.mut ?? MUT;
    this.hunt = o.hunt !== false;
    this.bg = o.bg ?? 'sand';
    this.lamarck = !!o.lamarck;
    this.wears = o.wears ?? !!o.lamarck;   // show the body darkening: the premise either way
    this.change = o.change ?? CHANGE_EVERY;
    this.rate = o.rate ?? 1;
    this.gens = o.gens ?? 0;
    this.since = 0;
    this.eatN = o.eatN ?? Math.max(1, Math.round((n * EAT) / POP));
    this.bornOf = 0;
    this.lived = n;
    this.t = 0;
    this.running = false;
    this.busy = false;
    this.runGens = 0;
    // the run's launch token: where the current run started and whether this
    // generation has already bred. Set here too, not only in run(), so a
    // scene mounted straight onto a beat has the same fields as one that
    // walked there.
    this.runFrom = this.gens;
    this._bred = false;
    this.eaten = [];
    this.puffs = [];
    this.changed = 0;
    this.b = [];
    const cols = o.cols ?? 8;
    const rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) {
      this.b.push({
        i, u: (i % cols + 0.5) / cols, v: (Math.floor(i / cols) + 0.5) / rows,
        jx: this.rnd() - 0.5, jy: this.rnd() - 0.5, rot: (this.rnd() - 0.5) * 0.6,
        phase: this.rnd() * 6.283, gene: 0, born: 0, gone: 0, pop: 1, dead: false,
      });
    }
    if (!o.keep) {
      const g = gaussOf(this.rnd);
      for (const b of this.b) b.gene = clamp01(MEAN0 + g() * SD0);
    }
  }

  /** The ground in force right now; 'changing' swaps it every few generations. */
  kind() {
    if (this.bg !== 'changing') return this.bg;
    return Math.floor(this.since / this.change) % 2 === 0 ? 'sand' : 'bark';
  }

  /** The colour a beetle wears after one lifetime on this ground. */
  worn(b) {
    return b.gene + (groundShade(this.kind()) - b.gene) * DAWN;
  }

  /** The spread of the inherited colours, as seven bins and a mean. */
  stats() {
    const bins = new Array(BINS).fill(0);
    let sum = 0;
    let sq = 0;
    let k = 0;
    let lo = 1;
    let hi = 0;
    for (const b of this.b) {
      bins[binOf(b.gene)] += 1;
      sum += b.gene;
      sq += b.gene * b.gene;
      if (b.gene < lo) lo = b.gene;
      if (b.gene > hi) hi = b.gene;
      k += 1;
    }
    const mean = sum / k;
    return { bins, mean, sd: Math.sqrt(Math.max(0, sq / k - mean * mean)), range: hi - lo, n: k };
  }

  /** A copy of the current distribution, for the chart's ghost bars. */
  ghost() { return this.stats().bins.slice(); }

  /** How well the whole population is hidden on this ground, 0..1. */
  fit() {
    const s = this.stats();
    const gap = Math.abs(s.mean - groundShade(this.kind()));
    return clamp01(1 - (gap * 1.4 + s.sd * 2) / 0.5);
  }

  /** Run `gens` more generations from wherever the population is now. */
  run(gens) {
    this.runFrom = this.gens;
    this.runGens = Math.max(1, gens);
    this.t = 0;
    this.running = true;
    this.busy = true;
    this.eaten = [];
    this.puffs = [];
    this._bred = false;
    this._choose();
  }

  /** One generation's worth of events, in the order the bird meets them. */
  _choose() {
    const bg = groundShade(this.kind());
    if (!this.hunt) { this.eaten = []; return; }
    const alive = this.b.filter((x) => !x.dead);
    const taken = alive
      .map((x) => ({ x, s: Math.abs(x.gene - bg) + this.rnd() * 0.16 }))
      .sort((p, q) => q.s - p.s)
      .slice(0, this.eatN)
      .sort((p, q) => p.x.u - p.x.u);
    this.eaten = taken.map((p, k) => ({
      i: p.x.i, at: ((k + 0.5) / taken.length) * HUNT_S, hit: false,
    }));
  }

  /** The survivors breed: every child copies one of them, plus one slip. */
  _breed() {
    const g = gaussOf(this.rnd);
    const parents = this.b.filter((x) => !x.dead);
    this.lived = parents.length;
    const from = this.lamarck ? (x) => this.worn(x) : (x) => x.gene;
    let changed = 0;
    for (let i = 0; i < this.b.length; i++) {
      const kid = this.b[i];
      const mum = parents[Math.floor(this.rnd() * parents.length)];
      if (!mum) break;
      // one copying slip, scaled by the dial; at the top of the dial a single
      // slip is bigger than the whole founding spread, which is the point of the
      // 'slips plenty' case: variants land everywhere, including past the ends
      const slip = this.mut > 0 ? g() * this.mut * MUT_SD * 3 : 0;
      const gene = clamp01(from(mum) + slip);
      if (Math.abs(gene - kid.gene) > 0.035) changed += 1;
      kid.gene = gene;
      kid.dead = false;
      kid.gone = 0;
      kid.pop = 0;
      kid.born = 0;
    }
    this.bornOf = this.b.length;
    this.changed = changed;
    this._bred = true;
  }

  _endGen() {
    this.gens += 1;
    this.since += 1;
    this.t = 0;
    this.eaten = [];
    this._bred = false;
    if (this.gens - this.runFrom >= this.runGens) {
      this.running = false;
      this.busy = false;
      return 'run-done';
    }
    this._choose();
    return 'gen';
  }

  step(d) {
    for (const b of this.b) {
      if (this.running) b.born = Math.min(3, b.born + d);
      if (b.pop < 1) b.pop = Math.min(1, b.pop + d / 0.32);
      if (b.dead) b.gone = Math.min(1, b.gone + d / 0.18);
    }
    for (const p of this.puffs) p.t += d;
    this.puffs = this.puffs.filter((p) => p.t < 0.55);
    if (!this.running) return null;
    this.t += d * this.rate;
    for (const e of this.eaten) {
      if (e.hit || this.t < e.at) continue;
      e.hit = true;
      const b = this.b[e.i];
      b.dead = true;
      b.gone = 0;
      this.puffs.push({ u: b.u, v: b.v, t: 0 });
    }
    const span = this.hunt ? HUNT_S : FREE_S;
    if (this.t >= span && !this._bred) this._breed();
    if (this.t >= GEN_S || (this.hunt === false && this.t >= FREE_S + 0.4)) return this._endGen();
    return null;
  }

  /** The bird's path across a ground box, for the swoop. */
  birdAt(g, t) {
    const u = clamp01(this.t / HUNT_S);
    const e = smooth(u);
    return {
      x: g.x - 14 + e * (g.w + 24),
      y: g.y - 26 + Math.sin(u * Math.PI) * (g.h * 0.4 + 22),
      u,
    };
  }

  /** The bird (or the learner's finger) takes one beetle. */
  take(i) {
    const b = this.b[i];
    if (!b || b.dead) return false;
    b.dead = true;
    b.gone = 0;
    this.puffs.push({ u: b.u, v: b.v, t: 0 });
    this.lived = this.b.filter((x) => !x.dead).length;
    return true;
  }

  /** The living beetles, nearest first, for a tap on the canvas. */
  hit(g, p) {
    let best = -1;
    let bd = 20;
    for (const b of this.b) {
      if (b.dead) continue;
      const q = beetlePos(g, b);
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bd) { bd = d; best = b.i; }
    }
    return best;
  }

  /** Draw every beetle, the ones taken, and the bird when it is out. */
  draw(ctx, c, g, t, o = {}) {
    const order = this.b.slice().sort((p, q) => p.v - q.v);
    for (const b of order) {
      const p = beetlePos(g, b);
      drawBeetle(ctx, c, p.x, p.y, o.scale ?? 1, shadeCol(c, b.gene), t, {
        phase: b.phase, gone: b.gone, pop: b.pop, walk: this.running && !b.dead, dir: b.jx > 0 ? 1 : -1,
      });
      if (this.wears) {
        const w = b.born / 3;
        if (w > 0.05) {
          ctx.save();
          ctx.globalAlpha *= 0.5 * Math.min(1, w);
          ellipse(ctx, p.x, p.y, 13 * (o.scale ?? 1), 10 * (o.scale ?? 1), 0);
          ctx.fillStyle = shadeCol(c, this.worn(b));
          ctx.fill();
          ctx.restore();
        }
      }
    }
    for (const p of this.puffs) {
      const q = beetlePos(g, p);
      drawPuff(ctx, c, q.x, q.y, p.t / 0.55, c.label);
    }
    if (this.hunt && this.running && this.t < HUNT_S) {
      const b = this.birdAt(g, t);
      drawBird(ctx, c, b.x, b.y, o.birdScale ?? 0.95, t, { shadow: true, mood: 'eat' });
    }
  }
}

/** Run a model to its end without drawing it: the state a later beat starts from. */
export function fastRun(pop, gens) {
  pop.run(gens);
  let guard = 0;
  while (pop.running && guard++ < 40000) pop.step(0.05);
  pop.t = 0;
  pop.eaten = [];
  pop.puffs = [];
  return pop.stats();
}

/** "mean 19% dark" - the one number the colour chart is read by. */
export function meanPct(stats) { return Math.round(stats.mean * 100); }
