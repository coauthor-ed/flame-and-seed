/**
 * ThiefKit - the model and the drawings behind the three WhoIsTheThief scenes of
 * L03-03-04 ("Thieves and givers"). One lesson, three scenes, one kit:
 *
 *   - REACTIONS: the five reactions the observe slide lists, each with every
 *     element's oxidation number before and after, so a scene can hide the
 *     scores and let the learner find the one that went up and the one that
 *     went down. The vignette is a small drawing of the same reaction.
 *   - TILE / tileRowRects / drawScoreTile: the before-and-after tiles the Lens
 *     line promises, with the score plates hidden until they are computed.
 *   - ApplePanel: the cut apple's magnified face, oxygen arriving, vitamin C
 *     (nimbu) giving its electrons first, and the browning that follows.
 *   - drawLadder: the metal ladder of III.1, now a list of reductants.
 *   - drawThief / drawGiver: oxidant and reductant atom characters with an
 *     electron actually moving between them.
 *   - SealedPair: the diya and the seed, both sealed in one jar, for the
 *     no-oxidant what-if.
 *
 * Numbers are the scene's own and are listed in the generation log. The diya
 * fuel is drawn as a long-chain oil, C16H34, whose carbon averages -2, which is
 * the "low score" the next slide (s06) talks about. Not a scene: no class export.
 */
import {
  W, H, alpha, mix, lighten, darken, font, rr, ellipse, blob, pill, popAt,
  sparkle, drawWall, drawShelf, drawCard, drawFlame, mulberry32, outBack,
} from '../shared/StoryKit.js';
import {
  ATOMS, atomR, drawAtomCharCol, drawMiniTable, tileRect, knotTarget, scoreText,
} from '../shared/TugKit.js';
import { drawDiya } from '../L01-03-01/FlameKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';

const TAU = Math.PI * 2;

/** Elements the shared Tug table does not carry, with a name and a palette key. */
export const EXTRA_EL = {
  Fe: { name: 'iron', col8: 's6', en: 1.83 },
  Cu: { name: 'copper', col8: 's8', en: 1.90 },
  Zn: { name: 'zinc', col8: 's7', en: 1.65 },
};

/** Pauling pull score, for the three elements the shared table does not carry. */
export function elPull(sym) {
  return ATOMS[sym]?.en ?? EXTRA_EL[sym]?.en ?? 0;
}

export function elName(sym) {
  return ATOMS[sym]?.name ?? EXTRA_EL[sym]?.name ?? String(sym).toLowerCase();
}

export function elCol(c, sym) {
  const k = ATOMS[sym]?.col8 ?? EXTRA_EL[sym]?.col8;
  if (!k || k === 'h') return mix(c.labelMuted, c.glass, 0.35);
  if (k === 'c') return mix(c.waste, c.labelMuted, 0.2);
  if (k === 'n') return c.labelMuted;
  return c[k] ?? c.s4;
}

/** A filled disc with a check cut into it. */
export function tickDot(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y);
  ctx.lineTo(x - r * 0.1, y + r * 0.38);
  ctx.lineTo(x + r * 0.5, y - r * 0.36);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2, r * 0.3);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// -- The five reactions (numbers are the scene's own) -------------------------------

/**
 * rows are [symbol, before, after], in the order a learner reads them. taker is
 * the row whose score went DOWN (it took electrons); giver is the row whose score
 * went UP (it gave them). The rest are unchanged spectators.
 */
export const REACTIONS = [
  {
    id: 'iron', name: 'iron nail in copper sulphate', short: 'iron + Cu',
    eq: 'Fe + CuSO4 \u2192 FeSO4 + Cu', vig: 'jar',
    taker: 'Cu', giver: 'Fe',
    rows: [['Fe', 0, 2], ['Cu', 2, 0], ['S', 6, 6], ['O', -2, -2]],
  },
  {
    id: 'zinc', name: 'zinc in acid', short: 'zinc + H',
    eq: 'Zn + 2HCl \u2192 ZnCl2 + H2', vig: 'acid',
    taker: 'H', giver: 'Zn',
    rows: [['Zn', 0, 2], ['H', 1, 0], ['Cl', -1, -1]],
  },
  {
    id: 'gas', name: 'hydrogen and chlorine', short: 'H2 + Cl2',
    eq: 'H2 + Cl2 \u2192 2HCl', vig: 'gas',
    taker: 'Cl', giver: 'H',
    rows: [['H', 0, 1], ['Cl', 0, -1]],
  },
  {
    id: 'mg', name: 'magnesium in carbon dioxide', short: 'Mg + CO2',
    eq: '2Mg + CO2 \u2192 2MgO + C', vig: 'mgco2',
    taker: 'C', giver: 'Mg',
    rows: [['Mg', 0, 2], ['C', 4, 0], ['O', -2, -2]],
  },
  {
    id: 'fuel', name: "the diya's fuel in air", short: 'fuel + O2',
    eq: 'C16H34 + O2 \u2192 CO2 + H2O', vig: 'diya',
    taker: 'O', giver: 'C',
    rows: [['C', -2, 4], ['H', 1, 1], ['O', 0, -2]],
  },
];
export const rxById = (id) => REACTIONS.find((r) => r.id === id);

