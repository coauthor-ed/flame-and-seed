/**
 * ShelfSorterKit - the shared model and look for L01-05-04 (metals, non-metals
 * and the in-betweens). One kit, three scenes:
 *
 *   ShelfSorterScene         the observe bench: twelve samples, three tests, three
 *                            places on Ajji's table
 *   ShelfSorterScene-sorted  the explain replay: the same table, sorted group by
 *                            group, then the close-up and the pull
 *   ShelfSorterScene-looks   the what-if: Kabir's shiny rule, stamped on, broken
 *
 * Everything lives here: the twelve samples and what each one does, the twelve
 * little drawn sample characters, the three test benches (a press, a scratch
 * stylus, a wired LED with charge in the wires), the table with its three
 * regions and the stone staircase between them, and the Sorter model that owns
 * the run. No scene class: the scenes subclass StoryScene directly.
 *
 * Colours are the closed palette only: every sample colour is a theme key or a
 * mix/lighten/darken of one. Elements are named in words, never by symbol, until
 * the explain scene's atom close-up, which reuses the shared Bohr atom.
 */
import {
  W, H, rr, stadium, ellipse, blob, sparkle, pill, font, mix, alpha, darken, lighten,
  mulberry32, outBack, drawCard, drawShelf, leader,
} from '../shared/StoryKit.js';
import { drawShells } from '../shared/TugKit.js';

// -- The three tests and the three places -------------------------------------

export const TESTS = ['bend', 'shine', 'wire'];
export const TEST_CHIP = { bend: 'bend', shine: 'shine', wire: 'wire' };
export const ZONES = ['left', 'steps', 'right'];
/** The slide names the places, not the classes: "the table's left, its right, or the staircase". */
export const ZONE_CHIP = { left: 'left', steps: 'staircase', right: 'right' };

// -- The twelve samples -------------------------------------------------------
//
// The order is the slide's own list (s02). bend: what the press does. shine:
// whether a scratch leaves a bright streak. wire: how hard the LED lights,
// 0..1, as a fraction of full brightness. Every number here is the scene's own.

const S = (name, kind, cls, col, bend, shine, wire, note) => ({ name, kind, cls, col, bend, shine, wire, note });

export const SAMPLES = [
  S('copper', 'coil', 'left', (c) => c.flame, 'bends', true, 1.00),
  S('iron', 'bar', 'left', (c) => mix(c.waste, c.labelMuted, 0.3), 'bends', true, 0.92),
  S('aluminium', 'foil', 'left', (c) => c.glass, 'bends', true, 0.88),
  S('magnesium', 'ribbon', 'left', (c) => lighten(c.glass, 0.32), 'bends', true, 0.80),
  S('sulphur', 'lump', 'right', (c) => c.warning, 'crumbles', false, 0),
  S('charcoal', 'chunk', 'right', (c) => mix(c.waste, c.bgDeep, 0.5), 'crumbles', false, 0.06,
    'the one non-metal that carries a little'),
  S('iodine', 'crystal', 'right', (c) => c.s5, 'crumbles', true, 0),
  S('silicon', 'shard', 'steps', (c) => mix(c.labelMuted, c.accent, 0.28), 'shatters', true, 0.03,
    'carries more when it is warm'),
  S('argon', 'glass', 'right', (c) => c.water, 'a gas', false, 0),
  S('sodium', 'jar', 'left', (c) => mix(c.glass, c.raised, 0.3), 'bends', true, 0.75),
  S('boron', 'powder', 'steps', (c) => mix(c.waste, c.meat, 0.35), 'crumbles', true, 0.02),
  S('tin', 'ingot', 'left', (c) => darken(c.glass, 0.32), 'bends', true, 0.85),
];

export const byName = (n) => SAMPLES.findIndex((s) => s.name === n);
export const ZONE_OF = (s) => s.cls;
export const isMetal = (s) => s.cls === 'left';
export const isMetalloid = (s) => s.cls === 'steps';
/**
 * What the shine test can report. A gas is neither shiny nor dull: it has no
 * surface for the stylus to scratch, so there is no streak either way. shiny
 * and dull are the two words the calling scene already uses.
 */
export function shineWord(s, shiny, dull) {
  if (s.bend === 'a gas') return 'no surface';
  return s.shine ? shiny : dull;
}
/** Counts per zone, for the running tally. */
export function zoneCounts() {
  const out = { left: 0, steps: 0, right: 0 };
  for (const s of SAMPLES) out[s.cls]++;
  return out;
}

// -- The table ----------------------------------------------------------------
//
// Two sizes of the same table: TABLE for the observe bench, TABLE_BIG for the
// explain replay. slotFor() gives the standing place of the i-th tile of n in a
// region, so a scene never hard-codes a tile position.

export const TABLE = {
  plank: 420, labelY: 320, tile: 32,
  left: { x0: 22, x1: 246, top: 368 },
  steps: { x0: 256, x1: 424 },
  right: { x0: 434, x1: 658, top: 368 },
  stepTops: [376, 392, 408],
  slots: {
    left: { x0: 28, pitch: 36, y: 350 },
    right: { x0: 470, pitch: 40, y: 350 },
    steps: [{ x: 284, y: 358 }, { x: 340, y: 374 }],
  },
  boardH: 52,
};

export const TABLE_BIG = {
  plank: 190, labelY: 72, tile: 36,
  left: { x0: 16, x1: 246, top: 130 },
  steps: { x0: 256, x1: 424 },
  right: { x0: 434, x1: 658, top: 130 },
  stepTops: [146, 162, 178],
  slots: {
    left: { x0: 22, pitch: 37, y: 110 },
    right: { x0: 462, pitch: 44, y: 110 },
    steps: [{ x: 284, y: 126 }, { x: 340, y: 142 }],
  },
  boardH: 40,
};

export function slotFor(T, zone, i) {
  if (zone === 'steps') return T.slots.steps[Math.min(i, T.slots.steps.length - 1)];
  const s = T.slots[zone];
  return { x: s.x0 + i * s.pitch, y: s.y };
}

export function zoneHit(p, T) {
  if (p.y < T.labelY - 16 || p.y > T.plank + 14) return null;
  for (const z of ZONES) {
    const r = T[z];
    if (p.x >= r.x0 && p.x <= r.x1) return z;
  }
  return null;
}

// -- The observe bench's layout ----------------------------------------------

export const LAY = {
  prog: { x: 14, y: 8, w: 168, h: 44 },
  hintX: 340, hintY: 29,
  tallyX: 664, tallyY: 29,
  bench: { x: 16, y: 58, w: 314, h: 230 },
  sample: { x: 170, y: 190, r: 66 },
  nameY: 78,
  card: { x: 342, y: 58, w: 322, h: 74, pitch: 82 },
  cardTitleX: 354, cardTitleY: 20,
  slot: { x0: 440, x1: 652, dy: 44, h: 32 },
  strip: { x0: 28, y0: 444, s: 44, pitch: 52 },
};

export function cardY(i) { return LAY.card.y + i * LAY.card.pitch; }
export function stripX(i) { return LAY.strip.x0 + i * LAY.strip.pitch; }

// -- The wire bench -----------------------------------------------------------
// The battery and the LED live in the third test card; two wires run left across
// the bench to the sample, so the circuit is one loop the learner can follow.

export const RIG = {
  battery: { x: 430, y: 244, w: 30, h: 22 },
  led: { x: 492, y: 244 },
  wireA: [[120, 218], [120, 258], [430, 258]],
  wireB: [[220, 218], [220, 280], [492, 280], [492, 266]],
};

function polyLen(pts) {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return d;
}

