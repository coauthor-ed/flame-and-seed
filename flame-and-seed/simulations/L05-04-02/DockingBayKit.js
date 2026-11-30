/**
 * DockingBayKit - the enzyme's docking bay of L05-04-02 (The docking bay). One
 * shared kit behind all three scenes of the folder:
 *
 *   HUMP / FRAGS      the readouts and the five fragments of the lesson's bin, and
 *                     the two bead proteins with their two different clefts
 *   Bay               the model. Offer a fragment: it flies in, seats, the pocket
 *                     closes as far as the shape allows, the link is strained, cut,
 *                     and the pieces float out. A fragment the pocket cannot grip
 *                     closes part way, stops, and is let go again. Nothing here
 *                     moves for ever, so a scene that waits on it comes to rest.
 *   drawBay           the folded bead protein and its cleft, closing on a fragment
 *   drawFrag          the fragments as balls and sticks; the alpha link and the
 *                     beta link leave the same atom in opposite directions
 *   Hump              the Hill from III.6 as a readout: the hump in open water and
 *                     the hump with the pocket closed, over a valley that never moves
 *   drawRecord        the running record of what was offered and what came of it
 *
 * The beads, their colours and their charges are the ones from IV.5
 * (L04-05-01/AminoKit), and the C shape of the fold is the one from IV.5's
 * FoldItKit, so the protein the learner met in the last book reads the same way
 * here. Not a scene: nothing here extends anything.
 */
import {
  W, H, alpha, mix, darken, lighten, rr, ellipse, font, pill, popAt, leader,
  outBack, drawWall, drawShelf, drawCard, sparkle,
} from '../shared/StoryKit.js';
import { drawBead, classInfo, clsOf, chargeOf } from '../L04-05-01/AminoKit.js';
import { drawMark, drawCardLines } from '../L04-05-04/FoldItKit.js';
import { drawKabir } from '../shared/CastKit.js';

export * from '../shared/StoryKit.js';
export { drawBead, classInfo, clsOf, chargeOf, drawMark, drawCardLines, drawKabir };

// -- Numbers -------------------------------------------------------------------
// The readouts are the model's own, in kJ per mole, at body heat (37 C).

export const BODY_K = 310;
const R_GAS = 8.314;

/**
 * Hump heights in open water, with the pocket closed, and the valley under them.
 * A fatty acid and a water molecule have no glycosidic link to cut, so there is
 * no hump to read for them and the readout says so rather than inventing one.
 */
export const HUMP = {
  starch: { open: 96, closed: 55, valley: -15 },
  cellulose: { open: 96, closed: 96, valley: -15 },
  sucrose: { open: 104, closed: 61, valley: -27 },
  fatty: { open: null, closed: null, valley: null },
  water: { open: null, closed: null, valley: null },
};

/** How much faster the same cut is once the pocket has strained the link. */
export function rateGain(openKj, closedKj) {
  return Math.exp(((openKj - closedKj) * 1000) / (R_GAS * BODY_K));
}

export function gainText(openKj, closedKj) {
  const m = rateGain(openKj, closedKj) / 1e6;
  return m >= 10 ? `${Math.round(m)} million` : `${m.toFixed(1)} million`;
}

// -- The bin of five fragments --------------------------------------------------

export const FRAGS = {
  starch: { name: 'starch', short: 'starch', col: 's2', link: 'alpha link', two: false, fit: 'amylase' },
  cellulose: { name: 'cellulose', short: 'cellulose', col: 's3', link: 'beta link', two: true, fit: null },
  sucrose: { name: 'sucrose', short: 'sucrose', col: 's4', link: 'glucose link', two: null, fit: 'sucrase' },
  fatty: { name: 'a fatty acid', short: 'fatty acid', col: 's6', link: null, two: null, fit: null },
  water: { name: 'water', short: 'water', col: 's1', link: null, two: null, fit: null },
};
export const FRAG_ORDER = ['starch', 'cellulose', 'sucrose', 'fatty', 'water'];

// -- The two proteins -----------------------------------------------------------
// A C of beads with a cleft in it, in the language of IV.5: one flat body each,
// a cushion shade, a highlight, a face, and a charge mark on the ones that carry
// one. Both clefts end on two charged beads, because that is what the slide says
// presses the link, and because a glycosidase really does work from a pair of
// charged side chains at the cleft: a carboxylate pair here for the starch
// enzyme, lysine and aspartate for the sucrose one.

export const PROTEINS = {
  amylase: {
    name: 'starch enzyme', tag: 'a pocket for an alpha link', col: 's4',
    seq: 'DTVGSAIERKEHYC', rot: 0, ring: 11, r: 96, a0: 30, a1: 330, curl: 3,
  },
  sucrase: {
    name: 'sucrose enzyme', tag: 'a different pocket', col: 's5',
    seq: 'KHNWTSYVDDIRCE', rot: 0, ring: 10, r: 104, a0: 26, a1: 334, curl: 4,
  },
};