// -- The before-and-after tiles -------------------------------------------------------

export const TILE = { w: 246, h: 240, dy: 19, vig: 72, row0: 118, rowH: 28, rowPitch: 30 };

/** Hit rects for a tile's element rows, in design coordinates. */
export function tileRowRects(rx, x, y) {
  return rx.rows.map((_, i) => ({ x: x + 8, y: y + TILE.row0 + i * TILE.rowPitch, w: TILE.w - 16, h: TILE.rowH }));
}

/** A number plate. Shown false draws a "?" instead. */
function scorePlate(ctx, c, x, y, w, h, text, shown, tint, strong, pop) {
  pill(ctx, c, shown ? text : '?', x + w - 38, y + h / 2, {
    bg: tint,
    ink: !shown ? c.labelMuted : strong ? c.bgDeep : c.label,
    size: 15, align: 'right', ...(pop ?? {}),
  });
}

/**
 * One before-and-after tile. o: {
 *   after   is this the AFTER tile
 *   shown   are the scores computed yet
 *   t       seconds since the scores were revealed (drives the row pop)
 *   marks   { sym: 'thief' | 'giver' } marks already placed
 *   hot     symbol of the row being aimed at
 * }
 */
export function drawScoreTile(ctx, c, rx, x, y, o = {}) {
  const { after, shown, marks = {}, hot = null } = o;
  const t = o.t ?? 0;
  drawCard(ctx, c, x, y, TILE.w, TILE.h);
  pill(ctx, c, after ? 'after' : 'before', x + TILE.w / 2, y + TILE.dy, { bg: after ? c.s5 : c.labelMuted, size: 14 });
  drawVignette(ctx, c, rx, x + TILE.w / 2, y + TILE.vig, 1.0, after, o.clock ?? 0);
  tileRowRects(rx, x, y).forEach((r, i) => {
    const [sym, b, a] = rx.rows[i];
    const v = after ? a : b;
    const mark = marks[sym] ?? null;
    const pop = shown ? popAt(t, 0.12 + i * 0.1) : null;
    const cy = r.y + r.h / 2;
    if (mark) {
      rr(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fillStyle = mix(c.bgSurface, mark === 'thief' ? c.bad : c.good, 0.32);
      ctx.fill();
    } else if (hot === sym && o.aiming) {
      rr(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.18);
      ctx.fill();
    }
    pill(ctx, c, elName(sym), r.x + 6, cy, {
      bg: elCol(c, sym), size: 14, align: 'left', alpha: pop ? pop.alpha : 1,
    });
    scorePlate(ctx, c, r.x + r.w - 10, r.y, 38, r.h, scoreText(v), shown,
      mark ? (mark === 'thief' ? c.bad : c.good) : (shown ? c.raised : mix(c.raised, c.bgDeep, 0.35)),
      !!mark, pop);
  });
}

// -- The vignettes: one small drawing per reaction, before and after -------------------

/** A glass of liquid, w x h, with a flat liquid surface. */
function glassOf(ctx, c, cx, cy, w, h, liqCol, fill = 1) {
  const x = cx - w / 2, y = cy - h / 2;
  rr(ctx, x, y + 4, w, h, 9);
  ctx.fillStyle = darken(c.glass, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.22);
  ctx.fill();
  const lh = (h - 12) * fill;
  const ly = y + h - 5 - lh;
  rr(ctx, x + 5, ly, w - 10, lh, 5);
  ctx.fillStyle = liqCol;
  ctx.fill();
  ellipse(ctx, cx, ly, (w - 10) / 2, 4);
  ctx.fillStyle = lighten(liqCol, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 7, y + 8);
  ctx.lineTo(x + 7, y + h - 10);
  ctx.strokeStyle = alpha(c.glass, 0.75);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** A straight-sided gas jar with a lid and a gas tint. */
function gasJar(ctx, c, cx, cy, w, h, tint, o = {}) {
  const x = cx - w / 2, y = cy - h / 2;
  rr(ctx, x, y + 4, w, h, 10);
  ctx.fillStyle = darken(c.glass, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.2);
  ctx.fill();
  rr(ctx, x + 6, y + 10, w - 12, h - 20, 8);
  ctx.fillStyle = tint;
  ctx.fill();
  ellipse(ctx, cx, y + 10, (w - 12) / 2, 5);
  ctx.fillStyle = lighten(tint, 0.4);
  ctx.fill();
  if (o.lid !== false) {
    rr(ctx, x - 5, y - 12, w + 10, 14, 6);
    ctx.fillStyle = darken(c.waste, 0.25);
    ctx.fill();
    rr(ctx, x - 5, y - 15, w + 10, 14, 6);
    ctx.fillStyle = mix(c.waste, c.wood, 0.3);
    ctx.fill();
  }
}

function bubble(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = lighten(c.glass, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, TAU);
  ctx.fillStyle = c.label;
  ctx.fill();
}

/** A nail: a grey shaft with a head; coated = copper plated. */
function nail(ctx, c, x, y, len, coated) {
  const col = coated ? c.s8 : mix(c.labelMuted, c.waste, 0.35);
  rr(ctx, x - len / 2, y - 4, len, 8, 4);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  rr(ctx, x - len / 2, y - 6, len, 8, 4);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x + len / 2 - 10, y - 9, 10, 14, 4);
  ctx.fillStyle = darken(col, 0.2);
  ctx.fill();
  rr(ctx, x + len / 2 - 10, y - 11, 10, 14, 4);
  ctx.fillStyle = col;
  ctx.fill();
}

/** A round gas bulb on a neck, tied at the bottom. */
function bulb(ctx, c, cx, cy, r, col, ph) {
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy + r * 0.5);
  ctx.quadraticCurveTo(cx - 5, cy + r + 14, cx, cy + r + 16);
  ctx.quadraticCurveTo(cx + 5, cy + r + 14, cx + 5, cy + r * 0.5);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy + 3, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, cx - r * 0.34, cy - r * 0.36, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy + r + 12);
  ctx.lineTo(cx + 5, cy + r + 12);
  ctx.lineTo(cx, cy + r + 20);
  ctx.closePath();
  ctx.fillStyle = c.warning;
  ctx.fill();
  void ph;
}

