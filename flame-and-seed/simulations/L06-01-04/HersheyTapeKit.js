/**
 * HersheyTapeKit - the shared model and drawing for L06-01-04, the sabotage
 * lesson: suppose the coat's protein were the tape and the DNA only filler.
 *
 *   WORLDS / READINGS   the two worlds, and the four readings each one gives
 *   Layout / geometry   one bench: an apparatus box on the left, a record card
 *                       on the right, a shelf under both
 *   Drawing             the phage, the bacterium, the blender, the centrifuge
 *                       tube, the dishes, the syringe, the mouse, the culture
 *                       plate, the pot, the dabba, the two seeds
 *   LabelRun            the two-label experiment: infect, blend, spin, read
 *   MiceRun             Griffith's mice: heat-kill, mix, inject, wait, plate
 *   SeedRun             a seed boiled 5 min and a seed dried 10 years, soaked
 *   TapeBench           the whole board: the world dial, the three runs, the
 *                       four record rows, the learner's prediction, the sweep
 *
 * Nothing here extends anything. The scene files extend StoryScene directly.
 *
 * Where the props come from (S12.1: a prop means the same thing all course):
 *   the phage coat is --sim-protein (c.meat), the DNA core is c.s5, the
 *   sulphur label is c.warning and the phosphorus label is c.s1 - the same
 *   two labels L06-01-02 drew; the moong seed, the soak bowl and the water
 *   top are L00-01-03/SeedKit.js; the amino-acid bead and the double helix
 *   are L04-05-01/AminoKit.js and L04-08-03/ChargaffKit.js; the tick and the
 *   cross are ChargaffKit's mark().
 *
 * MODEL NUMBERS (the slide gives almost none, so these are the scene's own):
 *   Eight labelled dots on the virus in each batch. Five of them ride in with
 *   the injected tape when the labelled part is the tape in this world, none
 *   when it is not, so the pellet and the liquid are cleanly separated: five
 *   dots in the pellet, three in the liquid, or the other way round.
 *   The blend is drawn as 1.1 s and stands for the 40 s of blending; the spin
 *   is 1.3 s for the 10 min at 3000 g. The centrifuge pellet is a third of the
 *   liquid's depth, which is what a spun bacterial pellet looks like.
 *   Griffith's heat-kill is drawn as 2.0 s and stands for 10 min at 65 C, the
 *   temperature Griffith used. The mouse is then watched for 2.4 s, and the
 *   blood culture grows for 1.6 s.
 *   The seeds: boiled 5 min (the slide's own number) and dried 10 years (the
 *   slide's own number). The boil plays in 2.4 s and the decade in 2.6 s, and
 *   both are stated on the Lens card. A soaked seed is left 2.6 s to show
 *   whether it cracks.
 *   In the real world a seed dried ten years still sprouts, and one boiled for
 *   five minutes does not - the five-minute kill is the course's own earlier
 *   finding from L00-01-03, so it is left alone in both worlds and only the
 *   decade is a result this world gets wrong.
 */
import {
  alpha, mix, darken, lighten, rr, ellipse, blob, font, pill, leader,
  mulberry32, outBack, drawCard, drawShelf, drawFlame, sparkle, stadium,
} from '../shared/StoryKit.js';
import { drawSeed, drawBowl, drawWaterTop } from '../L00-01-03/SeedKit.js';
import { drawBead } from '../L04-05-01/AminoKit.js';
import { mark } from '../L04-08-03/ChargaffKit.js';

export { drawSeed, drawBowl, drawWaterTop, drawBead, mark };

// -- The two worlds -------------------------------------------------------------

/** The protein is the tape: the world this lesson builds. off is the real 1952. */
export const WORLDS = {
  on: { id: 'on', tape: 'sulphur', label: 'this world', other: 'phosphorus' },
  off: { id: 'off', tape: 'phosphorus', label: 'the real 1952', other: 'sulphur' },
};

/** The four things a tape has to do, and what each world says about each. */
export const READINGS = [
  { id: 'sulphur', name: 'sulphur label', tag: 'sulphur', exp: 'labels',
    on: 'pellet', off: 'liquid', lede: 'in the cells', lede2: 'in the liquid' },
  { id: 'phosphorus', name: 'phosphorus label', tag: 'phosphorus', exp: 'labels',
    on: 'liquid', off: 'pellet', lede: 'in the cells', lede2: 'in the liquid' },
  { id: 'mice', name: "Griffith's mice", tag: 'mice', exp: 'mice',
    on: 'lives', off: 'dies', lede: 'the mouse lives', lede2: 'the mouse dies' },
  { id: 'seed', name: 'seed, dry 10 years', tag: 'seed', exp: 'seeds',
    on: 'dead', off: 'sprouts', lede: 'no sprout', lede2: 'it sprouts' },
];

/** A short value chip for a reading, in the given world. */
export function readValue(id, world) {
  const r = READINGS.find((x) => x.id === id);
  return world === 'on' ? r.on : r.off;
}
/** Was this world's answer the one really measured? */
export function readReal(id, world) {
  const r = READINGS.find((x) => x.id === id);
  return (world === 'on' ? r.on : r.off) === r.off;
}

// -- Colour helpers --------------------------------------------------------------

export function coatCol(c) { return c.meat; }              // the protein coat
export function coreCol(c) { return c.s5; }               // the DNA core
export function glowCol(c, label) { return label === 'sulphur' ? c.warning : c.s1; }
export function worldCol(c, world) { return world === 'on' ? c.s6 : c.accent; }

// -- Layout ---------------------------------------------------------------------

export const LAY = {
  shelfY: 440,
  box: { x: 16, y: 52, w: 372, h: 380 },
  rec: { x: 404, y: 52, w: 256, h: 380 },
  topY: 24,
  hintY: 478,
  recTitle: 72,
  pred: { y: 136, x0: 420, gap: 8 },
  rows: { y0: 186, dy: 64, h: 60, x: 412, w: 240 },
  dotX: 428,
  nameX: 446,
  valX: 542,
};

export const BOX = LAY.box;
export const BOX_CX = LAY.box.x + LAY.box.w / 2;

export const STATIONS = {
  labels: { name: 'the two labels', act: 'run the blend' },
  mice: { name: "Griffith's mice", act: 'inject the mouse' },
  seeds: { name: 'the seeds', act: 'boil, dry, soak' },
};

// -- Small drawing helpers --------------------------------------------------------

