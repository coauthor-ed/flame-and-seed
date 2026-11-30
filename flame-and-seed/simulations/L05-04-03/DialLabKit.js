/**
 * DialLabKit - the dial lab of L05-04-03 (The dial lab). One shared model behind
 * three scenes: DialLabScene (observe), -labelled (explain) and -boiled-seed (the
 * what-if). All three are the same bench, the same glass, the same enzyme.
 *
 *   ENZ, MOLS   the four enzymes the lab holds, the pH and temperature each one
 *               likes, and the three small molecules in the inhibitor bin.
 *   rateAt etc  the model: collisions rise about 2x per 9 degrees, and past the
 *               optimum the fold is all that is left to fall, in a straight line
 *               to nothing at the temperature where the chain tangles. pH is a
 *               bell around the charge the pocket needs.
 *   T_LADDER, P_LADDER   the two runs the slide asks for.
 *   Lab         the model object: the dials, the recorders, the sweep, the
 *               cool-back run, and the log the scenes print.
 *   LAB, SEEDLAB   where everything sits in the 680 x 520 design space.
 *   drawBath, drawEnzyme, drawSubstrate, drawMolecule, drawThermometer,
 *   drawDial, drawPlot, drawRecord   the drawn parts.
 *
 * Not a scene: no class here extends a simulation base. Re-exports StoryKit.
 */
import {
  W, H, alpha, mix, lighten, darken, rr, ellipse, blob, font, pill, popAt,
  mulberry32, drawWall, drawShelf, drawCard, leader, sparkle, drawFlame,
} from '../shared/StoryKit.js';
import { drawCoin, valleyCurve, drawValley, drawEnergyBars } from '../shared/HillKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';

export * from '../shared/StoryKit.js';
export { drawCoin, valleyCurve, drawValley, drawEnergyBars, drawSeed };

// -- The enzymes ---------------------------------------------------------------

/**
 * One enzyme: the temperature its fold likes best (optT), the temperature where
 * the chain tangles for good (denT), the pH its charged side chains need (optPH)
 * and how sharply that pH matters (pw). Cuts per second are counted at the top of
 * the ladder, so every curve has the same height and only its shape is compared.
 */
export const ENZ = {
  human: {
    id: 'human', name: 'a human enzyme', short: 'human', col: 's1',
    optT: 37, denT: 60, optPH: 7, pw: 1.7, peak: 250,
  },
  gut: {
    id: 'gut', name: 'a gut enzyme', short: 'gut', col: 's3',
    optT: 37, denT: 60, optPH: 8, pw: 1.7, peak: 250,
  },
  stomach: {
    id: 'stomach', name: 'a stomach enzyme', short: 'stomach', col: 's4',
    optT: 37, denT: 60, optPH: 2, pw: 1.7, peak: 250,
  },
  hot: {
    id: 'hot', name: 'a hot-spring enzyme', short: 'hot spring', col: 's8',
    optT: 80, denT: 92, optPH: 7, pw: 1.7, peak: 1500,
  },
};
export const ENZ_IDS = ['human', 'gut', 'stomach', 'hot'];

/** The three small molecules in the bin. jam is the share of the rate they take. */
export const MOLS = [
  { id: 'wedge', name: 'wedge', jam: 0.35, kind: 'medicine', col: 's2' },
  { id: 'bar', name: 'bar', jam: 0.6, kind: 'medicine', col: 's5' },
  { id: 'ring', name: 'ring', jam: 0.85, kind: 'poison', col: 's6' },
];
export const MOL_IDS = MOLS.map((m) => m.id);
export const molOf = (id) => MOLS.find((m) => m.id === id) || null;

// -- The model -----------------------------------------------------------------

/** The fold, 1 while the chain is right and 0 once it has tangled for good. */
export function foldAt(e, T) {
  if (T <= e.optT) return 1;
  if (T >= e.denT) return 0;
  return (e.denT - T) / (e.denT - e.optT);
}

/** Collisions alone: about double for every 9 degrees, straight Arrhenius. */
export function collideAt(e, T) { return Math.pow(2, (T - e.optT) / 9); }

/** The charged side chains: a bell of the pH the pocket needs. */
export function phAt(e, pH) {
  const d = (pH - e.optPH) / e.pw;
  return Math.exp(-d * d);
}

/** The human enzyme is the reference count; the cut cycle is timed against it. */
export const PEAK_CUTS = 250;

/** Cuts per second at T and pH, before the inhibitor bin. Each enzyme has its
 *  own count at its own best conditions; the shape is what the curves compare. */
export function rateAt(e, T, pH) {
  return e.peak * collideAt(e, T) * foldAt(e, T) * phAt(e, pH);
}

/** Cuts per second with a molecule sitting in the pocket. */
export function cutsWithJam(rate, mol) { return rate * (1 - (mol ? mol.jam : 0)); }

/**
 * The slowed cut cycle, as a pure function of the scene clock, so it is
 * decoration and never model state. u 0..0.78 is the substrate going in; past
 * 0.78 the cut lands. Nothing moves at all when the rate is zero or a molecule
 * is sitting in the pocket.
 */
export function cutCycle(t, rate, mol) {
  if (mol || rate <= 0) return { u: 0, period: 0, inU: 0, cutting: false };
  const period = 0.5 + 1.3 * (1 - Math.min(1, rate / PEAK_CUTS));
  const u = (t / period) % 1;
  return {
    u, period,
    inU: Math.min(1, u / 0.78),
    cutting: u > 0.78,
  };
}

/** The whole ladder, rounded: the numbers a real readout would print. */
export const cuts = (e, T, pH, mol) => Math.round(cutsWithJam(rateAt(e, T, pH), mol));

/** Which pH this enzyme would like best, for the dial's green band. */
export function phSpan(e) { return [e.optPH - 2, e.optPH + 2]; }

/** The temperature run: 0 to 80 in steps, with 37 in it because it is the one. */
export const T_LADDER = [0, 10, 20, 30, 37, 40, 50, 60, 70, 80];
/** The hot-spring run runs on past 80, to 100, so the curve turns over in the plot. */
export const HOT_LADDER = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
/** The pH run: 1 to 12. */
export const P_LADDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** The temperature the enzyme will not come back from. */
export const T_BACK = 37;