const VIGNETTES = {
  /** Iron nail in copper sulphate: blue solution, nail gains a copper coat. */
  jar(ctx, c, cx, cy, s, after, t) {
    glassOf(ctx, c, cx, cy + 8, 118 * s, 78 * s, after ? mix(c.s3, c.bgSurface, 0.5) : c.s1, 0.8);
    nail(ctx, c, cx - 4, cy + 4, 74 * s, after);
    if (after) {
      for (let i = 0; i < 5; i++) {
        const a = t * 0.9 + i * 1.7;
        blob(ctx, cx - 30 + Math.cos(a) * 16, cy + 22 + Math.sin(a * 1.3) * 8, 5 * s, 3.4 * s, 6, 0.2, a);
        ctx.fillStyle = c.s8;
        ctx.fill();
      }
    }
  },
  /** Zinc in acid: a clear acid, a zinc strip, then bubbles and a thinner strip. */
  acid(ctx, c, cx, cy, s, after, t) {
    glassOf(ctx, c, cx, cy + 8, 118 * s, 78 * s, mix(c.glass, c.bgSurface, 0.35), 0.78);
    const w = (after ? 40 : 66) * s;
    rr(ctx, cx - w / 2 - 5, cy - 4, w, 9, 4);
    ctx.fillStyle = darken(elCol(c, 'Zn'), 0.3);
    ctx.fill();
    rr(ctx, cx - w / 2 - 5, cy - 6, w, 9, 4);
    ctx.fillStyle = elCol(c, 'Zn');
    ctx.fill();
    if (after) {
      for (let i = 0; i < 7; i++) {
        const u = ((t * 0.55 + i / 7) % 1);
        bubble(ctx, c, cx - 32 + i * 11, cy + 30 - u * 34, 3 + (1 - u) * 2.5);
      }
    }
  },
  /** Hydrogen and chlorine: two bulbs meet and become one colourless bulb. */
  gas(ctx, c, cx, cy, s, after, t) {
    if (after) {
      bulb(ctx, c, cx, cy + 2, 34 * s, mix(c.glass, c.bgSurface, 0.3));
      for (let i = 0; i < 6; i++) {
        const a = t * 1.3 + i * 1.05;
        sparkle(ctx, cx + Math.cos(a) * 22 * s, cy + Math.sin(a) * 16 * s, 4, lighten(c.label, 0.4));
      }
    } else {
      bulb(ctx, c, cx - 46 * s, cy + 4, 28 * s, mix(c.glass, c.bgSurface, 0.34));
      bulb(ctx, c, cx + 44 * s, cy - 2, 30 * s, mix(c.s3, c.bgSurface, 0.45));
    }
  },
  /** Magnesium in carbon dioxide: white powder and a carbon speck. */
  mgco2(ctx, c, cx, cy, s, after, t) {
    gasJar(ctx, c, cx, cy + 6, 120 * s, 80 * s,
      after ? mix(c.glass, c.bgSurface, 0.28) : mix(c.s3, c.bgSurface, 0.55), { lid: false });
    if (after) {
      blob(ctx, cx, cy + 26, 30 * s, 9 * s, 7, 0.16, t * 0.5);
      ctx.fillStyle = lighten(c.label, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 34, cy + 20, 7 * s, 0, TAU);
      ctx.fillStyle = c.waste;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 32, cy + 17, 2.6 * s, 0, TAU);
      ctx.fillStyle = lighten(c.waste, 0.5);
      ctx.fill();
    } else {
      rr(ctx, cx - 40, cy + 18, 80 * s, 7, 3.5);
      ctx.fillStyle = darken(c.labelMuted, 0.2);
      ctx.fill();
      rr(ctx, cx - 40, cy + 16, 80 * s, 7, 3.5);
      ctx.fillStyle = c.labelMuted;
      ctx.fill();
    }
  },
  /** Magnesium in copper sulphate: a bright ribbon dipping into the blue. */
  displace(ctx, c, cx, cy, s, after, t) {
    glassOf(ctx, c, cx, cy + 12, 150 * s, 100 * s,
      after ? mix(c.glass, c.bgSurface, 0.3) : c.s1, 0.76);
    const w = 13 * s, h = 74 * s, top = cy - 44 * s;
    rr(ctx, cx - w / 2, top + 4, w, h, 5 * s);
    ctx.fillStyle = darken(c.labelMuted, 0.3);
    ctx.fill();
    rr(ctx, cx - w / 2, top, w, h, 5 * s);
    ctx.fillStyle = mix(c.label, c.labelMuted, 0.3);
    ctx.fill();
    if (after) {
      for (let i = 0; i < 4; i++) {
        blob(ctx, cx + Math.sin(t * 0.8 + i * 1.7) * 2, top + h - 16 * s - i * 9 * s, 7 * s, 4.5 * s, 6, 0.25, t + i);
        ctx.fillStyle = c.s8;
        ctx.fill();
      }
    }
  },
  /** The diya's fuel in air: the diya, then alight. */
  diya(ctx, c, cx, cy, s, after, t) {
    const k = s * 1.35;
    drawDiya(ctx, c, cx, cy + 26 * k, t, { scale: k });
    if (after) {
      drawFlame(ctx, c, cx, cy + 12 * k, 0.78 * k, t);
      for (let i = 0; i < 4; i++) {
        const u = ((t * 0.5 + i / 4) % 1);
        ctx.globalAlpha = 1 - u;
        sparkle(ctx, cx + Math.sin(i * 2.1) * 16 * k, cy - 8 * k - u * 30 * k, 4, c.warning);
        ctx.globalAlpha = 1;
      }
    }
  },
};

