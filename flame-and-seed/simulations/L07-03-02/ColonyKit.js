/**
 * ColonyKit - L07-03-02 ("The threshold") helpers for the three
 * GrowTheColonyScene presets: the dish of bacteria and its signal dropper, the
 * switch dimer with its two pockets, the magnified cell on the Lens, the
 * response sweep, the threshold ladder, and the night colony with its squid.
 * No scene class here: models and drawing only.
 *
 * The model is the one the lesson tells. Each bacterium leaks the signal; the
 * signal fits a pocket on the switch dimer; a full dimer (both pockets) is bent;
 * bent dimers turn the glow genes on; the lit cells make more signal, which
 * bends more dimers. That last loop is what turns a graded response into a
 * switch: below a certain concentration the loop cannot get going, above it, it
 * runs to full. That concentration is the threshold.
 *
 * Model numbers (this scene's own; the slide gives none):
 *   - one drop of signal is 0.6 micromolar; the dropper holds 20 drops, 12.0 uM
 *   - the pocket's half-saturation is 14.25 - 1.15 x fit micromolar, fit 1..10
 *   - the genes start copying at a bent fraction of 0.22, and the loop's push
 *     makes them up to 10x faster past it
 *   - the lit cells add 0.45 uM of their own signal at full glow
 *   - a drop falls for 0.5 s; the dish settles over 1.2 s after it lands
 *   - the night run is 60 minutes of colony, in 10 s
 * Colours are theme tokens only.
 */
import {
  W, H, font, rr, ellipse, blob, pill, popAt, leader, sparkle, mulberry32,
  mix, alpha, darken, lighten, drawCard, drawSunbeam, drawClockIcon,
} from '../shared/StoryKit.js';
import { drawBilayer } from '../L05-03-01/MacrophageKit.js';

const TAU = Math.PI * 2;
const MICRO = 'NM';   // placeholder, replaced by um() below

/** "uM" written with a real micro sign, built from an escape so the file stays ASCII. */
export const um = (v, d = 1) => `${v.toFixed(d)} \u00b5M`;

// -- The numbers -----------------------------------------------------------------

export const DROP_UM = 0.6;          // one drop, in micromolar
export const MAX_DROPS = 20;        // the dropper's whole sweep
export const MAX_UM = MAX_DROPS * DROP_UM;
export const FIT_MIN = 1, FIT_MAX = 10, FIT_DEF = 5;
export const CELLS = 61;            // bacteria drawn in the dish
export const DIMERS = 10;           // switch dimers drawn in the magnified cell
export const F0 = 0.22;             // bent fraction at which the glow genes start
export const GAIN = 9;              // the loop's push on the copy rate
export const FEED = 0.45;           // uM the lit cells make at full glow
export const FALL_S = 0.5;          // the drop's fall
export const SETTLE_S = 1.2;        // the settle after it lands
export const FLIP = 0.5;            // glow at which the switch counts as on

/** The pocket's half-saturation concentration, in uM. A tighter fit needs less signal. */
export function pocketK(fit) { return 14.25 - 1.15 * fit; }

/** Fraction of dimers with both pockets filled. n = 2: the switch works in pairs. */
export function bentOf(conc, fit) {
  const k = pocketK(fit);
  return (conc * conc) / (conc * conc + k * k);
}

/** The glow genes' copying rate, pushed up by the feedback loop. */
export function copyOf(bent) {
  return Math.max(0, Math.min(1, ((bent - F0) / (1 - F0)) * (1 + GAIN)));
}

/** Where the dish settles once the lit cells have finished making their own signal. */
export function settleGlow(conc, fit) {
  let g = copyOf(bentOf(conc, fit));
  for (let i = 0; i < 40; i++) {
    const n = copyOf(bentOf(conc + FEED * g, fit));
    if (Math.abs(n - g) < 1e-6) { g = n; break; }
    g += (n - g) * 0.7;
  }
  return g;
}

export const fitWord = (fit) => (fit <= 3 ? 'loose' : fit <= 7 ? 'mid' : 'tight');

// -- Layout (the 680 x 520 design space) ----------------------------------------

export const DISH = { x: 206, y: 300, r: 130 };
export const CARD_W = 252;
export const GLOW_CARD = { x: 412, y: 44, w: CARD_W, h: 100 };
export const SWEEP_CARD = { x: 412, y: 156, w: CARD_W, h: 180 };
export const REC_CARD = { x: 412, y: 348, w: CARD_W, h: 144 };
export const PLOT = {
  x0: GLOW_CARD.x + 30, x1: SWEEP_CARD.x + SWEEP_CARD.w - 16,
  y0: SWEEP_CARD.y + 58, y1: SWEEP_CARD.y + SWEEP_CARD.h - 32,
};
export const INSET = { x: 206, y: 292, r: 94 };
export const NIGHT = { squid: { x: 452, y: 118 }, moon: { x: 300, r: 28, y: 40 }, sandY: 440 };
export const POUCH = { x: 138, y: 350, r: 88 };
export const NIGHT_PLOT = { x: 400, y: 262, w: 260, h: 178 };
export const NIGHT_PX = { x0: 432, x1: 646, y0: 304, y1: 408 };
export const NIGHT_SHADOW = { x: 470, y: 470 };

// -- Colours, all derived from theme tokens ---------------------------------------

export const brothCol = (c) => mix(c.bgDeep, c.s7, 0.18);
export const glowCol = (c) => c.s1;                              // the light
export const signalCol = (c) => c.s2;                            // the molecule
export const cellCol = (c) => mix(c.s3, c.s1, 0.22);
export const dimCol = (c) => darken(cellCol(c), 0.24);             // an unlit cell
export const wallCol = (c) => c.s7;
export const waterCol = (c) => mix(darken(c.bgDeep, 0.7), c.s7, 0.22);
export const nightSandCol = (c) => mix(darken(c.bgDeep, 0.55), c.wood, 0.34);