const rad = (d) => (d * Math.PI) / 180;
const CURL_D = [50, 36, 24, 13];
const CURL_A = [286, 266, 246, 226];

/** n beads on an arc from a0 to a1 degrees: the C, and the gap in it is the cleft. */
function ringOf(p) {
  return Array.from({ length: p.ring }, (_, k) => {
    const a = rad(p.a0 + ((p.a1 - p.a0) * k) / (p.ring - 1));
    return [Math.cos(a) * p.r, Math.sin(a) * p.r];
  });
}

/** The last beads of the chain, curling into the middle: what makes the cleft deep. */
function curlOf(p) {
  return CURL_D.slice(0, p.curl).map((d, i) => [Math.cos(rad(CURL_A[i])) * d, Math.sin(rad(CURL_A[i])) * d]);
}

const CHAINS = {};
for (const id of Object.keys(PROTEINS)) {
  const p = PROTEINS[id];
  const seq = p.seq.split('');
  const pts = ringOf(p).concat(curlOf(p));
  CHAINS[id] = {
    seq, cls: seq.map(clsOf), chg: seq.map(chargeOf), ring: p.ring,
    pts: pts.map((q, i) => [q[0], q[1], (i + p.rot) % pts.length]),
  };
}

/** The two lip beads of a protein, and the middle of its cleft. */
export function mouthOf(prot) {
  const ch = CHAINS[prot];
  const a = ch.pts[0], b = ch.pts[ch.ring - 1];
  return { a, b, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], gap: Math.hypot(a[0] - b[0], a[1] - b[1]) };
}

/** The charge on each lip bead: the two side chains the closing pocket presses
 *  with. Read straight off the beads, so a lip the sequence leaves uncharged
 *  comes back 0 and is drawn uncharged rather than promoted to a plus. */
export function lipCharge(prot) {
  const ch = CHAINS[prot];
  return [ch.chg[ch.pts[0][2]], ch.chg[ch.pts[ch.ring - 1][2]]];
}

// -- Where things sit on the bench ----------------------------------------------

export const LAYOUT = {
  bay: { x: 250, y: 206, s: 1.1 },
  hump: { x: 424, y: 16, w: 236, h: 160 },
  rec: { x: 424, y: 186, w: 236, h: 160 },
  tray: { x: 22, y: 474, mol: 428, gap: 8 },
  bench: 498,
};

const CLOSE_FRAC = 0.19;           // how far each lip travels, shut: the slot ends link-wide
const REST_CLOSE = 0.3;             // the cleft is not gaping wide at rest
const FRAG_IN = 1.34;               // the fragment's size in the cleft: pinched, not swallowed
export const BAY_S = LAYOUT.bay.s;
export const FRAG_S = BAY_S * FRAG_IN;

// -- Timing of one run (seconds) -------------------------------------------------

const T_FLY = 0.62, T_SEAT = 0.2, T_CLOSE = 0.52, T_STRAIN = 0.5, T_CUT = 0.24,
  T_OUT = 0.88, T_REFUSE = 0.8, T_RIGID = 1.15;

/** How far the pocket can close on a fragment: full, part way, or barely. */
export function maxClose(prot, mol) {
  if (FRAGS[mol].fit === prot) return 1;
  if (FRAGS[mol].link) return 0.6;      // a link is there, but it points the wrong way
  return 0.42;                           // nothing for the cleft to grip
}

/** What a finished run came to: 'cut', 'nofit' or 'nolink'. */
export function outcome(prot, mol) {
  if (FRAGS[mol].fit === prot) return 'cut';
  return FRAGS[mol].link ? 'nofit' : 'nolink';
}

export const VERDICT = {
  cut: { text: 'cut', col: 'good' },
  nofit: { text: 'no fit', col: 'bad' },
  nolink: { text: 'no link', col: 'bad' },
};

// -- The fragments, as balls and sticks -----------------------------------------

const FR = 11;                       // ring radius, in the fragment's own units
const LINK_SPAN = 20;                // the glycosidic oxygen's reach, atom to atom
const C_COL = 'waste';

/** One ring of n atoms; atom oAt is the ring oxygen, the rest are carbon. */
function ringAtoms(cx, cy, n, rot, oAt) {
  return Array.from({ length: n }, (_, k) => {
    const a = ((rot + (360 / n) * k) * Math.PI) / 180;
    return [cx + Math.cos(a) * FR, cy + Math.sin(a) * FR, k === oAt ? 'O' : 'C'];
  });
}

function bondsOf(atoms, pairs) {
  return pairs.map(([i, j]) => [i, j]);
}