export function drawVignette(ctx, c, rx, cx, cy, s, after, t) {
  (VIGNETTES[rx.vig] ?? VIGNETTES.jar)(ctx, c, cx, cy, s, after, t);
}

// -- The metal ladder (III.1, now a list of reductants) -------------------------------

export const LADDER = [
  { sym: 'Mg', label: 'gives most easily' },
  { sym: 'Zn', label: 'next' },
  { sym: 'Fe', label: 'then' },
  { sym: 'Cu', label: 'hardest' },
];

/** The ladder as four rungs, top = most generous. Returns each rung's y. */
export function drawLadder(ctx, c, x, y, w, t, o = {}) {
  const pitch = 48;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 6);
  ctx.lineTo(x + 8, y + LADDER.length * pitch - 6);
  ctx.strokeStyle = darken(c.wood, 0.2);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  LADDER.forEach((r, i) => {
    const ry = y + 20 + i * pitch;
    const col = elCol(c, r.sym);
    const hot = o.hot === i;
    if (hot) {
      rr(ctx, x + 16, ry - 17, w - 16, 34, 8);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.16);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x + 26, ry + 2, 15, 0, TAU);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 26, ry, 15, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, x + 13, ry - 11, 26, 22, 11);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = darken(col, 0.85);
    ctx.font = font(c, 800, 14, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.sym, x + 26, ry + 1);
    pill(ctx, c, elName(r.sym), x + 48, ry, { bg: col, size: 15, align: 'left' });
  });
  void t;
}

// -- Thieves and givers ----------------------------------------------------------------