// -- The dish ---------------------------------------------------------------------

/** 61 cell positions in five rings, seeded once so the dish is the same every time. */
const CELLS_AT = (() => {
  const rnd = mulberry32(4);
  const out = [];
  for (let ring = 0; ring < 5; ring++) {
    const n = ring === 0 ? 1 : ring * 6;
    const rad = ring * 25;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ring * 0.42;
      out.push({
        x: DISH.x + Math.cos(a) * rad + (rnd() - 0.5) * 8,
        y: DISH.y + Math.sin(a) * rad * 0.94 + (rnd() - 0.5) * 8,
        ang: (rnd() - 0.5) * 0.7,
      });
    }
  }
  return out;
})();

/** Free signal molecules drifting in the broth: decoration, positions only. */
const SIG_AT = (() => {
  const rnd = mulberry32(9);
  const out = [];
  for (let i = 0; i < 36; i++) {
    const a = rnd() * TAU, r = Math.sqrt(rnd()) * (DISH.r - 18);
    out.push({ dx: Math.cos(a) * r, dy: Math.sin(a) * r, ph: rnd() * TAU, sp: 0.25 + rnd() * 0.5 });
  }
  return out;
})();

/**
 * One bacterium, drawn as a short rod with a wall, a loop of tape inside, two
 * pili and a face. Dim while the genes are off, lit with a halo and a bright
 * light organ once the switch has flipped.
 */
export function drawCell(ctx, c, x, y, r, t, o = {}) {
  const lit = o.lit ?? 0;
  const base = o.col ?? cellCol(c);
  const col = lit > 0.45 ? mix(base, glowCol(c), 0.55) : base;
  const ang = o.ang ?? 0;
  const w = r * 2.15, h = r * 1.5;
  if (lit > 0.02) {
    ctx.save();
    ctx.globalAlpha *= 0.24 * lit;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, TAU);
    ctx.fillStyle = glowCol(c);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  // pili
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 2, s * h * 0.2);
    ctx.quadraticCurveTo(-w / 2 - 4, s * h * 0.34, -w / 2 - 6, s * h * 0.3 + 2.5 * Math.sin(t * 3 + s * 2));
    ctx.stroke();
  }
  // cushion, wall, inside
  rr(ctx, -w / 2, -h / 2 + 3.5, w, h, h / 2);
  ctx.fillStyle = darken(col, 0.5); ctx.fill();
  rr(ctx, -w / 2, -h / 2, w, h, h / 2);
  ctx.fillStyle = darken(col, 0.18); ctx.fill();
  rr(ctx, -w / 2 + 2.4, -h / 2 + 2.4, w - 4.8, h - 4.8, (h - 4.8) / 2);
  ctx.fillStyle = lighten(col, 0.26); ctx.fill();
  // the loop of tape inside
  ctx.beginPath();
  ctx.ellipse(r * 0.3, 0, r * 0.42, r * 0.3, 0.5, 0.5, Math.PI * 1.7);
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = 2;
  ctx.stroke();
  // eyes
  const er = r * 0.17, ex = r * 0.26;
  for (const s of [-1, 1]) {
    ellipse(ctx, s * ex - r * 0.12, -r * 0.16, er, er * 1.12);
    ctx.fillStyle = lighten(col, 0.88); ctx.fill();
    ellipse(ctx, s * ex - r * 0.12 + er * 0.3, -r * 0.13, er * 0.5, er * 0.56);
    ctx.fillStyle = darken(col, 0.8); ctx.fill();
  }
  // mouth: flat while the genes are off, a smile once they are on
  ctx.strokeStyle = darken(col, 0.65);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (lit > 0.45) ctx.arc(-r * 0.1, r * 0.02, r * 0.3, 0.15 * Math.PI, 0.85 * Math.PI);
  else { ctx.moveTo(-r * 0.34, r * 0.26); ctx.lineTo(r * 0.1, r * 0.26); }
  ctx.stroke();
  // the light organ
  if (lit > 0.12) {
    ctx.beginPath();
    ctx.arc(-r * 0.1, r * 0.05, r * 0.22, 0, TAU);
    ctx.fillStyle = glowCol(c); ctx.fill();
  }
  ctx.restore();
}

/** The petri dish: rim, broth, signal haze and cells. */
export function drawDish(ctx, c, t, o = {}) {
  const { x, y, r } = DISH;
  const conc = o.conc ?? 0;
  const shown = o.shown ?? 0;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 6, r + 6, 0, TAU);
  ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r + 6, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.26); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = brothCol(c); ctx.fill();
  // the leaked signal, drawn as a haze whose density is its concentration
  if (conc > 0.01) {
    ctx.save();
    ctx.globalAlpha *= 0.36 * Math.min(1, conc / MAX_UM);
    ctx.beginPath(); ctx.arc(x, y, r - 3, 0, TAU);
    ctx.fillStyle = signalCol(c); ctx.fill();
    ctx.restore();
  }
  const nSig = Math.round((conc / MAX_UM) * 30) + 2;
  for (let i = 0; i < nSig; i++) {
    const s = SIG_AT[i];
    const bob = 2.4 * Math.sin(t * s.sp * 2.2 + s.ph);
    ctx.beginPath();
    ctx.arc(x + s.dx, y + s.dy + bob, 2.6, 0, TAU);
    ctx.fillStyle = signalCol(c);
    ctx.fill();
  }
  const litN = shown * CELLS;
  for (let i = 0; i < CELLS; i++) {
    const cell = CELLS_AT[i];
    const lit = Math.max(0, Math.min(1, litN - i));
    const pop = 1 + 0.22 * Math.sin(Math.min(1, lit) * Math.PI);
    drawCell(ctx, c, cell.x, cell.y, 9 * (0.88 + 0.12 * pop), t, { lit, ang: cell.ang });
  }
  if (o.splash > 0) {
    const u = Math.min(1, o.splash);
    ctx.save();
    ctx.globalAlpha *= 1 - u;
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.42, 18 + 60 * u, 6 + 16 * u, 0, 0, TAU);
    ctx.strokeStyle = lighten(signalCol(c), 0.3);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  // rim, drawn last so nothing spills over the glass
  ctx.beginPath(); ctx.arc(x, y, r - 4, 0, TAU);
  ctx.strokeStyle = darken(brothCol(c), 0.4); ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r + 4, Math.PI * 0.78, Math.PI * 1.46);
  ctx.strokeStyle = lighten(c.glass, 0.45); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}

