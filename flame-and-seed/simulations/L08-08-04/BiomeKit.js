/**
 * BiomeKit - the shared model and drawing for L08-08-04, the four Indian
 * biomes. Everything the three scenes have in common lives here: the climate
 * of each place (rain, snow and temperature by month), the three questions the
 * learner predicts, the community each place really has, the landscape each
 * community is drawn in, the food-web readouts, and the twelve-month clock the
 * swap what-if runs. Not a scene: nothing here extends StoryScene.
 *
 * MODEL NUMBERS (the slides give one figure each; the rest are the scene's own,
 * taken from long-term averages for each region and rounded for the screen):
 *
 *   Thar (Jaisalmer-type site, Rajasthan)
 *     rain by month 1 1 1 2 3 12 40 55 32 8 2 1        = 158 mm a year
 *     hot month May 42 C, the slide's forty-two
 *     soil sandy, no salt. Producers thorny and short; leaves shed in drought;
 *     litter so dry it barely rots and lasts.
 *   Western Ghats (Karnataka/Kerala side slopes)
 *     rain by month 2 3 8 30 120 600 1150 880 400 150 35 10
 *     June to September = 3 030 mm, which is the slide's "three metres of rain
 *     in four months". Warm all year: 27 C to 33 C.
 *     Soil thin and red. Producers in layers, the tallest about 30 m (a hundred
 *     feet); leaves kept all year; a leaf gone in weeks.
 *   Himalaya (a valley site near 3 000 m)
 *     rain and snow as water 20 25 35 55 90 120 300 280 180 70 25 20
 *     = 1 220 mm a year, about half of it falling as snow.
 *     Winters below zero (a -12 C night is the slide's "below zero"), short
 *     summers. Producers low on a mat; growth stops in winter; litter that
 *     does not rot piles up as peat and thin soil.
 *   Sundarbans (the tidal delta)
 *     rain by month 10 15 30 80 180 300 420 400 320 200 80 25
 *     = 2 060 mm a year. Warm: 28 C to 34 C. Salt water over the mud twice a
 *     day. Producers that stand on stilts and keep the salt out at the root;
 *     leaves thick and kept all year; litter gone in months.
 *
 * The three predicted rows are the SAME chips in every place, so the only thing
 * that changes between the four beats is which chip is true. Rows 0 and 2 need
 * four options, because the two warm places genuinely differ there: the Ghats
 * keep a layered evergreen canopy and the Sundarbans a single-storey one on
 * stilt roots, and a Ghats leaf is gone in weeks while mangrove litter takes
 * months. Only row 1 is shared (Ghats and Sundarbans, both evergreen), which is
 * the lesson's last line: the same loops, the dials set differently.
 *
 * The swap what-if runs one year in YEAR_S seconds and says so on a chip.
 */
import {
  rr, ellipse, pill, font, mix, alpha, darken, lighten, drawCard, mulberry32, outBack, blob, W, H,
} from '../shared/StoryKit.js';

export const MONTHS = ['Ja', 'Fe', 'Ma', 'Ap', 'My', 'Ju', 'Jl', 'Au', 'Se', 'Oc', 'No', 'De'];

/** The three questions every place is asked, and the chips offered for each. */
export const ROWS = [
  { q: 'producers', opts: ['small and spiny', 'tall, in layers', 'a low mat', 'on stilts'] },
  { q: 'the year', opts: ['shed in drought', 'leaves all year', 'stops in winter'] },
  { q: 'a dead leaf', opts: ['barely rots', 'in weeks', 'piles up as peat', 'in months'] },
];

const sum = (a) => a.reduce((x, y) => x + y, 0);
/** 1220 -> "1 220": a thin space, so big numbers do not run together. */
export const group = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export const BIOMES = [
  {
    key: 'thar', name: 'the Thar', short: 'Thar', col: 's2', accentCol: 's2',
    place: 'place 1',
    rain: [1, 1, 1, 2, 3, 12, 40, 55, 32, 8, 2, 1],
    tmax: [23, 26, 31, 37, 42, 41, 39, 37, 35, 32, 28, 24],
    tmin: [8, 10, 15, 20, 26, 29, 27, 26, 24, 19, 13, 9],
    soil: 'sandy soil', temp: '42 \u00b0C in May', water: 'deep roots to water',
    a: [0, 0, 0],
    detail: ['deep roots', 'hides by day', 'dries, does not rot'],
    net: 'slow: years',
  },
  {
    key: 'ghats', name: 'the Western Ghats', short: 'the Ghats', col: 's3', accentCol: 's3',
    place: 'place 2',
    rain: [2, 3, 8, 30, 120, 600, 1150, 880, 400, 150, 35, 10],
    tmax: [32, 33, 33, 33, 32, 29, 27, 27, 28, 30, 31, 31],
    tmin: [20, 21, 22, 23, 23, 22, 21, 21, 21, 21, 20, 20],
    soil: 'thin red soil', temp: '27 \u00b0C to 33 \u00b0C', water: 'rain on the slopes',
    a: [1, 1, 1],
    detail: ['30 m, in layers', 'leaves all year', 'a leaf in weeks'],
    net: 'fast: weeks',
  },
  {
    key: 'himalaya', name: 'the Himalaya', short: 'the Himalaya', col: 's7', accentCol: 's7',
    place: 'place 3',
    rain: [20, 25, 35, 55, 90, 120, 300, 280, 180, 70, 25, 20],
    tmax: [8, 9, 12, 16, 19, 21, 19, 19, 17, 13, 10, 7],
    tmin: [-8, -7, -4, 1, 4, 8, 9, 9, 6, 1, -4, -8],
    soil: 'thin soil', temp: '-12 \u00b0C on a winter night', water: 'held as snow',
    a: [2, 2, 2],
    detail: ['low on the mat', 'fat and fur', 'piles up as peat'],
    net: 'slowest: peat',
  },
  {
    key: 'sundarbans', name: 'the Sundarbans', short: 'the Sundarbans', col: 's4', accentCol: 's4',
    place: 'place 4',
    rain: [10, 15, 30, 80, 180, 300, 420, 400, 320, 200, 80, 25],
    tmax: [29, 32, 34, 34, 33, 32, 30, 30, 30, 31, 30, 28],
    tmin: [16, 18, 21, 23, 24, 25, 25, 25, 25, 23, 19, 15],
    soil: 'warm mud', temp: 'salt water twice a day', water: 'salt kept out at the root',
    a: [3, 1, 3],
    detail: ['roots above the mud', 'keeps the salt out', 'gone in months'],
    net: 'quick: months',
  },
];