/** An oxidant: a happy atom character with an electron falling into it. */
export function drawThief(ctx, c, sym, x, y, r, t, o = {}) {
  const col = elCol(c, sym);
  const u = o.taken ?? 1;
  const ex = x - (r + 26) * (1 - u) - r * 0.2;
  drawAtomCharCol(ctx, c, sym, x, y, r, t, { mood: u > 0.85 ? 'happy' : null, label: elName(sym) }, col);
  ctx.beginPath();
  ctx.arc(ex, y - 6 + Math.sin(t * 6) * 1.5, 6, 0, TAU);
  ctx.fillStyle = c.warning;
  ctx.fill();
  if (u > 0.5) {
    ctx.beginPath();
    ctx.arc(x, y, r + 8 + 3 * Math.sin(t * 5), 0, TAU);
    ctx.strokeStyle = alpha(c.bad, 0.5);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

/** A reductant: an atom character with an electron leaving it for the right. */
export function drawGiver(ctx, c, sym, x, y, r, t, o = {}) {
  const col = elCol(c, sym);
  const u = o.given ?? 0;
  const ex = x + r * 0.2 + (r + 40) * u;
  drawAtomCharCol(ctx, c, sym, x, y, r, t, { mood: u > 0.85 ? 'sad' : null, label: elName(sym) }, col);
  ctx.beginPath();
  ctx.arc(ex, y - 6 + Math.sin(t * 6) * 1.5, 6, 0, TAU);
  ctx.fillStyle = c.warning;
  ctx.fill();
  if (u > 0.15) {
    ctx.beginPath();
    ctx.moveTo(x + r * 0.4, y - 26);
    ctx.lineTo(x + r * 0.4 + 26 * u, y - 26);
    ctx.strokeStyle = alpha(c.warning, 0.7);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** The score a pair of atoms changes by: [{ sym, from, to }], giver first. */
export const PAIRS = [
  { id: 'O_Na', taker: 'O', giver: 'Na', t0: 0, t1: -2, g0: 0, g1: 1 },
  { id: 'Cl_H', taker: 'Cl', giver: 'H', t0: 0, t1: -1, g0: 0, g1: 1 },
  { id: 'Cu_Fe', taker: 'Cu', giver: 'Fe', t0: 2, t1: 0, g0: 0, g1: 2 },
  { id: 'O_C', taker: 'O', giver: 'C', t0: 0, t1: -2, g0: -2, g1: 4 },
];
export const PAIR_IDS = PAIRS.map((p) => p.id);
export const pairById = (id) => PAIRS.find((p) => p.id === id) ?? PAIRS[0];

// -- The apple -------------------------------------------------------------------------

/** The scene's own numbers. 1 s here is 1 min on the clock. */
export const APPLE = {
  VC_APPLE: 1.0,        // units of vitamin C in the apple's own flesh
  VC_NIMBU: 3.0,        // added by one squeeze of nimbu
  VC_DRAIN: 0.5,        // units per second
  BROWN_RATE: 1 / 4,    // browning per second once nothing is left to give
  WATCH_S: 12,          // the panel stops being busy after this
};

export class ApplePanel {
  constructor(seed = 11) {
    this._rnd = mulberry32(seed);
    this.motes = Array.from({ length: 15 }, () => ({
      a: this._rnd() * TAU, r: 0.24 + this._rnd() * 0.7, s: 0.1 + this._rnd() * 0.24, ph: this._rnd() * TAU,
    }));
    this.reset();
  }

  reset() {
    this.nimbu = false;
    this.wedges = [];
    this.peakPlain = 0;
    this.peakNimbu = 0;
    this.found = false;
    this.cut();
  }

  get vcUnits() { return APPLE.VC_APPLE + (this.nimbu ? APPLE.VC_NIMBU : 0); }

  /** A fresh cut face. The old ones keep browning: they are still exposed. */
  cut() {
    this.wedges.unshift({ t: 0, brown: 0, vc: this.vcUnits, nimbu: this.nimbu, tc: null });
    if (this.wedges.length > 2) this.wedges.pop();
  }

  squeeze() {
    this.nimbu = true;
    for (const w of this.wedges) w.vc += APPLE.VC_NIMBU;
  }

  step(d) {
    for (const w of this.wedges) {
      if (w.t >= APPLE.WATCH_S) continue;
      w.t += d;
      if (w.vc > 0) {
        w.vc = Math.max(0, w.vc - APPLE.VC_DRAIN * d);
        if (w.vc === 0 && w.tc == null) w.tc = w.t;
      } else w.brown = Math.min(1, w.brown + APPLE.BROWN_RATE * d);
      if (w.nimbu) this.peakNimbu = Math.max(this.peakNimbu, w.brown);
      else this.peakPlain = Math.max(this.peakPlain, w.brown);
    }
    // The find: a plain face browned, and the nimbu face is still pale past
    // the point where the plain one turned.
    const w0 = this.wedges[0];
    if (!this.found && this.peakPlain >= 0.4 && w0 && w0.nimbu && w0.t > 6 && w0.brown < 0.15) this.found = true;
  }

  /** The learner has seen both halves of the nimbu result. */
  get discovered() { return this.found; }
  get busy() { return this.wedges.some((w) => w.t < APPLE.WATCH_S); }
  get head() { return this.wedges[0] ?? { t: 0, brown: 0, vc: this.vcUnits, nimbu: false }; }
}

/** Flesh colour at a browning fraction. Opaque, so text on it stays readable. */
export function fleshCol(c, brown) {
  const pale = lighten(mix(c.broth, c.bgSurface, 0.28), 0.5);
  return mix(pale, mix(c.waste, c.s8, 0.35), Math.min(1, brown));
}

/** A round apple, cut: (x, y) is the centre, r the body radius. */
export function drawApple(ctx, c, x, y, r, brown, t) {
  const skin = mix(c.s6, c.waste, 0.22);
  ctx.beginPath();
  ctx.arc(x, y + 5, r, 0, TAU);
  ctx.fillStyle = darken(skin, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();
  ellipse(ctx, x - r * 0.36, y - r * 0.4, r * 0.3, r * 0.18, -0.55);
  ctx.fillStyle = lighten(skin, 0.5);
  ctx.fill();
  // Stem and leaf.
  ctx.beginPath();
  ctx.moveTo(x - 3, y - r + 2);
  ctx.quadraticCurveTo(x + 2, y - r - 16, x + 8, y - r - 20);
  ctx.strokeStyle = darken(c.waste, 0.3);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  blob(ctx, x + 20, y - r - 12, 15, 7, 6, 0.2, t * 0.6);
  ctx.fillStyle = c.s3;
  ctx.fill();
  // The cut: a wedge notch showing the flesh.
  const a0 = -0.5, a1 = 0.62;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, r - 6, a0, a1);
  ctx.closePath();
  ctx.fillStyle = fleshCol(c, brown);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, r - 6, a0, a1);
  ctx.strokeStyle = darken(fleshCol(c, brown), 0.18);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = a0 + 0.16 + i * 0.24;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (r - 24), y + Math.sin(a) * (r - 24), 3, 0, TAU);
    ctx.fillStyle = darken(c.waste, 0.25);
    ctx.fill();
  }
  void t;
}

/** A cut slice lying face up, flat side up: colour from its browning. */
export function drawWedge(ctx, c, x, y, s, brown) {
  const col = fleshCol(c, brown);
  const skin = mix(c.s6, c.waste, 0.22);
  const r = 30 * s, ty = y + 14 * s;
  ctx.beginPath();
  ctx.moveTo(x - r, ty + 3);
  ctx.arc(x, ty, r, Math.PI, 0, false);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.save();
  ctx.translate(0, -3);
  ctx.beginPath();
  ctx.moveTo(x - r, ty);
  ctx.arc(x, ty, r, Math.PI, 0, false);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.lineWidth = 4 * s;
  ctx.strokeStyle = skin;
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x - r, ty);
  ctx.lineTo(x + r, ty);
  ctx.strokeStyle = darken(col, 0.22);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  for (let i = 0; i < 2; i++) {
    ellipse(ctx, x - 9 * s + i * 18 * s, ty - 9 * s, 3.4 * s, 5 * s, i ? 0.3 : -0.3);
    ctx.fillStyle = darken(c.waste, 0.4);
    ctx.fill();
  }
}