function hexPath(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = rot + (i / 6) * Math.PI * 2;
    const px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

/** Fill a path twice: once 5 px low in the cushion shade, once in place. */
function cushion(ctx, path, col, dy = 5) {
  ctx.save();
  ctx.translate(0, dy);
  path();
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.restore();
  path();
  ctx.fillStyle = col;
  ctx.fill();
}

function face(ctx, c, x, y, r, mood, col) {
  const ink = darken(col, 0.75);
  const er = Math.max(2.6, r * 0.13);
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.34, ey = y - r * 0.04;
    if (mood === 'dead') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - er, ey - er); ctx.lineTo(ex + er, ey + er);
      ctx.moveTo(ex + er, ey - er); ctx.lineTo(ex - er, ey + er);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, ey, er, er * 1.15);
      ctx.fillStyle = lighten(col, 0.92);
      ctx.fill();
      ellipse(ctx, ex + er * 0.25, ey + er * 0.2, er * 0.55, er * 0.6);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'dead') ctx.arc(x, y + r * 0.44, r * 0.13, Math.PI * 1.15, Math.PI * 1.85);
  else if (mood === 'wow') ellipse(ctx, x, y + r * 0.38, r * 0.13, r * 0.15);
  else ctx.arc(x, y + r * 0.3, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

/** Three wavy rising lines: steam over a pot, or heat over a pan. */
function steam(ctx, c, x, y, t, k = 1) {
  ctx.save();
  ctx.strokeStyle = lighten(c.glass, 0.65);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.45 + i / 3) % 1;
    ctx.globalAlpha = 0.7 * k * Math.sin(u * Math.PI);
    const bx = x - 24 + i * 24, by = y - u * 30;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + 8, by - 7, bx, by - 14);
    ctx.quadraticCurveTo(bx - 8, by - 21, bx, by - 28);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A little paired strand, drawn with no letters at all: at the size a dabba's
 * window and a phage's core need them, ChargaffKit's base tokens would put five
 * 14 px letters on top of one another. Two sine rails and four rungs is all
 * the shape needs here.
 */
export function drawMiniHelix(ctx, c, x, yTop, yBot, half) {
  const n = 24;
  const rail = (side, col) => {
    ctx.beginPath();
    for (let k = 0; k <= n; k++) {
      const f = k / n;
      const th = f * 5.2;
      const px = x + side * half * Math.cos(th);
      const py = yTop + (yBot - yTop) * f;
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(2, half * 0.3);
    ctx.lineCap = 'round';
    ctx.stroke();
  };
  rail(-1, darken(c.labelMuted, 0.25));
  rail(1, c.labelMuted);
  ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.55);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 1; i < 5; i++) {
    const f = i / 5;
    const th = f * 5.2;
    const y = yTop + (yBot - yTop) * f;
    ctx.moveTo(x - half * Math.cos(th) + 2, y);
    ctx.lineTo(x + half * Math.cos(th) - 2, y);
  }
  ctx.stroke();
}

// -- The virus ---------------------------------------------------------------------

export const PHAGE = { x: 70, y: 236, r: 36, tail: 58 };
export const LEGEND_Y = 118;

/** The two labels, named once, so the glow dots mean something. */
export function drawLabelKey(ctx, c) {
  let x = 34;
  for (const [label, part, col] of [['sulphur', 'coat', c.warning], ['phosphorus', 'core', c.s1]]) {
    ctx.beginPath();
    ctx.arc(x + 7, LEGEND_Y, 6, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    x += 18;
    x += pill(ctx, c, `${label}: ${part}`, x, LEGEND_Y, { bg: c.raised, size: 14, align: 'left', ink: c.label }).w + 12;
  }
}

/**
 * A bacteriophage on its host: hexagonal coat, tail, base plate, three fibres,
 * and a face. The glow dots are the caller's business, so they can travel.
 */
export function drawPhage(ctx, c, x, y, s, t, o = {}) {   // o.core 0..1 shows the DNA core
  const col = coatCol(c);
  const bob = Math.sin(t * 2.2) * 1.6;
  const hy = y - (o.lift ?? 0) * 14 + bob;
  const r = PHAGE.r * s;
  ctx.save();
  const tailH = PHAGE.tail * s;
  rr(ctx, x - 5 * s, hy + r * 0.72, 10 * s, tailH, 5 * s);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  rr(ctx, x - 5 * s, hy + r * 0.72 - 4, 10 * s, tailH, 5 * s);
  ctx.fillStyle = darken(col, 0.1);
  ctx.fill();
  cushion(ctx, () => rr(ctx, x - 18 * s, hy + r * 0.72 + tailH - 8, 36 * s, 10 * s, 5 * s), darken(col, 0.05), 4);
  ctx.strokeStyle = darken(col, 0.25);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + k * 14 * s, hy + r * 0.72 + tailH);
    ctx.quadraticCurveTo(x + k * 26 * s, hy + r * 0.72 + tailH + 6, x + k * 22 * s, hy + r * 0.72 + tailH + 16);
    ctx.stroke();
  }
  const head = () => hexPath(ctx, x, hy, r * 0.98, r * 0.88, 0.26);
  cushion(ctx, head, col);
  drawCore(ctx, c, x, hy, s, o.core ?? 0);
  ellipse(ctx, x - r * 0.44, hy - r * 0.5, r * 0.24, r * 0.13, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  face(ctx, c, x, hy + r * 0.3, r * 0.66, o.mood ?? 'happy', col);
  ctx.restore();
}

/** The DNA core inside the head: a dark pocket with a little helix in it. */
export function drawCore(ctx, c, x, y, s, k) {
  if (k <= 0.01) return;
  const r = PHAGE.r * s;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, k);
  ellipse(ctx, x, y - r * 0.3, r * 0.62, r * 0.32);
  ctx.fillStyle = mix(c.bgSurface, coreCol(c), 0.45);
  ctx.fill();
  drawMiniHelix(ctx, c, x, y - r * 0.48, y - r * 0.12, r * 0.34);
  ctx.restore();
}

// -- The host bacterium ---------------------------------------------------------------

export const BACT = { x: 110, y: 320, rx: 86, ry: 50 };

/**
 * The bacterium the phage lands on. o: {
 *   smooth  draw the slippery capsule halo
 *   jump    0..1 a small recoil
 *   tape    'dna' | 'protein' | null - what is shown inside it
 *   tapeK   0..1 how much of the tape is visible
 *   mood    'happy' | 'dead'
 */
export function drawBacterium(ctx, c, x, y, rx, ry, t, o = {}) {
  const col = mix(c.s3, c.bgSurface, 0.12);
  const jx = (o.jump ?? 0) * 6;
  ctx.save();
  if (o.smooth) {
    ellipse(ctx, x, y, rx + 9, ry + 9);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.4);
    ctx.fill();
  }
  cushion(ctx, () => rr(ctx, x - rx + jx, y - ry, rx * 2, ry * 2, ry * 0.85), col, 5);
  ellipse(ctx, x - rx * 0.45 + jx, y - ry * 0.42, rx * 0.26, ry * 0.18, -0.35);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  const k = o.tapeK ?? 0;
  if (k > 0.02 && o.tape) {
    ctx.save();
    rr(ctx, x - rx + jx, y - ry, rx * 2, ry * 2, ry * 0.85);
    ctx.clip();
    ctx.globalAlpha *= Math.min(1, k);
    if (o.tape === 'protein') {
      for (let i = 0; i < 5; i++) {
        const f = i / 4;
        drawBead(ctx, c, x - rx * 0.18 + rx * 0.62 * f + jx, y + ry * 0.3 + Math.sin(f * 7) * 9, 9, {
          t, ph: i, col: c.s4, face: 'happy',
        });
      }
    } else {
      drawMiniHelix(ctx, c, x + rx * 0.24 + jx, y - ry * 0.2, y + ry * 0.62, Math.max(12, rx * 0.18));
    }
    ctx.restore();
  }
  // the face sits to the right, clear of the phage's base plate
  if (!o.smooth) face(ctx, c, x + rx * 0.55 + jx, y, ry * 0.62, o.mood ?? 'happy', col);
  ctx.restore();
}

// -- The blender and the tube --------------------------------------------------------

