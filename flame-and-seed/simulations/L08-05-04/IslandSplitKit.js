/**
 * IslandSplitKit - the shared world behind every scene of L08-05-04
 * ("New kinds"): two islands of finches, the sea between them, the finches
 * themselves (beak size IS the model's one number), the seed patch each island
 * feeds on, the allele bar, and the interbreeding test that counts fertile
 * young. Also the drift coin-toss and the tree of life that the explain scene
 * replays. No scene class lives here.
 *
 * THE MODEL. One allele pair, two forms. B (big beak) and b (small beak); the
 * only number a population carries is p, the share of birds carrying B, and a
 * bird's mean beak depth is drawn at
 *
 *     beak(p) = 6 mm + 6 mm * p        (a real ground finch: 6 to 12 mm)
 *
 * so p = 1 is an island of 12 mm beaks, p = 0 an island of 6 mm ones, and the
 * two islands' divergence is just |pA - pB|. Selection pulls p toward a target
 * (hard seeds favour big beaks, t = 1; soft seeds favour small, t = 0; the same
 * seeds on both islands select neither way, t = 0.5), and drift nudges p by a
 * random walk whose step size is sqrt(p(1-p)/N): the larger the population, the
 * smaller the nudge. That single 1/sqrt(N) is the whole of beat 4.
 *
 * Generations are the clock. A run steps in slices of a few hundred
 * generations, so "a hundred thousand generations" is a few seconds of
 * animation, and the Lens card says so.
 *
 * Isolation is separation plus time: iso = 1 - exp(-K * G * |pA - pB|). Time
 * alone does nothing, difference alone does nothing; the product is what the
 * slide's courtship calls, breeding seasons and egg proteins stand for. The
 * interbreeding test then counts fertile young out of ten pairings, and the
 * verdict follows the count, not the look:
 *
 *     8 or more fertile young  -> one species
 *     4 to 7 fertile young     -> blurry edge
 *     3 or fewer               -> two species
 *
 * Model numbers (the slides give none but "a population of twenty"):
 *   beak depth 6 to 12 mm; large island 2000 birds, tiny island 20;
 *   runs of 1 000, 10 000 and 100 000 generations; ten pairings per test.
 *   With the split (hard vs soft) the same numbers come out of every seed:
 *   1 000 generations -> beaks about 1 mm apart, 10 of 10 fertile, one species;
 *   10 000 -> about 4.7 mm apart, 8 of 10, still one species;
 *   100 000 -> about 6 mm apart, 1 of 10, two species.
 *   With the same seeds on both islands and both populations large, the two
 *   stay within about half a millimetre of each other at 100 000 generations.
 *   With island B down to twenty birds, its allele frequency swings the whole
 *   way to 0 or 1 by chance alone, and the verdict lands anywhere from
 *   "blurry edge" to "two species" depending on the dice.
 */
import {
  mix, alpha, lighten, darken, rr, stadium, ellipse, font, pill, outBack, mulberry32, sparkle,
} from '../shared/StoryKit.js';

// -- Numbers ------------------------------------------------------------------------

/** mm: the smallest and largest beak depth a ground finch is drawn at. */
export const BEAK_LO = 6;
export const BEAK_HI = 12;
/** p -> mm. The one line the whole kit is built on. */
export const beakMm = (p) => BEAK_LO + (BEAK_HI - BEAK_LO) * p;

/** Birds on a large island, and on the tiny one slide s04 names. */
export const N_LARGE = 2000;
export const N_TINY = 20;
/** Per-generation pull of selection, and the step of the drift walk. */
export const SEL = 2.2e-4;
export const DRIFT = 0.055;
/** Generations x difference -> isolation. */
export const ISO_K = 2.7e-5;
/** Generations per animation slice, and the slice that a run is cut into. */
export const SLICE = 250;
/** Pairings in one interbreeding test. */
export const PAIRS = 10;

/** The generation rungs the observe slide names, with the run length each. */
export const RUNS = [
  { gen: 1000, secs: 2.0 },
  { gen: 10000, secs: 2.8 },
  { gen: 100000, secs: 3.8 },
];

/** The two seed conditions: which allele each island's food favours. */
export const SEEDS = {
  split: { key: 'split', tag: 'hard here, soft there', short: 'split islands', a: 1, b: 0, aTag: 'hard seeds', bTag: 'soft seeds' },
  same: { key: 'same', tag: 'same seeds on both', short: 'same on both', a: 0.5, b: 0.5, aTag: 'mixed seeds', bTag: 'mixed seeds' },
};

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * The one glyph the course font does have that a chip might want, written as a
 * code point so every file here stays pure ASCII (the course's own rule: a
 * stray real glyph in a .js file fails the ASCII gate). Ticks and crosses are
 * drawn as strokes instead - see drawMark - because the font has no glyph for
 * them and a chip with one prints as an empty box.
 */
export const ARROW = String.fromCharCode(0x2192);

/** Standard normal from a seeded stream (Box-Muller, one value cached). */
export function makeGauss(seed) {
  const rnd = mulberry32(seed);
  let spare = null;
  return () => {
    if (spare !== null) { const v = spare; spare = null; return v; }
    let u = 0, v = 0;
    while (u === 0) u = rnd();
    while (v === 0) v = rnd();
    const m = Math.sqrt(-2 * Math.log(u));
    spare = m * Math.sin(2 * Math.PI * v);
    return m * Math.cos(2 * Math.PI * v);
  };
}

// -- The sea, the islands, the seeds ------------------------------------------------

