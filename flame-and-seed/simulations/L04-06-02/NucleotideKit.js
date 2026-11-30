/**
 * NucleotideKit - the pieces of a nucleotide, for L04-06-02 (Bases and the
 * nucleotide). One family behind the three scenes beside it:
 *   BASES      the five flat rings A G C U T: two big (two fused rings, the
 *              purines) and three small (one ring, the pyrimidines), each with
 *              the small groups on its edge and how many ring nitrogens it has
 *   drawBase   a flat ring: a cushion stroke and a fill stroke, one node per
 *              carbon and nitrogen, the small groups on short outward stubs
 *   drawSugar  ribose, a five-membered ring, with a face
 *   drawPhosphate  yesterday's piece: a phosphorus with four oxygens, and the
 *              negative charge that makes three of them a stored fall
 *   drawNucleotide   the three pieces joined, with one, two or three phosphates
 *   nameFor    the bench's name for a base + sugar + n phosphates
 *   Bench      the observe scene's model: snap a ring on, read, chain, spend
 *   Tail       the crowded three-phosphate tail and the fall when it is spent
 *   Chain      the one-base world's preview: a spine of nucleotides, and a readout
 * Not a scene: no class here. Re-exports StoryKit for the scenes beside it.
 *
 * Ring geometry is exact: both rings are regular, every edge one unit long.
 * The hexagon has circumradius 1; the purine's hexagon is fused with a
 * regular pentagon on the C4-C5 edge, so a purine is 2.55 units tall against
 * a pyrimidine's 2.00 - the two sizes the slide names. Atoms carry the
 * chemist's own labels (N1, C2 ...), so the nitrogen count, which is what
 * makes a base a base, can be read straight off the drawing.
 */
import {
  W, H, alpha, mix, darken, lighten, rr, ellipse, font, pill, outBack,
  drawWall, drawShelf,
} from '../shared/StoryKit.js';

export * from '../shared/StoryKit.js';

// -- The flat rings ------------------------------------------------------------

/** A regular hexagon, N1 at the bottom: N1 is the atom the sugar hangs from. */
const PYRIMIDINE = {
  atoms: [
    { el: 'N', k: 'N1', x: 0.000, y: 1.000 },
    { el: 'C', k: 'C2', x: -0.866, y: 0.500 },
    { el: 'N', k: 'N3', x: -0.866, y: -0.500 },
    { el: 'C', k: 'C4', x: 0.000, y: -1.000 },
    { el: 'C', k: 'C5', x: 0.866, y: -0.500 },
    { el: 'C', k: 'C6', x: 0.866, y: 0.500 },
  ],
  edges: [['N1', 'C2'], ['C2', 'N3'], ['N3', 'C4'], ['C4', 'C5'], ['C5', 'C6'], ['C6', 'N1']],
  attach: 'N1',
  faceAt: { x: 0, y: 0 },
};

/** A regular hexagon fused with a regular pentagon on C4-C5; N9 hangs the sugar. */
const PURINE = {
  atoms: [
    { el: 'N', k: 'N1', x: -0.423, y: -1.275 },
    { el: 'C', k: 'C2', x: -1.127, y: -0.782 },
    { el: 'N', k: 'N3', x: -1.049, y: 0.079 },
    { el: 'C', k: 'C4', x: -0.267, y: 0.441 },
    { el: 'C', k: 'C5', x: 0.437, y: -0.056 },
    { el: 'C', k: 'C6', x: 0.359, y: -0.914 },
    { el: 'N', k: 'N9', x: -0.012, y: 1.263 },
    { el: 'C', k: 'C8', x: 0.850, y: 1.275 },
    { el: 'N', k: 'N7', x: 1.127, y: 0.460 },
  ],
  edges: [
    ['N1', 'C2'], ['C2', 'N3'], ['N3', 'C4'], ['C4', 'C5'], ['C5', 'C6'], ['C6', 'N1'],
    ['C4', 'N9'], ['N9', 'C8'], ['C8', 'N7'], ['N7', 'C5'],
  ],
  attach: 'N9',
  faceAt: { x: -0.345, y: -0.418 },
};