// -- The dropper and the falling drop ------------------------------------------------

/** Ajji's dropper of pure signal: a glass pipette with a squeeze bulb. */
export function drawDropper(ctx, c, x, y, t, o = {}) {
  const dip = o.dip ?? 0;
  const yy = y + dip * 14;
  ctx.save();
  ctx.translate(x, yy);
  // the barrel
  rr(ctx, -11, 0, 22, 66, 8);
  ctx.fillStyle = darken(mix(c.glass, c.bgSurface, 0.4), 0.35); ctx.fill();
  rr(ctx, -11, -4, 22, 66, 8);
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.3); ctx.fill();
  // the signal inside the barrel, with a flat top and graduation marks
  rr(ctx, -7, 6, 14, 52, 5);
  ctx.fillStyle = signalCol(c); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 6, 7, 3, 0, 0, TAU);
  ctx.fillStyle = lighten(signalCol(c), 0.4); ctx.fill();
  ctx.strokeStyle = alpha(c.bgDeep, 0.4);
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    const gy = 16 + i * 12;
    ctx.beginPath(); ctx.moveTo(-11, gy); ctx.lineTo(-4, gy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11, gy); ctx.lineTo(4, gy); ctx.stroke();
  }
  // the tapered tip
  ctx.beginPath();
  ctx.moveTo(-5.5, 58); ctx.lineTo(5.5, 58); ctx.lineTo(2, 80); ctx.lineTo(-2, 80);
  ctx.closePath();
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.18); ctx.fill();
  // the squeeze bulb
  ctx.beginPath(); ctx.ellipse(0, -18, 16, 14, 0, 0, TAU);
  ctx.fillStyle = darken(c.s6, 0.35); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -21, 16, 14, 0, 0, TAU);
  ctx.fillStyle = c.s6; ctx.fill();
  ellipse(ctx, -5, -28, 5.5, 3.4, -0.5);
  ctx.fillStyle = lighten(c.s6, 0.5); ctx.fill();
  // the collar
  rr(ctx, -9, -10, 18, 9, 4);
  ctx.fillStyle = darken(c.s6, 0.15); ctx.fill();
  ctx.restore();
}

/** The drop in flight, wobbling as it falls. */
export function drawFallingDrop(ctx, c, x, y0, y1, p, t) {
  const y = y0 + (y1 - y0) * p;
  const w = 7.2 * (1 + 0.12 * Math.sin(t * 18));
  const h = 10.5 * (1 - 0.3 * p);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.quadraticCurveTo(x + w, y - h * 0.2, x + w * 0.8, y + h * 0.4);
  ctx.arc(x, y + h * 0.4, w * 0.8, 0, Math.PI);
  ctx.quadraticCurveTo(x - w, y - h * 0.2, x, y - h);
  ctx.closePath();
  ctx.fillStyle = darken(signalCol(c), 0.3); ctx.fill();
  ctx.translate(0, -1.5);
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.quadraticCurveTo(x + w, y - h * 0.2, x + w * 0.8, y + h * 0.4);
  ctx.arc(x, y + h * 0.4, w * 0.8, 0, Math.PI);
  ctx.quadraticCurveTo(x - w, y - h * 0.2, x, y - h);
  ctx.closePath();
  ctx.fillStyle = signalCol(c); ctx.fill();
  ellipse(ctx, x - 2.4, y - h * 0.35, 2, 3, -0.4);
  ctx.fillStyle = lighten(signalCol(c), 0.55); ctx.fill();
  ctx.restore();
}

// -- The switch dimer and the magnified cell -------------------------------------------

/** How wide the two pockets sit, in px. A tighter pocket holds them closer. */
const pocketGap = (fit) => 7.6 + (10 - fit) * 0.62;

/**
 * One switch dimer standing on the membrane: a stalk with a pocket at the top
 * of each of its two halves. A full dimer (both pockets taken) folds over and
 * is bent; an empty one stands straight with its two cups open.
 */
export function drawDimer(ctx, c, x, y, o = {}) {
  const bent = o.bent ?? 0;
  const fit = o.fit ?? FIT_DEF;
  const gap = pocketGap(fit);
  const col = mix(c.s5, c.glass, 0.2);
  const h = bent ? 16 : 26;          // a bent dimer is a short folded arm, a free one stands tall
  const lean = bent * 1.15;
  const topX = lean * 14;
  const stalk = (dy, fill) => {
    ctx.beginPath();
    ctx.moveTo(-3.8, dy + 3);
    ctx.lineTo(3.8, dy + 3);
    ctx.quadraticCurveTo(3.8 + topX * 0.7, dy - h * 0.62, topX + 4.6, dy - h);
    ctx.lineTo(topX - 4.6, dy - h);
    ctx.quadraticCurveTo(-3.8 + topX * 0.7, dy - h * 0.62, -3.8, dy + 3);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  ctx.save();
  ctx.translate(x, y);
  stalk(0, darken(col, 0.42));
  stalk(-1.5, col);
  // the two pockets, at the top of the two halves
  for (const s of [-1, 1]) {
    const px = topX + s * gap * 0.5, py = -h - 5.5;
    ctx.beginPath(); ctx.arc(px, py + 1.6, 5, 0, TAU);
    ctx.fillStyle = darken(col, 0.55); ctx.fill();
    ctx.beginPath(); ctx.arc(px, py, 5, 0, TAU);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.34); ctx.fill();
    ctx.beginPath(); ctx.arc(px, py, 5, 0, TAU);
    ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 2; ctx.stroke();
    if (bent > 0.5) {
      ctx.save();
      ctx.globalAlpha *= 0.4;
      ctx.beginPath(); ctx.arc(px, py, 7.5, 0, TAU);
      ctx.fillStyle = signalCol(c); ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.arc(px, py, 4, 0, TAU);
      ctx.fillStyle = signalCol(c); ctx.fill();
      ellipse(ctx, px - 1.4, py - 1.5, 1.5, 1.1, -0.5);
      ctx.fillStyle = lighten(signalCol(c), 0.55); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(px, py, 2.6, 0, TAU);
      ctx.fillStyle = darken(c.bgSurface, 0.5); ctx.fill();
    }
  }
  ctx.restore();
}

