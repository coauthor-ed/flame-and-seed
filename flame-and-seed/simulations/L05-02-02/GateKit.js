/**
 * GateKit - the shared world of the GateBuilder family (V.2, channels and
 * carriers): the membrane wall drawn as two rows of lipid beads with oily
 * tails between them, the protein gate (a channel's polar tube, or a carrier's
 * pocket that bends on the fit and flips), the balls that try to cross, and
 * the model that decides which of them get through. No scene class lives here.
 *
 * Coordinates are the shared 680 x 520 design space. The apparatus sits in BOX;
 * the bilayer is the vertical strip at WALLX; the gate spans the wall at
 * GATE.y. Left of the wall is outside, right of it is inside the cell.
 *
 * Model numbers (the scene's own; the wet sizes are Marcus hydrated radii and
 * the bare ones the crystallographic ones - both are in the generation log):
 *   pore width, roomy / narrow / tight    430 / 380 / 345 pm
 *   ball with its water shell             water 280, K+ 331, Cl- 340, Na+ 358,
 *                                         glucose 480 pm
 *   bare ion                              Na+ 102, K+ 138, Cl- 181 pm
 *   a charged lining lets through the ions of the OPPOSITE charge and turns the
 *   rest away; a ball wider than the pore never gets in; a neutral pore is not
 *   choosy at all. The tight pore is a selectivity filter and works the other
 *   way round: it strips the water shell and the cage of oxygens closes on the
 *   BARE ion, cut for potassium's 138 pm, so potassium is gripped and the
 *   smaller sodium has nothing to hold on to. Nothing negative is gripped at
 *   all. The carrier takes glucose, one at a time, until the inside has as much
 *   as the outside (6 units), and then it stops.
 */
import {
  mulberry32, rr, ellipse, blob, alpha, mix, lighten, darken, font,
} from '../shared/StoryKit.js';

// -- Layout -----------------------------------------------------------------

export const BOX = { x0: 26, y0: 84, x1: 440, y1: 408 };
export const WALLX = 246;             // centre of the bilayer
export const WALLT = 34;              // head centre to head centre
export const WALL_L = WALLX - WALLT / 2;
export const WALL_R = WALLX + WALLT / 2;
export const GATE = { y: 146, h: 200 };
export const LANES = [172, 212, 252, 292, 326];
export const BENCH_X = 58;            // where a gate waits before it is set in
export const CARRIER_W = 52;
export const MAX_IN = 6;               // the cell's glucose store, in units

/** Body width for a pore of `gap` px: the two bead columns need room. */
export const bodyWidth = (gap) => gap + 30;
export const midY = () => GATE.y + GATE.h / 2;

// -- The balls ---------------------------------------------------------------

export const SPECIES = {
  water: { label: 'water', charge: 0, r: 5, wet: 280, bare: 0, col: 'water' },
  na: { label: 'sodium', charge: 1, r: 7, wet: 358, bare: 102, col: 's1' },
  k: { label: 'potassium', charge: 1, r: 7.5, wet: 331, bare: 138, col: 's5' },
  cl: { label: 'chloride', charge: -1, r: 7, wet: 340, bare: 181, col: 's6' },
  glu: { label: 'glucose', charge: 0, r: 11, wet: 480, bare: 0, col: 's2' },
};

export const TUBES = {
  roomy: { label: 'roomy', pm: 430, gap: 26 },
  narrow: { label: 'narrow', pm: 380, gap: 13 },
  // the tightest pore is a filter, and a filter is not a sieve. the ion sheds
  // its water shell here and the cage of oxygens has to grip what is left, so
  // the size that matters is the BARE one, and cageBare is the bare diameter
  // the cage is cut to close on: potassium's 138 pm.
  tight: { label: 'tight filter', pm: 345, gap: 7, cage: true, cageBare: 138 },
};

export const LININGS = {
  polar: { label: 'polar', charge: 0 },
  minus: { label: 'minus lining', charge: -1 },
  plus: { label: 'plus lining', charge: 1 },
};

/** How far off the cage's spacing a bare ion may be and still be gripped, pm.
 *  Half the gap between potassium (138) and sodium (102) bare, so the cage takes
 *  potassium and turns sodium away. */
const CAGE_TOL = 18;

export const ADD_LABEL = {
  none: 'nothing outside', sodium: 'sodium outside', chloride: 'chloride outside',
  sugar: 'glucose outside', all: 'all three outside',
};
export const ADD_SETS = {
  none: [], sodium: ['na'], chloride: ['cl'], sugar: ['glu'], all: ['na', 'cl', 'glu'],
};