/**
 * The small groups on each base's edge. Where they sit is what differs, and
 * so is what each one is: an amine, a carbon-oxygen double bond, or thymine's
 * extra carbon. Each kind keeps its own colour, so the two are countable.
 */
const GROUPS = {
  A: [{ at: 'C6', tag: 'NH2', col: 's7' }],
  G: [{ at: 'C2', tag: 'NH2', col: 's7' }, { at: 'C6', tag: 'O', col: 's6' }],
  C: [{ at: 'C4', tag: 'NH2', col: 's7' }, { at: 'C2', tag: 'O', col: 's6' }],
  U: [{ at: 'C4', tag: 'O', col: 's6' }, { at: 'C2', tag: 'O', col: 's6' }],
  T: [{ at: 'C4', tag: 'O', col: 's6' }, { at: 'C2', tag: 'O', col: 's6' }, { at: 'C5', tag: 'CH3', col: 's3' }],
};

export const BASES = [
  { code: 'A', name: 'adenine', ring: PURINE, rings: 2, size: 'big', col: 's4', nucleoside: 'adenosine' },
  { code: 'G', name: 'guanine', ring: PURINE, rings: 2, size: 'big', col: 's8', nucleoside: 'guanosine' },
  { code: 'C', name: 'cytosine', ring: PYRIMIDINE, rings: 1, size: 'small', col: 's3', nucleoside: 'cytidine' },
  { code: 'U', name: 'uracil', ring: PYRIMIDINE, rings: 1, size: 'small', col: 's5', nucleoside: 'uridine' },
  { code: 'T', name: 'thymine', ring: PYRIMIDINE, rings: 1, size: 'small', col: 's2', nucleoside: 'ribothymidine' },
];

export const BASE_BY = Object.fromEntries(BASES.map((b) => [b.code, b]));

/** Every base, in the lesson's order, whatever the scene wants. */
export const CODES = BASES.map((b) => b.code);

export function baseOf(code) {
  return BASE_BY[code] ?? BASES[0];
}

export function ringsOf(code) {
  return baseOf(code).rings;
}

/** Short tag for the ring size, the way the bench says it. */
export function sizeLabel(code) {
  return baseOf(code).rings === 2 ? 'two rings' : 'one ring';
}

/** The nitrogens in the ring: four in a purine, two in a pyrimidine. */
export function ringNs(code) {
  return baseOf(code).ring.atoms.filter((a) => a.el === 'N').length;
}

/** The small groups on a base, as [{ at, tag }]. */
export function groupsOf(code) {
  return GROUPS[code] ?? [];
}

/** The bench's name for base + sugar + n phosphates. */
export function nameFor(code, nP = 0) {
  const nuc = baseOf(code).nucleoside;
  if (nP <= 0) return nuc;
  if (nP === 1) return `${nuc} monophosphate`;
  if (nP === 2) return `${nuc} diphosphate`;
  return `${nuc} triphosphate`;
}

/** Short tag for how many phosphates are on the tail. */
export function tailLabel(nP) {
  return ['', 'one phosphate', 'two phosphates', 'three phosphates'][nP] ?? '';
}

// -- Drawing the ring ----------------------------------------------------------

/**
 * Half-width of an atom node. A bead on a bond, so the ring still reads as a
 * ring; a nitrogen is marked by its colour, the way the bench marks it, and
 * the count of them is given as a number rather than printed atom by atom.
 */
export function nodeR(s) {
  return Math.max(4, s * 0.15);
}

function ringOf(code) {
  return baseOf(code).ring;
}

function attachOf(code) {
  const r = ringOf(code);
  const a = r.atoms.find((p) => p.k === r.attach);
  return { x: a.x, y: a.y };
}

/** Where a base's ring centre sits, in sugar-local units, for a code. */
export function baseHome(code) {
  const a = attachOf(code);
  return { x: -a.x, y: -1.45 - a.y };
}

/**
 * A flat base ring, drawn about (x, y). o: {
 *   code, x, y, s = pixels per unit, t, k (0..1 arrival), dx, dy (where it
 *   flies in from, in units), rot (radians of turn on the way in), alpha, dim,
 *   groups (draw the small groups), letters (C/N on the nodes; off when small),
 *   face, hot, bob, ph
 * }
 * Shapes ride the arrival transform; every glyph is written afterwards in
 * canvas coordinates, so nothing is judged on a box it never had.
 */