function polyPoint(pts, u) {
  const total = polyLen(pts);
  let want = Math.max(0, Math.min(1, u)) * total;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (want <= d || i === pts.length - 1) {
      const k = d ? want / d : 0;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
    }
    want -= d;
  }
  return pts[0];
}

// -- Faces --------------------------------------------------------------------
// Same grammar as drawMicrobe: a light eye with a dark pupil, a mood mouth, so
// the samples read as characters in every size.

function face(ctx, c, col, x, y, r, mood) {
  const er = Math.max(1.5, r * 0.17);
  const squint = mood === 'ouch' || mood === 'worried';
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.28, ey = y - r * 0.04;
    if (squint) {
      ctx.beginPath();
      ctx.strokeStyle = darken(col, 0.78);
      ctx.lineWidth = Math.max(1.4, r * 0.1);
      ctx.lineCap = 'round';
      ctx.moveTo(ex - er, ey - er * 0.9);
      ctx.lineTo(ex + er, ey + er * 0.5);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, ey, er, er * 1.2);
      ctx.fillStyle = lighten(col, 0.92);
      ctx.fill();
      ellipse(ctx, ex + er * 0.28, ey + er * 0.2, er * 0.55, er * 0.6);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.strokeStyle = darken(col, 0.78);
  ctx.lineWidth = Math.max(1.4, r * 0.09);
  ctx.lineCap = 'round';
  if (mood === 'ouch') ctx.arc(x, y + r * 0.46, r * 0.2, Math.PI * 1.12, Math.PI * 1.88);
  else if (mood === 'worried') ctx.arc(x, y + r * 0.5, r * 0.18, Math.PI * 1.1, Math.PI * 1.9);
  else if (mood === 'sleepy') ctx.arc(x, y + r * 0.36, r * 0.16, Math.PI * 0.1, Math.PI * 0.9);
  else ctx.arc(x, y + r * 0.2, r * 0.24, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}

function glint(ctx, c, col, x, y, r) {
  ellipse(ctx, x - r * 0.34, y - r * 0.42, r * 0.26, r * 0.14, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
}

// -- The twelve sample drawings ----------------------------------------------
// Each is drawn inside a box of about +/- r, with one darker cushion shade below
// and one lighter highlight, and a face. o.bend 0..1 deforms a bendable thing,
// o.broke 0..1 breaks a brittle one, o.shine 0..1 lays on the scratch streak.

function metalGrey(c) { return mix(c.labelMuted, c.bgDeep, 0.3); }

const ART = {
  // a coil of copper wire: three loops that squash as it is bent
  coil(ctx, c, col, x, y, r, o) {
    const amp = r * (0.42 + 0.5 * o.bend);
    const loops = 3.4;
    const path = (dy, w, colr) => {
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const px = x - r * 0.9 + r * 1.8 * u;
        const py = y + Math.sin(u * Math.PI * loops) * amp * (1 - 0.3 * o.bend) + dy;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.strokeStyle = colr;
      ctx.stroke();
    };
    path(4, r * 0.34, darken(col, 0.42));
    path(0, r * 0.3, col);
    path(-r * 0.06, r * 0.09, lighten(col, 0.55));
    return { fx: 0, fy: -r * 0.05, fr: r * 0.8 };
  },
  // a flat iron bar: it takes a deep smooth bend
  bar(ctx, c, col, x, y, r, o) {
    const w = r * 0.5;
    const path = (dy, wid, colr) => {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.88, y + dy);
      ctx.quadraticCurveTo(x, y + r * 1.5 * o.bend + dy, x + r * 0.88, y + dy);
      ctx.lineWidth = wid;
      ctx.lineCap = 'round';
      ctx.strokeStyle = colr;
      ctx.stroke();
    };
    path(4, w + 5, darken(col, 0.42));
    path(0, w, col);
    path(-w * 0.28, w * 0.24, lighten(col, 0.55));
    return { fx: 0, fy: -r * 0.1, fr: r * 0.8 };
  },
  // a ribbon of magnesium: thinner, and it folds sharp
  ribbon(ctx, c, col, x, y, r, o) {
    const w = r * 0.36;
    const path = (dy, wid, colr) => {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.9, y + dy);
      ctx.quadraticCurveTo(x - r * 0.1, y + r * 1.35 * o.bend + dy, x + r * 0.9, y + r * 0.35 * o.bend + dy);
      ctx.lineWidth = wid;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = colr;
      ctx.stroke();
    };
    path(4, w + 5, darken(col, 0.42));
    path(0, w, col);
    path(-w * 0.24, w * 0.2, lighten(col, 0.6));
    return { fx: 0, fy: -r * 0.1, fr: r * 0.78 };
  },
  // a crumpled ball of aluminium foil: it dents and creases
  foil(ctx, c, col, x, y, r, o) {
    const rr0 = r * 0.82 * (1 - 0.16 * o.bend);
    blob(ctx, x, y + 4, rr0, rr0 * 0.94, 7, 0.16, 1.1);
    ctx.fillStyle = darken(col, 0.42);
    ctx.fill();
    blob(ctx, x, y, rr0, rr0 * 0.94, 7, 0.16, 1.1);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.strokeStyle = darken(col, 0.22);
    ctx.lineWidth = Math.max(1.4, r * 0.07);
    for (let i = 0; i < 4; i++) {
      const a = -2.4 + i * 0.75;
      ctx.moveTo(x + Math.cos(a) * rr0 * 0.2, y + Math.sin(a) * rr0 * 0.2);
      ctx.lineTo(x + Math.cos(a + 0.5) * rr0 * 0.85, y + Math.sin(a + 0.5) * rr0 * 0.85);
    }
    ctx.stroke();
    glint(ctx, c, col, x, y, rr0);
    return { fx: 0, fy: -rr0 * 0.1, fr: rr0 * 0.9 };
  },
  // a tin ingot: a trapezoid that dents on top
  ingot(ctx, c, col, x, y, r, o) {
    const d = o.bend * r * 0.34;
    const p = (dy, colr) => {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.88, y + r * 0.46 + dy);
      ctx.lineTo(x + r * 0.88, y + r * 0.46 + dy);
      ctx.lineTo(x + r * 0.58, y - r * 0.3 + dy + d * 0.4);
      ctx.quadraticCurveTo(x, y - r * 0.5 + dy + d, x - r * 0.58, y - r * 0.3 + dy + d * 0.4);
      ctx.closePath();
      ctx.fillStyle = colr;
      ctx.fill();
    };
    p(5, darken(col, 0.42));
    p(0, col);
    p(0, darken(col, 0.12));
    glint(ctx, c, col, x, y - r * 0.1, r * 0.8);
    return { fx: 0, fy: -r * 0.02, fr: r * 0.8 };
  },
  // sodium under oil: a soft silvery blob in a little jar
  jar(ctx, c, col, x, y, r, o) {
    const w = r * 1.0, h = r * 1.5;
    rr(ctx, x - w / 2, y - h / 2 + 4, w, h, r * 0.24);
    ctx.fillStyle = darken(c.glass, 0.45);
    ctx.fill();
    rr(ctx, x - w / 2, y - h / 2, w, h, r * 0.24);
    ctx.fillStyle = alpha(c.glass, 0.28);
    ctx.fill();
    rr(ctx, x - w / 2 + 3, y - h * 0.2, w - 6, h * 0.7 - 3, r * 0.18);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.22);
    ctx.fill();
    const br = r * 0.36 * (1 + 0.22 * o.bend);
    blob(ctx, x, y + h * 0.2 + 4, br, br * 0.72, 6, 0.14, 2.2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    blob(ctx, x, y + h * 0.2, br, br * 0.72, 6, 0.14, 2.2);
    ctx.fillStyle = col;
    ctx.fill();
    glint(ctx, c, col, x, y + h * 0.2, br);
    ctx.beginPath();
    ctx.strokeStyle = c.glass;
    ctx.lineWidth = 3;
    rr(ctx, x - w / 2, y - h / 2, w, h, r * 0.24);
    ctx.stroke();
    return { fx: 0, fy: y + h * 0.2, fr: br * 0.95 };
  },
  // a lump of sulphur: it crumbles away
  lump(ctx, c, col, x, y, r, o) {
    const rr0 = r * 0.8 * (1 - 0.4 * o.broke);
    blob(ctx, x, y + 4, rr0, rr0 * 0.9, 7, 0.18, 0.4);
    ctx.fillStyle = darken(col, 0.42);
    ctx.fill();
    blob(ctx, x, y, rr0, rr0 * 0.9, 7, 0.18, 0.4);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.strokeStyle = lighten(col, 0.35);
    ctx.lineWidth = Math.max(1.4, r * 0.06);
    for (let i = 0; i < 3; i++) {
      const a = -2.2 + i * 0.7;
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * rr0 * 0.7, y + Math.sin(a) * rr0 * 0.7);
    }
    ctx.stroke();
    glint(ctx, c, col, x, y, rr0);
    return { fx: 0, fy: -rr0 * 0.1, fr: rr0 * 0.9 };
  },
  // a chunk of charcoal: dull, and it crumbles
  chunk(ctx, c, col, x, y, r, o) {
    const rr0 = r * 0.8 * (1 - 0.4 * o.broke);
    blob(ctx, x, y + 4, rr0, rr0 * 0.9, 7, 0.1, 2.6);
    ctx.fillStyle = darken(col, 0.5);
    ctx.fill();
    blob(ctx, x, y, rr0, rr0 * 0.9, 7, 0.1, 2.6);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.strokeStyle = lighten(col, 0.5);
    ctx.lineWidth = Math.max(1.3, r * 0.055);
    for (let i = 0; i < 3; i++) {
      const a = -2.5 + i * 0.8;
      ctx.moveTo(x + Math.cos(a) * rr0 * 0.15, y + Math.sin(a) * rr0 * 0.15);
      ctx.lineTo(x + Math.cos(a + 0.35) * rr0 * 0.8, y + Math.sin(a + 0.35) * rr0 * 0.8);
    }
    ctx.stroke();
    return { fx: 0, fy: -rr0 * 0.08, fr: rr0 * 0.9 };
  },
  // iodine crystals: dark, and they shine the whole time
  crystal(ctx, c, col, x, y, r, o) {
    const sh = 1 - 0.45 * o.broke;
    const bits = [[-0.42, 0.18, 0.46], [0.3, 0.3, 0.36], [-0.05, -0.34, 0.4], [0.4, -0.22, 0.26]];
    for (const [bx, by, bs] of bits) {
      const px = x + bx * r, py = y + by * r, s2 = bs * r * sh;
      const dia = (dy, colr) => {
        ctx.beginPath();
        ctx.moveTo(px, py - s2 + dy);
        ctx.lineTo(px + s2 * 0.8, py + dy);
        ctx.lineTo(px, py + s2 + dy);
        ctx.lineTo(px - s2 * 0.8, py + dy);
        ctx.closePath();
        ctx.fillStyle = colr;
        ctx.fill();
      };
      dia(4, darken(col, 0.45));
      dia(0, col);
      ctx.beginPath();
      ctx.moveTo(px, py - s2);
      ctx.lineTo(px + s2 * 0.8, py);
      ctx.lineTo(px, py);
      ctx.closePath();
      ctx.fillStyle = lighten(col, 0.5);
      ctx.fill();
    }
    return { fx: 0, fy: -r * 0.05, fr: r * 0.72 };
  },
  // a lump of silicon: it snaps clean in two
  shard(ctx, c, col, x, y, r, o) {
    const sp = o.broke * r * 0.26;
    const poly = (dx, dy, sc, colr) => {
      ctx.beginPath();
      ctx.moveTo(x + dx - r * 0.82 * sc, y + dy + r * 0.5 * sc);
      ctx.lineTo(x + dx - r * 0.3 * sc, y + dy - r * 0.5 * sc);
      ctx.lineTo(x + dx + r * 0.5 * sc, y + dy - r * 0.32 * sc);
      ctx.lineTo(x + dx + r * 0.84 * sc, y + dy + r * 0.18 * sc);
      ctx.lineTo(x + dx + r * 0.1 * sc, y + dy + r * 0.6 * sc);
      ctx.closePath();
      ctx.fillStyle = colr;
      ctx.fill();
    };
    poly(0, 4, 1, darken(col, 0.42));
    poly(0, 0, 1, col);
    poly(-sp, -sp * 0.5, 0.62, lighten(col, 0.22));
    poly(sp, sp * 0.6, 0.5, darken(col, 0.16));
    return { fx: 0, fy: -r * 0.05, fr: r * 0.75 };
  },
  // a glass of argon: a gas has nothing to bend
  glass(ctx, c, col, x, y, r, t, o) {
    const w = r * 1.05, h = r * 1.5;
    rr(ctx, x - w / 2, y - h / 2 + 4, w, h, r * 0.18);
    ctx.fillStyle = darken(c.glass, 0.5);
    ctx.fill();
    rr(ctx, x - w / 2, y - h / 2, w, h, r * 0.18);
    ctx.fillStyle = alpha(c.glass, 0.3);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const px = x - w * 0.3 + ((i * 37) % 100) / 100 * w * 0.6;
      const py = y - h * 0.36 + ((i * 53 + t * 9) % 100) / 100 * h * 0.62;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.6, r * 0.07), 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.3);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.strokeStyle = c.glass;
    ctx.lineWidth = 3;
    rr(ctx, x - w / 2, y - h / 2, w, h, r * 0.18);
    ctx.stroke();
    return { fx: 0, fy: y + h * 0.24, fr: r * 0.7 };
  },
  // boron powder in a little dish
  powder(ctx, c, col, x, y, r, o) {
    const w = r * 1.15, h = r * 0.6;
    rr(ctx, x - w / 2, y - h / 2 + 4, w, h, r * 0.26);
    ctx.fillStyle = darken(metalGrey(c), 0.4);
    ctx.fill();
    rr(ctx, x - w / 2, y - h / 2, w, h, r * 0.26);
    ctx.fillStyle = metalGrey(c);
    ctx.fill();
    const pw = r * 0.8 * (1 - 0.3 * o.broke);
    blob(ctx, x, y - r * 0.16, pw, pw * 0.42, 7, 0.14, 1.6);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    blob(ctx, x, y - r * 0.2, pw, pw * 0.42, 7, 0.14, 1.6);
    ctx.fillStyle = col;
    ctx.fill();
    glint(ctx, c, col, x, y - r * 0.24, pw);
    return { fx: 0, fy: -r * 0.3, fr: pw * 0.95 };
  },
};

