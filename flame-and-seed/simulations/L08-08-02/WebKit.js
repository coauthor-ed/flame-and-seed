/**
 * WebKit - the shared model and drawing for L08-08-02, the food-web builder:
 * Ajji's garden (moong, grass, neem; caterpillars, aphids, grasshoppers;
 * sparrows, frogs, a garden lizard; a cat; a mongoose once), the arrows that
 * run from the eaten to the eater, the energy that thins tenfold along them,
 * the season that runs in a few seconds, and Kabir's lossless world.
 * Not a scene: nothing here extends StoryScene.
 *
 * ONE number runs every model in the folder: the energy at a step, in kJ for
 * one garden bed in one season. The plants fix 10 000 kJ of sunlight into
 * sugar (about 0.55 kg of dry matter at ~18 kJ/g, the real figure for a good
 * vegetable bed), and every arrow passes on a tenth of what arrives - the
 * lesson's own figure. The 10 000 is chemical energy already stored in the
 * plants, which is what a herbivore can eat; it is not the light that fell on
 * the bed, of which only a percent or two ever becomes sugar. So:
 *
 *   step 0 plants      10 000 kJ
 *   step 1 plant-eaters  1 000 kJ
 *   step 2 their eaters   100 kJ
 *   step 3 cat             10 kJ
 *   step 4                 10 kJ   \ a top predator needs about 10 kJ of a
 *   step 5                  1 kJ   /  square metre a season, so from step 5
 *   step 6                0.1 kJ     the chain is past feeding anything.
 *
 * That threshold (MIN_KJ = 10) is the scene's own figure; real top predators
 * range over far more than one square metre, which is the other half of why
 * they are rare. The area is named wherever the number is drawn, because
 * without it a learner reads it as the whole animal's whole year.
 *
 * The bar beside every step is on a log scale: a fixed 26 px per step, so the
 * whole chain from 10 000 down to 0.1 fits one panel and each rung is still
 * exactly a tenth of the one below. The exact number is always printed too.
 * The Lens card says so.
 *
 * The other model: Kabir's lossless web (perfect-transfer). Nothing burns, so
 * every step keeps all 10 000 kJ and the chain can run to any length. The
 * scene builds twenty of them and puts a creature on top as big as the whole
 * bed, then shows the tell: not one heat wisp anywhere on that side of the board.
 */
import {
  W, H, rr, stadium, ellipse, blob, sparkle, pill, popAt, leader, font,
  mix, alpha, lighten, darken, drawWall, drawShelf, drawCard, drawSunbeam, mulberry32, outBack,
} from '../shared/StoryKit.js';

export { drawHillBackdrop } from '../shared/HillKit.js';

// -- The one number --------------------------------------------------------------------

/** Energy the plants store as sugar, in kJ for one bed in one season. */
export const LIGHT_KJ = 10000;
/** The fraction an arrow passes on: the lesson's figure of about a tenth. */
export const PASS = 0.1;
/**
 * What one top predator needs in a season, per square metre of bed; below it a
 * step cannot hold one, so the chain is past feeding. The figure is the
 * scene's own, and the area is named wherever it is drawn.
 */
export const MIN_KJ = 10;
/** Bar pixels lost per step (a log scale, so a tenth is a fixed step). */
export const BAR_STEP = 26;
export const BAR_MAX = 164;
export const MAX_STEP = 6;

/** Energy at a step, in kJ. */
export function stepKj(level) {
  return LIGHT_KJ * Math.pow(PASS, level);
}

/** Printed kJ: thin space groups, plain digits, no glyph the font cannot draw. */
export function kjText(level) {
  const v = stepKj(level);
  if (v >= 1000) return `${Math.round(v / 1000)} 000`;
  if (v >= 1) return String(Math.round(v));
  return v >= 0.1 ? '0.1' : '0.01';
}

/** MIN_KJ printed the same way as a step reading. */
export function minKjText() {
  return String(MIN_KJ);
}

/**
 * The threshold line, with the area in it. The figure is per square metre of
 * bed for a season, so a bare "a top predator needs 10 kJ" would read as the
 * whole animal's year; the slide says the same thing in words.
 */
export function minKjLine() {
  return `a top predator needs ${minKjText()} kJ per square metre`;
}

/** Bar width for a step (a log scale). */
export function barW(level) {
  return Math.max(0, BAR_MAX - level * BAR_STEP);
}

/** How many steps Kabir's lossless world builds: chains run to any length. */
export const KABIR_STEPS = 20;

/** True when a step holds too little to feed a top predator. */
export function unfed(level) {
  return stepKj(level) < MIN_KJ;
}

