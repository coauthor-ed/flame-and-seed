/**
 * BloodGroupKit - L08-04-03 ("Pink flowers and blood groups"): the model and
 * every drawing behind the three BloodGroupScene presets - the Punnett square,
 * the snapdragon blooms, the red cell with its surface sugars, the enzyme
 * dosage bar, the many-gene population chart and the gene rack. No scene class
 * lives here.
 *
 * THE THREE CASES (one family, one kit, so the lesson reads as one bench).
 *
 *   snapdragon  R makes a pigment enzyme, W makes none. Dosage decides colour:
 *               RR two copies red, RW one copy pink, WW none white. RW x RW
 *               gives one red, two pink, one white.
 *   blood       A adds sugar A to the red cell surface, B adds sugar B, O adds
 *               none. AA and AO show A, BB and BO show B, OO shows none, and
 *               AB shows both, fully. That is codominance.
 *   height      N genes, two alleles each, both parents hybrid at every gene.
 *               A child draws 2N coins - one allele per gene per parent - so
 *               the number of possible heights is 2N + 1: three with one gene,
 *               seven with three, and with a hundred the sums pile into a
 *               smooth hill.
 *
 * THE HEIGHT NUMBERS. The population spread is held at SD_CM for every gene
 * count, because a single big-effect gene and a hundred small-effect ones are
 * read against the same chart: perCopy(N) = SD_CM / sqrt(N/2). So one gene
 * gives three bars 11 cm apart, three genes give seven bars 6.5 cm apart, and
 * a hundred genes give a bell 1.1 cm per copy. Nothing is drawn larger than
 * life; the difference is only how finely the same spread is chopped up.
 *
 *   BASE_CM 146      middle of the population, a 12-year-old
 *   SD_CM 8          genetic spread, the same at every gene count
 *   ENV_SD 1.6       food and illness in childhood: the not-inherited part.
 *                    It goes in as three uniform draws scaled by 1.5, so what
 *                    it actually puts on the chart is 0.75 x ENV_SD, 1.2 cm,
 *                    which is 2% of the variance against the 8 cm genetic
 *                    spread. That is small on purpose: every chart here is read
 *                    against a fixed genetic axis, and a wide environment term
 *                    would swamp the many-gene story the lessons are making. It
 *                    is small, though, and small is not the same as truthful.
 *                    Adult height runs about 80% heritable, so in life
 *                    childhood is nearer a fifth of the spread than a
 *                    fiftieth. The twins' band is a "some", never all of it.
 *   WIN_LO/HI 118/174  the chart window, the same at every gene count
 *   POP 400          people sampled for the chart
 *
 * ABO in India (phenotype shares, from the Lens line): O 35%, B 34%, A 23%,
 * AB 8%. The one row here that is not the model's own arithmetic; flag it.
 */
import {
  W, mix, alpha, lighten, darken, font, pill, rr, ellipse, popAt,
  mulberry32, outBack, drawWall, drawShelf,
} from '../shared/StoryKit.js';

const TAU = Math.PI * 2;

// -- Glyphs as escapes, so this file stays pure ASCII ----------------------------

export const TIMES = String.fromCharCode(215);     // multiplication sign
export const ARROW = String.fromCharCode(8594);    // right arrow
export const TICK = String.fromCharCode(10003);    // tick
export const CROSS = String.fromCharCode(10007);   // cross

// -- The bench -------------------------------------------------------------------

/**
 * Warm kitchen wall, plus the front edge of the bench along the bottom of the
 * frame. The plank runs the full width at the very bottom so it reads as one
 * surface the whole scene stands on, instead of two stubs poking out from
 * behind a card.
 */
export function drawBench(ctx, c, t, y = 506) {
  void t;
  drawWall(ctx, c);
  drawShelf(ctx, c, 0, W, y);
}

/** A labelled panel card, the house stand-in for a box of parts. */
export function benchCard(ctx, c, box, tint, title) {
  rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = tint ? mix(c.bgSurface, tint, 0.13) : c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.75);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (title) pill(ctx, c, title, box.x + 14, box.y + 20, { bg: c.s5, size: 14, align: 'left' });
}

// -- The genes -------------------------------------------------------------------

/** Snapdragon: R makes the pigment enzyme, W makes none. */
export const SNAP = {
  id: 'snapdragon',
  title: 'snapdragon',
  order: ['R', 'W'],
  alleles: {
    R: { name: 'R', col: 's6', makes: true, note: 'makes the enzyme' },
    W: { name: 'W', col: 'labelMuted', makes: false, note: 'makes none' },
  },
  genotypes: {
    RR: { copies: 2, pigment: 1, flower: 'red', group: 'red', col: 's6' },
    RW: { copies: 1, pigment: 0.5, flower: 'pink', group: 'pink', col: 's4' },
    WW: { copies: 0, pigment: 0, flower: 'white', group: 'white', col: 'glass' },
  },
  parents: ['RR', 'RW', 'WW'],
  starter: ['RR', 'WW'],
};