/**
 * The sea: a deep band with a wavy top edge, a darker cushion under the whole
 * thing, a lighter shelf along the surface and a few drifting sparkles.
 * `level` 0 puts the waterline at yTop; 1 drops it to yBot, which is what the
 * interbreeding test does while the two flocks are brought together.
 */
export function drawSea(ctx, c, x0, x1, yTop, yBot, t, level = 0) {
  const y = yTop + (yBot - yTop) * level;
  const edge = (x) => {
    const u = (x - x0) / 90 + t * 0.55;
    return Math.sin(u) * 2.6 + Math.sin(u * 2.3 + 1.1) * 1.5;
  };
  const body = (top, bot) => {
    ctx.beginPath();
    ctx.moveTo(x0, bot);
    for (let x = x0; x <= x1; x += 8) ctx.lineTo(x, y + edge(x) + (top - y));
    ctx.lineTo(x1, bot);
    ctx.closePath();
  };
  ctx.save();
  body(y + 3, yBot + 5);
  ctx.fillStyle = darken(c.water, 0.46);
  ctx.fill();
  body(y + 9, yBot);
  ctx.fillStyle = darken(c.water, 0.18);
  ctx.fill();
  body(y + 26, yBot);
  ctx.fillStyle = darken(c.water, 0.32);
  ctx.fill();
  body(y + 3, y + 11);
  ctx.fillStyle = c.water;
  ctx.fill();
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 8) ctx.lineTo(x, y + edge(x) + 3);
  ctx.lineWidth = 3;
  ctx.strokeStyle = lighten(c.water, 0.5);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const sx = x0 + ((i * 137 + t * 16) % Math.max(20, x1 - x0 - 24)) + 12;
    const sy = y + edge(sx) + 12 + ((i * 31) % 6);
    sparkle(ctx, sx, sy, 2.6 + Math.sin(t * 2 + i) * 0.9, alpha(lighten(c.water, 0.75), 0.8));
  }
  ctx.restore();
}

/**
 * The island: a sand mound with a grass cap, a wet rim where the sea laps it,
 * a few pebbles and three grass tufts. o: { n: pebbles, seed: a fixed seed so
 * the stones do not crawl }.
 */
export function drawIsland(ctx, c, cx, base, w, h, o = {}) {
  const sand = mix(c.wood, c.bgDeep, 0.34);
  const sandLit = lighten(sand, 0.22);
  const grass = mix(c.s3, c.bgDeep, 0.3);
  const grassLit = mix(c.s3, c.bgDeep, 0.1);
  const half = w / 2;
  const arc = (yy, hh) => { ctx.beginPath(); ctx.ellipse(cx, yy, half, hh, 0, Math.PI, 0); ctx.closePath(); };
  const surface = (dx) => base - h * Math.sqrt(Math.max(0, 1 - (dx / half) ** 2));
  ctx.save();
  // cushion: the whole mound, dropped and darkened
  arc(base + 6, h);
  ctx.fillStyle = darken(sand, 0.42);
  ctx.fill();
  // the sand body
  arc(base, h);
  ctx.fillStyle = sand;
  ctx.fill();
  // the grass cap, clipped to the mound
  ctx.save();
  arc(base, h);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(cx - half, base - h * 0.06);
  ctx.quadraticCurveTo(cx, base - h * 2.1, cx + half, base - h * 0.06);
  ctx.lineTo(cx + half, base - h * 0.34);
  ctx.lineTo(cx - half, base - h * 0.34);
  ctx.closePath();
  ctx.fillStyle = grass;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - half * 0.78, base - h * 0.12);
  ctx.quadraticCurveTo(cx - half * 0.28, base - h * 1.52, cx + half * 0.55, base - h * 0.2);
  ctx.lineTo(cx + half * 0.55, base - h * 0.34);
  ctx.lineTo(cx - half * 0.78, base - h * 0.34);
  ctx.closePath();
  ctx.fillStyle = grassLit;
  ctx.fill();
  ctx.restore();
  // the wet rim, where the sea is washing the sand
  ctx.save();
  arc(base, h);
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(cx, base + 2, half, h * 0.5, 0, Math.PI, 0);
  ctx.closePath();
  ctx.lineWidth = 6;
  ctx.strokeStyle = alpha(c.water, 0.4);
  ctx.stroke();
  ctx.restore();
  // pebbles
  const rnd = mulberry32(o.seed ?? 5);
  for (let i = 0; i < (o.n ?? 4); i++) {
    const dx = (rnd() - 0.5) * w * 0.72;
    const pr = 2.6 + rnd() * 3.4;
    const py = surface(dx) + h * 0.34 + rnd() * h * 0.16;
    ellipse(ctx, dx + cx, py + 2, pr, pr * 0.72);
    ctx.fillStyle = darken(sand, 0.32);
    ctx.fill();
    ellipse(ctx, dx + cx, py, pr, pr * 0.72);
    ctx.fillStyle = sandLit;
    ctx.fill();
  }
  // grass tufts on the crown
  for (const dx of [-w * 0.26, w * 0.02, w * 0.3]) {
    const ty = surface(dx) + h * 0.4;
    for (const lean of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, ty + 5);
      ctx.quadraticCurveTo(cx + dx + lean * 3, ty, cx + dx + lean * 6, ty - 7);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = lean === 0 ? grassLit : darken(grass, 0.18);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  ctx.restore();
  return { surface };
}

/**
 * The seed patch a bird feeds on, drawn on the island's shoulder. hard: three
 * big dark husks in an open pod. soft: a scatter of small pale seeds. mixed:
 * both, side by side.
 */