/** The glow genes, as a tape with a copy-rate bar; short copies fly off it when it runs. */
export function drawGenes(ctx, c, x, y, w, rate, t) {
  rr(ctx, x - w / 2, y + 3, w, 17, 8);
  ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
  rr(ctx, x - w / 2, y, w, 17, 8);
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.55); ctx.fill();
  const fw = (w - 8) * Math.max(0, Math.min(1, rate));
  if (fw > 1) {
    ctx.beginPath();
    rr(ctx, x - w / 2 + 4, y + 4, Math.max(6, fw), 9, 4.5);
    ctx.fillStyle = glowCol(c); ctx.fill();
  }
  // the rungs of the tape, so an empty one still reads as a tape
  ctx.save();
  ctx.globalAlpha *= 0.5;
  ctx.strokeStyle = darken(c.s5, 0.45);
  ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) {
    const rx = x - w / 2 + (i * w) / 5;
    ctx.beginPath(); ctx.moveTo(rx, y + 4); ctx.lineTo(rx, y + 13); ctx.stroke();
  }
  ctx.restore();
  if (rate > 0.05) {
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.5 + i / 3) % 1);
      const px = x - w / 2 + 10 + u * (w - 20);
      const py = y - 6 - 12 * Math.sin(u * Math.PI);
      ctx.save();
      ctx.globalAlpha *= Math.sin(u * Math.PI) * 0.9;
      rr(ctx, px, py, 11, 4.5, 2.2);
      ctx.fillStyle = glowCol(c); ctx.fill();
      ctx.restore();
    }
  }
}
/**
 * The magnified cell on the Lens: one bacterium's wall across the middle, the
 * switch dimers standing on it with their two pockets, the signal drifting in
 * from outside, and the glow genes' tape inside, copying at the current rate.
 * Drawn at any size: o.box = {x, y, r} (the Lens inset by default). No text is
 * drawn here, so the caller can label it with unscaled chips.
 */
export function drawZoomCell(ctx, c, t, o = {}) {
  const box = o.box ?? INSET;
  const fit = o.fit ?? FIT_DEF;
  const bent = o.bent ?? 0;
  const rate = o.rate ?? 0;
  const k = box.r / INSET.r;
  ctx.save();
  ctx.translate(box.x, box.y);
  ctx.scale(k, k);
  const R = INSET.r, memY = -18, half = R - 22;
  const outside = mix(c.bgSurface, c.stroke, 0.34);
  const inside = mix(mix(c.bgSurface, c.stroke, 0.5), glowCol(c), 0.3 * rate);
  // the glass
  ctx.beginPath(); ctx.arc(0, 7, R + 8, 0, TAU);
  ctx.fillStyle = darken(c.bgSurface, 0.45); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, R + 8, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU);
  ctx.fillStyle = outside; ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, R - 2, 0, TAU); ctx.clip();
  ctx.beginPath();
  ctx.moveTo(-R, memY + 8);
  ctx.lineTo(R, memY + 8);
  ctx.lineTo(R, R);
  ctx.lineTo(-R, R);
  ctx.closePath();
  ctx.fillStyle = inside; ctx.fill();
  // signal drifting in from outside
  for (let i = 0; i < 7; i++) {
    const ph = i * 1.3;
    const px = Math.sin(t * 0.5 + ph) * (half * 0.78);
    const py = memY - 44 - ((t * 13 + i * 11) % 30);
    ctx.beginPath(); ctx.arc(px, py, 4, 0, TAU);
    ctx.fillStyle = signalCol(c); ctx.fill();
    ellipse(ctx, px - 1.3, py - 1.4, 1.3, 1, -0.5);
    ctx.fillStyle = lighten(signalCol(c), 0.5); ctx.fill();
  }
  // the wall, in the course's own bilayer
  drawBilayer(ctx, c, [{ x: -half, y: memY }, { x: 0, y: memY }, { x: half, y: memY }], {
    closed: false, band: 20, head: wallCol(c), pitch: 18, bead: 3.8,
  });
  const nBent = Math.round(bent * DIMERS);
  for (let i = 0; i < DIMERS; i++) {
    const px = -half + 10 + (i * (half * 2 - 20)) / (DIMERS - 1);
    drawDimer(ctx, c, px, memY - 9, { bent: i < nBent ? 1 : 0, fit });
  }
  // the rest of the cell: ribosomes and the cell's own loop of tape
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.42);
  for (let i = 0; i < 9; i++) {
    const px = -half * 0.8 + ((i * 37) % (half * 1.6));
    const py = memY + 26 + ((i * 23) % 34);
    ctx.beginPath(); ctx.arc(px, py, 2.6, 0, TAU); ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(half * 0.52, memY + 40, 15, 9, 0.5, 0.4, Math.PI * 1.7);
  ctx.strokeStyle = mix(c.bgSurface, c.s5, 0.6);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the light organ lighting up behind the genes
  if (rate > 0.04) {
    ctx.save();
    ctx.globalAlpha *= 0.5 * rate;
    ctx.beginPath(); ctx.arc(0, 30, R * 0.5, 0, TAU);
    ctx.fillStyle = glowCol(c); ctx.fill();
    ctx.restore();
  }
  // the glow genes, copying inside the cell
  drawGenes(ctx, c, 0, 30, R * 1.3, rate, t);
  ctx.restore();
  // the lens rim
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU);
  ctx.strokeStyle = darken(c.s2, 0.25); ctx.lineWidth = 4; ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (R + 4), Math.sin(a) * (R + 4));
    ctx.lineTo(Math.cos(a) * (R + 10), Math.sin(a) * (R + 10));
    ctx.strokeStyle = c.s2; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, R - 4, Math.PI * 0.74, Math.PI * 1.42);
  ctx.strokeStyle = lighten(c.glass, 0.5); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}

