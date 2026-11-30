/**
 * BurnOKit - the Burn-o-meter bench, shared by the three L04-02-03 scenes:
 * the shelf of fuels with their real numbers (heat per gram, the average score
 * of their carbons, how many points that carbon falls when it burns), the
 * glass cup of water the heat is measured from, the holder each fuel burns in,
 * the scoreboard ladder, and the heat-per-gram plot.
 *
 * The numbers are the real ones, from complete combustion to carbon dioxide
 * and water. Everything on screen is derived from them, so the three scenes
 * can never disagree:
 *   fall      = 4 - score      (carbon dioxide sits at the top of the scoreboard)
 *   water rise = kJ / (250 g x 4.18 J per g per K), starting at 20 degrees C
 *
 * Not a scene: no class here extends StoryScene.
 */
import {
  rr, ellipse, pill, font, mix, alpha, darken, lighten, drawFlame, blob, outBack,
} from '../shared/StoryKit.js';
import { drawCardBox, heatCol, drawMolecule, MOLECULES } from '../shared/TugKit.js';

export { drawCardBox, drawMolecule, MOLECULES };

// -- The numbers -----------------------------------------------------------------

export const WATER_G = 250;        // the cup's mass, g
export const WATER_C = 4.18;       // J per g per K
export const T0 = 20;              // the water starts here, degrees C
export const SCORE_TOP = 4;        // carbon dioxide: nothing left to fall
export const KJ_MAX = 60;          // top of the heat-per-gram axis
export const KJ_TICK = 20;

/**
 * The shelf. kj = heat released per gram burned completely; score = the average
 * oxidation number of the carbons, from the III.3 scoreboard rule; cFrac = the
 * share of the gram that is carbon; oFrac = the share that is oxygen.
 */
export const FUELS = [
  { id: 'methane', label: 'methane', formula: 'CH4', kj: 55.5, score: -4.0, cFrac: 0.748, oFrac: 0, kind: 'tap', fam: 'hydrocarbon' },
  { id: 'octane', label: 'octane', formula: 'C8H18', kj: 47.9, score: -2.25, cFrac: 0.841, oFrac: 0, kind: 'lamp', fam: 'hydrocarbon' },
  { id: 'wax', label: 'wax', formula: 'C25H52', kj: 46.0, score: -2.08, cFrac: 0.851, oFrac: 0, kind: 'spoon', fam: 'hydrocarbon' },
  { id: 'spirit', label: 'spirit alcohol', short: 'spirit', formula: 'C2H5OH', kj: 29.7, score: -2.0, cFrac: 0.522, oFrac: 0.347, kind: 'lamp', fam: 'oxy' },
  { id: 'charcoal', label: 'charcoal', formula: 'C', kj: 32.8, score: 0, cFrac: 1.0, oFrac: 0, kind: 'spoon', fam: 'carbon' },
  { id: 'sugar', label: 'sugar', formula: 'C12H22O11', kj: 16.5, score: 0, cFrac: 0.421, oFrac: 0.514, kind: 'spoon', fam: 'oxy' },
  { id: 'co', label: 'carbon monoxide', short: 'CO', formula: 'CO', kj: 10.1, score: 2.0, cFrac: 0.429, oFrac: 0.571, kind: 'tap', fam: 'oxy' },
];

/** The one the what-if is about: it has no hydrogen at all and nothing to fall. */
export const CO2 = { id: 'co2', label: 'carbon dioxide', formula: 'CO2', kj: 0, score: 4, cFrac: 0.273, oFrac: 0.727, kind: 'spoon', fam: 'spent' };

export const ALL_FUELS = [...FUELS, CO2];

export function fuelById(id) {
  return ALL_FUELS.find((f) => f.id === id) ?? FUELS[0];
}