export const biomeByKey = (k) => BIOMES.find((b) => b.key === k) || BIOMES[0];

/** Total rain a year, mm. */
export const rainTotal = (b) => sum(b.rain);
/** June to September, the four monsoon months, mm. */
export const monsoon = (b) => sum(b.rain.slice(5, 9));
/** Share of the year's precipitation that falls as snow (a Himalaya figure only). */
export const snowShare = (b) => (b.key === 'himalaya' ? 0.5 : 0);

/** The three headline readings a place gets, generated from its own numbers. */
export function readings(b) {
  const rt = rainTotal(b);
  if (b.key === 'ghats') return [`${(monsoon(b) / 1000).toFixed(1)} m in four months`, b.temp, b.soil];
  if (b.key === 'himalaya') return [`${group(rt)} mm, half snow`, b.temp, b.soil];
  return [`${group(rt)} mm a year`, b.temp, b.soil];
}

// -- Marks -------------------------------------------------------------------------------------

/** A small filled badge carrying a tick (right) or a cross (wrong). */
function badge(ctx, x, y, r, ok) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = ok.bg;
  ctx.fill();
  ctx.strokeStyle = darken(ok.bg, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = darken(ok.bg, 0.7);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok.tick) {
    ctx.moveTo(x - r * 0.45, y + r * 0.03);
    ctx.lineTo(x - r * 0.1, y + r * 0.4);
    ctx.lineTo(x + r * 0.5, y - r * 0.38);
  } else {
    ctx.moveTo(x - r * 0.34, y - r * 0.34);
    ctx.lineTo(x + r * 0.34, y + r * 0.34);
    ctx.moveTo(x + r * 0.34, y - r * 0.34);
    ctx.lineTo(x - r * 0.34, y + r * 0.34);
  }
  ctx.stroke();
  ctx.restore();
}

/** Mark a chip: a small tick (right) or cross (wrong) badge on its right edge. */
export function markChip(ctx, box, ok) {
  if (!box) return;
  badge(ctx, box.x0 + box.w, box.y0 + box.h / 2, 8, { bg: ok ? ok.good : ok.bad, tick: ok.tick });
}

// -- Landscapes --------------------------------------------------------------------------------
/**
 * The four places as small flat landscapes. Every one is a warm ground, one
 * darker cushion band under it, a sky that carries the place's light, and the
 * living things the slide names - drawn from primitives, with a face on any
 * animal big enough to carry one.
 *
 * box: {x, y, w, h}. k is 0..1: how much has grown in. gy is the ground line.
 */

function skyFill(ctx, c, b, x, y, w, h) {
  const top = {
    thar: mix(c.s2, c.bgSurface, 0.4),
    ghats: mix(c.glass, c.bgSurface, 0.5),
    himalaya: mix(c.glass, c.label, 0.3),
    sundarbans: mix(c.glass, c.bgSurface, 0.45),
  }[b.key];
  const bot = {
    thar: mix(c.warning, c.bgSurface, 0.3),
    ghats: mix(c.glass, c.s3, 0.35),
    himalaya: mix(c.label, c.glass, 0.45),
    sundarbans: mix(c.glass, c.s2, 0.4),
  }[b.key];
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function sun(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r + 4, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.flame, 0.22);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.3, r * 0.42, r * 0.3, -0.5);
  ctx.fillStyle = lighten(c.warning, 0.6);
  ctx.fill();
}

function rainStreaks(ctx, c, x, y, w, h, n, t, seed) {
  const rnd = mulberry32(seed);
  ctx.save();
  ctx.strokeStyle = alpha(c.glass, 0.65);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const rx = x + rnd() * w;
    const sp = 90 + rnd() * 70;
    const u = ((t * sp + rnd() * 200) % (h + 20)) / (h + 20);
    const ry = y + u * h;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 3, ry + 9);
    ctx.stroke();
  }
  ctx.restore();
}

function snowFlakes(ctx, c, x, y, w, h, n, t, seed) {
  const rnd = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const rx = x + rnd() * w + Math.sin(t * 0.6 + i) * 5;
    const u = ((t * (14 + rnd() * 14) + rnd() * 200) % (h + 10)) / (h + 10);
    ctx.beginPath();
    ctx.arc(rx, y + u * h, 1.6 + rnd() * 1.2, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.label, 0.4), 0.8);
    ctx.fill();
  }
  ctx.restore();
}

