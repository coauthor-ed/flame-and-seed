/**
 * BondCensusKit - the model and the drawings behind BondCensusScene (L02-04-05
 * s02, "Ledger duel II"). The Lens walks through one of Ajji's three samples -
 * diya oil, a sliver of live moong seed, a sliver of boiled moong seed - tagging
 * every grip it passes, and the census counts the grips by type: shared pairs,
 * polar bonds, hydrogen bonds, ions, dispersion contacts.
 *
 * The proportions in CENSUS are the scene's own, each row against its own hundred, as the Lens line
 * asks: a proportion, never a total. The crowd drawn inside the lens is a
 * SAMPLE of that field, not the field itself - it carries one representative
 * grip of every kind that is present, so the rare ones (ions) can be seen at
 * all, and the bars report the census, not the marks. The live and boiled
 * fields are the same field turned, so their censuses are identical by
 * construction: boiling moves the grips, it does not change the count.
 *
 * The three samples and their drawings are reused from L01-05-05/BurnAllKit.js
 * (Ledger duel I), so they are the same objects this course has been looking at.
 * Not a scene: no class export.
 */
import {
  alpha, mix, lighten, darken, font, rr, ellipse, pill, sparkle,
} from '../shared/StoryKit.js';
import { atomCol } from '../shared/TugKit.js';
import { SAMPLES, drawSample, tickMark } from '../L01-05-05/BurnAllKit.js';

export { drawSample, tickMark };

// -- The census ------------------------------------------------------------------

/** The five grip types the slide names, in the order the slide names them. */
export const GRIPS = [
  { id: 'shared', name: 'shared pairs', col: 's2' },
  { id: 'polar', name: 'polar bonds', col: 's6' },
  { id: 'hbond', name: 'hydrogen bonds', col: 's1' },
  { id: 'ion', name: 'ions', col: 's4' },
  { id: 'disp', name: 'dispersion', col: 's5' },
];
export const GRIP_IDS = GRIPS.map((g) => g.id);
export const GRIP = Object.fromEntries(GRIPS.map((g) => [g.id, g]));
export const gripCol = (c, id) => c[GRIP[id].col];

/**
 * The five counts the Lens reports for one sample, each row against its own
 * hundred - they are five separate censuses of the same pass, not five parts of
 * one total, and the card says so. A condensed sample has far more intermolecular
 * contacts than covalent bonds, so no five proportions summing to 100 can be
 * literally true of both the oil and the seed at once. Oil: almost all shared
 * pairs, barely polar, held to itself by dispersion alone, no hydrogen bonds and
 * no ions. The seeds: shared pairs everywhere, a great many polar bonds (a
 * glucose residue is half oxygen, and a seed is mostly glucose), a great many
 * hydrogen bonds - the starch's own -OH groups, plus the little water a dry seed
 * carries - and a sprinkling of ions. Boiling changes none of the totals.
 */
export const CENSUS = {
  oil: { shared: 88, polar: 5, hbond: 0, ion: 0, disp: 7 },
  live: { shared: 43, polar: 40, hbond: 13, ion: 1, disp: 3 },
  boiled: { shared: 43, polar: 40, hbond: 13, ion: 1, disp: 3 },
};

/** Slide order: the oil, the live seed, the boiled seed. */
export const ORDER = ['oil', 'live', 'boiled'];
export const nameOf = (id) => SAMPLES[id].name;
export const zero = () => ({ shared: 0, polar: 0, hbond: 0, ion: 0, disp: 0 });

// -- Layout (680 x 520 design space) ---------------------------------------------