/** Blood group: A adds one sugar, B another, O none. */
export const BLOOD = {
  id: 'blood',
  title: 'blood group',
  order: ['A', 'B', 'O'],
  alleles: {
    A: { name: 'A', col: 's2', makes: true, note: 'adds sugar A' },
    B: { name: 'B', col: 's5', makes: true, note: 'adds sugar B' },
    O: { name: 'O', col: 'labelMuted', makes: false, note: 'adds none' },
  },
  genotypes: {
    AA: { sugars: ['A'], group: 'A', col: 's2' },
    AB: { sugars: ['A', 'B'], group: 'AB', col: 's5' },
    AO: { sugars: ['A'], group: 'A', col: 's2' },
    BB: { sugars: ['B'], group: 'B', col: 's5' },
    BO: { sugars: ['B'], group: 'B', col: 's5' },
    OO: { sugars: [], group: 'O', col: 'labelMuted' },
  },
  parents: ['AA', 'AB', 'AO', 'BB', 'BO', 'OO'],
  starter: ['AA', 'BB'],
  /** Phenotype shares for India, from the Lens line. */
  india: [
    { group: 'O', share: 0.35, col: 'labelMuted' },
    { group: 'B', share: 0.34, col: 's5' },
    { group: 'A', share: 0.23, col: 's2' },
    { group: 'AB', share: 0.08, col: 's7' },
  ],
};

/** Height: T the tall allele, t the short one; no dominance, they add up. */
export const HEIGHT = {
  id: 'height',
  title: 'height',
  order: ['T', 't'],
  alleles: {
    T: { name: 'T', col: 's2', makes: true, note: 'tall' },
    t: { name: 't', col: 's1', makes: true, note: 'short' },
  },
  genotypes: {
    TT: { col: 's2' }, Tt: { col: 's3' }, tt: { col: 's1' },
  },
  parents: ['Tt'],
  starter: ['Tt', 'Tt'],
  /** The gene counts the slide names. */
  counts: [
    { genes: 1, heights: 3 },
    { genes: 3, heights: 7 },
    { genes: 100, heights: 201 },
  ],
};

export const CASE_BY_ID = { snapdragon: SNAP, blood: BLOOD, height: HEIGHT };
export const CASE_IDS = ['snapdragon', 'blood', 'height'];

/** Canonical spelling of a two-allele genotype, sorted by the case's order. */
export function normGeno(geno, spec) {
  const s = geno.split('').sort((a, b) => spec.order.indexOf(a) - spec.order.indexOf(b));
  return s.join('');
}

/** The four children of a cross, row-major, each canonically spelled. */
export function crossCells(pa, pb, spec) {
  return [
    normGeno(pa[0] + pb[0], spec),
    normGeno(pa[0] + pb[1], spec),
    normGeno(pa[1] + pb[0], spec),
    normGeno(pa[1] + pb[1], spec),
  ];
}

/**
 * The tally behind a cross: how many children of each genotype, most first,
 * and within a count the case's own allele order (RR, RW, WW; AA, AB, AO, BB,
 * BO, OO; TT, Tt, tt).
 *
 * The tie-break has to rank the two ALLELES against spec.order. Joining the
 * order into one string and calling indexOf on the genotype does not work:
 * 'ABO'.indexOf('AO') is -1, because 'AO' is not a substring of it, so every
 * genotype that is not a literal run of the order sorted to -1 and came out in
 * whatever order the cells arrived. RW x RW came back RW x2, RR x1, WW x1, and
 * the blood verdict built off this list read "2 : 1 : 1" for a one-to-two-to-one.
 */
export function tally(cells, spec) {
  const m = new Map();
  for (const g of cells) m.set(g, (m.get(g) || 0) + 1);
  const width = spec.order.length;
  const rank = (geno) => [...geno].reduce((s, a) => s * width + spec.order.indexOf(a), 0);
  return [...m.entries()]
    .map(([geno, count]) => ({ geno, n: count, info: spec.genotypes[geno] }))
    .sort((a, b) => b.n - a.n || rank(a.geno) - rank(b.geno));
}

/** Is this cross the one the slide names (all four children alike)? */
export function isUniform(cells) {
  return cells.every((g) => g === cells[0]);
}

/**
 * One cross on the bench. The learner sets the two parents, presses Cross, and
 * the four children pop in one at a time; the tally and the log line land when
 * the last one does. `busy` covers the pop-in so the loop cannot park halfway.
 */
export class Cross {
  constructor(spec, pa, pb) {
    this.spec = spec;
    this.set(pa, pb);
  }

  set(pa, pb) {
    this.pa = pa;
    this.pb = pb;
    this.cells = crossCells(pa, pb, this.spec);
    this.tallies = tally(this.cells, this.spec);
    this.reveal = 0;
    this.sel = -1;
    this.flipped = -1;
    this.crossed = false;
    this.busy = false;
    return this;
  }

  /** Start the pop-in. */
  go() {
    this.reveal = 0;
    this.busy = true;
    this.crossed = false;
    return this;
  }