export function drawBase(ctx, c, o) {
  const b = baseOf(o.code);
  const r = b.ring;
  const s = o.s ?? 30;
  const e = outBack(o.k ?? 1);
  const k = 1 - e;
  const t = o.t ?? 0;
  const bob = o.bob ? Math.sin(t * 1.5 + (o.ph ?? 0)) * 2.2 : 0;
  const col = c[b.col];
  const rot = (o.rot ?? 0) * k;
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const tx = o.x + (o.dx ?? 0) * s * k;
  const ty = o.y + (o.dy ?? 0) * s * k + bob;
  const place = (lx, ly) => ({ x: tx + (lx * cs - ly * sn) * e, y: ty + (lx * sn + ly * cs) * e });
  const at = (n) => {
    const p = r.atoms.find((a) => a.k === n);
    return { x: p.x * s, y: p.y * s, ux: p.x, uy: p.y };
  };
  const aK = o.alpha == null ? 1 : o.alpha;

  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.dim) ctx.globalAlpha *= 0.45;
  ctx.translate(tx, ty);
  ctx.rotate(rot);
  ctx.scale(e, e);

  // the ring itself: a dark cushion stroke, then the fill stroke
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const path = () => {
    ctx.beginPath();
    for (const [p, q] of r.edges) {
      ctx.moveTo(at(p).x, at(p).y);
      ctx.lineTo(at(q).x, at(q).y);
    }
  };
  path();
  ctx.strokeStyle = darken(col, 0.5);
  ctx.lineWidth = Math.max(4, s * 0.16);
  ctx.stroke();
  path();
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(2.5, s * 0.1);
  ctx.stroke();
  if (o.hot) {
    path();
    ctx.strokeStyle = lighten(col, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();

  // The nodes, their letters and the small groups are written in canvas
  // coordinates, so each letter is measured against its own atom plate.
  const rad = nodeR(s) * e;
  const stubs = [];
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.dim) ctx.globalAlpha *= 0.45;
  if (o.face && s >= 38) {
    const fp = place(r.faceAt.x * s, r.faceAt.y * s);
    drawFace(ctx, c, fp.x, fp.y, s * 0.2 * e, col, o.face);
  }
  for (const g of (o.groups ? groupsOf(o.code) : [])) {
    const a = at(g.at);
    const L = Math.hypot(a.ux, a.uy) || 1;
    const p0 = place(a.x + (a.ux / L) * nodeR(s), a.y + (a.uy / L) * nodeR(s));
    const p1 = place(a.x + (a.ux / L) * s * 0.7, a.y + (a.uy / L) * s * 0.7);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.strokeStyle = alpha(c.stroke, 0.95);
    ctx.lineWidth = 3;
    ctx.stroke();
    stubs.push({ tag: g.tag, col: g.col, x: p1.x, y: p1.y });
  }
  const cr = rad + 2;                       // the cushion is the bigger shape, so the
  for (const p of r.atoms) {                 // plate is what a letter is measured against
    const p2 = place(at(p.k).x, at(p.k).y);
    const body = p.el === 'N' ? c.s1 : mix(c.raised, c.label, 0.5);
    rr(ctx, p2.x - cr, p2.y - cr + 3, cr * 2, cr * 2, cr * 0.5);
    ctx.fillStyle = darken(body, 0.35);
    ctx.fill();
    rr(ctx, p2.x - rad, p2.y - rad, rad * 2, rad * 2, rad * 0.5);
    ctx.fillStyle = body;
    ctx.fill();
  }
  ctx.restore();

  if (e > 0.62) {
    ctx.save();
    ctx.globalAlpha *= aK * (o.dim ? 0.45 : 1);
    for (const st of stubs) drawTag(ctx, c, st.tag, st.x, st.y, { alpha: aK, bg: c[st.col] });
    ctx.restore();
  }
}