/** The Lens over the bench, beats 1-3. r is the field radius; the rim adds 14. */
export const LENS = { x: 166, y: 268, r: 68 };
/** The Lens, smaller, parked beside the comparison on beat 4. */
export const LENS4 = { x: 86, y: 112, r: 42 };
/** The field is drawn in a circle of this radius and scanned top to bottom. */
export const FIELD_R = 68;
/** The three sample cards down the left of beats 1-3. */
export const CARDS = [10, 116, 222].map((x) => ({ x0: x, x1: x + 100, cx: x + 50, y0: 22, y1: 106 }));
/** The census card, beats 1-3. */
export const CARD = { x: 348, y: 24, w: 318, h: 410 };
export const CARD_ROWS = [116, 176, 236, 296, 356];
export const BAR_X = CARD.x + 18, BAR_W = 200;
/** The comparison matrix, beat 4. */
export const COLS = [166, 336, 506].map((x) => ({ x, cx: x + 75, bx: x + 5, bw: 104, nx: x + 145 }));
export const ROWS4 = [236, 288, 340, 392, 444];
export const LABEL_X = 14;

/** Seconds. */
export const WALK_S = 3.4;      // the Lens crossing the field, top to bottom
export const TAG_S = 0.5;       // one tag flying from a grip to its census row
export const CMP_S = 1.9;       // the three columns drawing themselves in
export const VERDICT_S = 1.35;  // when the two seed columns are marked the same

// -- The magnified field ----------------------------------------------------------
// A field is { atoms, grips }. Every grip names two atoms, so the whole field can
// be turned (boiled seed) and the grips travel with their atoms.

const zig = (x, y, n, dx, amp) => Array.from({ length: n }, (_, i) => ({ x: x + i * dx, y: y + (i % 2 ? -amp : amp) }));

function addChain(f, pts, syms) {
  const i0 = f.atoms.length;
  pts.forEach((p, i) => f.atoms.push({ sym: syms?.[i] ?? 'C', x: p.x, y: p.y }));
  for (let i = 1; i < pts.length; i++) {
    const polar = !!syms && syms[i] === 'O' && syms[i - 1] === 'C' && i === pts.length - 1;
    f.grips.push({ type: polar ? 'polar' : 'shared', a: i0 + i - 1, b: i0 + i });
  }
  return i0;
}

/** A bent water molecule: the O aims at its neighbour, so one H points at it. */
function addWater(f, x, y, aim) {
  const o = f.atoms.length;
  f.atoms.push({ sym: 'O', x, y, r: 9, face: true });
  const hs = [];
  for (const s of [-1, 1]) {
    const a = aim + s * 0.91;                      // 104 degrees apart, as the lesson showed
    hs.push(f.atoms.length);
    f.atoms.push({ sym: 'H', x: x + Math.cos(a) * 13, y: y + Math.sin(a) * 13, r: 5.5, grp: 'w' });
  }
  return { o, hs };
}

/** A charged group: an atom-sized blob with a charge badge and a face. */
function addIon(f, sym, label, charge, x, y) {
  const i = f.atoms.length;
  f.atoms.push({ sym, label, charge, x, y, r: 10, face: true, grp: 'i' });
  return i;
}

function oilField() {
  const f = { atoms: [], grips: [] };
  const a = addChain(f, zig(-48, -30, 7, 15, 7), ['C', 'C', 'C', 'C', 'C', 'C', 'O']);
  const b = addChain(f, zig(-54, 2, 8, 15, 6));
  const d = addChain(f, zig(-48, 32, 7, 15, 6));
  f.grips.push({ type: 'disp', a: a + 4, b: b + 4 });
  f.grips.push({ type: 'disp', a: b + 2, b: d + 2 });
  return f;
}