export const BLEND = { x: 252, y: 306, w: 82, h: 106 };
export const TUBE = { x: 344, yTop: 176, w: 52, h: 158 };

/** A kitchen blender. o: { spin 0..1, fill 0..1 } */
export function drawBlender(ctx, c, x, y, w, h, t, o = {}) {
  const shell = mix(c.labelMuted, c.bgSurface, 0.18);
  const spin = o.spin ?? 0;
  const f = Math.max(0, Math.min(1, o.fill ?? 0));
  const top = y - h / 2, bot = y + h / 2 - 6;
  const jug = () => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top);
    ctx.lineTo(x + w / 2, top);
    ctx.quadraticCurveTo(x + w / 2 - 3, bot - 22, x + w / 2 - 13, bot);
    ctx.lineTo(x - w / 2 + 13, bot);
    ctx.quadraticCurveTo(x - w / 2 + 3, bot - 22, x - w / 2, top);
    ctx.closePath();
  };
  ctx.save();
  // handle
  ctx.strokeStyle = darken(shell, 0.1);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 4, top + 12);
  ctx.quadraticCurveTo(x + w / 2 + 14, y - 6, x + w / 2 + 9, bot - 16);
  ctx.stroke();
  // what is in it
  jug();
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.4);
  ctx.fill();
  if (f > 0.02) {
    ctx.save();
    jug();
    ctx.clip();
    const ly = bot - (bot - top - 6) * f;
    ctx.beginPath();
    ctx.moveTo(x - w, ly);
    for (let i = 0; i <= 10; i++) {
      ctx.lineTo(x - w + (i * 2 * w) / 10, ly + Math.sin(i * 1.1 + t * 6) * 2.5);
    }
    ctx.lineTo(x + w, bot + 12);
    ctx.lineTo(x - w, bot + 12);
    ctx.closePath();
    ctx.fillStyle = mix(c.water, c.bgSurface, 0.18);
    ctx.fill();
    ctx.restore();
  }
  // the blade
  ctx.save();
  ctx.translate(x, bot - 16);
  ctx.rotate(t * (2 + spin * 30));
  ctx.strokeStyle = darken(c.glass, 0.45);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.22, 0); ctx.lineTo(w * 0.22, 0);
  ctx.moveTo(0, -6); ctx.lineTo(0, 6);
  ctx.stroke();
  ctx.restore();
  jug();
  ctx.strokeStyle = alpha(mix(shell, c.bgDeep, 0.25), 0.95);
  ctx.lineWidth = 3;
  ctx.stroke();
  ellipse(ctx, x - w * 0.22, y - 4, w * 0.08, h * 0.22, -0.1);
  ctx.fillStyle = alpha(lighten(c.glass, 0.7), 0.3);
  ctx.fill();
  // lid and base
  cushion(ctx, () => rr(ctx, x - w / 2 - 5, top - 10, w + 10, 13, 6), shell, 4);
  ctx.beginPath();
  ctx.arc(x, top - 13, 6, 0, Math.PI * 2);
  ctx.fillStyle = darken(shell, 0.2);
  ctx.fill();
  cushion(ctx, () => rr(ctx, x - w / 2 - 9, bot, w + 18, 22, 8), darken(shell, 0.18), 4);
  ctx.beginPath();
  ctx.arc(x, bot + 11, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = f > 0.4 ? c.accent : darken(shell, 0.6);
  ctx.fill();
  ctx.restore();
}

/** A centrifuge tube with a pellet at the bottom. o: { pellet 0..1, liquid 0..1 } */
export function drawTube(ctx, c, x, yTop, w, h, t, o = {}) {
  const liq = yTop + 16 + (h - 34) * (1 - Math.max(0, Math.min(1, o.liquid ?? 0.9)));
  ctx.save();
  rr(ctx, x - w / 2, yTop, w, h, w * 0.44);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.55);
  ctx.fill();
  ctx.save();
  rr(ctx, x - w / 2, yTop, w, h, w * 0.44);
  ctx.clip();
  ctx.fillStyle = mix(c.water, c.bgSurface, 0.5);
  ctx.fillRect(x - w / 2, liq, w, yTop + h - liq);
  ctx.fillStyle = lighten(c.water, 0.45);
  ctx.fillRect(x - w / 2, liq, w, 3);
  const p = Math.max(0, Math.min(1, o.pellet ?? 0));
  if (p > 0.02) {
    const ph = 8 + p * 16;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yTop + h);
    ctx.quadraticCurveTo(x, yTop + h - ph * 1.9, x + w / 2, yTop + h);
    ctx.closePath();
    ctx.fillStyle = mix(c.mold, c.bgSurface, 0.28);
    ctx.fill();
  }
  ctx.restore();
  rr(ctx, x - w / 2, yTop, w, h, w * 0.44);
  ctx.strokeStyle = alpha(mix(c.glass, c.bgSurface, 0.35), 0.95);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = alpha(c.labelMuted, 0.7);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 1; i < 4; i++) {
    const y = yTop + 22 + i * 28;
    ctx.moveTo(x + w / 2 - 13, y); ctx.lineTo(x + w / 2 - 4, y);
  }
  ctx.stroke();
  ellipse(ctx, x - w * 0.24, yTop + h * 0.4, w * 0.09, h * 0.15, -0.1);
  ctx.fillStyle = alpha(lighten(c.glass, 0.7), 0.32);
  ctx.fill();
  void t;
  ctx.restore();
}

// -- Griffith's bench -------------------------------------------------------------------

export const DISH = { a: { x: 100, y: 152, r: 52 }, b: { x: 300, y: 152, r: 52 } };
export const PLATE = { x: 312, y: 338, r: 46 };
export const MOUSE = { x: 150, y: 352, s: 1.1 };

/** A petri dish seen from above. o: { colonies: [{dx,dy,r,coated}] } */
export function drawDish(ctx, c, x, y, r, t, o = {}) {
  ctx.save();
  ellipse(ctx, x, y + 6, r + 7, r + 7);
  ctx.fillStyle = alpha(darken(c.bgDeep, 0.3), 0.35);
  ctx.fill();
  cushion(ctx, () => ellipse(ctx, x, y, r + 7, r + 7), mix(c.labelMuted, c.bgSurface, 0.16), 5);
  ellipse(ctx, x, y, r, r);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.24);
  ctx.fill();
  for (const q of o.colonies || []) {
    const cx2 = x + q.dx, cy2 = y + q.dy;
    const col = q.coated ? mix(c.mold, c.waste, (q.dead ?? 0) * 0.85) : mix(c.s3, c.waste, 0.55);
    if (q.coated) {
      ellipse(ctx, cx2, cy2, q.r * 1.9, q.r * 1.9);
      ctx.fillStyle = mix(c.bgSurface, c.glass, 0.5);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx2, cy2 + 2, q.r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx2, cy2, q.r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, cx2 - q.r * 0.3, cy2 - q.r * 0.32, q.r * 0.32, q.r * 0.18, -0.5);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
  }
  void t;
  ctx.restore();
}