/** Whole numbers stay whole; the rest keep one decimal, so nothing is rounded away. */
export function kjText(v) {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

/** Points the average carbon falls when it reaches carbon dioxide. */
export function fallOf(f) {
  return Math.round((SCORE_TOP - f.score) * 100) / 100;
}

/** Degrees the cup of water rises, and the temperature it ends at. */
export function riseOf(f) {
  return (f.kj * 1000) / (WATER_G * WATER_C);
}
export function endTemp(f) {
  return T0 + riseOf(f);
}

/** -2.1, 0, +4 - with a real minus sign. */
export function scoreText(v) {
  const r = Math.round(v * 10) / 10;
  if (r === 0) return '0';
  const s = Math.abs(r);
  const body = Number.isInteger(s) ? String(s) : s.toFixed(1);
  return (r > 0 ? '+' : '\u2212') + body;
}

export function fuelCol(c, f) {
  return heatCol(c, f.kj / KJ_MAX);
}

/** Charcoal's own grey, lifted enough to be a chip background in both themes. */
export function charCol(c) {
  return mix(c.waste, c.label, 0.5);
}

/** The family key, for the panels that group fuels rather than rank them. */
export function famCol(c, f) {
  if (f.fam === 'hydrocarbon') return c.s1;
  if (f.fam === 'carbon') return c.waste;
  if (f.fam === 'spent') return c.labelMuted;
  return c.s3;
}

// -- The cup of water -------------------------------------------------------------

/**
 * The glass cup of water. k = how full (0..1 of the water column). hot = 0..1,
 * which puts bubbles in it and steam over it. Real glass: a rim, a highlight,
 * one cushion shade.
 */
export function drawCup(ctx, c, x, y, w, h, k, hot, t) {
  const wall = mix(c.glass, c.bgSurface, 0.35);
  const base = y + h;
  rr(ctx, x, y - 5, w, 9, 4);
  ctx.fillStyle = lighten(wall, 0.35);
  ctx.fill();
  // Water, with a wavy top.
  const wy = base - 8 - (h - 24) * Math.max(0, Math.min(1, k));
  ctx.save();
  rr(ctx, x, y, w, h, 9);
  ctx.clip();
  ctx.fillStyle = alpha(c.water, 0.5);
  ctx.fillRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x, wy);
  for (let px = 0; px <= w; px += 10) ctx.lineTo(x + px, wy + 2.2 * Math.sin(px * 0.06 + t * 2.2));
  ctx.lineTo(x + w, base);
  ctx.lineTo(x, base);
  ctx.closePath();
  ctx.fillStyle = c.water;
  ctx.fill();
  ellipse(ctx, x + w * 0.34, wy + 6, w * 0.26, 5);
  ctx.fillStyle = alpha(lighten(c.water, 0.55), 0.55);
  ctx.fill();
  // Bubbles only while it is actually heating.
  if (hot > 0.02) {
    ctx.save();
    ctx.globalAlpha = hot;
    for (let i = 0; i < 7; i++) {
      const u = (t * 0.7 + i * 0.37) % 1;
      const bx = x + 14 + ((i * 29) % (w - 28));
      const by = base - 10 - u * (base - wy - 14);
      ctx.beginPath();
      ctx.arc(bx, by, 2.4 + (i % 3), 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.water, 0.65);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
  // Glass in front of the water.
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = alpha(c.glass, 0.14);
  ctx.fill();
  ctx.strokeStyle = wall;
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, x + 7, y + 9, 9, h - 26, 4.5);
  ctx.fillStyle = alpha(lighten(c.glass, 0.5), 0.6);
  ctx.fill();
  // Steam.
  if (hot > 0.05) {
    ctx.save();
    ctx.globalAlpha = hot;
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.45 + i / 3) % 1;
      const sx = x + w * 0.3 + i * (w * 0.2);
      const sy = y - 12 - u * 42;
      ctx.globalAlpha = hot * Math.sin(u * Math.PI) * 0.75;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + 7, sy - 9, sx, sy - 18);
      ctx.strokeStyle = lighten(c.glass, 0.4);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }
  return { top: y, base, waterTop: wy };
}