function liveField() {
  const f = { atoms: [], grips: [] };
  // Two carbon chains and a short third one: fourteen shared pairs.
  const a = addChain(f, zig(-50, -40, 8, 14, 6));
  const b = addChain(f, zig(-30, -14, 6, 14, 5));
  const d = addChain(f, zig(0, 20, 3, 15, 5));
  // Three polar bonds: a C-N off the backbone, a C-O at each chain's head.
  const n = f.atoms.length;
  f.atoms.push({ sym: 'N', x: -8, y: -58, r: 8 });
  f.grips.push({ type: 'polar', a: a + 3, b: n });
  const o = f.atoms.length;
  f.atoms.push({ sym: 'O', x: 52, y: -26, r: 8 });
  f.grips.push({ type: 'polar', a: b + 5, b: o });
  const o2 = f.atoms.length;
  f.atoms.push({ sym: 'O', x: -44, y: -2, r: 8 });
  f.grips.push({ type: 'polar', a: b, b: o2 });
  // Three waters and the three hydrogen bonds between them.
  const w1 = addWater(f, -30, 40, Math.atan2(6, 24));
  const w2 = addWater(f, -6, 46, Math.atan2(-6, -24));
  const w3 = addWater(f, 16, 36, Math.atan2(10, -22));
  f.grips.push({ type: 'hbond', a: w1.hs[0], b: w2.o });
  f.grips.push({ type: 'hbond', a: w2.hs[0], b: w1.o });
  f.grips.push({ type: 'hbond', a: w3.hs[0], b: w2.o });
  // One ion pair: potassium, and a phosphate group carrying phosphorus.
  const k = addIon(f, 'K', 'K', '+', -46, 22);
  const p = addIon(f, 'P', 'PO4', '\u2212', -22, 14);
  f.grips.push({ type: 'ion', a: k, b: p });
  // One dispersion contact, where a chain leans on the water.
  f.grips.push({ type: 'disp', a: d, b: w1.o });
  return f;
}

/** The boiled seed's field: the same grips, turned, with the waters moved apart. */
function boiledField() {
  const f = liveField();
  const ca = Math.cos(0.45), sa = Math.sin(0.45);
  for (const at of f.atoms) {
    const x = at.x * ca - at.y * sa, y = at.x * sa + at.y * ca;
    at.x = x + (at.grp === 'w' ? 5 : at.grp === 'i' ? -5 : 0);
    at.y = y + (at.grp === 'w' ? -4 : at.grp === 'i' ? 4 : 0);
  }
  return f;
}

const FIELDS = { oil: oilField, live: liveField, boiled: boiledField };

/** The field for one sample, with its grips sorted into the order the Lens meets them. */
export function loadField(id) {
  const f = FIELDS[id]();
  f.grips.forEach((g, i) => { g.i = i; });
  const order = f.grips.map((g) => {
    const A = f.atoms[g.a], B = f.atoms[g.b];
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    // The scan crosses top to bottom, and along a row it walks left to right, so
    // grips that share a row are met one at a time rather than all at once.
    return { i: g.i, y: my + mx * 0.15, mx, my };
  }).sort((p, q) => p.y - q.y);
  return { atoms: f.atoms, grips: f.grips, order, total: f.grips.length, counts: counts(f) };
}

function counts(f) {
  const out = zero();
  for (const g of f.grips) out[g.type]++;
  return out;
}

// -- Drawing the field -------------------------------------------------------------

