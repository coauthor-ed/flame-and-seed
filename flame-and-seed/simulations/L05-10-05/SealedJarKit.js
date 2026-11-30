/**
 * SealedJarKit - the sealed jar of L05-10-04 and the Earth panel, for the
 * lesson "An Earth with no photosynthesis" (L05-10-05). One folder kit for both
 * scenes: the two small jars (a pot of plant, a garden snail, half a litre of
 * air, a cork, a lamp on a switch) and Ajji's cartoon globe with its two
 * readouts - the carbon in living things, counted as sugar, and the oxygen in
 * the air.
 * The numbers behind them: the jar's air is a tiny store next to the plant's,
 * the Earth's atmosphere is a vast one next to the living sugar. Not a scene:
 * no class export. Colours from StoryKit (closed palette).
 *
 * The models keep their accounts in grams so the books balance: burning one
 * gram of sugar costs 1.067 g of oxygen and makes the same of carbon dioxide.
 * Every readout is a fraction of its own starting store, so the two stores are
 * only ever compared by the clock, never by eye.
 */
import {
  alpha, mix, lighten, darken, font, rr, ellipse, blob, pill, stadium, mulberry32,
  drawSunbeam, drawFlame,
} from '../shared/StoryKit.js';
import { drawJar, jarBox, jarNeck, Air } from '../shared/LabKit.js';

// -- the jar's numbers --------------------------------------------------------
/** Half a litre of room air: 0.6 g of air, 21% of it oxygen. */
export const JAR_AIR_G = 0.60;
export const JAR_O2_G = 0.126;          // 0.6 g x 21%
export const JAR_CO2_G = 0.00024;       // 400 parts per million
export const PLANT_STORE_G = 0.20;      // sugar in the plant's store (its starch, stood in for)
export const LEAF_G = 0.12;             // leaf the snail can eat
export const O2_PER_G = 1.067;          // grams of O2 one gram of sugar burns with
export const DAY_S = 0.45;              // seconds of sim per jar day
export const SNAIL_O2 = 5.0;            // per cent oxygen below which the snail cannot go on

/** Grams per day. The same numbers run both jars; only the light and the carbon dioxide differ. */
export const RATE = {
  plantResp: 0.0050,    // the plant's own breathing: day and night, light or dark
  photoResp: 0.0060,    // extra store burnt in full light with nothing for RuBisCO to attach
  rebuild: 0.0012,      // store put back from the carbon dioxide the snail breathes, in light only
  snailResp: 0.0015,    // the snail's breathing
  snailEat: 0.0105,     // leaf eaten per day
};

// -- the Earth's numbers -----------------------------------------------------
// Both clocks run off one number: the world grows about 105 Gt of carbon a
// year, which is 262 Gt of sugar. Living biomass holds about 500 Gt of carbon,
// which is 1250 Gt of sugar. So the food is gone in 1250 / 262 years, and the
// air, at 1.067 g of oxygen to one gram of sugar, in 1190000 / (1.067 x 262).
export const EARTH_SUGAR_GT = 1250;
export const EARTH_O2_GT = 1190000;     // 23% of the mass of the air
export const EARTH_FOOD_YEARS = 5;      // what things eat is gone in the fifth year
export const EARTH_AIR_YEARS = 4300;    // 4250 years of breathing, to two figures
export const YEAR_FOOD = 0.875;         // years per second while the food lasts
export const YEAR_AIR = 875;            // years per second after it: a thousand times faster
export const CLOCK_JUMP = 1000;

/** The log-year axis both scenes draw. */
export function makeAxis(x0, x1, y) {
  return { x0, x1, y, from: 0.3, perDecade: (x1 - x0) / 4.523 };
}
export const AXIS = makeAxis(62, 618, 476);
export function yearX(year, ax = AXIS) {
  return ax.x0 + ax.perDecade * Math.log10(Math.max(year, ax.from) / ax.from);
}
export const YEAR_TICKS = [
  { year: 1, label: '1' }, { year: 10, label: '10' }, { year: 100, label: '100' },
  { year: 1000, label: '1000' }, { year: 10000, label: '10000' },
];

// -- the two worlds ----------------------------------------------------------
export const WORLDS = {
  dark: {
    id: 'dark',
    name: 'the dark jar',
    lamp: false,
    chip: 'lamp off',
  },
  noc02: {
    id: 'noc02',
    name: 'no CO2 jar',
    lamp: true,
    chip: 'no carbon dioxide',
  },
  earth: { id: 'earth', name: 'the Earth', lamp: true, chip: 'no green cells' },
};

