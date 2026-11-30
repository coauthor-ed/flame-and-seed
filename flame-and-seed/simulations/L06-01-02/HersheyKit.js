/**
 * HersheyKit - the two labels behind every scene of L06-01-02 ("Two labels"):
 * a bacteriophage grown on a radioactive medium, the bacterium it infects, the
 * kitchen blender that knocks the empty coats off, the centrifuge tube that
 * drops the bacteria to the bottom, and the glow dots that say where the label
 * ended up. No scene class lives here.
 *
 * THE MODEL. One thing decides every result: which half of the virus carries
 * the instructions. In the real world that is the DNA, so a coat label (S)
 * stays out in the liquid and a core label (P) goes in with the bacteria. In
 * the protein-tape world the coat carries them, so the two swap. Nothing else
 * in the model changes, which is exactly what the what-if has to show:
 *
 *     real    + S  ->  the glow is in the liquid   (the coats were shaken off)
 *     real    + P  ->  the glow is in the pellet   (the DNA is in the cells)
 *     protein + S  ->  the glow is in the pellet
 *     protein + P  ->  the glow is in the liquid
 *
 * So the label that rides on the tape is the label that ends up in the pellet,
 * in either world, and the dial in the what-if only swaps which one that is.
 *
 * TIMES. A batch takes GROW_MIN minutes on the plate and a cell bursts
 * BURST_MIN minutes after it is infected (slide s01 says twenty minutes), and
 * both say so on a chip. The glow dots get a drawn halo because a radioactive
 * atom is the one thing in this course that really does glow.
 *
 * Everything is seeded, and the seed depends on the label and the world, so the
 * two batches differ only in which part carries the dot and the positions of
 * the dots never change between runs.
 */
import {
  mulberry32, mix, darken, lighten, alpha, rr, ellipse, pill, font,
} from '../shared/StoryKit.js';

export const S_LAB = 's';
export const P_LAB = 'p';

export const LABELS = {
  s: { key: 's', name: 'sulphur', part: 'coat', short: 'radioactive S', reads: 'the coat glows', partChip: 'the coat' },
  p: { key: 'p', name: 'phosphorus', part: 'core', short: 'radioactive P', reads: 'the core glows', partChip: 'the core' },
};

/** s on the clock for each scripted part, and the minutes each one stands for. */
export const GROW_S = 2.2;
export const GROW_MIN = 20;
export const INFECT_S = 1.7;
export const BLEND_S = 2.4;
export const SPIN_S = 3.2;
export const READ_S = 1.0;
export const BURST_S = 3.0;
export const BURST_MIN = 20;
export const RUN_TOTAL = INFECT_S + BLEND_S + SPIN_S + READ_S;

const SEED_BASE = 6011;

/** The scripted run, as a list of [name, seconds]. */
export const RUN_STEPS = [
  ['infect', INFECT_S],
  ['blend', BLEND_S],
  ['spin', SPIN_S],
  ['read', READ_S],
];

/** Which part carries the instructions in each world. */
export const tapePart = (world) => (world === 'real' ? 'core' : 'coat');

/** Where the glow ends up: the part that carries the tape goes in with the cells. */
export function resultFor(label, world) {
  const inPellet = (world === 'real') === (label === P_LAB);
  return inPellet ? 'pellet' : 'liquid';
}

/** The two readout rows for a finished run: [{ part, bright }]. */
export function readRows(label, world) {
  const r = resultFor(label, world);
  return [
    { part: 'liquid', bright: r === 'liquid' },
    { part: 'pellet', bright: r === 'pellet' },
  ];
}

/** Which part of a freshly grown virus glows, for the "check which part" beat. */
export function partGlows(label) {
  return LABELS[label].part;
}

// -- small maths -------------------------------------------------------------------

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const outCubic = (u) => 1 - Math.pow(1 - clamp01(u), 3);
const inOut = (u) => {
  const x = clamp01(u);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};
const outBack = (u) => {
  const s = 1.70158, x = clamp01(u) - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
};

/** A glowing radioactive dot: a soft halo, then a bright core. */
export function glow(ctx, x, y, r, col, k = 1) {
  if (k <= 0.02) return;
  ctx.save();
  ctx.globalAlpha *= 0.2 * k;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.globalAlpha *= 2.6;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.35, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.globalAlpha *= 2.4;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fill();
  ctx.restore();
}

/** The glow colour for a label: sulphur amber, phosphorus blue. */
export const labelCol = (c, label) => (label === S_LAB ? c.s2 : c.s1);

// -- the virus ---------------------------------------------------------------------

/** Where the coat's glow dots sit, as fractions of the head's half-width/height. */
const COAT_DOTS = [
  [0, -0.78], [0.6, -0.48], [-0.6, -0.48], [0.82, 0.06], [-0.82, 0.06], [0, 0.52],
];
/** And the core's, kept well inside the coil. */
const CORE_DOTS = [[0, -0.22], [0.26, 0.16], [-0.26, 0.18], [0.04, -0.44]];

/** The DNA coil inside a head, as a path (not stroked here). */
function coilPath(ctx, x, y, rx, ry) {
  ctx.beginPath();
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const px = x + Math.sin(u * 10.5) * rx;
    const py = y - ry * 0.6 + u * ry * 1.2;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
}

/**
 * A bacteriophage, head at (x, y) with the tail hanging down. o: {
 *   t, world 'real'|'protein', coreK (1 = full core), coatGlow, coreGlow,
 *   face, lift (0..1 assembly), dark (ghost for a coat that is off)
 * }
 */
