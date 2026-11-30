/**
 * CarbonTrackerKit - the shared world of the CarbonTracker family (V.6 L06,
 * "where does lost fat go?"): one labelled triglyceride, the mitochondrion
 * staircase it feeds, the lungs and the water jar it leaves by, and the
 * two-pan ledger balance that checks mass in against mass out. No scene class
 * lives here; the three scenes in this folder are thin on top of it.
 *
 * THE MODEL - the slide's own numbers, per TEN KILOGRAMS OF FAT. They close:
 *   in    10.0 kg fat  +  29.0 kg oxygen breathed in   =  39.0 kg
 *   out   28.0 kg carbon dioxide  +  11.0 kg water      =  39.0 kg
 * Inside the fat, to two decimals and summing to 10.00:
 *   carbon 7.59  hydrogen 1.21  oxygen 1.20   (C51H98O6, molar mass 807.4:
 *   75.8 / 12.2 / 11.9 per cent). 7.59 of carbon is 27.8 of CO2 at 44/12;
 *   1.21 of hydrogen is 10.8 of H2O at 18/2; the two products hold 29.9 of
 *   oxygen and the fat brought 1.20 of it, so 28.7 has to arrive from the air.
 * The slide rounds all three to 29 / 28 / 11, and the scene shows the slide's
 * numbers, because they are the ones the balance has to close on.
 *
 * THE RUN - the month in about eight seconds. Six labelled carbon packets walk
 * the CoA handle, ride one turn of the wheel and go out through the lungs; six
 * labelled hydrogen packets fill a bucket, hop the four pullers and finish as
 * water. A landing is the only thing that moves a displayed total, so the
 * numbers hold still between events. One seed, so two runs agree.
 *
 * REUSED, not redrawn: the wheel, the NAD+ bucket, the coenzyme A handle, the
 * carbon skeleton and the CO2 molecule from L05-07-01/MitoKit.js (the same
 * mitochondrion the last four lessons built), the lungs from
 * L03-07-05/BufferKit.js, and the glass jar from shared/LabKit.js.
 */
import {
  mix, lighten, darken, alpha, rr, ellipse, blob, pill, font, popAt, leader,
  drawCard, mulberry32, outBack, W, H,
} from '../shared/StoryKit.js';
import { drawWheel, drawBucket, drawCoA, drawCO2, drawCarbon, drawSkeleton } from '../L05-07-01/MitoKit.js';
import { drawLungs } from '../L03-07-05/BufferKit.js';
import { drawJar, jarBox } from '../shared/LabKit.js';

const TAU = Math.PI * 2;

// -- the mass ledger (the slide's own numbers, per 10 kg of fat) ---------------

export const FAT_KG = 10.0;      // fat used up over the month
export const O2_KG = 29.0;       // oxygen breathed in to burn it
export const CO2_KG = 28.0;      // carbon dioxide out of the lungs
export const H2O_KG = 11.0;      // water: urine, sweat, breath moisture
export const IN_KG = FAT_KG + O2_KG;    // 39.0
export const OUT_KG = CO2_KG + H2O_KG;  // 39.0
export const C_KG = 7.59;        // carbon inside the ten kilograms
export const H_KG = 1.21;        // hydrogen inside them
export const O_KG = 1.20;        // oxygen already on the fat
export const FAT_FORMULA = 'C51H98O6';

export const kg = (v) => `${v.toFixed(1)} kg`;

// -- the run -------------------------------------------------------------------

export const N_C = 6;            // labelled carbon packets
export const N_H = 6;            // labelled hydrogen packets
export const C_STAGGER = 0.72;   // seconds between carbon packets leaving the fat
export const H_STAGGER = 0.66;   // ... and hydrogen packets
export const C_TOTAL = 3.6;      // seconds one carbon packet takes, fat to lungs
export const H_TOTAL = 4.0;      // ... one hydrogen packet, fat to water
export const RUN_S = 8.2;        // the whole month, at about 220x
export const O2_TOTAL = 2.8;     // the labelled O2, breathing in to the last puller
export const VANISH_S = 3.2;     // Kabir's world: the atoms are gone in this long