export function drawSeedPatch(ctx, c, x, y, kind, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // a stem, so the patch sits on the island rather than floating
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.quadraticCurveTo(-2, 6, 0, 0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = mix(c.s3, c.bgDeep, 0.3);
  ctx.lineCap = 'round';
  ctx.stroke();
  const pod = (dx, big) => {
    ctx.beginPath();
    ctx.moveTo(dx - 11, 5);
    ctx.quadraticCurveTo(dx, -13, dx + 11, 5);
    ctx.quadraticCurveTo(dx, 11, dx - 11, 5);
    ctx.closePath();
    ctx.fillStyle = mix(c.s3, c.bgDeep, 0.14);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(dx - 9, 4);
    ctx.quadraticCurveTo(dx, -10, dx + 9, 4);
    ctx.quadraticCurveTo(dx, 8, dx - 9, 4);
    ctx.closePath();
    ctx.fillStyle = mix(c.s3, c.bgDeep, 0.42);
    ctx.fill();
    const seeds = big
      ? [[-4.2, -1, 4.6], [4.2, -1, 4.3], [0, -6, 4.0]]
      : [[-4.6, 0, 1.9], [0, -3.6, 1.8], [4.6, 0, 1.9], [0, 2.6, 1.7]];
    for (const [ox, oy, r] of seeds) {
      ellipse(ctx, dx + ox, oy - 4, r, r + 1.8, 0.3);
      ctx.fillStyle = big ? darken(c.wood, 0.5) : lighten(c.s2, 0.5);
      ctx.fill();
      ellipse(ctx, dx + ox - r * 0.3, oy - 5, r * 0.42, r * 0.55, 0.3);
      ctx.fillStyle = big ? darken(c.wood, 0.18) : lighten(c.s2, 0.78);
      ctx.fill();
    }
  };
  if (kind === 'hard') pod(0, true);
  else if (kind === 'soft') pod(0, false);
  else { pod(-13, true); pod(13, false); }
  ctx.restore();
}

// -- The finch ---------------------------------------------------------------------

/**
 * A finch, seen from the side, facing right. The beak is the model: its depth
 * and length both read off `beak` in mm, so a population at p = 1 is a row of
 * heavy beaks and p = 0 a row of fine points. mood: 'calm' | 'happy' | 'x'.
 * o: { alpha, flip, strain }
 */
export function drawFinch(ctx, c, x, y, s, beak, col, t, o = {}) {
  const mm = beak ?? 9;
  const u = clamp((mm - BEAK_LO) / (BEAK_HI - BEAK_LO), 0, 1);   // 0 fine .. 1 heavy
  const body = 12 * s;
  const bl = (3.4 + 6.6 * u) * s;          // beak length
  const bd = (2.0 + 3.4 * u) * s;          // beak depth at the base
  const col2 = o.col2 ?? col;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  if (o.flip) { ctx.translate(x, y); ctx.scale(-1, 1); ctx.translate(-x, -y); }
  ctx.translate(x, y);
  // legs
  ctx.strokeStyle = darken(col, 0.55);
  ctx.lineWidth = Math.max(1.4, 1.8 * s);
  ctx.lineCap = 'round';
  for (const dx of [-3.4, 3.4]) {
    ctx.beginPath();
    ctx.moveTo(dx * s, body * 0.42);
    ctx.lineTo(dx * s, body * 0.86);
    ctx.stroke();
  }
  // tail
  ctx.beginPath();
  ctx.moveTo(-body * 0.72, -body * 0.1);
  ctx.lineTo(-body * 1.5, -body * 0.5);
  ctx.lineTo(-body * 1.34, body * 0.16);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  // cushion under the body
  ellipse(ctx, 0, body * 0.3, body * 0.98, body * 0.74, 0);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  // body
  ellipse(ctx, 0, 0, body * 0.9, body * 0.66, -0.08);
  ctx.fillStyle = col;
  ctx.fill();
  // wing
  ellipse(ctx, -body * 0.16, body * 0.06, body * 0.56, body * 0.34, -0.24);
  ctx.fillStyle = darken(col2, 0.18);
  ctx.fill();
  // highlight
  ellipse(ctx, -body * 0.28, -body * 0.3, body * 0.36, body * 0.16, -0.34);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  // head
  const hx = body * 0.72, hy = -body * 0.56, hr = body * 0.44;
  ellipse(ctx, hx, hy + 3, hr, hr);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, hx - hr * 0.3, hy - hr * 0.42, hr * 0.3, hr * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // beak: a wedge whose depth IS the number
  ctx.beginPath();
  ctx.moveTo(hx + hr * 0.55, hy - bd * 0.34);
  ctx.quadraticCurveTo(hx + hr * 0.55 + bl * 0.6, hy - bd * 0.1, hx + hr * 0.55 + bl, hy + bd * 0.06);
  ctx.quadraticCurveTo(hx + hr * 0.55 + bl * 0.6, hy + bd * 0.5, hx + hr * 0.55, hy + bd * 0.44);
  ctx.closePath();
  ctx.fillStyle = darken(c.s2, 0.28);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx + hr * 0.55, hy - bd * 0.06);
  ctx.lineTo(hx + hr * 0.55 + bl, hy + bd * 0.06);
  ctx.lineTo(hx + hr * 0.55, hy + bd * 0.16);
  ctx.closePath();
  ctx.fillStyle = darken(c.bgDeep, 0.22);
  ctx.fill();
  // eye, and what it is doing
  const ex = hx + hr * 0.1, ey = hy - hr * 0.16, er = Math.max(1.1, hr * 0.2);
  if (o.mood === 'x') {
    ctx.strokeStyle = darken(col, 0.8);
    ctx.lineWidth = Math.max(1.3, hr * 0.16);
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(ex - er, ey - er * sgn);
      ctx.lineTo(ex + er, ey + er * sgn);
      ctx.stroke();
    }
  } else if (o.strain > 0.55) {
    ctx.strokeStyle = darken(col, 0.8);
    ctx.lineWidth = Math.max(1.3, hr * 0.16);
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(ex - er, ey + sgn * er * 0.6);
      ctx.lineTo(ex + er, ey - sgn * er * 0.6);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.85);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex - er * 0.3, ey - er * 0.35, er * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.9);
    ctx.fill();
  }
  // mouth
  ctx.beginPath();
  if (o.mood === 'x') ctx.arc(hx + hr * 0.5, hy + hr * 0.5, hr * 0.22, Math.PI * 0.1, Math.PI * 0.9);
  else ctx.arc(hx + hr * 0.42, hy + hr * 0.3, hr * 0.24, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = Math.max(1.2, hr * 0.14);
  ctx.stroke();
  ctx.restore();
}

