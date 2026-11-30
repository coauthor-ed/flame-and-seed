/**
 * IsotopeKit - the shared world of the IsotopeDetective family (V.9 L04, Ruben
 * and Kamen's labelled oxygen and the thylakoid's dam): a sealed bell jar on a
 * bench under a lamp, the plant inside it, the oxygen it gives off, the delivery
 * tube, the bulb that catches the gas and the balance that weighs it; and the
 * thylakoid disc with its two towers, the short staircase of pullers, the
 * crowded lumen, the carrier that fills with NADPH and the same ATP synthase
 * wheel V.7 turned. No scene class lives here.
 *
 * Coordinates are the shared 680 x 520 design space. The 1941 bench is BENCH
 * with the jar at JAR, the lamp at LAMP_XY, the two supplies at SUPPLY, the
 * gas bulb at BULB and the balance at BAL; the thylakoid rig is DISC with the
 * towers, the puller chain, the carrier, the turbine and the coin pile.
 *
 * Model numbers (the scene's own; the slide gives only "four more per oxygen"):
 *   the labelled sample: 0.100 mol of oxygen gas, both runs
 *   ordinary O2 (16-16) = 32 g/mol -> 3.2 g on the balance
 *   heavy O2 (18-18)   = 36 g/mol -> 3.6 g on the balance
 *   label in the water -> the oxygen out is heavy (3.6 g)
 *   label in the CO2   -> the oxygen out is ordinary (3.2 g)
 *   one turn of the light reactions, at four electrons: 4 H+ from splitting
 *   water, 8 H+ pumped down the two-puller staircase (cytochrome b6f moves two
 *   per electron), 12 in the disc; the turbine takes 4 H+ per coin, so 3 coins;
 *   2 NADPH filled; 1 O2 given off. That is the 3 ATP : 2 NADPH per carbon
 *   dioxide that V.10 spends, one carbon dioxide fixed for each oxygen off.
 *   the plant run: 5.7 s. The light turn: 7.2 s.
 */
import {
  W, rr, ellipse, pill, leader, font, mix, lighten, darken, alpha, mulberry32,
  outBack, drawWall, drawShelf, drawCard, drawSunbeam,
} from '../shared/StoryKit.js';
import { drawBalance, grams, jarBox, jarNeck } from '../shared/LabKit.js';
import { drawCarbon, drawWheel, drawBucket, drawStrip } from '../L05-07-01/MitoKit.js';
import { drawCoin } from '../shared/HillKit.js';

const TAU = Math.PI * 2;

// -- Layout -------------------------------------------------------------------

export const BENCH = 372;                       // the bench top on the 1941 rig
export const JAR = { x: 292, y: 372, w: 152, h: 196 };   // the sealed bell jar
export const LAMP_XY = { x: 292, y: 64 };
export const SUPPLY = {
  water: { x: 54, y: 244, label: 'water' },
  co2: { x: 136, y: 244, label: 'CO2' },
};
export const SUPPLY_TAG_Y = 298;                // the name chips under the bottles
export const SUPPLY_HEAVY_Y = 192;              // the 'heavy' chip above the chosen one
export const BULB = { x: 492, y: 248, r: 30 };
export const STAND_X = 606;                     // the retort stand the bulb hangs on
export const BAL = { x: 492, y: 352, s: 0.68 };
export const TUBE = [
  { x: 328, y: 158 }, { x: 396, y: 148 }, { x: 452, y: 176 }, { x: 480, y: 218 },
];
export const STRIP = { x: 24, y: 416, w: 632, h: 72 };

// the thylakoid rig
export const DISC = { x: 300, y: 236, r: 108, band: 26 };
export const TOWER_A = 245 * Math.PI / 180;     // the water-splitting tower
export const TOWER_B = 295 * Math.PI / 180;     // the tower that fills the carrier
export const TURBINE_A = 78 * Math.PI / 180;    // the ATP synthase, facing outward
export const CARRIER_XY = { x: 466, y: 206 };
export const COINS_XY = { x: 430, y: 372 };
export const PULLERS = [
  { x: 285, y: 129 }, { x: 315, y: 129 },
];
export const TOWER_SCALE = 1.4;