/** A little animal with a face: the Thar's by day and the Himalaya's yak. */
function critter(ctx, c, x, y, s, col, mood, t) {
  const w = 20 * s, h = 13 * s;
  const longEars = mood === 'hare';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // cushion
  ellipse(ctx, 0, 2.5, w * 0.62, h * 0.55);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  // body
  ellipse(ctx, 0, 0, w * 0.6, h * 0.5);
  ctx.fillStyle = col;
  ctx.fill();
  // legs
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const lx of [-w * 0.34, -w * 0.1, w * 0.16, w * 0.4]) {
    ctx.beginPath();
    ctx.moveTo(lx, h * 0.3);
    ctx.lineTo(lx, h * 0.3 + 6);
    ctx.stroke();
  }
  // head
  ctx.beginPath();
  ctx.arc(w * 0.62, -h * 0.34, h * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (longEars) {
    for (const dx of [-1, 1]) {
      ellipse(ctx, w * 0.6 + dx * 3, -h * 0.9, 2.2, 7, dx * 0.18);
      ctx.fillStyle = col;
      ctx.fill();
      ellipse(ctx, w * 0.6 + dx * 3, -h * 0.9, 1, 4.6, dx * 0.18);
      ctx.fillStyle = mix(col, c.s4, 0.5);
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.arc(w * 0.5, -h * 0.66, 3, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
  }
  // eye
  ellipse(ctx, w * 0.68, -h * 0.42, 1.5, 1.8);
  ctx.fillStyle = darken(col, 0.75);
  ctx.fill();
  // a mouth, unless it is a body lying down
  if (mood !== 'down') {
    ctx.beginPath();
    ctx.arc(w * 0.7, -h * 0.2, 2.4, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
  void t;
}

/** A thorny, small, deep-rooted desert plant. droop 0..1 droops the canopy. */
export function thornPlant(ctx, c, x, gy, s, t, o = {}) {
  const green = o.green || mix(c.s3, c.warning, 0.42);
  const trunk = mix(c.waste, c.wood, 0.45);
  const hgt = 30 * s * (o.grow ?? 1);
  const droop = o.droop ?? 0;
  ctx.save();
  ctx.translate(x, gy);
  // deep roots, below the ground line
  ctx.strokeStyle = darken(trunk, 0.15);
  ctx.lineWidth = Math.max(2, 2.5 * s);
  ctx.lineCap = 'round';
  for (const [dx, len] of [[-5, 15], [0, 21], [5, 16]]) {
    ctx.beginPath();
    ctx.moveTo(dx * s, 0);
    ctx.quadraticCurveTo(dx * 1.4 * s, len * 0.5 * s, dx * 1.9 * s, len * s);
    ctx.stroke();
  }
  // trunk
  ctx.beginPath();
  ctx.moveTo(-2.5 * s, 0);
  ctx.lineTo(-1.4 * s, -hgt * 0.55);
  ctx.lineTo(1.4 * s, -hgt * 0.55);
  ctx.lineTo(2.5 * s, 0);
  ctx.closePath();
  ctx.fillStyle = trunk;
  ctx.fill();
  // canopy: two flat pads, drooping when dry
  const cy = -hgt * 0.55 - 5 * s;
  for (const [ox, oy, rx] of [[0, 0, 15 * s], [-8 * s, 4 * s, 9 * s], [8 * s, 3 * s, 8 * s]]) {
    ellipse(ctx, ox, cy + oy + droop * 5 * s, rx, rx * 0.42);
    ctx.fillStyle = darken(green, 0.3);
    ctx.fill();
    ellipse(ctx, ox, cy + oy - 1.5 * s + droop * 5 * s, rx, rx * 0.42);
    ctx.fillStyle = green;
    ctx.fill();
  }
  // spines
  ctx.strokeStyle = darken(green, 0.55);
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = -2.5 + i * 0.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 15 * s, cy + Math.sin(a) * 6 * s);
    ctx.lineTo(Math.cos(a) * 21 * s, cy + Math.sin(a) * 9 * s - 1);
    ctx.stroke();
  }
  ctx.restore();
}

/** A tall layered forest tree. bare 0..1 drops the leaves. */
export function forestTree(ctx, c, x, gy, s, t, o = {}) {
  const g1 = o.leaf || c.s3;
  const g2 = darken(g1, 0.22);
  const bark = mix(c.waste, c.wood, 0.18);
  const H0 = 62 * s * (o.grow ?? 1);
  const bare = o.bare ?? 0;
  const lean = o.lean ?? 0;
  ctx.save();
  ctx.translate(x, gy);
  ctx.rotate(lean);
  // trunk with a buttress flare
  ctx.beginPath();
  ctx.moveTo(-6 * s, 2);
  ctx.quadraticCurveTo(-2.6 * s, -H0 * 0.45, -2.2 * s, -H0 * 0.86);
  ctx.lineTo(2.2 * s, -H0 * 0.86);
  ctx.quadraticCurveTo(2.6 * s, -H0 * 0.45, 6 * s, 2);
  ctx.closePath();
  ctx.fillStyle = darken(bark, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4.4 * s, 2);
  ctx.quadraticCurveTo(-1.8 * s, -H0 * 0.45, -1.4 * s, -H0 * 0.86);
  ctx.lineTo(1.4 * s, -H0 * 0.86);
  ctx.quadraticCurveTo(1.8 * s, -H0 * 0.45, 4.4 * s, 2);
  ctx.closePath();
  ctx.fillStyle = bark;
  ctx.fill();
  // a branch or two so a bare tree still reads as a tree
  ctx.strokeStyle = bark;
  ctx.lineWidth = Math.max(2, 2.5 * s);
  ctx.lineCap = 'round';
  for (const s2 of [-1, 1]) {
    const by = -H0 * (0.62 + 0.1 * (s2 > 0 ? 1 : 0));
    ctx.beginPath();
    ctx.moveTo(0, by);
    ctx.quadraticCurveTo(s2 * 8 * s, by - 3 * s, s2 * 15 * s, by - 8 * s);
    ctx.stroke();
  }
  if (bare < 0.98) {
    const leaves = [[0, -0.86, 20, 0], [-13, -0.66, 14, 1], [13, -0.7, 13, 2], [0, -0.62, 16, 3]];
    leaves.forEach(([ox, oy, r, ci], i) => {
      const gone = bare > i * 0.2;
      if (gone) return;
      const bob = Math.sin(t * 1.1 + i * 1.7) * 1.2 * s;
      const px = ox * s, py = H0 * oy + bob;
      blob(ctx, px, py + 3 * s, r * s, r * 0.62 * s, 7, 0.13, i * 2.1 + t * 1.4);
      ctx.fillStyle = darken(ci === 1 || ci === 3 ? g2 : g1, 0.3);
      ctx.fill();
      blob(ctx, px, py, r * s, r * 0.62 * s, 7, 0.13, i * 2.1 + t * 1.4);
      ctx.fillStyle = ci === 1 || ci === 3 ? g2 : g1;
      ctx.fill();
    });
  }
  // a liana hanging from the top layer
  if (o.liana) {
    ctx.strokeStyle = darken(g1, 0.15);
    ctx.lineWidth = Math.max(2, 2.5 * s);
    for (const lx of [-6 * s, 4 * s]) {
      ctx.beginPath();
      ctx.moveTo(lx, -H0 * 0.86);
      ctx.quadraticCurveTo(lx + 4 * s + Math.sin(t * 1.4) * 2, -H0 * 0.5, lx + 2 * s, -H0 * 0.22);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A mangrove: stilt roots, a low crown, and breathing roots clear of the mud. */
export function mangrove(ctx, c, x, gy, s, t, o = {}) {
  const g1 = o.leaf || mix(c.s3, c.bgDeep, 0.12);
  const bark = mix(c.waste, c.wood, 0.3);
  const H0 = 40 * s * (o.grow ?? 1);
  ctx.save();
  ctx.translate(x, gy);
  ctx.strokeStyle = darken(bark, 0.1);
  ctx.lineWidth = Math.max(2, 2.5 * s);
  ctx.lineCap = 'round';
  // stilt roots
  for (const [dx, spread] of [[-10, 9], [-4, 5], [4, -5], [10, -9]]) {
    ctx.beginPath();
    ctx.moveTo(dx * 0.35 * s, -H0 * 0.3);
    ctx.quadraticCurveTo(dx * 0.8 * s, -H0 * 0.08, dx * s, 1);
    ctx.stroke();
  }
  // trunk
  ctx.beginPath();
  ctx.moveTo(-3 * s, -H0 * 0.28);
  ctx.lineTo(-1.8 * s, -H0 * 0.7);
  ctx.lineTo(1.8 * s, -H0 * 0.7);
  ctx.lineTo(3 * s, -H0 * 0.28);
  ctx.closePath();
  ctx.fillStyle = darken(bark, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-2 * s, -H0 * 0.28);
  ctx.lineTo(-1 * s, -H0 * 0.7);
  ctx.lineTo(1.4 * s, -H0 * 0.7);
  ctx.lineTo(2 * s, -H0 * 0.28);
  ctx.closePath();
  ctx.fillStyle = bark;
  ctx.fill();
  // crown: two flat pads
  const cy = -H0 * 0.78;
  for (const [ox, rx] of [[0, 17 * s], [-9 * s, 10 * s], [9 * s, 9 * s]]) {
    const bob = Math.sin(t * 1.3 + ox) * 1.1 * s;
    ellipse(ctx, ox, cy + 5 * s + bob, rx, rx * 0.46);
    ctx.fillStyle = darken(g1, 0.32);
    ctx.fill();
    ellipse(ctx, ox, cy + 2 * s + bob, rx, rx * 0.46);
    ctx.fillStyle = g1;
    ctx.fill();
  }
  // pneumatophores: the roots that breathe above the mud
  ctx.strokeStyle = darken(bark, 0.25);
  ctx.lineWidth = Math.max(2, 2 * s);
  for (let i = 0; i < 6; i++) {
    const px = (-20 + i * 8) * s;
    const ph = (7 + (i % 3) * 3) * s;
    ctx.beginPath();
    ctx.moveTo(px, 1);
    ctx.lineTo(px + Math.sin(t * 1.1 + i) * 0.6, -ph);
    ctx.stroke();
  }
  ctx.restore();
}

/** The small alpine mat: tufts of grass and a cushion plant. */
export function alpineMat(ctx, c, x, gy, s, t, o = {}) {
  const g = o.leaf || mix(c.s3, c.glass, 0.3);
  const rnd = mulberry32(o.seed ?? 5);
  ctx.save();
  ctx.translate(x, gy);
  for (let i = 0; i < 7; i++) {
    const px = (-22 + i * 7) * s + (rnd() - 0.5) * 4 * s;
    const hgt = (8 + rnd() * 9) * s * (o.grow ?? 1);
    ctx.strokeStyle = i % 2 ? darken(g, 0.2) : g;
    ctx.lineWidth = Math.max(2, 2 * s);
    ctx.lineCap = 'round';
    for (const dx of [-2.4, 0, 2.4]) {
      ctx.beginPath();
      ctx.moveTo(px + dx * s, 0);
      ctx.quadraticCurveTo(px + dx * 1.6 * s, -hgt * 0.6, px + dx * 2.2 * s, -hgt);
      ctx.stroke();
    }
  }
  // a cushion plant, a dome of packed leaves
  const cw = 13 * s;
  ellipse(ctx, 6 * s, -1 * s, cw, cw * 0.5);
  ctx.fillStyle = darken(g, 0.32);
  ctx.fill();
  ellipse(ctx, 6 * s, -4 * s, cw, cw * 0.5);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

/**
 * The shape of a place's living things, before the reveal: flat dark
 * silhouettes, so an unrevealed panel shows a hot desert, a tall forest, a low
 * mat or a mangrove creek rather than an empty sky.
 */
export function silhouette(ctx, c, b, box, gy, t) {
  const { x, y, w, h } = box;
  const col = mix(b.key === 'himalaya' ? c.s3 : c.s3, c.bgDeep, 0.6);
  const s = Math.min(0.62, w / 190);
  ctx.save();
  ctx.globalAlpha *= 0.75;
  if (b.key === 'ghats') {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.3 - 3 * s, gy);
    ctx.lineTo(x + w * 0.3 - 1.6 * s, gy - 36 * s);
    ctx.lineTo(x + w * 0.3 + 1.6 * s, gy - 36 * s);
    ctx.lineTo(x + w * 0.3 + 3 * s, gy);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    blob(ctx, x + w * 0.3, gy - 40 * s, 30 * s, 17 * s, 7, 0.12, t * 0.6);
    ctx.fillStyle = col;
    ctx.fill();
    blob(ctx, x + w * 0.7, gy - 22 * s, 20 * s, 12 * s, 7, 0.12, t * 0.6 + 1);
    ctx.fillStyle = col;
    ctx.fill();
  } else if (b.key === 'sundarbans') {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.34 - 16 * s, gy);
    ctx.lineTo(x + w * 0.34 - 3 * s, gy - 26 * s);
    ctx.lineTo(x + w * 0.34 + 3 * s, gy - 26 * s);
    ctx.lineTo(x + w * 0.34 + 16 * s, gy);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    blob(ctx, x + w * 0.34, gy - 32 * s, 22 * s, 11 * s, 7, 0.12, t * 0.6);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 5; i++) {
      const px = x + w * 0.34 - 24 * s + i * 12 * s;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px, gy - 7 * s);
      ctx.stroke();
    }
  } else if (b.key === 'himalaya') {
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const px = x + w * 0.22 + i * (w * 0.07);
      ctx.beginPath();
      ctx.moveTo(px, gy + 4);
      ctx.lineTo(px + 2, gy - 9 * s);
      ctx.stroke();
    }
    ellipse(ctx, x + w * 0.68, gy - 2 * s, 14 * s, 6 * s);
    ctx.fillStyle = col;
    ctx.fill();
  } else {
    for (const [fx, fs] of [[0.3, 1], [0.6, 0.7]]) {
      blob(ctx, x + w * fx, gy - 12 * s * fs, 15 * s * fs, 9 * s * fs, 6, 0.14, t * 0.6 + fx);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + w * fx - 2 * s, gy + 2);
      ctx.lineTo(x + w * fx + 2 * s, gy + 2);
      ctx.lineTo(x + w * fx + 1 * s, gy - 12 * s * fs);
      ctx.lineTo(x + w * fx - 1 * s, gy - 12 * s * fs);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    }
  }
  ctx.restore();
  void h;
}