/**
 * The geometry of one fragment, in its own units, centred on its own box.
 * Two sugars joined by a glycosidic oxygen: the oxygen is the LINK, and it is the
 * only part that can be gripped. up = true is the beta link, which leaves the
 * same atom in the opposite direction, so the second ring ends up on the other side.
 */
export function fragGeom(mol) {
  if (mol === 'water') {
    const atoms = [[0, 0, 'O'], [5.4, -4.6, 'H'], [2.8, 6.2, 'H']];
    return { atoms, bonds: bondsOf(atoms, [[0, 1], [0, 2]]), link: [], linkMid: [0, -1] };
  }
  if (mol === 'fatty') {
    const atoms = [
      [0, 0, 'C'], [1.5, -7.2, 'O'], [-7.4, 1.2, 'O'],
      [10.4, 2.4, 'C'], [18.8, -2.4, 'C'], [27.2, 2.4, 'C'], [35.6, -2.4, 'C'], [40.6, 1.4, 'H'],
      [-11.6, 5.4, 'H'],
    ];
    return { atoms, bonds: bondsOf(atoms, [[0, 1], [0, 2], [0, 3], [3, 4], [4, 5], [5, 6], [6, 7], [2, 8]]), link: [], linkMid: [0, -1] };
  }
  // two sugars, with the glycosidic oxygen between them
  const up = FRAGS[mol].two === true;
  const a = ringAtoms(0, 0, 6, 0, 0);
  const b = ringAtoms(0, 0, 6, 180, 0);
  const dir = up ? [0.3, -0.95] : [0.3, 0.95];
  const aC1 = a[1];
  const c4 = [aC1[0] + dir[0] * LINK_SPAN, aC1[1] + dir[1] * LINK_SPAN];
  const off = [c4[0] - b[4][0], c4[1] - b[4][1]];
  b.forEach((p) => { p[0] += off[0]; p[1] += off[1]; });
  const atoms = a.concat(b);
  const pairs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]];
  for (let k = 0; k < 6; k++) pairs.push([6 + k, 6 + ((k + 1) % 6)]);
  pairs.push([1, 12], [12, 11]);          // through the glycosidic oxygen at index 12
  atoms.push([(aC1[0] + c4[0]) / 2, (aC1[1] + c4[1]) / 2, 'O']);
  return { atoms, bonds: bondsOf(atoms, pairs), link: [1, 12, 11], linkMid: atoms[12].slice(0, 2) };
}

const ballR = (el) => (el === 'H' ? 3.4 : el === 'O' ? 4.8 : 5.2);

function ball(ctx, c, x, y, r, col) {
  ctx.beginPath(); ctx.arc(x, y + 1.6, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.34); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  if (r >= 3.4) {
    ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.32, r * 0.2, -0.5);
    ctx.fillStyle = lighten(col, 0.5); ctx.fill();
  }
}

/** Atom colours: carbons the muted label tone, oxygens red, hydrogens pale. */
const elCol = (c, el) => (el === 'O' ? c.s6 : el === 'H' ? lighten(c.labelMuted, 0.5)
  : mix(c.label, c.labelMuted, 0.3));

/**
 * One fragment, drawn as balls and sticks. o:
 *   x, y, s        where and how big
 *   strain 0..1    the two halves pushed together by the closing pocket
 *   cut     0..1   the link letting go, so the halves come apart
 *   glow           the link under strain, and how hard
 *   alpha, t, face
 */