/** A magnifier: a filled rim (not a stroke) and a filled handle. */
export function drawMagnifier(ctx, c, x, y, r, drawInner) {
  ctx.save();
  ctx.translate(x + r * 0.98, y + r * 0.98);
  ctx.rotate(Math.PI / 4);
  rr(ctx, -r * 0.05, -7, r * 0.8, 14, 7);
  ctx.fillStyle = darken(c.wood, 0.45);
  ctx.fill();
  rr(ctx, -r * 0.05, -10, r * 0.8, 14, 7);
  ctx.fillStyle = mix(c.wood, c.waste, 0.4);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y + 5, r + 9, 0, TAU);
  ctx.fillStyle = darken(c.wood, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r + 9, 0, TAU);
  ctx.fillStyle = mix(c.wood, c.waste, 0.2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.clip();
  drawInner();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.strokeStyle = darken(c.wood, 0.55);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r + 7, 3.7, 4.7);
  ctx.strokeStyle = lighten(c.wood, 0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** The magnified cut face: apple motes, oxygen from the air, vitamin C, pigment. */
export function drawCutFace(ctx, c, panel, x, y, r, t) {
  const w = panel.head;
  const rnd = mulberry32(5);
  // Flesh, browning from the outside in.
  ctx.fillStyle = fleshCol(c, w.brown * 0.55);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.beginPath();
  ctx.arc(x, y, r * (1 - w.brown * 0.5), 0, TAU);
  ctx.fillStyle = fleshCol(c, w.brown);
  ctx.fill();
  // The apple's own molecules: their own colours, never the brown.
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU + 0.4;
    const rr0 = r * (0.22 + ((i * 0.37) % 1) * 0.66);
    const px = x + Math.cos(a) * rr0, py = y + Math.sin(a) * rr0;
    const s = 5 + (i % 3);
    blob(ctx, px, py, s, s * 0.8, 6, 0.2, t * 0.7 + i);
    ctx.fillStyle = i % 3 === 0 ? mix(c.broth, c.bgSurface, 0.45)
      : i % 3 === 1 ? mix(c.glass, c.bgSurface, 0.32) : mix(c.waste, c.bgSurface, 0.28);
    ctx.fill();
  }
  // Oxygen drifting in from the air, toward the giving molecule.
  for (let i = 0; i < 8; i++) {
    const a = -1.9 + i * 0.34;
    const u = ((t * 0.35 + i / 8) % 1);
    const px = x + Math.cos(a) * r * (1.12 - u * 0.35);
    const py = y + Math.sin(a) * r * (1.12 - u * 0.35);
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, TAU);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - 2, py - 2, 2.2, 0, TAU);
    ctx.fillStyle = lighten(c.s1, 0.5);
    ctx.fill();
  }
  // Vitamin C: the thing that gives its electrons to the oxygen first.
  const nVc = Math.max(0, Math.round(w.vc));
  for (let i = 0; i < nVc; i++) {
    const a = 0.6 + i * 0.55 + t * 0.4;
    const px = x + Math.cos(a) * r * 0.5, py = y + Math.sin(a) * r * 0.5;
    ctx.beginPath();
    ctx.arc(px, py, 11, 0, TAU);
    ctx.fillStyle = darken(c.s3, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py - 1, 11, 0, TAU);
    ctx.fillStyle = c.s3;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - 4, py - 5, 3, 0, TAU);
    ctx.fillStyle = lighten(c.s3, 0.55);
    ctx.fill();
  }
  // Brown pigment, only where it has actually formed.
  const nPig = Math.round(w.brown * 5);
  for (let i = 0; i < nPig; i++) {
    const px = x + (rnd() - 0.5) * r * 1.3, py = y + (rnd() - 0.5) * r * 1.3;
    blob(ctx, px, py, 9, 7, 6, 0.24, t + i);
    ctx.fillStyle = mix(c.waste, c.s8, 0.35);
    ctx.fill();
  }
}