/** A syringe pointing down-left. o: { fill 0..1, push 0..1 } */
export function drawSyringe(ctx, c, x, y, s, o = {}) {
  const glass = mix(c.bgSurface, c.glass, 0.32);
  const f = Math.max(0, Math.min(1, o.fill ?? 0));
  const push = Math.max(0, Math.min(1, o.push ?? 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.scale(s, s);
  cushion(ctx, () => rr(ctx, -46, -12, 64, 24, 8), glass, 4);
  ctx.save();
  rr(ctx, -43, -9, 58, 18, 6);
  ctx.clip();
  ctx.fillStyle = mix(c.s1, c.bgSurface, 0.2);
  ctx.fillRect(-43, 0, 58 * f, 12);
  ctx.restore();
  rr(ctx, 18, -4, 24 * (1 - push) + 8, 8, 4);
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.15);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-46, -10); ctx.lineTo(-72, 0); ctx.lineTo(-46, 10);
  ctx.closePath();
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.3);
  ctx.fill();
  ctx.restore();
}

/** A mouse. o: { dead 0..1 } */
export function drawMouse(ctx, c, x, y, s, t, o = {}) {
  const col = mix(c.labelMuted, c.bgSurface, 0.2);
  const dead = o.dead ?? 0;
  const squash = dead * 0.24;
  const breathe = dead > 0.5 ? 0 : Math.sin(t * 2.6) * 1.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (1 + squash * 0.18), s * (1 - squash));
  // tail
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, 10);
  if (dead > 0.5) ctx.quadraticCurveTo(-64, 22, -84, 12);
  else ctx.quadraticCurveTo(-62, -8, -46, -30);
  ctx.stroke();
  // body
  const body = () => ellipse(ctx, 0, 4, 42, 26);
  cushion(ctx, body, col, 5);
  ellipse(ctx, -16, -10, 15, 7, -0.35);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  // ear
  ellipse(ctx, 24, -28, 13, 13);
  ctx.fillStyle = darken(col, 0.12);
  ctx.fill();
  ellipse(ctx, 24, -28, 7, 7);
  ctx.fillStyle = mix(c.s6, col, 0.5);
  ctx.fill();
  // head
  cushion(ctx, () => ellipse(ctx, 34, -6, 23, 21), col, 4);
  // eye and nose
  ctx.beginPath();
  ctx.arc(42, -12, 5, 0, Math.PI * 2);
  if (dead > 0.5) {
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.moveTo(38, -16); ctx.lineTo(46, -8);
    ctx.moveTo(46, -16); ctx.lineTo(38, -8);
    ctx.stroke();
  } else {
    ctx.fillStyle = darken(col, 0.78);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(43.5, -13.5, 1.7, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.9);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(56, -3, 4, 0, Math.PI * 2);
  ctx.fillStyle = c.s6;
  ctx.fill();
  // whiskers
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(53, 2); ctx.lineTo(74, -1);
  ctx.moveTo(53, 6); ctx.lineTo(73, 11);
  ctx.stroke();
  // feet
  for (const fx of [-18, 14]) {
    ellipse(ctx, fx, 28, 9, 5);
    ctx.fillStyle = darken(col, 0.18);
    ctx.fill();
  }
  ctx.restore();
  void breathe;
}

// -- The seeds -----------------------------------------------------------------------------

export const SEED_COL = { boil: 104, dry: 296 };
const VESSEL = { y: 196, w: 104, h: 66 };
const BAR_Y = 128;
const SOAK = { y: 318, r: 34 };

/** A pot on a flame, with a seed in it. o: { boil 0..1 } */
export function drawPot(ctx, c, x, y, w, h, t, o = {}) {
  const col = mix(c.labelMuted, c.bgSurface, 0.14);
  const boil = o.boil ?? 0;
  const top = y - h / 2, bot = y + h / 2;
  ctx.save();
  if (boil > 0.02) {
    drawFlame(ctx, c, x, bot + 14, 0.5 + boil * 0.35, t);
    steam(ctx, c, x, top - 2, t, boil);
  }
  // handles
  ctx.strokeStyle = darken(col, 0.2);
  ctx.lineWidth = 4;
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + k * (w / 2 - 2), y, 12, -1.15, 1.15, k < 0);
    ctx.stroke();
  }
  const pot = () => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + 6);
    ctx.quadraticCurveTo(x - w / 2 - 3, bot - 16, x - w / 2 + 13, bot);
    ctx.lineTo(x + w / 2 - 13, bot);
    ctx.quadraticCurveTo(x + w / 2 + 3, bot - 16, x + w / 2, top + 6);
    ctx.closePath();
  };
  cushion(ctx, pot, col, 5);
  ellipse(ctx, x - w * 0.22, y + 2, w * 0.08, h * 0.24, -0.08);
  ctx.fillStyle = alpha(lighten(c.glass, 0.7), 0.32);
  ctx.fill();
  // rim and the water in it
  ellipse(ctx, x, top + 6, w / 2, 10);
  ctx.fillStyle = darken(col, 0.25);
  ctx.fill();
  ellipse(ctx, x, top + 5, w / 2 - 5, 7.5);
  ctx.fillStyle = mix(c.water, c.bgSurface, 0.25);
  ctx.fill();
  ellipse(ctx, x - w * 0.16, top + 4, w * 0.16, 3);
  ctx.fillStyle = alpha(lighten(c.water, 0.6), 0.5);
  ctx.fill();
  // the seed, jostled by the boil
  const jx = boil * Math.sin(t * 17) * 2.2;
  const jy = boil * Math.cos(t * 13) * 1.5;
  drawSeed(ctx, c, x + jx, y + 6 + jy, 1.05, t, { ang: 0.2, swell: 1, boiled: boil > 0.6 });
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.9 + i * 0.25) % 1;
    ctx.beginPath();
    ctx.arc(x - w * 0.28 + i * w * 0.19, y + h * 0.22 - u * h * 0.5, 3 + u * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.glass, 0.6), 0.55 * (1 - u));
    ctx.fill();
  }
  ctx.restore();
}

/**
 * A steel dabba, the tin a seed is stored in. o: { tangle 0..1 }
 * Through the little window: in the real world a neat paired strand that does
 * not move, in this world a fold that drifts further and further out of shape.
 */
export function drawDabba(ctx, c, x, y, w, h, t, o = {}) {
  const steel = mix(c.labelMuted, c.bgSurface, 0.12);
  const tangle = o.tangle ?? 0;
  const top = y - h / 2;
  ctx.save();
  const dome = () => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 3, top + 8);
    ctx.quadraticCurveTo(x, top - 13, x + w / 2 + 3, top + 8);
    ctx.closePath();
  };
  cushion(ctx, dome, darken(steel, 0.06), 4);
  cushion(ctx, () => rr(ctx, x - w / 2, top + 4, w, h - 4, 11), steel, 5);
  ctx.beginPath();
  ctx.arc(x, top - 11, 7, 0, Math.PI * 2);
  ctx.fillStyle = darken(steel, 0.2);
  ctx.fill();
  rr(ctx, x - w / 2 + 12, y - 6, w - 24, 8, 4);
  ctx.fillStyle = lighten(steel, 0.5);
  ctx.fill();
  // the window the seed's tape is seen through
  rr(ctx, x - 30, y - 20, 60, 42, 9);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.4);
  ctx.fill();
  ctx.save();
  rr(ctx, x - 30, y - 20, 60, 42, 9);
  ctx.clip();
  if (tangle < 0.5) {
    drawMiniHelix(ctx, c, x, y - 14, y + 16, 15);
  } else {
    const k = (tangle - 0.5) * 2;
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      drawBead(ctx, c, x - 19 + f * 38, y + Math.sin(f * 9 + k * 7) * (3 + k * 14), 7.5, {
        t, ph: i, col: c.s4, face: k > 0.55 ? 'squint' : 'happy',
      });
    }
  }
  ctx.restore();
  rr(ctx, x - 30, y - 20, 60, 42, 9);
  ctx.strokeStyle = alpha(lighten(steel, 0.4), 0.8);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/** A treatment's progress bar: a fixed track with a fill that only ever grows. */