function atomDot(ctx, c, at, k, t) {
  const r = (at.r ?? (at.sym === 'H' ? 6.5 : 9.5)) * k;
  const col = at.label ? mix(atomCol(c, at.sym), c.raised, 0.35) : atomCol(c, at.sym);
  ctx.beginPath();
  ctx.arc(at.x, at.y + 2.5 * k, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, at.x - r * 0.34, at.y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  if (at.face && r >= 5.4) {
    const ink = darken(col, 0.8);
    for (const s of [-1, 1]) {
      ellipse(ctx, at.x + s * r * 0.32, at.y - r * 0.06, r * 0.1, r * 0.13);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(at.x, at.y + r * 0.28, r * 0.22, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

const midOf = (A, B) => ({ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 });

/** A double-headed arrow: what an ion pair looks like across a gap. */
function ionArrow(ctx, c, A, B, k, col) {
  const m = midOf(A, B);
  const dx = B.x - A.x, dy = B.y - A.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const nx = -uy, ny = ux;
  const half = len / 2 - 9 * k;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const sx = m.x - ux * half * s, sy = m.y - uy * half * s;
    const ex = m.x + ux * half * s, ey = m.y + uy * half * s;
    const qx = ex - ux * 5 * k, qy = ey - uy * 5 * k;
    ctx.beginPath();
    ctx.moveTo(sx + nx * 3 * k, sy + ny * 3 * k);
    ctx.lineTo(qx + nx * 3 * k, qy + ny * 3 * k);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(qx + nx * 4.5 * k, qy + ny * 4.5 * k);
    ctx.moveTo(ex, ey);
    ctx.lineTo(qx - nx * 4.5 * k, qy - ny * 4.5 * k);
    ctx.stroke();
  }
  ctx.restore();
}

/** A wavering contact: what a dispersion grip looks like between two molecules. */
function waveLine(ctx, c, A, B, k, col) {
  const dx = B.x - A.x, dy = B.y - A.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(A.x, A.y);
  for (let i = 1; i <= 3; i++) {
    const u = i / 3;
    const s = i === 3 ? 0 : (i % 2 ? 4.5 : -4.5) * k;
    ctx.lineTo(A.x + dx * u + nx * s, A.y + dy * u + ny * s);
  }
  ctx.stroke();
  ctx.restore();
}

/** One grip: the bar, dotted pull, double arrow or wavering contact between two atoms. */
function drawGrip(ctx, c, g, A, B, k, tagged) {
  const col = tagged ? gripCol(c, g.type) : mix(c.labelMuted, c.bgDeep, 0.15);
  if (g.type === 'shared' || g.type === 'polar') {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 5 * (k > 0.7 ? 1 : 0.9);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(B.x, B.y);
    ctx.stroke();
    if (g.type === 'polar') {
      // The shared pair sits nearer the atom that pulls harder.
      const d = Math.hypot(B.x - A.x, B.y - A.y) || 1;
      const u = 0.66;
      const px = A.x + (B.x - A.x) * u, py = A.y + (B.y - A.y) * u;
      const ux = (B.x - A.x) / d, uy = (B.y - A.y) / d;
      const s = 4.5 * k;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(px + ux * s, py + uy * s);
      ctx.lineTo(px - uy * s * 0.7 - ux * s * 0.4, py + ux * s * 0.7 - uy * s * 0.4);
      ctx.lineTo(px + uy * s * 0.7 - ux * s * 0.4, py - ux * s * 0.7 - uy * s * 0.4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (g.type === 'hbond') {
    ctx.save();
    ctx.setLineDash([3 * k, 4 * k]);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(B.x, B.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else if (g.type === 'ion') {
    ionArrow(ctx, c, A, B, k, col);
  } else {
    waveLine(ctx, c, A, B, k, col);
  }
  if (!tagged) return;
  const m = midOf(A, B);
  ctx.save();
  ctx.strokeStyle = gripCol(c, g.type);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(m.x, m.y, 9 * k, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  sparkle(ctx, m.x + 8 * k, m.y - 8 * k, 3.5 * k, gripCol(c, g.type));
}

/**
 * The magnified crowd, clipped to the Lens. o: { t, k, tagged (Set of grip index),
 * scanY (0..1 of the crossing) }.
 */
export function drawField(ctx, c, field, cx, cy, k, t, o = {}) {
  const R = FIELD_R * k;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();
  // The magnified field: a deep, slightly cool disc, so the atoms read on it.
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.13);
  ctx.fill();
  const P = (a) => ({ x: cx + a.x * k, y: cy + a.y * k });
  // The scan band the Lens is walking with, drawn under the grips.
  if (o.scanY != null) {
    const y = cy - R + o.scanY * 2 * R;
    ctx.fillStyle = alpha(c.accent, 0.13);
    ctx.fillRect(cx - R, y - 7 * k, R * 2, 14 * k);
    ctx.strokeStyle = alpha(c.accent, 0.85);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - R, y);
    ctx.lineTo(cx + R, y);
    ctx.stroke();
  }
  const tagged = o.tagged ?? new Set();
  for (const g of field.grips) drawGrip(ctx, c, g, P(field.atoms[g.a]), P(field.atoms[g.b]), k, tagged.has(g.i));
  for (const at of field.atoms) {
    const p = P(at);
    atomDot(ctx, c, { ...at, x: p.x, y: p.y }, k, t);
    // A charge is a badge on the group, drawn to scale with the field.
    if (at.charge) {
      const col = at.charge === '+' ? c.s6 : c.s1;
      const bx = p.x, by = p.y - at.r * k - 8 * k, br = 7.5 * k;
      ctx.beginPath();
      ctx.arc(bx, by + 1.5 * k, br, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.save();
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const u = 3.1 * k;
      if (at.charge === '+') {
        ctx.moveTo(bx - u, by); ctx.lineTo(bx + u, by);
        ctx.moveTo(bx, by - u); ctx.lineTo(bx, by + u);
      } else {
        ctx.moveTo(bx - u * 1.1, by); ctx.lineTo(bx + u * 1.1, by);
      }
      ctx.stroke();
      ctx.restore();
    }
  }
  // A crescent of glass over the top left: light, so it earns its softness.
  ctx.beginPath();
  ctx.arc(cx - R * 0.34, cy - R * 0.4, R * 0.72, Math.PI * 0.9, Math.PI * 1.55);
  ctx.strokeStyle = alpha(c.glass, 0.18);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/**
 * The brass Lens: a filled rim (never a fat stroke), a lip, a handle and a shine.
 * o.inside(cx, cy, R) draws the magnified field between the well and the shine.
 */
export function drawLensRig(ctx, c, cx, cy, R, t, o = {}) {
  const k = R / FIELD_R;
  const brass = mix(c.wood, c.warning, 0.4);
  if (o.handle !== false) {
    const a = 0.72;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * (R + 12 * k), cy + Math.sin(a) * (R + 12 * k));
    ctx.rotate(a);
    ctx.fillStyle = darken(brass, 0.45);
    rr(ctx, 4, -7 * k, 40 * k, 14 * k, 7 * k);
    ctx.fill();
    ctx.fillStyle = brass;
    rr(ctx, 0, -9 * k, 40 * k, 14 * k, 7 * k);
    ctx.fill();
    ctx.fillStyle = darken(c.waste, 0.25);
    rr(ctx, 24 * k, -8 * k, 17 * k, 12 * k, 6 * k);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy + 4, R + 14 * k, 0, Math.PI * 2);
  ctx.fillStyle = darken(brass, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, R + 14 * k, 0, Math.PI * 2);
  ctx.fillStyle = brass;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, R + 3 * k, 0, Math.PI * 2);
  ctx.fillStyle = darken(brass, 0.28);
  ctx.fill();
  // The well the glass sits in, then the field itself inside it.
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.1);
  ctx.fill();
  ctx.restore();
  o.inside?.(cx, cy, R);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R + 8 * k, Math.PI * 1.05, Math.PI * 1.6);
  ctx.strokeStyle = lighten(brass, 0.5);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  if (o.tag) pill(ctx, c, o.tag, cx, cy - R - 26, { bg: c.accent, size: 14 });
}

// -- The census card (beats 1-3) -----------------------------------------------------

/** A proportion bar: an empty track and a grip-coloured fill, on a cushion. */
export function gripBar(ctx, c, id, x, y, w, h, v) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.22);
  ctx.fill();
  const u = Math.max(0, Math.min(1, v / 100));
  if (u <= 0) return;
  const bw = Math.max(h, w * u);
  rr(ctx, x, y + 3, bw, h, h / 2);
  ctx.fillStyle = darken(gripCol(c, id), 0.35);
  ctx.fill();
  rr(ctx, x, y, bw, h, h / 2);
  ctx.fillStyle = gripCol(c, id);
  ctx.fill();
}

/**
 * The census for the sample being walked: five rows, a bar each, the proportion
 * printed once the walk is over. o: { id, tagged, drawn, revealed, grip, t }.
 */
export function drawCensus(ctx, c, o) {
  const { x, y, w, h } = CARD;
  rr(ctx, x, y + 5, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, nameOf(o.id), x + w / 2, y + 26, { bg: c.accent, size: 16 });
  pill(ctx, c, 'each row has its own hundred', x + w / 2, y + 52, { bg: c.labelMuted, size: 13 });
  GRIPS.forEach((g, i) => {
    const ry = CARD_ROWS[i];
    if (o.grip === g.id) {
      rr(ctx, x + 8, ry - 20, w - 16, 58, 9);
      ctx.fillStyle = mix(c.bgSurface, gripCol(c, g.id), 0.18);
      ctx.fill();
    }
    const n = o.drawn[g.id] || 0;
    const v = n ? (CENSUS[o.id][g.id] * Math.min(1, o.tagged[g.id] / n)) : 0;
    const r = pill(ctx, c, g.name, x + 18, ry, { bg: gripCol(c, g.id), size: 14, align: 'left' });
    gripBar(ctx, c, g.id, x + 18, ry + 18, BAR_W, 15, v);
    if (o.revealed) {
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 20, true);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(CENSUS[o.id][g.id]), x + w - 18, ry + 25);
    } else if (r) {
      // Untagged grips of a kind the field holds: a dashed slot the count will land in.
      ctx.save();
      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = alpha(c.labelMuted, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + w - 58, ry + 25);
      ctx.lineTo(x + w - 26, ry + 25);
      ctx.stroke();
      ctx.restore();
    }
  });
  return CARD;
}

// -- The comparison matrix (beat 4) ---------------------------------------------------

/**
 * Three columns, five rows, one sample each. o: { grip, marked, walked, grow, t }.
 * Returns the box of the two seed columns, so the scene can mark them the same.
 */
export function drawMatrix(ctx, c, o) {
  const g = Math.max(0, Math.min(1, o.grow));
  // Column headers.
  ORDER.forEach((id, ci) => {
    const col = COLS[ci];
    const q = Math.max(0, Math.min(1, g * 3 - ci));
    if (q <= 0) return;
    ctx.save();
    ctx.globalAlpha *= q;
    if (o.focus === id) {
      rr(ctx, col.x - 8, 158, 166, 300, 11);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.1);
      ctx.fill();
    }
    const bg = o.marked[id] ? (o.walked[id] ? c.good : c.accent) : c.labelMuted;
    pill(ctx, c, nameOf(id), col.cx, 176, { bg, size: 15 });
    if (o.marked[id]) tickMark(ctx, c, col.x + 12, 176, 10, c.good);
    ctx.restore();
  });
  // Rows: a label on the left, then each sample's bar and proportion.
  GRIPS.forEach((grip, ri) => {
    const ry = ROWS4[ri];
    if (o.grip === grip.id) {
      rr(ctx, 8, ry - 20, 664, 40, 9);
      ctx.fillStyle = mix(c.bgDeep, gripCol(c, grip.id), 0.16);
      ctx.fill();
    }
    const q = Math.max(0, Math.min(1, (g - 0.35) * 2.2 - ri * 0.12));
    if (q <= 0) return;
    ctx.save();
    ctx.globalAlpha *= q;
    pill(ctx, c, grip.name, LABEL_X, ry, { bg: gripCol(c, grip.id), size: 14, align: 'left' });
    ORDER.forEach((id, ci) => {
      const col = COLS[ci];
      if (!o.walked[id]) {
        ctx.save();
        ctx.setLineDash([5, 6]);
        rr(ctx, col.bx, ry - 13, col.bw, 26, 9);
        ctx.fillStyle = mix(c.bgSurface, c.raised, 0.5);
        ctx.fill();
        ctx.strokeStyle = alpha(c.labelMuted, 0.8);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        pill(ctx, c, 'not walked', col.cx, ry, { bg: c.labelMuted, size: 14 });
        return;
      }
      gripBar(ctx, c, grip.id, col.bx, ry - 8, col.bw, 15, CENSUS[id][grip.id]);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 18, true);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(CENSUS[id][grip.id]), col.nx, ry);
    });
    ctx.restore();
  });
  pill(ctx, c, 'each row on its own hundred', 664, 34, { bg: c.labelMuted, size: 13, align: 'right' });
  if (o.same) {
    rr(ctx, COLS[1].x - 8, 154, COLS[2].x + 158 - COLS[1].x, 302, 11);
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  return { x: COLS[1].x - 8, y: 154, w: COLS[2].x + 158 - COLS[1].x, h: 302 };
}