/**
 * One place as a landscape, inside box {x, y, w, h}. k = 0..1 reveal.
 * Returns the ground line it used, so chips can be placed under it.
 */
export function drawVignette(ctx, c, b, box, t, k) {
  const { x, y, w, h } = box;
  const gy = y + h * (b.key === 'himalaya' ? 0.74 : 0.72);
  const kk = Math.max(0, Math.min(1, k));
  ctx.save();
  rr(ctx, x, y, w, h, 9);
  ctx.save();
  ctx.clip();
  skyFill(ctx, c, b, x, y, w, h);
  if (b.key === 'thar') sun(ctx, c, x + w * 0.78, y + h * 0.2, Math.max(6, w * 0.062));
  if (b.key === 'ghats') sun(ctx, c, x + w * 0.2, y + h * 0.16, Math.max(5, w * 0.05));
  if (b.key === 'himalaya') sun(ctx, c, x + w * 0.78, y + h * 0.18, Math.max(5, w * 0.05));
  if (b.key === 'sundarbans') {
    sun(ctx, c, x + w * 0.18, y + h * 0.18, Math.max(5, w * 0.05));
    if (kk > 0.3) rainStreaks(ctx, c, x, y, w, h * 0.7, 14, t, 31);
  }
  if (b.key === 'himalaya' && kk > 0.2) snowFlakes(ctx, c, x, y, w, h, 16, t, 17);
  // Until the reveal, the shape of the living things is there but their colour
  // is not: the place is named by its outline, not given away.
  if (kk < 0.34) silhouette(ctx, c, b, box, gy, t);

  if (b.key === 'thar') {
    // dunes
    for (let i = 0; i < 3; i++) {
      const dy = gy - i * h * 0.09;
      ctx.beginPath();
      ctx.moveTo(x, dy);
      ctx.quadraticCurveTo(x + w * 0.5, dy - h * 0.16, x + w, dy + 2);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      ctx.fillStyle = i === 0 ? mix(c.wood, c.bgDeep, 0.1) : mix(c.wood, c.bgDeep, 0.3 + i * 0.14);
      ctx.fill();
    }
    if (kk > 0.25) thornPlant(ctx, c, x + w * 0.24, gy + 2, Math.min(0.62, w / 190), t, { grow: outBack(kk) });
    if (kk > 0.45) thornPlant(ctx, c, x + w * 0.62, gy + 5, Math.min(0.44, w / 260), t, { grow: outBack((kk - 0.2) / 0.8) });
    if (kk > 0.65) {
      // a bleached bone and a bleached tuft: what is left when nothing rots
      ctx.strokeStyle = lighten(c.label, 0.2);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.4, gy + 8);
      ctx.lineTo(x + w * 0.48, gy + 5);
      ctx.lineTo(x + w * 0.52, gy + 9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + w * 0.4, gy + 8, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.label, 0.2);
      ctx.fill();
    }
    if (kk > 0.85) critter(ctx, c, x + w * 0.82, gy + 6, Math.min(0.8, w / 175), mix(c.s2, c.wood, 0.35), 'hare', t);
  } else if (b.key === 'ghats') {
    // a red-soil bank, then three layers of canopy
    ctx.beginPath();
    ctx.moveTo(x, gy + h * 0.16);
    ctx.quadraticCurveTo(x + w * 0.5, gy - h * 0.06, x + w, gy + h * 0.14);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = mix(c.s6, c.wood, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, gy + h * 0.2);
    ctx.quadraticCurveTo(x + w * 0.5, gy - h * 0.02, x + w, gy + h * 0.18);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = mix(c.s6, c.bgDeep, 0.3);
    ctx.fill();
    if (kk > 0.2) forestTree(ctx, c, x + w * 0.22, gy + 4, Math.min(0.95, w / 130), t, { grow: outBack(kk), liana: kk > 0.6 });
    if (kk > 0.4) forestTree(ctx, c, x + w * 0.76, gy + 2, Math.min(0.55, w / 235), t, { grow: outBack((kk - 0.2) / 0.8) });
    if (kk > 0.6) alpineMat(ctx, c, x + w * 0.48, gy + 10, Math.min(0.55, w / 240), t, { grow: outBack((kk - 0.4) / 0.6), leaf: c.s3, seed: 9 });
  } else if (b.key === 'himalaya') {
    // two snow peaks, then the mat
    for (const [px, ph, pw] of [[x + w * 0.3, h * 0.52, w * 0.34], [x + w * 0.66, h * 0.4, w * 0.28]]) {
      ctx.beginPath();
      ctx.moveTo(px - pw, gy + h * 0.16);
      ctx.lineTo(px, gy - ph);
      ctx.lineTo(px + pw, gy + h * 0.16);
      ctx.closePath();
      ctx.fillStyle = mix(c.waste, c.bgSurface, 0.25);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px - pw * 0.36, gy - ph * 0.62);
      ctx.lineTo(px, gy - ph);
      ctx.lineTo(px + pw * 0.36, gy - ph * 0.62);
      ctx.lineTo(px + pw * 0.18, gy - ph * 0.56);
      ctx.lineTo(px, gy - ph * 0.72);
      ctx.lineTo(px - pw * 0.18, gy - ph * 0.56);
      ctx.closePath();
      ctx.fillStyle = mix(c.label, c.glass, 0.3);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(x, gy + h * 0.1);
    ctx.quadraticCurveTo(x + w * 0.5, gy - h * 0.04, x + w, gy + h * 0.12);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = mix(c.waste, c.bgDeep, 0.2);
    ctx.fill();
    if (kk > 0.25) alpineMat(ctx, c, x + w * 0.32, gy + 12, Math.min(0.6, w / 230), t, { grow: outBack(kk), seed: 3 });
    if (kk > 0.5) alpineMat(ctx, c, x + w * 0.68, gy + 8, Math.min(0.45, w / 300), t, { grow: outBack((kk - 0.25) / 0.75), seed: 8 });
    if (kk > 0.75) critter(ctx, c, x + w * 0.84, gy + 12, Math.min(0.78, w / 178), mix(c.label, c.s2, 0.22), 'up', t);
  } else {
    // the Sundarbans: mud bank, tide, mangroves on stilts
    ctx.beginPath();
    ctx.moveTo(x, gy + h * 0.14);
    ctx.quadraticCurveTo(x + w * 0.5, gy + h * 0.02, x + w, gy + h * 0.12);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = mix(c.waste, c.bgDeep, 0.42);
    ctx.fill();
    // the tide, running twice a day
    const tide = Math.sin(t * 1.1) * 2.2 * kk;
    const wy = gy + h * 0.2 + tide;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, wy);
    for (let i = 0; i <= 6; i++) {
      const px = x + (w * i) / 6;
      ctx.quadraticCurveTo(px + w / 12, wy + (i % 2 ? 3 : -3), px + w / 6, wy);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fillStyle = mix(c.glass, c.bgSurface, 0.25);
    ctx.fill();
    if (kk > 0.2) mangrove(ctx, c, x + w * 0.26, gy + 2, Math.min(0.66, w / 190), t, { grow: outBack(kk) });
    if (kk > 0.45) mangrove(ctx, c, x + w * 0.68, gy + 4, Math.min(0.5, w / 250), t, { grow: outBack((kk - 0.2) / 0.8) });
    if (kk > 0.7) {
      // a crab on the mud
      ctx.fillStyle = c.s6;
      ctx.beginPath();
      ctx.ellipse(x + w * 0.46, gy + 8, 6, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = darken(c.s6, 0.3);
      ctx.lineWidth = 2;
      for (const s2 of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + w * 0.46 + s2 * 4, gy + 6);
        ctx.lineTo(x + w * 0.46 + s2 * 9, gy + 2);
        ctx.moveTo(x + w * 0.46 + s2 * 4, gy + 10);
        ctx.lineTo(x + w * 0.46 + s2 * 9, gy + 13);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x + w * 0.46, gy + 4, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s6, 0.7);
      ctx.fill();
    }
  }
  ctx.restore();
  // a hairline frame, so the panel reads as a card and not a hole
  rr(ctx, x, y, w, h, 9);
  ctx.strokeStyle = alpha(c.stroke, 0.75);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  return gy;
}