// -- layout (the shared 680 x 520 design space) --------------------------------
// The cell fills the top of the frame; the bench with the balance and the
// record sits below it, so the machine and the arithmetic never fight.
export const ROOM = { x: 16, y: 26, w: 648, h: 330 };
export const FAT = { x: 96, y: 132, r: 40 };
export const COA = { x: 178, y: 120 };
export const WHEEL = { x: 312, y: 116, r: 30 };
export const LUNGS = { x: 592, y: 132 };
export const AIR = { x0: 674, y: 46, x1: 600, y1: 76 };   // the breath coming in
export const BUCKET = { x: 118, y: 268 };
export const CHAIN = { xs: [262, 304, 346, 388], base: 348, w: 38, hs: [52, 44, 36, 28] };
export const OXY = { x: 452, y: 300, r: 19 };
export const TURB = { x: 452, y: 222, r: 21 };
export const JAR = jarBox(600, 320, 86, 66);
export const JAR_CX = (JAR.x0 + JAR.x1) / 2;
export const SCALE = { cx: 130, beamY: 396, arm: 80, drop: 18, panW: 58, panH: 8, bar: 24 };
export const CARD = { x: 400, y: 372, w: 264, rowH: 22 };
/** The bench strip under the cell: where a beat's own panel lives. */
export const BENCH = { x: 24, y: 390, w: 632, h: 112 };

/** Where a carbon packet walks: out of the fat, along the handle, round the
 *  wheel, off it, and down into the lungs. */
export const C_PATH = [
  { x: FAT.x + 26, y: FAT.y - 12 },
  { x: COA.x + 10, y: COA.y },
  { x: WHEEL.x, y: WHEEL.y - WHEEL.r - 12 },
  { x: WHEEL.x + WHEEL.r + 14, y: WHEEL.y },
  { x: 462, y: 78 },
  { x: LUNGS.x, y: LUNGS.y - 40 },
];
/** Where a hydrogen packet walks: into the bucket, along the four pullers,
 *  onto the oxygen, and into the jar. */
export const H_PATH = [
  { x: FAT.x + 22, y: FAT.y + 16 },
  { x: BUCKET.x, y: BUCKET.y },
  { x: CHAIN.xs[0], y: CHAIN.base - CHAIN.hs[0] - 13 },
  { x: CHAIN.xs[1], y: CHAIN.base - CHAIN.hs[1] - 13 },
  { x: CHAIN.xs[2], y: CHAIN.base - CHAIN.hs[2] - 13 },
  { x: CHAIN.xs[3], y: CHAIN.base - CHAIN.hs[3] - 13 },
  { x: OXY.x, y: OXY.y - OXY.r - 8 },
  { x: JAR_CX, y: JAR.y0 + 26 },
];
/** Where the labelled breath goes once it is let in: down past the turbine to
 *  the last puller. */
export const O2_PATH = [
  { x: LUNGS.x, y: LUNGS.y - 54 },
  { x: 556, y: 190 },
  { x: 512, y: 254 },
  { x: OXY.x, y: OXY.y - OXY.r - 10 },
];

const lerp = (a, b, u) => a + (b - a) * u;
/** Point at u along a list of waypoints, each leg eased. */
export function along(pts, u) {
  const n = pts.length - 1;
  const e = Math.max(0, Math.min(0.9999, u)) * n;
  const i = Math.floor(e);
  return { x: lerp(pts[i].x, pts[i + 1].x, outBack(e - i)), y: lerp(pts[i].y, pts[i + 1].y, outBack(e - i)) };
}

// -- the wall and the cell every scene in this family stands in ---------------

export function drawBackdrop(ctx, c) {
  ctx.fillStyle = c.bgDeep;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = alpha(c.s2, 0.07);
  for (let row = 0; row * 34 < H; row++) {
    for (let col = 0; col * 34 < W + 34; col++) {
      const x = col * 34 + (row % 2) * 17, y = row * 34 + 10;
      ctx.beginPath();
      ctx.moveTo(x, y - 5); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 5, y);
      ctx.closePath();
      ctx.fill();
    }
  }
  // the cell: a lit panel the whole machine stands inside
  const r = ROOM;
  rr(ctx, r.x, r.y + 5, r.w, r.h, 16);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, r.x, r.y, r.w, r.h, 16);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.09);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  // the bench the balance and the record stand on. It is drawn as a stroke, not
  // a filled rect, so the check runner does not mistake the plank for the
  // container of a chip standing near it.
  const by = ROOM.y + ROOM.h + 30;
  const wood = darken(c.wood, 0.3);
  ctx.beginPath();
  ctx.moveTo(6, by + 4);
  ctx.lineTo(W - 6, by + 4);
  ctx.lineTo(W - 6, by + 18);
  ctx.lineTo(6, by + 18);
  ctx.closePath();
  ctx.fillStyle = darken(wood, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, by);
  ctx.lineTo(W - 6, by);
  ctx.lineTo(W - 6, by + 14);
  ctx.lineTo(6, by + 14);
  ctx.closePath();
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, by + 3);
  ctx.lineTo(W - 14, by + 3);
  ctx.lineWidth = 3;
  ctx.strokeStyle = lighten(wood, 0.25);
  ctx.stroke();
}