/**
 * Which recorded pH curve a run writes to. The stomach enzyme keeps the second
 * slot and every other enzyme the first, so the gut curve is always drawn in the
 * gut's colour however many times a run is redone, and whatever the last beat
 * left in the arrays cannot push a curve into the wrong one.
 */
export const phSlot = (enzId) => (enzId === 'stomach' ? 'pRun2' : 'pRun');

// -- Where things sit ----------------------------------------------------------

/** The lab bench: the glass on the left, the chart and the log on the right. */
export const LAB = {
  shelfY: 298,
  bath: { x: 26, y: 72, w: 240, h: 220 },
  read: { x: 26, y: 308, w: 240, h: 70 },
  dialT: { cx: 92, cy: 456, r: 40 },
  dialP: { cx: 208, cy: 456, r: 40 },
  plot: { x: 292, y: 62, w: 376, h: 268 },
  log: { x: 292, y: 340, w: 376, h: 166 },
  area: { x0: 352, y0: 116, x1: 650, y1: 282 },
  yMax: 260,
};

/** Two charts side by side, for the two optima of the explain scene. */
export const TWOPLOT = {
  a: { box: { x: 24, y: 74, w: 306, h: 300 }, area: { x0: 86, y0: 128, x1: 306, y1: 330 } },
  b: { box: { x: 350, y: 74, w: 306, h: 300 }, area: { x0: 412, y0: 128, x1: 632, y1: 330 } },
};

/** The big glass the inhibitor and induced-fit beats are drawn in. */
export const ZOOM = { x: 44, y: 86, w: 592, h: 276 };

/** The boiled seed's bench: the pot, the dial, the bars and the valley. */export const SEEDLAB = {
  shelfY: 332,
  pot: { x: 34, y: 84, w: 224, h: 212 },
  dialT: { cx: 146, cy: 408, r: 42 },
  bars: { x: 316, y: 84, w: 348, h: 176 },
  valley: { x: 316, y: 268, w: 348, h: 162 },
  curve: { x: 326, y: 306, w: 328, h: 74 },
  predY: 472,
  predX: [110, 300, 490],
  predW: 168,
};
// -- The bath ------------------------------------------------------------------

/** The bath's colour: opaque, so anything on it keeps its contrast. */
export function bathCol(c) { return mix(c.bgDeep, c.water, 0.2); }

/**
 * The glass of the dial lab: a cushion, the glass, the water, the loose hydrogen
 * ions for the pH, a slow surface and the rim on top. o: { t, ph, ripple, ions }
 */
export function drawBath(ctx, c, box, o = {}) {
  const t = o.t ?? 0;
  const ph = o.ph ?? 7;
  ctx.save();
  rr(ctx, box.x + 3, box.y + 8, box.w, box.h, 15);
  ctx.fillStyle = darken(c.bgSurface, 0.5);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 15);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.24);
  ctx.fill();
  rr(ctx, box.x + 9, box.y + 9, box.w - 18, box.h - 18, 11);
  ctx.fillStyle = bathCol(c);
  ctx.fill();
  rr(ctx, box.x + 14, box.y + 14, box.w - 28, (box.h - 28) * 0.26, 8);
  ctx.fillStyle = mix(bathCol(c), c.glass, 0.14);
  ctx.fill();
  // the loose hydrogen ions: more of them the lower the pH, in a log-ish spread
  const n = o.ions ?? Math.max(0, Math.round((13 - ph) * 1.5));
  const rnd = mulberry32(4242);
  ctx.save();
  rr(ctx, box.x + 9, box.y + 9, box.w - 18, box.h - 18, 11);
  ctx.clip();
  for (let i = 0; i < n; i++) {
    const u = 0.1 + 0.8 * rnd(), v = 0.12 + 0.78 * rnd();
    const x = box.x + 20 + (box.w - 40) * u;
    const drift = Math.sin(t * 1.1 + i * 2.1) * 3;
    const y = box.y + 22 + (box.h - 44) * v + drift;
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.accent, c.bgDeep, 0.15);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 1, y - 1, 1.2, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.accent, 0.6);
    ctx.fill();
  }
  ctx.restore();
  // the surface, riding slowly
  ctx.strokeStyle = mix(c.water, c.bgDeep, 0.3);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const yy = box.y + 18 + i * 10 + Math.sin(t * 0.9 + i * 2 + (o.ripple ?? 0)) * 1.5;
    ctx.beginPath();
    for (let k = 0; k <= 10; k++) {
      const px = box.x + 14 + ((box.w - 28) * k) / 10;
      ctx.lineTo(px, yy + Math.sin(k * 0.9 + t * 1.6 + i) * 1.8);
    }
    ctx.stroke();
  }
  // the rim last, so it sits on top of everything in the glass
  rr(ctx, box.x, box.y, box.w, box.h, 15);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, box.x + 9, box.y + 9, box.w - 18, box.h - 18, 11);
  ctx.strokeStyle = alpha(c.water, 0.4);
  ctx.lineWidth = 2;
  ctx.stroke();
  // a highlight down the left wall
  ctx.beginPath();
  ctx.moveTo(box.x + 15, box.y + box.h * 0.55);
  ctx.lineTo(box.x + 15, box.y + 26);
  ctx.quadraticCurveTo(box.x + 15, box.y + 15, box.x + 28, box.y + 15);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.5);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

/**
 * The enzyme: a big soft body with a cleft for the pocket, a face, and the fold
 * showing. o: {
 *   t, col, fold 0..1 (how much of the fold is left), r, face 'happy'|'strain'|'dead',
 *   close 0..1 (the induced fit: how far the pocket lips have come together),
 *   jam  (a small-molecule id sitting in the pocket), sub 0..1 (substrate in the mouth)
 * }
 */