// -- The climate board -------------------------------------------------------------------------

/**
 * Rain bars and a temperature panel for one place, inside box {x, y, w, h}.
 * The bar scale is the place's own peak, and the peak is printed above the
 * tallest bar, so a desert and a rainforest are each read at full size.
 */
export function drawClimate(ctx, c, b, box, t) {
  const { x, y, w, h } = box;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, 'rain and heat, month by month', x + 16, y + 18, { bg: c.s7, size: 14, align: 'left' });

  const barsX = x + 16, barsW = 240, base = y + h - 38, maxH = 76;
  const peak = Math.max(...b.rain);
  const pitch = barsW / 12, bw = 13;
  b.rain.forEach((v, i) => {
    const bx = barsX + i * pitch + (pitch - bw) / 2;
    const bh = Math.max(2, (v / peak) * maxH);
    rr(ctx, bx, base - bh, bw, bh, 3);
    ctx.fillStyle = darken(c.s1, 0.32);
    ctx.fill();
    rr(ctx, bx, base - bh, bw, bh, 3);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ctx.save();
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(MONTHS[i], bx + bw / 2, base + 14);
    ctx.restore();
  });
  // the peak, printed over the tallest bar
  const peakI = b.rain.indexOf(peak);
  const peakX = barsX + peakI * pitch + pitch / 2;
  pill(ctx, c, `${group(peak)} mm`, peakX, base - maxH - 12, { bg: c.s1, size: 14 });

  // temperature panel on the right
  const tx = x + w - 138, tw = 122, ty = y + 38, th = h - 62;
  rr(ctx, tx, ty, tw, th, 9);
  ctx.fillStyle = c.raised;
  ctx.fill();
  const yOf = (T) => ty + th - 14 - ((T + 20) / 70) * (th - 28);
  // the band between the night low and the day high
  ctx.beginPath();
  b.tmax.forEach((v, i) => {
    const px = tx + 8 + (i * (tw - 16)) / 11;
    i ? ctx.lineTo(px, yOf(v)) : ctx.moveTo(px, yOf(v));
  });
  for (let i = 11; i >= 0; i--) {
    const px = tx + 8 + (i * (tw - 16)) / 11;
    ctx.lineTo(px, yOf(b.tmin[i]));
  }
  ctx.closePath();
  ctx.fillStyle = alpha(c.warning, 0.2);
  ctx.fill();
  // zero
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(tx + 6, yOf(0));
  ctx.lineTo(tx + tw - 6, yOf(0));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  for (const [arr, col] of [[b.tmax, c.flame], [b.tmin, c.s7]]) {
    ctx.beginPath();
    arr.forEach((v, i) => {
      const px = tx + 8 + (i * (tw - 16)) / 11;
      i ? ctx.lineTo(px, yOf(v)) : ctx.moveTo(px, yOf(v));
    });
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  pill(ctx, c, '\u00b0C', tx + 22, ty + 12, { bg: c.accent, size: 14 });
}