/**
 * Draw one sample. o: { bend, broke, shine (0..1), mood, face, t, alpha }.
 * `t` is the clock, used only by the drifting gas.
 */
export function drawSample(ctx, c, s, x, y, r, t, o = {}) {
  const col = s.col(c);
  const art = ART[s.kind];
  if (!art) return;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const a = { bend: o.bend ?? 0, broke: o.broke ?? 0 };
  const at = art(ctx, c, col, x, y, r, a, t ?? 0);
  if (o.face !== false && at && r >= 7) face(ctx, c, col, x + at.fx, y + at.fy, at.fr, o.mood ?? 'calm');
  if ((o.shine ?? 0) > 0) {
    ctx.save();
    ctx.globalAlpha *= 0.85;
    ellipse(ctx, x - r * 0.1, y - r * 0.3, r * 0.52, r * 0.14, -0.42);
    ctx.fillStyle = lighten(col, 0.65);
    ctx.fill();
    ctx.restore();
    sparkle(ctx, x + r * 0.42, y - r * 0.46, r * 0.2, lighten(col, 0.8));
  }
  ctx.restore();
}

/** A tick or a cross in a filled disc: how a placement was judged. */
export function drawMark(ctx, c, x, y, ok, r = 11) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(ok ? c.good : c.bad, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  const k = r / 11;
  ctx.beginPath();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (ok) { ctx.moveTo(x - 5 * k, y); ctx.lineTo(x - 1.5 * k, y + 4 * k); ctx.lineTo(x + 5.5 * k, y - 4.5 * k); }
  else {
    ctx.moveTo(x - 4.5 * k, y - 4.5 * k); ctx.lineTo(x + 4.5 * k, y + 4.5 * k);
    ctx.moveTo(x + 4.5 * k, y - 4.5 * k); ctx.lineTo(x - 4.5 * k, y + 4.5 * k);
  }
  ctx.stroke();
}