/** A proper thermometer: a glass tube, a bulb, a mercury column and two ticks. */
export function drawTherm(ctx, c, x, yTop, h, k, col) {
  const glass = mix(c.glass, c.bgSurface, 0.3);
  const r = 14;
  const yBot = yTop + h;
  rr(ctx, x - 7, yTop, 14, h - r + 8, 7);
  ctx.fillStyle = alpha(c.glass, 0.16);
  ctx.fill();
  ctx.strokeStyle = glass;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, yBot - r + 6, r, 0, Math.PI * 2);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, yBot - r + 8, r - 4, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, col, 0.25);
  ctx.fill();
  const kk = Math.max(0, Math.min(1, k));
  const top = yBot - (h - 10) * kk;
  if (kk > 0.005) {
    rr(ctx, x - 4, top, 8, yBot - 6 - top, 4);
    ctx.fillStyle = col;
    ctx.fill();
  }
  rr(ctx, x - 4, top, 3, yBot - 8 - top, 2);
  ctx.fillStyle = alpha(lighten(col, 0.55), 0.8);
  ctx.fill();
  for (const f of [0.5]) {
    ctx.strokeStyle = alpha(c.labelMuted, 0.8);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 9, yTop + (h - 10) * f);
    ctx.lineTo(x + 18, yTop + (h - 10) * f);
    ctx.stroke();
  }
}

// -- The holder and the fuel ------------------------------------------------------

/** An empty spoon, bowl centred at (x, y). */
export function drawSpoon(ctx, c, x, y) {
  const steel = mix(c.labelMuted, c.bgSurface, 0.1);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.06);
  rr(ctx, 16, -5, 62, 10, 5);
  ctx.fillStyle = darken(steel, 0.35);
  ctx.fill();
  rr(ctx, 16, -7, 62, 10, 5);
  ctx.fillStyle = steel;
  ctx.fill();
  ellipse(ctx, 4, 5, 27, 17);
  ctx.fillStyle = darken(steel, 0.4);
  ctx.fill();
  ellipse(ctx, 0, 0, 27, 17);
  ctx.fillStyle = steel;
  ctx.fill();
  ellipse(ctx, -8, -6, 11, 5.5, -0.35);
  ctx.fillStyle = alpha(lighten(steel, 0.5), 0.8);
  ctx.fill();
  ctx.restore();
}

/** A little spirit lamp, for the two liquid fuels. */
function drawLamp(ctx, c, x, y, t, lit) {
  const brass = mix(c.s2, c.waste, 0.45);
  rr(ctx, x - 26, y + 4, 52, 30, 9);
  ctx.fillStyle = darken(brass, 0.35);
  ctx.fill();
  rr(ctx, x - 26, y, 52, 30, 9);
  ctx.fillStyle = brass;
  ctx.fill();
  rr(ctx, x - 19, y + 6, 38, 17, 5);
  ctx.fillStyle = mix(c.water, c.glass, 0.4);
  ctx.fill();
  ellipse(ctx, x, y + 6, 19, 5);
  ctx.fillStyle = lighten(mix(c.water, c.glass, 0.3), 0.4);
  ctx.fill();
  rr(ctx, x - 12, y - 12, 24, 14, 5);
  ctx.fillStyle = darken(brass, 0.2);
  ctx.fill();
  ctx.strokeStyle = darken(c.waste, 0.2);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - 10);
  ctx.lineTo(x, y - 20);
  ctx.stroke();
  if (lit > 0) drawFlame(ctx, c, x, y - 20, 0.5 * lit, t);
}