// -- Shared small pieces -----------------------------------------------------------------------

/** A chain of chips that never overlaps, whatever the text length. */
export function chain(ctx, c, items, x, y, o = {}) {
  let px = x;
  for (const it of items) {
    const r = pill(ctx, c, it.t, px, y, { bg: it.bg, size: o.size ?? 14, align: 'left', ...(it.p || {}) });
    px += r.w + 8;
  }
  return px;
}

/** A warm kitchen bench for the canvas scenes to stand on. */
export function drawBench(ctx, c, x0, x1, y) {
  const wood = darken(c.wood, 0.42);
  rr(ctx, x0, y + 5, x1 - x0, 16, 8);
  ctx.fillStyle = darken(wood, 0.35);
  ctx.fill();
  rr(ctx, x0, y, x1 - x0, 16, 8);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.beginPath();
  ctx.strokeStyle = lighten(wood, 0.22);
  ctx.lineWidth = 2;
  ctx.moveTo(x0 + 10, y + 5);
  ctx.lineTo(x1 - 10, y + 5);
  ctx.stroke();
}

// -- The prediction board ----------------------------------------------------------------------

/** Width pill() will give a chip of this text at size 14: 0.55 x size per character. */
export const chipW = (text) => 7.7 * text.length + 24;

/**
 * The three rows of chips the learner marks before a reveal. The geometry lives
 * here so the drawing and the hit test can never disagree about where a chip is.
 */