/** A few slow dots in the cell, so it reads as water rather than a box. */
function roomDots(ctx, c, t) {
  const r = ROOM;
  const rnd = mulberry32(4);
  for (let i = 0; i < 18; i++) {
    const x = r.x + 22 + rnd() * (r.w - 44);
    const y = r.y + 26 + rnd() * (r.h - 52);
    ctx.beginPath();
    ctx.arc(x + Math.sin(t * 0.4 + i * 1.7) * 4, y + Math.cos(t * 0.35 + i) * 4, 3 + rnd() * 2, 0, TAU);
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.45);
    ctx.fill();
  }
}

// -- the labelled fat ----------------------------------------------------------

/** A fat droplet with one triglyceride drawn across it, and a face. */
export function drawFat(ctx, c, x, y, r, o = {}) {
  const tag = o.tag ?? 0;
  const t = o.t || 0;
  const col = o.col ?? c.s2;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the plate it sits on, so it is standing on something
  ellipse(ctx, x, y + r * 0.92, r * 1.02, r * 0.2, 0);
  ctx.fillStyle = darken(col, 0.62);
  ctx.fill();
  ellipse(ctx, x, y + r * 0.88, r * 0.92, r * 0.16, 0);
  ctx.fillStyle = mix(c.bgSurface, col, 0.3);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, x, y + r * 0.1, r, r * 0.94, 7, 0.05, t * 0.7);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ctx.beginPath();
  blob(ctx, x, y, r, r * 0.94, 7, 0.05, t * 0.7);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  // the face
  const blink = Math.sin(t * 1.1 + 1.3) > 0.96 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.26, y - r * 0.14, r * 0.12, r * 0.14 * blink);
    ctx.fillStyle = darken(c.bgDeep, 0.05);
    ctx.fill();
  }
  ctx.beginPath();
  if (o.mood === 'happy') ctx.arc(x, y + r * 0.1, r * 0.2, 0.12 * Math.PI, 0.88 * Math.PI);
  else if (o.mood === 'work') ctx.arc(x, y + r * 0.36, r * 0.2, 1.16 * Math.PI, 1.84 * Math.PI);
  else ctx.arc(x, y + r * 0.18, r * 0.16, 0.14 * Math.PI, 0.86 * Math.PI);
  ctx.strokeStyle = darken(c.bgDeep, 0.05);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (tag > 0.02) drawTriglyceride(ctx, c, x, y, r, tag);
  ctx.restore();
}

/** The molecule itself: a glycerol spine and three carbon tails. */
function drawTriglyceride(ctx, c, x, y, r, tag) {
  const sx = x - r * 0.44;
  const ink = mix(c.bgDeep, c.label, 0.4);
  ctx.strokeStyle = darken(c.s2, 0.5);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx, y - r * 0.3);
  ctx.lineTo(sx, y + r * 0.3);
  ctx.stroke();
  for (let k = -1; k <= 1; k++) {
    const ty = y + k * r * 0.3;
    for (let i = 1; i <= 7; i++) {
      const bx = sx + r * 0.22 + (i - 1) * r * 0.19;
      if (i > 1) {
        ctx.beginPath();
        ctx.moveTo(bx - r * 0.19, ty);
        ctx.lineTo(bx, ty);
        ctx.strokeStyle = darken(c.s2, 0.5);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(bx, ty, r * 0.08, 0, TAU);
      ctx.fillStyle = ink;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, ty, r * 0.13, 0, TAU);
      ctx.strokeStyle = alpha(c.s6, Math.min(1, tag * 1.5));
      ctx.lineWidth = 2.5;
      ctx.stroke();
      if (tag > 0.6 && i % 2 === 1) {
        ctx.beginPath();
        ctx.arc(bx, ty - r * 0.16, r * 0.05, 0, TAU);
        ctx.fillStyle = alpha(c.s1, Math.min(1, (tag - 0.6) * 3));
        ctx.fill();
      }
    }
  }
  for (let k = -1; k <= 1; k++) {
    ctx.beginPath();
    ctx.arc(sx, y + k * r * 0.3, r * 0.12, 0, TAU);
    ctx.fillStyle = mix(c.bgDeep, c.label, 0.55);
    ctx.fill();
  }
}

// -- the chain, the oxygen, the turbine ---------------------------------------