// -- the lamp -----------------------------------------------------------------
/** Ajji's lamp on a switch. on: a warm bulb, a shade and a halo. */
export function drawLamp(ctx, c, x, y, on, t, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.translate(-x, -y);
  ctx.beginPath();
  ctx.moveTo(x - 34, y + 2);
  ctx.quadraticCurveTo(x - 30, y - 30, x, y - 32);
  ctx.quadraticCurveTo(x + 30, y - 30, x + 34, y + 2);
  ctx.closePath();
  ctx.fillStyle = darken(c.labelMuted, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 2);
  ctx.quadraticCurveTo(x - 27, y - 26, x, y - 28);
  ctx.quadraticCurveTo(x + 27, y - 26, x + 30, y - 2);
  ctx.closePath();
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.25);
  ctx.fill();
  const bulb = on ? c.warning : mix(c.labelMuted, c.bgSurface, 0.55);
  if (on) {
    ctx.beginPath();
    ctx.arc(x, y + 3, 17, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + 3, 8, 0, Math.PI * 2);
  ctx.fillStyle = darken(bulb, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + 2, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = bulb;
  ctx.fill();
  if (on) {
    ctx.beginPath();
    ctx.ellipse(x - 2, y, 3, 2, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.warning, 0.6);
    ctx.fill();
  }
  // the switch on its flex
  rr(ctx, x + 30, y + 4, 14, 22, 5);
  ctx.fillStyle = darken(mix(c.labelMuted, c.bgSurface, 0.3), 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 37, on ? y + 10 : y + 19, 4, 0, Math.PI * 2);
  ctx.fillStyle = on ? c.good : c.bad;
  ctx.fill();
  ctx.restore();
}

// -- the plant in its pot ----------------------------------------------------
const SOIL = (c) => darken(c.wood, 0.58);
const STEM = (c) => mix(c.s3, c.bgDeep, 0.18);

/**
 * The little potted plant. o: {
 *   leaves 0..1 how much leaf is left, store 0..1 how much sugar is left,
 *   light 0..1, dead bool, t seconds
 * }
 */
export function drawPlant(ctx, c, x, baseY, s, o = {}) {
  const leaves = o.leaves ?? 1;
  const store = o.store ?? 1;
  const t = o.t ?? 0;
  const dead = o.dead ?? store <= 0.001;
  // a yellowing leaf: green when the store is full, straw when it is spent
  const leafCol = dead
    ? mix(c.waste, c.bgDeep, 0.35)
    : mix(mix(c.s3, c.bgDeep, 0.1), c.s2, Math.max(0, 1 - store) * 0.9);
  const stemCol = dead ? darken(c.waste, 0.45) : STEM(c);
  // the pot
  const pw = 74 * s, ph = 46 * s;
  ctx.beginPath();
  ctx.moveTo(x - pw / 2 - 4 * s, baseY - ph);
  ctx.lineTo(x + pw / 2 + 4 * s, baseY - ph);
  ctx.lineTo(x + pw / 2 - 5 * s, baseY);
  ctx.quadraticCurveTo(x, baseY + 7 * s, x - pw / 2 + 5 * s, baseY);
  ctx.closePath();
  ctx.fillStyle = darken(mix(c.s6, c.bgDeep, 0.35), 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - pw / 2, baseY - ph - 5 * s);
  ctx.lineTo(x + pw / 2, baseY - ph - 5 * s);
  ctx.lineTo(x + pw / 2 - 5 * s, baseY - 1 * s);
  ctx.quadraticCurveTo(x, baseY + 4 * s, x - pw / 2 + 5 * s, baseY - 1 * s);
  ctx.closePath();
  ctx.fillStyle = mix(c.s6, c.bgDeep, 0.35);
  ctx.fill();
  // soil
  ellipse(ctx, x, baseY - ph - 3 * s, pw / 2 - 4 * s, 6 * s);
  ctx.fillStyle = SOIL(c);
  ctx.fill();
  // the stem, leaning a little more as the store runs down
  const lean = (1 - store) * 5 * s + Math.sin(t * 0.9) * 1.5 * s;
  const topY = baseY - ph - 52 * s * (0.72 + 0.28 * leaves);
  ctx.beginPath();
  ctx.moveTo(x, baseY - ph);
  ctx.quadraticCurveTo(x - lean * 0.4, (baseY - ph + topY) / 2, x - lean, topY);
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.strokeStyle = stemCol;
  ctx.stroke();
  ctx.lineWidth = 2;
  // the leaves: one fewer for every quarter eaten
  const n = Math.max(0, Math.min(4, Math.round(leaves * 4)));
  const spots = [[-1, 0.34, 1], [1, 0.52, -0.9], [-1, 0.72, 0.85], [1, 0.9, -0.8]];
  for (let i = 0; i < n; i++) {
    const [side, k, tilt] = spots[i];
    const u = 1 - Math.min(1, (1 - leaves) * 1.15);
    const lx = x - lean * k + side * 29 * s;
    const ly = baseY - ph - 52 * s * (0.72 + 0.28 * leaves) * k + 4 * s;
    const droop = dead ? 0.9 : (1 - store) * 0.55;
    const rot = side > 0 ? tilt + droop : tilt - droop;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 23 * s * u, 11.5 * s * u, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(leafCol, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -2.5 * s, 21 * s * u, 9.5 * s * u, 0, 0, Math.PI * 2);
    ctx.fillStyle = leafCol;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-17 * s * u, 0);
    ctx.lineTo(17 * s * u, 0);
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(leafCol, 0.4);
    ctx.stroke();
    ctx.restore();
  }
  return { x, top: topY };
}