export const H_PER_ATP = 4;          // the chloroplast's own c-ring: four ions per coin
export const H_FROM_WATER = 4;       // the slide: four more per oxygen
export const H_FROM_STAIR = 8;       // b6f moves two per electron, four electrons a turn
export const H_PER_TURN = H_FROM_WATER + H_FROM_STAIR;      // 12
export const COINS_PER_TURN = Math.floor(H_PER_TURN / H_PER_ATP);  // 3
export const NADPH_PER_TURN = 2;     // two electrons each, so four electrons fill two
const STAIR_SHARE = H_FROM_STAIR / H_PER_TURN;   // the disc's fill from the staircase alone
export const SAMPLE_MOL = 0.100;
export const MASS_ORDINARY = 3.2;    // 0.100 mol x 32 g/mol
export const MASS_HEAVY = 3.6;       // 0.100 mol x 36 g/mol

/** Which way the heavy oxygen goes, and therefore what the balance says. */
export const LABELS = {
  water: { text: 'heavy in the water', mass: MASS_HEAVY, heavyOut: true },
  co2: { text: 'heavy in the carbon dioxide', mass: MASS_ORDINARY, heavyOut: false },
};

// -- Backdrops ----------------------------------------------------------------

/** The kitchen wall and the bench the 1941 rig stands on. */
export function drawBench(ctx, c) {
  drawWall(ctx, c);
  // a tiled backsplash band above the bench
  ctx.beginPath();
  ctx.moveTo(0, BENCH - 96);
  ctx.lineTo(W, BENCH - 96);
  ctx.lineTo(W, BENCH);
  ctx.lineTo(0, BENCH);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.06);
  ctx.fill();
  drawShelf(ctx, c, 8, W - 8, BENCH);
  // a few small reagent bottles along the front of the bench
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 50;
    const h = 26 + (i % 2) * 8;
    rr(ctx, x, BENCH - h - 4, 30, h, 7);
    ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.14);
    ctx.fill();
    rr(ctx, x + 8, BENCH - h - 16, 14, 14, 4);
    ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.3);
    ctx.fill();
    rr(ctx, x + 3, BENCH - h - 9, 24, 8, 3);
    ctx.fillStyle = mix(c.bgSurface, c.s5, 0.4);
    ctx.fill();
  }
}

