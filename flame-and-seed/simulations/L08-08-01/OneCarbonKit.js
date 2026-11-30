/**
 * OneCarbonKit - the shared world of the One-carbon-atom family (L08-08-01):
 * a labelled carbon atom on a world map, the thirteen places it can be, the
 * two loops of the cycle, and the world with the return valve shut.
 * No scene class lives here. Re-exports StoryKit.
 *
 * Coordinates are the shared 680 x 520 design space. The map is a cross
 * section: sky above y 250, land from x 0 to 470, the sea from 470 to 680 with
 * its bed at 340, and the rock beneath both. Every place the atom can stand in
 * is a node in PLACES; the sixteen moves between them are MOVES.
 *
 * Model numbers (the scenes' own):
 *   time held, per move, from seconds to millions of years (MOVES[].hold)
 *   pre-industrial air, 280 ppm (the what-if starts here)
 *   the drain, first order, k = 0.03 per million years: air CO2 falls to 5% in
 *       100 million years; leaf sugar and the surface temperature follow it
 *       (15 C at 280 ppm, 2.5 C per halving colder below that)
 */
import {
  W, H, alpha, mix, darken, lighten, font, rr, ellipse, blob, sparkle, pill, leader,
  drawWall, drawSunbeam, mulberry32,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';

export * from '../shared/StoryKit.js';

// -- The map ---------------------------------------------------------------------

export const MAP = {
  GROUND: 250,        // the land surface, x 0 .. SEA_X
  SEA_X: 500,         // the coast
  SEABED: 350,        // the sea bed, x SEA_X .. W
  ROCK_TOP: 250,      // top of the rock under the land
};

/** The places the atom can stand in. smoke is the start and is not scored.
 *  lx/ly is where the place's own chip sits, so no chip lands on Kabir's face
 *  or under the two top cards. */
export const PLACES = {
  smoke:   { x: 60,  y: 200, lx: 60,  ly: 170, col: 'flame',  name: 'smoke' },
  air:     { x: 352, y: 64,  lx: 300, ly: 108, col: 's1',     name: 'air' },
  breath:  { x: 176, y: 146, lx: 140, ly: 136, col: 's1',     name: 'breath' },
  kabir:   { x: 130, y: 250, lx: 208, ly: 226, col: 's4',     name: 'Kabir' },
  leaf:    { x: 200, y: 165, lx: 268, ly: 158, col: 's3',     name: 'leaf' },
  sugar:   { x: 238, y: 190, lx: 286, ly: 196, col: 'broth',  name: 'sugar' },
  seed:    { x: 168, y: 300, lx: 120, ly: 344, col: 's2',     name: 'seed' },
  fern:    { x: 385, y: 205, lx: 350, ly: 186, col: 's3',     name: 'fern' },
  power:   { x: 305, y: 140, lx: 356, ly: 150, col: 's6',     name: 'power station' },
  sea:     { x: 560, y: 300, lx: 560, ly: 270, col: 's7',     name: 'sea' },
  shell:   { x: 640, y: 340, lx: 640, ly: 308, col: 's5',     name: 'shell' },
  rock:    { x: 530, y: 400, lx: 530, ly: 368, col: 'waste',  name: 'rock' },
  volcano: { x: 460, y: 206, lx: 508, ly: 214, col: 'flame',  name: 'volcano' },
  coal:    { x: 354, y: 428, lx: 420, ly: 392, col: 'waste',  name: 'coal' },
};

/** The place's own chip, dashed back to the node it names. */
export function drawPlaceLabel(ctx, c, id, o = {}) {
  const p = PLACES[id];
  if (!p) return;
  const pop = o.pop ?? 1;
  if (o.leader !== false) leader(ctx, p.lx, p.ly, p.x, p.y, alpha(c.label, 0.5));
  pill(ctx, c, p.name, p.lx, p.ly, { bg: o.bg ?? c.accent, size: 14, scale: pop });
}

/** The region tags, the map's own lettering. */
export const REGIONS = [
  { text: 'verandah', x: 78,  y: 276 },
  { text: 'garden',   x: 232, y: 292 },
  { text: 'town',     x: 318, y: 276 },
  { text: 'swamp',    x: 385, y: 276 },
  { text: 'rock beneath', x: 100, y: 380 },
];

/**
 * The moves, in the order the slide gives them: the slide walks the atom out
 * of the smoke, through both loops, and back to the air three times, so the
 * three moves that return are listed last. Every place is landed on by at
 * least one move, so the route has thirteen places to visit.
 *   to      the place the atom lands in
 *   mol     the molecule it is in on arrival
 *   book    the lesson tag from the slide
 *   hold    the time it is held there, from seconds to millions of years
 *   days    that time in days, for the running day counter
 *   bow     the arc's bend, in fractions of the span (negative dips down)
 */
export const MOVES = [
  { id: 'smoke-air', from: 'smoke', to: 'air',     mol: 'carbon dioxide', book: '',           hold: '3 days',          days: 3,          bow: 0.12 },
  { id: 'air-leaf',  from: 'air',   to: 'leaf',    mol: 'carbon dioxide', book: 'V.10',       hold: '1 second',        days: 0.001,      bow: 0 },
  { id: 'leaf-sugar', from: 'leaf',  to: 'sugar',   mol: 'glucose',        book: 'V.10',       hold: '6 hours',         days: 0.25,       bow: 0 },
  { id: 'sugar-seed', from: 'sugar', to: 'seed',    mol: 'starch',         book: 'IV.4',       hold: '1 day',           days: 1,          bow: -0.06 },
  { id: 'seed-kabir', from: 'seed',  to: 'kabir',   mol: 'starch',         book: 'V.4',        hold: '1 day',           days: 1,          bow: 0.08 },
  { id: 'kabir-breath', from: 'kabir', to: 'breath', mol: 'carbon dioxide', book: 'V.6 V.7',  hold: '1 day',         days: 1,          bow: 0.06 },
  { id: 'air-sea',   from: 'air',   to: 'sea',     mol: 'carbon dioxide', book: 'III.5',     hold: '100 years',       days: 36500,      bow: 0.1 },
  { id: 'sea-shell', from: 'sea',   to: 'shell',   mol: 'calcium carbonate', book: 'III.5',  hold: '2 years',        days: 730,        bow: -0.1 },
  { id: 'shell-rock', from: 'shell', to: 'rock',   mol: 'limestone',      book: 'III.5',     hold: '100 million years', days: 36500000000, bow: -0.08 },
  { id: 'rock-volcano', from: 'rock', to: 'volcano', mol: 'carbon dioxide', book: 'III.5',   hold: '10 million years', days: 3650000000, bow: -0.1 },
  { id: 'air-fern',  from: 'air',   to: 'fern',    mol: 'sugar in a fern', book: 'V.10',     hold: '50 years',        days: 18250,      bow: 0.08 },
  { id: 'fern-coal', from: 'fern',  to: 'coal',    mol: 'carbon in coal', book: 'IV.2',      hold: '300 million years', days: 109500000000, bow: -0.12 },
  { id: 'coal-power', from: 'coal', to: 'power',   mol: 'carbon dioxide', book: 'IV.2',      hold: '1 day',          days: 1,          bow: 0.12 },
  { id: 'breath-air', from: 'breath', to: 'air', mol: 'carbon dioxide', book: 'V.7 L06',   hold: '1 day',           days: 1,          bow: 0.1 },
  { id: 'volcano-air', from: 'volcano', to: 'air', mol: 'carbon dioxide', book: 'III.5',  hold: '1 day',           days: 1,          bow: 0.12 },
  { id: 'power-air', from: 'power', to: 'air',     mol: 'carbon dioxide', book: 'IV.2',      hold: '1 day',           days: 1,          bow: 0.12 },
];

/** The two loops the explain slide names. Index into MOVES. */
export const FAST_LOOP = [0, 1, 2, 3, 4, 5, 13];    // smoke to breath, then back to the air
export const SLOW_LOOP_A = [6, 7, 8, 9, 14];         // air, sea, shell, rock, volcano, air
export const SLOW_LOOP_B = [10, 11, 12, 15];        // air, fern, coal, power station, air
/** The thirteen places the route visits. Three moves end in the air, so the
 *  count is unique places, not moves. */
export const SCORED = [...new Set(MOVES.map((m) => m.to))];

/** The control point of a move's travel arc: the midpoint, bowed up (or down). */
export function arcCtrl(m) {
  const a = PLACES[m.from], b = PLACES[m.to];
  const span = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - span * m.bow };
}