// -- The garden's species ----------------------------------------------------------------

/**
 * One card per species, with the real diet. `eats` is who it eats, so an arrow
 * is drawn FROM a species TO anything in its eats list - from the eaten to the
 * eater, the way the Lens says. `level` is where the card sits in a chain.
 */
export const SPECIES = {
  moong: { name: 'moong', level: 0, eats: [], col: 's3' },
  grass: { name: 'grass', level: 0, eats: [], col: 's3' },
  neem: { name: 'neem', level: 0, eats: [], col: 's3' },
  caterpillar: { name: 'caterpillar', level: 1, eats: ['moong', 'neem'], col: 's2' },
  aphid: { name: 'aphid', level: 1, eats: ['moong', 'grass'], col: 's2' },
  grasshopper: { name: 'grasshopper', level: 1, eats: ['grass', 'neem'], col: 's2' },
  sparrow: { name: 'sparrow', level: 2, eats: ['caterpillar', 'moong'], col: 's4' },
  frog: { name: 'frog', level: 2, eats: ['grasshopper', 'aphid'], col: 's4' },
  lizard: { name: 'lizard', level: 2, eats: ['aphid', 'caterpillar', 'grasshopper'], col: 's4' },
  cat: { name: 'cat', level: 3, eats: ['sparrow', 'lizard'], col: 's5' },
  mongoose: { name: 'mongoose', level: 3, eats: ['lizard', 'sparrow'], col: 's5' },
  eater: { name: 'one more eater', short: 'eater', level: 4, eats: [], col: 's6', blank: true },
};

/** A name short enough for the narrow season column. */
export function shortName(id) {
  return SPECIES[id].short ?? SPECIES[id].name;
}

export const PRODUCERS = ['moong', 'grass', 'neem'];

/**
 * Species that could sit at `level` next, given what is already on the board.
 * Step 1 only opens once a producer is down; from step 2 on, a card is only
 * offered when something actually on the board is on its real diet.
 */
export function candidatesFor(level, onBoard) {
  if (level === 1 && !Object.keys(SPECIES).some((id) => SPECIES[id].level === 0 && onBoard.has(id))) return [];
  return Object.keys(SPECIES).filter((id) => {
    const s = SPECIES[id];
    if (s.blank || s.level !== level) return false;
    if (level <= 1) return true;
    return s.eats.some((p) => onBoard.has(p));
  });
}

/** Which already-placed species a new card at `level` would eat. */
export function preyFor(id, chain) {
  return SPECIES[id].eats.filter((p) => chain.includes(p));
}

// -- Where the cards sit -------------------------------------------------------------------

/** The chain ladder: one card per step, left; the energy bar, right. */
export const LAD = {
  x: 226, w: 158, h: 36,
  barX: 400, barH: 18,
  numX: 662,
  rows: [430, 378, 326, 274, 222, 170, 118],
};
export const rowY = (i) => LAD.rows[i];

/** The full garden web, every card named in Ajji's list, laid out in four tiers. */
export const WEB = {
  cardW: 108, cardH: 40,
  at: {
    moong: [92, 424], grass: [280, 438], neem: [468, 424],
    caterpillar: [140, 330], aphid: [310, 318], grasshopper: [466, 334],
    sparrow: [92, 236], frog: [280, 224], lizard: [468, 240],
    cat: [186, 140], mongoose: [374, 154],
  },
  edges: [
    ['moong', 'caterpillar'], ['neem', 'caterpillar'], ['moong', 'aphid'],
    ['grass', 'aphid'], ['grass', 'grasshopper'], ['neem', 'grasshopper'],
    ['caterpillar', 'sparrow'], ['caterpillar', 'lizard'], ['aphid', 'lizard'],
    ['aphid', 'frog'], ['grasshopper', 'frog'], ['grasshopper', 'lizard'],
    ['sparrow', 'cat'], ['lizard', 'cat'], ['lizard', 'mongoose'], ['sparrow', 'mongoose'],
  ],
};

/** Which of the web's four tiers each card sits in; the tier sets the energy. */
export const TIER = {
  moong: 0, grass: 0, neem: 0,
  caterpillar: 1, aphid: 1, grasshopper: 1,
  sparrow: 2, frog: 2, lizard: 2,
  cat: 3, mongoose: 3,
};

/**
 * The explainer's energy rail: one rung per web tier, so the tangle on the
 * left and the numbers on the right are read together. Bars step by a quarter
 * of the rail width, which is the log scale again.
 */
export const RAIL = { x: 546, w: 110, step: 26, rows: [424, 330, 236, 140] };
export const railW = (tier) => RAIL.w - tier * RAIL.step;