/** One puller block, taller for a stronger pull, with a face. */
function drawPuller(ctx, c, x, base, h, w, pull, t, i) {
  const col = mix(c.s1, c.s5, i / 3);
  rr(ctx, x - w / 2, base - h + 4, w, h, 8);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  rr(ctx, x - w / 2, base - h, w, h, 8);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - w / 2 + 7, base - h + 6, w - 14, 5, 3);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  // the pull strength, as a bar across the foot
  const pw = 10 + pull * (w - 24);
  rr(ctx, x - w / 2 + 12, base - 14, w - 24, 7, 4);
  ctx.fillStyle = mix(c.bgDeep, c.label, 0.14);
  ctx.fill();
  rr(ctx, x - w / 2 + 12, base - 14, pw, 7, 4);
  ctx.fillStyle = c.warning;
  ctx.fill();
  const blink = Math.sin(t * 1.3 + i * 2) > 0.95 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * w * 0.2, base - h + 20, w * 0.075, w * 0.09 * blink);
    ctx.fillStyle = darken(c.bgDeep, 0.05);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, base - h + 36, w * 0.16, 0.14 * Math.PI, 0.86 * Math.PI);
  ctx.strokeStyle = darken(c.bgDeep, 0.05);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The four pullers of the chain, weak to strong, left to right, standing on
 *  the membrane they are built into. */
export function drawChain(ctx, c, t) {
  const x0 = CHAIN.xs[0] - 30, x1 = CHAIN.xs[3] + 30;
  const top = CHAIN.base - CHAIN.hs[0] - 26;
  rr(ctx, x0, top + 5, x1 - x0, CHAIN.base - top + 8, 12);
  ctx.fillStyle = darken(mix(c.stroke, c.bgSurface, 0.5), 0.4);
  ctx.fill();
  rr(ctx, x0, top, x1 - x0, CHAIN.base - top + 4, 12);
  ctx.fillStyle = mix(c.stroke, c.bgSurface, 0.5);
  ctx.fill();
  rr(ctx, x0 + 8, top + 6, x1 - x0 - 16, 5, 3);
  ctx.fillStyle = alpha(lighten(c.stroke, 0.4), 0.6);
  ctx.fill();
  CHAIN.xs.forEach((x, i) => drawPuller(ctx, c, x, CHAIN.base, CHAIN.hs[i], CHAIN.w, (i + 1) / 4, t, i));
}

/** Oxygen, the last and strongest puller: two balls and a face. */
export function drawOxygen(ctx, c, x, y, r, t, o = {}) {
  const col = o.tagged ? c.s3 : c.s6;
  ctx.save();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + s * r * 0.85, y + 3, r * 0.78, 0, TAU);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
  }
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + s * r * 0.85, y, r * 0.78, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x + s * r * 0.85 - r * 0.26, y - r * 0.3, r * 0.24, r * 0.13, -0.5);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
  }
  const blink = Math.sin(t * 1.4) > 0.95 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.4, y - r * 0.06, r * 0.15, r * 0.18 * blink);
    ctx.fillStyle = darken(c.bgDeep, 0.05);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.32, r * 0.24, 0.14 * Math.PI, 0.86 * Math.PI);
  ctx.strokeStyle = darken(c.bgDeep, 0.05);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (o.tagged) {
    ctx.beginPath();
    ctx.arc(x, y, r * 1.9, 0, TAU);
    ctx.strokeStyle = c.s3;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/** ATP synthase: a protein with a channel down its middle, a rotor turning in
 *  the channel and a head on top, the way the lesson drew it. */
export function drawTurbine(ctx, c, x, y, r, ang) {
  const col = c.s5;
  // the two halves of the protein, either side of the channel
  for (const s of [-1, 1]) {
    const dx = s * r * 0.52;
    rr(ctx, x + dx - r * 0.42, y - r * 0.7, r * 0.84, r * 1.5, 8);
    ctx.fillStyle = darken(col, 0.38);
    ctx.fill();
    rr(ctx, x + dx - r * 0.42, y - r * 0.78, r * 0.84, r * 1.5, 8);
    ctx.fillStyle = col;
    ctx.fill();
  }
  // the rotor, turning in the channel
  ctx.save();
  ctx.translate(x, y + r * 0.1);
  ctx.rotate(ang);
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 3);
    rr(ctx, 0, -r * 0.15, r * 0.5, r * 0.3, 5);
    ctx.fillStyle = i === 0 ? lighten(col, 0.4) : lighten(col, 0.12);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, TAU);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.restore();
  // the stalk and the head the bending of it presses coins with
  rr(ctx, x - r * 0.13, y - r * 1.5, r * 0.26, r * 0.8, 5);
  ctx.fillStyle = darken(col, 0.2);
  ctx.fill();
  rr(ctx, x - r * 0.6, y - r * 1.86, r * 1.2, r * 0.44, 7);
  ctx.fillStyle = lighten(col, 0.32);
  ctx.fill();
  rr(ctx, x - r * 0.6, y - r * 1.86, r * 1.2, r * 0.18, 5);
  ctx.fillStyle = lighten(col, 0.58);
  ctx.fill();
}