// -- the snail ---------------------------------------------------------------
/** The garden snail. o: { dead, eating, facing 1|-1, t } */
export function drawSnail(ctx, c, x, y, s, o = {}) {
  const t = o.t ?? 0;
  const dead = o.dead ?? false;
  const facing = o.facing ?? 1;
  const body = dead ? mix(c.waste, c.bgSurface, 0.25) : mix(c.s4, c.bgDeep, 0.25);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * s, s);
  if (dead) ctx.rotate(0.5);
  // the foot
  stadium(ctx, -30, -12, 62, 16);
  ctx.fillStyle = darken(body, 0.3);
  ctx.fill();
  stadium(ctx, -30, -15, 62, 16);
  ctx.fillStyle = body;
  ctx.fill();
  // the head and its two eye stalks
  ctx.beginPath();
  ctx.arc(30, -12, 12, 0, Math.PI * 2);
  ctx.fillStyle = darken(body, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(30, -14, 12, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  for (const sy of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(32 + sy * 3, -24);
    ctx.quadraticCurveTo(38 + sy * 5, -36, 40 + sy * 6, -42);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = body;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(40 + sy * 6, -44, dead ? 3.4 : 4.6, 0, Math.PI * 2);
    ctx.fillStyle = lighten(body, 0.55);
    ctx.fill();
    if (!dead) {
      ctx.beginPath();
      ctx.arc(41 + sy * 6, -44, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = darken(body, 0.75);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(38 + sy * 6 - 3, -47);
      ctx.lineTo(38 + sy * 6 + 3, -41);
      ctx.moveTo(38 + sy * 6 + 3, -47);
      ctx.lineTo(38 + sy * 6 - 3, -41);
      ctx.lineWidth = 2;
      ctx.strokeStyle = darken(body, 0.6);
      ctx.stroke();
    }
  }
  // the mouth: chewing while it is eating, flat when it is done
  if (!dead) {
    const chew = o.eating ? (Math.sin(t * 9) > 0 ? 1 : 0.45) : 1;
    ctx.beginPath();
    ctx.arc(33, -8, 6 * chew, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(body, 0.65);
    ctx.stroke();
  }
  // the shell
  ctx.beginPath();
  ctx.arc(-4, -34, 27, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s2, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-4, -37, 25, 0, Math.PI * 2);
  ctx.fillStyle = dead ? mix(c.s2, c.waste, 0.55) : c.s2;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-16, -48, 8, 0, Math.PI * 2);
  ctx.fillStyle = lighten(dead ? mix(c.s2, c.waste, 0.55) : c.s2, 0.45);
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 2; i++) {
    const r = 17 - i * 8;
    ctx.arc(-4 + i * 3, -37 + i * 2, r, 0.4 * Math.PI, 1.9 * Math.PI);
    ctx.lineWidth = 3;
    ctx.strokeStyle = darken(c.s2, 0.25);
    ctx.stroke();
  }
  ctx.restore();
}

// -- the globe ---------------------------------------------------------------
/** Ajji's cartoon Earth. o: { green 0..1 (how much of it is still green), dead, t } */
export function drawGlobe(ctx, c, x, y, r, o = {}) {
  const t = o.t ?? 0;
  const green = o.green ?? 1;
  const dead = o.dead ?? green <= 0.02;
  const sea = c.water;
  const land = mix(mix(c.s3, c.bgDeep, 0.1), c.waste, 1 - green);
  ctx.beginPath();
  ctx.arc(x, y + 6, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(sea, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = sea;
  ctx.fill();
  const landings = [[-0.3, -0.3, 1.0, 0.7], [0.35, -0.1, 0.8, 0.95], [0.1, 0.45, 0.9, 0.6], [-0.5, 0.3, 0.6, 0.5]];
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r - 1, 0, Math.PI * 2);
  ctx.clip();
  for (const [dx, dy, kx, ky] of landings) {
    blob(ctx, x + dx * r, y + dy * r, 0.42 * r * kx, 0.3 * r * ky, 7, 0.16, t * 0.05 + dx * 3);
    ctx.fillStyle = land;
    ctx.fill();
  }
  ctx.restore();
  // the face: ink that reads on the sea in either theme
  const ink = darken(sea, 0.55);
  const blink = Math.sin(t * 1.1) > 0.965 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.17, ey = y - r * 0.06, er = r * 0.085;
    if (dead) {
      ctx.beginPath();
      ctx.moveTo(ex - er, ey - er); ctx.lineTo(ex + er, ey + er);
      ctx.moveTo(ex + er, ey - er); ctx.lineTo(ex - er, ey + er);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.strokeStyle = ink;
      ctx.stroke();
    } else {
      ellipse(ctx, ex, ey, er, er * 1.2 * blink);
      ctx.fillStyle = ink;
      ctx.fill();
      ellipse(ctx, ex + er * 0.3, ey - er * 0.35, er * 0.42, er * 0.5 * blink);
      ctx.fillStyle = c.label;
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (dead) {
    ctx.arc(x, y + r * 0.24, r * 0.16, 1.15 * Math.PI, 1.85 * Math.PI);
  } else {
    ctx.arc(x, y + r * 0.1, r * 0.15, 0.2 * Math.PI, 0.8 * Math.PI);
  }
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink;
  ctx.stroke();
  // highlight arc
  ctx.beginPath();
  ctx.arc(x, y, r - 8, Math.PI * 1.05, Math.PI * 1.4);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = alpha(lighten(sea, 0.6), 0.75);
  ctx.stroke();
  return { x, y, r };
}

/** A small sun with rays, for the Earth panel. dead: crossed out. */
export function drawSun(ctx, c, x, y, r, t, dead) {
  ctx.save();
  if (dead) ctx.globalAlpha *= 0.35;
  for (let i = 0; i < 8; i++) {
    const a = t * 0.25 + (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5));
    ctx.lineTo(x + Math.cos(a) * (r + 14), y + Math.sin(a) * (r + 14));
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.s2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s2, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.s2;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.32, r * 0.32, r * 0.2, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.s2, 0.55);
  ctx.fill();
  ctx.restore();
  if (dead) {
    ctx.beginPath();
    ctx.moveTo(x - r - 12, y - r - 12); ctx.lineTo(x + r + 12, y + r + 12);
    ctx.moveTo(x + r + 12, y - r - 12); ctx.lineTo(x - r - 12, y + r + 12);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.bad;
    ctx.stroke();
  }
}

// -- gas dots in a jar -------------------------------------------------------
/** Two kinds of dot: carbon dioxide (grey, rising) and oxygen (blue, joining the leaf). */
export class BreathDots {
  constructor(seed, n) {
    const rnd = mulberry32(seed);
    this.dots = Array.from({ length: n }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 9, kind: 0 }));
    this.rnd = rnd;
    this.acc = 0;
  }
  update(dt, t, box, sink) {
    for (const d of this.dots) {
      d.life -= dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy -= 6 * dt;
      if (sink) {
        const dx = sink.x - d.x, dy = sink.y - d.y, dist = Math.hypot(dx, dy) || 1;
        if (dist < 70) { d.vx += (dx / dist) * 90 * dt; d.vy += (dy / dist) * 90 * dt; }
        if (dist < 16) d.life = 0;
      }
      if (d.life <= 0 || d.y < box.y0 + 8 || d.x < box.x0 + 8 || d.x > box.x1 - 8) {
        const side = this.rnd();
        d.x = sink ? sink.x + (side - 0.5) * 16 : box.x0 + 12 + this.rnd() * (box.x1 - box.x0 - 24);
        d.y = sink ? sink.y : box.y1 - 10 - this.rnd() * 14;
        d.vx = (this.rnd() - 0.5) * 14;
        d.vy = -16 - this.rnd() * 16;
        d.life = 2.2 + this.rnd() * 2.4;
        d.kind = 0;
      }
    }
  }
  draw(ctx, c) {
    for (const d of this.dots) {
      if (d.life <= 0) continue;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.labelMuted, 0.8);
      ctx.fill();
    }
  }
}