export function drawEnzyme(ctx, c, x, y, r, o = {}) {
  const t = o.t ?? 0;
  const fold = o.fold ?? 1;
  const col = o.col ?? c.s1;
  const face = o.face ?? (fold < 0.15 ? 'dead' : fold < 0.7 ? 'strain' : 'happy');
  const close = o.close ?? 0;
  // the body: rounder with the fold, slumped and lumpy without it
  const rx = r * (1 + 0.06 * Math.sin(t * 2.2));
  const ry = r * (0.88 + 0.05 * fold) * (1 + 0.03 * Math.sin(t * 2.9 + 1));
  const wob = 0.05 + 0.12 * (1 - fold);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // cushion
  blob(ctx, x + 3, y + 6, rx, ry, 7, wob, t * 1.4);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  // body
  blob(ctx, x, y, rx, ry, 7, wob, t * 1.4);
  ctx.fillStyle = fold < 0.15 ? mix(col, c.waste, 0.5) : col;
  ctx.fill();
  // highlight
  ellipse(ctx, x - rx * 0.36, y - ry * 0.44, rx * 0.28, ry * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // the cleft: two lips that come together when the substrate is in
  const cw = r * (0.46 - 0.18 * close) * (1 + 0.55 * (1 - fold));
  const ch = r * 0.32 * (1 + 0.4 * (1 - fold));
  const cx0 = x + rx * 0.6;
  const cy0 = y + ry * 0.04;
  ctx.save();
  // the dark of the pocket, bitten into the body
  ctx.beginPath();
  ctx.ellipse(cx0, cy0, cw * 0.44, ch * 1.1, -0.12, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, col, 0.12);
  ctx.fill();
  // once the fold is gone there is no pocket left, only a tangle
  if (fold < 0.4) {
    ctx.strokeStyle = alpha(darken(col, 0.45), 0.9);
    ctx.lineWidth = Math.max(2, r * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = i * 1.9 + 0.4;
      ctx.moveTo(cx0 - Math.cos(a) * cw * 0.4, cy0 - Math.sin(a) * ch * 0.7);
      ctx.lineTo(cx0 + Math.cos(a * 1.3) * cw * 0.4, cy0 + Math.sin(a * 1.7) * ch * 0.7);
    }
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(cx0, cy0);
    ctx.rotate(-0.12);
    // the upper lip, over the pocket
    rr(ctx, -cw * 0.5, -ch * 1.5 - 8 * close, cw, ch * 0.9, 9);
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
    rr(ctx, -cw * 0.5, -ch * 1.5 - 12 * close, cw, ch * 0.9, 9);
    ctx.fillStyle = darken(col, 0.08);
    ctx.fill();
    ellipse(ctx, -cw * 0.1, -ch * 1.24 - 12 * close, cw * 0.24, ch * 0.16, -0.1);
    ctx.fillStyle = lighten(col, 0.3);
    ctx.fill();
    // the lower lip, under it
    rr(ctx, -cw * 0.5, ch * 0.6 + 8 * close, cw, ch * 0.9, 9);
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
    rr(ctx, -cw * 0.5, ch * 0.6 + 4 * close, cw, ch * 0.9, 9);
    ctx.fillStyle = darken(col, 0.18);
    ctx.fill();
    ctx.restore();
    ctx.restore();
    // a small molecule sitting in the pocket
    if (o.jam) drawMolecule(ctx, c, cx0, cy0, r * 0.2, o.jam, t);
  }
  ctx.restore();
  // the face
  drawEnzymeFace(ctx, c, x - rx * 0.28, y - ry * 0.1, r, face, t);
}

/** Big eyes with a sparkle and a mouth, or a strain or a dead cross face. */
export function drawEnzymeFace(ctx, c, x, y, r, mood, t) {
  const ex = r * 0.19, ey = -r * 0.12, er = r * 0.17;
  ctx.save();
  if (mood === 'dead') {
    ctx.strokeStyle = darken(c.bgDeep, 0.1);
    ctx.lineWidth = Math.max(2, r * 0.075);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * ex - er, y + ey - er);
      ctx.lineTo(x + s * ex + er, y + ey + er);
      ctx.moveTo(x + s * ex + er, y + ey - er);
      ctx.lineTo(x + s * ex - er, y + ey + er);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.24, r * 0.14, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
    return;
  }
  for (const s of [-1, 1]) {
    const bl = Math.sin(t * 1.5 + s * 2 + x) > 0.965 ? 0.18 : 1;
    if (mood === 'strain') {
      ctx.strokeStyle = darken(c.bgDeep, 0.1);
      ctx.lineWidth = Math.max(2, r * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + s * ex - er, y + ey - er * 0.3);
      ctx.lineTo(x + s * ex + er, y + ey + er * 0.3);
      ctx.stroke();
      continue;
    }
    ellipse(ctx, x + s * ex, y + ey, er, er * 1.1 * bl);
    ctx.fillStyle = lighten(c.label, 0.4);
    ctx.fill();
    ellipse(ctx, x + s * ex + er * 0.22, y + ey + er * 0.14, er * 0.55, er * 0.6 * bl);
    ctx.fillStyle = darken(c.bgDeep, 0.1);
    ctx.fill();
    if (bl > 0.5) {
      ctx.beginPath();
      ctx.arc(x + s * ex - er * 0.3, y + ey - er * 0.4, er * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.label, 0.6);
      ctx.fill();
    }
  }
  ctx.strokeStyle = darken(c.bgDeep, 0.1);
  ctx.lineWidth = Math.max(2, r * 0.055);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'strain') {
    ctx.arc(x, y + r * 0.3, r * 0.15, Math.PI * 1.15, Math.PI * 1.85);
  } else {
    ctx.arc(x, y + r * 0.18, r * 0.2, 0.18 * Math.PI, 0.82 * Math.PI);
  }
  ctx.stroke();
  ctx.restore();
}

/** The substrate: a starch fragment on its way into the pocket. */
export function drawSubstrate(ctx, c, x, y, r, o = {}) {
  const t = o.t ?? 0;
  const bob = Math.sin(t * 2.4 + (o.ph ?? 0)) * 2;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x + 2, y + bob + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.broth, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + bob, r, 0, Math.PI * 2);
  ctx.fillStyle = c.broth;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y + bob - r * 0.36, r * 0.28, r * 0.15, -0.5);
  ctx.fillStyle = lighten(c.broth, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + r * 0.34, y + bob + r * 0.3, r * 0.26, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.broth, 0.25);
  ctx.fill();
  ctx.restore();
}