/** Colour of a ball on the current theme. */
export function spCol(c, key) {
  if (key === 'water') return mix(c.glass, c.label, 0.55);
  return c[SPECIES[key].col];
}

/** 'pass' | 'repelled' | 'too big' | 'no grip' - the whole rule, in one place. */
export function passage(key, tubeKey, liningKey) {
  const sp = SPECIES[key];
  const tb = TUBES[tubeKey];
  const q = LININGS[liningKey].charge;
  /** a charged lining turns the ions of its own charge away, at any width. */
  const byCharge = () => (sp.charge && q && Math.sign(sp.charge) === Math.sign(q) ? 'repelled' : null);
  if (tb.cage) {
    // a selectivity filter, not a sieve. it strips the water shell off, and
    // then the cage of oxygens has to close on the BARE ion. the cage is cut
    // for potassium, so potassium (138 pm) is gripped and sodium (102 pm) is
    // too small to be held: it slips through without ever being paid for.
    // the oxygens all face in the same way, so nothing negative gets a grip.
    const turned = byCharge();
    if (turned) return turned;
    if (sp.charge < 0) return 'repelled';
    if (!sp.charge) return sp.wet > tb.pm ? 'too big' : 'pass';
    return Math.abs(sp.bare - tb.cageBare) <= CAGE_TOL ? 'pass' : 'no grip';
  }
  if (sp.wet > tb.pm) return 'too big';
  return byCharge() || 'pass';
}

export const VERDICT = {
  pass: { text: 'through', col: 'good' },
  repelled: { text: 'turned away', col: 'bad' },
  'too big': { text: 'too big', col: 'warning' },
  'no grip': { text: 'no grip', col: 'warning' },
};

/** Molecules per second for one ball down a pore of this width. */
export function rate(tubeKey) {
  return tubeKey === 'roomy' ? 1.6 : tubeKey === 'tight' ? 0.6 : 1.0;
}

// -- Drawing: the field and the wall -----------------------------------------

/** The apparatus panel: a microscope field with a cushion and a rim. */
export function drawField(ctx, c, x0, y0, x1, y1) {
  rr(ctx, x0, y0 + 4, x1 - x0, y1 - y0, 14);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x0, y0, x1 - x0, y1 - y0, 14);
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.07);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + 16, y0 + 6);
  ctx.lineTo(x1 - 16, y0 + 6);
  ctx.strokeStyle = alpha(c.label, 0.1);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** Two rows of lipid beads with oily tails meeting in the middle. */
export function drawBilayer(ctx, c, o = {}) {
  const { x0 = BOX.x0, y0 = BOX.y0, x1 = BOX.x1, y1 = BOX.y1 } = o;
  const head = mix(c.s1, c.label, 0.42);
  rr(ctx, WALL_L, y0, WALLT, y1 - y0, 9);
  ctx.fillStyle = mix(c.bgDeep, c.warning, 0.26);
  ctx.fill();
  ctx.strokeStyle = alpha(c.warning, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  // tails: two wavy strokes from every head, pointing at the oily middle
  ctx.lineCap = 'round';
  for (let y = y0 + 12; y < y1 - 6; y += 21) {
    for (const s of [-1, 1]) {
      const x = s < 0 ? WALL_L : WALL_R;
      ctx.strokeStyle = mix(c.warning, c.bgDeep, 0.18);
      ctx.lineWidth = 3;
      for (const d of [-3, 3]) {
        ctx.beginPath();
        ctx.moveTo(x - s * 2, y + d);
        ctx.quadraticCurveTo(x - s * 9, y + d * 1.6, WALLX - s * 1, y - d);
        ctx.stroke();
      }
    }
  }
  // heads
  for (let y = y0 + 12; y < y1 - 6; y += 21) {
    for (const x of [WALL_L, WALL_R]) {
      ctx.beginPath();
      ctx.arc(x, y + 1.5, 7, 0, Math.PI * 2);
      ctx.fillStyle = darken(head, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = head;
      ctx.fill();
      ellipse(ctx, x - 2.3, y - 2.5, 2.5, 1.6, -0.5);
      ctx.fillStyle = lighten(head, 0.55);
      ctx.fill();
    }
  }
}

/** One ball: cushion, flat fill, highlight, and the charge marked as a shape. */
export function drawBall(ctx, c, key, x, y, o = {}) {
  const sp = SPECIES[key];
  const r = sp.r * (o.scale ?? 1);
  const col = spCol(c, key);
  const a = o.alpha ?? 1;
  if (a <= 0.02) return;
  ctx.save();
  ctx.globalAlpha *= a;
  ellipse(ctx, x, y + r * 0.16, r, r * 0.9, 0);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  if (key === 'glu') {
    // a sugar: a hexagon with a hole in the middle
    blob(ctx, x, y, r, r * 0.94, 6, 0.02, 0);
    ctx.fillStyle = col;
    ctx.fill();
    blob(ctx, x, y, r * 0.5, r * 0.46, 6, 0.02, 0);
    ctx.fillStyle = darken(col, 0.45);
    ctx.fill();
  } else {
    ellipse(ctx, x, y, r, r, 0);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.18, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  }
  // the charge, marked on the ball: a bar for minus, a cross for plus
  if (sp.charge) {
    ctx.fillStyle = darken(col, 0.82);
    if (sp.charge < 0) ctx.fillRect(x - r * 0.5, y - r * 0.11, r, r * 0.22);
    else {
      ctx.fillRect(x - r * 0.12, y - r * 0.5, r * 0.24, r);
      ctx.fillRect(x - r * 0.5, y - r * 0.12, r, r * 0.24);
    }
  }
  ctx.restore();
}

/** Water drifting in a compartment: fixed places, a small bob, nothing stored. */
export function drawDrift(ctx, c, r, n, t, seed = 1) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const x = r.x0 + 12 + rnd() * (r.x1 - r.x0 - 24);
    const y = r.y0 + 12 + rnd() * (r.y1 - r.y0 - 24);
    drawBall(ctx, c, 'water', x + Math.sin(t * 0.7 + i * 1.3) * 3, y + Math.cos(t * 0.6 + i) * 3, { alpha: 0.5 });
  }
}