/** A round test pip: dark until the test has been run, lit after. */
export function drawPip(ctx, c, x, y, r, on, col) {
  ctx.beginPath();
  ctx.arc(x, y + 1.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = on ? col : mix(c.raised, c.stroke, 0.85);
  ctx.fill();
  if (on) {
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
}

// -- A sample tile: the thing that lives on the strip and on the table --------

/**
 * o: { size, scale, tests, zone, right, selected, bend, broke, shine, mood, t }
 * In-flight tiles ride at a smaller scale than settled ones, so a pooled frame
 * from one pose can never be paired with the other.
 */
export function drawSampleTile(ctx, c, s, x, y, o = {}) {
  const size = (o.size ?? 50) * (o.scale ?? 1);
  const half = size / 2;
  const bg = o.selected ? mix(c.raised, c.accent, 0.28) : c.raised;
  rr(ctx, x - half, y - half + 4, size, size, 10);
  ctx.fillStyle = darken(bg, 0.35);
  ctx.fill();
  rr(ctx, x - half, y - half, size, size, 10);
  ctx.fillStyle = bg;
  ctx.fill();
  rr(ctx, x - half, y - half, size, size, 10);
  ctx.strokeStyle = o.selected ? c.accent : mix(c.raised, c.stroke, 0.7);
  ctx.lineWidth = o.selected ? 3 : 2;
  ctx.stroke();
  drawSample(ctx, c, s, x, y - size * 0.05, size * 0.34, o.t ?? 0, {
    bend: o.bend ?? 0, broke: o.broke ?? 0, shine: o.shine ?? 0,
    mood: o.mood ?? 'calm', face: size >= 38,
  });
  if (o.tests) {
    for (let k = 0; k < 3; k++) {
      drawPip(ctx, c, x - size * 0.24 + k * size * 0.24, y + half - size * 0.16, size * 0.075, o.tests[TESTS[k]] != null,
        TESTS[k] === 'wire' ? c.warning : c.s1);
    }
  }
  if (o.zone) drawMark(ctx, c, x + half - 6, y - half + 5, o.right, 8);
}

// -- The bench top inside the bench card: a muted plank, not a bright shelf -----

export function drawBenchTop(ctx, c, x0, x1, y) {
  const wood = mix(c.bgSurface, c.wood, 0.2);
  rr(ctx, x0, y + 4, x1 - x0, 12, 6);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fill();
  rr(ctx, x0, y, x1 - x0, 12, 6);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.beginPath();
  ctx.strokeStyle = lighten(wood, 0.3);
  ctx.lineWidth = 2.5;
  ctx.moveTo(x0 + 8, y + 2.5);
  ctx.lineTo(x1 - 8, y + 2.5);
  ctx.stroke();
}

// -- The three test benches ---------------------------------------------------

/**
 * The press, in two halves so the sample can be drawn between them: the frame
 * goes down first, then the sample, then the jaws shut on it. k 0..1 is how far
 * they have closed. (x, y) is the middle of the sample.
 */
export function drawPressFrame(ctx, c, x, y) {
  const g = metalGrey(c);
  const bar = (bx, by, bw, bh) => {
    rr(ctx, bx, by + 4, bw, bh, 5);
    ctx.fillStyle = darken(g, 0.4);
    ctx.fill();
    rr(ctx, bx, by, bw, bh, 5);
    ctx.fillStyle = g;
    ctx.fill();
  };
  bar(x - 96, y - 78, 192, 14);
  bar(x - 96, y + 74, 192, 13);
  bar(x - 96, y - 78, 14, 152);
  bar(x + 82, y - 78, 14, 152);
  rr(ctx, x - 90, y - 75, 180, 4, 2);
  ctx.fillStyle = lighten(g, 0.35);
  ctx.fill();
}

export function drawPressJaws(ctx, c, x, y, k) {
  const g = metalGrey(c);
  const jaw = (jx) => {
    rr(ctx, jx, y - 12, 18, 32, 5);
    ctx.fillStyle = darken(g, 0.4);
    ctx.fill();
    rr(ctx, jx, y - 16, 18, 32, 5);
    ctx.fillStyle = g;
    ctx.fill();
    rr(ctx, jx + 3, y - 13, 4, 26, 2);
    ctx.fillStyle = lighten(g, 0.4);
    ctx.fill();
  };
  jaw(x - 74 + k * 13);
  jaw(x + 56 - k * 13);
}

/**
 * The scratch tip: a holder above the sample, a needle down to it, and the
 * bright streak the needle has left. k 0..1 is how far across it has dragged.
 * (x, y) is the middle of the sample.
 */
export function drawStylus(ctx, c, x, y, k, col) {
  const g = metalGrey(c);
  const tx = x - 32 + 64 * k;
  const ty = y - 46;
  rr(ctx, x - 18, y - 100, 36, 22, 5);
  ctx.fillStyle = darken(g, 0.4);
  ctx.fill();
  rr(ctx, x - 18, y - 104, 36, 22, 5);
  ctx.fillStyle = g;
  ctx.fill();
  rr(ctx, x - 13, y - 101, 26, 4, 2);
  ctx.fillStyle = lighten(g, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - 82);
  ctx.lineTo(tx, ty);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = lighten(g, 0.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tx, ty - 8);
  ctx.lineTo(tx - 4, ty + 3);
  ctx.lineTo(tx + 4, ty + 3);
  ctx.closePath();
  ctx.fillStyle = lighten(g, 0.35);
  ctx.fill();
  if (k > 0.04 && col) {
    ctx.beginPath();
    ctx.strokeStyle = mix(c.bgSurface, col, 0.6);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.moveTo(x - 36, ty + 8);
    ctx.lineTo(x - 36 + 72 * k, ty + 8);
    ctx.stroke();
  }
}

/** The LED, drawn the way TugKit's circuit draws it so the two lessons match. */
export function drawLed(ctx, c, x, y, lit, t) {
  if (lit > 0) {
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.3 * lit);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, 13, Math.PI, 0);
  ctx.lineTo(x + 13, y + 12);
  ctx.lineTo(x - 13, y + 12);
  ctx.closePath();
  ctx.fillStyle = lit > 0 ? c.warning : mix(c.raised, c.labelMuted, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.strokeStyle = darken(c.bgDeep, 0.2);
  ctx.lineWidth = 2.5;
  ctx.moveTo(x - 8, y + 12);
  ctx.lineTo(x - 8, y + 20);
  ctx.moveTo(x + 8, y + 12);
  ctx.lineTo(x + 8, y + 20);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 20);
  ctx.lineTo(x + 12, y + 20);
  ctx.lineWidth = 4;
  ctx.strokeStyle = lit > 0 ? mix(c.warning, c.bgDeep, 0.3) : mix(c.raised, c.labelMuted, 0.3);
  ctx.stroke();
}

/**
 * The whole wire bench: a battery, an LED, and two wires that run left to the
 * sample. lit 0..1 sets the LED; k 0..1 runs the charge along the wires.
 */
export function drawWireRig(ctx, c, x0, y0, lit, k, col) {
  const b = RIG.battery;
  rr(ctx, b.x, b.y + 4, b.w, b.h, 5);
  ctx.fillStyle = darken(c.s8, 0.4);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 5);
  ctx.fillStyle = c.s8;
  ctx.fill();
  rr(ctx, b.x + 4, b.y + 4, 6, b.h - 8, 2);
  ctx.fillStyle = lighten(c.s8, 0.4);
  ctx.fill();
  for (const w of [RIG.wireA, RIG.wireB]) {
    ctx.beginPath();
    ctx.moveTo(w[0][0], w[0][1]);
    for (const p of w.slice(1)) ctx.lineTo(p[0], p[1]);
    ctx.strokeStyle = darken(c.labelMuted, 0.4);
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  for (const p of [RIG.wireA[0], RIG.wireB[0]]) {
    ctx.beginPath();
    ctx.arc(p[0], p[1], 6, 0, Math.PI * 2);
    ctx.fillStyle = metalGrey(c);
    ctx.fill();
  }
  if (k > 0) {
    for (let i = 0; i < 7; i++) {
      const u = ((i / 7 + k * 1.4) % 1);
      const a = polyPoint(RIG.wireA, 1 - u);
      const b2 = polyPoint(RIG.wireB, u);
      for (const p of [a, b2]) {
        ctx.beginPath();
        ctx.arc(p[0], p[1], 4, 0, Math.PI * 2);
        ctx.fillStyle = c.s1;
        ctx.fill();
      }
    }
    const n = Math.round(2 + 5 * lit);
    for (let i = 0; i < n; i++) {
      const u = (i / n + k * 1.1) % 1;
      ctx.beginPath();
      ctx.arc(x0 - 34 + 68 * u, y0 + 8 * Math.sin(i * 2.1), 4.5, 0, Math.PI * 2);
      ctx.fillStyle = c.accent;
      ctx.fill();
    }
  }
  drawLed(ctx, c, RIG.led.x, RIG.led.y, lit, 0);
}

/**
 * A test card: the heading, and the result slot the answer lands in. The slot
 * keeps the same footprint before and after, so nothing jumps when a test runs.
 */
export function drawTestCard(ctx, c, i, title, o = {}) {
  const y = cardY(i);
  const sl = LAY.slot;
  drawCard(ctx, c, LAY.card.x, y, LAY.card.w, LAY.card.h);
  pill(ctx, c, title, LAY.cardTitleX, y + LAY.cardTitleY, { bg: o.hot ? c.accent : c.labelMuted, size: 14, align: 'left' });
  if (!o.result) {
    ctx.save();
    ctx.setLineDash([5, 5]);
    rr(ctx, sl.x0, y + sl.dy - sl.h / 2, sl.x1 - sl.x0, sl.h, 9);
    ctx.strokeStyle = alpha(c.stroke, 0.95);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'not yet', (sl.x0 + sl.x1) / 2, y + sl.dy, { bg: c.labelMuted, size: 14 });
  }
}