/** Where the "glow genes" chip belongs under a cell drawn at this box. */
export const genesChipY = (box) => box.y + box.r * 0.66;

/** The concentration at which a drawn response curve first passes half, or -1. */
export function thrFromCurve(curve) {
  const hit = curve.find((p) => p.g >= FLIP);
  return hit ? hit.c : -1;
}

/** The whole response of a pocket setting, one point per drop: the curve to draw. */
export function curveAt(fit) {
  const out = [];
  for (let i = 1; i <= MAX_DROPS; i++) {
    const conc = i * DROP_UM;
    out.push({ c: conc, g: settleGlow(conc, fit) });
  }
  return out;
}
// -- Cards and the response sweep -------------------------------------------------------

/** Axis grid as strokes (never fills: a fill band would swallow the tick labels). */
function plotGrid(ctx, c, o = {}) {
  const k = o.k ?? 1;
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.55 * k);
  ctx.lineWidth = 2;
  for (let i = 0; i <= 3; i++) {
    const px = PLOT.x0 + ((PLOT.x1 - PLOT.x0) * i) / 3;
    ctx.beginPath(); ctx.moveTo(px, PLOT.y0); ctx.lineTo(px, PLOT.y1); ctx.stroke();
  }
  for (let i = 0; i <= 2; i++) {
    const py = PLOT.y0 + ((PLOT.y1 - PLOT.y0) * i) / 2;
    ctx.beginPath(); ctx.moveTo(PLOT.x0, py); ctx.lineTo(PLOT.x1, py); ctx.stroke();
  }
  ctx.strokeStyle = c.stroke;
  ctx.beginPath();
  ctx.moveTo(PLOT.x0, PLOT.y1); ctx.lineTo(PLOT.x1, PLOT.y1);
  ctx.moveTo(PLOT.x0, PLOT.y0); ctx.lineTo(PLOT.x0, PLOT.y1);
  ctx.stroke();
  ctx.restore();
}

const sx = (conc) => PLOT.x0 + ((PLOT.x1 - PLOT.x0) * Math.max(0, Math.min(MAX_UM, conc))) / MAX_UM;
const sy = (g) => PLOT.y1 - (PLOT.y1 - PLOT.y0) * Math.max(0, Math.min(1, g));

/**
 * The record the learner builds: glow against signal, one point per drop.
 * pts: [{ c: uM, g: 0..1 }]. ghost: the sweep at the pocket's last setting.
 */
export function drawSweep(ctx, c, pts, o = {}) {
  const { x, y, w, h } = SWEEP_CARD;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, o.title ?? 'your sweep', x + 12, y + 17, { bg: c.labelMuted, size: 14, align: 'left' });
  plotGrid(ctx, c, { k: 1 });
  ctx.save();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.fillText('signal \u00b5M', PLOT.x1, PLOT.y1 + 18);
  ctx.restore();
  if (o.ghost?.length > 1) {
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.75);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    o.ghost.forEach((p, i) => (i ? ctx.lineTo(sx(p.c), sy(p.g)) : ctx.moveTo(sx(p.c), sy(p.g))));
    ctx.stroke();
    ctx.restore();
  }
  if (pts.length > 1) {
    ctx.save();
    ctx.strokeStyle = c.s1;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(sx(p.c), sy(p.g)) : ctx.moveTo(sx(p.c), sy(p.g))));
    ctx.stroke();
    ctx.restore();
  }
  for (const p of pts) {
    ctx.beginPath(); ctx.arc(sx(p.c), sy(p.g) + 2, 5.2, 0, TAU);
    ctx.fillStyle = darken(c.s1, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(sx(p.c), sy(p.g), 5.2, 0, TAU);
    ctx.fillStyle = c.s1; ctx.fill();
  }
  if (o.thr > 0) {
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sx(o.thr), PLOT.y0 - 4); ctx.lineTo(sx(o.thr), PLOT.y1);
    ctx.stroke();
    ctx.restore();
  }
  if (!pts.length) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.emptyText ?? 'one point per drop', (PLOT.x0 + PLOT.x1) / 2, (PLOT.y0 + PLOT.y1) / 2);
  }
}

/** A horizontal meter: the glow, the bent fraction, the copy rate. */
export function drawMeter(ctx, c, x, y, w, h, frac, col) {
  rr(ctx, x, y + 3, w, h + 2, (h + 2) / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.5); ctx.fill();
  const fw = Math.max(h, w * Math.max(0, Math.min(1, frac)));
  ctx.beginPath();
  rr(ctx, x, y, fw, h, h / 2);
  ctx.fillStyle = col; ctx.fill();
}