/** The seven-rung ladder, full width, for the beat about short chains. */
export const LADDER = {
  x: 44, w: 196, h: 38,
  barX: 292, numX: 654,
  rows: [430, 378, 326, 274, 222, 170, 118],
  headY: 62,
};
/** The sun's place on the ladder beat: top left, so no label sits on it. */
export const SUN_LAD = { x: 92, y: 44, r: 21 };

/** The rack of cards still to place, and the season record under it. */
export const RACK = { x: 16, y: 110, w: 194, h: 40, gap: 4, n: 4 };
export const LOG = { x: 16, y: 288, w: 194, h: 102 };
/** The tenfold rule, drawn once beside the energy readings. */
export const TENTH = { x: 396, y: 90, gap: 11, r: 4 };

/** Ajji's sun, above the ladder, with the shaft that lights the plants. */
export const SUN = { x: 92, y: 44, r: 21 };

// -- The garden -----------------------------------------------------------------------------

/** Warm wall, ridges and a soil bed: a garden, never a void. */
export function drawGardenBackdrop(ctx, c, t) {
  ctx.fillStyle = c.bgDeep;
  ctx.fillRect(0, 0, W, H);
  const ridge = (base, amp, k, ph, col) => {
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) {
      ctx.lineTo(x, base - amp * Math.sin(x * k + ph) - amp * 0.4 * Math.sin(x * k * 2.3 + ph));
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  ridge(430, 26, 0.011, 0.4, alpha(c.s5, 0.08));
  ridge(452, 18, 0.017, 2.4, alpha(c.s1, 0.07));
  // Soil bed along the bottom, with a lit top edge and a few stones.
  const soil = darken(c.waste, 0.52);
  rr(ctx, 0, 470, W, H - 470, 10);
  ctx.fillStyle = darken(soil, 0.35);
  ctx.fill();
  rr(ctx, 0, 466, W, H - 466, 10);
  ctx.fillStyle = soil;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, 468);
  for (let x = 6; x <= W - 6; x += 16) ctx.lineTo(x, 468 + 1.6 * Math.sin(x * 0.09));
  ctx.strokeStyle = lighten(c.wood, 0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
  const rnd = mulberry32(41);
  for (let i = 0; i < 16; i++) {
    const x = 14 + rnd() * (W - 28), y = 486 + rnd() * 26, r = 2 + rnd() * 2.6;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(soil, 0.35), 0.7);
    ctx.fill();
  }
  // Grass fringe along the soil line.
  for (let x = 8; x < W; x += 13) {
    const sw = Math.sin(x * 0.21 + t * 0.8) * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, 470);
    ctx.quadraticCurveTo(x + sw, 458, x + sw * 2.2, 448 - 3 * Math.sin(x * 0.4));
    ctx.strokeStyle = alpha(c.s3, 0.5);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** Ajji's sun: a flat disc with a cushion, a hot core and eight slow rays. */
export function drawSun(ctx, c, x, y, r, t) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r + 7, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.warning, 0.14);
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.22;
    const r0 = r + 9, r1 = r + 17 + 3 * Math.sin(t * 2 + i);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.22, y - r * 0.24, r * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.warning, 0.6);
  ctx.fill();
  // A face, so the light has a character.
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + s * r * 0.3, y - r * 0.05, r * 0.09, r * 0.13, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.warning, 0.72);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.16, r * 0.22, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.strokeStyle = darken(c.warning, 0.68);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A shaft of light falling down the card column onto the plants. */
export function drawLightShaft(ctx, c, top, bottom, k = 1) {
  drawSunbeam(ctx, c, SUN.x - 42, SUN.x + 42, bottom - 96, bottom + 96, top, bottom, k);
}

// -- Faces ------------------------------------------------------------------------------------

/**
 * A face for anything alive: two big eyes with a sparkle and a mouth.
 * mood: 'happy' (smile), 'flat' (a line), 'dead' (crossed eyes - too little to
 * live on), 'think' (eyes looking up).
 */