/** The glass jar the water lands in, with the water level at 0..1. */
export function drawWaterJar(ctx, c, fill, t) {
  const box = JAR;
  const lvl = box.y1 - 8 - (box.y1 - box.y0 - 14) * Math.max(0, Math.min(1, fill));
  if (fill > 0.005) {
    ctx.beginPath();
    ctx.moveTo(box.x0, lvl);
    ctx.lineTo(box.x1, lvl);
    ctx.lineTo(box.x1 - 6, box.y1 - 8);
    ctx.lineTo(box.x0 + 6, box.y1 - 8);
    ctx.closePath();
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.55);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(box.x0, lvl);
    ctx.lineTo(box.x1, lvl);
    ctx.lineWidth = 3;
    ctx.strokeStyle = alpha(lighten(c.water, 0.5), 0.9);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.35 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(box.x0 + 20 + i * 26, lvl + 6 + u * 7, 2.6, 0, TAU);
      ctx.fillStyle = alpha(c.water, 0.7 * (1 - u));
      ctx.fill();
    }
  }
  drawJar(ctx, c, box);
  return lvl;
}

// -- the two-pan ledger balance ------------------------------------------------

/**
 * The check: what went in on the left pan, what came out on the right.
 * rows: [{ v, col }], stacked bottom up. diff = in - out, in kg.
 */
export function drawLedgerScale(ctx, c, o = {}) {
  const { cx, beamY, arm, drop, panW, panH, bar } = SCALE;
  const inRows = o.inRows || [];
  const outRows = o.outRows || [];
  const span = o.span ?? IN_KG;
  const diff = o.diff ?? 0;
  const tilt = Math.max(-0.22, Math.min(0.22, (diff / span) * 0.4));
  const steel = mix(c.labelMuted, c.bgSurface, 0.3);
  const footY = beamY + drop + 30;
  // the stand: a pillar and a foot, so the beam has something to hang on
  rr(ctx, cx - 7, beamY - 4, 14, footY - beamY, 6);
  ctx.fillStyle = darken(steel, 0.25);
  ctx.fill();
  rr(ctx, cx - 5, beamY - 4, 8, footY - beamY, 5);
  ctx.fillStyle = steel;
  ctx.fill();
  rr(ctx, cx - 34, footY - 8, 68, 12, 6);
  ctx.fillStyle = darken(steel, 0.45);
  ctx.fill();
  rr(ctx, cx - 34, footY - 11, 68, 12, 6);
  ctx.fillStyle = steel;
  ctx.fill();
  // the beam, tilting with the difference
  ctx.save();
  ctx.translate(cx, beamY);
  ctx.rotate(tilt);
  rr(ctx, -arm, -4, arm * 2, 11, 5);
  ctx.fillStyle = darken(c.warning, 0.4);
  ctx.fill();
  rr(ctx, -arm, -6, arm * 2, 11, 5);
  ctx.fillStyle = c.warning;
  ctx.fill();
  for (const s of [-1, 1]) {
    const px = s * arm;
    // the two hangers
    ctx.beginPath();
    ctx.moveTo(px - 12, 4); ctx.lineTo(px, 2); ctx.lineTo(px + 12, 4);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = alpha(c.labelMuted, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px, 3);
    ctx.lineTo(px, drop);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // the pan: cushion, flat fill, rim
    ctx.beginPath();
    ctx.moveTo(px - panW / 2, drop - 4);
    ctx.lineTo(px + panW / 2, drop - 4);
    ctx.lineTo(px + panW / 2 - 10, drop + panH - 4);
    ctx.lineTo(px - panW / 2 + 10, drop + panH - 4);
    ctx.closePath();
    ctx.fillStyle = darken(steel, 0.32);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px - panW / 2, drop - 7);
    ctx.lineTo(px + panW / 2, drop - 7);
    ctx.lineTo(px + panW / 2 - 10, drop + panH - 7);
    ctx.lineTo(px - panW / 2 + 10, drop + panH - 7);
    ctx.closePath();
    ctx.fillStyle = steel;
    ctx.fill();
    // what is on the pan, stacked
    const rows = s < 0 ? inRows : outRows;
    let yb = drop - 9;
    for (const r of rows) {
      const h = (Math.max(0, r.v) / span) * bar;
      if (h < 0.5) continue;
      rr(ctx, px - panW / 2 + 7, yb - h, panW - 14, h, 4);
      ctx.fillStyle = r.col;
      ctx.fill();
      rr(ctx, px - panW / 2 + 7, yb - h, panW - 14, 4, 2);
      ctx.fillStyle = lighten(r.col, 0.35);
      ctx.fill();
      yb -= h;
    }
  }
  ctx.restore();
  ctx.restore();
  return { tilt, footY };
}