/** The night: water, moon, its beam, the sand. */
export function drawNight(ctx, c, t, o = {}) {
  ctx.fillStyle = c.bgDeep;
  ctx.fillRect(0, 0, W, NIGHT.sandY);
  ctx.fillStyle = waterCol(c);
  ctx.fillRect(0, 0, W, NIGHT.sandY);
  for (let i = 0; i < 26; i++) {
    const sx2 = ((i * 97) % W);
    const sy2 = ((i * 53) % (NIGHT.sandY - 20)) + 8;
    sparkle(ctx, sx2, sy2, 2.2, alpha(lighten(c.label, 0.75), 0.25 + 0.3 * Math.sin(t * 1.6 + i)));
  }
  drawSunbeam(ctx, c, 200, 520, 300, 640, 0, NIGHT.sandY, 0.7);
  // the moon
  const m = NIGHT.moon;
  ctx.beginPath(); ctx.arc(m.x, m.y, m.r + 3, 0, TAU);
  ctx.fillStyle = alpha(c.warning, 0.2); ctx.fill();
  const moon = lighten(c.warning, 0.45);
  ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, TAU);
  ctx.fillStyle = moon; ctx.fill();
  ctx.beginPath(); ctx.arc(m.x - 8, m.y - 6, 6, 0, TAU);
  ctx.fillStyle = mix(moon, c.bgDeep, 0.16); ctx.fill();
  ctx.beginPath(); ctx.arc(m.x + 9, m.y + 7, 4, 0, TAU);
  ctx.fillStyle = mix(moon, c.bgDeep, 0.24); ctx.fill();
  // the sand
  ctx.beginPath();
  ctx.moveTo(0, NIGHT.sandY + 12);
  ctx.quadraticCurveTo(180, NIGHT.sandY - 10, 360, NIGHT.sandY + 6);
  ctx.quadraticCurveTo(520, NIGHT.sandY + 20, W, NIGHT.sandY - 4);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
  ctx.fillStyle = nightSandCol(c); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, NIGHT.sandY + 12);
  ctx.quadraticCurveTo(180, NIGHT.sandY - 10, 360, NIGHT.sandY + 6);
  ctx.quadraticCurveTo(520, NIGHT.sandY + 20, W, NIGHT.sandY - 4);
  ctx.strokeStyle = lighten(nightSandCol(c), 0.28);
  ctx.lineWidth = 3; ctx.stroke();
}

/** The colony in the pouch, seen through the Lens: cells lighting as the glow climbs. */
const POUCH_AT = (() => {
  const rnd = mulberry32(21);
  const out = [];
  for (let ring = 0; ring < 4; ring++) {
    const n = ring === 0 ? 1 : ring * 6;
    const rad = ring * 21;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ring * 0.5;
      out.push({
        x: Math.cos(a) * rad + (rnd() - 0.5) * 6,
        y: Math.sin(a) * rad + (rnd() - 0.5) * 6,
        ang: (rnd() - 0.5) * 0.7,
      });
    }
  }
  return out;                                  // 37 cells
})();

export const POUCH_CELLS = POUCH_AT.length;

export function drawColony(ctx, c, t, o = {}) {
  const { x, y, r } = o.box ?? POUCH;
  const glow = o.glow ?? 0;
  const grown = o.grown ?? 0;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 5, r + 6, 0, TAU);
  ctx.fillStyle = darken(c.bgSurface, 0.45); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r + 6, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = mix(mix(darken(c.bgDeep, 0.5), c.s7, 0.2), glowCol(c), 0.08 + 0.62 * glow); ctx.fill();
  if (glow > 0.3) {
    ctx.save();
    ctx.globalAlpha *= 0.3 * (glow - 0.3);
    ctx.beginPath(); ctx.arc(x, y, r + 16, 0, TAU);
    ctx.fillStyle = glowCol(c); ctx.fill();
    ctx.restore();
  }
  if (grown > 0.02) {
    ctx.save();
    ctx.globalAlpha *= 0.34 * grown;
    ctx.beginPath(); ctx.arc(x, y, r - 3, 0, TAU);
    ctx.fillStyle = signalCol(c); ctx.fill();
    ctx.restore();
  }
  const n = POUCH_AT.length;
  const live = Math.round(glow * n);
  for (let i = 0; i < n; i++) {
    const cell = POUCH_AT[i];
    const lit = Math.max(0, Math.min(1, live - i));
    drawCell(ctx, c, x + cell.x, y + cell.y, 7 * (0.88 + 0.12 * lit), t, { lit, ang: cell.ang });
  }
  ctx.beginPath(); ctx.arc(x, y, r - 3, 0, TAU);
  ctx.strokeStyle = darken(nightSandCol(c), 0.4); ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r - 5, Math.PI * 0.74, Math.PI * 1.42);
  ctx.strokeStyle = lighten(c.glass, 0.5); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}

/**
 * The squid, seen from below: a pointed mantle with fins at the tail, two big
 * eyes, the light organ on the belly, eight arms and two long tentacles.
 * o: { glow 0..1, flat true for a silhouette, at {x,y}, dy offset,
 * squash [sx,sy], alpha } - a flat, squashed copy down on the sand is the
 * shadow the glow is there to cancel.
 */