/** The pool waiting outside: three of each species, bobbing. */
export function drawPool(ctx, c, keys, x, y, t) {
  keys.forEach((key, i) => {
    for (let j = 0; j < 3; j++) {
      const bob = Math.sin(t * 2 + i * 1.7 + j * 1.1) * 2;
      drawBall(ctx, c, key, x + i * 36 + (j % 2) * 13, y + Math.floor(j / 2) * 32 + bob, {});
    }
  });
}

// -- Drawing: the protein gate ------------------------------------------------

/**
 * The gate, body top-left at (x, y), GATE.h tall, body width w.
 * o: { w, mode, gap, lining, belt, u (0..1 pocket travel), squash, held, rigid,
 *      open, toxin, t }
 * A channel shows its pore; a carrier shows a pocket that travels across as
 * the fit bends the piece; a rigid carrier's pocket never travels.
 */
export function drawGate(ctx, c, x, y, o) {
  const h = GATE.h;
  const mode = o.mode ?? 'channel';
  const lining = o.lining ?? 'minus';
  const belt = o.belt ?? 'oily';
  const u = o.u ?? 0;
  const squash = o.squash ?? 1;
  const w0 = o.w ?? 48;
  const cx = x + w0 / 2;
  const w = w0 * squash;
  const beltCol = belt === 'oily' ? c.warning : c.s1;
  const beadCols = [c.s5, c.s3, c.s7];
  const body = mix(c.raised, c.s5, 0.6);

  rr(ctx, cx - w / 2, y + 5, w, h, 14);
  ctx.fillStyle = darken(body, 0.4);
  ctx.fill();
  rr(ctx, cx - w / 2, y, w, h, 14);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = c.s5;
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, cx - w / 2 + 3, y + 3, w - 6, 10, 5);
  ctx.fillStyle = lighten(body, 0.35);
  ctx.fill();

  if (mode === 'carrier') {
    const pocketX = o.rigid ? -(w / 2 - 13) : -(w / 2 - 13) + (w - 26) * u;
    const px = cx + pocketX;
    const py = midY();
    ctx.beginPath();
    ctx.arc(px, py + 2, 16, 0, Math.PI * 2);
    ctx.fillStyle = darken(body, 0.55);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 16, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.s5, 0.2);
    ctx.fill();
    ctx.strokeStyle = o.rigid ? c.warning : c.s5;
    ctx.lineWidth = 3;
    ctx.stroke();
    if (o.held) drawBall(ctx, c, o.held, px, py, { alpha: 0.45 });
    if (o.rigid) {
      ctx.fillStyle = c.warning;
      for (const s of [-1, 1]) ctx.fillRect(px - 15, py + s * 9 - 2, 30, 4);
      ctx.strokeStyle = alpha(c.warning, 0.9);
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(px, py, 23, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    beadChain(ctx, c, x, y, w, h, body, beltCol, beadCols, o.rigid ? 0.4 : 0.9, pocketX);
  } else {
    const g = Math.max(5, (o.open ? 30 : (o.gap ?? 13)) * squash);
    rr(ctx, cx - g / 2, y + 18, g, h - 36, Math.min(8, g / 2));
    ctx.fillStyle = mix(c.bgSurface, c.water, o.open ? 0.45 : 0.3);
    ctx.fill();
    const mark = lining === 'plus' ? c.s1 : lining === 'minus' ? c.s6 : mix(c.glass, c.label, 0.4);
    for (let i = 0; i < 5; i++) {
      const my = y + 34 + i * ((h - 68) / 4);
      for (const s of [-1, 1]) {
        const mx = cx + s * (g / 2 - 2);
        ctx.fillStyle = mark;
        if (lining === 'plus') {
          ctx.fillRect(mx - 1.5, my - 6, 3, 12);
          ctx.fillRect(mx - 6, my - 1.5, 12, 3);
        } else if (lining === 'minus') ctx.fillRect(mx - 6, my - 1.5, 12, 3);
        else {
          ctx.beginPath();
          ctx.arc(mx, my, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    beadChain(ctx, c, x, y, w, h, body, beltCol, beadCols, 0, 0);
  }

  if (o.toxin) drawToxin(ctx, c, cx, y + 24, o.t ?? 0);
}

/** The toxin that holds a chloride channel open. */
export function drawToxin(ctx, c, x, y, t) {
  const col = c.s6;
  blob(ctx, x, y + 3, 26, 22, 7, 0.1, t * 1.4);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  blob(ctx, x, y, 26, 22, 7, 0.1, t * 1.4);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 8, y - 8, 7, 4, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * 9, y - 3, 5, 4);
    ctx.fillStyle = darken(col, 0.72);
    ctx.fill();
    ellipse(ctx, x + s * 9 + 1.6, y - 4, 2.4, 2);
    ctx.fillStyle = lighten(col, 0.7);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + 5, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** Two columns of beads down the gate; the belt band wears the belt colour. */
function beadChain(ctx, c, x, y, w, h, body, beltCol, beadCols, pull, pocketX) {
  const n = 9;
  const step = (h - 28) / (n - 1);
  const side = w / 2 - 11;
  // the backbone: one rope through each column of beads
  ctx.strokeStyle = darken(body, 0.35);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const by = y + 14 + i * step;
      const near = pull * (1 - Math.abs(by - (y + h / 2)) / (h / 2));
      const bx = x + w / 2 + s * side + (pull ? pocketX * 0.28 * near * s * -1 : 0);
      if (i) ctx.lineTo(bx, by);
      else ctx.moveTo(bx, by);
    }
    ctx.stroke();
  }
  // the fold at the top and the bottom
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - side, y + 14);
  ctx.quadraticCurveTo(x + w / 2, y - 4, x + w / 2 + side, y + 14);
  ctx.moveTo(x + w / 2 + side, y + h - 14);
  ctx.quadraticCurveTo(x + w / 2, y + h + 4, x + w / 2 - side, y + h - 14);
  ctx.stroke();
  for (const fy of [y + 2, y + h - 2]) {
    ctx.beginPath();
    ctx.arc(x + w / 2, fy + 1.2, 7.6, 0, Math.PI * 2);
    ctx.fillStyle = darken(beadCols[1], 0.42);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + w / 2, fy, 7.6, 0, Math.PI * 2);
    ctx.fillStyle = beadCols[1];
    ctx.fill();
  }
  for (let i = 0; i < n; i++) {
    const by = y + 14 + i * step;
    const inBelt = by > y + h * 0.3 && by < y + h * 0.7;
    for (const s of [-1, 1]) {
      const col = inBelt ? beltCol : beadCols[(i + (s > 0 ? 1 : 0)) % beadCols.length];
      // the fit bends the piece: the beads nearest the pocket move toward it
      const near = pull * (1 - Math.abs(by - (y + h / 2)) / (h / 2));
      const bx = x + w / 2 + s * side + (pull ? pocketX * 0.28 * near * s * -1 : 0);
      const r = 7.6;
      ctx.beginPath();
      ctx.arc(bx, by + 1.2, r, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.42);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ellipse(ctx, bx - 2.4, by - 2.8, 2.4, 1.5, -0.5);
      ctx.fillStyle = lighten(col, 0.6);
      ctx.fill();
    }
  }
}