/** One of the bin's small molecules, by shape: a wedge, a bar, a ring. */
export function drawMolecule(ctx, c, x, y, r, id, t = 0) {
  const col = (molOf(id) || MOLS[0]) && c[(molOf(id) || MOLS[0]).col];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 0.8 + r) * 0.14);
  const bob = 2;
  if (id === 'wedge') {
    ctx.beginPath();
    ctx.moveTo(0, -r + bob);
    ctx.lineTo(r * 0.92, r * 0.72 + bob);
    ctx.lineTo(-r * 0.92, r * 0.72 + bob);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.38);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -r - 3 + bob);
    ctx.lineTo(r * 0.92, r * 0.72 - 3 + bob);
    ctx.lineTo(-r * 0.92, r * 0.72 - 3 + bob);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  } else if (id === 'bar') {
    rr(ctx, -r * 1.05, -r * 0.42 + bob + 3, r * 2.1, r * 0.84, r * 0.4);
    ctx.fillStyle = darken(col, 0.38);
    ctx.fill();
    rr(ctx, -r * 1.05, -r * 0.42 + bob, r * 2.1, r * 0.84, r * 0.4);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-r * 0.5, -r * 0.14 + bob, r * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, bob + 3, r, 0, Math.PI * 2);
    ctx.strokeStyle = darken(col, 0.38);
    ctx.lineWidth = r * 0.62;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, bob, r, 0, Math.PI * 2);
    ctx.strokeStyle = col;
    ctx.lineWidth = r * 0.52;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-r * 0.3, bob - r * 0.32, r * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  ctx.restore();
}
// -- Dials ---------------------------------------------------------------------

/** A dial runs from A0 round to A0 + SPAN, clockwise, with the value at the top. */
export const DIAL_A0 = Math.PI * 0.78;
export const DIAL_SPAN = Math.PI * 1.44;

/** The angle a value sits at, 0..1 around the dial. */
export function dialAngle(u) { return DIAL_A0 + DIAL_SPAN * Math.max(0, Math.min(1, u)); }

/** The value an angle points at, 0..1 (null when the angle is off the sweep). */
export function dialValueAt(ang) {
  let a = ang;
  while (a < DIAL_A0) a += Math.PI * 2;
  while (a > DIAL_A0 + Math.PI * 2) a -= Math.PI * 2;
  const u = (a - DIAL_A0) / DIAL_SPAN;
  return u < -0.06 || u > 1.06 ? null : Math.max(0, Math.min(1, u));
}

/**
 * A step dial: a ring with ticks, an optional red no-fold band, a green
 * best-pH band, a pointer and the reading in the middle. All text is drawn in
 * canvas coordinates, never under a transform.
 * o: { cx, cy, r, lo, hi, value, unit, ticks, band, good, col, hot, t, label }
 */
export function drawDial(ctx, c, o) {
  const { cx, cy, r } = o;
  const u = (v) => Math.max(0, Math.min(1, (v - o.lo) / (o.hi - o.lo)));
  ctx.save();
  // cushion and body
  ctx.beginPath();
  ctx.arc(cx + 2, cy + 5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.55);
  ctx.fill();
  // the no-fold band and the best-pH band, drawn as thick arcs under the ticks
  const arc = (from, to, col, w, inset) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r - inset, dialAngle(u(from)), dialAngle(u(to)));
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = 'butt';
    ctx.stroke();
  };
  if (o.band) arc(o.band[0], o.band[1], mix(c.bad, c.bgSurface, 0.45), 8, 9);
  if (o.good) arc(o.good[0], o.good[1], mix(c.good, c.bgSurface, 0.4), 7, 18);
  // ticks
  for (const tv of o.ticks) {
    const a = dialAngle(u(tv));
    const inner = r - (tv % (o.majorEvery ?? 1e9) === 0 ? 22 : 26);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7));
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  // the pointer
  const pa = dialAngle(u(o.value));
  const px = cx + Math.cos(pa) * (r - 6);
  const py = cy + Math.sin(pa) * (r - 6);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(px, py);
  ctx.strokeStyle = darken(c.bgDeep, 0.1);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(px, py);
  ctx.strokeStyle = o.hot ? c.accent : c.label;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px, py, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(o.col ?? c.accent, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, py, 5, 0, Math.PI * 2);
  ctx.fillStyle = o.hot ? c.accent : lighten(o.col ?? c.accent, 0.2);
  ctx.fill();
  // the hub
  ctx.beginPath();
  ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.1);
  ctx.fill();
  // the reading, in canvas coordinates
  const big = String(o.value);
  ctx.font = font(c, 800, Math.round(r * 0.46), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.fillText(big, cx, cy - 4);
  ctx.font = font(c, 800, 14);
  ctx.fillStyle = c.labelMuted;
  ctx.fillText(o.unit, cx, cy + r * 0.46);
  if (o.label) pill(ctx, c, o.label, cx, cy - r - 18, { bg: c.labelMuted, size: 14 });
  ctx.restore();
}

/** The thermometer standing in the bath: a bulb, a column, a scale, the reading.
 *  Everything is a stroke or a circle, never a filled rect, so nothing here can
 *  be mistaken for a label's container. */
export function drawThermometer(ctx, c, x, y, h, T, t, o = {}) {
  const lo = o.lo ?? 0, hi = o.hi ?? 100;
  const k = Math.max(0, Math.min(1, (T - lo) / (hi - lo)));
  const col = T >= (o.den ?? 999) ? c.bad : mix(c.s2, c.flame, k);
  ctx.save();
  ctx.lineCap = 'round';
  // the glass tube
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x, y - 4);
  ctx.strokeStyle = alpha(c.stroke, 0.95);
  ctx.lineWidth = 15;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - h + 4);
  ctx.lineTo(x, y - 8);
  ctx.strokeStyle = mix(c.bgSurface, c.glass, 0.55);
  ctx.lineWidth = 10;
  ctx.stroke();
  // the column
  const fh = Math.max(4, (h - 14) * k);
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.lineTo(x, y - 6 - fh);
  ctx.strokeStyle = col;
  ctx.lineWidth = 7;
  ctx.stroke();
  // the bulb
  ctx.beginPath();
  ctx.arc(x, y + 1, 11, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 3, y - 3, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // a tick every 20 degrees
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 2.5;
  for (let v = 0; v <= hi; v += 20) {
    const ty = y - 6 - (h - 14) * ((v - lo) / (hi - lo));
    ctx.beginPath();
    ctx.moveTo(x + 9, ty);
    ctx.lineTo(x + 9 + (v % 40 === 0 ? 8 : 5), ty);
    ctx.stroke();
  }
  ctx.restore();
  void t;
}