export function drawSquid(ctx, c, t, o = {}) {
  const x = o.at?.x ?? NIGHT.squid.x;
  const y = o.at?.y ?? NIGHT.squid.y;
  const glow = o.glow ?? 0;
  const flat = o.flat ?? false;
  const bob = flat ? 0 : 3 * Math.sin(t * 0.9);
  const body = flat ? darken(c.bgDeep, 0.55) : c.s5;
  const belly = flat ? darken(c.bgDeep, 0.55) : mix(c.s5, c.glass, 0.42);
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y + bob + (o.dy ?? 0));
  if (o.squash) ctx.scale(o.squash[0], o.squash[1]);
  // the two long tentacles, then the eight arms
  ctx.strokeStyle = darken(body, 0.3);
  ctx.lineCap = 'round';
  for (const s2 of [-1, 1]) {
    const wig = 9 * Math.sin(t * 1.7 + s2);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s2 * 15, 30);
    ctx.quadraticCurveTo(s2 * (32 + wig), 60, s2 * (24 + wig), 96);
    ctx.stroke();
  }
  ctx.lineWidth = 6;
  for (let i = 0; i < 8; i++) {
    const a = -1 + (i / 7) * 2;
    const L = 44 + 9 * Math.sin(i * 1.7);
    const wig = 5 * Math.sin(t * 2.2 + i);
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * 19, 28);
    ctx.quadraticCurveTo(Math.sin(a) * (26 + wig), 28 + L * 0.6, Math.sin(a) * (30 + wig * 1.6), 28 + L);
    ctx.stroke();
  }
  // the fins, at the tail
  for (const s2 of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s2 * 13, -78);
    ctx.quadraticCurveTo(s2 * 62, -76, s2 * 46, -30);
    ctx.quadraticCurveTo(s2 * 30, -52, s2 * 13, -50);
    ctx.closePath();
    ctx.fillStyle = flat ? body : darken(body, 0.2); ctx.fill();
    if (!flat) {
      ctx.beginPath();
      ctx.moveTo(s2 * 13, -81);
      ctx.quadraticCurveTo(s2 * 58, -79, s2 * 43, -35);
      ctx.quadraticCurveTo(s2 * 28, -55, s2 * 13, -53);
      ctx.closePath();
      ctx.fillStyle = mix(body, c.glass, 0.22); ctx.fill();
    }
  }
  // the mantle: a cone, pointed at the tail
  const mantle = (dy, fill) => {
    ctx.beginPath();
    ctx.moveTo(0, -94 + dy);
    ctx.quadraticCurveTo(33, -66 + dy, 31, 8 + dy);
    ctx.quadraticCurveTo(29, 34 + dy, 0, 38 + dy);
    ctx.quadraticCurveTo(-29, 34 + dy, -31, 8 + dy);
    ctx.quadraticCurveTo(-33, -66 + dy, 0, -94 + dy);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  mantle(4, flat ? body : darken(body, 0.34));
  mantle(0, body);
  if (!flat) {
    ellipse(ctx, 0, -30, 17, 30, 0);
    ctx.fillStyle = belly; ctx.fill();
    ellipse(ctx, -8, -52, 5.5, 17, -0.2);
    ctx.fillStyle = lighten(body, 0.45); ctx.fill();
    for (const s2 of [-1, 1]) {
      ellipse(ctx, s2 * 21, 2, 11, 12, 0);
      ctx.fillStyle = darken(body, 0.45); ctx.fill();
      ellipse(ctx, s2 * 21, 0, 11, 12, 0);
      ctx.fillStyle = lighten(c.label, 0.72); ctx.fill();
      ellipse(ctx, s2 * 21 + s2 * 1.6, 1, 5.4, 6);
      ctx.fillStyle = c.bgDeep; ctx.fill();
      ellipse(ctx, s2 * 21 + s2 * 1.6 - 2, -1, 2, 2);
      ctx.fillStyle = lighten(c.label, 0.9); ctx.fill();
    }
    // the light organ on the belly: the pouch the bacteria live in
    ctx.beginPath(); ctx.arc(0, 26, 22, 0, TAU);
    ctx.fillStyle = alpha(glowCol(c), 0.2 + 0.5 * glow); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 24, 15, 0, TAU);
    ctx.fillStyle = mix(c.bgSurface, glowCol(c), 0.22 + 0.72 * glow); ctx.fill();
    ellipse(ctx, -4, 20, 5, 3.4, -0.4);
    ctx.fillStyle = lighten(glowCol(c), 0.5 + 0.3 * glow); ctx.fill();
  }
  ctx.restore();
}
/** A little lens ring with a dashed leader: the magnified window onto the pouch. */
export function drawLensRing(ctx, c, cx, cy, r, tx, ty, t) {
  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(tx, ty, 4, 0, TAU);
  ctx.fillStyle = c.accent; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r + 6, 0, TAU);
  ctx.strokeStyle = lighten(c.accent, 0.2); ctx.lineWidth = 4; ctx.stroke();
  ctx.restore();
}

// -- The observe model: the dish, drop by drop ---------------------------------------

/**
 * The dish the learner doses. step() returns 'land' when a drop lands, 'flip' on
 * the settle that first takes the glow to half, 'settled' on any other settle,
 * and null otherwise. Everything is at rest when phase is 'rest'.
 */
export class Dish {
  constructor(fit = FIT_DEF) { this.reset(fit); }

  reset(fit) {
    if (fit != null) this.fit = fit;
    this.drops = 0;
    this.phase = 'rest';
    this.t = 0;
    this.from = 0;
    this.shown = 0;
    this.target = 0;
    this.bentFrom = 0;
    this.bentShown = 0;
    this.bentTarget = 0;
    this.read = 0;
    this.bentRead = 0;
    this.pts = [];
    this.thr = -1;
    this.lastRead = -1;
  }

  get conc() { return this.drops * DROP_UM; }
  get busy() { return this.phase !== 'rest'; }
  get full() { return this.drops >= MAX_DROPS; }
  get splash() { return this.phase === 'settle' ? Math.max(0, 1 - this.t / 0.45) : 0; }
  /** How many drops wide the flip was: from the last dark reading to the first full one. */
  get flipWidth() {
    if (this.thr < 0) return -1;
    let lastDark = -1, firstFull = -1;
    this.pts.forEach((p, i) => {
      if (p.g <= 0.02) lastDark = i;
      if (firstFull < 0 && p.g >= 0.95) firstFull = i;
    });
    if (lastDark < 0 || firstFull < 0) return -1;
    return firstFull - lastDark;
  }

  addDrop() {
    if (this.busy || this.full) return false;
    this.drops++;
    this.phase = 'fall';
    this.t = 0;
    return true;
  }