export function drawFrag(ctx, c, mol, x, y, s, o = {}) {
  const g = fragGeom(mol);
  const strain = o.strain ?? 0;
  const cut = o.cut ?? 0;
  const half = o.half ?? 0;
  let atoms = g.atoms.map((a) => [a[0], a[1], a[2]]);
  let bonds = g.bonds;
  // the strain squeezes the second ring towards the first, about the link
  const pivot = g.linkMid;
  if (g.link.length && !half) {
    const squeeze = strain * 4.2;
    for (let i = 6; i < atoms.length; i++) {
      const dx = atoms[i][0] - pivot[0], dy = atoms[i][1] - pivot[1];
      const L = Math.hypot(dx, dy) || 1;
      atoms[i][0] = pivot[0] + dx - (dx / L) * squeeze;
      atoms[i][1] = pivot[1] + dy - (dy / L) * squeeze;
    }
  }
  let ox = 0, oy = 0;
  if (half && atoms.length > 6) {
    const from = half < 0 ? 0 : 6, to = half < 0 ? 6 : 12;
    for (let i = from; i < to; i++) { ox += atoms[i][0] / 6; oy += atoms[i][1] / 6; }
    bonds = g.bonds.filter(([i, j]) => i >= from && i < to && j >= from && j < to);
  }
  const P = (i) => [x + (atoms[i][0] - ox) * s, y + (atoms[i][1] - oy) * s];
  const gapAt = (q) => {
    if (!g.link.length || !cut || half) return q;
    const idx = g.link.indexOf(q);
    if (idx < 0) return q;
    const other = P(g.link[idx === 0 ? 1 : 0]);
    const a = P(q);
    const dx = other[0] - a[0], dy = other[1] - a[1];
    const L = Math.hypot(dx, dy) || 1;
    const back = 3.4 * cut;
    return [a[0] + (dx / L) * back, a[1] + (dy / L) * back];
  };
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.dim) ctx.globalAlpha *= 0.55;
  ctx.lineCap = 'round';
  for (const [i, j] of bonds) {
    const A = gapAt(i), B = gapAt(j);
    ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]);
    ctx.strokeStyle = darken(c.stroke, 0.25); ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = mix(c.stroke, c.label, 0.6); ctx.lineWidth = 3; ctx.stroke();
  }
  for (let i = 0; i < atoms.length; i++) {
    if (half && ((half < 0 && i >= 6) || (half > 0 && i < 6))) continue;
    const p = P(i);
    const link = !half && g.link.indexOf(i) >= 0;
    if (link && o.glow) {
      ctx.beginPath(); ctx.arc(p[0], p[1], 5.4 * s + 3.5 * o.glow, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.warning, 0.2 + 0.4 * o.glow); ctx.fill();
    }
    ball(ctx, c, p[0], p[1], ballR(atoms[i][2]) * s, link ? c.warning : elCol(c, atoms[i][2]));
  }
  if (g.link.length && !half && o.label) {
    const mid = P(12);
    pill(ctx, c, o.label, mid[0] + 4, mid[1] - 20, { bg: c.accent, size: 14 });
  }
  if (o.face) {
    const mid = !half && g.link.length ? P(12) : [x, y];
    const ink = c.bgDeep;
    for (const sgn of [-1, 1]) {
      ellipse(ctx, mid[0] + sgn * 2.6, mid[1] - 1.4, 1.5, 1.9);
      ctx.fillStyle = ink; ctx.fill();
    }
    ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath();
    if (o.face === 'strained') ctx.arc(mid[0], mid[1] + 3.2, 2.2, 1.1 * Math.PI, 1.9 * Math.PI);
    else ctx.arc(mid[0], mid[1] + 1.6, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  void s;
}

/** The two halves of a cut fragment, drifting apart. k 0..1. */
export function drawFragHalves(ctx, c, mol, x, y, s, k, o = {}) {
  if (!fragGeom(mol).link.length) return drawFrag(ctx, c, mol, x, y, s, o);
  const vx = o.vx ?? 1, vy = o.vy ?? -0.32;
  const d = 30 * k;
  const a = { ...o, alpha: (o.alpha ?? 1) * (1 - k * 0.9), half: -1, glow: 0, label: null };
  const b = { ...o, alpha: (o.alpha ?? 1) * (1 - k * 0.9), half: 1, glow: 0, label: null };
  drawFrag(ctx, c, mol, x - vx * d * 0.5, y - vy * d * 0.5, s, a);
  drawFrag(ctx, c, mol, x + vx * d * 0.5, y + vy * d * 0.5, s, b);
}

/** The bounding box of a fragment in its own units, and its middle. */
export function fragBox(mol) {
  const g = fragGeom(mol);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const a of g.atoms) {
    x0 = Math.min(x0, a[0]); y0 = Math.min(y0, a[1]);
    x1 = Math.max(x1, a[0]); y1 = Math.max(y1, a[1]);
  }
  return { x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

/** Where a fragment sits once the pocket has it, and where its link then is. */
export function seatAt(prot, mol, bx, by, s) {
  const b = fragBox(mol);
  const mid = mouthOf(prot).mid;
  const ox = mid[0] - b.cx, oy = mid[1] - b.cy;
  const g = fragGeom(mol);
  return {
    x: bx + ox * s, y: by + oy * s, s: s * FRAG_IN,
    link: [bx + (ox + g.linkMid[0]) * s, by + (oy + g.linkMid[1]) * s],
  };
}

// -- The protein and its cleft ----------------------------------------------------

const BEAD_R = 12;

/**
 * The folded bead protein and its cleft, closing on a fragment. o:
 *   x, y, s    the protein's place and size
 *   prot       which of the two pockets
 *   close      0 open .. 1 shut on a substrate
 *   strain     how hard the link is being squeezed, 0..1
 *   t, alpha, mood ('wow' on the cut, 'squint' under strain)
 */
export function drawBay(ctx, c, x, y, o = {}) {
  const prot = o.prot ?? 'amylase';
  const s = o.s ?? BAY_S;
  const k = o.close ?? REST_CLOSE;
  const strain = o.strain ?? 0;
  const t = o.t ?? 0;
  const ch = CHAINS[prot];
  const pts = ch.pts;
  const lipA = 0, lipB = ch.ring - 1;
  const mo = mouthOf(prot);
  const mid = mo.mid;
  const P = [];
  for (let i = 0; i < pts.length; i++) {
    let px = pts[i][0], py = pts[i][1];
    if (i === lipA || i === lipB) {
      const dx = mid[0] - px, dy = mid[1] - py;
      const L = Math.hypot(dx, dy) || 1;
      const d = mo.gap * CLOSE_FRAC * (k + strain * 0.07);
      px += (dx / L) * d; py += (dy / L) * d;
    }
    P.push([x + px * s, y + py * s]);
  }
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the inside of the cleft: a cavity the fragment reads against
  const mx = x + mid[0] * s, my = y + mid[1] * s;
  const cav = mix(c.bgDeep, c[PROTEINS[prot].col], 0.35);
  ellipse(ctx, mx, my + 4 * s, 21 * s, 30 * s);
  ctx.fillStyle = darken(cav, 0.3);
  ctx.fill();
  ellipse(ctx, mx, my, 21 * s, 30 * s);
  ctx.fillStyle = cav;
  ctx.fill();
  ellipse(ctx, mx - 6 * s, my - 11 * s, 7 * s, 10 * s);
  ctx.fillStyle = alpha(lighten(c[PROTEINS[prot].col], 0.55), 0.35);
  ctx.fill();
  // the chain
  ctx.lineCap = 'round';
  for (let i = 0; i < P.length - 1; i++) {
    ctx.beginPath(); ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[i + 1][0], P[i + 1][1]);
    ctx.strokeStyle = alpha(darken(c.stroke, 0.35), 0.95); ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = mix(c.stroke, c.label, 0.42); ctx.lineWidth = 3; ctx.stroke();
  }
  if (o.lips !== false) {
    drawLipBeads(ctx, c, ch, P, { s, t, mood: o.mood, strain, cutting: o.cutting });
  } else {
    for (let i = 0; i < P.length; i++) {
      if (i === lipA || i === lipB) continue;
      const b = pts[i][2];
      drawBead(ctx, c, P[i][0], P[i][1], BEAD_R * s, {
        t, ph: i * 1.7, col: c[classInfo(ch.cls[b]).col], face: o.mood ?? 'happy',
      });
    }
  }
  ctx.restore();
  return P;
}

/**
 * The two lip beads on their own, drawn last so they grip the fragment rather
 * than hide behind it. P is what drawBay returned.
 */
export function drawLipBeads(ctx, c, ch, P, o = {}) {
  const s = o.s ?? 1;
  const mood = o.mood ?? (o.cutting ? 'wow' : (o.strain ?? 0) > 0.35 ? 'squint' : 'happy');
  for (const i of [0, ch.ring - 1]) {
    drawBead(ctx, c, P[i][0], P[i][1], BEAD_R * s, {
      t: o.t ?? 0, ph: i * 1.7, col: c[classInfo(ch.cls[ch.pts[i][2]]).col], face: mood, bob: true,
    });
  }
}

/**
 * Kabir's rigid site: two flat plates and one snug round hole, the same hole
 * whatever is offered. The dashed arcs are where the real pocket's lips would
 * have travelled, so "it cannot close" is something you can see.
 */
export function drawRigidSite(ctx, c, prot, x, y, s, t) {
  const mo = mouthOf(prot);
  const mx = x + mo.mid[0] * s, my = y + mo.mid[1] * s;
  const R = 28 * s;
  ctx.save();
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(mx - 40 * s, my + sgn * (R + 26 * s));
    ctx.quadraticCurveTo(mx + 4 * s, my + sgn * (R + 34 * s), mx + 42 * s, my + sgn * (R + 22 * s));
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.7);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const sgn of [-1, 1]) {
    const py = my + sgn * (R + 15 * s);
    rr(ctx, mx - 46 * s, py - 13 * s, 92 * s, 26 * s, 6);
    ctx.fillStyle = darken(c.stroke, 0.2);
    ctx.fill();
    rr(ctx, mx - 46 * s, py - 16 * s, 92 * s, 26 * s, 6);
    ctx.fillStyle = mix(c.stroke, c.label, 0.4);
    ctx.fill();
    rr(ctx, mx - 38 * s, py - 14 * s, 20 * s, 5 * s, 2.5);
    ctx.fillStyle = lighten(c.stroke, 0.45);
    ctx.fill();
    for (const dx of [-33, 33]) {
      ctx.beginPath(); ctx.arc(mx + dx * s, py - 3 * s, 4 * s, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.stroke, 0.4); ctx.fill();
      ctx.beginPath(); ctx.arc(mx + dx * s - 1.2 * s, py - 4.2 * s, 1.7 * s, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.stroke, 0.5); ctx.fill();
    }
  }
  ctx.beginPath(); ctx.arc(mx, my, R + 3 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.stroke, 0.3);
  ctx.fill();
  ctx.beginPath(); ctx.arc(mx, my, R, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.28);
  ctx.fill();
  void t;
  ctx.restore();
}