// -- The chart -----------------------------------------------------------------

/** Map a value to a point in the plot area. */
export function plotX(area, xMin, xMax, v) {
  return area.x0 + (area.w ?? area.x1 - area.x0) * ((v - xMin) / (xMax - xMin));
}
export function plotY(area, yMax, v) {
  return area.y1 - (area.h ?? area.y1 - area.y0) * Math.max(0, Math.min(1, v / yMax));
}

/**
 * A small chart: a panel, a y scale, an x scale, a measured curve per enzyme and
 * a peak mark. o: {
 *   box, area, xMin, xMax, xTicks[], xLabel, yMax, yTicks[], yLabel,
 *   lines: [{ pts: [[x, y]...], col, label }], marks: [{ x, y, text, col }],
 *   cursor: { x, col }, title
 * }
 */
export function drawPlot(ctx, c, o) {
  const box = o.box, area = o.area;
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  if (o.title) pill(ctx, c, o.title, box.x + 12, box.y + 2, { bg: c.s5, size: 15, align: 'left' });
  // a legend, chained by measured width so nothing can overlap
  let lx = area.x1;
  for (const l of (o.legend || []).slice().reverse()) {
    const r = pill(ctx, c, l.text, lx, box.y + 2, { bg: l.col, size: 14, align: 'right' });
    lx = r.x0 - 8;
  }
  const yMax = o.yMax;
  // the y grid, as strokes so it never reads as a label's container
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.45);
  ctx.lineWidth = 2;
  for (const v of o.yTicks || []) {
    const y = plotY(area, yMax, v);
    ctx.beginPath();
    ctx.moveTo(area.x0, y);
    ctx.lineTo(area.x1, y);
    ctx.stroke();
  }
  ctx.restore();
  // the y numbers
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const v of o.yTicks || []) {
    ctx.font = font(c, 800, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(String(v), area.x0 - 8, plotY(area, yMax, v));
  }
  // the x axis and its numbers
  ctx.strokeStyle = c.stroke;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(area.x0, area.y1);
  ctx.lineTo(area.x1, area.y1);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const v of o.xTicks || []) {
    ctx.font = font(c, 800, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(String(v), plotX(area, o.xMin, o.xMax, v), area.y1 + 8);
  }
  if (o.xLabel) {
    ctx.font = font(c, 800, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'right';
    ctx.fillText(o.xLabel, area.x1, area.y1 + 26);
  }
  if (o.yLabel) {
    ctx.font = font(c, 800, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.yLabel, box.x + 14, area.y0 - 12);
  }
  // the curves
  for (const line of o.lines || []) {
    if (line.pts.length < 2) continue;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (line.faint) ctx.setLineDash([6, 6]);
    ctx.beginPath();
    line.pts.forEach(([x, y], i) => {
      const px = plotX(area, o.xMin, o.xMax, x);
      const py = plotY(area, yMax, y);
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    });
    if (line.faint) {
      ctx.strokeStyle = mix(c.bgSurface, line.col, 0.55);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
      continue;
    }
    ctx.strokeStyle = darken(line.col, 0.42);
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = line.col;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    for (const [x, y] of line.pts) {
      const px = plotX(area, o.xMin, o.xMax, x);
      const py = plotY(area, yMax, y);
      ctx.beginPath();
      ctx.arc(px, py + 2, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = line.col;
      ctx.fill();
    }
  }
  // the one reading the bath is at right now
  if (o.point) {
    const px = plotX(area, o.xMin, o.xMax, o.point.x);
    const py = plotY(area, yMax, o.point.y);
    ctx.beginPath();
    ctx.arc(px, py + 2, 9, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fillStyle = o.point.col ?? c.accent;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgDeep, 0.1);
    ctx.fill();
  }
  // the cursor: where the bath is right now
  if (o.cursor) {
    const px = plotX(area, o.xMin, o.xMax, o.cursor.x);
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = alpha(o.cursor.col ?? c.accent, 0.85);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px, area.y0);
    ctx.lineTo(px, area.y1);
    ctx.stroke();
    ctx.restore();
  }
  // the peak marks
  for (const m of o.marks || []) {
    const px = plotX(area, o.xMin, o.xMax, m.x);
    const py = plotY(area, yMax, m.y);
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, 11, 0, Math.PI * 2);
    ctx.strokeStyle = darken(c.bgSurface, 0.3);
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, 11, 0, Math.PI * 2);
    ctx.strokeStyle = m.col ?? c.warning;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    if (m.text) {
      // beside the point, never over the axis labels above it
      const w = m.text.length * 7.7 + 24;
      const right = px + 22 + w > area.x1;
      pill(ctx, c, m.text, right ? px - 22 : px + 22, py, {
        bg: m.col ?? c.warning, size: 14, align: right ? 'right' : 'left',
      });
    }
  }
}

/** A record card: a title and a list of rows, each a chip or a line of text. */
export function drawRecord(ctx, c, box, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  if (o.title) pill(ctx, c, o.title, box.x + 12, box.y + 2, { bg: c.labelMuted, size: 14, align: 'left' });
  const rows = o.rows || [];
  rows.forEach((r, i) => {
    const y = box.y + 34 + i * (o.rowH ?? 26);
    if (r.text != null) {
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.label;
      ctx.fillText(r.text, box.x + 16, y);
    }
    if (r.chip) pill(ctx, c, r.chip, box.x + box.w - 14, y, { bg: r.col ?? c.accent, size: 14, align: 'right' });
  });
}