  /** d seconds; returns 'landed' on the frame the last child appears. */
  step(d) {
    if (!this.busy) return null;
    this.reveal += d / (0.32 * this.cells.length);
    if (this.reveal >= 1) {
      this.reveal = 1;
      this.busy = false;
      this.crossed = true;
      return 'landed';
    }
    return null;
  }

  /** The label the log records: "RR x RW". */
  get title() { return `${this.pa} ${TIMES} ${this.pb}`; }

  /** A short read of what the four children came out as, for a chip. */
  get reading() {
    return this.tallies.map((t) => `${t.geno} ${t.n}`).join('  ');
  }
}

// -- The Punnett square ------------------------------------------------------------

/**
 * The square: one parent across the top (its two gametes), one down the side.
 *
 * A layout is { x, y, w, head } - the top-left of the board and its width. The
 * cell size follows from how many gametes have to fit, so a 2x2 (one gene) gets
 * big cells and a 4x4 (up to four genes shown) gets small ones, and both sit in
 * the same box. 2N + 1 is the number of distinct children a cross of N genes
 * can make, and `shown` says how many of them the drawing actually draws.
 */
export function squareLayout(box, geneCount) {
  const cols = Math.min(Math.max(geneCount || 1, 2), 4);
  const gap = cols > 2 ? 5 : 7;
  const head = 30;
  const cell = (box.w - (cols - 1) * gap) / cols;
  return { x: box.x, y: box.y, w: box.w, head, cell, gap, cols, rows: cols };
}

/** Centre of child box i, in a layout. */
export function cellAt(L, i) {
  return {
    x: L.x + (i % L.cols) * (L.cell + L.gap) + L.cell / 2,
    y: L.y + L.head + Math.floor(i / L.cols) * (L.cell + L.gap) + L.cell / 2,
    col: i % L.cols,
    row: Math.floor(i / L.cols),
  };
}

/** The board's own height, for cards that have to sit under it. */
export function squareHeight(L) {
  return L.head + L.rows * L.cell + (L.rows - 1) * L.gap + 4;
}

export function drawSquare(ctx, c, o) {
  const { spec, pa, pb, cells, sel, revealT, L, t } = o;
  const { cols, rows, cell, gap, head } = L;
  const gw = cols * cell + (cols - 1) * gap;
  const gh = rows * cell + (rows - 1) * gap;
  // The board the square sits on.
  rr(ctx, L.x - 4, L.y + 4, gw + 8, head + gh + 6, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, L.x - 4, L.y, gw + 8, head + gh + 6, 11);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.5);
  ctx.fill();

  // Parent gametes: parent 1 across the top, parent 2 down the side.
  const gamete = (i, total, str) => (i < str.length ? str[i] : str[str.length - 1]);
  for (let j = 0; j < cols; j++) {
    drawGamete(ctx, c, L.x + cell / 2 + j * (cell + gap), L.y + head / 2 + 1, gamete(j, cols, pa), spec, cell);
  }
  for (let i = 0; i < rows; i++) {
    drawGamete(ctx, c, L.x - 18, L.y + head + cell / 2 + i * (cell + gap) + 1, gamete(i, rows, pb), spec, cell);
  }
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.55);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(L.x - 2, L.y + head - 4);
  ctx.lineTo(L.x + gw, L.y + head - 4);
  ctx.moveTo(L.x - 2, L.y + head - 4);
  ctx.lineTo(L.x - 2, L.y + head + gh + 3);
  ctx.stroke();
  ctx.restore();

  // The children.
  const n = cols * rows;
  for (let i = 0; i < n; i++) {
    const p = cellAt(L, i);
    const u = Math.max(0, Math.min(1, revealT * n - i));
    if (u <= 0) {
      rr(ctx, p.x - cell / 2, p.y - cell / 2, cell, cell, 9);
      ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.24);
      ctx.fill();
      continue;
    }
    drawChildCell(ctx, c, p, cells[i % cells.length], spec, o, i, u, L);
  }
  return { gw, gh };
}

/**
 * One parent allele, as a chip: a bold filled disc with the letter in the
 * theme's chip ink. A chip rather than a drawn disc, because the letter has to
 * read against whatever is behind it in both themes.
 */
export function drawGamete(ctx, c, x, y, allele, spec, cellSize = 92) {
  const a = spec.alleles[allele];
  const size = cellSize >= 60 ? 18 : cellSize >= 34 ? 15 : 13;
  return pill(ctx, c, allele, x, y, { bg: c[a.col], size, display: true });
}