/** The thylakoid rig's backdrop: the chloroplast's open space, a soft field. */
export function drawStroma(ctx, c, t) {
  drawWall(ctx, c);
  ctx.beginPath();
  ctx.ellipse(332, 256, 302, 198, 0, 0, TAU);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s3, 0.2), 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(332, 250, 302, 198, 0, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.s3, 0.3);
  ctx.fill();
  // a few faint thylakoids seen edge-on in the distance
  for (const g of [[104, 152, 0.5], [572, 160, -0.5], [116, 356, -0.5], [566, 330, 0.5]]) {
    for (let i = 0; i < 3; i++) {
      const gy = g[1] + i * 9;
      const w = 72 - i * 10;
      ctx.beginPath();
      ctx.ellipse(g[0], gy + 2, w / 2, 4, 0, 0, TAU);
      ctx.fillStyle = mix(c.s3, c.bgSurface, 0.66);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.ellipse(332, 250, 302, 198, 0, 0, TAU);
  ctx.strokeStyle = alpha(lighten(c.s3, 0.2), 0.6);
  ctx.lineWidth = 3;
  ctx.stroke();
  const rnd = mulberry32(19);
  for (let i = 0; i < 24; i++) {
    const a = rnd() * TAU, r = 0.3 + rnd() * 0.64;
    const x = 332 + Math.cos(a + t * 0.05) * 288 * r;
    const y = 250 + Math.sin(a + t * 0.04) * 186 * r;
    ctx.beginPath();
    ctx.arc(x, y, 2.5 + rnd() * 2.5, 0, TAU);
    ctx.fillStyle = alpha(c.labelMuted, 0.26);
    ctx.fill();
  }
}

// -- Molecules ----------------------------------------------------------------

/** Oxygen: two balls. heavy draws them as a darker pair with a heavier ring. */
export function drawOxygen(ctx, c, x, y, r, heavy, o = {}) {
  const col = o.col ?? (heavy ? darken(c.s1, 0.34) : c.s1);
  const d = o.d ?? 1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  for (const s of [-1, 1]) {
    const cx = x + s * r * 0.78 * d;
    ctx.beginPath();
    ctx.arc(cx, y + 2.5, r, 0, TAU);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, y, r, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, cx - r * 0.32, y - r * 0.36, r * 0.28, r * 0.15, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
    if (heavy) {
      ctx.beginPath();
      ctx.arc(cx, y, r * 0.52, 0, TAU);
      ctx.strokeStyle = darken(col, 0.5);
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Water: one oxygen with two small hydrogens. */
export function drawWater(ctx, c, x, y, s = 1, heavy = false, o = {}) {
  const col = heavy ? darken(c.s1, 0.34) : c.s1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.moveTo(x - 9 * s, y - 6 * s);
  ctx.lineTo(x - 17 * s, y + 7 * s);
  ctx.moveTo(x + 9 * s, y - 6 * s);
  ctx.lineTo(x + 17 * s, y + 7 * s);
  ctx.strokeStyle = alpha(c.label, 0.65);
  ctx.lineWidth = 2.5 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const sx of [-17, 17]) {
    ctx.beginPath();
    ctx.arc(x + sx * s, y + 8 * s, 4.5 * s, 0, TAU);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
  }
  drawOxygen(ctx, c, x, y, 9 * s, heavy, { alpha: o.alpha });
  ctx.restore();
}

/** Carbon dioxide: a carbon with a face between two oxygens. */
export function drawCO2(ctx, c, x, y, s = 1, heavy = false, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  drawCarbon(ctx, c, x - 15 * s, y, 7 * s, heavy ? darken(c.s1, 0.34) : c.s1, {});
  drawCarbon(ctx, c, x + 15 * s, y, 7 * s, heavy ? darken(c.s1, 0.34) : c.s1, {});
  drawCarbon(ctx, c, x, y, 7.6 * s, c.waste, { face: true, mood: 'happy', t: o.t || 0 });
  ctx.restore();
}

// -- The 1941 bench parts ------------------------------------------------------

/** The desk lamp above the jar, with a real sunbeam when it is on. */
export function drawLamp(ctx, c, x, y, on, t) {
  ctx.beginPath();
  ctx.moveTo(x, y + 12);
  ctx.lineTo(x, y + 40);
  ctx.strokeStyle = darken(c.labelMuted, 0.35);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 24, y + 66);
  ctx.lineTo(x + 24, y + 66);
  ctx.strokeStyle = mix(c.labelMuted, c.bgSurface, 0.3);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 26, y + 12);
  ctx.lineTo(x + 26, y + 12);
  ctx.lineTo(x + 15, y - 12);
  ctx.lineTo(x - 15, y - 12);
  ctx.closePath();
  ctx.fillStyle = on ? c.warning : mix(c.labelMuted, c.bgSurface, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + 13, 8, 0, Math.PI);
  ctx.fillStyle = on ? lighten(c.warning, 0.45) : mix(c.labelMuted, c.bgSurface, 0.1);
  ctx.fill();
  if (on) drawSunbeam(ctx, c, x - 20, x + 20, x - 96, x + 96, y + 14, 300, 1);
}

/** The sealed bell jar: a glass dome with a rim, a highlight and a shine arc. */
export function drawBell(ctx, c, o = {}) {
  const box = jarBox(JAR.x, JAR.y, JAR.w, JAR.h);
  const r = JAR.w / 2;
  const cx = JAR.x;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.moveTo(box.x0, box.y1);
  ctx.lineTo(box.x0, box.y0 + r);
  ctx.arc(cx, box.y0 + r, r, Math.PI, 0);
  ctx.lineTo(box.x1, box.y1);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.13);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx - 4, box.y0 + r, r - 18, Math.PI * 1.12, Math.PI * 1.42);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.75);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  rr(ctx, box.x0 - 8, box.y1 - 9, JAR.w + 16, 12, 6);
  ctx.fillStyle = alpha(c.glass, 0.92);
  ctx.fill();
  // the cork, so the jar reads as sealed
  const n = jarNeck(box);
  rr(ctx, n.x - 17, n.y - 2, 34, 22, 6);
  ctx.fillStyle = darken(c.wood, 0.5);
  ctx.fill();
  rr(ctx, n.x - 17, n.y - 6, 34, 22, 6);
  ctx.fillStyle = darken(c.wood, 0.18);
  ctx.fill();
  ctx.restore();
}