/** A gas cylinder, for the two gaseous fuels: a tank, a valve and a short nozzle. */
function drawTap(ctx, c, x, y, t, lit) {
  const tank = mix(c.labelMuted, c.bgSurface, 0.2);
  const band = c.s6;
  rr(ctx, x - 16, y + 12, 32, 10, 5);
  ctx.fillStyle = darken(tank, 0.4);
  ctx.fill();
  rr(ctx, x - 16, y + 6, 32, 10, 5);
  ctx.fillStyle = darken(tank, 0.15);
  ctx.fill();
  rr(ctx, x - 15, y - 18, 30, 30, 12);
  ctx.fillStyle = darken(tank, 0.4);
  ctx.fill();
  rr(ctx, x - 15, y - 22, 30, 30, 12);
  ctx.fillStyle = tank;
  ctx.fill();
  rr(ctx, x - 15, y - 6, 30, 9, 4);
  ctx.fillStyle = band;
  ctx.fill();
  rr(ctx, x - 10, y - 18, 7, 22, 3.5);
  ctx.fillStyle = alpha(lighten(tank, 0.55), 0.7);
  ctx.fill();
  rr(ctx, x - 6, y - 32, 12, 12, 4);
  ctx.fillStyle = darken(tank, 0.25);
  ctx.fill();
  rr(ctx, x - 3, y - 38, 6, 8, 3);
  ctx.fillStyle = darken(tank, 0.1);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 13, y - 34, 8, 0, Math.PI * 2);
  ctx.fillStyle = darken(band, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 13, y - 37, 8, 0, Math.PI * 2);
  ctx.fillStyle = band;
  ctx.fill();
  if (lit > 0) drawFlame(ctx, c, x, y - 40, 0.6 * lit, t);
}

/** The substance itself, on its own: what the bowl, the lamp or the tank holds. */
export function drawPile(ctx, c, f, x, y, t) {
  if (f.id === 'co2') return;   // a gas: there is nothing to pile up
  if (f.id === 'wax') {
    blob(ctx, x, y + 2, 21, 12, 7, 0.07, t * 1.4);
    ctx.fillStyle = darken(mix(c.labelMuted, c.s2, 0.45), 0.3);
    ctx.fill();
    blob(ctx, x, y - 2, 21, 12, 7, 0.07, t * 1.4);
    ctx.fillStyle = mix(c.labelMuted, c.s2, 0.45);
    ctx.fill();
    ellipse(ctx, x - 8, y - 6, 7, 3.4, -0.4);
    ctx.fillStyle = alpha(lighten(c.s2, 0.6), 0.75);
    ctx.fill();
    return;
  }
  if (f.id === 'sugar') {
    const g = lighten(c.labelMuted, 0.55);
    for (let i = 0; i < 7; i++) {
      const a = i * 1.9, r = 5 + (i % 3) * 5;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.6;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);
      rr(ctx, -3, -3, 9, 9, 2.5);
      ctx.fillStyle = darken(g, 0.4);
      ctx.fill();
      rr(ctx, -4, -4, 8, 8, 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    }
    return;
  }
  if (f.id === 'charcoal') {
    const ch = darken(c.waste, 0.42);
    for (const [dx, dy, r] of [[-11, 0, 8], [4, -4, 7], [11, 4, 6]]) {
      blob(ctx, x + dx, y + dy, r, r * 0.8, 6, 0.1, dx);
      ctx.fillStyle = darken(ch, 0.3);
      ctx.fill();
      blob(ctx, x + dx, y + dy - 2, r, r * 0.8, 6, 0.1, dx);
      ctx.fillStyle = ch;
      ctx.fill();
      ellipse(ctx, x + dx - r * 0.3, y + dy - r * 0.5, r * 0.3, r * 0.18, -0.4);
      ctx.fillStyle = alpha(lighten(ch, 0.5), 0.7);
      ctx.fill();
    }
    return;
  }
  if (f.kind === 'lamp') {
    // A liquid fuel fills the lamp's reservoir; drawFuel draws the lamp itself.
    ellipse(ctx, x, y, 19, 8);
    ctx.fillStyle = darken(mix(c.water, c.glass, 0.25), 0.3);
    ctx.fill();
    ellipse(ctx, x, y - 2, 19, 8);
    ctx.fillStyle = mix(c.water, c.glass, 0.25);
    ctx.fill();
    return;
  }
}