/** The bench: the warm wall, the shelf and the two apparatus standing on it. */export function drawBench(ctx, c, shelfY = LAB.shelfY, wide = 290) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 12, wide, shelfY);
}
// -- The model object ------------------------------------------------------------

const SWEEP_STEP = 0.5;     // seconds per rung of a run
const COOL_S = 3.0;         // the cool-back run, 80 down to 37

/**
 * One dial lab. The two dials, the two recorders, the runs the learner starts,
 * the inhibitor in the bath and the log the scene prints. Everything is
 * deterministic: no Math.random here at all.
 */
export class Lab {
  constructor() { this.reset(); }

  reset() {
    this.enzId = 'human';
    this.molId = null;         // a small molecule sitting in the pocket
    this.T = 25;
    this.pH = 7;
    this.gone = false;         // the fold latch: once tangled, always tangled
    this.tRun = [];            // [{ T, cuts }] as measured on the temperature run
    this.found = { peak: false, dead: false, cool: false, phPeak: false, two: false, inh: false };
    this.resetPRuns();
    this.mode = 'T';           // which dial the learner is turning
    this.sweep = null;         // { list, i, t, kind } while a run is playing
    this.cool = null;          // { t } while the cool-back is playing
    this.log = [];
    this.result = null;        // { text, col, t } the newest headline
    this.doneAt = -1;
    this.cooled = false;
    this.coolFrom = 80;
    this.peakT = null;
    this.peakCuts = 0;
    this.molTested = {};
    this.tRung = 0;
  }

  /** Both pH curves cleared, with the enzyme each of them belonged to: the next
   *  run starts a fresh comparison, whatever the last beat left behind. */
  resetPRuns() {
    this.pRun = [];            // [{ pH, cuts }] as measured on the pH run
    this.pRun2 = [];           // the same run for the second enzyme
    this.phSlotEnz = { pRun: null, pRun2: null };
    this.peakPH = null;
    this.peakPHCuts = 0;
    this.found.phPeak = false;
    // the temperature run belongs to the beats that plot it. The pH beats draw a
    // pH chart and never read tRun, so carrying the last temperature curve into
    // one would make the same beat look different depending on how long the
    // learner watched the ones before it. (A temperature dial turned by hand on a
    // pH beat still records, which is the learner's own doing and stays.)
    this.tRun = [];
    this.peakT = null;
    this.peakCuts = 0;
    this.found.peak = false;
    this.found.dead = false;
  }

  get enz() { return ENZ[this.enzId]; }
  get mol() { return molOf(this.molId); }
  get fold() { return this.gone ? 0 : foldAt(this.enz, this.T); }
  /** Cuts per second the readout should print right now. The fold latches. */
  get rate() { return this.gone ? 0 : cuts(this.enz, this.T, this.pH, this.mol); }
  get dead() { return this.fold <= 0; }
  get busy() { return !!this.sweep || !!this.cool; }

  /** Cuts per second on the temperature ladder at pH 7, no inhibitor. */
  rateAtT(T) { return cuts(this.enz, T, 7, null); }
  /** Cuts per second on the pH ladder at 37 degrees, no inhibitor. */
  rateAtPH(pH) { return cuts(this.enz, 37, pH, null); }

  /** The fold as the learner reads it: intact, loosening, or gone. */
  get foldWord() {
    if (this.fold <= 0) return 'fold: gone';
    if (this.fold < 1) return 'fold: loosening';
    return 'fold: intact';
  }
  get foldCol() {
    if (this.fold <= 0) return 'bad';
    if (this.fold < 1) return 'warning';
    return 'good';
  }

  /** The curve to draw for the temperature run: the measured points, or the model's. */
  tempPts(which = 'tRun') {
    if (this[which].length > 1) return this[which].map((m) => [m.T, m.cuts]);
    return T_LADDER.map((T) => [T, cuts(this.enz, T, 7, this.mol)]);
  }
  phPts(which = 'pRun') {
    if (this[which].length > 1) return this[which].map((m) => [m.pH, m.cuts]);
    return P_LADDER.map((pH) => [pH, cuts(this.enz, 37, pH, this.mol)]);
  }

  _addT(T) {
    if (T >= this.enz.denT) this.gone = true;
    const c = this.gone ? 0 : cuts(this.enz, T, 7, this.mol);
    const i = this.tRun.findIndex((m) => m.T === T);
    if (i >= 0) this.tRun[i].cuts = c;
    else this.tRun.push({ T, cuts: c });
    this.tRun.sort((a, b) => a.T - b.T);
    const best = this.tRun.reduce((m, x) => (x.cuts > m.cuts ? x : m), this.tRun[0]);
    this.peakT = best.T;
    this.peakCuts = best.cuts;
    // no peak headline here: a running best is only the best so far, and one that
    // latched on the fourth rung called 30 the peak. step() prints the real one.
    if (this.dead && !this.found.dead) {
      this.found.dead = true;
      this.result = { text: `the fold is gone at ${this.enz.denT}\u00b0C`, col: 'bad', t: 0 };
    }
    return c;
  }

  _addPH(pH) {
    const list = phSlot(this.enzId);
    const c = cuts(this.enz, 37, pH, this.mol);
    const i = this[list].findIndex((m) => m.pH === pH);
    if (i >= 0) this[list][i].cuts = c;
    else this[list].push({ pH, cuts: c });
    this[list].sort((a, b) => a.pH - b.pH);
    const best = this[list].reduce((m, x) => (x.cuts > m.cuts ? x : m), this[list][0]);
    this.peakPH = best.pH;
    this.peakPHCuts = best.cuts;
    return c;
  }

  /** A step of the temperature dial: the model changes and the run records it. */
  setT(T) {
    if (this.sweep || this.cool) return;
    const v = Math.max(0, Math.min(80, Math.round(T / 5) * 5));
    if (v === this.T) return;
    this.T = v;
    this.mode = 'T';
    if (v >= this.enz.denT) this.gone = true;
    if (this.tRun.length || this.stage >= 1) this._addT(v);
  }