// -- The table ----------------------------------------------------------------

/**
 * Ajji's table: a plank, a mat on the left, a mat on the right and three stone
 * steps descending between them. o: { labels (bool), lit (zone id or null) }.
 */
export function drawTable(ctx, c, T, o = {}) {
  const plankY = T.plank;
  for (const z of ['left', 'right']) {
    const r = T[z];
    const w = r.x1 - r.x0, h = T.boardH;
    rr(ctx, r.x0, r.top + 5, w, h, 9);
    ctx.fillStyle = darken(c.wood, 0.62);
    ctx.fill();
    rr(ctx, r.x0, r.top, w, h, 9);
    ctx.fillStyle = o.lit === z ? mix(c.bgSurface, c.accent, 0.24) : mix(c.bgSurface, c.accent, 0.12);
    ctx.fill();
  }
  // three stone steps, descending left to right, as on the wall chart
  for (let i = 0; i < 3; i++) {
    const x0 = T.steps.x0 + i * 56;
    const top = T.stepTops[i];
    rr(ctx, x0, top + 5, 58, plankY - top, 4);
    ctx.fillStyle = darken(c.waste, 0.5);
    ctx.fill();
    rr(ctx, x0, top, 58, plankY - top, 4);
    ctx.fillStyle = o.lit === 'steps' && i < 2 ? mix(c.raised, c.waste, 0.55) : mix(c.raised, c.waste, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.strokeStyle = lighten(c.waste, 0.25);
    ctx.lineWidth = 2.5;
    ctx.moveTo(x0 + 4, top + 2.5);
    ctx.lineTo(x0 + 54, top + 2.5);
    ctx.stroke();
  }
  drawShelf(ctx, c, 14, 666, plankY);
  if (o.labels) {
    for (const z of ZONES) {
      const r = T[z];
      pill(ctx, c, ZONE_CHIP[z], (r.x0 + r.x1) / 2, T.labelY, {
        bg: o.lit === z ? c.accent : c.labelMuted, size: 14,
      });
    }
  }
}

// -- A close-up row of metal atoms with loose dots drifting between them -------
// Reuses the shared Bohr atom, so this looks like the shells lesson.

export const ATOM_ROW = ['Na', 'Mg', 'Al', 'K', 'Ca'];

export function drawAtomRow(ctx, c, y, k, t) {
  for (let i = 0; i < ATOM_ROW.length; i++) {
    drawShells(ctx, c, ATOM_ROW[i], 90 + i * 130, y, t, { r0: 15, dr: 13, outerCol: c.accent });
  }
  for (let i = 0; i < 9; i++) {
    const u = ((i / 9 + k * 0.42) % 1);
    const px = 60 + 560 * u;
    const py = y - 6 + Math.sin(i * 2.4 + t * 1.6) * 12;
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.accent, 0.85);
    ctx.fill();
  }
}

// -- Crumbs, shards and gas ---------------------------------------------------

export function makeBits(rnd, kind, x, y, col, n = 12) {
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({
      x: x + (rnd() - 0.5) * 46, y: y + (rnd() - 0.5) * 18,
      vx: (rnd() - 0.5) * 130, vy: -30 - rnd() * 90,
      r: 2.5 + rnd() * 3.5, rot: rnd() * 6.28, spin: (rnd() - 0.5) * 9,
      life: 1, kind, col,
    });
  }
  return out;
}

export function stepBits(bits, d) {
  for (const b of bits) {
    b.life -= d * (b.kind === 'gas' ? 0.8 : 1.25);
    if (b.kind === 'gas') { b.vy = -34 - b.vy * 0.1; b.vx += Math.sin(b.y * 0.05) * 10 * d; }
    else { b.vy += 320 * d; }
    b.x += b.vx * d;
    b.y += b.vy * d;
    b.rot += b.spin * d;
  }
  return bits.filter((b) => b.life > 0);
}

export function drawBits(ctx, bits) {
  for (const b of bits) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, b.life));
    const ca = Math.cos(b.rot), sa = Math.sin(b.rot);
    const pt = (lx, ly) => [b.x + lx * ca - ly * sa, b.y + lx * sa + ly * ca];
    if (b.kind === 'shard') {
      const a0 = pt(0, -b.r), a1 = pt(b.r * 0.8, b.r * 0.6), a2 = pt(-b.r * 0.8, b.r * 0.6);
      ctx.beginPath();
      ctx.moveTo(a0[0], a0[1]);
      ctx.lineTo(a1[0], a1[1]);
      ctx.lineTo(a2[0], a2[1]);
      ctx.closePath();
      ctx.fillStyle = b.col;
      ctx.fill();
    } else {
      const p0 = pt(-b.r, 0), p1 = pt(b.r, 0), p2 = pt(b.r, b.r * 0.72), p3 = pt(-b.r, b.r * 0.72);
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.quadraticCurveTo(b.x, b.y, p1[0], p1[1]);
      ctx.quadraticCurveTo(b.x, b.y + b.r * 0.72, p2[0], p2[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.closePath();
      ctx.fillStyle = b.col;
      ctx.fill();
    }
    ctx.restore();
  }
}