export function drawBar(ctx, c, x, y, w, k, col) {
  rr(ctx, x - w / 2, y, w, 11, 5.5);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.6);
  ctx.fill();
  rr(ctx, x - w / 2 + 2, y + 2, (w - 4) * Math.max(0.04, Math.min(1, k)), 7, 3.5);
  ctx.fillStyle = col;
  ctx.fill();
}

/** The soak bowl, with the seed in it and whatever it is doing. */
export function drawSoak(ctx, c, x, y, t, o = {}) {
  drawBowl(ctx, c, x, y, SOAK.r, t);
  const dead = o.dead ?? 0;
  const grow = dead > 0.5 ? 0 : (o.root ?? 0);
  drawSeed(ctx, c, x - 2, y + 2, 1.2, t, {
    ang: 0.35, swell: o.swell ?? 0.9, boiled: o.boiled, crack: grow > 0.02 ? 1 : 0,
    root: grow, shoot: o.shoot ?? 0, squash: dead,
  });
  if (dead > 0.5) {
    ctx.save();
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 18, y - 16); ctx.lineTo(x + 32, y - 2);
    ctx.moveTo(x + 32, y - 16); ctx.lineTo(x + 18, y - 2);
    ctx.stroke();
    ctx.restore();
  }
}

/** Where a seed sits before and after the soak. */
export function seedIn(t, from, to, u) {
  const e = u <= 0 ? 0 : u >= 1 ? 1 : outBack(u);
  return { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e - Math.sin(u * Math.PI) * 14 };
}
// -- The two-label run ---------------------------------------------------------------------

export const LAB_PHASES = [
  { id: 'grow', s: 0.7 },
  { id: 'inject', s: 0.8 },
  { id: 'blend', s: 1.0 },
  { id: 'spin', s: 1.3 },
  { id: 'read', s: 0.6 },
];
const N_DOTS = 8;
const N_IN = 5;
export const LABELS = ['sulphur', 'phosphorus'];

/**
 * The two-label experiment in the protein-tape world. It runs both batches,
 * sulphur first, so one press answers both halves of the slide's question.
 * step(d) returns 'read' when a batch's numbers are in.
 */
export class LabelRun {
  constructor() { this.world = 'on'; this.reset(); }

  reset() {
    this.batch = 0;
    this.pi = -1;
    this.t = 0;
    this.moving = false;
    this.reads = [null, null];
    this.finished = false;
    this.seed = mulberry32(41);
    this.jit = [];
    for (let i = 0; i < N_DOTS; i++) this.jit.push({ a: this.seed(), b: this.seed(), c: this.seed() });
    this.gap = 0;
  }

  get label() { return LABELS[this.batch]; }
  get phase() { return this.pi < 0 ? 'wait' : LAB_PHASES[this.pi].id; }
  get k() { return this.pi < 0 ? 0 : Math.min(1, this.t / LAB_PHASES[this.pi].s); }
  get done() { return this.reads[0] != null && this.reads[1] != null; }
  get inside() { return this.world === 'on' ? 'sulphur' : 'phosphorus'; }
  /** 0..1, how much of the machine is running. */
  get spin() { return this.phase === 'blend' || this.phase === 'spin' ? this.k : 0; }

  setWorld(world) { if (this.world !== world) { this.world = world; this.reset(); } }

  start(world) {
    this.setWorld(world);
    this.reset();
    this.pi = 0;
    this.t = 0;
    this.moving = true;
  }

  step(d) {
    if (this.finished) return null;
    if (this.gap > 0) {
      this.gap -= d;
      if (this.gap > 0) return null;
      this.gap = 0;
      this.pi = 0;
      this.t = 0;
      return 'next';
    }
    if (this.pi < 0) return null;
    this.t += d;
    const ph = LAB_PHASES[this.pi];
    if (this.t < ph.s) return null;
    this.pi++;
    this.t = 0;
    if (this.pi >= LAB_PHASES.length) {
      this.reads[this.batch] = this.inside;
      this.moving = false;
      if (this.batch < LABELS.length - 1) {
        this.batch++;
        this.gap = 0.45;
        this.pi = -1;
        this.moving = true;
        return 'read';
      }
      this.finished = true;
      this.pi = LAB_PHASES.length - 1;
      this.t = LAB_PHASES[this.pi].s;
      return 'read';
    }
    return ph.id;
  }

  /** Where one glow dot is right now, in design coordinates. */
  dotPos(i, t) {
    const j = this.jit[i];
    const inCell = i < N_IN;
    const goesIn = inCell && this.label === this.inside;
    const ph = this.phase;
    const k = this.k;
    let x, y, glow = 1;
    const homeA = (i / N_DOTS) * Math.PI * 2;
    const rad = this.label === 'sulphur' ? 0.78 : 0.46;
    const hx = PHAGE.x + Math.cos(homeA) * PHAGE.r * rad;
    const hy = PHAGE.y + Math.sin(homeA) * PHAGE.r * rad * 0.86;
    if (ph === 'wait' || ph === 'grow') {
      const g = ph === 'grow' ? Math.min(1, k * 1.6) : 0;
      x = hx; y = hy; glow = 0.15 + g * 0.85;
    } else if (ph === 'inject') {
      const f = goesIn ? Math.max(0, (k - i * 0.06) * 1.6) : 0;
      const tx = BACT.x - 20 + (i / N_DOTS) * 76;
      const ty = BACT.y + 16 + Math.sin(i * 1.7) * 9;
      x = hx + (tx - hx) * f;
      y = hy + (ty - hy) * f + Math.sin(t * 6 + i) * 3 * (1 - f);
      glow = 0.15 + f * 0.85;
    } else if (ph === 'blend' || ph === 'spin') {
      const bx = BLEND.x + (j.a - 0.5) * 46;
      const by = BLEND.y + (j.b - 0.5) * 60;
      const px = TUBE.x + (j.a - 0.5) * (goesIn ? 26 : 30);
      const py = goesIn ? TUBE.yTop + TUBE.h - 13 - j.c * 6 : TUBE.yTop + 34 + j.b * 92;
      const f = ph === 'blend' ? 0 : Math.min(1, k * 1.3);
      const w = ph === 'blend' ? 1 : f;
      const swirl = ph === 'blend' ? Math.sin(t * 9 + i) * 8 : 0;
      x = bx * (1 - w) + px * w + swirl;
      y = by * (1 - w) + py * w;
      glow = 1;
    } else {
      const px = TUBE.x + (j.a - 0.5) * (goesIn ? 26 : 30);
      const py = goesIn ? TUBE.yTop + TUBE.h - 13 - j.c * 6 : TUBE.yTop + 34 + j.b * 92;
      x = px; y = py + Math.sin(t * 2 + i) * 1.2;
      glow = 1;
    }
    return { x, y, glow, goesIn };
  }
}