  /** Advance; leftover time carries across the phase change, so a long dt cannot stall it. */
  step(d) {
    let event = null, left = d;
    while (left > 1e-6 && this.phase !== 'rest') {
      if (this.phase === 'fall') {
        const use = Math.min(FALL_S - this.t, left);
        this.t += use; left -= use;
        if (this.t < FALL_S) break;
        this.phase = 'settle';
        this.t = 0;
        this.from = this.shown;
        this.bentFrom = this.bentShown;
        this.target = settleGlow(this.conc, this.fit);
        this.bentTarget = bentOf(this.conc + FEED * this.target, this.fit);
        event = 'land';
        continue;
      }
      const use = Math.min(SETTLE_S - this.t, left);
      this.t += use; left -= use;
      const u = Math.min(1, this.t / SETTLE_S);
      const e = u < 1 ? 1 - Math.pow(1 - u, 2.2) : 1;
      this.shown = this.from + (this.target - this.from) * e;
      this.bentShown = this.bentFrom + (this.bentTarget - this.bentFrom) * e;
      if (u < 1) break;
      this.shown = this.target;
      this.bentShown = this.bentTarget;
      this.phase = 'rest';
      this.read = this.target;
      this.bentRead = this.bentTarget;
      this.pts.push({ c: this.conc, g: this.target });
      event = this.thr < 0 && this.target >= FLIP ? (this.thr = this.conc, 'flip') : 'settled';
    }
    return event;
  }
}

// -- The what-if model: one night of the colony -------------------------------------

export const NIGHT_S = 10;            // seconds of run for the 60-minute night
export const NIGHT_MIN = 60;

/** The colony's glow, 0..1, at a fraction u of the night. loop = the feedback is in. */
export function nightGlow(u, loop) {
  if (u <= 0) return 0;
  const n = Math.pow(100, Math.min(1, u));       // the colony's headcount, 1 .. 100
  if (loop) {
    const k = Math.max(0, Math.min(1, (n - 7.3) / 1.6));
    return k * k * (3 - 2 * k);
  }
  const p = Math.pow(n, 1.6);
  return p / (p + Math.pow(73.6, 1.6));
}

/** The cell count the readout shows at a fraction of the night. */
export function nightCells(u) {
  const n = Math.pow(100, Math.min(1, u));
  return n < 3 ? 200 : n < 12 ? 1000 : n < 45 ? 6000 : 20000;
}

/** One night run, with or without the self-reinforcing loop. */
export class Colony {
  constructor(loopOn) { this.reset(loopOn); }

  reset(loopOn) {
    if (loopOn != null) this.loop = !!loopOn;
    this.u = 0;
    this.glow = 0;
    this.running = false;
    this.peakGlow = 0;
    this.halfAt = -1;
  }

  get busy() { return this.running; }
  get cells() { return nightCells(this.u); }

  start() {
    this.u = 0;
    this.glow = 0;
    this.peakGlow = 0;
    this.halfAt = -1;
    this.running = true;
  }

  step(d) {
    if (!this.running) return null;
    this.u = Math.min(1, this.u + d / NIGHT_S);
    this.glow = nightGlow(this.u, this.loop);
    this.peakGlow = Math.max(this.peakGlow, this.glow);
    if (this.halfAt < 0 && this.glow >= FLIP) this.halfAt = this.u;
    if (this.u >= 1) { this.running = false; return 'done'; }
    return null;
  }
}

// -- The explain model: one cell, the signal dialled by hand ---------------------------

export const SWEEP_S = 7;             // a full sweep of the dropper, in seconds
export const ZOOM = { x: 196, y: 300, r: 132 };

/**
 * A tick drawn as a stroke, never as the U+2713 character. That code point lives
 * in the dingbats block, and a font stack with no glyph for it renders an empty
 * box, so a "you have tried this one" mark would ride on colour alone.
 */
export function tickMark(ctx, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(2, r * 0.4);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x - r * 0.25, y + r * 0.72);
  ctx.lineTo(x + r, y - r * 0.7);
  ctx.stroke();
  ctx.restore();
}

/** A cross drawn as a stroke, on the same terms as `tickMark` (not U+2717). */
export function crossMark(ctx, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(2, r * 0.4);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.72, y - r * 0.72);
  ctx.lineTo(x + r * 0.72, y + r * 0.72);
  ctx.moveTo(x + r * 0.72, y - r * 0.72);
  ctx.lineTo(x - r * 0.72, y + r * 0.72);
  ctx.stroke();
  ctx.restore();
}

/** The magnified cell of the explain scene: the signal is the input, live. */
export class SwitchCell {
  constructor(fit = FIT_DEF) { this.reset(fit); }

  reset(fit) {
    if (fit != null) this.fit = fit;
    this.S = 0;
    this.sweeping = false;
    this.bent = 0;
    this.glow = 0;
  }

  get busy() { return this.sweeping; }
  get conc() { return this.S; }
  setSignal(S) {
    this.sweeping = false;
    this.S = Math.max(0, Math.min(MAX_UM, S));
    this._solve();
  }
  sweep() { this.S = 0; this.bent = 0; this.glow = 0; this.sweeping = true; }
  _solve() {
    let g = copyOf(bentOf(this.S, this.fit));
    for (let i = 0; i < 40; i++) {
      const n = copyOf(bentOf(this.S + FEED * g, this.fit));
      if (Math.abs(n - g) < 1e-6) { g = n; break; }
      g += (n - g) * 0.7;
    }
    this.glow = g;
    this.bent = bentOf(this.S + FEED * g, this.fit);
  }
  step(d) {
    if (!this.sweeping) return null;
    const before = this.glow >= FLIP;
    this.S = Math.min(MAX_UM, this.S + (MAX_UM / SWEEP_S) * d);
    this._solve();
    if (!before && this.glow >= FLIP) return 'flip';
    if (this.S >= MAX_UM) { this.sweeping = false; return 'end'; }
    return null;
  }
}