/** The fuel in whatever holder it needs, holder included. lit = 0..1 flame. */
export function drawFuel(ctx, c, f, x, y, t, o = {}) {
  const lit = o.lit ?? 0;
  if (f.kind === 'lamp') { drawLamp(ctx, c, x, y, t, lit); return; }
  if (f.kind === 'tap') { drawTap(ctx, c, x, y, t, lit); return; }
  drawSpoon(ctx, c, x, y);
  drawPile(ctx, c, f, x - 2, y - 4, t);
}

/** A chilled, fogging, empty spoon: carbon dioxide is a gas, so there is nothing on it. */
export function drawCO2Spoon(ctx, c, x, y, t) {
  drawSpoon(ctx, c, x, y);
  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x - 2, y - 4, 19, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    const u = (t * 0.4 + i / 5) % 1;
    const px = x - 14 + i * 8, py = y - 16 - u * 34;
    ctx.beginPath();
    ctx.arc(px + 4 * Math.sin(u * 6 + i), py, 5 + u * 7, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.glass, 0.3 * (1 - u));
    ctx.fill();
  }
}

// -- The scoreboard ----------------------------------------------------------------

/** x of a score value on a ladder drawn from x0 (-4) to x1 (+4). */
export function scoreX(x0, x1, s) {
  return x0 + ((s + 4) / 8) * (x1 - x0);
}

/**
 * The scoreboard: a track from -4 to +4, the carbon's marker at `at`, the carbon
 * dioxide end marked, and the fall drawn as a growing bar under the track.
 * o: { x0, x1, y, h, at, from, k (0..1 how far it has travelled), label,
 *      showTicks, tickY, tickSize, now (the live score to print, or null) }
 */
export function drawLadder(ctx, c, o) {
  const { x0, x1, y, h = 14 } = o;
  const at = o.at ?? 0;
  const from = o.from ?? at;
  rr(ctx, x0, y, x1 - x0, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
  ctx.fill();
  rr(ctx, x0, y, x1 - x0, 5, 3);
  ctx.fillStyle = alpha(lighten(c.stroke, 0.15), 0.55);
  ctx.fill();
  if (o.showTicks !== false) {
    for (const v of [-4, -2, 0, 2, 4]) {
      const x = scoreX(x0, x1, v);
      ctx.strokeStyle = alpha(c.stroke, 0.9);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y + h + 2);
      ctx.lineTo(x, y + h + 7);
      ctx.stroke();
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, o.tickSize ?? 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(scoreText(v), x, (o.tickY ?? y + h + 20));
    }
  }
  // Carbon dioxide end: the floor, drawn as a warm post so it reads as "spent".
  const xTop = scoreX(x0, x1, SCORE_TOP);
  rr(ctx, xTop - 5, y - 9, 10, h + 18, 5);
  ctx.fillStyle = darken(c.waste, 0.15);
  ctx.fill();
  rr(ctx, xTop - 5, y - 11, 10, h + 18, 5);
  ctx.fillStyle = c.flame;
  ctx.fill();
  // The fall: a bar from where the carbon started to the carbon dioxide end.
  const xFrom = scoreX(x0, x1, from);
  const k = Math.max(0, Math.min(1, o.k ?? 1));
  const bx = xFrom + 3, bw = Math.max(0, (xTop - xFrom) * k - 3);
  if (bw > 2) {
    rr(ctx, bx, y + h + 13, bw, 9, 4.5);
    ctx.fillStyle = c.flame;
    ctx.fill();
  }
  // The carbon's marker: a little ball, in the colour of a carbon atom.
  const xAt = xFrom + (xTop - xFrom) * k;
  const ball = mix(c.waste, c.labelMuted, 0.45);
  ctx.beginPath();
  ctx.arc(xAt, y + h / 2 + 3, 12, 0, Math.PI * 2);
  ctx.fillStyle = darken(ball, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(xAt, y, 12, 0, Math.PI * 2);
  ctx.fillStyle = ball;
  ctx.fill();
  ellipse(ctx, xAt - 4, y - 4.5, 4.5, 2.6, -0.5);
  ctx.fillStyle = alpha(lighten(ball, 0.6), 0.9);
  ctx.fill();
  if (o.now != null) {
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, o.nowSize ?? 16);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scoreText(o.now), xAt, y - 24);
  }
  return { xFrom, xTop, xAt };
}