// -- Griffith's mice ------------------------------------------------------------------------

export const MICE_PHASES = [
  { id: 'heat', s: 2.0 },
  { id: 'mix', s: 1.2 },
  { id: 'inject', s: 1.2 },
  { id: 'wait', s: 2.4 },
  { id: 'plate', s: 1.6 },
];

export class MiceRun {
  constructor() { this.world = 'on'; this.reset(); }

  reset() {
    this.pi = -1;
    this.t = 0;
    this.moving = false;
    this.finished = false;
    this.verdict = null;
    this.seed = mulberry32(77);
    this.smooth = [];
    this.rough = [];
    for (let i = 0; i < 7; i++) this.smooth.push({ a: this.seed(), b: this.seed() });
    for (let i = 0; i < 6; i++) this.rough.push({ a: this.seed(), b: this.seed() });
  }

  get phase() { return this.pi < 0 ? 'wait' : MICE_PHASES[this.pi].id; }
  get k() { return this.pi < 0 ? 0 : Math.min(1, this.t / MICE_PHASES[this.pi].s); }
  get dead() { return this.phase === 'wait' || this.phase === 'plate' ? 1 : this.phase === 'heat' ? this.k : 0; }
  get mouseDead() { return this.world === 'on' ? 0 : this.phase === 'wait' || this.phase === 'plate' ? 1 : 0; }

  setWorld(world) { if (this.world !== world) { this.world = world; this.reset(); } }

  start(world) {
    this.setWorld(world);
    this.reset();
    this.pi = 0;
    this.t = 0;
    this.moving = true;
  }

  step(d) {
    if (this.finished || this.pi < 0) return null;
    this.t += d;
    const ph = MICE_PHASES[this.pi];
    if (this.t < ph.s) return null;
    this.pi++;
    this.t = 0;
    if (this.pi >= MICE_PHASES.length) {
      this.finished = true;
      this.pi = MICE_PHASES.length - 1;
      this.t = MICE_PHASES[this.pi].s;
      this.moving = false;
      this.verdict = this.world === 'on' ? 'lives' : 'dies';
      return 'read';
    }
    return ph.id;
  }
}

// -- The seeds ------------------------------------------------------------------------------

export const SEED_PHASES = [
  { id: 'boil', s: 2.4 },
  { id: 'dry', s: 2.6 },
  { id: 'soak', s: 2.0 },
  { id: 'grow', s: 2.6 },
];

export class SeedRun {
  constructor() { this.world = 'on'; this.reset(); }

  reset() {
    this.pi = -1;
    this.t = 0;
    this.moving = false;
    this.finished = false;
    this.reads = { boil: null, dry: null };
  }

  get phase() { return this.pi < 0 ? 'wait' : SEED_PHASES[this.pi].id; }
  get k() { return this.pi < 0 ? 0 : Math.min(1, this.t / SEED_PHASES[this.pi].s); }
  get boilK() { return this.phase === 'boil' ? this.k : this.finished || this.pi >= 0 ? 1 : 0; }
  get dryK() { return this.phase === 'dry' ? this.k : this.finished || this.pi >= 0 ? 1 : 0; }
  get soakK() { return this.phase === 'soak' ? this.k : this.phase === 'grow' ? 1 : 0; }
  get growK() { return this.phase === 'grow' ? this.k : 0; }
  get dryDead() { return this.world === 'on' && this.growK > 0.35 ? 1 : 0; }
  get drySprout() { return this.world === 'off' ? Math.max(0, (this.growK - 0.25) / 0.75) : 0; }

  setWorld(world) { if (this.world !== world) { this.world = world; this.reset(); } }

  start(world) {
    this.setWorld(world);
    this.reset();
    this.pi = 0;
    this.t = 0;
    this.moving = true;
  }

  step(d) {
    if (this.finished || this.pi < 0) return null;
    this.t += d;
    const ph = SEED_PHASES[this.pi];
    if (this.t < ph.s) return null;
    this.pi++;
    this.t = 0;
    if (this.pi >= SEED_PHASES.length) {
      this.finished = true;
      this.pi = SEED_PHASES.length - 1;
      this.t = SEED_PHASES[this.pi].s;
      this.moving = false;
      this.reads.boil = 'dead';
      this.reads.dry = this.world === 'on' ? 'dead' : 'sprouts';
      return 'read';
    }
    if (ph.id === 'soak') { this.reads.boil = 'dead'; this.reads.dry = this.world === 'on' ? 'dead' : 'sprouts'; }
    return ph.id;
  }
}

// -- The board ---------------------------------------------------------------------------------

const RUN_OF = { labels: 'labels', mice: 'mice', seeds: 'seeds' };

export class TapeBench {
  constructor() { this.reset(); }

  reset() {
    this.world = 'on';
    this.exp = 'labels';
    this.labels = new LabelRun();
    this.mice = new MiceRun();
    this.seeds = new SeedRun();
    this.rows = READINGS.map((r) => ({ id: r.id, value: null, pop: 0 }));
    this.pick = null;
    this.pickDone = false;
    this.sweep = -1;
    this.found = false;
    this.events = [];
  }

  run() { return this[RUN_OF[this.exp]]; }
  get busy() { return this.run().moving || this.sweep >= 0; }

  setWorld(world) {
    if (world === this.world) return false;
    this.world = world;
    this.labels.setWorld(world);
    this.mice.setWorld(world);
    this.seeds.setWorld(world);
    this.found = false;
    this.sweepNow();
    return true;
  }

  /** Re-read the whole card: every row blanks and then lands in the current world. */
  sweepNow() {
    for (const r of this.rows) { r.value = null; r.pop = 0; }
    this.pickDone = false;
    this.sweep = 0;
  }

  choose(exp) {
    if (exp === this.exp) return;
    this.exp = exp;
    this.sweep = -1;
    this.labels.setWorld(this.world);
    this.mice.setWorld(this.world);
    this.seeds.setWorld(this.world);
  }

  start() {
    this.sweep = -1;
    this.run().start(this.world);
  }

  pickLabel(id) {
    if (this.pickDone) return false;
    this.pick = this.pick === id ? null : id;
    return true;
  }

  /** One tick. Returns an event name, or null. */
  step(d) {
    this.events = [];
    for (const r of this.rows) if (r.pop > 0) r.pop = Math.min(1, r.pop + d * 4);
    if (this.sweep >= 0) {
      this.sweep += d;
      const at = [0.35, 0.8, 1.25, 1.7];
      READINGS.forEach((rd, i) => {
        if (this.sweep >= at[i] && this.rows[i].value == null) {
          this.rows[i].value = readValue(rd.id, this.world);
          this.rows[i].pop = 0.001;
          this.events.push('read');
        }
      });
      if (this.sweep > 2.3) this.sweep = -1;
      return this.events[0] ?? null;
    }
    const r = this.run();
    const e = r.step(d);
    if (!e) return null;
    if (e === 'read') {
      if (this.exp === 'labels') {
        if (r.reads[0]) { this._set('sulphur'); this._set('phosphorus'); }
        if (r.done) {
          this.pickDone = true;
          if (this.pick && this.pick === r.inside && !this.found) { this.found = true; this.events.push('found'); }
        }
      } else if (this.exp === 'mice') {
        this._set('mice');
      } else {
        this._set('seed');
      }
    }
    return this.events.includes('found') ? 'found' : e;
  }