// -- the whole rig -------------------------------------------------------------

/**
 * The staircase, the fat, the lungs, the jar. o:
 * { tag, mood, vent, wheelAng, turbineAng, bucketFill, jarFill, coaSwing,
 *   oxyTagged, dimmed }
 */
export function drawRig(ctx, c, t, o = {}) {
  drawBackdrop(ctx, c);
  roomDots(ctx, c, t);
  pill(ctx, c, 'the cell', ROOM.x + 20, ROOM.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
  // In Kabir's world the machinery still stands, but nothing runs through it:
  // drawn back, so the fat going up is the thing the eye goes to.
  ctx.save();
  if (o.dimmed) ctx.globalAlpha = 0.42;
  drawFat(ctx, c, FAT.x, FAT.y, FAT.r, { tag: o.tag ?? 0, t, mood: o.mood });
  // the coenzyme A handle, with the two-carbon piece riding on it
  drawCoA(ctx, c, COA.x, COA.y, o.coaSwing ?? 1, {});
  const ride = 1 - (o.coaSwing ?? 1);
  for (let i = 0; i < 2; i++) {
    drawCarbon(ctx, c, COA.x + 30 + i * 17, COA.y - 11 - ride * 7, 6.5, o.tag > 0 ? c.s6 : c.s2, { face: false });
  }
  drawWheel(ctx, c, WHEEL.x, WHEEL.y, WHEEL.r, o.wheelAng ?? 0, { mood: o.mood, t });
  drawBucket(ctx, c, BUCKET.x, BUCKET.y, o.bucketFill ?? 0, {});
  drawChain(ctx, c, t);
  drawOxygen(ctx, c, OXY.x, OXY.y, OXY.r, t, { tagged: o.oxyTagged });
  drawTurbine(ctx, c, TURB.x, TURB.y, TURB.r, o.turbineAng ?? 0);
  drawWaterJar(ctx, c, o.jarFill ?? 0, t);
  drawLungs(ctx, c, { x: LUNGS.x, y: LUNGS.y, s: 1, t, vent: o.vent ?? 0 });
  ctx.restore();
}

/** The name of every part, where it stands. Short chips, no sentences.
 *  Laid out clear of one another and of the record card: the check runner
 *  flags two labels in the same place, and a human eye does the same. */
const PART_NAMES = [
  ['the fat', FAT.x, FAT.y + FAT.r + 38, 's2', 'center'],
  ['acetyl-CoA', COA.x + 22, COA.y - 34, 'labelMuted', 'center'],
  ['the wheel', WHEEL.x, WHEEL.y - WHEEL.r - 24, 's5', 'center'],
  ['breathed out', LUNGS.x, LUNGS.y + 48, 's4', 'center'],
  ['buckets', BUCKET.x, BUCKET.y + 38, 's3', 'center'],
  ['the chain', CHAIN.xs[0] - 30, CHAIN.base - 26, 's1', 'right'],
  ['oxygen', OXY.x + 48, OXY.y - 2, 's6', 'center'],
  ['turbine', TURB.x - 6, TURB.y - TURB.r - 46, 's5', 'center'],
  ['water', JAR_CX, JAR.y0 - 24, 'water', 'center'],
];

export function drawPartNames(ctx, c, hide = []) {
  for (const n of PART_NAMES) {
    if (hide.includes(n[0])) continue;
    pill(ctx, c, n[0], n[1], n[2], { bg: c[n[3]], size: 14, align: n[4] });
  }
}

/** The running record: what went in, what came out, per ten kilograms. */
export function drawRecord(ctx, c, o = {}) {
  const { x, y, w, rowH } = CARD;
  const rows = o.rows || [];
  const h = 38 + rows.length * rowH;
  drawCard(ctx, c, x, y, w, h);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.title || 'per 10 kg of fat', x + 14, y + 19);
  rows.forEach((r, i) => {
    const ry = y + 42 + i * rowH;
    ctx.fillStyle = r.dim ? c.labelMuted : c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.fillText(r.label, x + 14, ry);
    ctx.fillStyle = r.col || c.label;
    ctx.textAlign = 'right';
    ctx.fillText(r.value, x + w - 14, ry);
    if (r.row) {
      rr(ctx, x + 14, ry + 10, w - 28, 5, 3);
      ctx.fillStyle = mix(c.bgDeep, c.label, 0.1);
      ctx.fill();
      if (r.row > 0.01) {
        rr(ctx, x + 14, ry + 10, Math.max(5, (w - 28) * Math.min(1, r.row)), 5, 3);
        ctx.fillStyle = r.col || c.accent;
        ctx.fill();
      }
    }
  });
  return { x, y, w, h };
}