/** A small name plate with a cushion: a group, a hydroxyl, a readout. */
export function drawTag(ctx, c, text, x, y, o = {}) {
  const size = o.size ?? 14;
  const bg = o.bg ?? mix(c.raised, c.label, 0.22);
  const ink = o.ink ?? (o.bg ? c.bgDeep : c.label);
  const w = Math.max(26, text.length * size * 0.66 + 14);
  const h = size + 9;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x - w / 2 - 4, y - h / 2 - 1, w + 8, h + 8, 10);   // the cushion is the bigger shape
  ctx.fillStyle = darken(bg, 0.42);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 7);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.font = font(c, 800, size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
  return { w, h };
}

// -- The sugar and the phosphate ------------------------------------------------

/** Ribose: a regular pentagon, C1' at the top where the base goes. */
export const SUGAR = {
  atoms: [
    { el: 'C', k: "C1'", x: 0.000, y: -1.000 },
    { el: 'O', k: "O4'", x: 0.951, y: -0.309 },
    { el: 'C', k: "C4'", x: 0.588, y: 0.809 },
    { el: 'C', k: "C3'", x: -0.588, y: 0.809 },
    { el: 'C', k: "C2'", x: -0.951, y: -0.309 },
  ],
  c5: { x: 1.30, y: 1.42 },
  oh: [
    { at: "C2'", ux: -0.951, uy: -0.309 },
    { at: "C3'", ux: -0.588, uy: 0.809 },
  ],
};

/** o: { x, y, s, t, k, dx, dy, rot, alpha, dim, face, groups, bob, ph } */
export function drawSugar(ctx, c, o) {
  const s = o.s ?? 30;
  const e = outBack(o.k ?? 1);
  const t = o.t ?? 0;
  const bob = o.bob ? Math.sin(t * 1.7 + (o.ph ?? 0)) * 2 : 0;
  const col = mix(c.raised, c.label, 0.2);
  const k = 1 - e;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.dim) ctx.globalAlpha *= 0.45;
  ctx.translate(o.x + (o.dx ?? 0) * s * k, o.y + (o.dy ?? 0) * s * k + bob);
  ctx.rotate((o.rot ?? 0) * k);
  ctx.scale(e, e);
  const ring = () => {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const p = SUGAR.atoms[i], q = SUGAR.atoms[(i + 1) % 5];
      if (i === 0) ctx.moveTo(p.x * s, p.y * s);
      ctx.lineTo(q.x * s, q.y * s);
    }
    ctx.closePath();
  };
  ring();
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.save();
  ctx.translate(0, 4);
  ring();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.32);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
  if (s >= 20) drawFace(ctx, c, 0, s * 0.12, s * 0.52, col, o.face ?? 'happy');
  // the 5' carbon, the one the phosphate tail hangs from
  const c4 = SUGAR.atoms[2];
  drawBond(ctx, c, c4.x * s, c4.y * s, SUGAR.c5.x * s, SUGAR.c5.y * s, s);
  const c5r = nodeR(s);
  ctx.beginPath();
  ctx.arc(SUGAR.c5.x * s, SUGAR.c5.y * s + 2.5, c5r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(SUGAR.c5.x * s, SUGAR.c5.y * s, c5r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  const op = SUGAR.atoms[1];
  ctx.beginPath();
  ctx.arc(op.x * s, op.y * s, Math.max(3, s * 0.11), 0, Math.PI * 2);
  ctx.fillStyle = c.water;
  ctx.fill();
  if (o.groups) {
    for (const g of SUGAR.oh) {
      const a = SUGAR.atoms.find((p) => p.k === g.at);
      const fx = a.x * s, fy = a.y * s;
      const tx = fx + g.ux * s * 0.6, ty = fy + g.uy * s * 0.6;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.strokeStyle = alpha(c.stroke, 0.95);
      ctx.lineWidth = 3;
      ctx.stroke();
      drawTag(ctx, c, 'OH', tx, ty);
    }
  }
  ctx.restore();
}

/** Where the phosphate chain sits, in sugar-local units. */
export const TAIL = {
  c5: SUGAR.c5,
  p1: { x: 2.42, y: 1.15 },
  step: 1.44,
  oxy: [{ x: -0.72, y: 0 }, { x: 0.72, y: 0 }, { x: 0, y: -0.72 }, { x: 0, y: 0.72 }],
};

export function pHome(k) {
  return { x: TAIL.p1.x + TAIL.step * (k - 1), y: TAIL.p1.y };
}

/**
 * A phosphate: a phosphorus with four oxygens, carrying the negative charge
 * that makes a chain of three a stored fall. o: { x, y, s, k, dx, dy, alpha,
 * dim, left (also draw the left oxygen), charge, face }
 */
export function drawPhosphate(ctx, c, o) {
  const s = o.s ?? 30;
  const e = outBack(o.k ?? 1);
  const k = 1 - e;
  const col = c.warning;
  const r = Math.max(5, s * 0.29);
  const ro = Math.max(3.5, s * 0.16);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.dim) ctx.globalAlpha *= 0.45;
  ctx.translate(o.x + (o.dx ?? 0) * s * k, o.y + (o.dy ?? 0) * s * k);
  ctx.scale(e, e);
  const list = o.left === false ? TAIL.oxy.slice(1) : TAIL.oxy;
  for (const p of list) {
    const ox = p.x * s, oy = p.y * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ox, oy);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = Math.max(2, s * 0.07);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ox, oy + 2.5, ro, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.water, 0.42);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ox, oy, ro, 0, Math.PI * 2);
    ctx.fillStyle = c.water;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -r * 0.3, -r * 0.34, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  if (s >= 18) drawFace(ctx, c, 0, r * 0.06, r * 1.25, col, o.face ?? 'happy');
  const showCharge = o.charge !== false && e > 0.62;
  const m = Math.max(6, s * 0.16);
  const my = s * 1.12;
  if (showCharge) {
    ctx.beginPath();
    ctx.arc(0, my + 2.5, m, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bad, 0.42);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, my, m, 0, Math.PI * 2);
    ctx.fillStyle = c.bad;
    ctx.fill();
  }
  ctx.restore();
  if (showCharge) {
    const px = o.x + (o.dx ?? 0) * s * (1 - e);
    const py = o.y + (o.dy ?? 0) * s * (1 - e) + my * e;
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    if (o.dim) ctx.globalAlpha *= 0.45;
    rr(ctx, px - m * 0.52, py - m * 0.15, m * 1.04, m * 0.3, m * 0.15);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.restore();
  }
}