  _set(id) {
    const row = this.rows.find((r) => r.id === id);
    if (!row || row.value != null) return;
    row.value = readValue(id, this.world);
    row.pop = 0.001;
  }
}

// -- The record card and the hit boxes ---------------------------------------------------------

/** pill() measures text; this is the same width without a canvas, for hit boxes. */
export function chipW(text, size = 15) { return text.length * size * 0.55 + 24; }

export const PREDS = [{ id: 'sulphur', text: 'sulphur' }, { id: 'phosphorus', text: 'phosphorus' }];

/** Where the two prediction chips sit, so a tap on the card can commit one. */
export function predRects() {
  const out = [];
  let x = LAY.pred.x0;
  for (const p of PREDS) {
    const w = chipW(p.text);
    out.push({ id: p.id, x0: x, y0: LAY.pred.y - 14, x1: x + w, y1: LAY.pred.y + 14 });
    x += w + LAY.pred.gap;
  }
  return out;
}

function rowY(i) { return LAY.rows.y0 + i * LAY.rows.dy; }

/** The little colour dot on each record row, so the four rows are told apart at a glance. */
const ROW_DOT = {
  sulphur: (cc) => cc.warning,
  phosphorus: (cc) => cc.s1,
  mice: (cc) => cc.s4,
  seed: (cc) => cc.s3,
};

/** The record card: the learner's prediction, then the four readings as they land. */
export function drawRecord(ctx, c, t, bench) {
  const R = LAY.rec;
  drawCard(ctx, c, R.x, R.y, R.w, R.h);
  pill(ctx, c, 'your record', R.x + 12, LAY.recTitle, { bg: c.labelMuted, size: 14, align: 'left' });
  pill(ctx, c, 'predict the label', R.x + 16, 102, { bg: c.accent, size: 14, align: 'left' });
  for (const rect of predRects()) {
    const p = PREDS.find((q) => q.id === rect.id);
    const on = bench.pick === rect.id;
    const o = { bg: on ? c.warning : c.labelMuted, size: 15, align: 'left' };
    if (!bench.pickDone && !on) o.scale = 1 + 0.04 * Math.sin(t * 5 + (rect.id === 'sulphur' ? 0 : 1.6));
    pill(ctx, c, p.text, rect.x0, LAY.pred.y, o);
  }
  if (bench.pickDone && bench.pick) {
    mark(ctx, c, R.x + R.w - 22, LAY.pred.y, bench.pick === bench.labels.inside, 10);
  }
  READINGS.forEach((rd, i) => {
    const row = bench.rows[i];
    const y = rowY(i);
    rr(ctx, LAY.rows.x, y - 30, LAY.rows.w, LAY.rows.h, 10);
    ctx.fillStyle = mix(c.bgSurface, c.raised, 0.55);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(LAY.dotX, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = (ROW_DOT[rd.id] ?? ((cc) => cc.labelMuted))(c);
    ctx.fill();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(rd.name, LAY.nameX, y - 12);
    if (row.value == null) {
      ctx.beginPath();
      ctx.arc(LAY.valX, y + 12, 12, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.labelMuted, 0.8);
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      return;
    }
    const real = readReal(rd.id, bench.world);
    mark(ctx, c, LAY.valX - 68, y + 12, real, 10);
    pill(ctx, c, row.value, LAY.valX, y + 12, {
      bg: real ? c.good : c.bad, size: 15, scale: row.pop > 0 ? outBack(Math.min(1, row.pop)) : 1,
    });
  });
}

/**
 * The strip along the top. Left: which world this is. Right: the station on the
 * observe map, and the sabotage world's own name on the what-if. Only one chip
 * ever occupies that corner, so nothing is ever drawn twice on top of itself.
 */
export function drawTopStrip(ctx, c, bench, whatIf) {
  pill(ctx, c, `protein tape: ${WORLDS[bench.world].label}`, 24, LAY.topY, {
    bg: worldCol(c, bench.world), size: 15, align: 'left',
  });
  if (whatIf) {
    const off = anyOffReality(bench);
    pill(ctx, c, off ? 'the other way' : 'sabotage world', 656, LAY.topY, {
      bg: off ? c.s6 : c.s5, size: 15, align: 'right',
    });
    return;
  }
  pill(ctx, c, STATIONS[bench.exp].name, 656, LAY.topY, { bg: c.labelMuted, size: 15, align: 'right' });
}

/** True once at least one reading has landed and this world got it wrong. */
export function anyOffReality(bench) {
  return bench.rows.some((r) => r.value != null && !readReal(r.id, bench.world));
}

/** A row of five dots showing which phase a run is in; no text, so it never clashes. */
function phaseDots(ctx, c, n, i, x0, y) {
  for (let k = 0; k < n; k++) {
    const on = k === i;
    ctx.beginPath();
    ctx.arc(x0 + k * 19, y, on ? 7 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle = on ? c.accent : mix(c.bgSurface, c.labelMuted, 0.45);
    ctx.fill();
  }
}

// -- Station 1: the two labels ---------------------------------------------------------------------

export function drawLabelStation(ctx, c, t, bench) {
  const r = bench.labels;
  const ph = r.phase;
  const k = r.k;
  const pour = ph === 'blend' ? k * 0.55 : (ph === 'spin' || ph === 'read') ? 1 : 0;
  const gone = ph === 'spin' || ph === 'read' ? 1 : 0;
  const tape = bench.world === 'on' ? 'protein' : 'dna';
  // the tape is only drawn inside the host once the phage has actually injected
  const inCell = ph === 'wait' || ph === 'grow' ? 0 : ph === 'inject' ? k : 1;
  drawLabelKey(ctx, c);
  ctx.save();
  ctx.globalAlpha = 1 - pour * 0.4 - gone * 0.6;
  const sc = 1 - pour * 0.3;
  const dx = pour * 74, dy = pour * 12;
  drawBacterium(ctx, c, BACT.x + dx, BACT.y + dy, BACT.rx * sc, BACT.ry * sc, t, {
    jump: ph === 'inject' ? Math.max(0, Math.sin(k * Math.PI) * 0.8) : 0,
    tape, tapeK: inCell * (r.label === r.inside ? 0.5 + inCell * 0.5 : 0.35) * sc,
  });
  drawPhage(ctx, c, PHAGE.x + dx, PHAGE.y + dy, sc, t, {
    lift: ph === 'inject' ? Math.sin(Math.min(1, k * 1.3) * Math.PI) * 0.9 : 0,
    core: gone ? 0 : 0.85,
  });
  ctx.restore();

  drawBlender(ctx, c, BLEND.x, BLEND.y, BLEND.w, BLEND.h, t, {
    spin: r.spin, fill: ph === 'wait' || ph === 'grow' ? 0 : 0.35 + 0.65 * pour,
  });
  const pellet = ph === 'spin' || ph === 'read' ? (r.label === r.inside ? 0.8 : 0.32) : 0.1;
  drawTube(ctx, c, TUBE.x, TUBE.yTop, TUBE.w, TUBE.h, t, { pellet, liquid: 0.92 });

  if (ph !== 'wait') {
    for (let i = 0; i < N_DOTS; i++) {
      const p = r.dotPos(i, t);
      const col = glowCol(c, r.label);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = alpha(col, 0.22 * p.glow);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgSurface, col, 0.25 + p.glow * 0.75);
      ctx.fill();
    }
  }
  if (ph === 'read') {
    const inside = r.label === r.inside;
    leader(ctx, TUBE.x, 364, TUBE.x, inside ? TUBE.yTop + TUBE.h - 16 : TUBE.yTop + TUBE.h - 76, c.accent, 0.85);
    pill(ctx, c, inside ? 'inside' : 'outside', TUBE.x, 382, { bg: inside ? c.accent : c.warning, size: 15 });
  }
  phaseDots(ctx, c, LAB_PHASES.length, r.pi, 236, 74);
}

// -- Station 2: Griffith's mice ------------------------------------------------------------------------

export function drawMiceStation(ctx, c, t, bench) {
  const r = bench.mice;
  const ph = r.phase;
  const k = r.k;
  const coated = bench.world === 'off';
  const smooth = r.smooth.map((q) => ({ dx: (q.a - 0.5) * 62, dy: (q.b - 0.5) * 62, r: 9 + q.a * 3, coated: true, dead: r.dead }));
  const rough = r.rough.map((q) => ({ dx: (q.a - 0.5) * 60, dy: (q.b - 0.5) * 60, r: 8 + q.b * 2.5, coated: false }));
  drawDish(ctx, c, DISH.a.x, DISH.a.y, DISH.a.r, t, { colonies: smooth });
  drawDish(ctx, c, DISH.b.x, DISH.b.y, DISH.b.r, t, { colonies: rough });
  pill(ctx, c, 'heat-killed smooth', DISH.a.x, 224, { bg: c.s6, size: 14 });
  pill(ctx, c, 'live rough', DISH.b.x, 224, { bg: c.s3, size: 14 });
  // the one cell that changes: in the real world a coated cell appears among the rough
  if (coated && ph !== 'wait' && ph !== 'heat') {
    const f = ph === 'mix' ? k : 1;
    const cx = DISH.a.x + (DISH.b.x - 16 - DISH.a.x) * f;
    const cy = DISH.a.y + (DISH.b.y + 14 - DISH.a.y) * f;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 15, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.mold, 0.32);
    ctx.fill();
    ellipse(ctx, cx, cy, 28, 28);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.fillStyle = c.mold;
    ctx.fill();
    ellipse(ctx, cx - 5, cy - 5, 5, 3, -0.4);
    ctx.fillStyle = lighten(c.mold, 0.5);
    ctx.fill();
  }
  // what survives the heat, inside one of the dead cells
  if (ph !== 'wait') {
    const q = smooth[0];
    const cx = DISH.a.x + q.dx, cy = DISH.a.y + q.dy;
    const dead = r.dead;
    if (coated) {
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fillStyle = mix(coreCol(c), c.warning, 0.3 + dead * 0.3);
      ctx.fill();
    } else {
      ctx.strokeStyle = c.s4;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const f = i / 8;
        ctx.lineTo(cx - 9 + f * 18, cy + Math.sin(f * 9 + dead * 8) * 7);
      }
      ctx.stroke();
    }
  }
  const fill = ph === 'inject' ? k : (ph === 'wait' || ph === 'plate' ? 1 : 0);
  drawSyringe(ctx, c, 206, 268 + (ph === 'inject' ? k * 8 : 0), 0.85, { fill, push: fill });
  if (fill > 0.7) {
    ctx.beginPath();
    ctx.arc(176, 310 - (ph === 'inject' ? (1 - k) * 20 : 0), 5, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.s1, c.bgSurface, 0.2);
    ctx.fill();
  }
  drawMouse(ctx, c, MOUSE.x, MOUSE.y, MOUSE.s, t, { dead: r.mouseDead });
  pill(ctx, c, 'the mouse', MOUSE.x, 406, { bg: c.s4, size: 14 });
  const grown = ph === 'plate' ? k : 0;
  const spots = [[0, 0, 1], [1, 1, 0.5], [2, 2, 0.8], [3, 3, 0.35], [4, 4, 0.65]];
  drawDish(ctx, c, PLATE.x, PLATE.y, PLATE.r, t, {
    colonies: spots.map(([i, j, f]) => ({
      dx: (i - 2) * 15, dy: (j - 2) * 14, r: 5 + f * 4.5 * grown, coated,
    })),
  });
  pill(ctx, c, 'blood culture', PLATE.x, 406, { bg: c.labelMuted, size: 14 });
  phaseDots(ctx, c, MICE_PHASES.length, r.pi, 236, 74);
}