/** The delivery tube from the jar's neck to the gas bulb. */
export function drawTube(ctx, c, fill = 0) {
  ctx.beginPath();
  ctx.moveTo(TUBE[0].x, TUBE[0].y);
  for (let i = 1; i < TUBE.length; i++) ctx.lineTo(TUBE[i].x, TUBE[i].y);
  ctx.strokeStyle = darken(c.glass, 0.2);
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = alpha(c.glass, 0.5);
  ctx.lineWidth = 9;
  ctx.stroke();
  if (fill > 0) {
    const n = Math.max(1, Math.round(fill * 8));
    for (let i = 0; i < n; i++) {
      const u = 0.08 + (i / 8) * (fill * 0.86);
      const p = tubeAt(u);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, TAU);
      ctx.fillStyle = c.s1;
      ctx.fill();
    }
  }
}

/** The retort stand the gas bulb hangs on. */
export function drawStand(ctx, c) {
  ctx.beginPath();
  ctx.moveTo(STAND_X, BENCH);
  ctx.lineTo(STAND_X, 138);
  ctx.strokeStyle = darken(c.labelMuted, 0.3);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  rr(ctx, STAND_X - 24, BENCH - 4, 48, 12, 6);
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(STAND_X - 2, 146);
  ctx.lineTo(BULB.x + BULB.r - 2, BULB.y - 8);
  ctx.strokeStyle = darken(c.labelMuted, 0.3);
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, BULB.x + BULB.r - 14, BULB.y - 20, 20, 14, 4);
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.25);
  ctx.fill();
}