export function drawFace(ctx, c, x, y, r, col, mood = 'happy', t = 0) {
  const ink = darken(col, 0.76);
  for (const s of [-1, 1]) {
    if (mood === 'dead') {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.34 - r * 0.13, y - r * 0.24 - r * 0.13);
      ctx.lineTo(x + s * r * 0.34 + r * 0.13, y - r * 0.24 + r * 0.13);
      ctx.moveTo(x + s * r * 0.34 + r * 0.13, y - r * 0.24 - r * 0.13);
      ctx.lineTo(x + s * r * 0.34 - r * 0.13, y - r * 0.24 + r * 0.13);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      continue;
    }
    ellipse(ctx, x + s * r * 0.34, y - r * 0.05, r * 0.24, r * 0.3);
    ctx.fillStyle = lighten(col, 0.85);
    ctx.fill();
    ellipse(ctx, x + s * r * 0.34 + r * 0.08, y + r * 0.02, r * 0.12, r * 0.15);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + r * 0.12, r * 0.3, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (mood === 'think') ctx.arc(x, y + r * 0.3, r * 0.3, 1.2 * Math.PI, 1.8 * Math.PI);
  else { ctx.moveTo(x - r * 0.24, y + r * 0.34); ctx.lineTo(x + r * 0.24, y + r * 0.34); }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (mood === 'happy') {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.7, y + r * 0.16, r * 0.15, r * 0.09);
      ctx.fillStyle = alpha(lighten(col, 0.2), 0.45);
      ctx.fill();
    }
  }
}

/** A cushion: the darker shape under a flat fill. */
function cushion(ctx, path, col, dy = 4) {
  ctx.save();
  ctx.translate(0, dy);
  path();
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.restore();
  path();
  ctx.fillStyle = col;
  ctx.fill();
}

// -- One card per species, drawn from primitives ----------------------------------------------------

/**
 * A species card's creature, drawn at (x, y) with radius s. Every one is a flat
 * fill, one cushion shade and one highlight, with a face. mood passes to the
 * face, so a card that cannot be fed gets crossed eyes.
 */
export function drawSpecies(ctx, c, id, x, y, s, t, o = {}) {
  const key = id in SPECIES ? id : 'eater';
  const col = o.col ?? c[SPECIES[key].col];
  const mood = o.mood ?? 'happy';
  const bob = Math.sin(t * 2 + s * 3) * 1.2 * s;
  ctx.save();
  ctx.translate(x, y + bob);
  switch (key) {
    case 'moong': leaf(ctx, c, col, s, mood, 3); break;
    case 'grass': grassTuft(ctx, c, col, s, mood, 5); break;
    case 'neem': neemTree(ctx, c, col, s, mood, 4); break;
    case 'caterpillar': caterpillar(ctx, c, col, s, mood, t); break;
    case 'aphid': aphid(ctx, c, col, s, mood); break;
    case 'grasshopper': grasshopper(ctx, c, col, s, mood); break;
    case 'sparrow': sparrow(ctx, c, col, s, mood); break;
    case 'frog': frog(ctx, c, col, s, mood); break;
    case 'lizard': lizard(ctx, c, col, s, mood); break;
    case 'cat': catFace(ctx, c, col, s, mood); break;
    case 'mongoose': mongoose(ctx, c, col, s, mood); break;
    default: blankEater(ctx, c, col, s, mood); break;
  }
  ctx.restore();
}

function leaf(ctx, c, col, s, mood, seed) {
  // A moong shoot: a stem, two leaves and a little flower with a face.
  ctx.beginPath();
  ctx.moveTo(0, s * 0.7);
  ctx.quadraticCurveTo(-s * 0.1, 0, s * 0.05, -s * 0.5);
  ctx.strokeStyle = darken(c.mold, 0.3);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const sgn of [-1, 1]) {
    const leafPath = () => {
      ctx.beginPath();
      ctx.moveTo(sgn * s * 0.05, -s * 0.1);
      ctx.quadraticCurveTo(sgn * s * 0.95, -s * 0.55, sgn * s * 1.15, s * 0.05);
      ctx.quadraticCurveTo(sgn * s * 0.6, s * 0.35, sgn * s * 0.05, -s * 0.1);
      ctx.closePath();
    };
    cushion(ctx, leafPath, col, s * 0.09);
  }
  const f = () => { ctx.beginPath(); ctx.arc(0, -s * 0.62, s * 0.42, 0, Math.PI * 2); };
  cushion(ctx, f, c.warning, s * 0.09);
  drawFace(ctx, c, 0, -s * 0.62, s * 0.42, c.warning, mood);
  void seed;
}

function grassTuft(ctx, c, col, s, mood, n) {
  for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * 0.36;
    const h = s * (0.85 + 0.2 * Math.cos(a * 2));
    const blade = () => {
      ctx.beginPath();
      ctx.moveTo(Math.sin(a) * s * 0.5, s * 0.7);
      ctx.quadraticCurveTo(Math.sin(a) * s * 0.9, s * 0.7 - h * 0.6, Math.sin(a) * s * 1.2, s * 0.7 - h);
      ctx.quadraticCurveTo(Math.sin(a) * s * 0.5 + s * 0.16, s * 0.7 - h * 0.55, Math.sin(a) * s * 0.5 + s * 0.18, s * 0.7);
      ctx.closePath();
    };
    cushion(ctx, blade, col, s * 0.08);
  }
  drawFace(ctx, c, 0, s * 0.05, s * 0.5, col, mood);
}