/** A child box: its genotype, and what the case shows for that genotype. */
function drawChildCell(ctx, c, p, geno, spec, o, i, u, L) {
  const s = outBack(u);
  const h = L.cell / 2;
  const lift = o.sel === i ? 4 : 0;
  const x0 = p.x - h, y0 = p.y - h - lift;
  const sc = 0.86 + 0.14 * s;
  rr(ctx, x0, y0 + 4, L.cell, L.cell, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x0, y0, L.cell, L.cell, 9);
  ctx.fillStyle = mix(c.raised, c.label, 0.06);
  ctx.fill();
  if (o.sel === i) {
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  const info = spec.genotypes[geno];
  const col = c[info.col];
  if (spec.id === 'height') {
    // A bar: the tall-allele copies out of the two this gene handed on.
    const tall = (geno.match(/T/g) || []).length;
    const frac = tall / 2;
    const bw = Math.max(10, L.cell * 0.2);
    const bh = L.cell * 0.36;
    const bx = p.x - bw / 2, by = p.y - 2;
    rr(ctx, bx, by, bw, bh, 6);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.8);
    ctx.fill();
    const fh = Math.max(4, bh * frac);
    rr(ctx, bx + 3, by + bh - fh, bw - 6, fh, 4);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(geno, p.x, p.y - L.cell * 0.3);
  } else {
    // The flower or the cell itself, big enough to read the colour.
    const r = L.cell * 0.3 * sc;
    if (spec.id === 'snapdragon') drawSnapdragon(ctx, c, p.x, p.y - 8, r, flowerColour(c, geno), o.t, { ph: i, stem: false });
    else drawRedCell(ctx, c, p.x, p.y - 8, r, info.sugars, o.t, { ph: i });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(geno, p.x, p.y + L.cell * 0.33);
  }
}

/** Which child box is under (x, y), or -1. */
export function squareHit(p, L) {
  for (let i = 0; i < L.cols * L.rows; i++) {
    const q = cellAt(L, i);
    if (Math.abs(p.x - q.x) <= L.cell / 2 && Math.abs(p.y - q.y) <= L.cell / 2) return i;
  }
  return -1;
}

// -- Snapdragons ------------------------------------------------------------------

/**
 * Flower colour for a genotype: full red, half pink, none white. Both the
 * pink and the white go toward WHITE, not toward the ink, because --sim-label
 * is near-black in the light theme and a red mixed into it comes out maroon.
 */
export function flowerColour(c, geno) {
  if (geno === 'RR') return c.s6;
  if (geno === 'RW') return lighten(c.s6, 0.5);
  return lighten(c.s6, 0.88);
}

/**
 * A snapdragon bloom, drawn at true size (the Lens says so): a five-lobed
 * snapdragon lip on a short stem, with a face when it is big enough for one.
 * o: { ph, face, pigment } - pigment 0..1 tints the petals toward white.
 */