// -- The model ---------------------------------------------------------------------------

/**
 * What the Lens has found so far, one entry per sample. A walk runs the scan
 * across the field, tags every grip it passes, and flies a tag to the row that
 * kind belongs in; the row's bar is the census proportion for the share tagged.
 */
export class CensusApp {
  constructor() { this.reset(); }

  reset() {
    this.sample = 'oil';
    this.grip = 'shared';
    this.focus = null;
    this.cens = {};
    for (const id of ORDER) {
      this.cens[id] = { tagged: zero(), walked: false, marked: false, reveal: -1 };
    }
    this.walkId = null;
    this.rt = 0;
    this.tags = [];
    this.marked = new Set();
    this.field = null;
    this.fieldOf = null;
    this.order = [];
    this.next = 0;
  }

  get busy() { return this.walkId != null; }
  get walking() { return this.walkId; }
  /** 0..1 how far the scan has crossed the field, or null when nothing is walking. */
  get scanY() { return this.walkId == null ? null : Math.min(1, this.rt / WALK_S); }
  allWalked() { return ORDER.every((id) => this.cens[id].walked); }

  /** True once this sample's numbers have been printed: they stay printed. */
  isRevealed(id) { return this.cens[id].reveal >= 0; }

  begin(id) {
    if (this.busy) return false;
    this.sample = id;
    this.walkId = id;
    this.rt = 0;
    this.tags = [];
    this.marked = new Set();
    this.next = 0;
    this.field = loadField(id);
    this.fieldOf = id;
    this.order = this.field.order;
    this.cens[id].tagged = zero();
    return true;
  }