/** One chick, for the interbreeding test: round, big-eyed, or x-eyed. */
export function drawChick(ctx, c, x, y, s, col, alive, t, ph = 0) {
  const r = 7 * s;
  const bob = alive ? Math.sin(t * 3 + ph) * 1.2 * s : 0;
  ctx.save();
  ctx.translate(x, y + bob);
  ellipse(ctx, 0, r * 0.8, r * 0.9, r * 0.3);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -r * 0.3, -r * 0.4, r * 0.34, r * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    if (alive) {
      ellipse(ctx, sgn * r * 0.34, -r * 0.1, r * 0.2, r * 0.24);
      ctx.fillStyle = darken(col, 0.85);
      ctx.fill();
      ellipse(ctx, sgn * r * 0.34 - r * 0.06, -r * 0.16, r * 0.07, r * 0.08);
      ctx.fillStyle = lighten(col, 0.9);
      ctx.fill();
    } else {
      ctx.strokeStyle = darken(col, 0.85);
      ctx.lineWidth = Math.max(1.2, r * 0.16);
      ctx.beginPath();
      ctx.moveTo(sgn * r * 0.34 - r * 0.17, -r * 0.27);
      ctx.lineTo(sgn * r * 0.34 + r * 0.17, r * 0.07);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  if (alive) ctx.arc(0, r * 0.36, r * 0.2, 0.14 * Math.PI, 0.86 * Math.PI);
  else ctx.arc(0, r * 0.62, r * 0.22, Math.PI * 1.15, Math.PI * 1.85);
  ctx.strokeStyle = darken(col, 0.75);
  ctx.lineWidth = Math.max(1.2, r * 0.15);
  ctx.stroke();
  ctx.restore();
}

// -- Readouts -------------------------------------------------------------------------

/**
 * The allele bar: one stadium split at p, big-beak share on the left. Plain
 * fills, no text inside (the number goes beside it, so the legibility check
 * never pairs a label with the bar).
 */
export function drawAlleleBar(ctx, c, x, y, w, h, p) {
  const lo = mix(c.bgDeep, c.s1, 0.55);
  const hi = c.s1;
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(lo, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = lo;
  ctx.fill();
  const wA = Math.max(h, w * clamp(p, 0, 1));
  if (wA > h * 0.5) {
    ctx.save();
    rr(ctx, x, y, wA, h, h / 2);
    ctx.clip();
    ctx.fillStyle = hi;
    ctx.fillRect(x, y, wA, h);
    ctx.fillStyle = lighten(hi, 0.45);
    ctx.fillRect(x + 4, y + 3, Math.max(0, wA - 8), Math.max(2, h * 0.22));
    ctx.restore();
  }
  // the p mark: a bright notch riding the split
  const mx = x + w * clamp(p, 0, 1);
  ctx.beginPath();
  ctx.moveTo(mx, y - 4);
  ctx.lineTo(mx + 5, y - 10);
  ctx.lineTo(mx - 5, y - 10);
  ctx.closePath();
  ctx.fillStyle = c.label;
  ctx.fill();
}

/**
 * Generations run so far: a muted label and a big number on its own chip, so
 * the count is readable at a glance and the chip's own fill is what the text
 * is measured against. o: { pop: 0..1 scale pulse on the number }
 */
export function drawGenCounter(ctx, c, x, y, gen, o = {}) {
  const pop = o.pop ?? 0;
  const n = gen >= 100000 ? '100 000' : gen >= 10000 ? '10 000' : gen >= 1000 ? '1 000' : String(gen);
  const shown = Math.round(26 + 5 * pop);
  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.fillText('generations run', x, y);
  ctx.font = font(c, 800, shown, true);
  const w = ctx.measureText(n).width + 26;
  const h = shown + 10;
  const px = x - w, py = y + 12;
  stadium(ctx, px, py + 3, w, h);        // the 3px lift, drawn as arcs so it is not a panel
  ctx.fillStyle = darken(c.accent, 0.4);
  ctx.fill();
  rr(ctx, px, py, w, h, h / 2);
  ctx.fillStyle = c.accent;
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = c.bgDeep;
  ctx.fillText(n, px + w / 2, py + h / 2 + 1);
  ctx.restore();
  return { x: px, y: py, w, h };
}

/** A bar of fertile young out of PAIRS, with the count beside it. */
export function drawFertileBar(ctx, c, x, y, w, h, fert) {
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(mix(c.bgSurface, c.bad, 0.35), 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.bad, 0.35);
  ctx.fill();
  const wf = Math.max(h, (w * fert) / PAIRS);
  if (wf > h * 0.5) {
    ctx.save();
    rr(ctx, x, y, wf, h, h / 2);
    ctx.clip();
    ctx.fillStyle = c.good;
    ctx.fillRect(x, y, wf, h);
    ctx.fillStyle = lighten(c.good, 0.4);
    ctx.fillRect(x + 4, y + 3, Math.max(0, wf - 8), Math.max(2, h * 0.22));
    ctx.restore();
  }
}

/** The verdict a fertile count earns. */
export function fertileVerdict(fert) {
  if (fert >= 8) return { key: 'one', tag: 'one species', col: 'good' };
  if (fert >= 4) return { key: 'blurry', tag: 'blurry edge', col: 'warning' };
  return { key: 'two', tag: 'two species', col: 'bad' };
}

/** Isolation from generations and divergence; 0..1. */
export function isolation(div, gens) {
  if (gens <= 0 || div <= 0) return 0;
  return 1 - Math.exp(-ISO_K * gens * div);
}

/** Fertile young out of PAIRS for a given pA, pB, gens. */
export function fertileCount(pA, pB, gens) {
  const iso = isolation(Math.abs(pA - pB), gens);
  return clamp(Math.round(PAIRS * (1 - iso)), 0, PAIRS);
}

// -- The model: two islands, a run, a test ---------------------------------------------

/**
 * One island's population. p is the share of birds carrying the big-beak
 * allele; n is how many birds there are, which is the only thing that decides
 * how hard drift bites.
 */
export class Pop {
  constructor(target, n, seed) {
    this.target = target;
    this.n = n;
    this._g = makeGauss(seed);
    this.p = 0.5;
    this.shown = 0.5;      // eased, so a run draws rather than jumps
  }
  reset(target = this.target, n = this.n) {
    this.target = target;
    this.n = n;
    this.p = 0.5;
    this.shown = 0.5;
  }
  /** dg generations. Returns nothing; p is the whole model. */
  step(dg) {
    const p = this.p;
    const sel = 4 * SEL * p * (1 - p) * (this.target - p) * dg;
    const drift = DRIFT * Math.sqrt(Math.max(p * (1 - p), 1e-6) * dg / this.n) * this._g();
    this.p = clamp(p + sel + drift, 0, 1);
  }
  /** The p the picture draws: eased toward the model, fast but never instant. */
  ease(d) {
    this.shown += (this.p - this.shown) * Math.min(1, d * 7);
  }
  get mm() { return beakMm(this.shown); }
}

/**
 * The whole world: island A's and island B's populations, the generation
 * counter, a run in progress, and the interbreeding test.
 *
 *   reset({ seeds, tiny })   seeds: 'split' | 'same'; tiny: island B down to 20
 *   runTo(gen)               run up to `gen` generations (a no-op if already there)
 *   step(d)                  advance the run; returns an event name at the end
 *   test()                   bring the two together and count fertile young
 *
 * busy is true while a run or a test is playing, which is what keeps the loop
 * awake for the whole few seconds either takes.
 */
export class Archipelago {
  constructor(seed = 7) {
    this.seed = seed;
    this.a = new Pop(1, N_LARGE, seed);
    this.b = new Pop(0, N_LARGE, seed + 1);
    this.gens = 0;
    this.runTo = 0;
    this.runT = 0;
    this.runLen = 1;
    this.phase = 'idle';       // idle | run | test
    this.tT = 0;
    this.fert = 0;
    this.fertShown = 0;
    this.tested = false;
    this.seaLevel = 0;
    this.reset();
  }

  reset(o = {}) {
    const seeds = SEEDS[o.seeds ?? this.seedsKey ?? 'split'] ?? SEEDS.split;
    this.seedsKey = seeds.key;
    const tiny = o.tiny ?? this.tiny ?? false;
    this.tiny = tiny;
    this.a.reset(seeds.a, N_LARGE);
    this.b.reset(seeds.b, tiny ? N_TINY : N_LARGE);
    this.gens = 0;
    this.runTo = 0;
    this.runT = 0;
    this.phase = 'idle';
    this.tT = 0;
    this.fert = 0;
    this.fertShown = 0;
    this.tested = false;
    this.seaLevel = 0;
  }

  get busy() { return this.phase === 'run' || this.phase === 'test'; }
  get div() { return Math.abs(this.a.shown - this.b.shown); }
  get mmA() { return this.a.mm; }
  get mmB() { return this.b.mm; }
  get verdict() { return fertileVerdict(this.fert); }
  /** How many birds the tiny island has, for the chip that names it. */
  get nA() { return this.a.n; }
  get nB() { return this.b.n; }

  runTo_(gen) {
    if (gen <= this.gens || this.busy) return false;
    this.runTo = gen;
    const rung = RUNS.find((r) => r.gen === gen) ?? { secs: 3 };
    this.runLen = rung.secs;
    this.runT = 0;
    this.phase = 'run';
    this.tested = false;
    return true;
  }

  test() {
    if (this.busy) return false;
    this.phase = 'test';
    this.tT = 0;
    this.tested = true;
    this.fert = fertileCount(this.a.p, this.b.p, this.gens);
    this.fertShown = 0;
    return true;
  }

  /** Advance by d seconds. Returns 'run-done' / 'test-done' on the frame a phase ends. */
  step(d) {
    let ended = null;
    if (this.phase === 'run') {
      const was = this.runT;
      this.runT = Math.min(this.runLen, this.runT + d);
      const g0 = this.gens + ((this.runTo - this.gens) * was) / this.runLen;
      const g1 = this.gens + ((this.runTo - this.gens) * this.runT) / this.runLen;
      this._advance(g1 - g0);
      if (this.runT >= this.runLen) {
        this.gens = this.runTo;
        this.phase = 'idle';
        ended = 'run-done';
      }
    } else if (this.phase === 'test') {
      this.tT += d;
      // the sea falls over the first 0.9 s, then the young are counted
      this.seaLevel = Math.min(1, this.tT / 0.9);
      this.fertShown = Math.min(this.fert, Math.max(0, Math.floor((this.tT - 0.7) * 8)));
      if (this.tT >= 0.7 + PAIRS * 0.125 + 0.5) {
        this.phase = 'idle';
        ended = 'test-done';
      }
    } else {
      this.seaLevel += (0 - this.seaLevel) * Math.min(1, d * 3);
    }
    this.a.ease(d);
    this.b.ease(d);
    return ended;
  }

  _advance(dg) {
    if (dg <= 0) return;
    const slices = Math.max(1, Math.round(dg / SLICE));
    const step = dg / slices;
    for (let i = 0; i < slices; i++) {
      this.a.step(step);
      this.b.step(step);
      this.gens += step;
    }
  }
}

/**
 * One island, no sea: what the what-if scene needs. Both kinds of seed grow
 * here, so both extremes of beak are favoured and the range between them
 * widens generation after generation. That is all that happens while the birds
 * are free to mate with anybody: variety, and no split.
 *
 * Turning on "choosy about mates" is the dial. Assortative mating gives the
 * rarer kind fewer chances, so p climbs away from a half and the island ends up
 * with two groups, and isolation is then isolation(2|p - 0.5|, generations run
 * with the dial on) - the same formula the two-island model uses, so both
 * scenes can never disagree about what separation does.
 */
export class MixedIsland {
  constructor() {
    this.p0 = 0.56;          // a shade more big-beaked birds to begin with
    this.choose = 1.79e-5;   // per generation, the pull of mate choice
    this.spreadRate = 1.2e-4;
    this.reset(false);
  }

  reset(choosy) {
    this.choosy = !!choosy;
    this.p = this.p0;
    this.spread = 0.35;
    this.gens = 0;
    this.gChoose = 0;
    this.runT = 0;
    this.runLen = 3.6;
    this.running = false;
    this.fert = this.choosy ? 0 : PAIRS;
    this.fertShown = this.fert;
    this.sorted = 0;         // 0 birds jumbled together, 1 packed into two groups
    this.shown = { p: this.p, spread: this.spread, sorted: 0 };
    this.done = false;
  }

  get target() { return 100000; }
  get busy() { return this.running; }
  /** The isolation the dial has bought, and the young that come of it. */
  get barrier() {
    return this.choosy ? clamp(isolation(Math.abs(this.p - 0.5) * 2, this.gChoose), 0, 0.98) : 0;
  }
  get verdict() { return fertileVerdict(this.fert); }

  run() {
    if (this.running) return false;
    this.running = true;
    this.runT = 0;
    this.fert = Math.round(PAIRS * (1 - this.barrier));
    this.fertShown = 0;
    this.done = false;
    return true;
  }

  /** Advance by d seconds. Returns 'done' on the frame the run ends. */
  step(d) {
    const n = 6;
    if (this.running) {
      this.runT = Math.min(this.runLen, this.runT + d);
      const was = this.gens;
      this.gens = this.target * (this.runT / this.runLen);
      const dg = this.gens - was;
      if (dg > 0) {
        const slices = Math.max(1, Math.round(dg / SLICE));
        for (let i = 0; i < slices; i++) {
          const step = dg / slices;
          if (this.choosy) this.p = clamp(this.p + this.choose * (this.p - 0.5) * step, 0, 1);
          this.spread = clamp(this.spread + this.spreadRate * (1 - this.spread) * step, 0, 1);
          if (this.choosy) this.gChoose += step;
        }
      }
      if (this.runT >= this.runLen) {
        this.running = false;
        this.gens = this.target;
        this.fert = Math.round(PAIRS * (1 - this.barrier));
        this.done = true;
      }
    } else {
      this.fertShown += (this.fert - this.fertShown) * Math.min(1, d * 3.4);
    }
    const k = Math.min(1, d * 6);
    this.shown.p += (this.p - this.shown.p) * k;
    this.shown.spread += (this.spread - this.shown.spread) * k;
    this.sorted += ((this.choosy ? 1 : 0) - this.sorted) * Math.min(1, d * 2.4);
    return this.done && !this.running ? 'done' : null;
  }
}

/**
 * The ten pairing slots of an interbreeding test, as both scenes draw them: a
 * pair of birds over a nest, then the chick that came of it. The slot colour
 * carries the answer, so a glance at the grid is the result.
 * o: { mmA, mmB, shown, inTest, cols, t, colA, colB, w, h, gap }
 */
export function drawPairSlots(ctx, c, x, y, o) {
  const cols = o.cols ?? 5;
  const w = o.w ?? 62, h = o.h ?? 50, gap = o.gap ?? 6;
  const rows = Math.ceil(PAIRS / cols);
  for (let i = 0; i < PAIRS; i++) {
    const sx = x + (i % cols) * (w + gap);
    const sy = y + Math.floor(i / cols) * (h + gap);
    const done = i < o.shown;
    const tint = done ? (i < o.fert ? c.good : c.bad) : null;
    rr(ctx, sx, sy + 3, w, h, 8);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, sx, sy, w, h, 8);
    ctx.fillStyle = tint ? mix(c.bgSurface, tint, 0.26) : mix(c.bgSurface, c.raised, o.inTest ? 0.8 : 0.5);
    ctx.fill();
    const aa = o.inTest || done ? 1 : 0.34;
    const n = h / 50;
    drawFinch(ctx, c, sx + 17 * n, sy + 13 * n, 0.46 * n, o.mmA, c[o.colA], o.t, { alpha: aa, flip: true });
    drawFinch(ctx, c, sx + (w - 17) * n, sy + 13 * n, 0.46 * n, o.mmB, c[o.colB], o.t, { alpha: aa });
    ellipse(ctx, sx + w / 2, sy + h - 8, 13 * n, 5.5 * n);
    ctx.fillStyle = darken(c.wood, 0.55);
    ctx.fill();
    ellipse(ctx, sx + w / 2, sy + h - 10, 13 * n, 5.5 * n);
    ctx.fillStyle = mix(c.wood, c.bgDeep, 0.5);
    ctx.fill();
    if (o.inTest || done) drawChick(ctx, c, sx + w / 2, sy + h - 20, 1.15 * n, done ? c.good : c.bad, done, o.t, i);
  }
  return { rows, w: cols * (w + gap) - gap, h: rows * (h + gap) - gap };
}

// -- Props for the explain scene ---------------------------------------------------------

/** A brass coin mid-flip: `lift` 0..1 raises and turns it, `up` the face. */
export function drawCoin(ctx, c, x, y, s, lift, up) {
  const sq = Math.abs(Math.cos(lift * Math.PI));
  const rx = Math.max(0.6, 6.5 * s * sq);
  const ry = 6.5 * s;
  ctx.save();
  ctx.translate(x, y - 16 * s * Math.sin(lift * Math.PI));
  ellipse(ctx, 0, 4 * s, rx * 1.05, ry * 0.5);
  ctx.fillStyle = darken(c.bgDeep, 0.15);
  ctx.fill();
  ellipse(ctx, 0, 0, rx, ry);
  ctx.fillStyle = up ? c.s2 : mix(c.bgDeep, c.stroke, 0.95);
  ctx.fill();
  if (rx > 3) {
    ellipse(ctx, 0, 0, rx * 0.54, ry * 0.54);
    ctx.fillStyle = up ? lighten(c.s2, 0.4) : mix(c.bgDeep, c.stroke, 0.5);
    ctx.fill();
  }
  ctx.restore();
}

/** The three differences that pile up, as a row of small roundels. */
export function drawDifference(ctx, c, x, y, key, on, s = 1) {
  const col = on ? c.s3 : mix(c.bgSurface, c.stroke, 0.6);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ellipse(ctx, 0, 3, 15, 15);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (!on) {
    ctx.strokeStyle = darken(c.bgDeep, 0.1);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -6); ctx.lineTo(6, 6);
    ctx.moveTo(6, -6); ctx.lineTo(-6, 6);
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.strokeStyle = darken(c.bgDeep, 0.55);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (key === 'call') {                       // a courtship call: two arcs
    ctx.moveTo(-8, -3);
    ctx.quadraticCurveTo(-2, 0, -8, 5);
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(8, 0, 0, 6);
  } else if (key === 'season') {              // a calendar: a ring and a tick
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.moveTo(0, 0); ctx.lineTo(0, -5);
  } else {                                    // egg and sperm proteins: two keys
    ctx.arc(-4, -2, 3.6, 0, Math.PI * 2);
    ctx.moveTo(-4, 1.6); ctx.lineTo(-4, 8);
    ctx.moveTo(-7.6, 4.5); ctx.lineTo(-0.4, 4.5);
    ctx.moveTo(5, -6); ctx.lineTo(5, 6);
    ctx.moveTo(2, -3); ctx.lineTo(8, -3);
    ctx.moveTo(2, 3); ctx.lineTo(8, 3);
  }
  ctx.stroke();
  ctx.restore();
}

/** The three, in the order the slide names them. */
export const DIFFERENCES = [
  { key: 'call', tag: 'courtship call' },
  { key: 'season', tag: 'breeding season' },
  { key: 'protein', tag: 'egg and sperm' },
];

/**
 * The tree of life, drawn as a diagonal ladder of joins, youngest tier at the
 * top left. `lit` lights that many tiers, so "traced back" can walk the finch
 * down into the birds and on into the cells. Returns the node positions, so the
 * scene can put its own labels beside them.
 */
export const TIERS = [
  { tag: 'finches', col: 's2' },
  { tag: 'other birds', col: 's3' },
  { tag: 'reptiles', col: 's1' },
  { tag: 'fish', col: 's7' },
  { tag: 'one line of cells', col: 's5' },
];

/** o: { lit } */
export function drawTreeOfLife(ctx, cols, x0, y0, dx, dy, o = {}) {
  const n = TIERS.length;
  const lit = Math.max(0, Math.min(n, o.lit ?? n));
  const at = (i) => [x0 + dx * i, y0 + dy * i];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = lit - 1; i >= 1; i--) {
    const [x1, y1] = at(i);
    const [x0b, y0b] = at(i - 1);
    const col = cols[TIERS[i].col];
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 13);
    ctx.lineTo(x1, y1 - dy * 0.55);
    ctx.quadraticCurveTo(x1, y0b, x1 - dx * 0.5, y0b);
    ctx.lineTo(x0b, y0b);
    ctx.lineWidth = 4;
    ctx.strokeStyle = darken(col, 0.45);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = col;
    ctx.stroke();
  }
  // the ground the root stands on
  const [rx, ry] = at(n - 1);
  ctx.beginPath();
  ctx.moveTo(rx - 34, ry + 16);
  ctx.lineTo(rx + 34, ry + 16);
  ctx.lineWidth = 4;
  ctx.strokeStyle = mix(cols.bgSurface, cols.stroke, 0.9);
  ctx.stroke();
  ctx.restore();
  const nodes = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = at(i);
    const on = i < lit;
    const col = on ? cols[TIERS[i].col] : mix(cols.bgSurface, cols.stroke, 0.7);
    ellipse(ctx, x, y + 3, 13, 13);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x - 4, y - 4, 4, 2.4, -0.5);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
    nodes.push({ x, y, col, on });
  }
  return { nodes, at };
}