export function drawPhage(ctx, c, x, y, s, o = {}) {
  const t = o.t ?? 0;
  const world = o.world || 'real';
  const coreK = clamp01(o.coreK ?? 1);
  const coatGlow = clamp01(o.coatGlow ?? 0);
  const coreGlow = clamp01(o.coreGlow ?? 0);
  const lift = clamp01(o.lift ?? 1);
  const coat = c.meat;
  const core = c.water;
  const rx = 26 * s, ry = 30 * s;
  const bob = Math.sin(t * 1.6 + x * 0.02) * 1.6 * s;
  const grow = outBack(lift);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(grow, grow);
  ctx.translate(-x, -(y + bob));
  // Tail: a rod, a collar, three fibres.
  const tailTop = y + ry - 3 * s, tailBot = y + ry + 42 * s;
  rr(ctx, x - 5 * s, tailTop, 10 * s, tailBot - tailTop, 4 * s);
  ctx.fillStyle = darken(coat, 0.3);
  ctx.fill();
  rr(ctx, x - 4 * s, tailTop, 7 * s, tailBot - tailTop, 3.5 * s);
  ctx.fillStyle = mix(coat, c.label, 0.16);
  ctx.fill();
  rr(ctx, x - 13 * s, tailBot - 7 * s, 26 * s, 8 * s, 4 * s);
  ctx.fillStyle = darken(coat, 0.42);
  ctx.fill();
  ctx.strokeStyle = darken(coat, 0.3);
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  for (const sgn of [-1, 0.15, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + sgn * 9 * s, tailBot);
    ctx.quadraticCurveTo(x + sgn * 17 * s, tailBot + 9 * s, x + sgn * 13 * s, tailBot + 17 * s);
    ctx.stroke();
  }
  // Head: cushion, body, highlight.
  rr(ctx, x - rx, y - ry + 4 * s, rx * 2, ry * 2, 12 * s);
  ctx.fillStyle = darken(coat, 0.4);
  ctx.fill();
  rr(ctx, x - rx, y - ry, rx * 2, ry * 2, 12 * s);
  ctx.fillStyle = coat;
  ctx.fill();
  ellipse(ctx, x - rx * 0.36, y - ry * 0.44, rx * 0.32, ry * 0.16, -0.5);
  ctx.fillStyle = lighten(coat, 0.55);
  ctx.fill();
  // The core: a coil of tape, wound inside the coat.
  if (coreK > 0.04) {
    ctx.save();
    ctx.globalAlpha *= coreK;
    ctx.strokeStyle = mix(core, c.bgDeep, 0.18);
    ctx.lineWidth = 2.6 * s;
    ctx.lineCap = 'round';
    coilPath(ctx, x, y, rx * 0.46, ry * 0.44);
    ctx.stroke();
    ctx.restore();
  }
  // Glow dots. The coat's sit near the rim, the core's in the middle.
  for (let i = 0; i < COAT_DOTS.length; i++) {
    const [dx, dy] = COAT_DOTS[i];
    glow(ctx, x + dx * rx, y + dy * ry, Math.max(2.5, 3.5 * s), labelCol(c, S_LAB), coatGlow);
  }
  for (let i = 0; i < CORE_DOTS.length; i++) {
    const [dx, dy] = CORE_DOTS[i];
    glow(ctx, x + dx * rx, y + dy * ry, Math.max(2.5, 3.5 * s), labelCol(c, P_LAB), coreGlow * coreK);
  }
  // In the protein-tape world the tape is drawn as a belt round the coat.
  if (world === 'protein') {
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3.2 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) {
      const a = -1.5 + (i / 22) * 4.4;
      const px = x + Math.cos(a) * rx * 1.06;
      const py = y + Math.sin(a) * ry * 1.02;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }
  if (o.face) drawFace(ctx, c, x, y - ry * 0.1, 9 * s, o.mood, t);
  ctx.restore();
}