  /** A step of the pH dial. */
  setPH(pH) {
    if (this.sweep || this.cool) return;
    const v = Math.max(1, Math.min(12, Math.round(pH)));
    if (v === this.pH) return;
    this.pH = v;
    this.mode = 'pH';
    if (this.pRun.length || this.pRun2.length) this._addPH(v);
  }

  /** Snap the dials where the run needs them, without recording. */
  _setQuiet(T, pH) { this.T = T; if (pH != null) this.pH = pH; }

  setEnz(id) {
    if (!ENZ[id] || id === this.enzId) return;
    this.enzId = id;
    this.molId = null;
    this.gone = false;
    this.peakT = null;
    this.result = { text: `now: ${this.enz.name}`, col: this.enz.col, t: 0 };
    this.requestUiUpdate?.();
  }

  addMol(id) {
    if (this.sweep || this.cool || !molOf(id) || id === this.molId) return;
    this.molId = id;
    const m = this.mol;
    const was = cuts(this.enz, this.T, this.pH, null);
    this.result = { text: `${m.name} in the pocket: ${this.rate} cuts`, col: m.col, t: 0 };
    if (!this.molTested[id]) {
      this.molTested[id] = true;
      if (Object.keys(this.molTested).length >= 2) this.found.inh = true;
    }
    void was;
    this.requestUiUpdate?.();
  }

  clearMol() {
    if (!this.molId) return;
    this.molId = null;
    this.result = { text: 'pocket clear: back to full rate', col: 'good', t: 0 };
    this.requestUiUpdate?.();
  }

  /** Start one of the two runs the slide asks for. */
  run(which) {
    if (this.sweep || this.cool) return;
    if (which === 'T') {
      this.mode = 'T';
      this.molId = null;
      this.gone = false;
      this.tRun = [];
      this.peakT = null;
      this._setQuiet(0, 7);
      this.sweep = { kind: 'T', list: T_LADDER, i: 0, t: 0 };
    } else {
      this.mode = 'pH';
      this.molId = null;
      // the slot belongs to the enzyme, not to the order of the runs, so a curve
      // is never drawn in the other enzyme's colour
      const list = phSlot(this.enzId);
      this[list] = [];
      this.phSlotEnz[list] = this.enzId;
      this.peakPH = null;
      this.peakPHCuts = 0;
      this._setQuiet(37, 1);
      this.sweep = { kind: 'pH', list: P_LADDER, i: 0, t: 0 };
    }
    this.result = { text: which === 'T' ? 'running 0 to 80' : 'running pH 1 to 12', col: 'accent', t: 0 };
    this.requestUiUpdate?.();
  }

  /** The cool-back: 80 down to 37, with the readout still at nothing. */
  startCool() {
    if (this.sweep || this.cool) return;
    if (this.T < 60) {
      this.result = { text: 'heat it past 60 first', col: 'warning', t: 0 };
      return;
    }
    this.coolFrom = this.T;
    this.cool = { t: 0 };
    this.result = { text: 'cooling back to 37', col: 'accent', t: 0 };
    this.requestUiUpdate?.();
  }

  /**
   * Advance the model. Returns an event name when something finished, so the
   * scene can log it and celebrate.
   */
  step(d) {
    let event = null;
    if (this.result) {
      this.result.t += d;
      if (this.result.t > 3.2) this.result = null;
    }
    if (this.sweep) {
      const s = this.sweep;
      s.t += d;
      while (s.t >= SWEEP_STEP && s.i < s.list.length) {
        s.t -= SWEEP_STEP;
        const v = s.list[s.i];
        if (s.kind === 'T') { this._setQuiet(v, 7); this.tRung = v; this._addT(v); }
        else { this._setQuiet(37, v); this.tRung = v; this._addPH(v); }
        s.i++;
      }
      if (s.i >= s.list.length) {
        this.sweep = null;
        event = s.kind === 'T' ? 'tempDone' : 'phDone';
        if (s.kind === 'T') {
          this.found.peak = true;
          this.result = { text: `peak: ${this.peakCuts} cuts at ${this.peakT}\u00b0C`, col: 'good', t: 0 };
        } else {
          this.found.phPeak = true;
          this.result = { text: `peak: ${this.peakPHCuts} cuts at pH ${this.peakPH}`, col: 'good', t: 0 };
        }
        this.requestUiUpdate?.();
      }
    } else if (this.cool) {
      this.cool.t += d;
      const u = Math.min(1, this.cool.t / COOL_S);
      this.T = Math.round(this.coolFrom + (T_BACK - this.coolFrom) * u);
      if (u >= 1) {
        this.cool = null;
        this.T = T_BACK;
        this.cooled = true;
        this.found.cool = true;
        event = 'cooled';
        this.requestUiUpdate?.();
      }
    }
    return event;
  }

  /** The log rows a scene prints, newest last, capped so the card never overflows. */
  logRows() {
    return this.log.slice(-5);
  }

  pushLog(text, col) { this.log.push({ text, col }); }
}
//__NEXT__
//__DONE__
// -- The boiled seed -------------------------------------------------------------

/** What one seed of its enzymes manages in a second at 25 degrees. */
export const SEED_BASE = { cuts: 99, letters: 45, coins: 30 };
/** The temperature at which the chain tangles, and never comes back from. */
export const SEED_KILL = 60;
const SEED_HEAT_S = 2.4, SEED_HOLD_S = 3.0, SEED_COOL_S = 2.6;
/** The Prologue's ten seconds, shown in three. */
export const HOLD_SAYING = 'ten seconds, in three';

/**
 * The boiled-seed dial: 25 up to 100, ten seconds up there (in three), then back
 * down to 25. Every readout goes to zero at 60 and stays there, because the fold
 * is a latch, not a temperature.
 */