function neemTree(ctx, c, col, s, mood, n) {
  ctx.beginPath();
  ctx.moveTo(-s * 0.12, s * 0.78);
  ctx.lineTo(s * 0.12, s * 0.78);
  ctx.lineTo(s * 0.09, -s * 0.1);
  ctx.lineTo(-s * 0.09, -s * 0.1);
  ctx.closePath();
  ctx.fillStyle = darken(c.wood, 0.34);
  ctx.fill();
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 2.1;
    const cx = Math.sin(a) * s * 0.72, cy = -s * 0.36 - Math.cos(a) * s * 0.18;
    const p = () => { ctx.beginPath(); ctx.arc(cx, cy, s * 0.46, 0, Math.PI * 2); };
    cushion(ctx, p, col, s * 0.08);
  }
  drawFace(ctx, c, 0, -s * 0.3, s * 0.5, col, mood);
}

function caterpillar(ctx, c, col, s, mood, t) {
  for (let i = 2; i >= 0; i--) {
    const x = (i - 1) * s * 0.62, r = s * (0.46 - i * 0.04);
    const p = () => { ctx.beginPath(); ctx.arc(x, Math.sin(t * 4 + i) * s * 0.05, r, 0, Math.PI * 2); };
    cushion(ctx, p, col, s * 0.1);
  }
  ellipse(ctx, -s * 0.35, -s * 0.5, s * 0.2, s * 0.12, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo((i - 1.4) * s * 0.6, s * 0.36);
    ctx.lineTo((i - 1.4) * s * 0.6, s * 0.56);
    ctx.strokeStyle = darken(col, 0.6);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  drawFace(ctx, c, s * 0.62, 0, s * 0.5, col, mood);
}

function aphid(ctx, c, col, s, mood) {
  const p = () => { ctx.beginPath(); ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2); };
  cushion(ctx, p, col, s * 0.1);
  ellipse(ctx, -s * 0.2, -s * 0.28, s * 0.24, s * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(sgn * s * 0.4, s * 0.18);
      ctx.lineTo(sgn * s * 0.72, s * 0.18 + i * s * 0.24);
      ctx.strokeStyle = darken(col, 0.55);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(sgn * s * 0.25, -s * 0.5);
    ctx.lineTo(sgn * s * 0.55, -s * 0.92);
    ctx.strokeStyle = darken(col, 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  drawFace(ctx, c, 0, -s * 0.02, s * 0.6, col, mood);
}

function grasshopper(ctx, c, col, s, mood) {
  const p = () => { ellipse(ctx, 0, 0, s * 0.68, s * 0.44, -0.12); };
  cushion(ctx, p, col, s * 0.1);
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, s * 0.2);
  ctx.lineTo(-s * 0.85, s * 0.85);
  ctx.lineTo(-s * 0.5, s * 0.86);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.22);
  ctx.fill();
  for (const sgn of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(sgn * s * 0.2 + s * 0.1, s * 0.36);
    ctx.lineTo(sgn * s * 0.2 - s * 0.05, s * 0.8);
    ctx.strokeStyle = darken(col, 0.5);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(s * 0.45, -s * 0.3);
  ctx.quadraticCurveTo(s * 0.95, -s * 0.7, s * 0.8, -s * 1.0);
  ctx.strokeStyle = darken(col, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, -s * 0.25, -s * 0.2, s * 0.26, s * 0.15, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  drawFace(ctx, c, s * 0.3, -s * 0.04, s * 0.5, col, mood);
}

function sparrow(ctx, c, col, s, mood) {
  const tail = () => {
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, s * 0.1);
    ctx.lineTo(-s * 1.15, s * 0.42);
    ctx.lineTo(-s * 1.1, -s * 0.02);
    ctx.closePath();
  };
  cushion(ctx, tail, darken(col, 0.2), s * 0.08);
  const p = () => { ellipse(ctx, 0, 0, s * 0.7, s * 0.56, 0); };
  cushion(ctx, p, col, s * 0.1);
  const head = () => { ctx.beginPath(); ctx.arc(s * 0.44, -s * 0.34, s * 0.42, 0, Math.PI * 2); };
  cushion(ctx, head, col, s * 0.08);
  ctx.beginPath();
  ctx.moveTo(s * 0.78, -s * 0.38);
  ctx.lineTo(s * 1.18, -s * 0.26);
  ctx.lineTo(s * 0.78, -s * 0.12);
  ctx.closePath();
  ctx.fillStyle = c.warning;
  ctx.fill();
  const wing = () => { ellipse(ctx, -s * 0.12, s * 0.06, s * 0.42, s * 0.26, -0.28); };
  ctx.fillStyle = darken(col, 0.18);
  ctx.fill();
  ctx.strokeStyle = alpha(lighten(col, 0.5), 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, s * 0.28, -s * 0.52, s * 0.18, s * 0.11, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sgn * s * 0.18, s * 0.5);
    ctx.lineTo(sgn * s * 0.18, s * 0.86);
    ctx.strokeStyle = darken(c.warning, 0.4);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  drawFace(ctx, c, s * 0.44, -s * 0.34, s * 0.42, col, mood);
}

function frog(ctx, c, col, s, mood) {
  for (const sgn of [-1, 1]) {
    const foot = () => { ellipse(ctx, sgn * s * 0.72, s * 0.5, s * 0.34, s * 0.18, sgn * 0.4); };
    cushion(ctx, foot, darken(col, 0.14), s * 0.08);
  }
  const p = () => { ellipse(ctx, 0, s * 0.06, s * 0.82, s * 0.6, 0); };
  cushion(ctx, p, col, s * 0.1);
  for (const sgn of [-1, 1]) {
    const eye = () => { ctx.beginPath(); ctx.arc(sgn * s * 0.34, -s * 0.44, s * 0.3, 0, Math.PI * 2); };
    cushion(ctx, eye, col, s * 0.07);
  }
  drawFace(ctx, c, 0, -s * 0.06, s * 0.52, col, mood);
  ellipse(ctx, -s * 0.36, -s * 0.28, s * 0.2, s * 0.12, -0.4);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
}

function lizard(ctx, c, col, s, mood) {
  const tail = () => {
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, 0);
    ctx.quadraticCurveTo(-s * 1.1, s * 0.35, -s * 1.35, -s * 0.2);
    ctx.quadraticCurveTo(-s * 0.95, s * 0.05, -s * 0.5, s * 0.2);
    ctx.closePath();
  };
  cushion(ctx, tail, col, s * 0.08);
  const p = () => { ellipse(ctx, 0, 0, s * 0.72, s * 0.34, 0); };
  cushion(ctx, p, col, s * 0.1);
  const head = () => { ellipse(ctx, s * 0.72, -s * 0.06, s * 0.34, s * 0.28, 0.2); };
  cushion(ctx, head, col, s * 0.08);
  for (let i = 0; i < 4; i++) {
    const x = -s * 0.42 + i * s * 0.34;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, sgn * s * 0.24);
      ctx.lineTo(x + s * 0.1, sgn * s * 0.55);
      ctx.strokeStyle = darken(col, 0.45);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  drawFace(ctx, c, s * 0.76, -s * 0.1, s * 0.3, col, mood);
}