/** Two eyes and a mouth, at a size. mood: 'calm' | 'worried' | 'wide' | 'oops'. */
export function drawFace(ctx, c, x, y, r, mood = 'calm', t = 0) {
  const blink = Math.sin(t * 1.4 + x * 0.05) > 0.965 ? 0.14 : 1;
  for (const sgn of [-1, 1]) {
    ellipse(ctx, x + sgn * r * 0.86, y, r * 0.5, r * 0.56 * blink);
    ctx.fillStyle = lighten(c.label, 0.6);
    ctx.fill();
    if (blink > 0.5) {
      ellipse(ctx, x + sgn * r * 0.93, y + r * 0.06, r * 0.26, r * 0.3 * blink);
      ctx.fillStyle = darken(c.bgDeep, 0.25);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === 'wide' || mood === 'oops') {
    ctx.ellipse(x, y + r * 0.95, r * 0.24, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgDeep, 0.3);
    ctx.fill();
  } else if (mood === 'worried') {
    ctx.arc(x, y + r * 1.28, r * 0.3, Math.PI * 1.15, Math.PI * 1.85);
    ctx.strokeStyle = darken(c.bgDeep, 0.25);
    ctx.lineWidth = Math.max(1.6, r * 0.16);
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    ctx.arc(x, y + r * 0.6, r * 0.34, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.strokeStyle = darken(c.bgDeep, 0.25);
    ctx.lineWidth = Math.max(1.6, r * 0.16);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** The empty coat, knocked off a bacterium: a hollow head and a limp tail. */
export function drawCoat(ctx, c, x, y, s, o = {}) {
  const t = o.t ?? 0;
  const drift = Math.sin(t * 1.3 + (o.ph ?? 0)) * 3 * s;
  const coat = c.meat;
  const rx = 18 * s, ry = 21 * s;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x + drift, y);
  ctx.rotate((o.rot ?? 0) + Math.sin(t * 1.1 + (o.ph ?? 0)) * 0.14);
  rr(ctx, -rx, -ry + 3 * s, rx * 2, ry * 2, 9 * s);
  ctx.fillStyle = darken(coat, 0.42);
  ctx.fill();
  rr(ctx, -rx, -ry, rx * 2, ry * 2, 9 * s);
  ctx.fillStyle = mix(coat, c.bgDeep, 0.45);
  ctx.fill();
  ctx.strokeStyle = darken(coat, 0.25);
  ctx.lineWidth = 3 * s;
  ctx.stroke();
  rr(ctx, -3.5 * s, ry - 2 * s, 7 * s, 26 * s, 3.5 * s);
  ctx.fillStyle = mix(coat, c.bgDeep, 0.4);
  ctx.fill();
  for (const [dx, dy] of COAT_DOTS) {
    glow(ctx, dx * rx * 0.86, dy * ry * 0.86, Math.max(2.2, 2.4 * s), labelCol(c, S_LAB), (o.glow ?? 0));
  }
  ctx.restore();
}

// -- the bacterium --------------------------------------------------------------------

/**
 * The host bacterium, a rod lying along x with a flagellum off its right end.
 * o: { t, mood, cellDna 0..1, cellGlow 0..1, label, swell 0..1, face }
 */
export function drawBacterium(ctx, c, x, y, s, o = {}) {
  const t = o.t ?? 0;
  const len = (128 + 46 * (o.swell ?? 0)) * s;
  const hgt = (54 + 30 * (o.swell ?? 0)) * s;
  const body = mix(c.mold, c.bgDeep, 0.14);
  const dash = Math.sin(t * 2.2) > 0.985;
  // Flagellum.
  ctx.save();
  ctx.strokeStyle = darken(c.mold, 0.3);
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const px = x + len / 2 + u * 42 * s;
    const py = y + Math.sin(u * 7 + t * 5) * 7 * s;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
  // Body.
  rr(ctx, x - len / 2, y - hgt / 2 + 4 * s, len, hgt, hgt / 2);
  ctx.fillStyle = darken(body, 0.35);
  ctx.fill();
  rr(ctx, x - len / 2, y - hgt / 2, len, hgt, hgt / 2);
  ctx.fillStyle = body;
  ctx.fill();
  ellipse(ctx, x - len * 0.18, y - hgt * 0.3, len * 0.2, hgt * 0.13, -0.22);
  ctx.fillStyle = lighten(body, 0.5);
  ctx.fill();
  // The tape that came in.
  const dna = clamp01(o.cellDna ?? 0);
  if (dna > 0.05) {
    ctx.save();
    ctx.globalAlpha *= dna;
    ctx.strokeStyle = c.water;
    ctx.lineWidth = 3.4 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const u = i / 20;
      const px = x - len * 0.04 + u * len * 0.42;
      const py = y + Math.sin(u * 9) * hgt * 0.24;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }
  // Label dots inside the cell.
  if (o.label) {
    const g = clamp01(o.cellGlow ?? 0);
    for (const [dx, dy] of [[-0.2, 0.2], [0.1, -0.18], [0.26, 0.16], [-0.05, 0.02]]) {
      glow(ctx, x + dx * len, y + dy * hgt, 3 * s, labelCol(c, o.label), g);
    }
  }
  drawFace(ctx, c, x - len * 0.17, y - hgt * 0.08, 11 * s, o.mood ?? 'calm', t);
  // A little sheen so the rod is not flat.
  if (dash) {
    ellipse(ctx, x + len * 0.3, y + hgt * 0.16, len * 0.07, hgt * 0.1);
    ctx.fillStyle = alpha(lighten(body, 0.7), 0.5);
    ctx.fill();
  }
}

// -- apparatus -------------------------------------------------------------------------

/** A plate of radioactive medium. o: { label, glowK, t } */
export function drawDish(ctx, c, x, y, s, o = {}) {
  const rx = 132 * s, ry = 44 * s;
  const col = labelCol(c, o.label || S_LAB);
  const broth = mix(col, c.bgDeep, 0.3);
  ellipse(ctx, x, y + 6 * s, rx, ry);
  ctx.fillStyle = darken(c.raised, 0.42);
  ctx.fill();
  ellipse(ctx, x, y, rx, ry);
  ctx.fillStyle = mix(c.raised, c.label, 0.14);
  ctx.fill();
  ellipse(ctx, x, y - 2 * s, rx - 9 * s, ry - 7 * s);
  ctx.fillStyle = broth;
  ctx.fill();
  ctx.strokeStyle = mix(col, c.bgDeep, 0.35);
  ctx.lineWidth = 3 * s;
  ctx.stroke();
  // A meniscus highlight on the broth.
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.2, y - 6 * s, rx * 0.34, ry * 0.22, -0.1, Math.PI * 0.9, Math.PI * 1.9);
  ctx.strokeStyle = lighten(col, 0.55);
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  ellipse(ctx, x - rx * 0.24, y + 9 * s, rx * 0.4, ry * 0.26);
  ctx.fillStyle = lighten(broth, 0.22);
  ctx.fill();
  const k = o.glowK ?? 0;
  if (k > 0.02) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.7;
      glow(ctx, x + Math.cos(a) * rx * 0.62, y - 2 * s + Math.sin(a) * ry * 0.5, 3 * s, col, k);
    }
  }
}