export class Predict {
  constructor(rows) {
    this.rows = rows;
    this.pick = [-1, -1, -1];
    this.done = false;
    this.geom = [];
  }
  reset() {
    this.pick = [-1, -1, -1];
    this.done = false;
  }
  /** Chip rectangles for a card whose left edge is cardX, rows on the given baselines. */
  layout(cardX, rowY) {
    this.geom = this.rows.map((r, ri) => {
      const y = rowY[ri];
      let x = cardX + chipW(r.q) + 10;
      const opts = r.opts.map((text) => {
        const o = { text, x, y, w: chipW(text) };
        x += o.w + 14;                 // room for the tick badge on the right edge
        return o;
      });
      return { r, ri, y, lab: { x0: cardX, y0: y - 13.5, w: chipW(r.q), h: 27 }, opts };
    });
  }
  hitTest(p) {
    for (const row of this.geom) {
      for (let i = 0; i < row.opts.length; i++) {
        const o = row.opts[i];
        if (p.x >= o.x - 3 && p.x <= o.x + o.w + 3 && Math.abs(p.y - o.y) <= 15) {
          return { row: row.ri, opt: i };
        }
      }
    }
    return null;
  }
  choose(row, opt) {
    if (this.done) return false;
    this.pick[row] = opt;
    return true;
  }
  complete() { return this.pick.every((p) => p >= 0); }
}

// -- The swap what-if: one year in YEAR_S seconds -----------------------------------------------

export const YEAR_S = 8.4;
/** Month 0..12 at the current clock. */
export const monthAt = (t) => Math.max(0, Math.min(12, Math.floor((t / YEAR_S) * 12)));

/**
 * What happens to each community in the first year of the wrong climate.
 * Both curves are read from the slide: the Thar plants rot at the root in the
 * Ghats' rain and are overgrown by month six; the Ghats trees drop every leaf
 * inside a month and are dead of thirst by the end of the year. Neither dies in
 * a season, and the Thar's plants never die at all: they are simply outgrown.
 */
export const FAIL = {
  tharInGhats: [
    { m: 0, chip: 'root rot at the base', rot: 0 },
    { m: 1, chip: 'leaves yellow and drop', rot: 0.45, bare: 0.25 },
    { m: 3, chip: 'anything that arrives', rot: 0.8, bare: 0.7, weed: 0.15 },
    { m: 6, chip: 'overgrown', rot: 1, bare: 1, weed: 1 },
  ],
  ghatsInThar: [
    { m: 0, chip: 'leaves let go', bare: 0.05 },
    { m: 1, chip: 'every leaf gone', bare: 1 },
    { m: 6, chip: 'branches going grey', bare: 1, grey: 0.5 },
    { m: 11, chip: 'dead of thirst', bare: 1, grey: 1, dead: 1 },
  ],
};

/** The state of one failed community at month m, blended from the marks above. */
export function failState(curve, m) {
  const s = { rot: 0, bare: 0, weed: 0, grey: 0, dead: 0, chip: null };
  for (const k of curve) {
    if (m < k.m) break;
    s.rot = k.rot ?? s.rot;
    s.bare = k.bare ?? s.bare;
    s.weed = k.weed ?? s.weed;
    s.grey = k.grey ?? s.grey;
    s.dead = k.dead ?? s.dead;
    s.chip = k.chip;
  }
  return s;
}

/**
 * One plot of the swap scene: a climate (thar or ghats) with a community
 * standing in it. `st` is the failState for the community, or null when it is
 * still at home.
 */