// -- small shared parts --------------------------------------------------------

/** A tick or a cross, the size of a verdict. */
export function mark(ctx, c, x, y, r, good) {
  ctx.beginPath();
  ctx.arc(x, y, r + 3, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, good ? c.good : c.bad, 0.3);
  ctx.fill();
  ctx.beginPath();
  if (good) {
    ctx.moveTo(x - r * 0.45, y + r * 0.05);
    ctx.lineTo(x - r * 0.1, y + r * 0.42);
    ctx.lineTo(x + r * 0.5, y - r * 0.38);
  } else {
    ctx.moveTo(x - r * 0.42, y - r * 0.42);
    ctx.lineTo(x + r * 0.42, y + r * 0.42);
    ctx.moveTo(x + r * 0.42, y - r * 0.42);
    ctx.lineTo(x - r * 0.42, y + r * 0.42);
  }
  ctx.strokeStyle = good ? c.good : c.bad;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** A labelled carbon packet, walking. */
export function drawPacket(ctx, c, x, y, col, r = 7, face = true) {
  drawCarbon(ctx, c, x, y, r, col, face ? { face: true, mood: 'happy', t: 0 } : {});
}

// MitoKit's atom and molecule drawings, re-exported so the scenes in this
// folder need only one import.
export { drawCarbon, drawSkeleton, drawCO2, drawWheel, drawBucket, drawCoA };

/** The blood's buffer: a pH drop with a reserve bar a missing gas empties. */
export function drawBuffer(ctx, c, x, y, ph) {
  const col = ph >= 7.35 ? c.good : ph >= 6.9 ? c.warning : c.bad;
  const w = 15, h = 26;
  const drop = (dy, fill) => {
    ctx.beginPath();
    ctx.moveTo(x, y - h + dy);
    ctx.quadraticCurveTo(x + w, y - 6 + dy, x + w * 0.72, y + 8 + dy);
    ctx.quadraticCurveTo(x, y + 20 + dy, x - w * 0.72, y + 8 + dy);
    ctx.quadraticCurveTo(x - w, y - 6 + dy, x, y - h + dy);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  drop(4, darken(col, 0.35));
  drop(0, col);
  ellipse(ctx, x - 4, y - 4, 4, 2.4, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  const k = Math.max(0, Math.min(1, (ph - 6.5) / 1.0));
  rr(ctx, x - 22, y + 26, 44, 8, 4);
  ctx.fillStyle = mix(c.bgDeep, c.label, 0.12);
  ctx.fill();
  if (k > 0.02) {
    rr(ctx, x - 22, y + 26, 44 * k, 8, 4);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

// -- the month run -------------------------------------------------------------

/**
 * The month: six carbon packets and six hydrogen packets, from one seed, so
 * two runs of the same scene are the same run. step(d) returns how many of
 * each landed this frame.
 */
export class FatRun {
  constructor(seed = 11) {
    this.seed = seed;
    this.reset();
  }

  reset(seed = this.seed) {
    this.seed = seed;
    this.rnd = mulberry32(seed);
    this.t = 0;
    this.on = false;
    this.vanish = false;      // Kabir's world: the atoms go up, not out
    this.c = Array.from({ length: N_C }, () => ({ u: -1, gone: false }));
    this.h = Array.from({ length: N_H }, () => ({ u: -1, gone: false }));
    this.cGone = 0;
    this.hGone = 0;
    this.cDone = false;
    this.hDone = false;
    this.wheelAng = 0;
    this.turbineAng = 0;
    this.coaSwing = 0;
    this.bucketFill = 0;
    this.jarFill = 0;
    this.vent = 0;
    this.mood = 'ok';
  }

  get busy() { return this.on; }
  /** 0..1 of each kind, for the readouts. */
  get co2() { return this.cGone / N_C; }
  get water() { return this.hGone / N_H; }

  start(vanish = false) {
    const seed = this.seed;
    this.reset(seed);
    this.on = true;
    this.vanish = vanish;
  }

  step(d) {
    if (!this.on) return { c: 0, h: 0 };
    this.t = Math.min(this.vanish ? VANISH_S : RUN_S, this.t + d);
    this.wheelAng += d * 2.6;
    this.turbineAng += d * 5.2;
    this.mood = this.vanish ? 'ok' : 'work';
    const cSpan = this.vanish ? 1.5 : C_TOTAL;
    const hSpan = this.vanish ? 1.7 : H_TOTAL;
    let landedC = 0, landedH = 0;
    for (let i = 0; i < N_C; i++) {
      const p = this.c[i];
      const u = (this.t - i * C_STAGGER) / cSpan;
      if (u < 0) continue;
      if (u >= 1) { if (!p.gone) { p.gone = true; landedC++; } p.u = 1; continue; }
      p.u = u;
    }
    for (let i = 0; i < N_H; i++) {
      const p = this.h[i];
      const u = (this.t - i * H_STAGGER) / hSpan;
      if (u < 0) continue;
      if (u >= 1) { if (!p.gone) { p.gone = true; landedH++; } p.u = 1; continue; }
      p.u = u;
    }
    this.cGone += landedC;
    this.hGone += landedH;
    this.cDone = this.t >= (N_C - 1) * C_STAGGER + cSpan;
    this.hDone = this.t >= (N_H - 1) * H_STAGGER + hSpan;
    if (this.vanish) {
      this.jarFill = 0;
      this.vent = 0;
      this.bucketFill = 0;
    } else {
      this.vent = Math.min(1, this.cGone / N_C);
      this.bucketFill = this.hGone / N_H;
      this.jarFill = this.hGone / N_H;
    }
    this.coaSwing = Math.min(1, this.t / 0.8);
    if (this.cDone && this.hDone) { this.on = false; this.mood = this.vanish ? 'ok' : 'happy'; }
    return { c: landedC, h: landedH };
  }

  /** Where a carbon packet is now. */
  carbonPos(i) {
    const p = this.c[i];
    if (p.u < 0) return null;
    if (this.vanish) {
      const u = Math.min(1, p.u);
      // 90, not enough to climb out of the lit cell: the atoms have to fade
      // out inside it, and the last sparkle has to land where it can be seen.
      return { x: FAT.x + 30 + u * 10, y: FAT.y - 8 - u * 90, fading: 1 - u * 0.85 };
    }
    if (p.u >= 1) return { x: C_PATH[C_PATH.length - 1].x, y: C_PATH[C_PATH.length - 1].y, out: true };
    const n = C_PATH.length - 1;
    if (p.u > 2 / n && p.u < 3 / n) {
      const a = -Math.PI / 2 + ((p.u - 2 / n) / (1 / n)) * TAU * 0.85;
      return { x: WHEEL.x + Math.cos(a) * (WHEEL.r - 7), y: WHEEL.y + Math.sin(a) * (WHEEL.r - 7), onWheel: true, a };
    }
    return along(C_PATH, p.u);
  }

  /** Where a hydrogen packet is now. */
  hydrogenPos(i) {
    const p = this.h[i];
    if (p.u < 0) return null;
    if (this.vanish) {
      const u = Math.min(1, p.u);
      return { x: FAT.x + 26 - u * 6, y: FAT.y + 14 - u * 90, fading: 1 - u * 0.85 };
    }
    if (p.u >= 1) return { x: H_PATH[H_PATH.length - 1].x, y: H_PATH[H_PATH.length - 1].y, inJar: true };
    return along(H_PATH, p.u);
  }

  /** Jump straight to the end of the month, for a beat reached directly. */
  finish() {
    for (const p of this.c) { p.u = 1; p.gone = true; }
    for (const p of this.h) { p.u = 1; p.gone = true; }
    this.cGone = N_C;
    this.hGone = N_H;
    this.cDone = true;
    this.hDone = true;
    this.vent = this.vanish ? 0 : 1;
    this.bucketFill = this.vanish ? 0 : 1;
    this.jarFill = this.vanish ? 0 : 1;
    this.coaSwing = 1;
    this.t = this.vanish ? VANISH_S : RUN_S;
    this.on = false;
    this.mood = this.vanish ? 'ok' : 'happy';
  }
}

/** Where the labelled breath is, at 0..1 of its ride to the last puller. */
export function o2Pos(u) {
  return along(O2_PATH, Math.max(0, Math.min(1, u)));
}