/** Two dots and a mouth: the face every soft piece in this lesson carries. */
export function drawFace(ctx, c, x, y, s, col, mood = 'happy') {
  const ink = darken(col, 0.72);
  const er = Math.max(1.6, s * 0.17);
  const ex = s * 0.3, ey = -s * 0.04;
  for (const sg of [-1, 1]) {
    if (mood === 'squint') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(2, s * 0.09);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + sg * ex - er, y + ey + er * 0.4);
      ctx.lineTo(x + sg * ex + er, y + ey - er * 0.4);
      ctx.stroke();
    } else {
      ellipse(ctx, x + sg * ex, y + ey, er, er * 1.15);
      ctx.fillStyle = ink;
      ctx.fill();
      if (mood === 'wow') {
        ellipse(ctx, x + sg * ex + er * 0.3, y + ey - er * 0.3, er * 0.42, er * 0.46);
        ctx.fillStyle = lighten(col, 0.85);
        ctx.fill();
      }
    }
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(2, s * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'squint') ctx.arc(x, y + s * 0.34, s * 0.16, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (mood === 'wow') { ellipse(ctx, x, y + s * 0.3, s * 0.14, s * 0.14); ctx.fillStyle = ink; ctx.fill(); }
  else ctx.arc(x, y + s * 0.2, s * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

/** A plain connector between two points, in the bench's ink. */
export function drawBond(ctx, c, x0, y0, x1, y1, s) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = alpha(c.stroke, 0.95);
  ctx.lineWidth = Math.max(2, s * 0.07);
  ctx.stroke();
}

// -- The whole nucleotide -------------------------------------------------------

/**
 * Base + sugar + n phosphates, each piece able to fly in on its own.
 * o: { code, nP, x, y, s, t, groups, letters, face, alpha, dim, charge,
 *      k: { base, sugar, p: [k1, k2, k3] }, bob, ph, hot }
 */
export function drawNucleotide(ctx, c, o) {
  const s = o.s ?? 30;
  const k = o.k ?? {};
  const bx = baseHome(o.code);
  const hx = o.x, hy = o.y;
  const a = attachOf(o.code);
  const c1 = { x: hx + SUGAR.atoms[0].x * s, y: hy + SUGAR.atoms[0].y * s };
  const axy = { x: hx + (bx.x + a.x) * s, y: hy + (bx.y + a.y) * s };
  drawBase(ctx, c, {
    code: o.code, x: hx + bx.x * s, y: hy + bx.y * s, s, t: o.t, k: k.base ?? 1,
    dx: 2.0, dy: -1.1, rot: -0.5, groups: o.groups, letters: o.letters, face: o.face,
    alpha: o.alpha, dim: o.dim, hot: o.hot, bob: o.bob, ph: o.ph,
  });
  if (o.bonds !== false) drawBond(ctx, c, c1.x, c1.y, axy.x, axy.y, s);
  drawSugar(ctx, c, {
    x: hx, y: hy, s, t: o.t, k: k.sugar ?? 1, alpha: o.alpha, dim: o.dim,
    face: o.face, groups: o.groups, bob: o.bob, ph: o.ph,
  });
  const c5 = { x: hx + SUGAR.c5.x * s, y: hy + SUGAR.c5.y * s };
  for (let i = 1; i <= o.nP; i++) {
    const kk = (k.p ?? [])[i - 1] ?? 1;
    const ph = pHome(i);
    const px = hx + ph.x * s, py = hy + ph.y * s;
    const e = outBack(kk);
    const fx = px + s * 1.4 * (1 - e);
    const fy = py + s * 0.8 * (1 - e);
    if (i === 1) drawBond(ctx, c, c5.x, c5.y, fx - s * 0.5, py, s);
    else drawBond(ctx, c, px - s * 1.3, py, fx - s * 0.5, fy, s);
    drawPhosphate(ctx, c, {
      x: fx, y: fy, s, t: o.t, k: kk, alpha: o.alpha, dim: o.dim,
      left: i === 1, charge: o.charge, face: o.face,
    });
  }
}

/** The local extent of a whole nucleotide, in sugar-local units (for layout). */
export function nucBox(code, nP) {
  const bx = baseHome(code);
  const b = ringOf(code);
  let x0 = bx.x - 1.35, x1 = bx.x + 1.35, y0 = bx.y - 1.5, y1 = bx.y + 1.5;
  for (const a of b.atoms) {
    x0 = Math.min(x0, bx.x + a.x - 0.4);
    x1 = Math.max(x1, bx.x + a.x + 0.4);
    y0 = Math.min(y0, bx.y + a.y - 0.4);
    y1 = Math.max(y1, bx.y + a.y + 0.4);
  }
  x0 = Math.min(x0, -1.4);
  y0 = Math.min(y0, -1.4);
  if (nP > 0) {
    const last = pHome(nP);
    x1 = Math.max(x1, last.x + 1.0);
    y1 = Math.max(y1, last.y + 1.45);
  }
  return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
}

/** One small nucleotide for a chain: sugar, base above, phosphate right. */
export function drawUnit(ctx, c, x, y, s, code, o = {}) {
  const b = baseHome(code);
  const face = o.face ?? 'happy';
  const common = { t: o.t, k: o.k ?? 1, alpha: o.alpha, dim: o.dim, bob: o.bob, ph: o.ph };
  drawBase(ctx, c, { code, x, y: y + b.y * s, s, letters: false, ...common });
  drawSugar(ctx, c, { x, y, s, face, ...common });
  if (o.p !== false) {
    drawPhosphate(ctx, c, {
      x: x + TAIL.p1.x * s, y: y + TAIL.p1.y * s, s, face, left: true, charge: false, ...common,
    });
  }
}

// -- Bench furniture ------------------------------------------------------------

/**
 * Warm kitchen wall, an upper plank for the rings waiting to be used, and the
 * wooden worktop the lesson's bench actually is.
 */
export function drawBenchBackdrop(ctx, c, o = {}) {
  drawWall(ctx, c);
  if (o.upper != null) drawShelf(ctx, c, o.upperX0 ?? 24, o.upperX1 ?? 424, o.upper);
  drawWorktop(ctx, c, o.bench ?? 470);
}

/**
 * The leather mat the work is done on: a warm panel with a cushion and a
 * stitched seam, so the middle of the bench is not a bare patch of wall.
 */
export function drawMat(ctx, c, x, y, w, h) {
  const col = mix(c.bgSurface, c.wood, 0.18);
  ctx.save();
  rr(ctx, x, y + 6, w, h, 14);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = alpha(darken(col, 0.32), 0.9);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 7]);
  rr(ctx, x + 10, y + 10, w - 20, h - 20, 9);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** A wooden worktop: a flat band, a cushion under its lip, and two grain seams. */