/** A kitchen blender: base with two knobs, glass jar, lid. o: { shake 0..1, t } */
export function drawBlender(ctx, c, x, y, s, o = {}) {
  const shake = clamp01(o.shake ?? 0);
  const jx = Math.sin((o.t ?? 0) * 46) * 4 * s * shake;
  const jy = Math.cos((o.t ?? 0) * 39) * 2.4 * s * shake;
  const baseW = 158 * s, baseH = 62 * s;
  const jarW = 116 * s, jarH = 150 * s;
  const baseTop = y;
  // Base.
  rr(ctx, x - baseW / 2, baseTop + 5 * s, baseW, baseH, 10 * s);
  ctx.fillStyle = darken(c.raised, 0.5);
  ctx.fill();
  rr(ctx, x - baseW / 2, baseTop, baseW, baseH, 10 * s);
  ctx.fillStyle = mix(c.raised, c.labelMuted, 0.34);
  ctx.fill();
  rr(ctx, x - baseW / 2 + 9 * s, baseTop + 6 * s, baseW - 18 * s, 6 * s, 3 * s);
  ctx.fillStyle = lighten(c.raised, 0.4);
  ctx.fill();
  for (const dx of [-34, 34]) {
    ctx.beginPath();
    ctx.arc(x + dx * s, baseTop + 34 * s, 13 * s, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.raised, 0.5);
    ctx.fill();
    ctx.strokeStyle = mix(c.stroke, c.label, 0.3);
    ctx.lineWidth = 2.5 * s;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + dx * s, baseTop + 34 * s);
    ctx.lineTo(x + dx * s + Math.cos(-0.7 + shake * 1.4) * 9 * s, baseTop + 34 * s + Math.sin(-0.7 + shake * 1.4) * 9 * s);
    ctx.strokeStyle = c.s2;
    ctx.lineWidth = 3 * s;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // Jar.
  ctx.save();
  ctx.translate(jx, jy);
  const jx0 = x - jarW / 2, jx1 = x + jarW / 2, jy0 = baseTop - jarH;
  ctx.beginPath();
  ctx.moveTo(jx0 - 4 * s, jy0);
  ctx.lineTo(jx1 + 4 * s, jy0);
  ctx.lineTo(jx1 - 6 * s, baseTop - 8 * s);
  ctx.lineTo(jx0 + 6 * s, baseTop - 8 * s);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.14);
  ctx.fill();
  ctx.restore();
  return { x0: jx0 - 4 * s + jx, x1: jx1 + 4 * s + jx, y0: jy0 + jy, y1: baseTop - 8 * s + jy, jx, jy, jarW, jarH, s };
}

/** The glass of the blender jar, drawn over its contents. */
export function drawBlenderGlass(ctx, c, x, y, s, box) {
  ctx.beginPath();
  ctx.moveTo(box.x0, box.y0);
  ctx.lineTo(box.x1, box.y0);
  ctx.lineTo(box.x1 - 10 * s, box.y1);
  ctx.lineTo(box.x0 + 10 * s, box.y1);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.1);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 4;
  ctx.stroke();
  // Lid.
  rr(ctx, box.x0 - 8 * s, box.y0 - 13 * s, box.x1 - box.x0 + 16 * s, 15 * s, 6 * s);
  ctx.fillStyle = darken(c.raised, 0.2);
  ctx.fill();
  rr(ctx, box.x0 - 8 * s, box.y0 - 15 * s, box.x1 - box.x0 + 16 * s, 15 * s, 6 * s);
  ctx.fillStyle = mix(c.raised, c.label, 0.2);
  ctx.fill();
  rr(ctx, x - 16 * s, box.y0 - 24 * s, 32 * s, 11 * s, 5 * s);
  ctx.fillStyle = darken(c.raised, 0.1);
  ctx.fill();
  // A highlight down the left of the glass.
  ctx.beginPath();
  ctx.moveTo(box.x0 + 12 * s, box.y0 + 16 * s);
  ctx.lineTo(box.x0 + 16 * s, box.y1 - 22 * s);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.75);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** Interior of a centrifuge tube: the band the liquid fills, and the pellet band. */
export function tubeBands(x, y, s) {
  const w = 100 * s, h = 216 * s;
  const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2;
  return { x0, x1, y0, y1, w, h, liqTop: y0 + 26 * s, pelletTop: y1 - 34 * s };
}

function tubePath(ctx, b) {
  const r = b.w / 2;
  ctx.beginPath();
  ctx.moveTo(b.x0, b.y0);
  ctx.lineTo(b.x0, b.y1 - r);
  ctx.quadraticCurveTo(b.x0, b.y1, b.x0 + r, b.y1);
  ctx.lineTo(b.x1 - r, b.y1);
  ctx.quadraticCurveTo(b.x1, b.y1, b.x1, b.y1 - r);
  ctx.lineTo(b.x1, b.y0);
  ctx.closePath();
}

/**
 * A centrifuge tube with the bacteria spun to the bottom. o: {
 *   label, t, spin 0..1, pellet 0..1, dots [{x,y,r,side,k}], coats [...], bacteria n
 * }
 */