function catFace(ctx, c, col, s, mood) {
  for (const sgn of [-1, 1]) {
    const ear = () => {
      ctx.beginPath();
      ctx.moveTo(sgn * s * 0.66, -s * 0.34);
      ctx.lineTo(sgn * s * 0.44, -s * 1.02);
      ctx.lineTo(sgn * s * 0.14, -s * 0.56);
      ctx.closePath();
    };
    cushion(ctx, ear, col, s * 0.08);
  }
  const p = () => { ctx.beginPath(); ctx.arc(0, 0, s * 0.78, 0, Math.PI * 2); };
  cushion(ctx, p, col, s * 0.1);
  for (const sgn of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(sgn * s * 0.4, s * 0.08 + i * s * 0.18);
      ctx.lineTo(sgn * s * 1.05, s * (i ? 0.34 : -0.1));
      ctx.strokeStyle = alpha(lighten(col, 0.5), 0.8);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  drawFace(ctx, c, 0, -s * 0.06, s * 0.62, col, mood);
  ctx.beginPath();
  ctx.moveTo(-s * 0.12, s * 0.2);
  ctx.lineTo(s * 0.12, s * 0.2);
  ctx.lineTo(0, s * 0.34);
  ctx.closePath();
  ctx.fillStyle = c.meat;
  ctx.fill();
}

function mongoose(ctx, c, col, s, mood) {
  const tail = () => {
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, s * 0.1);
    ctx.quadraticCurveTo(-s * 1.15, s * 0.55, -s * 1.4, s * 0.05);
    ctx.quadraticCurveTo(-s * 1.05, s * 0.2, -s * 0.5, s * 0.3);
    ctx.closePath();
  };
  cushion(ctx, tail, darken(col, 0.15), s * 0.08);
  const p = () => { ellipse(ctx, 0, 0, s * 0.78, s * 0.4, -0.06); };
  cushion(ctx, p, col, s * 0.1);
  const head = () => { ellipse(ctx, s * 0.82, -s * 0.12, s * 0.36, s * 0.3, 0.25); };
  cushion(ctx, head, col, s * 0.08);
  for (const sgn of [-1, 1]) {
    const ear = () => { ctx.beginPath(); ctx.arc(s * 0.72 + sgn * s * 0.2, -s * 0.42, s * 0.16, 0, Math.PI * 2); };
    cushion(ctx, ear, col, s * 0.05);
  }
  for (let i = 0; i < 4; i++) {
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.4 + i * s * 0.32, sgn * s * 0.28);
      ctx.lineTo(-s * 0.34 + i * s * 0.32, sgn * s * 0.56);
      ctx.strokeStyle = darken(col, 0.45);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  drawFace(ctx, c, s * 0.84, -s * 0.14, s * 0.32, col, mood);
}