export function drawSnapdragon(ctx, c, x, y, r, col, t, o = {}) {
  const ph = o.ph ?? 0;
  const petal = o.pigment != null ? mix(col, mix(c.bgSurface, c.label, 0.8), 1 - o.pigment) : col;
  const sway = Math.sin(t * 1.5 + ph) * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  // Stem and a leaf, so it reads as a plant and not a dot. The small blooms
  // inside a square cell leave them out, so the cell's own label stays clear.
  if (o.stem !== false) {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.4);
    ctx.quadraticCurveTo(r * 0.1, r * 1.1, -r * 0.05, r * 1.7);
    ctx.lineWidth = Math.max(2, r * 0.12);
    ctx.lineCap = 'round';
    ctx.strokeStyle = darken(c.mold, 0.25);
    ctx.stroke();
    ellipse(ctx, r * 0.4, r * 1.05, r * 0.3, r * 0.14, -0.5);
    ctx.fillStyle = c.mold;
    ctx.fill();
  }
  // Five petals around a throat, flat fill, cushion underneath.
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i / 5) * TAU;
    const px = Math.cos(a) * r * 0.52, py = Math.sin(a) * r * 0.52;
    ctx.beginPath();
    ctx.arc(px, py + r * 0.05, r * 0.5, 0, TAU);
    ctx.fillStyle = darken(petal, 0.32);
    ctx.fill();
  }
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i / 5) * TAU;
    const px = Math.cos(a) * r * 0.52, py = Math.sin(a) * r * 0.52;
    ctx.beginPath();
    ctx.arc(px, py, r * 0.5, 0, TAU);
    ctx.fillStyle = petal;
    ctx.fill();
  }
  // Throat: a lighter cup, the bit that actually holds the pigment.
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.34, 0, TAU);
  ctx.fillStyle = lighten(petal, 0.35);
  ctx.fill();
  ellipse(ctx, -r * 0.3, -r * 0.36, r * 0.24, r * 0.14, -0.5);
  ctx.fillStyle = lighten(petal, 0.62);
  ctx.fill();
  // Face on the bigger blooms.
  if (o.face !== false && r >= 20) {
    for (const s of [-1, 1]) {
      ellipse(ctx, s * r * 0.13, -r * 0.04, r * 0.075, r * 0.1);
      ctx.fillStyle = darken(petal, 0.82);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, r * 0.1, r * 0.15, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = darken(petal, 0.7);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

// -- Red cells and their surface sugars --------------------------------------------

/** Sugar colour and head shape: A is a round head, B a square one, for telling apart. */
export const SUGAR = {
  A: { col: 's2', head: 'round' },
  B: { col: 's5', head: 'square' },
  O: { col: 'labelMuted', head: 'none' },
};

/**
 * A red cell at a thousand times, seen face on: a biconcave disc with a pale
 * centre, and one sugar antenna standing on it for each allele's sugar.
 * sugars: ['A'], ['B'], ['A','B'] or [].
 */
export function drawRedCell(ctx, c, x, y, r, sugars, t, o = {}) {
  const ph = o.ph ?? 0;
  const body = c.s6;
  ctx.save();
  // Cushion under the disc.
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, TAU);
  ctx.fillStyle = darken(body, 0.4);
  ctx.fill();
  // The disc.
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = body;
  ctx.fill();
  // The pale biconcave middle.
  ctx.beginPath();
  ctx.arc(x, y, r * 0.52, 0, TAU);
  ctx.fillStyle = lighten(body, 0.3);
  ctx.fill();
  ellipse(ctx, x - r * 0.42, y - r * 0.44, r * 0.24, r * 0.14, -0.5);
  ctx.fillStyle = lighten(body, 0.55);
  ctx.fill();
  // Face, only on the big ones.
  if (o.face !== false && r >= 20) {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.16, y - r * 0.04, r * 0.07, r * 0.095);
      ctx.fillStyle = darken(body, 0.8);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.11, r * 0.14, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = darken(body, 0.72);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // Sugars on the surface: two antennae per sugar so both read at a glance.
  const list = sugars && sugars.length ? sugars : [];
  list.forEach((kind, si) => {
    const s = SUGAR[kind];
    if (!s || s.head === 'none') return;
    for (const sgn of [-1, 1]) {
      const a = -Math.PI / 2 + si * 1.5 + (sgn < 0 ? -0.55 : 0.55);
      const bx = x + Math.cos(a) * r * 0.74, by = y + Math.sin(a) * r * 0.74;
      const wob = Math.sin(t * 2.2 + ph + si) * 0.12;
      const hx = x + Math.cos(a + wob) * (r + 15), hy = y + Math.sin(a + wob) * (r + 15);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo((bx + hx) / 2 + sgn * 4, (by + hy) / 2, hx, hy);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = c[s.col];
      ctx.stroke();
      if (s.head === 'round') {
        ctx.beginPath(); ctx.arc(hx, hy, 6, 0, TAU);
        ctx.fillStyle = c[s.col]; ctx.fill();
        ctx.beginPath(); ctx.arc(hx - 1.6, hy - 1.6, 2.2, 0, TAU);
        ctx.fillStyle = lighten(c[s.col], 0.6); ctx.fill();
      } else {
        rr(ctx, hx - 5.5, hy - 5.5, 11, 11, 3);
        ctx.fillStyle = c[s.col]; ctx.fill();
        rr(ctx, hx - 3.4, hy - 3.4, 6, 6, 2);
        ctx.fillStyle = lighten(c[s.col], 0.55); ctx.fill();
      }
    }
  });
  ctx.restore();
}

/** A small legend key: the sugar antenna alone, for the chips that name it. */
export function drawSugarKey(ctx, c, x, y, kind) {
  const s = SUGAR[kind];
  ctx.beginPath();
  ctx.moveTo(x, y + 9);
  ctx.lineTo(x, y - 2);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = c[s.col];
  ctx.stroke();
  if (s.head === 'round') {
    ctx.beginPath(); ctx.arc(x, y - 7, 6, 0, TAU);
    ctx.fillStyle = c[s.col]; ctx.fill();
  } else {
    rr(ctx, x - 5.5, y - 12.5, 11, 11, 3);
    ctx.fillStyle = c[s.col]; ctx.fill();
  }
}

/**
 * The dosage bar: one slot per copy of the gene, filled if that copy makes the
 * enzyme. This is the thing the explain slide names ("half the enzyme").
 */
export function drawDosageBar(ctx, c, x, y, w, copies, total, col) {
  const slotW = (w - (total - 1) * 6) / total;
  for (let i = 0; i < total; i++) {
    const sx = x + i * (slotW + 6);
    rr(ctx, sx, y + 3, slotW, 18, 6);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, sx, y, slotW, 18, 6);
    ctx.fillStyle = i < copies ? col : mix(c.bgSurface, c.stroke, 0.4);
    ctx.fill();
    if (i < copies) {
      rr(ctx, sx + 3, y + 3, slotW - 6, 5, 2.5);
      ctx.fillStyle = lighten(col, 0.45);
      ctx.fill();
    }
  }
}

// -- Height: the many-gene population -------------------------------------------------

/** cm per allele copy at a given gene count, holding the spread at SD_CM. */
export const BASE_CM = 146, SD_CM = 8, ENV_SD = 1.6, POP = 400;
export const WIN_LO = 118, WIN_HI = 174;
export const perCopy = (genes) => SD_CM / Math.sqrt(genes / 2);

/** The chart window. Every gene count is read against the same axis. */
export const CHART = { x: 46, y: 128, w: 380, h: 190, bins: 28 };