// -- The explain scene's record card ------------------------------------------
// A group card: the name, three property chips, and the names the learner put
// there. Everything is a label; the sentence stays in the slide.

export function drawGroupCard(ctx, c, box, title, titleBg, props, names) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  pill(ctx, c, title, box.x + box.w / 2, box.y + 34, { bg: titleBg, size: 19, display: true });
  for (let i = 0; i < 3; i++) {
    const px = box.x + 16 + i * 208;
    drawCard(ctx, c, px, box.y + 64, 200, 84);
    propIcon(ctx, c, px + 36, box.y + 106, props[i].icon, props[i].col);
    pill(ctx, c, props[i].text, px + 132, box.y + 106, { bg: props[i].col, size: 15 });
  }
  let nx = box.x + 18;
  for (const n of names) nx += pill(ctx, c, n, nx, box.y + 192, { bg: c.labelMuted, size: 14, align: 'left' }).w + 7;
}

function propIcon(ctx, c, x, y, kind, col) {
  if (kind === 'bend') {
    ctx.beginPath();
    ctx.moveTo(x - 20, y - 12);
    ctx.quadraticCurveTo(x, y + 20, x + 20, y - 12);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.strokeStyle = col;
    ctx.stroke();
  } else if (kind === 'shine') {
    ctx.beginPath();
    ctx.moveTo(x - 18, y + 8);
    ctx.lineTo(x + 18, y - 8);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.strokeStyle = col;
    ctx.stroke();
    sparkle(ctx, x + 20, y - 12, 8, col);
  } else if (kind === 'crumble') {
    for (const [dx, dy] of [[-16, -8], [0, 4], [16, -4], [-8, 14], [10, 16]]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }
  } else if (kind === 'shatter') {
    for (const [dx, dy, a] of [[-14, -8, 0.5], [12, -10, -0.4], [0, 12, 0.2]]) {
      const ca = Math.cos(a), sa = Math.sin(a);
      const pt = (lx, ly) => [x + dx + lx * ca - ly * sa, y + dy + lx * sa + ly * ca];
      const p0 = pt(0, -9), p1 = pt(7, 6), p2 = pt(-7, 6);
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    }
  } else if (kind === 'gas') {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x - 10 + i * 10, y - 6 + (i % 2) * 10, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }
  } else if (kind === 'no') {
    ctx.beginPath();
    ctx.moveTo(x - 15, y - 15);
    ctx.lineTo(x + 15, y + 15);
    ctx.moveTo(x + 15, y - 15);
    ctx.lineTo(x - 15, y + 15);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.strokeStyle = col;
    ctx.stroke();
  } else if (kind === 'dim') {
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  } else if (kind === 'bright') {
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

// -- The pull meter (explain, last beat) --------------------------------------

/** One pull card: a heading and a bar filled to the share of the pull. */
export function drawPullCard(ctx, c, box, title, frac, col, note) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  pill(ctx, c, title, box.x + box.w / 2, box.y + 26, { bg: col, size: 15 });
  const bw = box.w - 40, bx = box.x + 20, by = box.y + 52;
  rr(ctx, bx, by, bw, 22, 11);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.5);
  ctx.fill();
  rr(ctx, bx, by, Math.max(24, bw * frac), 22, 11);
  ctx.fillStyle = col;
  ctx.fill();
  if (note) pill(ctx, c, note, box.x + box.w / 2, box.y + 100, { bg: c.labelMuted, size: 14 });
}

// -- The sorter model ---------------------------------------------------------
//
// Owns everything the observe bench shows: which sample is on the bench, which
// tests have been run, the three tests' animation, where each tile has been put,
// and the crumbs a brittle sample leaves. Every field here changes only when the
// learner does something or while a test is running, so the scene can park.

export const TEST_S = { bend: 0.95, shine: 0.85, wire: 1.15 };
const SETTLE_S = 0.4;
const FLY_S = 0.45;

/** The face a sample wears once all three tests are in. */
export function moodOf(s, tests) {
  if (!tests || tests.bend == null) return 'calm';
  if (s.bend === 'a gas') return 'sleepy';
  if (s.bend === 'crumbles' || s.bend === 'shatters') return 'ouch';
  if (s.wire >= 0.5) return 'happy';
  return 'worried';
}

/** What the bend test left on the bench, as a chip colour. */
export function bendCol(c, s) {
  if (s.bend === 'bends') return c.good;
  if (s.bend === 'a gas') return c.labelMuted;
  return c.warning;
}

export class Sorter {
  constructor() {
    this.reset();
  }

  reset() {
    this.sel = 0;
    this.tests = SAMPLES.map(() => ({ bend: null, shine: null, wire: null }));
    this.zone = SAMPLES.map(() => null);
    this.queue = [];
    this.phase = 'idle';
    this.pt = 0;
    this.rnd = mulberry32(7);
    this.bits = [];
    this.view = this.viewFor(0);
    this.tiles = SAMPLES.map((_, i) => ({ x: stripX(i), y: LAY.strip.y0 + LAY.strip.s / 2, tx: stripX(i), ty: LAY.strip.y0 + LAY.strip.s / 2, fly: 1 }));
    this.nudgeAt = -99;
    this.nudgeText = '';
    this.wonAt = -99;
    return this;
  }

  /** The resting look of sample i: what its tests have already proved. */
  viewFor(i) {
    const t = this.tests ? this.tests[i] : null;
    const s = SAMPLES[i];
    const brittle = s.bend === 'crumbles' || s.bend === 'shatters';
    return {
      bend: t && t.bend != null ? 1 : 0,
      broke: t && brittle ? 1 : 0,
      shine: t && t.shine != null ? (t.shine ? 1 : 0) : 0,
      lit: t && t.wire != null ? s.wire : 0,
      wireK: 0, pressK: 0, stylK: 0,
    };
  }

  get sample() { return SAMPLES[this.sel]; }
  get placedCount() { return this.zone.filter(Boolean).length; }
  get rightCount() { return this.zone.filter((z, i) => z && z === SAMPLES[i].cls).length; }
  get won() { return this.placedCount === SAMPLES.length && this.rightCount === SAMPLES.length; }
  get allTested() { return this.tests.every((t) => t.bend != null); }

  /** True while something that matters is still moving. */
  get busy() {
    return this.phase !== 'idle' || this.queue.length > 0 || this.bits.length > 0
      || this.tiles.some((t) => Math.abs(t.tx - t.x) > 0.4 || Math.abs(t.ty - t.y) > 0.4 || t.fly < 1);
  }

  /** The sample on the bench, by index. */
  select(i) {
    if (i == null || i < 0 || i >= SAMPLES.length) return;
    if (this.sel === i) return;
    this.sel = i;
    this.view = this.viewFor(i);
    this.bits = [];
    if (this.phase !== 'idle') { this.phase = 'idle'; this.queue = []; this.pt = 0; }
  }

  /** Queue the three tests on the selected sample. */
  runTests() {
    if (this.phase !== 'idle') return;
    const left = TESTS.filter((k) => this.tests[this.sel][k] == null);
    this.queue = left.length ? left : TESTS.slice();
    if (!this.queue.length) this.queue = TESTS.slice();
  }