/** A point along the delivery tube, u in 0..1 by segment. */
export function tubeAt(u) {
  const n = TUBE.length - 1;
  const f = Math.max(0, Math.min(0.999, u)) * n;
  const i = Math.floor(f);
  const k = f - i;
  const a = TUBE[i], b = TUBE[Math.min(n, i + 1)];
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

/** The bulb that collects the oxygen, filling as the gas arrives. */
export function drawBulb(ctx, c, t, o = {}) {
  const heavy = !!o.heavy;
  const fill = o.fill ?? 0;
  const r = BULB.r;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(BULB.x, BULB.y + 4, r, 0, TAU);
  ctx.fillStyle = darken(c.glass, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(BULB.x, BULB.y, r, 0, TAU);
  ctx.fillStyle = alpha(c.glass, 0.16);
  ctx.fill();
  if (fill > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(BULB.x, BULB.y, r - 2, 0, TAU);
    ctx.clip();
    const top = BULB.y + r - (r - 4) * fill;
    ctx.beginPath();
    ctx.moveTo(BULB.x - r, BULB.y + r);
    ctx.lineTo(BULB.x - r, top);
    ctx.lineTo(BULB.x + r, top);
    ctx.lineTo(BULB.x + r, BULB.y + r);
    ctx.closePath();
    ctx.fillStyle = heavy ? darken(c.s1, 0.3) : c.s1;
    ctx.fill();
    if (heavy) {
      ctx.beginPath();
      ctx.moveTo(BULB.x - r, top);
      for (let i = 0; i <= 10; i++) {
        const x = BULB.x - r + (2 * r * i) / 10;
        ctx.lineTo(x, top + Math.sin(t * 2 + i) * 1.6);
      }
      ctx.strokeStyle = lighten(c.s1, 0.3);
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const bx = BULB.x - r * 0.55 + (i % 2) * r * 0.9;
      const by = BULB.y + r * 0.5 - Math.floor(i / 2) * r * 0.6;
      ctx.beginPath();
      ctx.arc(bx, by, 5.5, 0, TAU);
      ctx.fillStyle = darken(c.s1, 0.45);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, by, 3.4, 0, TAU);
      ctx.fillStyle = lighten(c.s1, 0.2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(BULB.x, BULB.y, r, 0, TAU);
  ctx.strokeStyle = alpha(c.glass, 0.95);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(BULB.x - 6, BULB.y - 6, r - 13, Math.PI * 1.05, Math.PI * 1.42);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.65), 0.85);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A little plant in a pot, with a face: the thing doing the work. */
export function drawPlant(ctx, c, x, y, s, t, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const stem = mix(c.s3, c.bgDeep, 0.35);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 4 * s, y - 22 * s, x, y - 40 * s);
  ctx.strokeStyle = stem;
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const d of [-1, 1]) {
    const ly = y - 22 * s - d * 6 * s;
    ctx.beginPath();
    ctx.ellipse(x + d * 15 * s, ly, 15 * s, 8 * s, d * 0.5, 0, TAU);
    ctx.fillStyle = darken(c.s3, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + d * 15 * s, ly - 2.5 * s, 15 * s, 8 * s, d * 0.5, 0, TAU);
    ctx.fillStyle = c.s3;
    ctx.fill();
    ellipse(ctx, x + d * 15 * s, ly - 4 * s, 8 * s, 3 * s, d * 0.5);
    ctx.fillStyle = lighten(c.s3, 0.4);
    ctx.fill();
  }
  const hx = x, hy = y - 54 * s, hr = 13 * s;
  ctx.beginPath();
  ctx.arc(hx, hy + 2.5, hr, 0, TAU);
  ctx.fillStyle = darken(c.s3, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, TAU);
  ctx.fillStyle = o.hot ? lighten(c.s3, 0.2) : c.s3;
  ctx.fill();
  ellipse(ctx, hx - hr * 0.34, hy - hr * 0.38, hr * 0.3, hr * 0.16, -0.5);
  ctx.fillStyle = lighten(c.s3, 0.55);
  ctx.fill();
  const ink = darken(c.s3, 0.75);
  for (const s2 of [-1, 1]) {
    ellipse(ctx, hx + s2 * hr * 0.32, hy - hr * 0.05, hr * 0.11, hr * 0.16);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(hx, hy + hr * 0.3, hr * 0.24, o.hot ? 0.1 * Math.PI : 0.9 * Math.PI, o.hot ? 0.9 * Math.PI : 1.7 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the pot
  const pw = 26 * s, ph = 20 * s;
  ctx.beginPath();
  ctx.moveTo(x - pw / 2, y + 2);
  ctx.lineTo(x + pw / 2, y + 2);
  ctx.lineTo(x + pw / 2 - 5 * s, y + 2 + ph);
  ctx.lineTo(x - pw / 2 + 5 * s, y + 2 + ph);
  ctx.closePath();
  ctx.fillStyle = darken(c.warning, 0.3);
  ctx.fill();
  rr(ctx, x - pw / 2 - 3 * s, y - 2, pw + 6 * s, 9 * s, 4);
  ctx.fillStyle = lighten(c.warning, 0.2);
  ctx.fill();
  ctx.restore();
}

// -- The thylakoid rig parts ----------------------------------------------------

function ringPoint(a, r = DISC.r) {
  return { x: DISC.x + Math.cos(a) * r, y: DISC.y + Math.sin(a) * r };
}

/** The disc: the thylakoid seen face-on, its membrane a thick ring. */
export function drawDisc(ctx, c, t, o = {}) {
  const r = DISC.r, b = DISC.band;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(DISC.x, DISC.y + 6, r + b / 2, r + b / 2, 0, 0, TAU);
  ctx.fillStyle = darken(c.s3, 0.55);
  ctx.fill();
  // the lumen, warm with charge as it fills
  ctx.beginPath();
  ctx.ellipse(DISC.x, DISC.y, r - b / 2, r - b / 2, 0, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.34 + (o.charge ?? 0) * 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(DISC.x - 16, DISC.y - 18, (r - b / 2) * 0.56, (r - b / 2) * 0.5, 0, 0, TAU);
  ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.18);
  ctx.fill();
  // ions crowding the inside of the disc, as many as the turn put in
  const n = Math.round((o.ions ?? 0) * H_PER_TURN);
  for (let i = 0; i < n; i++) {
    const a = (i / H_PER_TURN) * TAU + t * 0.2;
    const rr2 = (r - b / 2) * (0.3 + 0.52 * ((i * 7) % 5) / 5);
    const p = ringPoint(a, rr2);
    drawIon(ctx, c, p.x, p.y + Math.sin(t * 1.6 + i) * 2, 8, c.s6);
  }
  if (o.leakHole) {
    const p = ringPoint(-0.5, r);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 12, 0, TAU);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y, 12, 0, TAU);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // the membrane ring over the top
  ctx.beginPath();
  ctx.ellipse(DISC.x, DISC.y, r + b / 2, r + b / 2, 0, 0, TAU);
  ctx.ellipse(DISC.x, DISC.y, r - b / 2, r - b / 2, 0, 0, TAU);
  ctx.fillStyle = mix(c.s3, c.bgDeep, 0.22);
  ctx.fill('evenodd');
  ctx.beginPath();
  ctx.ellipse(DISC.x, DISC.y, r + b / 2, r + b / 2, 0, 0, TAU);
  ctx.strokeStyle = lighten(c.s3, 0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(DISC.x, DISC.y, r - b / 2, r - b / 2, 0, 0, TAU);
  ctx.strokeStyle = darken(c.s3, 0.35);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/** One hydrogen ion: a small ball with a plus badge. */
export function drawIon(ctx, c, x, y, r, col) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.32, r * 0.28, r * 0.14, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y); ctx.lineTo(x + r * 0.45, y);
  ctx.moveTo(x, y - r * 0.45); ctx.lineTo(x, y + r * 0.45);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A chlorophyll tower: a stem in the membrane, an antenna fan, a face. */
export function drawTower(ctx, c, x, y, s, o = {}) {
  const col = o.hot ? lighten(c.s3, 0.28) : c.s3;
  const stemW = 22 * s;
  // the body: a flat pill standing in the membrane
  rr(ctx, x - stemW / 2, y - 6 * s, stemW, 26 * s, 8 * s);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - stemW / 2, y - 10 * s, stemW, 26 * s, 8 * s);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - stemW / 2 + 3 * s, y - 8 * s, stemW - 6 * s, 5 * s, 2.5 * s);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  // the antenna fan: small paddles up each side
  for (let i = 0; i < 3; i++) {
    for (const sd of [-1, 1]) {
      const yy = y - 14 * s - i * 8 * s;
      const xx = x + sd * (11 + i * 3.5) * s;
      ellipse(ctx, xx, yy, 6 * s, 3.4 * s, sd * 0.5);
      ctx.fillStyle = darken(col, 0.25);
      ctx.fill();
      ellipse(ctx, xx, yy - 1.6 * s, 6 * s, 3.4 * s, sd * 0.5);
      ctx.fillStyle = lighten(col, 0.2);
      ctx.fill();
    }
  }
  // the head with a face
  const hy = y - 40 * s, hr = 12 * s;
  ctx.beginPath();
  ctx.arc(x, hy + 2.5, hr, 0, TAU);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, hy, hr, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - hr * 0.34, hy - hr * 0.4, hr * 0.3, hr * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  const ink = darken(col, 0.78);
  for (const s2 of [-1, 1]) {
    ellipse(ctx, x + s2 * hr * 0.3, hy - hr * 0.02, hr * 0.11, hr * 0.15);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (o.mood === 'sad') ctx.arc(x, hy + hr * 0.5, hr * 0.24, 1.1 * Math.PI, 1.9 * Math.PI);
  else if (o.mood === 'happy') ctx.arc(x, hy + hr * 0.26, hr * 0.24, 0.12 * Math.PI, 0.88 * Math.PI);
  else ctx.arc(x, hy + hr * 0.34, hr * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** One puller of the short staircase: a small character that grabs electrons. */
export function drawPuller(ctx, c, x, y, r, col, strain = 0, t = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + r * 0.14, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  const ink = darken(col, 0.78);
  for (const s of [-1, 1]) {
    if (strain > 0.5) {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.46, y - r * 0.2);
      ctx.lineTo(x + s * r * 0.18, y + r * 0.02);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * r * 0.3, y - r * 0.04, r * 0.11, r * 0.15);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.32, r * 0.18, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The two pullers of the short staircase, in the membrane between the towers. */
export function drawStair(ctx, c, t, o = {}) {
  for (let i = 0; i < PULLERS.length; i++) {
    const p = PULLERS[i];
    drawPuller(ctx, c, p.x, p.y, 12, i === 0 ? c.s5 : c.s7, o.strain ?? 0, t);
  }
}

/** The ATP synthase's channel: a short barrel through the membrane, facing out. */
export function drawChannel(ctx, c) {
  const p = ringPoint(TURBINE_A, DISC.r);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(TURBINE_A);
  rr(ctx, -13, -15, 26, 30, 6);
  ctx.fillStyle = darken(c.s5, 0.4);
  ctx.fill();
  rr(ctx, -13, -15, 26, 27, 6);
  ctx.fillStyle = mix(c.s5, c.bgSurface, 0.25);
  ctx.fill();
  rr(ctx, -6, -13, 12, 23, 5);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  ctx.restore();
}

/** The carrier that fills with NADPH when a lifted electron lands on it. */
export function drawCarrier(ctx, c, x, y, fill, t, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.25, 1.25);
  ctx.translate(-x, -y);
  drawBucket(ctx, c, x, y, fill, o);
  ctx.restore();
}

/** A photon: a small zigzag of light arriving at a tower. */
export function drawPhoton(ctx, c, x, y, s, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  let up = true;
  for (let i = 0; i <= 4; i++) {
    const yy = y - i * 8 * s;
    const xx = x + (up ? 5 * s : -5 * s);
    if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    up = !up;
  }
  ctx.stroke();
  ctx.restore();
}

// -- Read-outs ------------------------------------------------------------------

/** A row of big read-outs on a card, same shape as V.7's strip. */
export function drawOut(ctx, c, cols, o = {}) {
  drawStrip(ctx, c, cols);
}

/** A small labelled box: part name plus a reading, for a side panel. */
export function drawBox(ctx, c, x, y, w, h, title, value, col, o = {}) {
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, title, x + w / 2, y + 17, { bg: col, size: 14 });
  if (value != null) {
    ctx.fillStyle = o.valueCol ?? c.label;
    ctx.font = font(c, 800, Math.round(20 * (o.pop ?? 1)), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(value), x + w / 2, y + h - 22);
  }
}

/** A chip in the margin, with a dashed leader to the thing it names. */
export function tag(ctx, c, text, cx, cy, at, col, side = 'left') {
  const box = pill(ctx, c, text, cx, cy, { bg: col, size: 14, align: side });
  const from = side === 'left' ? box.x0 : box.x0 + box.w;
  leader(ctx, from, cy, at.x, at.y, c.labelMuted, 0.85);
}

// -- The rig's geometry --------------------------------------------------------

export function towerAt(a) {
  return { x: DISC.x + Math.cos(a) * (DISC.r + 4), y: DISC.y + Math.sin(a) * (DISC.r + 4) };
}
export function turbinePoint() {
  return { x: DISC.x + Math.cos(TURBINE_A) * (DISC.r + 26), y: DISC.y + Math.sin(TURBINE_A) * (DISC.r + 26) };
}

/** Where the lifted electron sits in each phase, and how charged the disc is. */
export const TURN_S = { lift1: 0.7, fall1: 0.9, lift2: 0.7, land: 0.6, split: 1.0, flow: 1.3, spin: 0.9 };
export const TURN_NAMES = {
  lift: 'first lift', fall: 'ions pumped in', lift2: 'second lift',
  land: 'lands on the carrier', split: 'water torn: 4 more', flow: 'ions out', spin: 'coins',
};

/**
 * One turn of the light reactions, at four electrons: a photon lifts an
 * electron out of the first tower, it falls down the short staircase pumping
 * ions into the disc, a second photon lifts it higher and it lands on the
 * carrier, water is torn to fill the hole (four more ions and one oxygen off),
 * and the ions flow back out through the turbine, four to a coin. The turn ends
 * with two NADPH filled and one oxygen given off.
 *
 * step(d) returns the name of the phase that just ended. A leaky membrane sends
 * the ions out through a hole instead, so the wheel never turns.
 */
export class LightTurn {
  constructor() { this.reset(); }

  reset() {
    this.ph = 'idle';
    this.pt = 0;
    this.ex = DISC.x;
    this.ey = DISC.y;
    this.ions = 0;
    this.flow = 0;
    this.ncoins = 0;
    this.naph = 0;
    this.o2 = 0;
    this.spin = 0;
    this.leaked = 0;
    this.held = 0;        // seconds spent showing the finished turn
  }

  get busy() { return this.ph !== 'idle'; }

  start() {
    this.reset();
    this.ph = 'lift';
  }

  /** The turn already played: the state an explain beat opens on. */
  finish() {
    this.reset();
    this.ions = 0.1;
    this.flow = 1;
    this.ncoins = COINS_PER_TURN;
    this.naph = NADPH_PER_TURN;
    this.o2 = 1;
    this.spin = 2.2;
    this.ex = CARRIER_XY.x;
    this.ey = CARRIER_XY.y;
  }

  step(d) {
    if (!this.busy) return '';
    this.pt += d;
    const a = towerAt(TOWER_A), b = towerAt(TOWER_B);
    const mid = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - 52 };
    const end = (dur, next) => {
      if (this.pt < dur) return false;
      this.pt -= dur;
      this.ph = next;
      return true;
    };
    switch (this.ph) {
      case 'lift': {
        const u = Math.min(1, this.pt / TURN_S.lift1);
        this.ex = a.x; this.ey = a.y - 46 * outBack(u);
        if (end(TURN_S.lift1, 'fall')) return 'lift';
        break;
      }
      case 'fall': {
        const k = outBack(Math.min(1, this.pt / TURN_S.fall1));
        this.ex = a.x + (mid.x - a.x) * k;
        this.ey = a.y - 46 + (mid.y - a.y + 46) * k;
        this.ions = Math.min(STAIR_SHARE, (this.pt / TURN_S.fall1) * STAIR_SHARE);
        if (end(TURN_S.fall1, 'lift2')) return 'fall';
        break;
      }
      case 'lift2': {
        const k = outBack(Math.min(1, this.pt / TURN_S.lift2));
        this.ex = mid.x + (b.x - mid.x) * k;
        this.ey = mid.y + (b.y - 46 - mid.y) * k;
        if (end(TURN_S.lift2, 'land')) return 'lift2';
        break;
      }
      case 'land': {
        const u = Math.min(1, this.pt / TURN_S.land);
        this.ex = b.x + (CARRIER_XY.x - b.x) * u;
        this.ey = b.y - 46 + (CARRIER_XY.y - b.y + 46) * u;
        if (end(TURN_S.land, 'split')) { this.naph = NADPH_PER_TURN; return 'land'; }
        break;
      }
      case 'split': {
        const u = Math.min(1, this.pt / TURN_S.split);
        this.ions = STAIR_SHARE + u * (1 - STAIR_SHARE);
        this.o2 = u;
        if (end(TURN_S.split, 'flow')) return 'split';
        break;
      }
      case 'flow': {
        const u = Math.min(1, this.pt / TURN_S.flow);
        this.flow = u;
        this.spin = u * 9;
        this.ncoins = Math.floor(u * COINS_PER_TURN * 1.02);
        // the disc empties by exactly the charge each coin took
        this.ions = 1 - (this.ncoins * H_PER_ATP) / H_PER_TURN;
        if (end(TURN_S.flow, 'spin')) { this.ncoins = COINS_PER_TURN; return 'flow'; }
        break;
      }
      case 'spin':
        this.held += d;
        if (this.held > 0.8) { this.ph = 'idle'; return 'done'; }
        break;
      default:
        break;
    }
    return '';
  }

  /** The electron, the photons and the oxygen: everything that travels. */
  draw(ctx, c, t) {
    if (this.ph === 'lift' || this.ph === 'lift2') {
      const p = this.ph === 'lift' ? towerAt(TOWER_A) : towerAt(TOWER_B);
      drawPhoton(ctx, c, p.x, p.y - 44 + (this.pt % 0.3) * 22, 1.2, c.warning);
    }
    if (!this.busy) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.ex, this.ey + 3, 9, 0, TAU);
    ctx.fillStyle = alpha(c.bgDeep, 0.7);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(this.ex, this.ey, 9, 0, TAU);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ellipse(ctx, this.ex - 3, this.ey - 3, 3.4, 2, -0.5);
    ctx.fillStyle = lighten(c.warning, 0.5);
    ctx.fill();
    ctx.restore();
  }
}

export { drawWall, drawShelf, drawCard, drawBalance, grams, drawCoin, drawWheel, drawCarbon, drawBucket, pill, leader, font, mix, lighten, darken, alpha, rr, ellipse, outBack, mulberry32 };