function blankEater(ctx, c, col, s, mood) {
  // A step with no name yet: a hungry green shape with a question mark on a plate.
  const p = () => { blob(ctx, 0, 0, s * 0.78, s * 0.66, 7, 0.09, 1.3); };
  cushion(ctx, p, col, s * 0.1);
  ellipse(ctx, -s * 0.28, -s * 0.26, s * 0.24, s * 0.14, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  const pw = s * 1.5, ph = s * 1.24;
  rr(ctx, -pw / 2, s * 0.04 - ph / 2, pw, ph, ph / 2);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.fillStyle = c.label;
  // At least 13 px: the placeholder's whole job is to be readable as a "?"
  // at the size the card gives it.
  ctx.font = font(c, 800, Math.max(13, Math.round(s * 0.8)));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, s * 0.05);
  void mood;
}

// -- The cards ------------------------------------------------------------------------------------

/**
 * A species card: a panel, the creature, and its name on a chip.
 * o: { mood, dim, nameSize, noName }
 */
export function drawSpeciesCard(ctx, c, id, x, y, w, h, t, o = {}) {
  const col = o.col ?? c[SPECIES[id in SPECIES ? id : 'eater'].col];
  const k = o.dim ? 0.45 : 1;
  ctx.save();
  ctx.globalAlpha *= k;
  rr(ctx, x, y + 4, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.34);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(col, o.hot ? 0.95 : 0.6);
  ctx.lineWidth = o.hot ? 3 : 2;
  ctx.stroke();
  if (o.hot) {
    rr(ctx, x + 3, y + 3, w - 6, h - 6, 7);
    ctx.strokeStyle = alpha(col, 0.35);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const r = Math.min(h * 0.4, 16);
  drawSpecies(ctx, c, id, x + 5 + r, y + h / 2, r, t, { col, mood: o.mood });
  if (!o.noName) {
    // A species with a short name carries it on every card, so the placeholder
    // steps read the same on every card in the lesson and the long name can
    // never run back over the drawing beside it.
    const sp = SPECIES[id in SPECIES ? id : 'eater'];
    pill(ctx, c, sp.short ?? sp.name, x + w - 8, y + h / 2,
      { bg: col, size: o.nameSize ?? 15, align: 'right' });
  }
  ctx.restore();
  return { x, y, w, h };
}

// -- Energy on the board -------------------------------------------------------------------------

/** A rising heat wisp: what leaves at every arrow. */
export function drawWisp(ctx, c, x, y, t, seed) {
  const ph = (seed % 7) * 0.9;
  const u = (t * 0.75 + ph) % 1;
  const a = Math.sin(u * Math.PI) * 0.9;
  const bx = x + Math.sin(u * 5 + ph) * 6, by = y - u * 42;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = c.flame;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.quadraticCurveTo(bx + 6, by - 6, bx, by - 12);
  ctx.quadraticCurveTo(bx - 6, by - 16, bx - 1, by - 22);
  ctx.stroke();
  ctx.restore();
}

/** A bead of light travelling a path: k 0..1 along it. */
export function drawBead(ctx, c, x, y, r, col) {
  const cc = col ?? c.warning;
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(cc, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = cc;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.28, y - r * 0.3, r * 0.44, 0, Math.PI * 2);
  ctx.fillStyle = lighten(cc, 0.6);
  ctx.fill();
}

/** Ten beads in a row, `lit` of them still bright: the tenfold rule, drawn. */
export function drawTenths(ctx, c, x, y, r, gap, lit, col) {
  for (let i = 0; i < 10; i++) {
    const on = i < lit;
    ctx.beginPath();
    ctx.arc(x + i * gap, y, r, 0, Math.PI * 2);
    ctx.fillStyle = on ? (col ?? c.warning) : alpha(c.stroke, 0.55);
    ctx.fill();
  }
}

/** A curved arrow from the eaten (bottom) to the eater (top), with a head. */
export function drawWebArrow(ctx, c, a, b, col, o = {}) {
  const [x0, y0] = a, [x1, y1] = b;
  const mx = (x0 + x1) / 2 + (o.bend ?? 0);
  const my = (y0 + y1) / 2;
  const p = (u) => {
    const v = 1 - u;
    return [v * v * x0 + 2 * v * u * mx + u * u * x1, v * v * y0 + 2 * v * u * my + u * u * y1];
  };
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 1; i <= 24; i++) {
    const [x, y] = p(i / 24);
    ctx.lineTo(x, y);
  }
  ctx.strokeStyle = col;
  ctx.lineWidth = o.lw ?? 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  const [hx, hy] = p(1);
  const [px, py] = p(0.9);
  const ang = Math.atan2(hy - py, hx - px);
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-11, -6);
  ctx.lineTo(-11, 6);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
  return p;
}