/** The two side chains pressing on the link, once the pocket is shut. A sign of
 *  0 is a bead the sequence leaves uncharged: it is drawn plain, with no mark. */
export function drawPress(ctx, c, link, sign, k, o = {}) {
  if (k <= 0.02) return;
  const d = (1 - k) * 13 + 9;
  const px = o.vx ?? 0, py = o.vy ?? 1;
  const x = link[0] + px * d, y = link[1] + py * d;
  const r = 8 * k;
  if (r < 1) return;
  const col = sign === 0 ? mix(c.stroke, c.label, 0.45) : sign > 0 ? c.s6 : c.s1;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, k * 1.6);
  ctx.beginPath(); ctx.arc(x, y + 2, r + 2.4, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r + 2.4, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  if (sign !== 0) {
    ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath();
    if (sign > 0) {
      ctx.moveTo(x - 3.4, y); ctx.lineTo(x + 3.4, y);
      ctx.moveTo(x, y - 3.4); ctx.lineTo(x, y + 3.4);
    } else ctx.moveTo(x - 3.4, y); ctx.lineTo(x + 3.4, y);
    ctx.stroke();
  }
  ctx.restore();
}

// -- The Hill from III.6, as a readout --------------------------------------------

export const PX_PER_KJ = 0.42;
const ease = (u) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, u)));