/** The browning bar and the vitamin C dots under the magnified face. */
export function drawAppleGauges(ctx, c, panel, cx, y, w) {
  const h = panel.head;
  const bx = cx - w / 2;
  const LBL = 104;
  pill(ctx, c, 'browning', bx, y, { bg: c.labelMuted, size: 14, align: 'left' });
  rr(ctx, bx + LBL, y - 8, w - LBL, 16, 8);
  ctx.fillStyle = c.raised;
  ctx.fill();
  const fw = (w - LBL - 4) * h.brown;
  if (fw > 2) {
    rr(ctx, bx + LBL + 2, y - 6, fw, 12, 6);
    ctx.fillStyle = mix(c.waste, c.s8, 0.35);
    ctx.fill();
  }
  const vy = y + 32;
  pill(ctx, c, 'vitamin C', bx, vy, { bg: c.labelMuted, size: 14, align: 'left' });
  const total = 4;
  for (let i = 0; i < total; i++) {
    const px = bx + LBL + 10 + i * 19;
    const on = i < Math.round(h.vc);
    ctx.beginPath();
    ctx.arc(px, vy, on ? 7 : 5, 0, TAU);
    ctx.fillStyle = on ? c.s3 : mix(c.raised, c.bgDeep, 0.2);
    ctx.fill();
  }
}

/** The apple stage's layout, in the 680 x 520 design space. */
export const APPLE_LAYOUT = {
  apple: { x: 140, y: 208, r: 78 },
  mag: { x: 452, y: 190, r: 92 },
  shelf: 330,
  wedgeY: 316, wedgeS: 1.15, wedgeX0: 262, wedgePitch: 124, wedgeChip: 372,
  faceChip: 286, gaugeX: 556, gaugeW: 196, gaugeY: 400,
  noteY: 476,
};

/**
 * The whole cut-apple stage: the apple with its notch, the magnified face, the
 * slices on the shelf and the two gauges. o: { top, topRight, foot }
 */
export function drawAppleStage(ctx, c, panel, t, o = {}) {
  const A = APPLE_LAYOUT;
  const w = panel.head;
  pill(ctx, c, o.top ?? 'the apple, cut', 14, 20, { bg: c.s5, size: 15, align: 'left' });
  pill(ctx, c, o.topRight ?? '1 s here is 1 min', 666, 20, { bg: c.raised, ink: c.label, size: 15, align: 'right' });
  drawShelf(ctx, c, 4, 676, A.shelf);

  drawApple(ctx, c, A.apple.x, A.apple.y, A.apple.r, w.brown, t);
  pill(ctx, c, 'cut faces', A.wedgeX0, A.faceChip, { bg: c.labelMuted, size: 14 });

  drawMagnifier(ctx, c, A.mag.x, A.mag.y, A.mag.r,
    () => drawCutFace(ctx, c, panel, A.mag.x, A.mag.y, A.mag.r, t));
  pill(ctx, c, '1000\u00d7 bigger', A.mag.x, 62, { bg: c.glass, size: 14 });

  for (let i = 0; i < 5; i++) {
    const u = (t * 0.28 + i / 5) % 1;
    ctx.beginPath();
    ctx.arc(266 + u * 76, 148 + Math.sin(i * 1.9) * 22 - u * 14, 6, 0, TAU);
    ctx.fillStyle = c.s1;
    ctx.fill();
  }
  pill(ctx, c, 'oxygen', 285, 200, { bg: c.s1, size: 14 });

  panel.wedges.forEach((wg, i) => {
    const x = A.wedgeX0 + (panel.wedges.length - 1 - i) * A.wedgePitch;
    drawWedge(ctx, c, x, A.wedgeY, A.wedgeS, wg.brown);
    pill(ctx, c, wg.nimbu ? 'with nimbu' : 'plain', x, A.wedgeChip, { bg: wg.nimbu ? c.good : c.labelMuted, size: 14 });
  });
  drawAppleGauges(ctx, c, panel, A.gaugeX, A.gaugeY, A.gaugeW);
  pill(ctx, c, w.vc > 0 ? 'vitamin C gives first' : 'nothing left to give', A.gaugeX, A.noteY, {
    bg: w.vc > 0 ? c.s3 : c.warning, size: 14,
  });
  if (o.foot) pill(ctx, c, o.foot, 338, o.footY ?? 506, { bg: o.footBg ?? c.accent, size: 15, ...(o.footPop ?? {}) });
}