export function quadPoint(a, ctrl, b, u) {
  const v = 1 - u;
  return {
    x: v * v * a.x + 2 * v * u * ctrl.x + u * u * b.x,
    y: v * v * a.y + 2 * v * u * ctrl.y + u * u * b.y,
  };
}

// -- The labelled atom -----------------------------------------------------------

/**
 * The one carbon atom: a bright ball with a face, a cushion, a highlight, a
 * halo that breathes, and a "1 C" tag on its lower left.
 * o: { r, face: 'happy' | 'sad' | 'x', glow, tag, alpha }
 */
export function drawMarkedAtom(ctx, c, x, y, t, o = {}) {
  const r = o.r ?? 15;
  const col = c.warning;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const g = 1 + 0.12 * Math.sin(t * 3);
  ctx.beginPath();
  ctx.arc(x, y, r * 1.7 * g, 0, Math.PI * 2);
  ctx.fillStyle = alpha(col, 0.18);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + r * 0.16, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.32, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  const face = o.face ?? 'happy';
  if (r >= 8) {
    const ink = darken(col, 0.8);
    for (const s of [-1, 1]) {
      if (face === 'x') {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 0.44, y - r * 0.22);
        ctx.lineTo(x + s * r * 0.14, y + r * 0.04);
        ctx.moveTo(x + s * r * 0.14, y - r * 0.22);
        ctx.lineTo(x + s * r * 0.44, y + r * 0.04);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else {
        ellipse(ctx, x + s * r * 0.3, y - r * 0.02, r * 0.11, r * 0.15);
        ctx.fillStyle = ink;
        ctx.fill();
      }
    }
    ctx.beginPath();
    if (face === 'happy') ctx.arc(x, y + r * 0.24, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (face === 'sad') ctx.arc(x, y + r * 0.5, r * 0.24, 1.15 * Math.PI, 1.85 * Math.PI);
    else ctx.arc(x, y + r * 0.26, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (o.glow !== false) sparkle(ctx, x + r * 1.15, y - r * 1.05, 4 + 1.5 * Math.sin(t * 5), lighten(col, 0.3));
  ctx.restore();
}

// -- The world, drawn once -------------------------------------------------------

/** The verandah: a wall, a post, a step and a diya with a live flame. */
export function drawVerandah(ctx, c, t, o = {}) {
  const wood = darken(c.wood, 0.42);
  // Wall slab behind Kabir.
  rr(ctx, 18, 150, 132, MAP.GROUND - 150, 8);
  ctx.fillStyle = darken(wood, 0.2);
  ctx.fill();
  rr(ctx, 18, 150, 132, MAP.GROUND - 154, 8);
  ctx.fillStyle = mix(wood, c.bgDeep, 0.25);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(28, 172 + i * 26);
    ctx.lineTo(140, 172 + i * 26);
    ctx.strokeStyle = alpha(darken(wood, 0.45), 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Roof lip and the post.
  rr(ctx, 8, 138, 156, 14, 7);
  ctx.fillStyle = darken(wood, 0.35);
  ctx.fill();
  rr(ctx, 8, 134, 156, 14, 7);
  ctx.fillStyle = wood;
  ctx.fill();
  rr(ctx, 142, 150, 12, MAP.GROUND - 154, 5);
  ctx.fillStyle = mix(wood, c.bgDeep, 0.4);
  ctx.fill();
  // Step.
  rr(ctx, 10, MAP.GROUND - 12, 168, 14, 6);
  ctx.fillStyle = darken(wood, 0.3);
  ctx.fill();
  // The diya: a small clay lamp.
  const live = o.diya !== false;
  ellipse(ctx, 60, MAP.GROUND - 16, 15, 7);
  ctx.fillStyle = darken(c.s6, 0.35);
  ctx.fill();
  ellipse(ctx, 60, MAP.GROUND - 20, 15, 7);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ellipse(ctx, 60, MAP.GROUND - 21, 9, 3.6);
  ctx.fillStyle = darken(c.s6, 0.2);
  ctx.fill();
  if (live) drawFlameLocal(ctx, c, 60, MAP.GROUND - 22, 0.85, t, o.face);
  // A little smoke curl above the wick.
  if (o.smoke !== false) {
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.5);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const u = (t * 0.35 + i / 2) % 1;
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.7;
      const by = MAP.GROUND - 34 - u * 26;
      ctx.beginPath();
      ctx.moveTo(60, by);
      ctx.quadraticCurveTo(66, by - 7, 60, by - 14);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawFlameLocal(ctx, c, x, y, s, t, face) {
  const f = 1 + 0.09 * Math.sin(t * 21) + 0.05 * Math.sin(t * 33);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s * f);
  ctx.beginPath();
  ctx.arc(0, -7, 13, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.flame, 0.18);
  ctx.fill();
  const tear = (w, h) => {
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.quadraticCurveTo(w, -h * 0.35, w * 0.8, -h * 0.1);
    ctx.arc(0, -h * 0.1, w * 0.8, 0, Math.PI);
    ctx.quadraticCurveTo(-w, -h * 0.35, 0, -h);
    ctx.closePath();
  };
  tear(8, 23);
  ctx.fillStyle = c.flame;
  ctx.fill();
  tear(4.5, 13);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.restore();
}

/** The garden: soil, a moong plant with three leaves, a seed in the soil. */
export function drawGarden(ctx, c, t, o = {}) {
  const leaf = mix(c.good, c.mold, 0.4);
  const live = o.plant ?? 1;          // 0..1, how green and how tall
  const col = live > 0.35 ? leaf : mix(leaf, c.waste, 1 - live * 0.7);
  // The moong seed, down in the topsoil.
  drawSeed(ctx, c, 168, 300, 1.5, t, { root: 0.5, ang: -0.3 });
  // Stem and three leaves.
  const top = 250 - 96 * live;
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(222, 250);
  ctx.quadraticCurveTo(216, (250 + top) / 2, 222, top);
  ctx.stroke();
  // Sugar beads on the leaf: one for each fifth of what the leaf still makes.
  const beads = Math.round((o.sugar ?? 1) * 5);
  for (let i = 0; i < beads; i++) {
    const a = -0.9 + i * 0.42;
    const bx = 238 + Math.cos(a) * 16, by = 190 + Math.sin(a) * 12;
    ctx.beginPath();
    ctx.arc(bx, by + 2, 5, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.broth, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.broth;
    ctx.fill();
    ellipse(ctx, bx - 1.6, by - 1.8, 1.8, 1.1, -0.5);
    ctx.fillStyle = lighten(c.broth, 0.55);
    ctx.fill();
  }
  const leaves = [[200, 165, -0.5], [238, 190, 0.45], [212, 214, -0.35]];
  for (const [lx, ly, rot] of leaves) {
    const ly2 = 250 + (ly - 250) * (0.55 + 0.45 * live);
    ellipse(ctx, lx, ly2 + 3, 19, 10, rot);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ellipse(ctx, lx, ly2, 19, 10, rot);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(lx - 16, ly2 + 5 * rot);
    ctx.lineTo(lx + 16, ly2 - 5 * rot);
    ctx.strokeStyle = alpha(darken(col, 0.35), 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** A sugar tag hanging off the plant: the glucose the leaf made. */
export function drawSugarTag(ctx, c, x, y, t) {
  const col = c.broth;
  ctx.beginPath();
  ctx.moveTo(x, y - 26);
  ctx.lineTo(x, y - 12);
  ctx.strokeStyle = alpha(darken(col, 0.2), 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, x - 36, y - 10, 72, 20, 8);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  rr(ctx, x - 35, y - 13, 70, 20, 7);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C6H12O6', x, y - 3);
}

/** The swamp: a pool, mud, and a fern whose fronds droop when the air is thin. */
export function drawSwamp(ctx, c, t, o = {}) {
  const live = o.fern ?? 1;
  const col = live > 0.4 ? mix(c.good, c.mold, 0.25) : mix(c.good, c.waste, 1 - live * 0.6);
  ellipse(ctx, 385, MAP.GROUND + 5, 52, 11);
  ctx.fillStyle = mix(c.water, c.bgDeep, 0.45);
  ctx.fill();
  ellipse(ctx, 385, MAP.GROUND + 2, 45, 7);
  ctx.fillStyle = mix(c.water, c.bgDeep, 0.2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.34;
    const L = (40 + 10 * live) * (1 + 0.05 * Math.sin(t * 1.4 + i));
    const ex = 385 + Math.cos(a) * L, ey = MAP.GROUND - Math.sin(a) * L;
    ctx.beginPath();
    ctx.moveTo(385, MAP.GROUND - 2);
    ctx.quadraticCurveTo(385 + Math.cos(a) * L * 0.5 + (1 - live) * 14, MAP.GROUND - Math.sin(a) * L * 0.6, ex, ey);
    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (let k = 1; k <= 3; k++) {
      const u = k / 4;
      const px = 385 + (ex - 385) * u + (1 - live) * 14 * u * (1 - u) * 4;
      const py = MAP.GROUND - 2 + (ey - MAP.GROUND + 2) * u;
      ellipse(ctx, px, py, 7, 3, a);
      ctx.fillStyle = k % 2 ? darken(col, 0.22) : col;
      ctx.fill();
    }
  }
}

/** The town: two houses and a power station with a chimney that puffs. */
export function drawTown(ctx, c, t, o = {}) {
  const roof = darken(c.s6, 0.3);
  for (const [hx, hw, hh] of [[282, 34, 40], [348, 30, 32]]) {
    rr(ctx, hx - hw / 2, MAP.GROUND - hh, hw, hh, 5);
    ctx.fillStyle = mix(c.broth, c.bgDeep, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - hw / 2 - 5, MAP.GROUND - hh);
    ctx.lineTo(hx, MAP.GROUND - hh - 20);
    ctx.lineTo(hx + hw / 2 + 5, MAP.GROUND - hh);
    ctx.closePath();
    ctx.fillStyle = roof;
    ctx.fill();
    rr(ctx, hx - 6, MAP.GROUND - 18, 12, 18, 3);
    ctx.fillStyle = alpha(c.warning, 0.85);
    ctx.fill();
  }
  // Chimney.
  rr(ctx, 302, 158, 14, MAP.GROUND - 158, 4);
  ctx.fillStyle = darken(c.waste, 0.3);
  ctx.fill();
  rr(ctx, 300, 158, 14, MAP.GROUND - 162, 4);
  ctx.fillStyle = mix(c.waste, c.bgDeep, 0.05);
  ctx.fill();
  rr(ctx, 295, 150, 20, 10, 4);
  ctx.fillStyle = darken(c.waste, 0.3);
  ctx.fill();
  rr(ctx, 295, 146, 20, 10, 4);
  ctx.fillStyle = mix(c.waste, c.bgDeep, 0.25);
  ctx.fill();
  if (o.firing !== false) drawFlameLocal(ctx, c, 305, 146, 0.6, t);
  // Puffing smoke.
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.4 + i / 3) % 1;
    const bx = 305 - 16 - u * 40, by = 140 - u * 40;
    ctx.globalAlpha = Math.sin(u * Math.PI) * 0.55;
    ctx.beginPath();
    ctx.arc(bx, by, 7 + u * 9, 0, Math.PI * 2);
    ctx.fillStyle = c.labelMuted;
    ctx.fill();
  }
  ctx.restore();
}

/** The sea, the bed, and the rock beneath both. */
export function drawSea(ctx, c, t, o = {}) {
  const top = MAP.GROUND;
  // Water body: bright at the top, deeper and darker at the bed.
  ctx.save();
  rr(ctx, MAP.SEA_X, top, W - MAP.SEA_X, MAP.SEABED - top + 6, 10);
  ctx.fillStyle = darken(c.water, 0.5);
  ctx.fill();
  rr(ctx, MAP.SEA_X, top, W - MAP.SEA_X, MAP.SEABED - top + 2, 10);
  ctx.fillStyle = mix(c.water, c.bgDeep, 0.1);
  ctx.fill();
  ctx.fillStyle = darken(c.water, 0.24);
  ctx.fillRect(MAP.SEA_X + 6, top + 44, W - MAP.SEA_X - 12, MAP.SEABED - top - 46);
  ctx.fillStyle = darken(c.water, 0.44);
  ctx.fillRect(MAP.SEA_X + 6, top + 76, W - MAP.SEA_X - 12, MAP.SEABED - top - 78);
  ctx.restore();
  // Surface: three slow bands.
  ctx.strokeStyle = alpha(lighten(c.water, 0.4), 0.55);
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    for (let x = MAP.SEA_X; x <= W; x += 16) {
      const y = top + 4 + i * 9 + Math.sin((x + t * (18 + i * 7)) / 34) * 2;
      if (x === MAP.SEA_X) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // The rock beneath the sea.
  drawRockBand(ctx, c, 0, MAP.SEABED - 4, W, H);
  // A limestone block in it, with a fossil spiral pressed into it.
  rr(ctx, 498, 390, 64, 38, 9);
  ctx.fillStyle = darken(c.s5, 0.3);
  ctx.fill();
  rr(ctx, 498, 386, 64, 38, 9);
  ctx.fillStyle = mix(c.s5, c.bgDeep, 0.3);
  ctx.fill();
  ctx.beginPath();
  for (let k = 0; k < 24; k++) {
    const a = k * 0.55, r = 2 + k * 0.6;
    const px = 522 + Math.cos(a) * r, py = 406 + Math.sin(a) * r * 0.8;
    if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = alpha(darken(c.s5, 0.5), 0.9);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  // A shellfish on the bed.
  drawShellfish(ctx, c, 640, 342, t, o.shell ?? 1);
  // Seaweed, so the bed is not bare.
  for (const [sx, sd] of [[520, 0], [590, 1], [664, 0]]) {
    ctx.save();
    ctx.strokeStyle = mix(c.mold, c.bgDeep, 0.35);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(sx + k * 5, MAP.SEABED);
      const h = 18 + 8 * Math.sin(t * 1.1 + sx + k + sd);
      ctx.quadraticCurveTo(sx + k * 5 + (k - 1) * 7, MAP.SEABED - h / 2, sx + k * 5 + (k - 1) * 10, MAP.SEABED - h);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawShellfish(ctx, c, x, y, t, live) {
  const col = live > 0.4 ? mix(c.s5, c.labelMuted, 0.3) : mix(c.s5, c.waste, 0.6);
  ctx.save();
  ctx.translate(x, y);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.scale(s, 1);
    blob(ctx, 15, 0, 19, 13, 6, 0.06, t * 1.5);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    blob(ctx, 15, -3, 19, 13, 6, 0.06, t * 1.5);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }
  ellipse(ctx, 0, -2, 5, 7);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ellipse(ctx, 0, -4, 5, 7);
  ctx.fillStyle = lighten(col, 0.25);
  ctx.fill();
  if (live > 0.4) {
    for (const s of [-1, 1]) {
      ellipse(ctx, s * 2, -6, 1.6, 2.2);
      ctx.fillStyle = darken(col, 0.7);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The rock under the land, with the coal seam and the volcano cone in it. */
export function drawRock(ctx, c, t, o = {}) {
  drawRockBand(ctx, c, 0, MAP.ROCK_TOP, MAP.SEA_X, H);
  // Topsoil: the brown layer the seeds and roots sit in.
  ctx.save();
  const soil = (dy, col) => {
    ctx.beginPath();
    ctx.moveTo(0, MAP.ROCK_TOP + 66 + dy);
    for (let x = 0; x <= MAP.SEA_X; x += 24) ctx.lineTo(x, MAP.ROCK_TOP + 6 + dy + Math.sin(x / 70) * 4);
    ctx.lineTo(MAP.SEA_X, MAP.ROCK_TOP + 66 + dy);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  soil(4, darken(mix(c.waste, c.flame, 0.5), 0.45));
  soil(0, darken(mix(c.waste, c.flame, 0.5), 0.18));
  ctx.restore();
  drawFossils(ctx, c, 120, 380, 3);
  drawFossils(ctx, c, 232, 348, 2);
  drawFossils(ctx, c, 56, 428, 2);
  // The mine shaft: a narrow cut from the swamp down to the coal.
  ctx.save();
  rr(ctx, 347, MAP.GROUND - 6, 9, 172, 4);
  ctx.fillStyle = darken(c.bgDeep, 0.2);
  ctx.fill();
  rr(ctx, 348, MAP.GROUND - 2, 7, 168, 3);
  ctx.fillStyle = darken(c.waste, 0.4);
  ctx.fill();
  // A little head frame over the mouth of the shaft.
  ctx.beginPath();
  ctx.moveTo(334, MAP.GROUND + 4);
  ctx.lineTo(352, MAP.GROUND - 18);
  ctx.lineTo(370, MAP.GROUND + 4);
  ctx.closePath();
  ctx.fillStyle = mix(c.wood, c.bgDeep, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(330, MAP.GROUND + 6);
  ctx.lineTo(374, MAP.GROUND + 6);
  ctx.strokeStyle = darken(c.wood, 0.4);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  // The coal seam: a black band with a wavy top and bottom.
  const live = o.coal ?? 1;
  if (live > 0.3) {
    ctx.save();
    const band = (dy, col) => {
      ctx.beginPath();
      ctx.moveTo(300, 416 + dy);
      for (let x = 300; x <= 432; x += 22) ctx.lineTo(x, 412 + dy + Math.sin(x / 33) * 3);
      ctx.lineTo(432, 442 + dy);
      for (let x = 432; x >= 300; x -= 22) ctx.lineTo(x, 438 + dy + Math.sin(x / 29) * 3);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    };
    band(4, darken(c.bgDeep, 0.3));
    band(0, mix(c.bgDeep, c.waste, 0.3 * live));
    for (let i = 0; i < 5; i++) {
      const lx = 314 + i * 27, ly = 420 + (i % 2) * 12;
      ctx.beginPath();
      ctx.arc(lx, ly, 7, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.bgDeep, 0.5);
      ctx.fill();
      ellipse(ctx, lx - 2, ly - 2, 2.4, 1.6, -0.4);
      ctx.fillStyle = alpha(c.labelMuted, 0.4);
      ctx.fill();
    }
    ctx.restore();
  }
  drawVolcano(ctx, c, t, o.valve !== false);
}

/** A volcano that breaks the surface: cone, vent, plume or a shut plate. */
export function drawVolcano(ctx, c, t, open) {
  const rock = mix(c.waste, c.bgDeep, 0.08);
  ctx.beginPath();
  ctx.moveTo(404, 408);
  ctx.lineTo(460, 208);
  ctx.lineTo(516, 408);
  ctx.closePath();
  ctx.fillStyle = darken(rock, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(413, 402);
  ctx.lineTo(460, 214);
  ctx.lineTo(507, 402);
  ctx.closePath();
  ctx.fillStyle = rock;
  ctx.fill();
  // A lit left flank and a shaded right flank, so the cone has a shape.
  ctx.beginPath();
  ctx.moveTo(460, 214);
  ctx.lineTo(430, 402);
  ctx.lineTo(444, 402);
  ctx.closePath();
  ctx.fillStyle = alpha(lighten(rock, 0.3), 0.6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(460, 214);
  ctx.lineTo(492, 402);
  ctx.lineTo(478, 402);
  ctx.closePath();
  ctx.fillStyle = alpha(darken(rock, 0.5), 0.7);
  ctx.fill();
  // Lava at the vent.
  ellipse(ctx, 460, 210, 16, 6);
  ctx.fillStyle = darken(c.flame, 0.5);
  ctx.fill();
  ellipse(ctx, 460, 208, 16, 6);
  ctx.fillStyle = open ? c.flame : mix(c.waste, c.bgDeep, 0.1);
  ctx.fill();
  if (open) {
    drawFlameLocal(ctx, c, 460, 206, 0.5, t);
    // Carbon dioxide out of the vent, up and away into the air.
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const u = (t * 0.5 + i / 7) % 1;
      const bx = 460 + Math.sin(u * 6 + i) * 14 + u * 26;
      const by = 204 - u * 130;
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.7;
      ctx.beginPath();
      ctx.arc(bx, by, 4 + u * 4, 0, Math.PI * 2);
      ctx.fillStyle = c.accent;
      ctx.fill();
    }
    ctx.restore();
  } else {
    // A shut valve: a plate across the vent and a cross on it.
    rr(ctx, 442, 190, 36, 15, 7);
    ctx.fillStyle = darken(c.stroke, 0.3);
    ctx.fill();
    rr(ctx, 442, 186, 36, 15, 7);
    ctx.fillStyle = mix(c.stroke, c.bgDeep, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(451, 191); ctx.lineTo(469, 197);
    ctx.moveTo(469, 191); ctx.lineTo(451, 197);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** Spiral shells pressed into the strata, so the rock is not a grey slab. */
function drawFossils(ctx, c, x, y, n) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const fx = x + i * 34, fy = y + (i % 2) * 16;
    ctx.beginPath();
    for (let k = 0; k < 26; k++) {
      const a = k * 0.55;
      const r = 2 + k * 0.62;
      const px = fx + Math.cos(a) * r, py = fy + Math.sin(a) * r * 0.82;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = alpha(darken(c.bgDeep, 0.3), 0.75);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawRockBand(ctx, c, x0, y0, x1, y1) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, x1 - x0, y1 - y0);
  ctx.clip();
  rr(ctx, x0 - 10, y0 + 3, x1 - x0 + 20, y1 - y0, 9);
  ctx.fillStyle = darken(mix(c.bgSurface, c.waste, 0.45), 0.45);
  ctx.fill();
  rr(ctx, x0 - 10, y0, x1 - x0 + 20, y1 - y0, 9);
  ctx.fillStyle = mix(c.bgSurface, c.waste, 0.45);
  ctx.fill();
  // Four strata, each darker than the one above, then the bedding planes.
  const base = mix(c.bgSurface, c.waste, 0.45);
  for (let i = 0; i < 4; i++) {
    const y0b = y0 + ((y1 - y0) * i) / 4;
    const y1b = y0 + ((y1 - y0) * (i + 1)) / 4;
    ctx.fillStyle = darken(base, 0.05 + i * 0.07);
    ctx.fillRect(x0, y0b + 6, x1 - x0, y1b - y0b - 6);
  }
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const y = y0 + 14 + i * ((y1 - y0 - 20) / 7);
    ctx.moveTo(x0, y);
    for (let x = x0; x <= x1; x += 40) ctx.lineTo(x, y + Math.sin((x + i * 40) / 90) * 3);
  }
  ctx.strokeStyle = alpha(darken(c.bgDeep, 0.25), 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** The sky: a sun, a warm gradient light, and the carbon dioxide dots. */
export function drawSky(ctx, c, t, o = {}) {
  drawWall(ctx, c);
  drawSunbeam(ctx, c, 120, 190, 60, 150, 40, 250, 0.8);
  ctx.beginPath();
  ctx.arc(148, 74, 26, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.warning, 0.22);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(148, 74, 17, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.15;
    ctx.beginPath();
    ctx.moveTo(148 + Math.cos(a) * 21, 74 + Math.sin(a) * 21);
    ctx.lineTo(148 + Math.cos(a) * 29, 74 + Math.sin(a) * 29);
    ctx.strokeStyle = alpha(c.warning, 0.7);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  skyCO2(ctx, c, t, o.co2 ?? 1);
  // Three carbon dioxide molecules drifting in the air, so the sky is not a void.
  for (const [mx, my, ph] of [[240, 76, 0], [400, 96, 2.1], [614, 230, 4.2]]) {
    const dx = Math.sin(t * 0.4 + ph) * 5, dy = Math.cos(t * 0.33 + ph) * 3;
    ctx.save();
    ctx.globalAlpha = 0.55 * (o.co2 ?? 1);
    drawMolIcon(ctx, c, 'co2', mx + dx, my + dy, 0.85);
    ctx.restore();
  }
  // Clouds, so the sky is not a void.
  for (const [cx, cy, k] of [[470, 58, 1], [232, 40, 0.7], [596, 128, 0.6]]) {
    cloud(ctx, c, cx, cy, k);
  }
}

function cloud(ctx, c, x, y, k) {
  ctx.save();
  for (const [dx, dy, r] of [[-16, 4, 15], [2, -4, 19], [18, 4, 14]]) {
    ctx.beginPath();
    ctx.arc(x + dx * k, y + dy * k, r * k, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.3);
    ctx.fill();
  }
  ctx.restore();
}

// -- The molecules the atom wears ------------------------------------------------

/**
 * Small ball-and-stick pictures of the four molecules the slide names. Each is
 * drawn around (x, y) at scale s, with no text, so a caller may scale it.
 * o: { mark: true } draws the tracked carbon in the bright atom colour.
 */
export function drawMolIcon(ctx, c, kind, x, y, s = 1, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (kind === 'co2') co2(ctx, c, o);
  else if (kind === 'glucose') glucose(ctx, c, o);
  else if (kind === 'starch') starch(ctx, c, o);
  else if (kind === 'lime') lime(ctx, c, o);
  else coalLump(ctx, c, o);
  ctx.restore();
}

const T = Math.PI * 2;

function ball(ctx, c, x, y, r, col, mark) {
  ctx.beginPath();
  ctx.arc(x, y + r * 0.22, r, 0, T);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, T);
  ctx.fillStyle = mark ? c.warning : col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.38, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}

function stick(ctx, c, x1, y1, x2, y2, n = 1) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
  for (let k = 0; k < n; k++) {
    const off = (k - (n - 1) / 2) * 5;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * off, y1 + ny * off);
    ctx.lineTo(x2 + nx * off, y2 + ny * off);
    ctx.strokeStyle = darken(c.label, 0.12);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

const CARBON = (c) => mix(c.waste, c.labelMuted, 0.2);
const OXYGEN = (c) => c.s6;
const H_PALE = (c) => lighten(c.labelMuted, 0.55);

function co2(ctx, c, o) {
  const col = CARBON(c);
  stick(ctx, c, -13, 0, 13, 0, 2);
  ball(ctx, c, -15, 0, 6.5, OXYGEN(c), false);
  ball(ctx, c, 0, 0, 7.5, col, o.mark);
  ball(ctx, c, 15, 0, 6.5, OXYGEN(c), false);
}

function glucose(ctx, c, o) {
  // The pyranose ring: five carbons and one ring oxygen, with OH stubs.
  const col = CARBON(c);
  const R = 17;
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i / 6) * T;
    pts.push([Math.cos(a) * R, Math.sin(a) * R]);
  }
  for (let i = 0; i < 6; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % 6];
    stick(ctx, c, x1, y1, x2, y2);
  }
  for (let i = 0; i < 6; i++) {
    const isO = i === 0;
    ball(ctx, c, pts[i][0], pts[i][1], isO ? 6 : 6.2, isO ? OXYGEN(c) : col, !isO && i === 3 && o.mark);
  }
  for (const i of [1, 2, 4, 5]) {
    const [px, py] = pts[i];
    const a = Math.atan2(py, px);
    const hx = px + Math.cos(a) * 12, hy = py + Math.sin(a) * 12;
    stick(ctx, c, px, py, hx, hy);
    ball(ctx, c, hx, hy, 4, H_PALE(c), false);
  }
}

function starch(ctx, c, o) {
  // Amylose: a chain of glucoses in a coil, drawn as a straight run of rings.
  const col = CARBON(c);
  for (let u = 0; u < 3; u++) {
    const cx = -30 + u * 30;
    const cy = (u % 2 ? 4 : -4);
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i / 6) * T;
      const px = cx + Math.cos(a) * 11, py = cy + Math.sin(a) * 11;
      const b = (i + 1) % 6;
      stick(ctx, c, px, py, cx + Math.cos(-Math.PI / 2 + (b / 6) * T) * 11, cy + Math.sin(-Math.PI / 2 + (b / 6) * T) * 11);
    }
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i / 6) * T;
      const isO = i === 0;
      ball(ctx, c, cx + Math.cos(a) * 11, cy + Math.sin(a) * 11, 4.6, isO ? OXYGEN(c) : col, !isO && u === 1 && i === 3 && o.mark);
    }
  }
}

function lime(ctx, c, o) {
  // Calcium carbonate: a carbonate triangle under a calcium ion.
  const col = CARBON(c);
  const P = [[0, 6], [-12, -6], [12, -6]];
  stick(ctx, c, P[0][0], P[0][1], P[1][0], P[1][1], 1.2);
  stick(ctx, c, P[1][0], P[1][1], P[2][0], P[2][1], 1.2);
  stick(ctx, c, P[2][0], P[2][1], P[0][0], P[0][1], 1.2);
  P.forEach(([x, y], i) => ball(ctx, c, x, y, 5.6, OXYGEN(c), false));
  ball(ctx, c, 0, -2, 6.2, col, o.mark);
  ball(ctx, c, 0, -22, 7, c.s5, false);
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, 9);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Ca', 0, -21);
}

function coalLump(ctx, c, o) {
  const rnd = mulberry32(7);
  const col = mix(c.bgDeep, c.waste, 0.3);
  blob(ctx, 0, 3, 24, 15, 7, 0.12, 0);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, 0, 0, 24, 15, 7, 0.12, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -8, -6, 8, 4, -0.3);
  ctx.fillStyle = alpha(lighten(col, 0.4), 0.7);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const x = -14 + i * 9 + rnd() * 4, y = -2 + rnd() * 8;
    ball(ctx, c, x, y, 3.6, darken(col, 0.45), o.mark && i === 1);
  }
}

/** Which picture a molecule name wears. */
export function molKind(name) {
  const n = String(name);
  if (n === 'glucose' || n === 'sugar in a fern') return 'glucose';
  if (n === 'starch') return 'starch';
  if (n === 'calcium carbonate' || n === 'limestone') return 'lime';
  if (n === 'carbon in coal') return 'coal';
  return 'co2';
}

// -- The whole map, painted once per frame ---------------------------------------

/**
 * The world, with a life value 0..1 for how green everything still is and a
 * `valve` flag for the volcano. Nodes the atom has visited get a tick.
 * o: { t, life, valve, visited, focus, co2 }
 */
export function drawWorld(ctx, c, o = {}) {
  const t = o.t ?? 0;
  const life = o.life ?? 1;
  drawSky(ctx, c, t, { co2: o.co2 ?? life });
  // Land surface strip.
  rr(ctx, 0, MAP.GROUND - 6, MAP.SEA_X + 6, 16, 8);
  ctx.fillStyle = darken(c.mold, 0.5);
  ctx.fill();
  rr(ctx, 0, MAP.GROUND - 8, MAP.SEA_X + 6, 14, 7);
  ctx.fillStyle = life > 0.4 ? mix(c.mold, c.warning, 0.3) : mix(c.mold, c.waste, 1 - life * 0.7);
  ctx.fill();
  drawRock(ctx, c, t, { valve: o.valve, coal: o.coal, fern: life });
  drawSea(ctx, c, t, { shell: life });
  drawTown(ctx, c, t, { firing: o.valve !== false || life > 0.5 });
  drawSwamp(ctx, c, t, { fern: life });
  drawGarden(ctx, c, t, { plant: life, sugar: o.sugar ?? life });
  drawVerandah(ctx, c, t, { diya: life > 0.45 });
  // Kabir sits on the verandah, so he goes over it.
  drawKabir(ctx, c, PLACES.kabir.x, PLACES.kabir.y, 0.82, life > 0.5 ? 'proud' : 'think', t);
  for (const r of REGIONS) pill(ctx, c, r.text, r.x, r.y, { bg: c.labelMuted, size: 14 });
  if (o.visited) for (const p of o.visited) drawVisitTick(ctx, c, p, t);
  if (o.focus) {
    const p = PLACES[o.focus];
    if (p) {
      const k = 1 + 0.14 * Math.sin(t * 5);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26 * k, 0, T);
      ctx.strokeStyle = alpha(c.accent, 0.9);
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

/** A tick on a place the atom has stood in. */
export function drawVisitTick(ctx, c, id, t) {
  const p = PLACES[id];
  if (!p) return;
  const x = p.x + 17, y = p.y - 17;
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, T);
  ctx.fillStyle = c.good;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 4, y);
  ctx.lineTo(x - 1, y + 3.4);
  ctx.lineTo(x + 4.4, y - 3.4);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The dashed route of a move, with the atom riding it at u. */
export function drawRoute(ctx, c, move, u, o = {}) {
  const a = PLACES[move.from], b = PLACES[move.to], ctrl = arcCtrl(move);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
  ctx.strokeStyle = alpha(o.col ?? c.accent, 0.5);
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
  // A bright head on the part already travelled.
  if (u > 0.01 && u < 0.99) {
    const p = quadPoint(a, ctrl, b, u);
    const q = quadPoint(a, ctrl, b, Math.max(0, u - 0.16));
    ctx.beginPath();
    ctx.moveTo(q.x, q.y);
    ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = o.col ?? c.accent;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
  return quadPoint(a, ctrl, b, u);
}

// -- Model: the observe journey ----------------------------------------------------

export const MOVE_S = 1.4;

/** The learner walks one carbon atom through the thirteen places. */
export class Journey {
  constructor() { this.reset(); }

  reset() {
    this.at = 'smoke';
    this.move = -1;
    this.u = 0;
    this.done = false;
    this.visited = new Set();
    this.arriveAge = 0;
    this.arrivedMove = -1;
  }

  pick(i) {
    if (i == null || i < 0 || i >= MOVES.length) return false;
    if (this.busy) return false;
    this.move = i;
    this.at = MOVES[i].from;
    this.u = 0;
    this.done = false;
    return true;
  }

  get busy() { return this.move >= 0 && !this.done; }
  get current() { return this.move >= 0 ? MOVES[this.move] : null; }

  /** Advances one step; returns 'arrive' on the frame the atom lands. */
  step(d) {
    if (!this.busy) return null;
    this.u += d / MOVE_S;
    if (this.u < 1) return null;
    this.u = 1;
    this.at = this.current.to;
    this.visited.add(this.current.to);
    this.arrivedMove = this.move;
    this.arriveAge = 0;
    this.done = true;
    return 'arrive';
  }

  /** The place a tap lands on, as a move index, or -1. A move the atom can
   *  actually take from where it stands wins over a nearer node it cannot. */
  hit(p) {
    let best = -1, bd = 34, here = -1, hd = 34;
    MOVES.forEach((m, i) => {
      const q = PLACES[m.to];
      const dd = Math.hypot(q.x - p.x, q.y - p.y);
      if (dd < bd) { bd = dd; best = i; }
      if (m.from === this.at && dd < hd) { hd = dd; here = i; }
    });
    return here >= 0 ? here : best;
  }

  get score() { return SCORED.filter((p) => this.visited.has(p)).length; }

  draw(ctx, c, t) {
    if (this.move < 0) {
      const q = PLACES[this.at];
      drawMarkedAtom(ctx, c, q.x, q.y, t, { r: 15 });
      return;
    }
    const m = this.current;
    if (!this.done) {
      const p = drawRoute(ctx, c, m, this.u);
      drawMarkedAtom(ctx, c, p.x, p.y, t, { r: 15 });
    } else {
      drawRoute(ctx, c, m, 1, { col: c.good });
      const q = PLACES[m.to];
      const k = 1 + 0.16 * Math.max(0, 1 - this.arriveAge * 1.6);
      drawMarkedAtom(ctx, c, q.x, q.y, t, { r: 15 * Math.min(1.06, k) });
    }
  }
}

// -- Model: the two loops of the cycle ---------------------------------------------

/** One stop on one loop. from/to are place ids; book is the slide's own tag. */
function stop(from, to, mol, book, hold, bow) {
  return { from, to, mol, book, hold, bow };
}

export const CYCLE = {
  fast: {
    tag: 'IV.2 L04', name: 'fast loop', airBook: 'IV.2 L04',
    steps: [
      stop('air', 'leaf', 'carbon dioxide', 'V.10', '1 second', 0),
      stop('leaf', 'sugar', 'glucose', 'V.10', '6 hours', 0),
      stop('sugar', 'seed', 'starch', 'IV.4', '1 day', -0.06),
      stop('seed', 'kabir', 'starch', 'V.4', '1 day', 0.08),
      stop('kabir', 'breath', 'carbon dioxide', 'V.6 V.7', '1 day', 0.06),
      stop('breath', 'air', 'carbon dioxide', 'V.7 L06', '1 day', 0.1),
    ],
  },
  slowA: {
    tag: 'III.5', name: 'slow loop', airBook: 'III.5',
    steps: [
      stop('air', 'sea', 'carbon dioxide', 'III.5', '100 years', 0.1),
      stop('sea', 'shell', 'calcium carbonate', 'III.5', '2 years', -0.1),
      stop('shell', 'rock', 'limestone', 'III.5', '100 million years', -0.08),
      stop('rock', 'volcano', 'carbon dioxide', 'III.5', '10 million years', -0.1),
      stop('volcano', 'air', 'carbon dioxide', 'III.5', '1 day', 0.12),
    ],
  },
  slowB: {
    tag: 'IV.2', name: 'swamp and coal', airBook: 'IV.2',
    steps: [
      stop('air', 'fern', 'sugar in a fern', 'V.10', '50 years', 0.08),
      stop('fern', 'coal', 'carbon in coal', 'IV.2', '300 million years', -0.12),
      stop('coal', 'power', 'carbon dioxide', 'IV.2', '1 day', 0.12),
      stop('power', 'air', 'carbon dioxide', 'IV.2', '1 day', 0.1),
    ],
  },
};

/**
 * Runs the cycle stop by stop. `plan` is a list of loop keys; the pass repeats
 * until maxRounds, so busy() always ends.
 */
export class Cycle {
  constructor(plan = ['fast'], stepS = 1.1, maxRounds = 1) {
    this.plan = plan;
    this.stepS = stepS;
    this.maxRounds = maxRounds;
    this.reset();
  }

  reset() {
    this.order = [];
    for (const key of this.plan) {
      for (const s of CYCLE[key].steps) this.order.push({ ...s, loop: key });
    }
    this.i = -1;
    this.u = 0;
    this.rounds = 0;
    this.done = false;
    this.age = 0;
    this.trail = [];
    this._next();
  }

  _next() {
    this.i += 1;
    this.u = 0;
    if (this.i >= this.order.length) {
      this.rounds += 1;
      if (this.rounds >= this.maxRounds) { this.done = true; this.i = this.order.length - 1; this.u = 1; return; }
      this.i = 0;
      this.trail = [];
    }
  }

  get busy() { return !this.done; }
  get stop() { return this.order[this.i] ?? null; }
  get at() {
    const s = this.stop;
    if (!s) return 'air';
    return this.u >= 1 ? s.to : s.from;
  }

  /** Returns the name of the loop when a round closes, else null. */
  step(d) {
    this.age += d;
    if (this.done) return null;
    this.u += d / this.stepS;
    while (this.u >= 1 && !this.done) {
      const closing = this.i === this.order.length - 1;
      this.trail.push(this.stop.to);
      if (this.trail.length > 6) this.trail.shift();
      this._next();
      if (closing && !this.done) return 'round';
    }
    return null;
  }

  draw(ctx, c, t) {
    const s = this.stop;
    if (!s) return;
    const move = { from: s.from, to: s.to, bow: s.bow };
    const p = this.done || this.u >= 1 ? PLACES[s.to] : drawRoute(ctx, c, move, Math.min(1, this.u));
    const q = p && p.x != null && this.u < 1 ? p : PLACES[s.to];
    drawMarkedAtom(ctx, c, q.x, q.y, t, { r: 15 });
  }
}

// -- Model: the world with the return valve shut ------------------------------------

export const DRAIN = {
  PPM0: 280,        // pre-industrial air, parts per million
  K: 0.03,          // the drain rate, per million years (3 per 100 Myr = 5% left)
  YRS: 100e6,       // how long the run lasts
  RUN_S: 14,        // the same, in seconds
  T0: 15,           // sea surface temperature at PPM0, degrees C
  SENS: 2.5,        // degrees colder per halving
};

/** The what-if: turn the return valve off and run a hundred million years. */
export class Drain {
  constructor() { this.reset(true); }

  reset(valveOpen) {
    this.valve = valveOpen !== false;
    this.t = 0;
    this.done = false;
    this.ppm = DRAIN.PPM0;
    this.sugar = 1;
    this.temp = DRAIN.T0;
    this.year = 0;
    this._hold = 0;
    this.shown = { ppm: DRAIN.PPM0, sugar: 100, temp: DRAIN.T0, year: 0 };
  }

  get busy() { return this.t > 0 && !this.done; }
  get u() { return Math.min(1, this.t / DRAIN.RUN_S); }

  run() {
    if (this.done) return false;
    this.t = 0.0001;
    return true;
  }

  step(d) {
    if (this.t <= 0 || this.done) return null;
    this.t = Math.min(DRAIN.RUN_S, this.t + d);
    const Myr = DRAIN.YRS / 1e6;
    const u = Math.min(1, this.t / DRAIN.RUN_S);
    this.year = Math.round(u * DRAIN.YRS / 1e6) * 1e6;
    if (this.valve) {
      // Open: what the rock took is handed straight back.
      this.ppm = DRAIN.PPM0;
      this.sugar = 1;
      this.temp = DRAIN.T0;
    } else {
      this.ppm = DRAIN.PPM0 * Math.exp(-DRAIN.K * u * Myr);
      this.sugar = Math.max(0, this.ppm / DRAIN.PPM0);
      this.temp = DRAIN.T0 + DRAIN.SENS * Math.log2(Math.max(1e-6, this.sugar));
    }
    this._hold += d;
    if (this._hold >= 1) {            // hold the shown numbers, about once a second
      this._hold = 0;
      this.shown = {
        ppm: Math.round(this.ppm),
        sugar: Math.round(this.sugar * 100),
        temp: this.temp.toFixed(1),
        year: this.year,
      };
    }
    if (this.t >= DRAIN.RUN_S && !this.done) {
      this.done = true;
      this._hold = 0;
      this.shown = {                       // the final reading, not a second stale
        ppm: Math.round(this.ppm),
        sugar: Math.round(this.sugar * 100),
        temp: this.temp.toFixed(1),
        year: Math.round(DRAIN.YRS / 1e6) * 1e6,
      };
      return 'end';
    }
    return null;
  }

  get life() { return this.valve ? 1 : Math.max(0, Math.min(1, this.sugar)); }

  /** The big readings card: the air, the leaves, the sea surface. */
  drawReadings(ctx, c, o = {}) {
    const rows = [
      { label: 'air', text: `${this.shown.ppm} ppm`, col: this.shown.ppm < 120 ? c.bad : c.s1 },
      { label: 'leaves make', text: `${this.shown.sugar}% of before`, col: this.shown.sugar < 30 ? c.bad : c.good },
      { label: 'sea surface', text: `${this.shown.temp} C`, col: this.shown.temp < 8 ? c.warning : c.s2 },
    ];
    return benchCard(ctx, c, o.x ?? 16, o.y ?? 120, o.w ?? 236, rows, 'after ' + (this.shown.year >= 1e6 ? `${(this.shown.year / 1e6).toFixed(0)} million years` : `${this.shown.year} years`), o.fresh);
  }
}


// -- Cards ------------------------------------------------------------------------

export const READOUT = { x: 436, y: 16, w: 236, h: 166 };
export const SCORE = { x: 16, y: 16, w: 214, h: 96 };

/** The readouts the dial names: the atom, the molecule, the place, the time. */
export function drawReadCard(ctx, c, o = {}) {
  const b = READOUT;
  const rows = [
    { label: 'atom', text: '1 carbon', col: c.warning },
    { label: 'molecule', text: o.mol || 'none yet', col: o.mol ? c.label : c.labelMuted },
    { label: 'place', text: o.place || 'at the diya', col: c.label },
  ];
  benchCard(ctx, c, b.x, b.y, b.w, rows, null, o.fresh, b.h);
  // The time it is held, and the formula with the lesson it comes from.
  pill(ctx, c, o.hold ? `held ${o.hold}` : 'held -', b.x + b.w / 2, b.y + 116, { bg: o.hold ? c.warning : c.labelMuted, size: 14 });
  const kind = molKind(o.mol);
  const formula = kind === 'co2' ? 'CO2' : kind === 'glucose' ? 'C6H12O6' : kind === 'starch' ? 'C6H10O5' : kind === 'lime' ? 'CaCO3' : 'coal';
  pill(ctx, c, o.book ? `${formula} \u00b7 from ${o.book}` : formula, b.x + b.w / 2, b.y + 144, { bg: c.labelMuted, size: 14 });
}

/** The route score: places visited out of thirteen, with a pip for each. */
export function drawScoreCard(ctx, c, visited, o = {}) {
  const b = SCORE;
  benchCard(ctx, c, b.x, b.y, b.w, [], 'your route', o.fresh, b.h);
  const n = SCORED.length;
  const got = SCORED.filter((p) => visited.has(p)).length;
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 26, true);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${got}`, b.x + 14, b.y + 58);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 18);
  ctx.fillText(`/ ${n} places`, b.x + 36, b.y + 60);
  for (let i = 0; i < n; i++) {
    const p = SCORED[i];
    const px = b.x + 16 + i * 14.4, py = b.y + 80;
    const on = visited.has(p);
    ctx.beginPath();
    ctx.arc(px, py, on ? 5 : 3.6, 0, T);
    ctx.fillStyle = on ? c.good : alpha(c.labelMuted, 0.35);
    ctx.fill();
    if (on) {
      ctx.beginPath();
      ctx.moveTo(px - 2.4, py);
      ctx.lineTo(px - 0.6, py + 2);
      ctx.lineTo(px + 2.6, py - 2.2);
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  return got;
}

/** A panel with a 3px lift, a title and rows of { label, text, col }. */
export function benchCard(ctx, c, x, y, w, rows, title, fresh, hIn) {
  const h = hIn ?? 20 + rows.length * 28 + (title ? 22 : 0);
  rr(ctx, x - 1, y + 3, w + 2, h + 2, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = fresh ? mix(c.bgSurface, c.accent, 0.12) : c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  let yy = y + 20;
  if (title) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 12, yy);
    yy += 22;
  }
  rows.forEach((r, i) => {
    const ry = yy + i * 28;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.label, x + 12, ry);
    ctx.fillStyle = r.col ?? c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.fillText(r.text, x + w - 12, ry);
  });
  return h;
}

/** Carbon dioxide dots in the sky: their count is the air's carbon, 0..1. */
export function skyCO2(ctx, c, t, k) {
  const rnd = mulberry32(20260801);
  const n = Math.round(k * 46);
  for (let i = 0; i < n; i++) {
    const x = 14 + rnd() * (W - 28);
    const y = 108 + rnd() * 128;
    const ph = rnd() * 6.28;
    const drift = Math.sin(t * 0.7 + ph) * 3;
    ctx.beginPath();
    ctx.arc(x + drift, y, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s1, 0.75);
    ctx.fill();
  }
}