export function drawPlot(ctx, c, box, climate, comm, t, st) {
  const { x, y, w, h } = box;
  const b = climate === 'thar' ? biomeByKey('thar') : biomeByKey('ghats');
  const dry = climate === 'thar';
  const gy = y + h * 0.72;
  ctx.save();
  rr(ctx, x, y, w, h, 11);
  ctx.save();
  ctx.clip();
  skyFill(ctx, c, b, x, y, w, h);
  if (dry) sun(ctx, c, x + w * 0.8, y + h * 0.15, 14);
  else {
    sun(ctx, c, x + w * 0.18, y + h * 0.14, 11);
    rainStreaks(ctx, c, x, y, w, h * 0.66, 24, t, 5);
  }
  // a far ridge, so the horizon is not a bare line
  ctx.beginPath();
  ctx.moveTo(x, gy - 6);
  ctx.quadraticCurveTo(x + w * 0.5, gy - (dry ? 30 : 40), x + w, gy - 4);
  ctx.lineTo(x + w, gy);
  ctx.lineTo(x, gy);
  ctx.closePath();
  ctx.fillStyle = dry ? mix(c.wood, c.bgDeep, 0.34) : mix(c.s3, c.bgDeep, 0.58);
  ctx.fill();
  // the ground, then the soil in cross-section under it
  ctx.fillStyle = dry ? mix(c.wood, c.bgDeep, 0.14) : mix(mix(c.s6, c.wood, 0.4), c.waste, 0.3);
  ctx.fillRect(x, gy, w, y + h - gy);
  ctx.fillStyle = dry ? mix(c.wood, c.bgDeep, 0.46) : mix(mix(c.s6, c.bgDeep, 0.55), c.waste, 0.4);
  ctx.fillRect(x, gy + 3, w, y + h - gy - 3);
  const pebble = mulberry32(dry ? 23 : 61);
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const px = x + 10 + pebble() * (w - 20);
    const py = gy + 12 + pebble() * (y + h - gy - 18);
    ellipse(ctx, px, py, 3 + pebble() * 3, 2 + pebble() * 2, pebble() * 3);
    ctx.fillStyle = alpha(dry ? c.wood : c.s6, 0.42);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = alpha(c.bgDeep, 0.75);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, gy + 3);
  ctx.lineTo(x + w, gy + 3);
  ctx.stroke();
  ctx.restore();

  const rot = st?.rot ?? 0;
  const bare = st?.bare ?? 0;
  const weed = st?.weed ?? 0;
  if (comm === 'thar') {
    const g = mix(c.s3, rot > 0.5 ? c.s6 : c.warning, 0.42 + rot * 0.4);
    thornPlant(ctx, c, x + w * 0.5, gy + 4, 1.7, t, { grow: 1, green: g, droop: rot * 0.6 });
    // rot: a dark wet patch at the root
    if (rot > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x + w * 0.5, gy + 10, 40 * rot, 12 * rot, 0, 0, Math.PI * 2);
      ctx.fillStyle = alpha(mix(c.bgDeep, c.s6, 0.45), 0.85);
      ctx.fill();
      ctx.restore();
    }
    // overgrowth: a liana coming over the top
    if (weed > 0) {
      ctx.save();
      ctx.strokeStyle = mix(c.s3, c.glass, 0.15);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const ox = (-38 + i * 26) * weed;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.5 + ox, gy);
        ctx.quadraticCurveTo(x + w * 0.5 + ox - 10, gy - 52, x + w * 0.5 + ox + 8, gy - 96 * weed);
        ctx.stroke();
        blob(ctx, x + w * 0.5 + ox + 8, gy - 96 * weed, 15 * weed, 11 * weed, 6, 0.16, i + t);
        ctx.fillStyle = i % 2 ? darken(c.s3, 0.18) : c.s3;
        ctx.fill();
      }
      ctx.restore();
    }
  } else {
    const leaf = st?.dead ? mix(c.waste, c.bgDeep, 0.2) : st?.grey > 0.4 ? mix(c.s3, c.waste, 0.6) : c.s3;
    forestTree(ctx, c, x + w * 0.33, gy + 4, 1.75, t, { bare, leaf });
    forestTree(ctx, c, x + w * 0.68, gy + 2, 1.35, t, { bare: Math.min(1, bare * 1.15), leaf });
    // leaves on the ground, once they have let go
    if (bare > 0.2) {
      const rnd = mulberry32(41);
      const n = Math.round(10 * bare);
      const lit = mix(mix(c.s2, c.waste, 0.35), leaf, 0.35);
      for (let i = 0; i < n; i++) {
        const lx = x + 16 + rnd() * (w - 32);
        const ly = gy - 1 + rnd() * 6;
        ellipse(ctx, lx, ly, 7, 3.5, rnd() * 3);
        ctx.fillStyle = darken(lit, 0.3);
        ctx.fill();
        ellipse(ctx, lx, ly - 1, 7, 3.5, rnd() * 3);
        ctx.fillStyle = lit;
        ctx.fill();
      }
    }
  }
  ctx.restore();
  rr(ctx, x, y, w, h, 11);
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** The two-headed arrow that means "these two get swapped". */
export function drawSwapArrows(ctx, c, x, y, h, a) {
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, a));
  // a dashed guide between the two plots
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(x, y - h * 0.62);
  ctx.lineTo(x, y + h * 0.62);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  const len = h * 0.42;
  for (const s of [-1, 1]) {
    const yy = y + s * (len + 6);
    // the shaft, in a rounded pill so it reads as an object
    rr(ctx, x - 17, yy - 3, 34, 6, 3);
    ctx.fillStyle = s < 0 ? c.warning : c.s7;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 20 * s, yy);
    ctx.lineTo(x + 9 * s, yy - 7);
    ctx.lineTo(x + 9 * s, yy + 7);
    ctx.closePath();
    ctx.fillStyle = s < 0 ? c.warning : c.s7;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 20 * s, yy);
    ctx.lineTo(x - 9 * s, yy - 7);
    ctx.lineTo(x - 9 * s, yy + 7);
    ctx.closePath();
    ctx.fillStyle = s < 0 ? c.warning : c.s7;
    ctx.fill();
  }
  ctx.restore();
}

export { W, H };