/** A pill with a value that eases in; the one call every scene uses for results. */
export function pop(ctx, c, text, x, y, bg, age, at, o = {}) {
  const q = outBack(Math.max(0, Math.min(1, (age - at) / 0.35)));
  if (q <= 0) return null;
  return pill(ctx, c, text, x, y, { bg, size: o.size ?? 15, align: o.align, scale: q, alpha: Math.min(1, q * 2) });
}

/** A small bar with its number, for the panels that compare two or three fuels. */
export function drawBar(ctx, c, o) {
  const { x, y, w, h, k, col } = o;
  rr(ctx, x, y + 4, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  const inner = w - 14;
  rr(ctx, x + 7, y + 7, inner, h - 14, 6);
  ctx.fillStyle = c.raised;
  ctx.fill();
  const kk = Math.max(0, Math.min(1, k));
  if (kk > 0.01) {
    rr(ctx, x + 7, y + 7, Math.max(10, inner * kk), h - 14, 6);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, x + 7, y + 7, Math.max(10, inner * kk), (h - 14) * 0.4, 6);
    ctx.fillStyle = alpha(lighten(col, 0.45), 0.55);
    ctx.fill();
  }
  return { x: x + 7, w: inner };
}

/**
 * One comparison row: the fuel's name as a chip on the left, a bar of its share
 * of `full` in the middle, and the number right-aligned. Panels that compare two
 * or three fuels are made of these.
 */
export function drawRowBar(ctx, c, o) {
  const y = o.y, k = Math.max(0, Math.min(1, o.k ?? 0));
  pill(ctx, c, o.name, 24, y, { bg: o.chip ?? c.labelMuted, size: 14, align: 'left' });
  const bx = 118, bw = 136;
  rr(ctx, bx, y - 14, bw, 28, 9);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.45);
  ctx.fill();
  if (k > 0.01) {
    rr(ctx, bx, y - 14, Math.max(12, bw * k), 28, 9);
    ctx.fillStyle = o.col;
    ctx.fill();
    rr(ctx, bx, y - 14, Math.max(12, bw * k), 10, 6);
    ctx.fillStyle = alpha(lighten(o.col, 0.45), 0.6);
    ctx.fill();
  }
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 24, true);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.value ?? '', 318, y + 1);
}

// -- The plot ------------------------------------------------------------------------

/** Where a fuel's dot sits inside a plot box. */
export function plotXY(box, f) {
  return {
    x: scoreX(box.x0, box.x1, f.score),
    y: box.y1 - (f.kj / KJ_MAX) * (box.y1 - box.y0),
  };
}

/** Hand-placed so seven chips never collide at the real data positions. */
const LABELS = {
  methane: [16, 0, 'left'], octane: [-6, 0, 'right'], wax: [14, 0, 'left'],
  spirit: [-6, 0, 'right'], charcoal: [14, 0, 'left'], sugar: [-6, 0, 'right'], co: [14, 0, 'left'],
};

/**
 * Heat per gram against the carbon's score. pts = fuels burnt so far (each may
 * carry an age for its pop), ghosts draws a dashed ring where a fuel has not
 * been burnt yet. Returns nothing; the pips are the scene's business.
 */