export function drawTube(ctx, c, x, y, s, o = {}) {
  const b = tubeBands(x, y, s);
  const col = labelCol(c, o.label || S_LAB);
  const spin = clamp01(o.spin ?? 0);
  const pellet = clamp01(o.pellet ?? 0);
  const ring = clamp01(o.ring ?? spin);
  // Liquid.
  ctx.save();
  tubePath(ctx, b);
  ctx.clip();
  ctx.fillStyle = mix(c.glass, c.bgDeep, 0.62);
  ctx.fillRect(b.x0 - 4, b.liqTop, b.w + 8, b.y1 - b.liqTop + 8);
  ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.22);
  ctx.fillRect(b.x0 - 4, b.liqTop, b.w + 8, 5 * s);
  // Bacteria still floating, then the pellet packing down.
  const floating = Math.round((1 - pellet) * 4);
  for (let i = 0; i < floating; i++) {
    const px = b.x0 + b.w * (0.28 + 0.44 * ((i * 0.37) % 1));
    const py = b.liqTop + (b.pelletTop - b.liqTop) * (0.2 + 0.6 * ((i * 0.61) % 1));
    const wob = Math.sin((o.t ?? 0) * 3 + i * 2 + spin * 26) * 9 * spin;
    ctx.save();
    ctx.translate(px + wob, py);
    ctx.rotate(-0.42);
    rr(ctx, -20 * s, -7 * s, 40 * s, 14 * s, 7 * s);
    ctx.fillStyle = darken(mix(c.mold, c.bgDeep, 0.2), 0.25);
    ctx.fill();
    rr(ctx, -20 * s, -8 * s, 40 * s, 14 * s, 7 * s);
    ctx.fillStyle = mix(c.mold, c.bgDeep, 0.24);
    ctx.fill();
    ctx.restore();
  }
  // The pellet.
  if (pellet > 0.02) {
    const py = b.pelletTop + (1 - pellet) * 30 * s + 14 * s;
    ellipse(ctx, x, py + 3 * s, b.w * 0.42, 16 * s);
    ctx.fillStyle = darken(mix(c.mold, c.bgDeep, 0.3), 0.35);
    ctx.fill();
    ellipse(ctx, x, py, b.w * 0.42, 16 * s);
    ctx.fillStyle = mix(c.mold, c.bgDeep, 0.16);
    ctx.fill();
    ellipse(ctx, x - b.w * 0.1, py - 5 * s, b.w * 0.2, 5 * s, -0.2);
    ctx.fillStyle = lighten(mix(c.mold, c.bgDeep, 0.16), 0.45);
    ctx.fill();
  }
  // Coats drifting in the liquid.
  for (const co of (o.coats || [])) {
    drawCoat(ctx, c, co.x, co.y, s * 0.42, { t: o.t, ph: co.ph, glow: co.glow ?? 0, alpha: 0.85 });
  }
  // The glow dots.
  for (const d of (o.dots || [])) glow(ctx, d.x, d.y, d.r * s, col, d.k);
  ctx.restore();
  // Glass, drawn over the contents.
  tubePath(ctx, b);
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, b.x0 - 6 * s, b.y0 - 9 * s, b.w + 12 * s, 9 * s, 4 * s);
  ctx.fillStyle = mix(c.glass, c.bgDeep, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(b.x0 + 13 * s, b.y0 + 22 * s);
  ctx.lineTo(b.x0 + 17 * s, b.pelletTop - 12 * s);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.8);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (ring > 0.02) {
    ctx.save();
    ctx.globalAlpha *= ring * 0.9;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.ellipse(x, y, b.w * 0.86, b.h * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const a0 = (o.t ?? 0) * 7;
    ctx.beginPath();
    ctx.arc(x, y, b.w * 0.86, a0, a0 + 1.1);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  return b;
}

// -- the model -------------------------------------------------------------------------

function subAt(rt) {
  let t = rt;
  for (const [name, dur] of RUN_STEPS) {
    if (t < dur) return { name, u: t / dur };
    t -= dur;
  }
  return { name: 'read', u: 1 };
}

export class Chase {
  constructor() { this.reset(); }

  /**
   * o: { label 's'|'p', world 'real'|'protein', phase, result }
   * phase: 'grow' (not yet run) | 'grown' | 'idle' (a run has finished)
   */
  reset(o = {}) {
    const label = o.label || S_LAB;
    const world = o.world || 'real';
    this.label = label;
    this.world = world;
    this.phase = o.phase || 'grow';
    this.busy = false;
    this.rt = 0;
    this.gt = 0;
    this.bt = 0;
    this.subName = o.result ? 'read' : 'idle';
    this.subU = o.result ? 1 : 0;
    this.result = o.result || null;
    this.growU = this.phase === 'grown' || this.phase === 'idle' ? 1 : 0;
    this.burstU = 0;
    this.hold = o.hold || null;      // stop the run at the end of this step
    const seed = SEED_BASE + (label === P_LAB ? 1 : 0) + (world === 'protein' ? 2 : 0);
    const rnd = mulberry32(seed);
    this.rnd = rnd;
    const bright = resultFor(label, world);
    // 13 dots: 11 on the part that carries the tape, 2 left behind.
    this.dots = [];
    for (let i = 0; i < 13; i++) {
      const side = i < 11 ? bright : (bright === 'pellet' ? 'liquid' : 'pellet');
      this.dots.push({
        side,
        faint: i >= 11,
        x0: 0.16 + rnd() * 0.68,
        y0: 0.12 + rnd() * 0.7,
        x1: 0.16 + rnd() * 0.68,
        y1: rnd(),
      });
    }
    // The coats that get knocked off, and the viruses the burst makes.
    this.coats = Array.from({ length: 7 }, () => ({ u: rnd(), v: rnd(), ph: rnd() * 6.283, sp: 0.7 + rnd() * 0.7 }));
    this.kids = Array.from({ length: 5 }, (_, i) => ({
      a: -2.55 + i * 0.5 + (rnd() - 0.5) * 0.22,
      d: 0.62 + rnd() * 0.42,
      s: 0.44 + rnd() * 0.12,
      ph: rnd() * 6.283,
      labelled: i < 2,
    }));
  }

  /** Reuse the same batch, only change the world (the what-if's dial). */
  setWorld(world) {
    const o = { label: this.label, world, phase: this.phase, result: this.result };
    this.reset(o);
  }

  setLabel(label) { this.reset({ label, world: this.world, phase: this.phase }); }

  grow() {
    if (this.phase !== 'grow') return false;
    this.phase = 'growing';
    this.gt = 0;
    this.busy = true;
    return true;
  }

  /** The time in the run at which this step ends, or null when there is no hold. */
  holdTime() {
    if (!this.hold) return null;
    let acc = 0;
    for (const [name, dur] of RUN_STEPS) {
      acc += dur;
      if (name === this.hold) return acc;
    }
    return null;
  }

  run() {
    if (this.phase === 'grow' || this.phase === 'growing' || this.phase === 'run') return false;
    this.phase = 'run';
    this.rt = 0;
    this.busy = true;
    this.result = null;
    this.burstU = 0;
    return true;
  }

  burst() {
    if (this.phase === 'bursting') return false;
    this.phase = 'bursting';
    this.bt = 0;
    this.busy = true;
    return true;
  }

  /** Advance by d seconds. Returns the name of a step that just ended, or null. */
  step(d) {
    let ended = null;
    if (this.phase === 'growing') {
      this.gt += d;
      this.growU = clamp01(this.gt / GROW_S);
      if (this.gt >= GROW_S) {
        this.growU = 1;
        this.phase = 'grown';
        this.busy = false;
        ended = 'grow';
      }
    } else if (this.phase === 'run') {
      const before = subAt(this.rt).name;
      const ht = this.holdTime();
      this.rt += d;
      if (ht != null && this.rt >= ht) {
        // The explain slide's bacteriophage beat stops after the injection.
        // A hold means the END of its own step, so name it directly: subAt()
        // reads a time sitting exactly on a step boundary as the start of the
        // NEXT one, which would park the beat on the blender instead.
        this.rt = ht;
        this.subName = this.hold;
        this.subU = 1;
        this.phase = 'idle';
        this.busy = false;
        return before === this.hold ? null : before;
      }
      const now = subAt(this.rt);
      this.subName = now.name;
      this.subU = now.u;
      if (now.name !== before) ended = before;
      if (this.rt >= RUN_TOTAL) {
        this.phase = 'idle';
        this.busy = false;
        this.result = resultFor(this.label, this.world);
        this.subName = 'read';
        this.subU = 1;
        ended = 'read';
      }
    } else if (this.phase === 'bursting') {
      this.bt += d;
      this.burstU = clamp01(this.bt / BURST_S);
      if (this.bt >= BURST_S) {
        this.burstU = 1;
        this.phase = 'burst';
        this.busy = false;
        ended = 'burst';
      }
    }
    return ended;
  }

  /**
   * How far the infection has got. The core is emptied when the tape is DNA and
   * the coat is taken in when the tape is protein; and the labelled half is the
   * one that goes in with the tape, so the cell lights up exactly when the
   * label that was in the virus ends up in the cell.
   */
  infection() {
    const real = this.world === 'real';
    // idle: nothing has happened yet. infect: part way. after that: all of it.
    const u = this.subName === 'infect' ? outCubic(this.subU) : this.subName === 'idle' ? 0 : 1;
    return {
      u,
      coatGone: real ? 0 : u,
      dnaOut: real ? u : 0,
      cellDna: real ? u : 0,
      cellGlow: this.glowWentIn() ? u : 0,
      // The label is on the coat when it is S, on the core when it is P.
      coatGlow: this.label === S_LAB && !this.glowWentIn() ? 1 : 0,
    };
  }

  /** True when the labelled half of the virus is the half that goes into the cell. */
  glowWentIn() { return resultFor(this.label, this.world) === 'pellet'; }

  /** The spinning: 0 = everything mixed in the liquid, 1 = the pellet is packed. */
  spinU() {
    if (this.subName === 'spin') return inOut(this.subU);
    if (this.subName === 'read' || this.phase === 'idle') return 1;
    return 0;
  }

  /** The blend: 0 = the coats are still on, 1 = they are loose in the liquid. */
  blendU() {
    if (this.subName === 'blend') return outCubic(this.subU);
    if (this.subName === 'spin' || this.subName === 'read' || this.phase === 'idle') return 1;
    return 0;
  }

  /** Has this batch been through a run? */
  get ran() { return this.result != null; }
  /** Has it been grown? */
  get grown() { return this.growU >= 1; }
}

// -- growing a batch and the burst, staged in a box -----------------------------------------------

/**
 * A batch growing on a plate of radioactive medium: one hero virus at the
 * drawn 100,000x, two small ones still coming together in the broth.
 */
export function drawGrow(ctx, c, t, app, box) {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h * 0.72;
  const label = app.label;
  drawDish(ctx, c, cx, cy, 1, { label, glowK: app.growU * 0.55 });
  const lifts = [0.62 + 0.38 * app.growU, 0.5 + 0.5 * app.growU, 0.68 + 0.32 * app.growU];
  drawPhage(ctx, c, cx - 84, cy - 8, 0.36, {
    t, coreK: 1, coatGlow: label === S_LAB ? app.growU : 0, coreGlow: label === P_LAB ? app.growU : 0, lift: lifts[0],
  });
  drawPhage(ctx, c, cx + 84, cy - 10, 0.36, {
    t, coreK: 1, coatGlow: label === S_LAB ? app.growU : 0, coreGlow: label === P_LAB ? app.growU : 0, lift: lifts[1],
  });
  // The hero, standing on the plate with its tail in the broth.
  drawPhage(ctx, c, cx, cy - 44 - 66, 0.92, {
    t, coreK: 1, coatGlow: label === S_LAB ? app.growU : 0, coreGlow: label === P_LAB ? app.growU : 0,
    lift: lifts[2], face: true, mood: 'calm',
  });
}

/**
 * An infected cell after twenty minutes: it swells, it bursts, and the new
 * viruses drift out. Some of them carry the label the cell was given.
 */
export function drawBurst(ctx, c, t, app, box) {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h * 0.6;
  const u = app.burstU;
  const tapeIsP = app.world === 'real' ? app.label === P_LAB : app.label === S_LAB;
  const glowK = u < 0.42 ? 0.55 + 0.45 * (u / 0.42) : Math.max(0, 1 - (u - 0.42) / 0.3);
  const swell = clamp01(u / 0.42);
  if (u < 0.52) {
    drawBacterium(ctx, c, cx, cy, 1.08, {
      t, mood: u > 0.3 ? 'wide' : 'worried', cellDna: 1, cellGlow: glowK,
      label: glowK > 0.05 ? app.label : null, swell,
    });
  } else {
    // The ring left where the cell was.
    const p = (u - 0.42) / 0.58;
    ctx.save();
    ctx.globalAlpha *= Math.max(0, 0.7 - p * 0.7);
    ctx.beginPath();
    ctx.arc(cx, cy, 46 + 74 * p, 0, Math.PI * 2);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 9]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  if (u > 0.42) {
    const p = outCubic((u - 0.42) / 0.58);
    for (const k of app.kids) {
      const drift = p * 126 * k.d + Math.sin(t * 1.4 + k.ph) * 4;
      const kx = cx + Math.cos(k.a) * drift;
      const ky = cy + Math.sin(k.a) * drift * 0.72;
      drawPhage(ctx, c, kx, ky, k.s, {
        t, coreK: 1, coatGlow: 0,
        coreGlow: k.labelled && tapeIsP ? p : 0,
        lift: clamp01(p * 2.2),
      });
      if (k.labelled && !tapeIsP) {
        // The coat's label, on the coat of the new virus.
        for (const [dx, dy] of [[-0.4, -0.3], [0.42, 0.2], [0, 0.42]]) {
          glow(ctx, kx + dx * 26 * k.s, ky + dy * 30 * k.s, Math.max(2.4, 2.6 * k.s), labelCol(c, S_LAB), p);
        }
      }
    }
  }
}

/**
 * A row of pips standing for kinds of building block: n of them in one or two
 * rows, and the hot ones carrying the label. o: { cols, hot, col, r, gap, lit }
 */
export function drawPips(ctx, c, x, y, n, o = {}) {
  const cols = o.cols ?? 5;
  const r = o.r ?? 6;
  const gap = o.gap ?? 17;
  const rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) {
    const col = i % cols, row = Math.floor(i / cols);
    const px = x + (col - (cols - 1) / 2) * gap;
    const py = y + (row - (rows - 1) / 2) * gap;
    const on = i < (o.hot ?? 0);
    ctx.beginPath();
    ctx.arc(px, py + 2, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.raised, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = on ? mix(c.bgSurface, o.col, 0.55) : mix(c.bgSurface, c.stroke, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - r * 0.3, py - r * 0.32, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = on ? lighten(o.col, 0.4) : lighten(c.stroke, 0.3);
    ctx.fill();
    if (on) glow(ctx, px, py, r * 0.5, o.col, 0.9);
  }
}

// -- the run, staged in a box ----------------------------------------------------------------

/** The label's dots inside the tube, from where they start to where they land. */
export function tubeDots(app, b, s, t) {
  const spin = app.spinU();
  const out = [];
  for (const d of app.dots) {
    const x = b.x0 + b.w * (d.x0 + (d.x1 - d.x0) * spin);
    const y0 = b.liqTop + (b.pelletTop - b.liqTop) * d.y0;
    const y1 = d.side === 'pellet'
      ? b.pelletTop + (b.y1 - b.pelletTop) * (0.3 + 0.28 * d.y1)
      : b.liqTop + (b.pelletTop - b.liqTop) * (0.14 + 0.66 * d.y1);
    const wob = d.faint ? 0 : Math.sin(t * 2 + d.x1 * 9) * 2.2 * s * (1 - spin);
    out.push({ x, y: y0 + (y1 - y0) * spin + wob, r: 3.4, k: d.faint ? 0.34 : 1 });
  }
  return out;
}

/** The coats inside the blender jar: still bunched on the cell, then loose. */
function jarCoats(app, box, spread, t) {
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  const rw = (box.x1 - box.x0) * 0.32, rh = (box.y1 - box.y0) * 0.3;
  const glow = app.infection().coatGlow;
  return app.coats.map((co) => {
    const a = co.u * Math.PI * 2 + t * co.sp * 0.35;
    const rr2 = (0.22 + 0.78 * co.v) * spread;
    return {
      x: cx + Math.cos(a) * rw * rr2,
      y: cy + Math.sin(a) * rh * rr2,
      ph: co.ph,
      glow,
    };
  });
}

/**
 * The scripted run, drawn inside box {x, y, w, h}: the cell being infected, the
 * blender knocking the coats off, the tube going into the centrifuge, and the
 * glow where it landed. Returns the two readout bands for a leader.
 */
export function drawRun(ctx, c, t, app, box) {
  const cx = box.x + box.w / 2;
  const sub = app.subName;
  const inf = app.infection();
  const tapeCol = labelCol(c, inf.tapeIsP ? P_LAB : S_LAB);

  if (sub === 'infect' || sub === 'idle') {
    const cy = box.y + box.h * 0.6;
    const cellS = 1.08;
    drawBacterium(ctx, c, cx, cy, cellS, {
      t, mood: sub === 'idle' ? 'calm' : 'worried', cellDna: inf.cellDna, cellGlow: inf.cellGlow,
      label: inf.cellGlow > 0 ? app.label : null,
    });
    const heads = [[cx - 54, cy - 64, 0.54, 0], [cx, cy - 72, 0.62, 1], [cx + 54, cy - 64, 0.54, 0]];
    for (const [hx, hy, hs, main] of heads) {
      const gone = main ? inf.coatGone : 0;
      ctx.save();
      ctx.globalAlpha *= 1 - gone * 0.92;
      drawPhage(ctx, c, hx, hy, hs, {
        t, world: app.world, coreK: main ? 1 - inf.dnaOut : 1,
        coatGlow: app.label === S_LAB ? 1 : 0, coreGlow: app.label === P_LAB ? 1 : 0,
        mood: main ? 'oops' : 'calm',
      });
      ctx.restore();
    }
    // The tape going down the tail and into the cell.
    if (inf.u > 0.02) {
      const y0 = cy - 72, y1 = cy - 6;
      for (let k = 0; k < 7; k++) {
        const p = clamp01(inf.u * 1.9 - k * 0.12);
        if (p <= 0 || p >= 1) continue;
        const f = 1 - Math.abs(p - 0.5) * 1.2;
        glow(ctx, cx, y0 + (y1 - y0) * p, 3.2, tapeCol, f * 0.9);
      }
    }
    return null;
  }

  if (sub === 'blend') {
    const base = box.y + box.h * 0.78;
    const b = drawBlender(ctx, c, cx, base, 0.92, { shake: 0.25 + 0.75 * app.blendU(), t });
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(b.x0, b.y0);
    ctx.lineTo(b.x1, b.y0);
    ctx.lineTo(b.x1 - 10 * 0.92, b.y1);
    ctx.lineTo(b.x0 + 10 * 0.92, b.y1);
    ctx.closePath();
    ctx.clip();
    const icx = (b.x0 + b.x1) / 2, icy = (b.y0 + b.y1) / 2;
    drawBacterium(ctx, c, icx, icy + 4, 0.5, {
      t, mood: 'worried', cellDna: inf.cellDna, cellGlow: inf.cellGlow,
      label: inf.cellGlow > 0 ? app.label : null,
    });
    for (const co of jarCoats(app, b, 0.2 + 0.8 * app.blendU(), t)) {
      drawCoat(ctx, c, co.x, co.y, 0.4, { t, ph: co.ph, glow: co.glow });
    }
    ctx.restore();
    drawBlenderGlass(ctx, c, cx, base, 0.92, b);
    pill(ctx, c, 'blend', cx, box.y + box.h - 4, { bg: c.warning, size: 14 });
    return null;
  }

  const cy = box.y + box.h * 0.5;
  const s = 0.92;
  const bands = tubeBands(cx, cy, s);
  // The spin ring goes away once the tube has stopped.
  const ringU = sub === 'spin' ? 1 : sub === 'read' ? Math.max(0, 1 - app.subU * 3) : 0;
  // The coats float in the liquid band, never in the pellet.
  const coatGlow = app.infection().coatGlow;
  const coats = app.coats.map((co) => ({
    x: bands.x0 + bands.w * (0.2 + 0.6 * co.u),
    y: bands.liqTop + (bands.pelletTop - bands.liqTop) * (0.12 + 0.7 * co.v)
      + Math.sin(t * co.sp + co.ph) * 3 * s,
    ph: co.ph,
    glow: coatGlow,
  }));
  const b = drawTube(ctx, c, cx, cy, s, {
    label: app.label, t, spin: app.spinU(), pellet: app.spinU(), ring: ringU,
    dots: tubeDots(app, bands, s, t), coats,
  });
  return b;
}

/**
 * A two-stop dial for the what-if: OFF at one end of the gap, ON at the other.
 * o: { u 0..1, locked, markAt }
 */
export function drawDial(ctx, c, x, y, r, u, o = {}) {
  const lo = Math.PI * 0.78, span = Math.PI * 1.44;
  const ang = lo + u * span;
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = o.locked ? mix(c.bgSurface, c.labelMuted, 0.16) : mix(c.bgSurface, c.label, 0.08);
  ctx.fill();
  ctx.strokeStyle = o.locked ? mix(c.stroke, c.bgDeep, 0.3) : c.accent;
  ctx.lineWidth = 4;
  ctx.stroke();
  for (let i = 0; i <= 6; i++) {
    const a = lo + (i / 6) * span;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 11), y + Math.sin(a) * (r - 11));
    ctx.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (o.markAt != null) {
    const a = lo + Math.max(0, Math.min(1, o.markAt)) * span;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7), 4, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
  ctx.save();
  ctx.globalAlpha = o.locked ? 0.45 : 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(ang) * (r - 12), y + Math.sin(ang) * (r - 12));
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fillStyle = c.label;
  ctx.fill();
  if (o.locked) {
    rr(ctx, x - 9, y - 3, 18, 13, 3);
    ctx.fillStyle = c.labelMuted;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 3, 6, Math.PI, 0);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // The two stops, named.
  pill(ctx, c, 'OFF', x + Math.cos(lo) * (r + 22), y + Math.sin(lo) * (r + 22), { bg: c.labelMuted, size: 13 });
  pill(ctx, c, 'ON', x + Math.cos(lo + span) * (r + 22), y + Math.sin(lo + span) * (r + 22), { bg: c.s2, size: 13 });
}