/** A point on a web arrow, for a bead travelling it. */
export function webArrowPoint(p, u) {
  return p(Math.max(0, Math.min(1, u)));
}

// -- The energy ladder ------------------------------------------------------------------------------

/**
 * One step of the ladder: the card's neighbour energy bar on a log scale, the
 * exact kJ, and a cross when the step holds too little to feed a top predator.
 */
export function drawStepBar(ctx, c, level, x, y, t, o = {}) {
  const full = o.maxW ?? barW(level);
  const w = full * (o.fill ?? 1);
  const h = o.h ?? LAD.barH;
  const top = y - h / 2;
  const track = Math.max(full, 6);
  rr(ctx, x, top, track, h, h / 2);
  ctx.fillStyle = c.raised;
  ctx.fill();
  if (w > 2) {
    rr(ctx, x, top, w, h, h / 2);
    ctx.fillStyle = o.col ?? c.warning;
    ctx.fill();
    rr(ctx, x + 4, top + 3, Math.max(4, w - 8), 4, 2);
    ctx.fillStyle = lighten(o.col ?? c.warning, 0.55);
    ctx.fill();
  } else if (o.dim) {
    // An unbuilt step keeps its rung, so the ladder reads as seven rungs.
    ctx.beginPath();
    ctx.moveTo(x + 2, y);
    ctx.lineTo(x + track - 2, y);
    ctx.strokeStyle = alpha(c.stroke, 0.6);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (o.x) {
    const cx = x + track / 2, cy = y;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 5);
    ctx.lineTo(cx + 5, cy + 5);
    ctx.moveTo(cx + 5, cy - 5);
    ctx.lineTo(cx - 5, cy + 5);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  void t;
  return { w };
}

/** The heading of a panel, so the two numbers on screen are never confused. */
export function panelTitle(ctx, c, x, y, text) {
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

// -- Runs -------------------------------------------------------------------------------------------

/** Timings for a season: light in, then one hop per step. */
export const RUN = { lead: 0.85, hop: 0.58 };

/** How long a run over `steps` steps takes. */
export function runSeconds(steps) {
  return RUN.lead + steps * RUN.hop + 0.35;
}

/**
 * A season run. `run(steps)` starts it; `step(d)` advances and returns each step
 * index as its energy lands, so the scene can log the number and pop its chip.
 */
export class Season {
  constructor() { this.reset(); }

  reset() { this.t = 0; this.on = false; this.steps = 0; this.landed = -1; }

  run(steps) {
    this.reset();
    this.steps = steps;
    this.on = true;
  }

  /** The step whose bead is on the spine now, or -1 before the light is in. */
  get hop() {
    if (this.t < RUN.lead) return -1;
    return Math.floor((this.t - RUN.lead) / RUN.hop);
  }

  /** 0..1 along the current hop. */
  get u() {
    if (this.t < RUN.lead) return 0;
    return Math.max(0, Math.min(1, (this.t - RUN.lead - this.hop * RUN.hop) / RUN.hop));
  }

  /** The next step index to report, or null. Ends the run by itself. */
  step(d) {
    if (!this.on) return null;
    this.t += d;
    if (this.t >= runSeconds(this.steps)) { this.finish(); return null; }
    const i = this.hop;
    if (i < 0 || i >= this.steps) return null;
    if (i <= this.landed) return null;
    this.landed = i;
    return i;
  }

  get done() { return !this.on && this.t >= runSeconds(this.steps); }

  finish() { this.t = runSeconds(this.steps); this.on = false; this.landed = this.steps - 1; }
}