  /** Put the selected sample on the table, or pick it back up (z = null). */
  place(z) {
    if (this.phase !== 'idle' || this.queue.length) return false;
    const i = this.sel;
    this.zone[i] = z;
    this.tiles[i].fly = 0;
    if (z == null) this.nudgeText = '';
    else this.nudgeText = z === SAMPLES[i].cls ? '' : (z === 'steps' ? 'not the steps' : 'not this end');
    this.repack();
    return true;
  }

  /** Re-stack the strip and re-aim every tile. */
  repack() {
    let k = 0;
    const used = { left: 0, steps: 0, right: 0 };
    for (let i = 0; i < SAMPLES.length; i++) {
      const t = this.tiles[i];
      const z = this.zone[i];
      if (z) {
        const p = slotFor(TABLE, z, used[z]);
        used[z]++;
        t.tx = p.x; t.ty = p.y;
      } else {
        t.tx = stripX(k++);
        t.ty = LAY.strip.y0 + LAY.strip.s / 2;
      }
    }
  }

  /** Which tile is under p, or -1. */
  hit(p) {
    let best = -1, bd = 1e9;
    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i];
      const h = (this.zone[i] ? TABLE.tile : LAY.strip.s) / 2 + 5;
      const d = Math.hypot(p.x - t.x, p.y - t.y);
      if (d < h && d < bd) { bd = d; best = i; }
    }
    return best;
  }

  step(d, c) {
    if (this.phase === 'idle' && this.queue.length) {
      this.phase = this.queue.shift();
      this.pt = 0;
    }
    // runTest() colours its bits from the palette (glass, the sample's own colour),
    // so c has to travel with it.
    if (this.phase !== 'idle') this.runTest(d, c);
    if (this.bits.length) this.bits = stepBits(this.bits, d);
    for (const t of this.tiles) {
      const kx = t.tx - t.x, ky = t.ty - t.y;
      if (Math.abs(kx) < 0.4) t.x = t.tx; else t.x += kx * Math.min(1, d * 14);
      if (Math.abs(ky) < 0.4) t.y = t.ty; else t.y += ky * Math.min(1, d * 14);
      if (t.fly < 1) t.fly = Math.min(1, t.fly + d / FLY_S);
    }
  }

  runTest(d, c) {
    const v = this.view;
    this.pt += d;
    const p = this.pt;
    const s = this.sample;
    if (this.phase === 'bend') {
      v.pressK = Math.min(1, p / (TEST_S.bend * 0.5));
      const u = Math.max(0, (p - TEST_S.bend * 0.45) / (TEST_S.bend * 0.5));
      v.bend = u;
      v.broke = (s.bend === 'crumbles' || s.bend === 'shatters') ? u : 0;
      if (s.bend === 'a gas') {
        if (!this.bits.length && u > 0.05) {
          this.rnd = mulberry32(31 + this.sel);
          this.bits = makeBits(this.rnd, 'gas', LAY.sample.x, LAY.sample.y - 20, c.glass, 10);
        }
      } else if ((s.bend === 'crumbles' || s.bend === 'shatters') && !this.bits.length && u > 0.35) {
        this.rnd = mulberry32(31 + this.sel);
        this.bits = makeBits(this.rnd, s.bend === 'shatters' ? 'shard' : 'crumb', LAY.sample.x, LAY.sample.y + 6, s.col(c), 12);
      }
      if (p >= TEST_S.bend) this.finishTest();
    } else if (this.phase === 'shine') {
      v.stylK = Math.min(1, p / (TEST_S.shine * 0.8));
      v.shine = s.shine ? Math.min(1, Math.max(0, (p - TEST_S.shine * 0.2) / (TEST_S.shine * 0.5))) : 0;
      if (p >= TEST_S.shine) this.finishTest();
    } else if (this.phase === 'wire') {
      v.wireK = Math.min(1, p / (TEST_S.wire * 0.9));
      v.lit = s.wire * Math.min(1, Math.max(0, (p - 0.28) / (TEST_S.wire * 0.5)));
      if (p >= TEST_S.wire) this.finishTest();
    } else if (this.phase === 'settle') {
      const u = Math.min(1, p / SETTLE_S);
      v.pressK = 1 - u;
      v.stylK = 1 - u;
      v.wireK = 1 - u;
      if (p >= SETTLE_S) {
        v.pressK = 0; v.stylK = 0; v.wireK = 0;
        this.phase = 'idle';
        this.pt = 0;
      }
    }
  }

  finishTest() {
    const i = this.sel;
    const s = this.sample;
    if (this.phase === 'bend') this.tests[i].bend = s.bend;
    else if (this.phase === 'shine') this.tests[i].shine = s.shine ? 1 : 0;
    else if (this.phase === 'wire') this.tests[i].wire = s.wire;
    this.bits = [];
    this.view.pressK = 0;
    this.view.stylK = 0;
    this.view.wireK = 0;
    this.phase = 'settle';
    this.pt = 0;
  }
}

// -- Re-exported for the scenes ----------------------------------------------
// One import gets a scene the whole look: the shared primitives plus this kit.

export {
  W, H, rr, stadium, ellipse, blob, sparkle, pill, popAt, font, mix, alpha, darken, lighten,
  mulberry32, outBack, drawCard, drawShelf, drawWall, drawSunbeam, drawFlame, drawMicrobe, leader,
} from '../shared/StoryKit.js';

// -- The explain scene's three groups and the replay --------------------------
//
// The order the slide names them in. idx lists SAMPLES indices; the tiles land on
// the table one after another, staggered, with outBack.

export const GROUPS = [
  {
    zone: 'left', name: 'metals', tone: 'accent',
    props: [{ icon: 'bend', text: 'bends', key: 'good' },
      { icon: 'shine', text: 'shines', key: 'good' },
      { icon: 'bright', text: 'LED bright', key: 'good' }],
    idx: [0, 1, 2, 3, 9, 11],
    names: ['copper', 'iron', 'aluminium', 'magnesium', 'sodium', 'tin'],
  },
  {
    zone: 'right', name: 'non-metals', tone: 'warning',
    props: [{ icon: 'crumble', text: 'crumbles', key: 'warning' },
      { icon: 'shine', text: 'one gleams', key: 's5' },
      { icon: 'no', text: 'no current', key: 'labelMuted' }],
    idx: [4, 5, 6, 8],
    names: ['sulphur', 'charcoal', 'iodine', 'argon'],
  },
  {
    zone: 'steps', name: 'metalloids', tone: 's5',
    props: [{ icon: 'shatter', text: 'shatters', key: 'warning' },
      { icon: 'shine', text: 'shiny', key: 'good' },
      { icon: 'dim', text: 'a little', key: 'warning' }],
    idx: [7, 10],
    names: ['silicon', 'boron'],
  },
];

export const SHARE_S = 6.5;
const STAGGER_S = 0.17;
const FLY_S_BIG = 0.5;

/**
 * Plays the sort: group g's tiles rise from below the table and land in their
 * places, staggered; every earlier group is already down. g === 3 means all
 * three groups are down and nothing is moving.
 */
export class Replay {
  constructor() { this.reset(-1); }