// -- SealedPair: the what-if model ------------------------------------------------------

export const RUN_S = 2.8;
export const T_TOUCH = 0.8;
export const T_CATCH = 1.0;

export class SealedPair {
  constructor() { this.reset('n2'); }

  reset(world) {
    this.world = world ?? this.world ?? 'n2';
    this.t = 0;
    this.run = -1;
    this.finished = false;
    this.result = null;
  }

  /** Turn the dial: a fresh world, nothing struck yet. */
  setWorld(world) {
    if (this.world === world) return false;
    this.world = world;
    this.reset(world);
    return true;
  }

  strike() { this.run = 0; }

  /** Jump to the end of a run (the nails beat shows Kabir's result already). */
  finish() {
    this.run = -1;
    this.finished = true;
    this.t = RUN_S;
    this.result = {
      flame: this.world === 'air' ? 'burns' : 'goes out',
      seed: this.world === 'air' ? 'grows' : 'stops',
    };
  }

  /** 'end' on the frame the run finishes. */
  step(d) {
    if (this.run < 0) return null;
    this.t += d;
    if (this.t >= RUN_S) {
      this.run = -1;
      this.finished = true;
      this.result = {
        flame: this.world === 'air' ? 'burns' : 'goes out',
        seed: this.world === 'air' ? 'grows' : 'stops',
      };
      return 'end';
    }
    return null;
  }

  get busy() { return this.run >= 0; }
  get air() { return this.world === 'air'; }
  get lit() { return this.air && this.t >= T_CATCH; }
  get charred() { return !this.air && this.t >= T_TOUCH; }
  get matchLit() { return this.t >= T_TOUCH * 0.5 && this.t < T_CATCH + 0.15; }
  get growth() { return this.air ? Math.max(0, Math.min(1, (this.t - T_TOUCH) / (RUN_S - T_TOUCH))) : 0; }
  /** How much the wick has blackened, 0..1. */
  get char() { return !this.air ? Math.max(0, Math.min(1, (this.t - T_TOUCH) / 0.5)) : 0; }
}

/** A sealed gas jar with a gas tint, a lid, and drifting dots inside. */
export function drawSealedJar(ctx, c, cx, cy, w, h, air, t, o = {}) {
  const tint = air ? mix(c.glass, c.bgSurface, 0.2) : mix(c.s5, c.bgSurface, 0.62);
  gasJar(ctx, c, cx, cy, w, h, tint);
  const dots = air ? 9 : 7;
  for (let i = 0; i < dots; i++) {
    const u = (t * 0.12 + i / dots) % 1;
    const px = cx - w / 2 + 12 + ((i * 37) % (w - 24));
    const py = cy + h / 2 - 10 - u * (h - 26);
    ctx.beginPath();
    ctx.arc(px, py, air ? 5 : 3.6, 0, TAU);
    ctx.fillStyle = air ? c.s1 : mix(c.labelMuted, c.bgDeep, 0.25);
    ctx.fill();
  }
  if (o.inside) o.inside(cx, cy, w, h);
}

/** The electron strip: dots leaving a giver and reaching a taker, or piling up. */
export function drawElectronStrip(ctx, c, x, y, w, h, air, t) {
  rr(ctx, x, y + 4, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.5);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  const x0 = x + 150, x1 = x + w - 150;
  for (let i = 0; i < 6; i++) {
    const u = (t * 0.42 + i / 6) % 1;
    const px = air ? x0 + u * (x1 - x0) : x0 + (1 - Math.exp(-3 * u)) * 40;
    ctx.beginPath();
    ctx.arc(px, y + h / 2 + Math.sin(i * 1.7) * 5, 6, 0, TAU);
    ctx.fillStyle = c.warning;
    ctx.fill();
    if (air) {
      ctx.beginPath();
      ctx.moveTo(x0 - 16, y + h / 2);
      ctx.lineTo(x1 + 16, y + h / 2);
      ctx.strokeStyle = alpha(c.warning, 0.4);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (!air) {
    const cx = x + 232, cy = y + h / 2;
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy - 11);
    ctx.lineTo(cx + 11, cy + 11);
    ctx.moveTo(cx + 11, cy - 11);
    ctx.lineTo(cx - 11, cy + 11);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

export { drawWall, drawShelf, drawDiya, drawSeed, popAt, outBack, W, H, scoreText };