// -- a whole world in a box --------------------------------------------------
/** Faint air dots: the jar's air, thinned as the oxygen goes. */
export function drawAir(ctx, c, air, k) {
  const n = Math.round(air.dots.length * Math.max(0, Math.min(1, k)));
  for (let i = 0; i < n; i++) {
    const d = air.dots[i];
    ctx.beginPath();
    ctx.arc(d.x, d.y, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s1, 0.4);
    ctx.fill();
  }
}

/** Where the leaf sits in a jar box: the target the snail's carbon dioxide flies to. */
export function leafSink(box, s = 1) {
  return { x: box.x0 + 62 * s, y: box.y1 - 28 * s - 42 * 0.92 * s - 52 * 0.92 * s + 14 * s };
}

/**
 * The whole of one sealed jar: the lamp and its beam, the cork, the soil, the
 * pot, the plant, the snail, the air, and the carbon dioxide the two of them
 * breathe out. o: { model, box, air, dots, o2dots, lamp, s }
 */
export function drawWorld(ctx, c, t, o) {
  const box = o.box;
  const m = o.model;
  const s = o.s ?? 1;
  const on = o.lamp !== false;
  const cx = (box.x0 + box.x1) / 2;
  if (on) {
    drawLamp(ctx, c, cx, box.y0 - 96 * s, true, t, s);
    drawSunbeam(ctx, c, cx - 26 * s, cx + 26 * s,
      box.x0 + 10, box.x1 - 10, box.y0 - 84 * s, box.y1, 0.85);
  } else {
    drawLamp(ctx, c, cx, box.y0 - 96 * s, false, t, s);
  }
  // the dark jar gets a dim over the glass, so the beam's absence is visible
  if (!on) {
    ctx.save();
    ctx.globalAlpha *= 0.45;
    rr(ctx, box.x0, box.y0 + 2, box.x1 - box.x0, box.y1 - box.y0 - 2, 10);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.restore();
  }
  // inside: air, then what is in it
  if (o.air) drawAir(ctx, c, o.air, m ? m.o2pct / 21 : 1);
  const soilY = box.y1 - 22 * s;
  ellipse(ctx, cx, soilY, (box.x1 - box.x0) / 2 - 12, 17 * s);
  ctx.fillStyle = darken(SOIL(c), 0.25);
  ctx.fill();
  ellipse(ctx, cx, soilY - 4 * s, (box.x1 - box.x0) / 2 - 12, 16 * s);
  ctx.fillStyle = SOIL(c);
  ctx.fill();
  const plantX = box.x0 + 62 * s;
  drawPlant(ctx, c, plantX, soilY - 6 * s, 0.92 * s, m
    ? { leaves: m.leafPct / 100, store: m.storePct / 100, dead: m.over, t }
    : { leaves: 1, store: 1, t });
  drawSnail(ctx, c, box.x1 - 54 * s, soilY - 2 * s, 0.88 * s, {
    dead: m ? !m.snailAlive : false,
    eating: m ? (m.snailAlive && m.leaf > 0) : true,
    facing: -1,
    t,
  });
  if (o.dots) o.dots.draw(ctx, c);
  if (o.o2dots) BreathDots.o2Dots(ctx, c, o.o2dots);
  drawJar(ctx, c, box, on ? 0 : 0.35, { neck: true });
  return box;
}