  reset(g) {
    this.g = g;
    this.placed = SAMPLES.map(() => false);
    this.u = SAMPLES.map(() => 0);
    this.t = 0;
    this.pos = SAMPLES.map(() => ({ x: -80, y: 110, fx: -80, fy: 110, tx: -80, ty: 110 }));
    const last = Math.min(g, GROUPS.length - 1);
    for (let gi = 0; gi <= last; gi++) {
      const fresh = gi === last && g < GROUPS.length;
      GROUPS[gi].idx.forEach((i, k) => {
        const p = slotFor(TABLE_BIG, GROUPS[gi].zone, k);
        // each region is fed from its own side, so a tile never crosses the
        // record card or the labels under the table
        const f = GROUPS[gi].zone === 'left' ? { x: -80, y: p.y }
          : GROUPS[gi].zone === 'right' ? { x: 760, y: p.y }
            : { x: p.x - 250, y: p.y };
        this.placed[i] = true;
        this.u[i] = fresh ? 0 : 1;
        this.pos[i].fx = f.x; this.pos[i].fy = f.y;
        this.pos[i].tx = p.x; this.pos[i].ty = p.y;
        this.pos[i].x = fresh ? f.x : p.x;
        this.pos[i].y = fresh ? f.y : p.y;
      });
    }
  }

  get landing() { return this.u.some((v, i) => this.placed[i] && v < 1); }
  get busy() { return this.landing; }
  get down() { return this.placed.filter(Boolean).length; }

  step(d) {
    this.t += d;
    for (let i = 0; i < SAMPLES.length; i++) {
      if (!this.placed[i] || this.u[i] >= 1) continue;
      const grp = GROUPS.find((G) => G.idx.includes(i));
      if (this.t >= grp.idx.indexOf(i) * STAGGER_S) {
        this.u[i] = Math.min(1, this.u[i] + d / FLY_S_BIG);
      }
    }
    for (let i = 0; i < SAMPLES.length; i++) {
      if (!this.placed[i] || this.u[i] >= 1) continue;
      const p = this.pos[i];
      const e = outBack(this.u[i]);
      p.x = p.fx + (p.tx - p.fx) * e;
      p.y = p.fy + (p.ty - p.fy) * e;
    }
  }
}

// -- Kabir's shiny rule (what-if) ---------------------------------------------
//
// Five samples under one lamp and one stamp. The rule reads shine and stamps
// METAL on everything that glints. Two of the five are not metals, so the stamp
// breaks twice. The scan order, the shine pause and the stamp are all the
// scene's own; every number is the model's.

export const LOOK_SAMPLES = [0, 6, 7, 4, 8];   // copper, iodine, silicon, sulphur, argon
export const SCAN_S = 1.05;
export const LOOK = {
  xs: [90, 220, 350, 480, 610],
  y: 150, r: 34,
  nameY: 200, tagY: 232,
  armY: 86, armY0: 104, armY1: 134,
  cell: { x0: 35, pitch: 130, y: 270, w: 110, h: 108 },
  bandL: { x: 16, y: 392, w: 296, h: 100 },
  bandR: { x: 324, y: 392, w: 340, h: 100 },
};

export function lookX(k) { return LOOK.xs[k]; }
export function lookCell(k) {
  const c = LOOK.cell;
  return { x: c.x0 + k * c.pitch, y: c.y, w: c.w, h: c.h, cx: c.x0 + k * c.pitch + c.w / 2 };
}

export class RuleScan {
  constructor() { this.reset(); }

  reset() {
    this.pick = null;
    this.i = 0;
    this.u = 0;
    this.going = false;
    this.stamp = LOOK_SAMPLES.map(() => null);
    this.flag = LOOK_SAMPLES.map(() => null);
    this.bits = [];
    this.brokenAt = -1;
  }

  /** Start (or restart) the scan from the first sample. */
  start() {
    this.i = 0;
    this.u = 0;
    this.going = true;
    this.bits = [];
    this.stamp = LOOK_SAMPLES.map(() => null);
    this.flag = LOOK_SAMPLES.map(() => null);
    this.brokenAt = -1;
  }

  /** Re-run the scan from one sample, for a tap on the sample itself. */
  jump(k) {
    if (!this.going) return;
    this.i = k;
    this.u = 0;
    this.bits = [];
    this.stamp = LOOK_SAMPLES.map(() => null);
    this.flag = LOOK_SAMPLES.map(() => null);
    this.brokenAt = -1;
  }

  get at() { return Math.min(this.i, LOOK_SAMPLES.length - 1); }
  get over() { return !this.going; }
  get broken() { return this.flag.filter((f) => f === 'broken').length; }
  get busy() { return this.going || this.bits.length > 0; }
  /** 0..1, how far the shine has got on the sample now under the lamp. */
  get shine() { return Math.max(0, Math.min(1, this.u / 0.45)); }
  /** 0..1, how far the stamp head has come down. */
  get press() { return Math.max(0, Math.min(1, (this.u - 0.45) / 0.25)); }

  step(d, c) {
    if (!this.going) {
      if (this.bits.length) this.bits = stepBits(this.bits, d);
      return;
    }
    this.u += d / SCAN_S;
    if (this.u >= 0.7 && this.stamp[this.i] == null) this.judge(c);
    if (this.u >= 1) {
      this.u = 0;
      this.i++;
      if (this.i >= LOOK_SAMPLES.length) this.going = false;
    }
    if (this.bits.length) this.bits = stepBits(this.bits, d);
  }

  judge(c) {
    const k = this.i;
    const s = SAMPLES[LOOK_SAMPLES[k]];
    this.stamp[k] = s.shine ? 'metal' : 'not';
    if (s.shine && s.cls !== 'left') {
      this.flag[k] = 'broken';
      if (this.brokenAt < 0) this.brokenAt = k;
      this.bits = makeBits(mulberry32(5 + k), s.bend === 'shatters' ? 'shard' : 'crumb',
        LOOK.xs[k], LOOK.y + 8, s.col(c), 12);
    } else {
      this.flag[k] = 'holds';
    }
  }
}

/** The lamp's arm and stamp head, parked at k or over the sample at k. */
export function drawStampRig(ctx, c, x, k, down) {
  const g = mix(c.labelMuted, c.bgDeep, 0.2);
  const y = LOOK.armY0 + (LOOK.armY1 - LOOK.armY0) * down;
  // the lamp on top of the carriage
  ctx.beginPath();
  ctx.moveTo(x - 30, LOOK.armY - 32);
  ctx.lineTo(x + 30, LOOK.armY - 32);
  ctx.lineTo(x + 19, LOOK.armY - 4);
  ctx.lineTo(x - 19, LOOK.armY - 4);
  ctx.closePath();
  ctx.fillStyle = darken(g, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 30, LOOK.armY - 36);
  ctx.lineTo(x + 30, LOOK.armY - 36);
  ctx.lineTo(x + 19, LOOK.armY - 8);
  ctx.lineTo(x - 19, LOOK.armY - 8);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ellipse(ctx, x, LOOK.armY - 6, 19, 6);
  ctx.fillStyle = k > 0.05 ? lighten(c.warning, 0.35) : mix(g, c.labelMuted, 0.4);
  ctx.fill();
  rr(ctx, x - 36, LOOK.armY + 4, 72, 18, 6);
  ctx.fillStyle = darken(g, 0.4);
  ctx.fill();
  rr(ctx, x - 36, LOOK.armY, 72, 18, 6);
  ctx.fillStyle = g;
  ctx.fill();
  rr(ctx, x - 28, LOOK.armY + 4, 56, 5, 2);
  ctx.fillStyle = lighten(g, 0.4);
  ctx.fill();
  rr(ctx, x - 9, LOOK.armY + 16, 18, y - LOOK.armY - 14, 4);
  ctx.fillStyle = g;
  ctx.fill();
  rr(ctx, x - 26, y, 52, 24, 6);
  ctx.fillStyle = darken(g, 0.4);
  ctx.fill();
  rr(ctx, x - 26, y - 4, 52, 24, 6);
  ctx.fillStyle = mix(g, c.accent, k * 0.4);
  ctx.fill();
  rr(ctx, x - 20, y - 1, 40, 5, 2);
  ctx.fillStyle = lighten(g, 0.4);
  ctx.fill();
}