/**
 * The height model. A child of two Tt x Tt parents draws 2*genes coins, one
 * allele per gene per parent; `copies` is how many came up T. Height is
 *
 *   BASE_CM + (copies - genes) * perCopy(genes) + env
 *
 * where env is a small childhood offset. The distinct heights are therefore
 * copies = 0..2*genes, which is 2*genes + 1 of them: 3, 7, 201.
 *
 * envOn is the what-if dial. With it off, two people with the same genes land
 * on exactly the same centimetre; with it on they spread over 0.75 x ENV_SD,
 * and the spread is the part of height that is not inherited.
 *
 * Seeded, so the same N and the same env always give the same chart.
 */
export class HeightModel {
  constructor(genes = 1, envOn = true, seed = 20250927) {
    this.set(genes, envOn, seed);
  }

  set(genes, envOn, seed = 20250927) {
    this.genes = Math.max(1, Math.min(200, genes | 0));
    this.envOn = !!envOn;
    this.seed = seed;
    this.rnd = mulberry32(seed + this.genes * 7919);
    this.heights = [];
    this.twinSet = [];
    const pc = perCopy(this.genes);
    for (let k = 0; k < POP; k++) {
      // 2*genes coins: one allele per gene, from each parent.
      let tall = 0;
      for (let i = 0; i < this.genes * 2; i++) if (this.rnd() < 0.5) tall++;
      const base = BASE_CM + (tall - this.genes) * pc;
      // Environment: a small normal-ish offset, so a twin pair lands a centimetre or two apart.
      const env = this.envOn ? (this.rnd() + this.rnd() + this.rnd() - 1.5) * 1.5 * ENV_SD : 0;
      this.heights.push(base + env);
    }
    this._rebuild();
    return this;
  }

  /** Exact distinct heights, as {copies, cm}, tallest last. */
  get levels() {
    const pc = perCopy(this.genes);
    const out = [];
    for (let k = 0; k <= this.genes * 2; k++) out.push({ copies: k, cm: BASE_CM + (k - this.genes) * pc });
    return out;
  }

  /** People standing on one exact genotype: the twins the what-if marks. */
  seedTwins(n = 12) {
    const pc = perCopy(this.genes);
    const rnd = mulberry32(this.seed + 4441);
    this.twinSet = [];
    for (let k = 0; k < n; k++) {
      const base = BASE_CM + (this.genes - this.genes) * pc;
      this.twinSet.push(base + (this.envOn ? (rnd() + rnd() + rnd() - 1.5) * 1.5 * ENV_SD : 0));
    }
    this._rebuild();
    return this;
  }

  _rebuild() {
    // Histogram, one bar per 2 cm over the fixed window.
    const bw = (WIN_HI - WIN_LO) / CHART.bins;
    this.bins = new Array(CHART.bins).fill(0);
    for (const h of this.heights) {
      const i = Math.floor((h - WIN_LO) / bw);
      if (i >= 0 && i < CHART.bins) this.bins[i] += 1;
    }
    this.maxBin = Math.max(1, ...this.bins);
    this.bw = bw;
    // The spread of the twin group, in cm: the not-inherited part.
    if (this.twinSet.length) {
      this.twinLo = Math.min(...this.twinSet);
      this.twinHi = Math.max(...this.twinSet);
      this.twinSpread = this.twinHi - this.twinLo;
    } else { this.twinLo = this.twinHi = BASE_CM; this.twinSpread = 0; }
  }

  /** How many of the distinct levels land inside the chart window. */
  levelsInWindow() {
    return this.levels.filter((l) => l.cm >= WIN_LO && l.cm <= WIN_HI).length;
  }
}