/** The Earth panel: a sun with a beam on the globe, the globe going grey. */
export function drawEarthPanel(ctx, c, t, o) {
  const { x, y, r } = o;
  const green = o.green ?? 1;
  const dead = o.dead ?? green <= 0.02;
  const side = o.sun ?? 1;
  const sx = x + side * r * 0.95, sy = y - r * 0.95;
  if (!dead) {
    drawSunbeam(ctx, c, sx - 22, sx + 22, x - side * r * 0.7, x + side * r * 0.9, sy + 18, y + r * 0.8, 0.9);
  }
  drawSun(ctx, c, sx, sy, 24, t, dead);
  if (o.plinth) {
    ellipse(ctx, x, y + r + 6, r * 0.7, 11);
    ctx.fillStyle = darken(c.wood, 0.45);
    ctx.fill();
    ellipse(ctx, x, y + r + 1, r * 0.7, 10);
    ctx.fillStyle = darken(c.wood, 0.15);
    ctx.fill();
  }
  drawGlobe(ctx, c, x, y, r, { green, dead, t });
}

// -- small molecule glyphs (no text inside, so they are safe to scale) ---------
function ball(ctx, col, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y + 1.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.32, y - r * 0.34, r * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}
/** Carbon is grey, oxygen is drawn blue (the course's convention since Book I). */
export const C_COL = (c) => mix(c.labelMuted, c.bgSurface, 0.3);
export const O_COL = (c) => c.s1;
export const H_COL = (c) => lighten(c.label, 0.4);

/** kind: 'o2' | 'co2' | 'h2o' | 'sugar'. s scales the glyph. */
export function drawMolGlyph(ctx, c, kind, x, y, s = 1) {
  const r = 7 * s;
  ctx.save();
  if (kind === 'o2') {
    ball(ctx, O_COL(c), x - r * 0.62, y, r);
    ball(ctx, O_COL(c), x + r * 0.62, y, r);
  } else if (kind === 'co2') {
    ball(ctx, C_COL(c), x, y, r);
    ball(ctx, O_COL(c), x - r * 1.7, y, r * 0.82);
    ball(ctx, O_COL(c), x + r * 1.7, y, r * 0.82);
  } else if (kind === 'h2o') {
    ball(ctx, O_COL(c), x, y, r * 0.92);
    ball(ctx, H_COL(c), x - r * 1.5, y + r * 0.8, r * 0.6);
    ball(ctx, H_COL(c), x + r * 1.5, y + r * 0.8, r * 0.6);
  } else {
    // the sugar ring, with its pocket of stored carbon
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      ball(ctx, C_COL(c), x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.2, r * 0.9);
    }
    ctx.beginPath();
    ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
  ctx.restore();
}