export class SeedRun {
  constructor() { this.reset(); }
  reset() {
    this.t = 0;
    this.T = 25;
    this.phase = 'idle';       // idle | heat | hold | cool | done
    this.dead = false;
    this.pred = null;          // the learner's forced prediction, once made
    this.spent = 0;            // 0..1 through the hold, for the countdown chip
  }
  /** How much of the fold is left, as the readouts see it. */
  get live() { return this.dead ? 0 : foldAt(ENZ.human, this.T); }
  /** Collisions and fold together, against the seed's own 25-degree baseline. */
  get factor() {
    if (this.dead) return 0;
    return (collideAt(ENZ.human, this.T) / collideAt(ENZ.human, 25)) * this.live;
  }
  get cuts() { return Math.round(SEED_BASE.cuts * this.factor); }
  get letters() { return Math.round(SEED_BASE.letters * this.factor); }
  get coins() { return Math.round(SEED_BASE.coins * this.factor); }
  get busy() { return this.phase === 'heat' || this.phase === 'hold' || this.phase === 'cool'; }
  /** 0..1, for how far the water has come up to a rolling boil. The bubbles
   *  start above SEED_KILL, so the seed's enzymes are already gone before the
   *  water looks like it is boiling - which is the point the slide makes. */
  get boil() { return Math.max(0, Math.min(1, (this.T - 70) / 30)); }
  /** The seconds still to go on the hold, for the countdown chip. */
  get left() { return Math.max(0, Math.ceil(SEED_HOLD_S * (1 - this.spent))); }

  start() { this.t = 0; this.spent = 0; this.phase = 'heat'; this.dead = false; }
  cancel() { this.reset(); }

  advance(d) {
    if (!this.busy) return null;
    this.t += d;
    let event = null;
    if (this.phase === 'heat') {
      const u = Math.min(1, this.t / SEED_HEAT_S);
      this.T = 25 + 75 * u;
      if (u >= 1) { this.phase = 'hold'; this.t = 0; }
    } else if (this.phase === 'hold') {
      this.T = 100;
      this.spent = Math.min(1, this.t / SEED_HOLD_S);
      if (this.spent >= 1) { this.phase = 'cool'; this.t = 0; }
    } else {
      const u = Math.min(1, this.t / SEED_COOL_S);
      this.T = 100 - 75 * u;
      if (u >= 1) { this.phase = 'done'; this.T = 25; this.t = 0; event = 'cooled'; }
    }
    if (!this.dead && this.T >= SEED_KILL) this.dead = true;
    return event;
  }
}

/**
 * The pot: a steel pan on a flame, water inside, and the seed at the bottom of
 * it. o: { t, seed 'live'|'boiled'|'none', boil 0..1, face }
 */
export function drawPot(ctx, c, box, o = {}) {
  const t = o.t ?? 0;
  const b = box;
  const wall = 8;
  ctx.save();
  // cushion
  ctx.beginPath();
  ctx.moveTo(b.x + 6, b.y + 10);
  ctx.lineTo(b.x + b.w - 6, b.y + 10);
  ctx.lineTo(b.x + b.w * 0.86, b.y + b.h);
  ctx.lineTo(b.x + b.w * 0.14, b.y + b.h);
  ctx.closePath();
  ctx.fillStyle = darken(c.bgSurface, 0.5);
  ctx.fill();
  // the steel
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x + b.w, b.y);
  ctx.lineTo(b.x + b.w * 0.86, b.y + b.h - 10);
  ctx.lineTo(b.x + b.w * 0.14, b.y + b.h - 10);
  ctx.closePath();
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.42);
  ctx.fill();
  // the water
  const lvl = b.y + 20 + (b.h - 46) * (1 - Math.max(0, Math.min(1, (o.boil ?? 0) * 0.12)));
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(b.x + wall, b.y + wall);
  ctx.lineTo(b.x + b.w - wall, b.y + wall);
  ctx.lineTo(b.x + b.w * 0.86 - wall, b.y + b.h - 20);
  ctx.lineTo(b.x + b.w * 0.14 + wall, b.y + b.h - 20);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = mix(c.bgDeep, c.water, 0.3);
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = mix(c.bgDeep, c.water, 0.22);
  ctx.fillRect(b.x, lvl, b.w, b.h);
  ctx.strokeStyle = alpha(lighten(c.water, 0.5), 0.6);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const yy = lvl + 5 + i * 8 + Math.sin(t * (3 + (o.boil ?? 0) * 6) + i * 2) * 1.6;
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const px = b.x + wall + ((b.w - 2 * wall) * k) / 8;
      ctx.lineTo(px, yy + Math.sin(k * 1.1 + t * 4 + i) * 2);
    }
    ctx.stroke();
  }
  // the seed at the bottom
  if (o.seed && o.seed !== 'none') {
    const sx = b.x + b.w * 0.5, sy = b.y + b.h - 40;
    drawSeed(ctx, c, sx, sy, 1.7, t, {
      boiled: o.seed === 'boiled', squash: o.seed === 'boiled' ? 0.55 : 0, ang: 0.12,
    });
  }
  // bubbles, once it is really going
  const n = Math.round((o.boil ?? 0) * 9);
  for (let i = 0; i < n; i++) {
    const u = ((t * 0.7 + i * 0.37) % 1);
    const bx = b.x + wall + 14 + ((b.w - 2 * wall - 28) * ((i * 0.29) % 1));
    const by = b.y + b.h - 24 - u * (b.h - 60);
    ctx.beginPath();
    ctx.arc(bx, by, 2 + 2.6 * u, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.water, 0.6), 0.7 * (1 - u * 0.5));
    ctx.fill();
  }
  ctx.restore();
  // the rim and a handle
  rr(ctx, b.x - 8, b.y - 6, b.w + 16, 18, 9);
  ctx.fillStyle = darken(mix(c.labelMuted, c.bgSurface, 0.25), 0.3);
  ctx.fill();
  rr(ctx, b.x - 8, b.y - 10, b.w + 16, 18, 9);
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x + b.w + 6, b.y + 20, 11, -1.1, 1.1);
  ctx.strokeStyle = darken(mix(c.labelMuted, c.bgSurface, 0.25), 0.3);
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(b.x + b.w + 4, b.y + 20, 11, -1.1, 1.1);
  ctx.strokeStyle = mix(c.labelMuted, c.bgSurface, 0.25);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
  // the flame under it, once the dial is on
  if ((o.boil ?? 0) > 0.05) {
    drawFlame(ctx, c, b.x + b.w * 0.5, b.y + b.h + 6, 0.75 + 0.45 * (o.boil ?? 0), t);
  }
}