export class Hump {
  constructor(o = {}) { this.box = o.box ?? { x: 0, y: 0, w: 200, h: 58 }; this.reset(o); }
  /** Takes a HUMP entry (open / closed / valley) or the same keys with a Kj suffix.
   *  A key that is present but null is a real answer: a fragment with no link to
   *  cut has no hump and no valley, and the readout says so. Only an absent key
   *  falls back to the default, so `?? ` would throw that reading away. */
  reset(o = {}) {
    const pick = (kj, short, dflt) => (kj in o ? o[kj] : short in o ? o[short] : dflt);
    this.openKj = pick('openKj', 'open', 96);
    this.closedKj = pick('closedKj', 'closed', 96);
    this.valleyKj = pick('valleyKj', 'valley', -15);
    this.k = 0;                 // 0: the open-water hump, 1: the pocket closed
    this.ballU = -1;            // a marble on the curve, -1 for none
    this.crossed = false;
  }
  get humpKj() { return this.openKj + (this.closedKj - this.openKj) * this.k; }
  /** How far the products sit below the reactants, in px: negative for an uphill reaction. */
  get dropPx() { return this.drop ?? 22; }
  y(u) {
    const b = this.box;
    const yL = b.y + b.h - 12;
    const peak = yL - Math.max(3, this.humpKj * PX_PER_KJ);
    if (u <= 0.4) return yL;
    if (u <= 0.56) return yL + (peak - yL) * ease((u - 0.4) / 0.16);
    if (u <= 0.8) return peak + (yL + this.dropPx - peak) * ease((u - 0.56) / 0.24);
    return yL + this.dropPx;
  }
  /** The body, the rim, the ghost of the other hump and the valley rule. */
  draw(ctx, c, o = {}) {
    const b = this.box;
    const col = o.col ?? c.s3;
    const path = (humpKj) => {
      const yL = b.y + b.h - 12;
      const peak = yL - Math.max(3, humpKj * PX_PER_KJ);
      ctx.beginPath();
      ctx.moveTo(b.x - 4, yL);
      for (let u = 0; u <= 1.0001; u += 0.02) {
        const uu = u;
        let y;
        if (uu <= 0.4) y = yL;
        else if (uu <= 0.56) y = yL + (peak - yL) * ease((uu - 0.4) / 0.16);
        else if (uu <= 0.8) y = peak + (yL + this.dropPx - peak) * ease((uu - 0.56) / 0.24);
        else y = yL + this.dropPx;
        ctx.lineTo(b.x - 4 + uu * (b.w + 8), y);
      }
      ctx.lineTo(b.x + b.w + 4, b.y + b.h + 4);
      ctx.lineTo(b.x - 4, b.y + b.h + 4);
      ctx.closePath();
    };
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    path(this.humpKj);
    ctx.fillStyle = mix(c.bgSurface, col, 0.3);
    ctx.fill();
    // the other hump, dashed: what it was before, or what it would be
    const other = this.k < 0.5 ? this.closedKj : this.openKj;
    if (Math.abs(other - this.humpKj) > 0.5) {
      const keep = this.k;
      this.k = keep < 0.5 ? 1 : 0;
      path(this.humpKj);
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = alpha(c.labelMuted, 0.85);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.setLineDash([]);
      this.k = keep;
    }
    path(this.humpKj);
    ctx.lineWidth = 4.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = darken(col, 0.35); ctx.stroke();
    path(this.humpKj);
    ctx.strokeStyle = col; ctx.stroke();
    // the valley, and a rule under the reactants
    const yL = b.y + b.h - 12;
    ctx.beginPath();
    ctx.moveTo(b.x - 4, yL + this.dropPx + 5);
    ctx.lineTo(b.x + b.w + 4, yL + this.dropPx + 5);
    ctx.setLineDash([3, 5]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    if (this.ballU >= 0) {
      const u = Math.max(0, Math.min(1, this.ballU));
      const bx = b.x - 4 + u * (b.w + 8);
      const by = this.y(u) - 9;
      ctx.beginPath(); ctx.arc(bx, by + 3, 8, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s2, 0.3); ctx.fill();
      ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2);
      ctx.fillStyle = c.s2; ctx.fill();
      ellipse(ctx, bx - 2.6, by - 2.6, 2.6, 1.7, -0.5);
      ctx.fillStyle = lighten(c.s2, 0.5); ctx.fill();
    }
    ctx.restore();
  }
}