// -- the four stores of stored sugar ------------------------------------------
/** A diya: an oil bowl on a stand, lit or not. */
export function drawDiya(ctx, c, x, y, s, lit, t) {
  const oil = c.s8;
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, y - 8 * s);
  ctx.lineTo(x + 26 * s, y - 8 * s);
  ctx.lineTo(x + 16 * s, y + 12 * s);
  ctx.quadraticCurveTo(x, y + 18 * s, x - 16 * s, y + 12 * s);
  ctx.closePath();
  ctx.fillStyle = darken(mix(c.s6, c.bgDeep, 0.2), 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 24 * s, y - 10 * s);
  ctx.lineTo(x + 24 * s, y - 10 * s);
  ctx.lineTo(x + 15 * s, y + 9 * s);
  ctx.quadraticCurveTo(x, y + 15 * s, x - 15 * s, y + 9 * s);
  ctx.closePath();
  ctx.fillStyle = mix(c.s6, c.bgDeep, 0.2);
  ctx.fill();
  // the oil in it
  ctx.beginPath();
  ctx.moveTo(x - 20 * s, y - 4 * s);
  ctx.lineTo(x + 20 * s, y - 4 * s);
  ctx.lineTo(x + 14 * s, y + 6 * s);
  ctx.quadraticCurveTo(x, y + 11 * s, x - 14 * s, y + 6 * s);
  ctx.closePath();
  ctx.fillStyle = oil;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 1, y - 4 * s);
  ctx.lineTo(x + 1, y - 12 * s);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(oil, 0.4);
  ctx.stroke();
  if (lit) drawFlame(ctx, c, x, y - 14 * s, 0.7 * s, t);
}

/** A peanut in its shell. */
export function drawPeanut(ctx, c, x, y, s) {
  const shell = c.wood;
  for (const [dx, dy, a] of [[-9, 0, 0.25], [9, 0, -0.25]]) {
    ctx.save();
    ctx.translate(x + dx * s, y + dy * s);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, 12 * s, 18 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(shell, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 0, 11 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = shell;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-3 * s, -5 * s, 4 * s, 7 * s, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = lighten(shell, 0.45);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(x, y - 15 * s);
  ctx.quadraticCurveTo(x + 3 * s, y, x, y + 15 * s);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = darken(shell, 0.3);
  ctx.stroke();
}

/** A power station burning coal, with the coal heap in front of it. */
export function drawPowerStation(ctx, c, x, y, s, lit, t) {
  const wall = mix(c.labelMuted, c.bgSurface, 0.2);
  rr(ctx, x - 32 * s, y - 12 * s, 64 * s, 44 * s, 8);
  ctx.fillStyle = darken(wall, 0.3);
  ctx.fill();
  rr(ctx, x - 32 * s, y - 15 * s, 64 * s, 44 * s, 8);
  ctx.fillStyle = wall;
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    rr(ctx, x - 24 * s + i * 18 * s, y - 2 * s, 11 * s, 12 * s, 3);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
  for (const dx of [-20, 4]) {
    rr(ctx, x + dx * s, y - 42 * s, 11 * s, 30 * s, 4);
    ctx.fillStyle = darken(wall, 0.3);
    ctx.fill();
    rr(ctx, x + dx * s, y - 45 * s, 11 * s, 30 * s, 4);
    ctx.fillStyle = wall;
    ctx.fill();
    if (lit) {
      for (let i = 0; i < 3; i++) {
        const u = ((t * 0.35 + i / 3) % 1);
        ctx.beginPath();
        ctx.arc(x + (dx + 5) * s + Math.sin(u * 4 + i) * 5 * s, y - 50 * s - u * 34 * s, 7 * s * (1 - u * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.labelMuted, 0.5 * (1 - u));
        ctx.fill();
      }
    }
  }
  // the coal heap
  for (let i = 0; i < 4; i++) {
    ball(ctx, darken(c.bgDeep, 0.25), x - 22 * s + i * 14 * s + (i % 2) * 4 * s, y + 30 * s, 8 * s);
  }
}

/** A petrol pump, with a nozzle on its hose. */
export function drawFuelPump(ctx, c, x, y, s, lit, t) {
  const body = lit ? mix(c.s6, c.bgDeep, 0.2) : mix(c.labelMuted, c.bgSurface, 0.25);
  rr(ctx, x - 20 * s, y - 26 * s, 40 * s, 54 * s, 8);
  ctx.fillStyle = darken(body, 0.3);
  ctx.fill();
  rr(ctx, x - 20 * s, y - 30 * s, 40 * s, 54 * s, 8);
  ctx.fillStyle = body;
  ctx.fill();
  rr(ctx, x - 13 * s, y - 24 * s, 26 * s, 16 * s, 4);
  ctx.fillStyle = mix(c.bgDeep, c.good, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 20 * s, y - 18 * s);
  ctx.quadraticCurveTo(x + 34 * s, y - 12 * s, x + 32 * s, y + 6 * s);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(body, 0.35);
  ctx.stroke();
  rr(ctx, x + 26 * s, y + 4 * s, 9 * s, 16 * s, 3);
  ctx.fillStyle = darken(body, 0.2);
  ctx.fill();
  if (lit) {
    for (let i = 0; i < 2; i++) {
      const u = (t * 0.5 + i / 2) % 1;
      ctx.beginPath();
      ctx.arc(x + 6 * s + i * 8 * s, y - 40 * s - u * 26 * s, 5 * s * (1 - u * 0.4), 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.waste, 0.45 * (1 - u));
      ctx.fill();
    }
  }
}

// -- readouts ----------------------------------------------------------------
/**
 * A sensor bar: a label chip on the left, a track, and a fill that shrinks.
 * The value is read off the bar, not written on it, so nothing on the canvas
 * changes text while a run is playing.
 * o: { label, k 0..1, col, start (text at the left end), end (text at the right end) }
 */
export function drawGauge(ctx, c, x, y, w, o) {
  // the label chip is the bar's own colour, so it keys to what it names; the bar
  // starts clear of it, whatever the label is long
  const chip = pill(ctx, c, o.label, x, y, { bg: o.chipBg ?? o.col, size: 14, align: 'left' });
  const barX = x + chip.w + 14, barW = w - chip.w - 14;
  if (o.start) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.start, barX, y - 20);
  }
  if (o.end) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.end, barX + barW, y - 20);
  }
  const k = Math.max(0, Math.min(1, o.k));
  rr(ctx, barX, y - 9, barW, 18, 9);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.35);
  ctx.fill();
  if (k > 0.004) {
    const fw = Math.max(12, barW * k);
    rr(ctx, barX, y - 9, fw, 18, 9);
    ctx.fillStyle = darken(o.col, 0.3);
    ctx.fill();
    rr(ctx, barX, y - 11, fw, 18, 9);
    ctx.fillStyle = o.col;
    ctx.fill();
  }
  return { x: barX, w: barW };
}