/** Draw the population chart: a hill of bars against the fixed cm window. */
export function drawHeightChart(ctx, c, model, box, o = {}) {
  const { x, y, w, h } = box;
  const maxN = o.maxBin ?? model.maxBin;
  // Panel.
  rr(ctx, x - 8, y - 26, w + 16, h + 62, 11);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.55);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  // Axis.
  ctx.beginPath();
  ctx.moveTo(x, y + h + 3);
  ctx.lineTo(x + w, y + h + 3);
  ctx.strokeStyle = c.stroke;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // The window's own ends, marked, so the fixed axis is visible.
  for (const cm of [WIN_LO, WIN_HI]) {
    const px = x + ((cm - WIN_LO) / (WIN_HI - WIN_LO)) * w;
    ctx.beginPath();
    ctx.moveTo(px, y + h);
    ctx.lineTo(px, y + h + 8);
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const bw = w / CHART.bins;
  for (let i = 0; i < CHART.bins; i++) {
    const n = model.bins[i];
    if (!n) continue;
    const bh = (n / maxN) * (h - 10);
    const bx = x + i * bw;
    rr(ctx, bx + 1, y + h - bh, bw - 2, bh, 3);
    ctx.fillStyle = mix(c.s3, c.bgDeep, 0.15);
    ctx.fill();
    rr(ctx, bx + 1, y + h - bh, bw - 2, 4, 2);
    ctx.fillStyle = lighten(c.s3, 0.3);
    ctx.fill();
  }
  // The cm axis, held steady: 130 / 146 / 162.
  for (const cm of [130, 146, 162]) {
    const px = x + ((cm - WIN_LO) / (WIN_HI - WIN_LO)) * w;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${cm} cm`, px, y + h + 12);
  }
}

/**
 * A small chart for the explain scene's three stacked panels: the same
 * population model, drawn without an axis. grow 0..1 raises the bars.
 */
export function drawMiniChart(ctx, c, box, model, o = {}) {
  const { x, y, w, h } = box;
  const grow = o.grow ?? 1;
  rr(ctx, x - 6, y - 4, w + 12, h + 8, 9);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 6, y + h + 3);
  ctx.lineTo(x + w + 6, y + h + 3);
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  const bw = w / CHART.bins;
  for (let i = 0; i < CHART.bins; i++) {
    const n = model.bins[i];
    if (!n) continue;
    const bh = (n / model.maxBin) * (h - 4) * grow;
    rr(ctx, x + i * bw + 0.5, y + h - bh, bw - 1, Math.max(0.8, bh), 1.5);
    ctx.fillStyle = mix(c.s3, c.bgDeep, 0.15);
    ctx.fill();
  }
}

/** The marked band: one exact genotype's people, spread over a few cm when the
 * environment is on and stacked on one cm when it is off. This is the part of
 * height that is not inherited, so the scene marks it and labels it.
 */
export function drawTwinBand(ctx, c, model, box, o = {}) {
  const { x, y, w } = box;
  const base = y + 22;
  const sx = (cm) => x + ((cm - WIN_LO) / (WIN_HI - WIN_LO)) * w;
  const rowH = 16;
  // The people, in two rows of six.
  model.twinSet.forEach((cm, i) => {
    const px = sx(cm);
    const py = base + (i % 2) * rowH;
    // Leader from the full-scale axis up to the dot.
    ctx.beginPath();
    ctx.moveTo(px, box.y);
    ctx.lineTo(px, py);
    ctx.strokeStyle = alpha(c.warning, 0.4);
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, TAU);
    ctx.fillStyle = c.s6;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - 2, py - 2, 3, 0, TAU);
    ctx.fillStyle = lighten(c.s6, 0.5);
    ctx.fill();
  });
  // The spread bracket.
  const lo = sx(model.twinLo), hi = sx(model.twinHi);
  const by = base + 2 * rowH + 12;
  const wide = hi - lo > 2;
  ctx.beginPath();
  ctx.moveTo(lo, by - 6);
  ctx.lineTo(lo, by);
  ctx.lineTo(hi, by);
  ctx.lineTo(hi, by - 6);
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (!wide) {
    ctx.beginPath();
    ctx.arc(lo, by, 4, 0, TAU);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
  pill(ctx, c, o.label ?? 'one genotype', (lo + hi) / 2, by + 16,
    { bg: c.warning, size: 14, ...(o.pop || {}) });
  return by;
}

/**
 * The gene rack: the coins one child actually drew, in two rows - what came
 * from parent 1, and what came from parent 2. T is a solid coin and t a ring,
 * so the pair reads without lettering, and the rack visibly grows as the gene
 * count goes up.
 */
export function drawGeneRack(ctx, c, box, model, o = {}) {
  const { x, y } = box;
  const genes = model.genes;
  const shown = Math.min(genes, 6);
  const pitch = o.pitch ?? 36;
  const rowH = o.rowH ?? 32;
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < shown; i++) {
      const rnd = mulberry32(model.seed + r * 977 + i * 331);
      const tall = rnd() < 0.5;
      const a = tall ? 'T' : 't';
      const col = c[HEIGHT.alleles[a].col];
      const gx = x + pitch / 2 + i * pitch;
      const gy = y + r * rowH;
      ctx.beginPath();
      ctx.arc(gx, gy + 2, 13, 0, TAU);
      ctx.fillStyle = darken(col, 0.32);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gx, gy, 13, 0, TAU);
      ctx.fillStyle = col;
      ctx.fill();
      if (a === 't') {
        ctx.beginPath();
        ctx.arc(gx, gy, 5.5, 0, TAU);
        ctx.fillStyle = mix(c.bgSurface, col, 0.4);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(gx - 3.4, gy - 3.4, 3.4, 0, TAU);
        ctx.fillStyle = lighten(col, 0.55);
        ctx.fill();
      }
    }
  }
  if (genes > shown) {
    const q = popAt(o.age ?? 9, 0.3);
    pill(ctx, c, `+${genes - shown} more`, o.right ?? x + pitch * shown + 8, y,
      { bg: c.s5, size: 14, align: o.align ?? 'left', ...(q || {}) });
  }
}

/** The gene counts the slide names, as a picker the learner taps. */
export const GENE_TABS = [
  { genes: 1, label: '1 gene' },
  { genes: 3, label: '3 genes' },
  { genes: 100, label: '100 genes' },
];

/** Which gene-count chip is under (x, y), or 0. */
export function geneTabAt(p, box) {
  for (let i = 0; i < GENE_TABS.length; i++) {
    const xx = box.x + i * (box.w + box.gap);
    if (p.x >= xx - 6 && p.x <= xx + box.w + 6 && p.y >= box.y - 14 && p.y <= box.y + box.h + 14) return GENE_TABS[i].genes;
  }
  return 0;
}

/** The three chips in a row; the live one names the height count it buys. */
export function drawGeneTabs(ctx, c, genes, t, box) {
  GENE_TABS.forEach((tab, i) => {
    const xx = box.x + i * (box.w + box.gap);
    const on = tab.genes === genes;
    const text = `${tab.label}, ${tab.genes * 2 + 1} heights`;
    if (on) pill(ctx, c, text, xx + box.w / 2, box.y + box.h / 2, { bg: c.accent, size: 15, scale: 1 + 0.02 * Math.sin(t * 3) });
    else pill(ctx, c, text, xx + box.w / 2, box.y + box.h / 2, { bg: mix(c.bgDeep, c.bgSurface, 0.6), size: 14, ink: c.labelMuted });
  });
}

// -- The running record --------------------------------------------------------------

/**
 * A notebook card: the crosses the learner has run and what each one gave.
 * rows: [{ left, right, col }], drawn top down, newest first.
 */
export function drawLogCard(ctx, c, box, title, rows, o = {}) {
  benchCard(ctx, c, box, o.tint ?? c.s5, null);
  pill(ctx, c, title, box.x + 14, box.y + 18, { bg: c.s5, size: 14, align: 'left' });
  const y0 = box.y + 44;
  const lineH = 30;
  rows.forEach((r, i) => {
    const y = y0 + i * lineH;
    if (y > box.y + box.h - 12) return;
    ctx.beginPath();
    ctx.moveTo(box.x + 12, y - 15);
    ctx.lineTo(box.x + box.w - 12, y - 15);
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.left, box.x + 14, y);
    const rw = ctx.measureText(r.right).width;
    ctx.font = font(c, 800, 14);
    ctx.fillStyle = c[r.col || 'labelMuted'];
    ctx.textAlign = 'right';
    ctx.fillText(r.right, box.x + box.w - 14, y);
    void rw;
  });
  if (!rows.length) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('nothing run yet', box.x + 14, y0);
  }
}

/** A small stack of count chips: the tally of a cross, chained by measured width. */
export function drawTally(ctx, c, x, y, tallies, o = {}) {
  let px = x;
  for (const t of tallies) {
    const col = c[t.info.col];
    const r = pill(ctx, c, `${t.geno} ${t.n}`, px, y, { bg: col, size: 14, align: 'left' });
    px += r.w + 8;
  }
  if (o.note) pill(ctx, c, o.note, x, y + 26, { bg: o.noteCol ?? c.labelMuted, size: 14, align: 'left' });
  return px;
}

/** Verdict mark: a tick in a disc, or a cross, the house result glyph. */
export function drawMark(ctx, c, x, y, ok) {
  ctx.beginPath();
  ctx.arc(x, y + 3, 17, 0, TAU);
  ctx.fillStyle = darken(ok ? c.good : c.bad, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 17, 0, TAU);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - 7, y + 0.5);
    ctx.lineTo(x - 2, y + 5.5);
    ctx.lineTo(x + 7.5, y - 5.5);
  } else {
    ctx.moveTo(x - 5.5, y - 5.5);
    ctx.lineTo(x + 5.5, y + 5.5);
    ctx.moveTo(x + 5.5, y - 5.5);
    ctx.lineTo(x - 5.5, y + 5.5);
  }
  ctx.stroke();
}

/** A little child, so a person is a person and not a dot. */
export function drawChild(ctx, c, x, y, s, col, t, o = {}) {
  const r = 15 * s;
  // Legs and a body.
  ctx.beginPath();
  ctx.moveTo(x - r * 0.32, y);
  ctx.lineTo(x - r * 0.32, y - r * 0.7);
  ctx.moveTo(x + r * 0.32, y);
  ctx.lineTo(x + r * 0.32, y - r * 0.7);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(col, 0.4);
  ctx.stroke();
  rr(ctx, x - r * 0.46, y - r * 1.25, r * 0.92, r * 0.6, r * 0.3);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - r * 0.46, y - r * 1.25 + 3, r * 0.92, r * 0.2, r * 0.1);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  // Head.
  ctx.beginPath();
  ctx.arc(x, y - r * 1.62, r * 0.56, 0, TAU);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - r * 1.66, r * 0.56, 0, TAU);
  ctx.fillStyle = lighten(col, 0.35);
  ctx.fill();
  ellipse(ctx, x - r * 0.2, y - r * 1.86, r * 0.18, r * 0.11, -0.5);
  ctx.fillStyle = lighten(col, 0.7);
  ctx.fill();
  for (const sg of [-1, 1]) {
    ellipse(ctx, x + sg * r * 0.19, y - r * 1.68, r * 0.09, r * 0.12);
    ctx.fillStyle = darken(col, 0.82);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y - r * 1.5, r * 0.16, o.mood === 'flat' ? 0.15 * Math.PI : 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  void t;
}