/** The readout card: the curve, then the two humps and the valley as numbers. */
export function drawHumpCard(ctx, c, box, o = {}) {
  const h = o.hump;
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  pill(ctx, c, o.title ?? 'the hump', box.x + 10, box.y, { bg: c.accent, size: 14, align: 'left' });
  const curve = { x: box.x + 14, y: box.y + 30, w: box.w - 28, h: 52 };
  h.box = curve;
  if (h.openKj == null) {
    // nothing here to read: no link, so no hump and no valley
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('no link to cut', box.x + box.w / 2, box.y + 60);
    ctx.beginPath();
    ctx.moveTo(curve.x, curve.y + curve.h - 12);
    ctx.lineTo(curve.x + curve.w, curve.y + curve.h - 12);
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }
  h.draw(ctx, c, { col: o.col ?? c.s3, alpha: o.alpha });
  const rows = [
    { t: 'open water', v: `${h.openKj} kJ/mol`, on: h.k < 0.5 },
    { t: 'in the pocket', v: `${h.closedKj} kJ/mol`, on: h.k >= 0.5 },
    { t: 'the valley', v: `${h.valleyKj} kJ/mol`, on: false },
  ];
  rows.forEach((r, i) => {
    const y = box.y + 104 + i * 20;
    ctx.fillStyle = r.on ? c.accent : alpha(c.stroke, 0.55);
    rr(ctx, box.x + 16, y - 7, 4, 14, 2);
    ctx.fill();
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = r.on ? c.label : c.labelMuted;
    ctx.fillText(r.t, box.x + 28, y);
    ctx.font = font(c, 800, 15, true);
    ctx.textAlign = 'right';
    ctx.fillStyle = r.on ? c.label : c.labelMuted;
    ctx.fillText(r.v, box.x + box.w - 14, y);
  });
}

/** The record card: one row per fragment offered, with its mark. */
export function drawRecord(ctx, c, box, rows, o = {}) {
  drawCardLines(ctx, c, box, o.title ?? 'your record', rows.map((r) => ({
    text: r.text, swatch: r.swatch, mark: r.mark, col: r.col,
  })), { max: 5, alpha: o.alpha, titleBg: o.titleBg ?? c.s5 });
  if (!rows.length) {
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(o.empty ?? 'nothing offered yet', box.x + 16, box.y + 52);
  }
  return box.y + 40 + (rows.length - 1) * 23;
}

// -- The model: one fragment offered to the pocket --------------------------------

const DUR = { fly: T_FLY, seat: T_SEAT, close: T_CLOSE, strain: T_STRAIN, cut: T_CUT, out: T_OUT, refuse: T_REFUSE, rigid: T_RIGID };
const easeIn = (u) => Math.max(0, Math.min(1, u));
const smooth = (u) => easeIn(u) * easeIn(u) * (3 - 2 * easeIn(u));

export class Bay {
  constructor(o = {}) { this.rigid = false; this.reset(o); }
  reset(o = {}) {
    this.prot = o.prot ?? 'amylase';
    this.mol = o.mol ?? null;
    this.mc = this.mol ? maxClose(this.prot, this.mol) : 1;
    this.phase = 'wait';
    this.t = 0;
    this.seat = 0;
    this.close = REST_CLOSE;
    this.strain = 0;
    this.cut = 0;
    this.out = 0;
    this.rattle = 0;
  }
  get busy() { return this.phase !== 'wait' && this.phase !== 'done'; }
  get result() { return this.mol ? outcome(this.prot, this.mol) : null; }
  get gripping() { return this.mc > 0.9; }
  get rateKj() { return this.mol ? HUMP[this.mol] : null; }