  /**
   * Count a sample as already walked, without the walk. The beat sequence walks
   * one sample per beat, so by any beat the earlier ones are done - a learner
   * who lands straight on this beat must see the same census the walk through
   * would have left, or the counts depend on how the learner got here.
   */
  assumeWalked(id) {
    const c = this.cens[id];
    if (c.walked) return;
    c.tagged = { ...loadField(id).counts };
    c.walked = true;
    c.marked = true;
    c.reveal = 0;
  }

  /**
   * Drop the scratch of a finished walk: the scan line, its tags and the set of
   * grips it had marked. Nothing on screen reads them once a walk is over, and
   * begin() fills them again, so a beat that mounts without one starts clean.
   */
  clearScan() {
    if (this.busy) return;
    this.rt = 0;
    this.tags = [];
    this.marked = new Set();
    this.next = 0;
  }

  /** Load a field without walking it, so a beat renders correctly on its own. */
  show(id) {
    if (this.busy) return false;
    if (this.fieldOf === id) return false;
    this.sample = id;
    this.field = loadField(id);
    this.fieldOf = id;
    this.order = this.field.order;
    this.next = 0;
    return true;
  }

  /** Advance d seconds. Returns 'walked' when a walk finishes, else null. */
  advance(d) {
    if (this.walkId == null) return null;
    const id = this.walkId;
    this.rt += d;
    const scan = this.scanY ?? 0;
    const edge = -FIELD_R + scan * 2 * FIELD_R;
    while (this.next < this.order.length && this.order[this.next].y <= edge) {
      const g = this.order[this.next];
      this.marked.add(g.i);
      this.tags.push({ type: this.field.grips[g.i].type, u: 0, mx: g.mx, my: g.my });
      this.next++;
    }
    for (const tg of this.tags) {
      tg.u += d / TAG_S;
      if (tg.u >= 1) this.cens[id].tagged[tg.type]++;
    }
    this.tags = this.tags.filter((tg) => tg.u < 1);
    if (this.rt >= WALK_S && !this.tags.length) {
      this.walkId = null;
      this.cens[id].walked = true;
      this.cens[id].marked = true;
      this.cens[id].reveal = 0;
      return 'walked';
    }
    return null;
  }
}