// -- the four isotope cases (the explain slide's last beat) --------------------------------

/**
 * The four cases, in the order the course counts them. Book I only introduces
 * the tool; L05-10-03 calls heavy oxygen (V.9) the first, the breathed-out fat
 * (V.7) the second and labelled carbon (V.10) the third, so this is the fourth
 * and L08-01-01 is the fifth. Each name has to fit one of four cards across the
 * stage, 76.5px, so they are short here and spelled out in the beat's own rows.
 */
export const CASES = [
  { key: 'a', name: 'oxygen', year: 'V.9' },
  { key: 'b', name: 'the fat', year: 'V.7' },
  { key: 'c', name: 'carbon', year: 'V.10' },
  { key: 'd', name: 'labels', year: '1952' },
];

/** A tick or a cross in a disc, for a verdict. */
export function mark(ctx, c, x, y, ok, size = 13) {
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - size * 0.4, y + size * 0.04);
    ctx.lineTo(x - size * 0.1, y + size * 0.34);
    ctx.lineTo(x + size * 0.42, y - size * 0.32);
  } else {
    ctx.moveTo(x - size * 0.36, y - size * 0.36);
    ctx.lineTo(x + size * 0.36, y + size * 0.36);
    ctx.moveTo(x + size * 0.36, y - size * 0.36);
    ctx.lineTo(x - size * 0.36, y + size * 0.36);
  }
  ctx.stroke();
}

/** Four small cards, one per isotope case of the course; the last one is lit. */
export function drawCaseRow(ctx, c, x, y, w, h, o = {}) {
  const lit = o.lit ?? 3;
  const gap = 8;
  const cw = (w - gap * 3) / 4;
  for (let i = 0; i < CASES.length; i++) {
    const k = CASES[i];
    const cx = x + i * (cw + gap);
    const on = i === lit;
    rr(ctx, cx, y + 4, cw, h, 9);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, cx, y, cw, h, 9);
    ctx.fillStyle = on ? mix(c.bgSurface, c.s2, 0.24) : c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = on ? c.s2 : alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    // A glowing dot stands for the case.
    const col = on ? c.s2 : c.labelMuted;
    glow(ctx, cx + cw / 2, y + h * 0.3, 4, col, on ? 1 : 0.28);
    ctx.fillStyle = on ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(k.name, cx + cw / 2, y + h * 0.58);
    if (on) pill(ctx, c, k.year, cx + cw / 2, y + h * 0.85, { bg: c.s2, size: 13 });
  }
}

export { outBack, outCubic, clamp01 };