/**
 * A tick or a cross, drawn as strokes in a disc. The course font has no tick
 * glyph, so a chip with one prints as an empty box.
 */
/** Two beaks, the 6 mm one and the 12 mm one, side by side for the Lens card. */
export function drawBeakPair(ctx, c, x, y) {
  const beak = (dx, u) => {
    const bl = 7 + 13 * u, bd = 4 + 8 * u;
    ctx.beginPath();
    ctx.moveTo(x + dx - 8, y - bd * 0.4);
    ctx.quadraticCurveTo(x + dx + bl * 0.7, y - bd * 0.16, x + dx + bl, y + bd * 0.08);
    ctx.quadraticCurveTo(x + dx + bl * 0.6, y + bd * 0.62, x + dx - 8, y + bd * 0.56);
    ctx.closePath();
    ctx.fillStyle = darken(c.s2, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + dx - 8, y - bd * 0.1);
    ctx.lineTo(x + dx + bl, y + bd * 0.08);
    ctx.lineTo(x + dx - 8, y + bd * 0.2);
    ctx.closePath();
    ctx.fillStyle = darken(c.bgDeep, 0.25);
    ctx.fill();
  };
  beak(-15, 0);
  beak(6, 1);
}

export function drawMark(ctx, c, x, y, r, ok, col) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2, r * 0.3);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.42, y + r * 0.02);
    ctx.lineTo(x - r * 0.1, y + r * 0.36);
    ctx.lineTo(x + r * 0.44, y - r * 0.34);
  } else {
    ctx.moveTo(x - r * 0.36, y - r * 0.36);
    ctx.lineTo(x + r * 0.36, y + r * 0.36);
    ctx.moveTo(x + r * 0.36, y - r * 0.36);
    ctx.lineTo(x - r * 0.36, y + r * 0.36);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Roundel creatures for the species test: what kind is drawn in the middle of a
 * 46 px disc. cauli = 'cabbage' | 'cauli' | 'horse' | 'donkey' | 'mule'.
 * The horse and the donkey differ in ear length and coat; the mule gets the
 * long ears and a drooping face, and x-eyes when it is sterile.
 */
export function drawCreature(ctx, c, x, y, s, kind, o = {}) {
  const col = {
    cabbage: mix(c.s3, c.bgDeep, 0.15),
    cauli: mix(c.label, c.s2, 0.35),
    horse: mix(c.s8, c.bgDeep, 0.3),
    donkey: mix(c.labelMuted, c.bgDeep, 0.25),
    mule: mix(c.s5, c.bgDeep, 0.3),
  }[kind] ?? c.s3;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (kind === 'cabbage' || kind === 'cauli') {
    // a leafy head: outer leaves, then the head, then a highlight
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI * 0.9 + (i / 4) * Math.PI * 0.8;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 11, Math.sin(a) * 9 - 1, 10, 6.5, a, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? darken(col, 0.22) : col;
      ctx.fill();
    }
    ellipse(ctx, 0, 2, 15, 13);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ellipse(ctx, 0, -1, 15, 13);
    ctx.fillStyle = kind === 'cauli' ? lighten(col, 0.4) : col;
    ctx.fill();
    if (kind === 'cauli') {
      const rnd = mulberry32(9);
      ctx.fillStyle = lighten(col, 0.65);
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(-8 + rnd() * 16, -7 + rnd() * 12, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ellipse(ctx, -5, -6, 4.4, 2.6, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
    ctx.restore();
    return;
  }
  // a head in profile, facing right
  const long = kind === 'donkey' || kind === 'mule';
  const ear = long ? 17 : 10;
  const droop = kind === 'mule' ? 0.18 : 0;
  ellipse(ctx, 0, 3, 12, 15);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  // ears
  for (const sgn of [-1, 1]) {
    ctx.save();
    ctx.translate(sgn * 6, -11);
    ctx.rotate(sgn * (0.2 + droop));
    ellipse(ctx, 0, 0, 3.6, ear / 2.6);
    ctx.fillStyle = darken(col, 0.28);
    ctx.fill();
    ellipse(ctx, 0, -1.4, 3.6, ear / 2.6);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }
  // muzzle
  ctx.beginPath();
  ctx.ellipse(6, 7 + droop * 20, 8.5, 7, 0.25, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(6, 5 + droop * 20, 8.5, 7, 0.25, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  // mane
  if (kind === 'horse') {
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.quadraticCurveTo(-13, 2, -10, 10);
    ctx.lineTo(-6, 6);
    ctx.quadraticCurveTo(-8, 0, -5, -5);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.45);
    ctx.fill();
  }
  // eye
  const ex = 3, ey = 1;
  if (o.mood === 'x' || kind === 'mule') {
    ctx.strokeStyle = darken(col, 0.85);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ex - 2.6, ey - 2.6); ctx.lineTo(ex + 2.6, ey + 2.6);
    ctx.moveTo(ex + 2.6, ey - 2.6); ctx.lineTo(ex - 2.6, ey + 2.6);
    ctx.stroke();
  } else {
    ellipse(ctx, ex, ey, 2.4, 2.8);
    ctx.fillStyle = darken(col, 0.85);
    ctx.fill();
    ellipse(ctx, ex - 0.7, ey - 0.9, 0.85, 1);
    ctx.fillStyle = lighten(col, 0.9);
    ctx.fill();
  }
  ellipse(ctx, -3, -6, 4, 2.4, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.restore();
}