/** Water shoving at a gate that will not sit in the wall. */
export function drawPush(ctx, c, x, y, u) {
  for (let i = 0; i < 3; i++) {
    const a = Math.sin((u * 3 - i * 0.5) * Math.PI);
    if (a <= 0) continue;
    const px = x - 34 - i * 26;
    ctx.save();
    ctx.globalAlpha *= a * 0.9;
    ctx.strokeStyle = c.s1;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const dy of [-13, 0, 13]) {
      ctx.beginPath();
      ctx.moveTo(px - 11, y + dy - 9);
      ctx.lineTo(px, y + dy);
      ctx.lineTo(px - 11, y + dy + 9);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// -- The cell's inside ---------------------------------------------------------

/** The cytoplasm: a soft lump with a face, so the cell shows how it is. */
export function drawCytoplasm(ctx, c, o) {
  const { x, y, rx, ry, mood = 'ok', t = 0, alpha: a = 1 } = o;
  const col = mix(c.s4, c.bgSurface, 0.45);
  ctx.save();
  ctx.globalAlpha *= a;
  blob(ctx, x, y + 5, rx, ry, 7, 0.05, t * 0.5);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  blob(ctx, x, y, rx, ry, 7, 0.05, t * 0.5);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - rx * 0.4, y - ry * 0.45, rx * 0.3, ry * 0.13, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  drawFace(ctx, c, x, y - Math.min(rx, ry) * 0.34, Math.min(rx, ry) * 0.44, mood, t);
  ctx.restore();
}

/** mood: 'ok' | 'happy' | 'starving' */
export function drawFace(ctx, c, x, y, r, mood, t) {
  const ink = darken(mix(c.s4, c.bgDeep, 0.4), 0.5);
  const blink = Math.sin(t * 1.1) > 0.96 ? 0.15 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.42, y - r * 0.12, r * 0.2, r * 0.24 * blink);
    ctx.fillStyle = lighten(ink, 0.55);
    ctx.fill();
    ellipse(ctx, x + s * r * 0.42 + r * 0.05, y - r * 0.1, r * 0.1, r * 0.13 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'starving') ctx.arc(x, y + r * 0.85, r * 0.36, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (mood === 'happy') ctx.arc(x, y + r * 0.2, r * 0.34, 0.1 * Math.PI, 0.9 * Math.PI);
  else ctx.arc(x, y + r * 0.34, r * 0.28, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (mood === 'starving') {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.66, y + r * 0.44, r * 0.16, r * 0.09);
      ctx.fillStyle = alpha(ink, 0.25);
      ctx.fill();
    }
  }
}

/** A store of glucose as pips, eaten from the left. */
export function drawPips(ctx, c, x, y, n, left, col) {
  for (let i = 0; i < n; i++) {
    const px = x + i * 17;
    const on = i >= left;
    ctx.beginPath();
    ctx.arc(px, y + 1.5, 7, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = on ? col : mix(c.bgSurface, c.stroke, 0.4);
    ctx.fill();
    if (on) {
      blob(ctx, px, y, 3.4, 3.2, 6, 0.02, 0);
      ctx.fillStyle = darken(col, 0.4);
      ctx.fill();
    }
  }
}

/** One row of a read-out card: a ball, its name, a verdict, a count. */
export function drawRow(ctx, c, o) {
  const { x, y, w, key, text, count, col, ink } = o;
  if (key) drawBall(ctx, c, key, x + 10, y, { scale: 0.85 });
  ctx.fillStyle = ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = font(c, 800, 15);
  ctx.fillText(text, x + 24, y);
  if (count != null) {
    ctx.textAlign = 'right';
    ctx.font = font(c, 800, 18, true);
    ctx.fillText(String(count), x + w - 10, y);
  }
  if (col) {
    ctx.textAlign = 'right';
    ctx.font = font(c, 800, 14);
    ctx.fillText(o.note ?? '', x + w - 44, y + 1);
  }
}

// -- The model ------------------------------------------------------------------

/**
 * The whole apparatus: seating the gate, the balls waiting outside, the balls
 * on the move, the carrier's cycle, and what each of them did.
 *
 *   setOutside(keys)  what is waiting outside
 *   seat(belt)        try to set it in the wall
 *   startRun(dur)     watch it for a while
 *   step(d)           advance; returns 'sits' | 'squeezed' | 'delivered' | 'runEnd'
 *   busy, seated, verdict(key), pocketU, squash
 */
export class GateRig {
  constructor(o = {}) {
    this.box = o.box ?? BOX;
    this.seed = o.seed ?? 5;
    this.mode = o.mode ?? 'channel';        // 'channel' | 'carrier'
    this.belt = o.belt ?? 'oily';
    this.tube = o.tube ?? 'narrow';
    this.lining = o.lining ?? 'minus';
    this.rigid = o.rigid ?? false;           // what-if ON: the pocket never gives
    this.open = o.open ?? false;             // the toxin holds the channel open
    this.toxin = o.toxin ?? false;
    this.useCell = o.useCell ?? false;       // draw a face on the inside
    this.outside = o.outside ?? [];
    this.seatU = o.seated === false ? 0 : 1;
    this.pushU = 0;
    this.seatPh = 'idle';
    this.trav = [];
    this.inN = { na: 0, k: 0, cl: 0, glu: 0, water: 0 };
    this.passN = { na: 0, k: 0, cl: 0, glu: 0 };
    this.repN = { na: 0, k: 0, cl: 0, glu: 0 };
    this.bigN = { na: 0, k: 0, cl: 0, glu: 0 };
    this.run = null;
    this.car = { u: 0, held: null, cycles: 0, phase: null };
    this.litres = 0;
    this.store = MAX_IN;                     // the cell's glucose store, in pips
    this.clock = 0;
    this._water = 0;
    this._drainAcc = 0;
    this.pump = 0;                           // the uphill attempt, 1.4 s long
    this.cap = 0;                           // stop a species after this many (0: no cap)
    this.spawnN = { na: 0, k: 0, cl: 0, glu: 0 };
  }

  get w() { return this.mode === 'carrier' ? CARRIER_W : bodyWidth(this.effGap); }
  get effGap() { return this.open ? 30 : TUBES[this.tube].gap; }
  get seatedX() { return WALLX - this.w / 2; }
  get x() { return this.seatedX - (1 - this.seatU + this.pushU) * (this.seatedX - BENCH_X); }
  get seated() { return this.seatU >= 1 && this.pushU <= 0 && this.seatPh !== 'pushing'; }
  get busy() {
    return !!this.run || this.trav.length > 0 || this.seatPh !== 'idle'
      || (!!this.car.phase && this.car.phase !== 'locked') || this.pump > 0;
  }
  /** How many molecules got through, of any kind. */
  totalIn() { return this.inN.na + this.inN.k + this.inN.cl + this.inN.glu; }

  /** What one ball does under the gate as it stands. */
  verdict(key) {
    if (this.mode === 'carrier') return key === 'glu' ? 'pass' : 'too big';
    return passage(key, this.tube, this.lining);
  }
  /** How far the carrier's pocket has travelled: 0 outside, 1 inside. */
  get pocketU() {
    const p = this.car.phase;
    const u = this.car.u;
    if (p === 'bend') return 0.1 * u;
    if (p === 'flip') return 0.1 + 0.8 * u;
    if (p === 'open') return 0.9;
    if (p === 'back') return 0.9 * (1 - u);
    return 0;
  }
  /** How much the fit has squeezed the piece. */
  get squash() {
    const p = this.car.phase;
    const u = this.car.u;
    if (p === 'bend') return 1 - 0.16 * u;
    if (p === 'flip') return 0.84 + 0.16 * u;
    if (p === 'open') return 0.94 + 0.06 * u;
    if (p === 'back') return 1 - 0.06 * u;
    return 1;
  }

  setOutside(keys) {
    this.outside = keys.filter((k) => k !== 'water');
    this.trav = [];
  }

  /** Try to set it in the wall. Oily: it stays. Polar: water squeezes it out. */
  seat(belt) {
    this.belt = belt;
    this.seatPh = this.pushU > 0 ? 'back' : 'in';
    if (this.seatPh === 'in') this.seatU = 0;
  }

  startRun(dur = 6) {
    this.run = { t: 0, dur, acc: 0, i: 0 };
    this.passN = { na: 0, k: 0, cl: 0, glu: 0 };
    this.repN = { na: 0, k: 0, cl: 0, glu: 0 };
    this.bigN = { na: 0, k: 0, cl: 0, glu: 0 };
    this.inN = { na: 0, k: 0, cl: 0, glu: 0, water: 0 };
    this.litres = 0;
    this.store = MAX_IN;
    this.spawnN = { na: 0, k: 0, cl: 0, glu: 0 };
    this.car.cycles = 0;
    this.car.held = null;
    this.car.phase = this.mode === 'carrier' ? 'wait' : null;
  }

  /** One ball's path. A turned-away ball reaches the mouth and goes back. */
  _travX(key, u, blocked) {
    const r = SPECIES[key].r;
    const g = this.mode === 'carrier' ? 0 : this.effGap;
    const mouth = WALLX - g / 2 - r - 5;
    const far = WALLX + g / 2 + r + 5;
    const x0 = this.box.x0 + 34;
    const x1 = this.box.x1 - 44;
    if (blocked) {
      if (u < 0.55) return x0 + (mouth - x0) * (u / 0.55);
      if (u < 0.68) return mouth;
      return mouth - (mouth - x0 - 30) * ((u - 0.68) / 0.32);
    }
    if (u < 0.44) return x0 + (mouth - x0) * (u / 0.44);
    if (u < 0.62) return mouth + (far - mouth) * ((u - 0.44) / 0.18);
    return far + (x1 - far) * ((u - 0.62) / 0.38);
  }

  step(d) {
    this.clock += d;
    let ev = null;

    // -- seating: in, or water squeezes it back out
    const P = this.seatPh;
    if (P === 'in') {
      this.seatU = Math.min(1, this.seatU + d / 0.7);
      if (this.seatU >= 1) {
        if (this.belt === 'polar') this.seatPh = 'pushing';
        else { this.seatPh = 'idle'; ev = 'sits'; }
      }
    } else if (P === 'back') {
      this.pushU = Math.max(0, this.pushU - d / 0.6);
      if (this.pushU <= 0) this.seatPh = this.belt === 'polar' ? 'pushing' : 'idle';
      if (this.seatPh === 'idle') ev = 'sits';
    } else if (P === 'pushing') {
      this.pushU = Math.min(1, this.pushU + d / 0.9);
      if (this.pushU >= 1) { this.seatPh = 'idle'; ev = 'squeezed'; }
    }

    // -- the carrier: bind, the fit bends it, it flips, the ball falls out
    const car = this.car;
    if (car.phase) {
      if (this.rigid) {
        // the rigid lock: the pocket closes on the glucose and never gives
        if (car.phase !== 'locked') { car.phase = 'locked'; car.held = 'glu'; }
        if (this.run) {
          this._drainAcc += d;
          if (this._drainAcc > 0.75) {
            this._drainAcc = 0;
            if (this.store > 0) this.store -= 1;
          }
        }
      } else {
        const span = car.phase === 'wait' ? 0.5 : car.phase === 'bind' ? 0.35
          : car.phase === 'bend' ? 0.5 : car.phase === 'flip' ? 0.8
            : car.phase === 'open' ? 0.4 : 0.7;
        car.u += d / span;
        if (car.u >= 1) {
          car.u = 0;
          if (car.phase === 'wait') {
            const can = this.outside.includes('glu') && this.inN.glu < MAX_IN;
            if (can) { car.phase = 'bind'; car.cycles++; }
          } else if (car.phase === 'bind') car.phase = 'bend';
          else if (car.phase === 'bend') car.phase = 'flip';
          else if (car.phase === 'flip') car.phase = 'open';
          else if (car.phase === 'open') {
            car.phase = 'back';
            car.held = null;
            this.trav.push({ key: 'glu', u: 0.6, blocked: false, y: midY() });
          } else car.phase = 'wait';
        }
        if (car.phase === 'wait' || car.phase === 'bind') {
          car.held = this.outside.includes('glu') && this.inN.glu < MAX_IN ? 'glu' : null;
        }
      }
    }

    if (this.pump > 0) this.pump = Math.max(0, this.pump - d / 1.4);

    // -- balls on the move
    for (const tr of this.trav) {
      tr.u += d / (tr.blocked ? 1.5 : 1.35);
      if (tr.u >= 1) {
        if (tr.blocked) this[tr.countKey][tr.key] += 1;
        else {
          this.inN[tr.key] += 1;
          this.passN[tr.key] += 1;
          if (tr.key === 'glu') {
            if (this.mode === 'carrier') this.store = Math.min(MAX_IN, this.store + 1);
            ev = ev ?? 'delivered';
          }
        }
        tr.dead = true;
      }
    }
    this.trav = this.trav.filter((tr) => !tr.dead);

    // -- the watch
    if (this.run) {
      const r = this.run;
      r.t += d;
      if (this.open) {
        // the gut: chloride in, then water after it by osmosis
        r.acc += d * (r.t < 1.6 ? 2.6 : 4.4);
        while (r.acc >= 1) {
          r.acc -= 1;
          this.trav.push({ key: r.t < 1.6 ? 'cl' : 'water', u: 0, blocked: false, y: LANES[r.i++ % LANES.length] });
        }
        this.litres = Math.min(3.4, (r.t / r.dur) * 3.2);
      } else if (this.mode === 'channel' && this.seated) {
        r.acc += d * rate(this.tube);
        while (r.acc >= 1 && this.outside.length) {
          r.acc -= 1;
          const key = this.outside[r.i++ % this.outside.length];
          if (this.cap && this.spawnN[key] >= this.cap) continue;
          this.spawnN[key] += 1;
          const v = this.verdict(key);
          this.trav.push({
            key, u: 0, blocked: v !== 'pass', y: LANES[r.i % LANES.length],
            countKey: v === 'repelled' ? 'repN' : v === 'too big' || v === 'no grip' ? 'bigN' : null,
          });
        }
        this._water += d * 1.2;
        while (this._water >= 1) {
          this._water -= 1;
          this.trav.push({ key: 'water', u: 0, blocked: false, y: LANES[r.i++ % LANES.length] });
        }
      }
      if (r.t >= r.dur) {
        this.run = null;
        // park the carrier at a defined rest pose. pocketU and squash both read
        // 0 and 1 for a null phase, so u is dead once the run is over - but left
        // mid-flight it kept the frame a learner sees on a resumed slide
        // different from the one they get by walking there.
        this.car.phase = null;
        this.car.u = 0;
        ev = ev ?? 'runEnd';
      }
    }
    return ev;
  }

  // -- drawing ------------------------------------------------------------------

  draw(ctx, c, t) {
    const { x0, y0, x1, y1 } = this.box;
    drawField(ctx, c, x0, y0, x1, y1);
    rr(ctx, WALL_R + 4, y0 + 4, x1 - WALL_R - 6, y1 - y0 - 8, 11);
    ctx.fillStyle = mix(c.bgSurface, c.s4, 0.07);
    ctx.fill();
    if (this.open) {
      const h = (y1 - y0 - 14) * 0.62 * Math.min(1, this.litres / 3.2);
      const top = y1 - 10 - h;
      rr(ctx, WALL_R + 5, top, x1 - WALL_R - 8, h, 8);
      ctx.fillStyle = mix(c.s1, c.bgSurface, 0.55);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(WALL_R + 12, top + 1);
      ctx.lineTo(x1 - 12, top + 1);
      ctx.strokeStyle = c.s1;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (this.useCell) {
      drawCytoplasm(ctx, c, {
        x: (WALL_R + x1) / 2 + 4, y: (y0 + y1) / 2, rx: (x1 - WALL_R) / 2 - 10, ry: (y1 - y0) / 2 - 18,
        mood: this.store <= 0 ? 'starving' : this.inN.glu > 0 ? 'happy' : 'ok', t,
      });
    }
    drawDrift(ctx, c, { x0: x0 + 4, y0: y0 + 4, x1: WALL_L - 4, y1: y1 - 4 }, 9, t, 3);
    if (!this.open) drawDrift(ctx, c, { x0: WALL_R + 4, y0: y0 + 4, x1: x1 - 4, y1: y1 - 4 }, 6, t, 8);
    drawBilayer(ctx, c, this.box);
    drawGate(ctx, c, this.x, GATE.y, {
      w: this.w, mode: this.mode, gap: this.effGap, lining: this.lining, belt: this.belt,
      u: this.pocketU, squash: this.squash, held: this.car.held, rigid: this.rigid,
      open: this.open, toxin: this.toxin, t,
    });
    drawPool(ctx, c, this.outside, x0 + 76, y1 - 60, t);
    for (const tr of this.trav) {
      const x = this._travX(tr.key, tr.u, tr.blocked);
      const bob = Math.sin((tr.u + this.seed) * 9) * 2.5;
      const fade = tr.u > 0.88 ? 1 - (tr.u - 0.88) / 0.12 : tr.u < 0.06 ? tr.u / 0.06 : 1;
      drawBall(ctx, c, tr.key, x, tr.y + bob, { alpha: fade });
      if (tr.blocked && tr.u > 0.55 && tr.u < 0.82) {
        ctx.beginPath();
        ctx.arc(x, tr.y + bob, SPECIES[tr.key].r + 7, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(c.bad, 1 - Math.abs(tr.u - 0.68) / 0.14);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    for (const key of ['na', 'k', 'cl', 'glu']) {
      const n = Math.min(6, this.inN[key]);
      for (let i = 0; i < n; i++) {
        drawBall(ctx, c, key, x1 - 46 - (i % 2) * 32, y0 + 244 + Math.floor(i / 2) * 36, { alpha: 0.9, scale: 0.8 });
      }
    }
    if (this.inN.water > 0) {
      for (let i = 0; i < Math.min(6, this.inN.water); i++) {
        drawBall(ctx, c, 'water', x1 - 48 - (i % 3) * 20, y0 + 44 + Math.floor(i / 3) * 38 + Math.sin(t * 1.6 + i) * 3, { alpha: 0.7 });
      }
    }
  }
}