export function drawPlot(ctx, c, box, pts, o = {}) {
  const pad = o.pad ?? 0;
  const sx = (v) => scoreX(box.x0 + pad, box.x1 - pad, v);
  const g = alpha(c.stroke, 0.55);
  for (let k = KJ_TICK; k <= KJ_MAX; k += KJ_TICK) {
    const y = box.y1 - (k / KJ_MAX) * (box.y1 - box.y0);
    ctx.strokeStyle = g;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(box.x0, y);
    ctx.lineTo(box.x1, y);
    ctx.stroke();
  }
  if (o.ghosts) {
    for (const f of o.ghosts) {
      const p = { x: sx(f.score), y: plotXY(box, f).y };
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = alpha(c.labelMuted, 0.6);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  for (const pt of pts) {
    const f = pt.fuel ?? pt;
    const p = { x: sx(f.score), y: plotXY(box, f).y };
    const age = pt.age ?? 1;
    const s = outBack(Math.max(0, Math.min(1, age / 0.35)));
    if (s <= 0) continue;
    const col = fuelCol(c, f);
    const r = 9 * s;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 3, r, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.bgDeep, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, p.x - r * 0.3, p.y - r * 0.35, r * 0.3, r * 0.2, -0.5);
    ctx.fillStyle = alpha(lighten(col, 0.6), 0.9);
    ctx.fill();
    const l = LABELS[f.id] ?? [14, 0, 'left'];
    const txt = f.short ?? f.label;
    const w = pill(ctx, c, txt, p.x + (l[2] === 'right' ? l[0] : l[0]), p.y + l[1], {
      bg: col, size: 14, align: l[2], scale: s,
    });
    // A dot on the leader so the chip reads as belonging to the point.
    if (l[2] === 'right') {
      ctx.beginPath();
      ctx.arc(p.x + l[0] + 6, p.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x + l[0] - 6, p.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }
    void w;
  }
  // Axes.
  ctx.strokeStyle = alpha(c.labelMuted, 0.7);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(box.x0, box.y0 - 10);
  ctx.lineTo(box.x0, box.y1);
  ctx.lineTo(box.x1, box.y1);
  ctx.stroke();
  for (const v of [-4, -2, 0, 2, 4]) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scoreText(v), sx(v), box.y1 + 20);
  }
}

/** A pocket of dal with an oil layer riding on it. */
export function drawOilOnDal(ctx, c, x, y, w, h, t) {
  const glass = mix(c.glass, c.bgSurface, 0.35);
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = alpha(c.broth, 0.85);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const px = x + 16 + ((i * 41) % (w - 32));
    ellipse(ctx, px, y + h * 0.6 + (i % 3) * 12, 9, 3.4, (i % 2 ? 1 : -1) * 0.2);
    ctx.fillStyle = alpha(darken(c.broth, 0.22), 0.5);
    ctx.fill();
  }
  // The oil lens, bobbing.
  const bob = 2.2 * Math.sin(t * 1.7);
  ellipse(ctx, x + w / 2, y + 13 + bob, w * 0.4, 8);
  ctx.fillStyle = darken(c.warning, 0.3);
  ctx.fill();
  ellipse(ctx, x + w / 2, y + 10 + bob, w * 0.4, 8);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ellipse(ctx, x + w / 2 - 8, y + 8 + bob, w * 0.15, 3, -0.15);
  ctx.fillStyle = alpha(lighten(c.warning, 0.55), 0.85);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = alpha(c.glass, 0.12);
  ctx.fill();
  ctx.strokeStyle = glass;
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, x + 7, y + 10, 8, h - 26, 4);
  ctx.fillStyle = alpha(lighten(c.glass, 0.5), 0.5);
  ctx.fill();
}

/** A water molecule with its partial charges, for the beat that contrasts it. */
export function drawChargedWater(ctx, c, x, y, k) {
  drawMolecule(ctx, c, MOLECULES.water, x, y, [0, 0], 0, { scale: k });
  pill(ctx, c, '+', x - 168 * k, y + 88 * k, { bg: c.s6, size: 14 });
  pill(ctx, c, '\u2212', x, y - 96 * k, { bg: c.s1, size: 14 });
}