/** A fixed-height log card. Rows only ever appear, never change. */
export function drawLogCard(ctx, c, x, y, w, title, rows, rowH = 22) {
  const h = 30 + rows.length * rowH;
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 12, y + 16);
  rows.forEach((r, i) => {
    const ry = y + 38 + i * rowH;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.fillText(r.text, x + 12, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = r.col ?? c.label;
    ctx.font = font(c, 800, 14);
    ctx.fillText(r.n, x + w - 12, ry);
  });
  return h;
}

/** The log-year axis: ticks, labels and a "now" cursor. o: { ax, cursorCol, ticks } */
export function drawYearAxis(ctx, c, year, o = {}) {
  const ax = o.ax ?? AXIS;
  const y = ax.y;
  ctx.beginPath();
  ctx.moveTo(ax.x0, y);
  ctx.lineTo(ax.x1, y);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = alpha(c.stroke, 0.95);
  ctx.stroke();
  for (const tk of (o.ticks ?? YEAR_TICKS)) {
    const tx = yearX(tk.year, ax);
    ctx.beginPath();
    ctx.moveTo(tx, y - 6);
    ctx.lineTo(tx, y + 6);
    ctx.lineWidth = 3;
    ctx.strokeStyle = alpha(c.stroke, 0.95);
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(tk.label, tx, y + 10);
  }
  // the cursor: where the clock is now
  const cx = yearX(Math.max(year, ax.from), ax);
  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(cx, y - 30);
  ctx.lineTo(cx, y - 4);
  ctx.lineWidth = 3;
  ctx.strokeStyle = o.cursorCol ?? c.accent;
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, y - 34, 5, 0, Math.PI * 2);
  ctx.fillStyle = o.cursorCol ?? c.accent;
  ctx.fill();
}

/**
 * A lane on the log-year axis: a bar from the start of time to the year the
 * store gives out, a dot at "now", and the lane's name to the right of the bar
 * so nothing sits on the bar it names.
 */
export function drawYearLane(ctx, c, laneY, endYear, year, col, label, ax = AXIS) {
  const x0 = yearX(ax.from, ax), x1 = yearX(endYear, ax);
  rr(ctx, x0, laneY - 6, Math.max(4, x1 - x0), 12, 6);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  rr(ctx, x0, laneY - 8, Math.max(4, x1 - x0), 12, 6);
  ctx.fillStyle = col;
  ctx.fill();
  const cx = yearX(Math.max(Math.min(year, endYear), ax.from), ax);
  ctx.beginPath();
  ctx.arc(cx, laneY - 2, 7, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, laneY - 2, 5, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (label) {
    // the lane's name, in the strongest ink, just past where the bar ends, and
    // never so far right that it leaves the canvas: the cap is the axis's own
    // right end, so it travels with the layout instead of sitting at a fixed x
    // that a longer bar can grow straight back over
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, Math.min(x1 + 12, ax.x1 + 12), laneY - 2);
  }
}

// -- the models --------------------------------------------------------------
/**
 * One sealed jar. step() advances d seconds and returns the name of an event
 * the moment it happens, so the scene can put a row in its log and let the
 * learner watch the day it falls on.
 */
export class JarModel {
  constructor(world = 'dark') {
    this.world = world;
    this.reset();
  }

  reset(world = this.world) {
    this.world = world;
    this.light = world === 'noc02';
    this.day = 0;
    this.o2 = JAR_O2_G;
    this.co2 = this.light ? 0 : JAR_CO2_G;
    this.store = PLANT_STORE_G;
    this.leaf = LEAF_G;
    this.snailAlive = true;
    this.over = false;
    this.ev = {};
    return null;
  }