export function drawWorktop(ctx, c, y = 470) {
  const wood = mix(c.wood, c.bgSurface, 0.25);
  const h = H - y;
  ctx.save();
  rr(ctx, 0, y + 6, W, h, 10);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fill();
  rr(ctx, 0, y, W, h, 10);
  ctx.fillStyle = wood;
  ctx.fill();
  rr(ctx, 6, y + 3, W - 12, 7, 4);
  ctx.fillStyle = lighten(wood, 0.28);
  ctx.fill();
  ctx.strokeStyle = alpha(darken(wood, 0.3), 0.9);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (const sy of [y + 30, y + 42]) {
    ctx.moveTo(18, sy);
    ctx.lineTo(W - 18, sy);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * The shape a piece has to fill: the ring's own outline, dashed and faint, so
 * the empty socket is the size of the thing that belongs in it.
 */
export function drawGhostBase(ctx, c, code, x, y, s, o = {}) {
  const r = ringOf(code);
  const at = (n) => {
    const p = r.atoms.find((a) => a.k === n);
    return { x: x + p.x * s, y: y + p.y * s };
  };
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 0.4;
  ctx.strokeStyle = c[baseOf(code).col];
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  for (const [p, q] of r.edges) {
    ctx.moveTo(at(p).x, at(p).y);
    ctx.lineTo(at(q).x, at(q).y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/**
 * An empty socket: the shape a piece has to be snapped into. A dashed ring
 * with a cross in the middle, so the hole is obvious before anything is there.
 */
export function drawSocket(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.accent;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  if (o.bond) {
    ctx.beginPath();
    ctx.moveTo(o.bond[0], o.bond[1]);
    ctx.lineTo(o.bond[2], o.bond[3]);
    ctx.strokeStyle = alpha(col, 0.75);
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, col, 0.16);
  ctx.fill();
  ctx.strokeStyle = alpha(col, 0.9);
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = alpha(col, 0.95);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const k = r * 0.4;
  ctx.beginPath();
  ctx.moveTo(x - k, y);
  ctx.lineTo(x + k, y);
  ctx.moveTo(x, y - k);
  ctx.lineTo(x, y + k);
  ctx.stroke();
  ctx.restore();
}

/** The brass plate the bench reads a name out on. o: { kicker, sub, col, pop } */
export function drawNamePlate(ctx, c, x, y, w, text, o = {}) {
  const h = o.sub ? 80 : 62;
  const pop = o.pop ?? 1;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(pop, pop);
  ctx.translate(-(x + w / 2), -(y + h / 2));
  rr(ctx, x - 5, y + 5, w + 10, h + 10, 14);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = mix(c.bgSurface, o.col ?? c.warning, 0.15);
  ctx.fill();
  ctx.strokeStyle = alpha(o.col ?? c.warning, 0.95);
  ctx.lineWidth = 3;
  ctx.stroke();
  pill(ctx, c, o.kicker ?? 'the bench says', x + w / 2, y + 19, { bg: o.col ?? c.warning, size: 14 });
  // a long name shrinks to sit inside the plate rather than run off its edge
  let size = o.size ?? 17;
  ctx.font = font(c, 800, size, true);
  while (size > 11 && ctx.measureText(text).width > w - 18) {
    size -= 1;
    ctx.font = font(c, 800, size, true);
  }
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 44);
  if (o.sub) {
    ctx.fillStyle = c.label;
    ctx.font = font(c, 700, 14);
    ctx.fillText(o.sub, x + w / 2, y + 67);
  }
  ctx.restore();
}

/** A small state chip, top left: what is on the bench right now. */
export function drawStateChip(ctx, c, text, col) {
  pill(ctx, c, text, 20, 32, { bg: col ?? c.raised, ink: col ? c.bgDeep : c.label, size: 15, align: 'left' });
}

// -- The observe scene's model ---------------------------------------------------

/** What the learner has named so far, and how the tail is doing. */
export class Bench {
  constructor() {
    this.reset();
  }

  reset() {
    this.base = null;
    this.nP = 0;
    this.named = [];
    this.k = { base: 0, sugar: 1, p: [0, 0, 0] };
    this.spent = false;
    this.spentT = 0;
    this.done = -1;
  }

  get name() {
    return this.base ? nameFor(this.base, this.nP) : '';
  }

  /**
   * Snap a ring onto the sugar, or swap the one already on. The rest of the
   * nucleotide stays put: swapping the ring is the whole of what the slide
   * asks for, so the phosphate the learner already chained stays chained.
   */
  snap(code) {
    if (this.base === code) return this.base;
    this.base = code;
    this.k = { base: 0, sugar: 1, p: this.k.p.map(() => 1) };
    return this.base;
  }

  /** Chain one more phosphate onto the tail; three is the most there is. */
  addPhosphate() {
    if (!this.base || this.nP >= 3) return false;
    this.nP++;
    this.k.p[this.nP - 1] = 0;
    return true;
  }

  /** Let the end phosphate go: the fall the slide calls a stored fall. */
  spend() {
    if (!this.base || this.nP !== 3 || this.spent) return false;
    this.spent = true;
    this.spentT = 0;
    return true;
  }

  /**
   * A name is read only once the whole unit is there - a ring on one side of
   * the sugar and a phosphate on the other - which is what the slide asks the
   * learner to do before reading.
   */
  note() {
    if (this.base && this.nP >= 1 && !this.named.includes(this.base) && this.k.base >= 1) {
      this.named.push(this.base);
      if (this.named.length >= BASES.length) this.done = 0;
    }
  }

  allNamed() {
    return this.named.length >= BASES.length;
  }

  step(d) {
    if (this.base && this.k.base < 1) this.k.base = Math.min(1, this.k.base + d / 0.55);
    for (let i = 0; i < this.k.p.length; i++) {
      if (this.k.p[i] < 1) this.k.p[i] = Math.min(1, this.k.p[i] + d / 0.5);
    }
    if (this.spent) this.spentT = Math.min(1, this.spentT + d / 1.15);
    if (this.done >= 0) this.done = Math.min(60, this.done + d);
  }

  busy() {
    return (this.base != null && this.k.base < 1)
      || this.k.p.some((v) => v < 1)
      || (this.spent && this.spentT < 1);
  }
}

// -- The crowded tail ------------------------------------------------------------

/** Yesterday's three-phosphate chain, and the fall when the end one lets go. */
export class Tail {
  constructor() {
    this.reset();
  }

  reset() {
    this.n = 3;
    this.t = 0;
    this.released = false;
  }

  release() {
    if (this.released || this.n < 2) return false;
    this.released = true;
    return true;
  }

  step(d) {
    if (this.released && this.t < 1) this.t = Math.min(1, this.t + d / 1.1);
  }

  /** How many phosphates are still on the sugar. */
  get left() {
    return this.released ? 2 : this.n;
  }

  /** How far the released phosphate has gone, in pixels from the third slot. */
  flyOffset() {
    return outBack(this.t);
  }

  busy() {
    return this.released && this.t < 1;
  }
}

// -- The one-base world's chain ----------------------------------------------------

/** A short chain of nucleotides: the preview the one-base slide asks for. */
export class Chain {
  constructor(o = {}) {
    this.letters = o.letters ?? ['A', 'G', 'C', 'U', 'C', 'A', 'G', 'U'];
    this.same = o.same ?? false;
    this.n = o.n ?? 6;
    this.k = 0;
  }

  get codes() {
    return Array.from({ length: this.n }, (_, i) => (this.same ? 'A' : this.letters[i % this.letters.length]));
  }

  get built() {
    return Math.min(this.n, Math.floor(this.k * (this.n + 0.7)));
  }

  step(d) {
    if (this.k < 1) this.k = Math.min(1, this.k + d / 1.7);
  }

  reset() {
    this.k = 0;
  }

  busy() {
    return this.k < 1;
  }
}