// -- Station 3: the seeds ---------------------------------------------------------------------------------

export function drawSeedStation(ctx, c, t, bench) {
  const r = bench.seeds;
  const ph = r.phase;
  pill(ctx, c, '5 min boil', SEED_COL.boil, 106, { bg: c.s6, size: 14 });
  pill(ctx, c, '10 years dry', SEED_COL.dry, 106, { bg: c.s4, size: 14 });
  drawBar(ctx, c, SEED_COL.boil, BAR_Y, 96, r.boilK, c.s6);
  drawBar(ctx, c, SEED_COL.dry, BAR_Y, 96, r.dryK, c.s4);
  drawPot(ctx, c, SEED_COL.boil, VESSEL.y, VESSEL.w, VESSEL.h, t, { boil: r.boilK });
  // the window has to invert with the dial: a decade of dry drifts the fold in
  // the protein-tape world, and in the real world the bead order simply waits
  drawDabba(ctx, c, SEED_COL.dry, VESSEL.y, VESSEL.w, VESSEL.h, t, { tangle: bench.world === 'on' ? r.dryK : 0 });
  // the seeds travel from their vessels into the bowls
  const soak = r.soakK;
  if (soak > 0.02 && soak < 1) {
    const p = seedIn(t, { x: SEED_COL.boil, y: VESSEL.y + 6 }, { x: SEED_COL.boil, y: SOAK.y + 2 }, Math.min(1, soak * 1.3));
    drawSeed(ctx, c, p.x, p.y, 1.05, t, { ang: 0.2, swell: 1, boiled: r.boilK > 0.6 });
    const q = seedIn(t, { x: SEED_COL.dry, y: VESSEL.y + 6 }, { x: SEED_COL.dry, y: SOAK.y + 2 }, Math.min(1, soak * 1.3));
    drawSeed(ctx, c, q.x, q.y, 1.05, t, { ang: -0.3, swell: 0.8 });
  }
  drawSoak(ctx, c, SEED_COL.boil, SOAK.y, t, { swell: 0.9, boiled: true, dead: r.growK });
  drawSoak(ctx, c, SEED_COL.dry, SOAK.y, t, {
    swell: 0.95, root: r.drySprout, shoot: r.drySprout, dead: r.dryDead,
  });
  if (soak >= 1) {
    pill(ctx, c, 'soak both', 200, 254, { bg: c.labelMuted, size: 14 });
    if (r.reads.boil) pill(ctx, c, 'no sprout', SEED_COL.boil, 400, { bg: c.bad, size: 15 });
    if (r.reads.dry) {
      pill(ctx, c, r.reads.dry === 'sprouts' ? 'sprouts' : 'no sprout', SEED_COL.dry, 400, {
        bg: r.reads.dry === 'sprouts' ? c.good : c.bad, size: 15,
      });
    }
  }
  phaseDots(ctx, c, SEED_PHASES.length, r.pi, 236, 74);
}