  offer(mol, o = {}) {
    if (this.busy) return false;
    this.reset({ prot: this.prot, mol });
    this.rigid = !!o.rigid;
    this.mc = this.rigid ? this.mc : maxClose(this.prot, mol);
    this.phase = 'fly';
    return true;
  }

  step(d) {
    if (!this.busy) return null;
    this.t += d;
    const p = this.phase;
    const u = easeIn(this.t / DUR[p]);
    if (p === 'fly') this.seat = outBack(u);
    else if (p === 'seat') this.seat = 1;
    else if (p === 'close') this.close = REST_CLOSE + (this.mc - REST_CLOSE) * outBack(u);
    else if (p === 'strain') this.strain = smooth(u);
    else if (p === 'cut') this.cut = smooth(u);
    else if (p === 'out') {
      this.out = smooth(u);
      this.close = this.mc + (REST_CLOSE - this.mc) * outBack(u);
    } else if (p === 'refuse') {
      this.rattle = Math.sin(u * Math.PI * 5) * (1 - u) * 5;
      this.close = REST_CLOSE + (this.mc - REST_CLOSE) * outBack(Math.min(1, u * 3));
      this.seat = 1 - smooth((u - 0.4) / 0.6);
    } else if (p === 'rigid') {
      this.rattle = Math.sin(u * Math.PI * 7) * (1 - u) * 4.5;
    }
    if (u < 1) return null;
    this.phase = this._next(p);
    this.t = 0;
    return p;
  }

  _next(p) {
    if (p === 'fly') return 'seat';
    if (p === 'seat') return this.rigid ? 'rigid' : this.gripping ? 'close' : 'refuse';
    if (p === 'close') return this.gripping ? 'strain' : 'refuse';
    if (p === 'strain') return 'cut';
    if (p === 'cut') return 'out';
    return 'done';
  }

  /** The whole apparatus: the bead protein, the cleft, the fragment and the press. */
  draw(ctx, c, t, o = {}) {
    const bx = o.bx ?? LAYOUT.bay.x, by = o.by ?? LAYOUT.bay.y, s = o.s ?? BAY_S;
    const mood = this.phase === 'cut' ? 'wow' : this.strain > 0.35 ? 'squint' : 'happy';
    const cutting = this.phase === 'cut';
    const P = drawBay(ctx, c, bx, by, {
      prot: this.prot, s, close: this.close, strain: this.strain, t, mood, cutting, lips: false, alpha: o.alpha,
    });
    if (this.rigid) drawRigidSite(ctx, c, this.prot, bx, by, s, t);
    if (!this.mol || this.seat <= 0.002) {
      if (!this.rigid) drawLipBeads(ctx, c, CHAINS[this.prot], P, { s, t, mood });
      return;
    }
    const seat = seatAt(this.prot, this.mol, bx, by, s);
    const from = o.from ?? { x: bx, y: by + 240 };
    let x = seat.x, y = seat.y;
    if (this.phase === 'fly') {
      const u = easeIn(this.seat);
      x = from.x + (seat.x - from.x) * u;
      y = from.y + (seat.y - from.y) * u + Math.sin(u * Math.PI) * 50;
    } else if (this.phase === 'refuse') {
      x += this.rattle;
    } else if (this.phase === 'out') {
      x += this.out * 150;
      y -= this.out * 44;
    }
    const a = o.alpha == null ? 1 : o.alpha;
    const glow = this.gripping ? this.strain : 0;
    if (this.phase === 'out' || this.cut > 0) {
      drawFragHalves(ctx, c, this.mol, x, y, seat.s, Math.max(this.cut, this.out), {
        t, alpha: a * (1 - this.out * 0.85), vx: 1, vy: -0.32,
      });
    } else {
      drawFrag(ctx, c, this.mol, x + (this.phase === 'refuse' ? this.rattle : 0), y, seat.s, {
        t, alpha: a, strain: this.strain, cut: this.cut, glow,
      });
    }
    if (this.cut > 0.05 && this.cut < 0.99) {
      const k = 1 - this.cut;
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        sparkle(ctx, seat.link[0] + Math.cos(ang) * 9 * k, seat.link[1] + Math.sin(ang) * 9 * k,
          4 * k, c.warning);
      }
    }
    if (!this.rigid) drawLipBeads(ctx, c, CHAINS[this.prot], P, { s, t, mood });
    if (this.gripping && this.close > 0.55 && this.phase !== 'out') {
      const k = (this.close - 0.55) / 0.45;
      const [sa, sb] = lipCharge(this.prot);
      drawPress(ctx, c, seat.link, sb, k, { vx: -1, vy: 0.2, alpha: a });
      drawPress(ctx, c, seat.link, sa, k, { vx: 1, vy: 0.2, alpha: a });
    }
  }
}