  get o2pct() { return (this.o2 / JAR_O2_G) * 21; }
  get co2pct() { return (this.co2 / JAR_AIR_G) * 100; }
  get storePct() { return (this.store / PLANT_STORE_G) * 100; }
  get leafPct() { return (this.leaf / LEAF_G) * 100; }
  get plantAlive() { return !this.over; }
  get lightOn() { return this.light && this.store > 0.0001; }

  step(d) {
    if (this.over) return null;
    let left = d / DAY_S;
    let ev = null;
    while (left > 1e-6) {
      const h = Math.min(left, 0.2);
      left -= h;
      this.day += h;
      const burn = RATE.plantResp + (this.light ? RATE.photoResp : 0);
      const made = this.light && this.snailAlive ? RATE.rebuild : 0;
      const breathe = burn + (this.snailAlive ? RATE.snailResp : 0);
      this.store = Math.max(0, this.store - (burn - made) * h);
      this.o2 = Math.max(0, this.o2 - (breathe - made) * O2_PER_G * h);
      this.co2 += (breathe - made) * O2_PER_G * h;
      if (this.snailAlive) {
        this.leaf = Math.max(0, this.leaf - RATE.snailEat * h);
        if (this.leaf <= 0) {
          this.snailAlive = false;
          this.ev.leaves = this.day;
          this.ev.snail = { day: this.day, cause: 'starved' };
          ev = 'snail';
        } else if (this.o2pct <= SNAIL_O2) {
          this.snailAlive = false;
          this.ev.snail = { day: this.day, cause: 'suffocated' };
          ev = 'snail';
        }
      }
      if (this.ev.snail == null && this.leaf <= 0) this.ev.leaves = this.day;
      if (this.o2 <= 0) {
        this.ev.air = this.day;
        this.ev.end = this.day;
        this.over = true;
        return 'end';
      }
    }
    return ev;
  }

  /** The rows the scene puts in its log, one per event that has happened. */
  logRows(c) {
    const rows = [];
    const d = (v) => (v == null ? '' : `day ${Math.round(v)}`);
    if (this.ev.snail) {
      const starved = this.ev.snail.cause === 'starved';
      rows.push({
        text: starved ? 'snail ran out of leaf' : 'snail ran out of air',
        n: d(this.ev.snail.day),
        col: starved ? c.warning : c.bad,
      });
    }
    if (this.ev.air != null) rows.push({ text: 'air gone, nothing alive', n: d(this.ev.air), col: c.bad });
    return rows;
  }
}

/**
 * The Earth with every green cell switched off. Photosynthesis is off, so
 * nothing puts sugar back and nothing puts oxygen back; what is in living
 * things is eaten or burnt, and the atmosphere pays for it.
 */
export class EarthModel {
  constructor() { this.reset(); }

  reset() {
    this.year = 0;
    this.sugar = EARTH_SUGAR_GT;
    this.o2 = EARTH_O2_GT;
    this.fast = false;
    this.ev = {};
    this.over = false;
    return null;
  }

  get sugarPct() { return Math.max(0, (1 - this.year / EARTH_FOOD_YEARS) * 100); }
  get o2Pct() { return Math.max(0, (1 - this.year / EARTH_AIR_YEARS) * 100); }
  get green() { return Math.max(0, Math.min(1, this.sugar / (EARTH_SUGAR_GT * 0.4))); }
  get dead() { return this.year >= EARTH_FOOD_YEARS; }

  step(d) {
    if (this.over) return null;
    const rate = this.fast ? YEAR_AIR : YEAR_FOOD;
    const before = this.year;
    this.year = Math.min(EARTH_AIR_YEARS, this.year + d * rate);
    this.sugar = Math.max(0, EARTH_SUGAR_GT * (1 - this.year / EARTH_FOOD_YEARS));
    this.o2 = Math.max(0, EARTH_O2_GT * (1 - this.year / EARTH_AIR_YEARS));
    let ev = null;
    if (!this.fast && this.year >= EARTH_FOOD_YEARS) {
      this.fast = true;
      this.ev.food = EARTH_FOOD_YEARS;
      ev = 'food';
    }
    if (this.year >= EARTH_AIR_YEARS) {
      this.ev.air = EARTH_AIR_YEARS;
      this.ev.end = EARTH_AIR_YEARS;
      this.over = true;
      return 'end';
    }
    if (ev == null && before < 1 && this.year >= 1) { this.ev.leaves = 1; ev = 'leaves'; }
    return ev;
  }
}

// -- labels ------------------------------------------------------------------
/** 1190000 becomes "1 190 000", with a no-break space so it never wraps. */
export function gt(v) {
  const s = String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  return `${s}\u00a0Gt`;
}

/** Re-exported so a scene needs only this kit for the whole jar. */
export { drawJar, jarBox, jarNeck, Air, drawSunbeam };
